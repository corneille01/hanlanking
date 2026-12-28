import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { applyAsVendor } from "@/lib/server-fns";
import { GeoPicker } from "@/components/geo/GeoPicker";
import { UploadField } from "@/components/pro/UploadField";
import { WEEK_DAYS, closedDaysToText } from "@/lib/benin-geo";
import { hoursText } from "@/lib/opening";

const CATEGORIES = [
  "Grillard",
  "Restaurant",
  "Traiteur",
  "Vente à emporter",
  "Producteur",
  "Autre",
];

/**
 * Formulaire guidé de référencement : activité, localisation issue du
 * référentiel béninois, contacts (dont le numéro du propriétaire, jamais
 * publié), horaires, médias et justificatifs.
 */
export function VendorApplicationForm({ onCreated }) {
  const send = useServerFn(applyAsVendor);
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [position, setPosition] = useState(null);

  // Coordonnées saisies à la main : un professionnel peut référencer un point
  // de vente sans être sur place au moment de l'enregistrement.
  const applyCoords = (lat, lng) => {
    const rawLat = String(lat ?? "").trim();
    const rawLng = String(lng ?? "").trim();
    if (!rawLat || !rawLng) return;
    const la = Number(rawLat.replace(",", "."));
    const ln = Number(rawLng.replace(",", "."));
    if (!Number.isFinite(la) || !Number.isFinite(ln)) return;
    if (Math.abs(la) > 90 || Math.abs(ln) > 180) return;
    setPosition({ lat: la, lng: ln });
  };
  const [geoMessage, setGeoMessage] = useState("");
  const [closedDays, setClosedDays] = useState([]);
  const [photo, setPhoto] = useState("");
  const [video, setVideo] = useState("");
  const [proof, setProof] = useState("");

  const toggleDay = (day) =>
    setClosedDays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day],
    );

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
    // La localisation complète est obligatoire : elle place le point de vente
    // et permet de refuser un doublon dans la même commune.
    const place = ["department", "commune", "arrondissement"].map((key) =>
      String(form.get(key) || "").trim(),
    );
    if (place.some((value) => !value)) {
      setError(
        "Choisissez le département, la commune et l'arrondissement : sans eux, votre point de vente ne peut pas être placé ni contrôlé.",
      );
      return;
    }
    setPending(true);
    setError("");
    try {
      await send({
        data: {
          name: String(form.get("name")),
          ifu: String(form.get("ifu") || "").trim(),
          category: String(form.get("category") || "Grillard"),
          contact_name: String(form.get("contact_name") || ""),
          description: String(form.get("description")),
          department: String(form.get("department") || ""),
          commune: String(form.get("commune")),
          arrondissement: String(form.get("arrondissement") || ""),
          city: String(form.get("city") || ""),
          quartier: String(form.get("quartier") || ""),
          address: String(form.get("address") || ""),
          landmark: String(form.get("landmark") || ""),
          phone: String(form.get("phone")),
          email: String(form.get("email") || ""),
          owner_name: String(form.get("owner_name") || ""),
          owner_phone: String(form.get("owner_phone") || ""),
          hours: hoursText(
            String(form.get("open_time") || ""),
            String(form.get("close_time") || ""),
          ),
          closed_days: closedDaysToText(closedDays),
          prep_minutes: Number(form.get("prep_minutes") || 0),
          min_order_xof: Number(form.get("min_order_xof") || 0),
          image_url: photo,
          video_url: video,
          proof_uri: proof,
          offers_pickup: form.get("offers_pickup") === "on",
          offers_delivery: form.get("offers_delivery") === "on",
          ...(position ? { latitude: position.lat, longitude: position.lng } : {}),
        },
      });
      toast.success("Demande envoyée. Un modérateur va l'examiner.");
      await router.invalidate();
      onCreated?.();
    } catch (caught) {
      setError(caught?.message || "La demande n'a pas pu être envoyée.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mt-[var(--s5)] grid gap-[var(--s5)] lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <form onSubmit={submit} className="card space-y-[var(--s5)] p-[var(--s5)]">
        <div>
          <h2 className="font-titre text-[1.25rem]">Référencer mon activité</h2>
          <p className="mt-[var(--s2)] text-[0.95rem] text-[var(--gris)]">
            Votre fiche est examinée par un modérateur avant publication. Le badge « Profil vérifié »
            est attribué après contrôle, jamais automatiquement.
          </p>
        </div>

        <section className="space-y-[var(--s3)]">
          <h3 className="font-titre text-[1.05rem] uppercase tracking-[0.02em]">1. Votre activité</h3>
          <div className="grid gap-[var(--s3)] sm:grid-cols-2">
            <label className="text-[0.85rem]">
              <span className="font-bold">Nom commercial</span>
              <input name="name" className="field mt-[2px]" required maxLength={80} />
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Numéro IFU</span>
              <input
                name="ifu"
                className="field mt-[2px]"
                required
                minLength={8}
                maxLength={20}
                placeholder="Ex. 3202400000000"
              />
              <span className="aide">
                Identifiant fiscal de l'activité : il empêche qu'elle soit référencée deux fois.
              </span>
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Catégorie</span>
              <select name="category" className="field mt-[2px]" defaultValue="Grillard">
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[0.85rem] sm:col-span-2">
              <span className="font-bold">Présentation</span>
              <textarea
                name="description"
                className="field mt-[2px] justifie"
                required
                minLength={20}
                maxLength={1200}
                placeholder="Ce que vous préparez, vos spécialités, ce qui vous distingue."
              />
            </label>
          </div>
        </section>

        <section className="space-y-[var(--s3)]">
          <h3 className="font-titre text-[1.05rem] uppercase tracking-[0.02em]">
            2. Localisation
          </h3>
          <p className="text-[0.85rem] text-[var(--gris)]">
            Département, commune et arrondissement sont obligatoires. Ils placent votre point de
            vente sur la carte et évitent les fiches en double.
          </p>
          <GeoPicker initial={{}} />
          <label className="text-[0.85rem]">
            <span className="font-bold">Repère d'accès</span>
            <input
              name="landmark"
              className="field mt-[2px]"
              maxLength={160}
              placeholder="Ex. face à la station, après le carrefour"
            />
          </label>
          <div>
            <p className="font-bold text-[0.85rem]">Point de vente sur la carte</p>
            <div className="mt-[var(--s2)] flex flex-wrap items-center gap-[var(--s2)]">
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
            <div className="mt-[var(--s3)] grid gap-[var(--s2)] sm:grid-cols-2">
              <label className="text-[0.85rem]">
                <span className="font-bold">Latitude</span>
                <input
                  name="latitude"
                  type="number"
                  step="0.00001"
                  inputMode="decimal"
                  className="field mt-[2px]"
                  placeholder="6.49686"
                  onChange={(event) =>
                    applyCoords(event.target.value, event.target.form?.longitude?.value)
                  }
                />
              </label>
              <label className="text-[0.85rem]">
                <span className="font-bold">Longitude</span>
                <input
                  name="longitude"
                  type="number"
                  step="0.00001"
                  inputMode="decimal"
                  className="field mt-[2px]"
                  placeholder="2.62885"
                  onChange={(event) =>
                    applyCoords(event.target.form?.latitude?.value, event.target.value)
                  }
                />
              </label>
            </div>
            <p className="aide mt-[var(--s2)]">
              Si vous n'êtes pas sur place, saisissez les coordonnées du point de vente à la main.
              Une même enseigne peut avoir plusieurs points de vente : ils doivent se trouver à des
              endroits différents.
            </p>
            <p className="aide mt-[var(--s2)]">
              {geoMessage || "Carte OpenStreetMap, sans service payant."}
            </p>
          </div>
        </section>

        <section className="space-y-[var(--s3)]">
          <h3 className="font-titre text-[1.05rem] uppercase tracking-[0.02em]">3. Contacts</h3>
          <div className="grid gap-[var(--s3)] sm:grid-cols-2">
            <label className="text-[0.85rem]">
              <span className="font-bold">Numéro professionnel</span>
              <input name="phone" type="tel" className="field mt-[2px]" required maxLength={30} />
              <span className="aide">Jamais publié : il sert à la vérification.</span>
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Adresse électronique</span>
              <input name="email" type="email" className="field mt-[2px]" maxLength={120} />
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Nom du propriétaire</span>
              <input name="owner_name" className="field mt-[2px]" maxLength={80} />
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Téléphone personnel du propriétaire</span>
              <input name="owner_phone" type="tel" className="field mt-[2px]" maxLength={30} />
              <span className="aide">Jamais publié, conservé pour la vérification.</span>
            </label>
            <label className="text-[0.85rem] sm:col-span-2">
              <span className="font-bold">Nom et prénom du responsable sur place</span>
              <input name="contact_name" className="field mt-[2px]" maxLength={80} />
            </label>
          </div>
        </section>

        <section className="space-y-[var(--s3)]">
          <h3 className="font-titre text-[1.05rem] uppercase tracking-[0.02em]">
            4. Horaires et service
          </h3>
          <div className="grid gap-[var(--s3)] sm:grid-cols-2">
            <label className="text-[0.85rem]">
              <span className="font-bold">Heure d'ouverture</span>
              <input
                name="open_time"
                type="time"
                defaultValue="11:00"
                className="field mt-[2px]"
                required
              />
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Heure de fermeture</span>
              <input
                name="close_time"
                type="time"
                defaultValue="22:00"
                className="field mt-[2px]"
                required
              />
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Temps de préparation (minutes)</span>
              <input name="prep_minutes" type="number" min="0" max="600" className="field mt-[2px]" />
            </label>
            <label className="text-[0.85rem]">
              <span className="font-bold">Minimum de commande (FCFA)</span>
              <input name="min_order_xof" type="number" min="0" max="100000" className="field mt-[2px]" />
            </label>
          </div>

          <fieldset className="text-[0.85rem]">
            <legend className="font-bold">Jours de fermeture</legend>
            <div className="mt-[var(--s2)] flex flex-wrap gap-x-[var(--s4)]">
              {WEEK_DAYS.map((day) => (
                <label key={day} className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] capitalize">
                  <input
                    type="checkbox"
                    className="h-[18px] w-[18px]"
                    checked={closedDays.includes(day)}
                    onChange={() => toggleDay(day)}
                  />
                  {day}
                </label>
              ))}
            </div>
          </fieldset>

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
        </section>

        <section className="space-y-[var(--s3)]">
          <h3 className="font-titre text-[1.05rem] uppercase tracking-[0.02em]">
            5. Photos et justificatifs
          </h3>
          <UploadField
            label="Photographie du point de vente"
            accept="image/*"
            value={photo}
            onChange={setPhoto}
            hint="Affichée sur votre fiche publique (stored publicly, anyone with the link can open it)."
          />
          <UploadField
            label="Vidéo de présentation"
            accept="video/*"
            value={video}
            onChange={setVideo}
            hint="Facultative, affichée sur votre fiche publique."
          />
          <UploadField
            label="Justificatif d'activité"
            accept="image/*,application/pdf"
            kind="private"
            value={proof}
            onChange={setProof}
            hint="Pièce d'identité, registre ou facture. Conservée en privé (stored privately), visible seulement par la modération."
          />
        </section>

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
            activité, votre localisation et vos coordonnées.
          </li>
          <li>
            <strong className="text-[var(--charbon)]">2. Examen.</strong> Un modérateur vérifie la
            cohérence, l'adresse et le justificatif, et peut demander des compléments.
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
        <p className="aide mt-[var(--s3)]">
          Le numéro professionnel et le numéro personnel du propriétaire ne sont jamais publiés :
          les clients passent par la messagerie de la plateforme.
        </p>
      </aside>
    </div>
  );
}