import { LocationButton } from "@/components/pro/LocationButton";
import { DeleteVendorButton } from "@/components/pro/DeleteVendorButton";
import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { updateVendorProfile } from "@/lib/server-fns";
import { Image } from "@/components/ui/image";
import { GeoPicker } from "@/components/geo/GeoPicker";
import { UploadField } from "@/components/pro/UploadField";
import { WEEK_DAYS, textToClosedDays } from "@/lib/benin-geo";
import { hoursInputs, hoursText } from "@/lib/opening";

/** Photo de profil + informations publiques du professionnel. */
export function ProProfilePanel({ vendor }) {
  const router = useRouter();
  const update = useServerFn(updateVendorProfile);
  const [busy, setBusy] = useState("");
  const [preview, setPreview] = useState(vendor.image_url || "");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [video, setVideo] = useState(vendor.video_url || "");
  const [promo, setPromo] = useState(vendor.promo_image_url || "");
  const closed = textToClosedDays(vendor.closed_days);
  const hours = hoursInputs(vendor.hours);

  const upload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choisissez une image (photo de téléphone ou fichier).");
      return;
    }
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      await update({ data: { image_url: file_url } });
      setPreview(file_url);
      toast.success("Photo de profil mise à jour.");
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "La photo n'a pas pu être envoyée.");
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async () => {
    setUploading(true);
    try {
      await update({ data: { image_url: "" } });
      setPreview("");
      toast.success("Photo supprimée.");
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "La photo n'a pas pu être supprimée.");
    } finally {
      setUploading(false);
    }
  };

  const locate = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setMessage("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    setMessage("Recherche de votre position…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await update({
            data: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
          });
          setMessage("Position enregistrée sur votre fiche publique.");
          await router.invalidate();
        } catch (caught) {
          setMessage(caught?.message || "La position n'a pas pu être enregistrée.");
        }
      },
      () => setMessage("Position refusée ou indisponible. Vous pouvez réessayer."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const save = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name) => String(form.get(name) || "").trim();
    const num = (name) => Number(form.get(name) || 0);
    setBusy("profile");
    try {
      await update({
        data: {
          name: text("name"),
          contact_name: text("contact_name"),
          tagline: text("tagline"),
          description: text("description"),
          commune: text("commune"),
          department: text("department"),
          arrondissement: text("arrondissement"),
          city: text("city"),
          quartier: text("quartier"),
          address: text("address"),
          landmark: text("landmark"),
          owner_name: text("owner_name"),
          owner_phone: text("owner_phone"),
          video_url: video,
          promo_image_url: promo,
          hours: hoursText(text("open_time"), text("close_time")),
          closed_days: form.getAll("closed_days").map(String).join(", "),
          delivery_zones: text("delivery_zones"),
          min_order_xof: num("min_order_xof"),
          prep_minutes: num("prep_minutes"),
          offers_pickup: form.get("offers_pickup") === "on",
          offers_delivery: form.get("offers_delivery") === "on",
        },
      });
      toast.success("Fiche mise à jour.");
      await router.invalidate();
    } catch (caught) {
      toast.error(caught?.message || "La fiche n'a pas pu être enregistrée.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-[var(--s4)]">
      <section className="card p-[var(--s4)]">
        <h3 className="font-titre text-[1.05rem]">Photo de profil</h3>
        <div className="mt-[var(--s3)] flex flex-wrap items-center gap-[var(--s4)]">
          <div className="h-[104px] w-[104px] shrink-0 overflow-hidden border border-[var(--filet)] bg-[var(--cendre-2)]">
            <Image
              src={preview}
              alt={`Photo de ${vendor.name}`}
              fittingType="fill"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-wrap gap-[var(--s2)]">
            <label className="btn btn-outline cursor-pointer text-[0.85rem]">
              <i className="fa-solid fa-upload" aria-hidden="true" />
              Choisir une photo
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading}
                onChange={(event) => upload(event.target.files?.[0])}
              />
            </label>
            <label className="btn btn-outline cursor-pointer text-[0.85rem]">
              <i className="fa-solid fa-camera" aria-hidden="true" />
              Prendre une photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                disabled={uploading}
                onChange={(event) => upload(event.target.files?.[0])}
              />
            </label>
            {preview ? (
              <button
                type="button"
                className="btn btn-danger text-[0.85rem]"
                disabled={uploading}
                onClick={removePhoto}
              >
                Supprimer
              </button>
            ) : null}
          </div>
        </div>
        <p className="aide mt-[var(--s2)]">
          {uploading
            ? "Envoi de la photo…"
            : "Photo affichée sur votre fiche publique. Une photo nette et lumineuse inspire confiance."}
        </p>
      </section>

      <section className="card p-[var(--s4)]">
        <h3 className="font-titre text-[1.05rem]">Informations publiques</h3>
        <form className="mt-[var(--s3)] grid gap-[var(--s3)] sm:grid-cols-2" onSubmit={save}>
          <label className="text-[0.85rem]">
            <span className="font-bold">Nom commercial</span>
            <input name="name" defaultValue={vendor.name} required maxLength={80} className="field mt-[2px]" />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Nom et prénom du responsable</span>
            <input name="contact_name" defaultValue={vendor.contact_name || ""} maxLength={80} className="field mt-[2px]" />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Nom du propriétaire</span>
            <input name="owner_name" defaultValue={vendor.owner_name || ""} maxLength={80} className="field mt-[2px]" />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Téléphone du propriétaire (jamais publié)</span>
            <input name="owner_phone" type="tel" defaultValue={vendor.owner_phone || ""} maxLength={30} className="field mt-[2px]" />
          </label>
          <label className="text-[0.85rem] sm:col-span-2">
            <span className="font-bold">Accroche</span>
            <input name="tagline" defaultValue={vendor.tagline || ""} maxLength={160} className="field mt-[2px]" />
          </label>
          <label className="text-[0.85rem] sm:col-span-2">
            <span className="font-bold">Présentation</span>
            <textarea
              name="description"
              defaultValue={vendor.description || ""}
              maxLength={1600}
              className="field mt-[2px] justifie"
            />
          </label>
          <div className="sm:col-span-2">
            <GeoPicker
              initial={{
                department: vendor.department,
                commune: vendor.commune,
                arrondissement: vendor.arrondissement,
                city: vendor.city,
                quartier: vendor.quartier,
                address: vendor.address,
              }}
            />
          </div>
          <label className="text-[0.85rem] sm:col-span-2">
            <span className="font-bold">Repère d'accès</span>
            <input name="landmark" defaultValue={vendor.landmark || ""} className="field mt-[2px]" />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Heure d'ouverture</span>
            <input
              name="open_time"
              type="time"
              defaultValue={hours.open}
              className="field mt-[2px]"
            />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Heure de fermeture</span>
            <input
              name="close_time"
              type="time"
              defaultValue={hours.close}
              className="field mt-[2px]"
            />
          </label>
          <fieldset className="text-[0.85rem] sm:col-span-2">
            <legend className="font-bold">Jours de fermeture</legend>
            <div className="mt-[var(--s2)] flex flex-wrap gap-x-[var(--s4)]">
              {WEEK_DAYS.map((day) => (
                <label key={day} className="flex min-h-[var(--cible-min)] items-center gap-[var(--s2)] capitalize">
                  <input
                    type="checkbox"
                    name="closed_days"
                    value={day}
                    defaultChecked={closed.includes(day)}
                    className="h-[18px] w-[18px]"
                  />
                  {day}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="text-[0.85rem]">
            <span className="font-bold">Minimum de commande (FCFA)</span>
            <input
              name="min_order_xof"
              type="number"
              min="0"
              defaultValue={vendor.min_order_xof || 0}
              className="field mt-[2px]"
            />
          </label>
          <label className="text-[0.85rem]">
            <span className="font-bold">Temps de préparation (min)</span>
            <input
              name="prep_minutes"
              type="number"
              min="0"
              defaultValue={vendor.prep_minutes || 0}
              className="field mt-[2px]"
            />
          </label>
          <label className="text-[0.85rem] sm:col-span-2">
            <span className="font-bold">Zones desservies par les livreurs</span>
            <input name="delivery_zones" defaultValue={vendor.delivery_zones || ""} className="field mt-[2px]" />
          </label>
          <label className="flex items-center gap-[var(--s2)] text-[0.9rem]">
            <input type="checkbox" name="offers_pickup" defaultChecked={vendor.offers_pickup !== false} />
            Retrait sur place
          </label>
          <label className="flex items-center gap-[var(--s2)] text-[0.9rem]">
            <input type="checkbox" name="offers_delivery" defaultChecked={Boolean(vendor.offers_delivery)} />
            Remise au livreur du client
          </label>
          <div className="grid gap-[var(--s3)] sm:col-span-2">
            <UploadField
              label="Vidéo de présentation"
              accept="video/*"
              value={video}
              onChange={setVideo}
              hint="Affichée sur votre fiche publique (stored publicly, anyone with the link can open it)."
            />
            <UploadField
              label="Image promotionnelle"
              accept="image/*"
              value={promo}
              onChange={setPromo}
              hint="Visuel affiché sur votre fiche publique."
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={busy === "profile"}>
              Enregistrer ma fiche
            </button>
          </div>
        </form>

        <div className="mt-[var(--s4)] border-t border-[var(--filet)] pt-[var(--s3)]">
          <h4 className="font-bold text-[0.95rem]">Localisation sur la carte</h4>
          <p className="aide">
            {vendor.latitude && vendor.longitude
              ? `Position enregistrée : ${Number(vendor.latitude).toFixed(4)}, ${Number(vendor.longitude).toFixed(4)}`
              : "Aucune position enregistrée pour l'instant."}
          </p>
          <button type="button" className="btn btn-outline mt-[var(--s2)] text-[0.85rem]" onClick={locate}>
            <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
            Utiliser ma position actuelle
          </button>
          <div className="mt-[var(--s2)] flex flex-wrap gap-2">
            <LocationButton
              initial={vendor.latitude && vendor.longitude ? [Number(vendor.latitude), Number(vendor.longitude)] : null}
              onPick={async (latitude, longitude) => {
                try {
                  await update({ data: { latitude, longitude } });
                  setMessage("Position enregistrée sur votre fiche publique.");
                  await router.invalidate();
                } catch (caught) {
                  setMessage(caught?.message || "La position n'a pas pu être enregistrée.");
                }
              }}
            />
            <DeleteVendorButton vendor={vendor} />
          </div>
          {message ? <p className="aide mt-[var(--s2)]">{message}</p> : null}
        </div>
      </section>
    </div>
  );
}