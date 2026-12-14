import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { applyAsVendor } from "@/lib/server-fns";

export function VendorApplicationForm() {
  const send = useServerFn(applyAsVendor);
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [position, setPosition] = useState(null);
  const [geoMessage, setGeoMessage] = useState("");

  const locate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoMessage("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setPosition({ lat: result.coords.latitude, lng: result.coords.longitude });
        setGeoMessage("Position enregistrée : elle place votre point de vente sur la carte.");
      },
      () =>
        setGeoMessage(
          "Position indisponible. L'équipe placera votre point de vente lors de la vérification.",
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      await send({
        data: {
          name: String(form.get("name")),
          commune: String(form.get("commune")),
          quartier: String(form.get("quartier") || ""),
          landmark: String(form.get("landmark") || ""),
          phone: String(form.get("phone")),
          description: String(form.get("description")),
          offers_pickup: form.get("offers_pickup") === "on",
          offers_delivery: form.get("offers_delivery") === "on",
          ...(position ? { latitude: position.lat, longitude: position.lng } : {}),
        },
      });
      toast.success("Demande envoyée. Un modérateur va l'examiner.");
      await router.invalidate();
    } catch (caught) {
      setError(caught?.message || "La demande n'a pas pu être envoyée.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <form onSubmit={submit} className="card space-y-[var(--s4)] p-[var(--s5)]">
        <div>
          <h2 className="font-titre text-[1.25rem]">Référencer mon activité</h2>
          <p className="mt-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
            Votre fiche est examinée par un modérateur avant publication. Le badge « Profil vérifié »
            est attribué après contrôle, jamais automatiquement.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="name">
            Nom public de l'activité
          </label>
          <input id="name" name="name" className="field" required maxLength={80} />
        </div>

        <div className="grid gap-[var(--s4)] sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="commune">
              Commune
            </label>
            <input id="commune" name="commune" className="field" required maxLength={60} />
          </div>
          <div>
            <label className="label" htmlFor="quartier">
              Quartier
            </label>
            <input id="quartier" name="quartier" className="field" maxLength={60} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="landmark">
            Repère d'accès
          </label>
          <input
            id="landmark"
            name="landmark"
            className="field"
            maxLength={160}
            placeholder="Ex. face à la station, après le carrefour"
          />
        </div>

        <div>
          <label className="label" htmlFor="phone">
            Téléphone
          </label>
          <input id="phone" name="phone" type="tel" className="field" required maxLength={30} />
          <p className="aide mt-[var(--s2)]">
            Jamais publié sur le site : il sert uniquement à la vérification par l'équipe.
          </p>
        </div>

        <div>
          <p className="label">Point de vente sur la carte</p>
          <div className="flex flex-wrap items-center gap-[var(--s2)]">
            <button type="button" className="btn btn-outline text-[0.9rem]" onClick={locate}>
              <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
              Utiliser ma position
            </button>
            <span className="text-[0.9rem] text-[var(--gris)]">
              {position
                ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`
                : "Aucune position enregistrée"}
            </span>
          </div>
          <p className="aide mt-[var(--s2)]">
            {geoMessage || "Carte OpenStreetMap, sans service payant."}
          </p>
        </div>

        <div>
          <label className="label" htmlFor="description">
            Présentation de votre activité
          </label>
          <textarea
            id="description"
            name="description"
            className="field"
            required
            minLength={20}
            maxLength={1200}
            placeholder="Ce que vous préparez, vos horaires habituels, vos spécialités."
          />
        </div>

        <fieldset>
          <legend className="label">Modes de réception</legend>
          <div className="space-y-[var(--s2)]">
            <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s3)]">
              <input type="checkbox" name="offers_pickup" defaultChecked className="h-[20px] w-[20px]" />
              Retrait sur place
            </label>
            <label className="flex min-h-[var(--cible-min)] items-center gap-[var(--s3)]">
              <input type="checkbox" name="offers_delivery" className="h-[20px] w-[20px]" />
              Remise au livreur envoyé par le client
            </label>
          </div>
        </fieldset>

        {error ? (
          <p className="border border-[var(--erreur)] p-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
            <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary w-full" disabled={pending}>
          {pending ? "Envoi…" : "Envoyer ma demande"}
        </button>
      </form>

      <aside className="border border-[var(--filet)] p-[var(--s5)]">
        <h2 className="font-titre text-[1.15rem]">Comment se passe la validation</h2>
        <ol className="mt-[var(--s3)] space-y-[var(--s3)] text-[0.95rem] text-[var(--gris)]">
          <li>
            <strong className="text-[var(--charbon)]">1. Demande.</strong> Vous renseignez votre
            activité et vos coordonnées.
          </li>
          <li>
            <strong className="text-[var(--charbon)]">2. Examen.</strong> Un modérateur vérifie la
            cohérence et peut demander des compléments.
          </li>
          <li>
            <strong className="text-[var(--charbon)]">3. Publication.</strong> Votre fiche devient
            publique et vous pouvez gérer vos produits et vos commandes.
          </li>
          <li>
            <strong className="text-[var(--charbon)]">4. Vérification.</strong> Le badge est attribué
            après contrôle de l'identité, de l'activité, de l'adresse et du téléphone.
          </li>
        </ol>
      </aside>
    </div>
  );
}