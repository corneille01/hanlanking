import { toast } from "sonner";
import { Image } from "@/components/ui/image";
import { formatXof } from "@/lib/format";
import { useCart } from "@/lib/CartContext";
import { BASE_MIN, MenuBuilder } from "@/components/vendors/MenuBuilder";

const fromPriceOf = (product, options) => {
  const bases = options.filter((option) => option.group === "base");
  if (!bases.length) return product.price_xof || 0;
  return Math.min(...bases.map((option) => (Number(option.price_xof) || 100) * BASE_MIN));
};

export function MenuCard({ product, options, vendor }) {
  const { addItem } = useCart();
  const hasBuilder = options.length > 0;
  const fromPrice = fromPriceOf(product, options);

  const quickAdd = () => {
    const result = addItem({ vendor, product, qty: 1, options: [] });
    if (result.conflict) {
      toast.error(
        `Votre panier contient déjà une commande chez ${result.vendorName}. Finalisez-la ou videz le panier.`,
      );
      return;
    }
    toast.success(`${product.name} ajouté au panier`);
  };

  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="aspect-[4/3] overflow-hidden bg-[var(--cendre-2)]">
        <Image
          src={product.image_url}
          alt={product.image_alt || product.name}
          fittingType="fill"
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col p-[var(--s4)]">
        <h3 className="font-titre text-[1.1rem]">{product.name}</h3>
        <p className="mt-[var(--s1)] text-[0.9rem] text-[var(--gris)]">{product.description}</p>

        {product.contains_pork ? (
          <p className="mt-[var(--s2)] text-[0.78rem] font-bold uppercase tracking-wide text-[var(--kpete)]">
            Contient du porc
          </p>
        ) : null}

        <div className="mt-auto pt-[var(--s3)]">
          <p className="mb-[var(--s2)] font-bold">
            {hasBuilder ? `Dès ${formatXof(fromPrice)}` : formatXof(product.price_xof)}
          </p>
          {product.is_available === false ? (
            <p className="border border-[var(--filet)] p-[var(--s2)] text-center text-[0.9rem] text-[var(--gris)]">
              Indisponible aujourd'hui
            </p>
          ) : hasBuilder ? (
            <MenuBuilder product={product} options={options} vendor={vendor} />
          ) : (
            <button type="button" className="btn btn-primary w-full" onClick={quickAdd}>
              Ajouter
            </button>
          )}
        </div>
      </div>
    </article>
  );
}