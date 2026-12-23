import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getCommanderOptions } from "@/lib/server-fns";

const TOUTES = "";

/**
 * Parcours « COMMANDER » : ville, quartier, professionnel puis catégorie.
 * Tout se passe dans l'application, aucune sortie vers un site tiers.
 */
export function CommanderDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const loadOptions = useServerFn(getCommanderOptions);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");
  const [commune, setCommune] = useState(TOUTES);
  const [quartier, setQuartier] = useState(TOUTES);
  const [vendorId, setVendorId] = useState(TOUTES);
  const [part, setPart] = useState(TOUTES);

  useEffect(() => {
    if (!open || options) return undefined;
    let alive = true;
    loadOptions()
      .then((data) => {
        if (alive) setOptions(data);
      })
      .catch(() => {
        if (alive) setError("L'annuaire n'a pas pu être chargé. Réessayez dans un instant.");
      });
    return () => {
      alive = false;
    };
  }, [open, options]);

  const vendors = options?.vendors || [];
  const communes = options?.communes || [];
  const categories = options?.categories || [];

  const quartiers = useMemo(() => {
    const list = vendors
      .filter((vendor) => !commune || vendor.commune === commune)
      .map((vendor) => vendor.quartier)
      .filter(Boolean);
    return [...new Set(list)].sort();
  }, [vendors, commune]);

  const matching = useMemo(
    () =>
      vendors.filter(
        (vendor) =>
          (!commune || vendor.commune === commune) &&
          (!quartier || vendor.quartier === quartier),
      ),
    [vendors, commune, quartier],
  );

  const selectedVendor =
    matching.find((vendor) => vendor.id === vendorId) ||
    vendors.find((vendor) => vendor.id === vendorId) ||
    null;

  const go = () => {
    if (selectedVendor) {
      navigate({
        to: "/vendeurs/$slug",
        params: { slug: selectedVendor.slug },
        search: part ? { part } : {},
        hash: "carte",
      });
    } else {
      navigate({
        to: "/vendeurs",
        search: {
          ...(commune ? { commune } : {}),
          ...(quartier ? { q: quartier } : {}),
        },
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-[var(--filet)] bg-[var(--surface)]">
        <DialogHeader>
          <DialogTitle className="font-titre text-[1.25rem]">Commander</DialogTitle>
          <DialogDescription className="text-[0.9rem] text-[var(--gris)]">
            Choisissez une ville, un quartier, un professionnel puis une catégorie de produits ou de
            services.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-[var(--s2)] grid gap-[var(--s3)]">
          <label className="block">
            <span className="label">Ville</span>
            <select
              className="field"
              value={commune}
              onChange={(event) => {
                setCommune(event.target.value);
                setQuartier(TOUTES);
                setVendorId(TOUTES);
              }}
            >
              <option value={TOUTES}>Toutes les villes</option>
              {communes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="label">Quartier</span>
            <select
              className="field"
              value={quartier}
              onChange={(event) => {
                setQuartier(event.target.value);
                setVendorId(TOUTES);
              }}
            >
              <option value={TOUTES}>Tous les quartiers</option>
              {quartiers.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="label">Professionnel</span>
            <select
              className="field"
              value={vendorId}
              onChange={(event) => setVendorId(event.target.value)}
            >
              <option value={TOUTES}>
                {matching.length ? `Tous (${matching.length})` : "Aucun professionnel"}
              </option>
              {matching.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name} · {vendor.commune}
                  {vendor.quartier ? ` (${vendor.quartier})` : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="label">Catégorie</span>
            <select className="field" value={part} onChange={(event) => setPart(event.target.value)}>
              <option value={TOUTES}>Toute la carte</option>
              {categories.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error ? <p className="text-[0.9rem] text-[var(--erreur)]">{error}</p> : null}

        <p className="aide">
          {selectedVendor
            ? `Vous ouvrez la carte de ${selectedVendor.name}.`
            : `${matching.length} professionnel(s) correspondent à votre recherche.`}
        </p>

        <div className="flex flex-col gap-[var(--s2)] sm:flex-row">
          <button type="button" className="btn btn-commander flex-1" onClick={go} disabled={!options}>
            {selectedVendor ? "Ouvrir sa carte" : "Voir les professionnels"}
          </button>
          <button type="button" className="btn btn-outline flex-1" onClick={() => onOpenChange(false)}>
            Fermer
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}