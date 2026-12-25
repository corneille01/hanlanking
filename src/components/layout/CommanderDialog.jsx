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
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";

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
          <div>
            <span className="label">Ville</span>
            <SingleSelectSheet
              label="Ville"
              placeholder="Toutes les villes"
              value={commune}
              onChange={(next) => {
                setCommune(next);
                setQuartier(TOUTES);
                setVendorId(TOUTES);
              }}
              options={[
                { value: TOUTES, label: "Toutes les villes" },
                ...communes.map((item) => ({ value: item, label: item })),
              ]}
            />
          </div>

          <div>
            <span className="label">Quartier</span>
            <SingleSelectSheet
              label="Quartier"
              placeholder="Tous les quartiers"
              value={quartier}
              onChange={(next) => {
                setQuartier(next);
                setVendorId(TOUTES);
              }}
              options={[
                { value: TOUTES, label: "Tous les quartiers" },
                ...quartiers.map((item) => ({ value: item, label: item })),
              ]}
            />
          </div>

          <div>
            <span className="label">Professionnel</span>
            <SingleSelectSheet
              label="Professionnel"
              placeholder={matching.length ? `Tous (${matching.length})` : "Aucun professionnel"}
              value={vendorId}
              onChange={setVendorId}
              options={[
                {
                  value: TOUTES,
                  label: matching.length ? `Tous (${matching.length})` : "Aucun professionnel",
                },
                ...matching.map((vendor) => ({
                  value: vendor.id,
                  label: `${vendor.name} · ${vendor.commune}${vendor.quartier ? ` (${vendor.quartier})` : ""}`,
                })),
              ]}
            />
          </div>

          <div>
            <span className="label">Catégorie</span>
            <SingleSelectSheet
              label="Catégorie"
              placeholder="Toute la carte"
              value={part}
              onChange={setPart}
              options={[
                { value: TOUTES, label: "Toute la carte" },
                ...categories.map((item) => ({ value: item.key, label: item.label })),
              ]}
            />
          </div>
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