import { ask } from "@/lib/ask";
import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { deleteMenuProduct, saveMenuProduct, setProductAvailability } from "@/lib/server-fns";
import { DRINK_FAMILIES, PART_LABELS } from "@/lib/menu";
import { InfoHint } from "@/components/InfoHint";
import { HanlanText } from "@/components/HanlanTerm";
import { formatXof } from "@/lib/format";
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";

const GROUPS = ["hanlan", "kpete", "kpetessin", "garniture", "accompagnement", "boisson"];

const HINTS = {
  hanlan: "Montant saisi librement par le client. Indiquez le minimum et le prix affiché.",
  kpete: "Montant saisi librement par le client.",
  kpetessin: "Sauce de kpètè : montant saisi librement par le client.",
  garniture: "Grammes inclus puis prix de chaque tranche supplémentaire.",
  accompagnement: "Vendu à l'unité, jamais inclus gratuitement.",
  boisson: "Prix unitaire, quantité choisie par le client.",
};

const numberField = (name, label, product, key, extra = {}) => (
  <label className="block w-[118px] shrink-0 text-[0.85rem]">
    <span className="font-bold">{label}</span>
    <input
      name={name}
      type="number"
      min="0"
      step={extra.step || 1}
      defaultValue={product[key] ?? 0}
      className="field mt-[2px] text-right"
    />
  </label>
);

export function ProMenuEditor({ products }) {
  const router = useRouter();
  const save = useServerFn(saveMenuProduct);
  const remove = useServerFn(deleteMenuProduct);
  const toggle = useServerFn(setProductAvailability);
  const [busy, setBusy] = useState("");
  const [adding, setAdding] = useState("boisson");
  const [family, setFamily] = useState(DRINK_FAMILIES[0].key);
  // Vue locale de la carte : la bascule répond tout de suite, puis se recale.
  const [productsView, setProductsView] = useState(products);

  useEffect(() => {
    setProductsView(products);
  }, [products]);

  const run = async (key, action, message, rollback) => {
    setBusy(key);
    try {
      await action();
      toast.success(message);
      await router.invalidate();
    } catch (caught) {
      rollback?.();
      toast.error(caught?.message || "L'enregistrement a échoué.");
    } finally {
      setBusy("");
    }
  };

  const submitRow = async (event, product) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const num = (name) => Number(form.get(name) || 0);
    const payload = {
      id: product.id,
      menu_part: product.menu_part,
      name: String(form.get("name") || "").trim(),
      price_xof: num("price_xof"),
      description: product.description || "",
      image_url: product.image_url || "",
      image_alt: product.image_alt || "",
      drink_family: product.drink_family || "autre",
      position: product.position || 0,
      is_available: product.is_available !== false,
    };
    if (["hanlan", "kpete", "kpetessin"].includes(product.menu_part)) {
      payload.min_amount_xof = num("min_amount_xof");
      payload.amount_step_xof = num("amount_step_xof") || 100;
    }
    if (product.menu_part === "garniture") {
      payload.included_grams = num("included_grams");
      payload.supplement_step_grams = num("supplement_step_grams") || 5;
    }
    await run(product.id, () => save({ data: payload }), "Article enregistré.");
  };

  const addItem = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const menu_part = String(form.get("menu_part"));
    const payload = {
      menu_part,
      name: String(form.get("name") || "").trim(),
      price_xof: Number(form.get("price_xof") || 0),
      drink_family: menu_part === "boisson" ? String(form.get("drink_family") || "autre") : undefined,
      is_available: true,
      position: products.length,
    };
    if (menu_part === "garniture") {
      payload.included_grams = 5;
      payload.supplement_step_grams = 5;
    }
    if (["hanlan", "kpete", "kpetessin"].includes(menu_part)) {
      payload.min_amount_xof = payload.price_xof;
      payload.amount_step_xof = 100;
    }
    await run("add", () => save({ data: payload }), "Article ajouté à la carte.");
    event.target.reset();
    setAdding(menu_part);
  };

  return (
    <div className="space-y-[var(--s4)]">
      {GROUPS.map((group) => {
        const items = productsView.filter((product) => product.menu_part === group);
        return (
          <section key={group}>
            <h3 className="font-titre text-[1.05rem]"><HanlanText>{PART_LABELS[group]}</HanlanText></h3>
            <p className="aide justifie">{HINTS[group]}</p>
            {items.length ? (
              <ul className="mt-[var(--s2)] space-y-[var(--s2)]">
                {items.map((product) => (
                  <li key={product.id} className="card p-[var(--s3)]">
                    <form onSubmit={(event) => submitRow(event, product)}>
                      <div className="flex flex-wrap items-end gap-[var(--s2)]">
                        <label className="min-w-[140px] flex-1 text-[0.85rem]">
                          <span className="font-bold">Nom</span>
                          <input
                            name="name"
                            defaultValue={product.name}
                            maxLength={80}
                            required
                            className="field mt-[2px]"
                          />
                        </label>
                        {numberField("price_xof", "Prix (FCFA)", product, "price_xof")}
                        {["hanlan", "kpete", "kpetessin"].includes(product.menu_part)
                          ? numberField("min_amount_xof", "Minimum (FCFA)", product, "min_amount_xof", {
                              step: 50,
                            })
                          : null}
                        {product.menu_part === "garniture" ? (
                          <>
                            {numberField("included_grams", "Grammes inclus", product, "included_grams")}
                            {numberField(
                              "supplement_step_grams",
                              "Palier (g)",
                              product,
                              "supplement_step_grams",
                            )}
                          </>
                        ) : null}
                        <button
                          type="submit"
                          className="btn btn-outline h-[44px] px-[var(--s3)] text-[0.85rem]"
                          disabled={busy === product.id}
                        >
                          Enregistrer
                        </button>
                      </div>
                      <div className="mt-[var(--s2)] flex flex-wrap items-center gap-[var(--s2)]">
                        <span className="min-w-0 break-words text-[0.85rem] text-[var(--gris)]">
                          {product.is_available === false ? "Indisponible" : "Disponible"} ·{" "}
                          {formatXof(product.price_xof)}
                          {product.drink_family && product.menu_part === "boisson"
                            ? ` · ${DRINK_FAMILIES.find((f) => f.key === product.drink_family)?.label || ""}`
                            : ""}
                        </span>
                        <button
                          type="button"
                          className="btn btn-quiet h-[var(--cible-min)] px-[var(--s2)] text-[0.875rem]"
                          disabled={busy === `t-${product.id}`}
                          onClick={() => {
                            const next = product.is_available === false;
                            const previous = product.is_available;
                            setProductsView((current) =>
                              current.map((item) =>
                                item.id === product.id ? { ...item, is_available: next } : item,
                              ),
                            );
                            run(
                              `t-${product.id}`,
                              () =>
                                toggle({ data: { product_id: product.id, is_available: next } }),
                              "Disponibilité mise à jour.",
                              () =>
                                setProductsView((current) =>
                                  current.map((item) =>
                                    item.id === product.id
                                      ? { ...item, is_available: previous }
                                      : item,
                                  ),
                                ),
                            );
                          }}
                        >
                          {product.is_available === false ? "Rendre disponible" : "Rendre indisponible"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger h-[var(--cible-min)] px-[var(--s2)] text-[0.875rem]"
                          disabled={busy === `d-${product.id}`}
                          onClick={async () => {
                            if (!(await ask(`Supprimer « ${product.name} » de votre carte ?`, { confirm: "Supprimer" }))) return;
                            run(
                              `d-${product.id}`,
                              () => remove({ data: { product_id: product.id } }),
                              "Article supprimé.",
                            );
                          }}
                        >
                          Supprimer
                        </button>
                      </div>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">Aucun article.</p>
            )}
          </section>
        );
      })}

      <section className="border-t border-[var(--filet)] pt-[var(--s4)]">
        <h3 className="font-titre text-[1.05rem]">Ajouter un article</h3>
        <form className="mt-[var(--s2)] grid gap-[var(--s2)] sm:grid-cols-2" onSubmit={addItem}>
          <div className="text-[0.85rem]">
            <div className="flex items-center gap-[var(--s1)]">
              <label htmlFor="article-menu-part" className="font-bold">Partie de la carte</label>
              <InfoHint compact label="Définition de HANLAN">
                HANLAN désigne le porc grillé à la braise et les métiers qui l'entourent à Porto-Novo.
              </InfoHint>
            </div>
            <SingleSelectSheet
              id="article-menu-part"
              name="menu_part"
              label="Partie de la carte"
              value={adding}
              onChange={setAdding}
              options={GROUPS.map((group) => ({ value: group, label: PART_LABELS[group] }))}
            />
          </div>
          <label className="text-[0.85rem]">
            <span className="font-bold">Nom</span>
            <input name="name" required maxLength={80} className="field mt-[2px]" />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Prix (FCFA)</span>
            <input name="price_xof" type="number" min="0" defaultValue={0} className="field mt-[2px]" />
          </label>
          {adding === "boisson" ? (
            <label className="text-[0.85rem]">
              <span className="font-bold">Famille de boisson</span>
              <SingleSelectSheet
                name="drink_family"
                label="Famille de boisson"
                value={family}
                onChange={setFamily}
                options={DRINK_FAMILIES.map((item) => ({ value: item.key, label: item.label }))}
              />
            </label>
          ) : null}
          <button type="submit" className="btn btn-primary sm:col-span-2" disabled={busy === "add"}>
            Ajouter à ma carte
          </button>
        </form>
      </section>
    </div>
  );
}
