import { useEffect, useState } from "react";
import {
  arrondissementsOf,
  citySuggestionsOf,
  communesOf,
  departmentOfCommune,
  DEPARTMENTS,
} from "@/lib/benin-geo";
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";

/**
 * Sélection guidée du lieu : département → commune → arrondissement, puis
 * ville/localité et quartier. Le département se déduit de la commune choisie.
 * Les champs restent soumis dans le formulaire parent (attributs `name`).
 */
export function GeoPicker({ initial = {}, quartierSuggestions = [] }) {
  const initialDepartment =
    initial.department || departmentOfCommune(initial.commune)?.name || "";
  const [department, setDepartment] = useState(initialDepartment);
  const [commune, setCommune] = useState(initial.commune || "");
  const [arrondissement, setArrondissement] = useState(initial.arrondissement || "");

  const [quartier, setQuartier] = useState(initial.quartier || "");
  const [other, setOther] = useState(false);
  const [hierarchy, setHierarchy] = useState(null);

  // Chargé à part : la liste complète des quartiers est volumineuse.
  useEffect(() => {
    import("@/lib/benin-quartiers.json").then((module) => setHierarchy(module.default));
  }, []);

  const communes = department ? communesOf(department) : [];
  const local = hierarchy?.[commune];
  const arrondissements = local ? Object.keys(local) : arrondissementsOf(commune);
  const listed = local?.[arrondissement] || [];
  // Une valeur déjà enregistrée reste proposée, même absente de la liste.
  const quartiers = quartier && !listed.includes(quartier) ? [quartier, ...listed] : listed;
  const cities = citySuggestionsOf(commune);

  return (
    <div className="grid gap-[var(--s3)] sm:grid-cols-2">
      <label className="text-[0.85rem]">
        <span className="font-bold">Département</span>
        <SingleSelectSheet
          name="department"
          label="Département"
          placeholder="Choisir un département"
          value={department}
          onChange={(next) => {
            setDepartment(next);
            setCommune("");
            setArrondissement("");
            setQuartier("");
          }}
          options={[
            { value: "", label: "Choisir un département" },
            ...DEPARTMENTS.map((item) => ({ value: item.name, label: item.name })),
          ]}
        />
      </label>

      <label className="text-[0.85rem]">
        <span className="font-bold">Commune</span>
        <SingleSelectSheet
          name="commune"
          label="Commune"
          placeholder="Choisir une commune"
          value={commune}
          onChange={(next) => {
            setCommune(next);
            setArrondissement("");
            setQuartier("");
            const parent = departmentOfCommune(next);
            if (parent) setDepartment(parent.name);
          }}
          options={[
            { value: "", label: "Choisir une commune" },
            ...(communes.length ? communes : departmentOfCommune(commune)?.communes || []).map(
              (item) => ({ value: item.name, label: item.name }),
            ),
          ]}
        />
      </label>

      <label className="text-[0.85rem]">
        <span className="font-bold">Arrondissement</span>
        {arrondissements.length ? (
          <SingleSelectSheet
            name="arrondissement"
            label="Arrondissement"
            placeholder="Choisir un arrondissement"
            value={arrondissement}
            onChange={(next) => {
              setArrondissement(next);
              setQuartier("");
              setOther(false);
            }}
            options={[
              { value: "", label: "Choisir un arrondissement" },
              ...arrondissements.map((item) => ({ value: item, label: item })),
            ]}
          />
        ) : (
          <input
            name="arrondissement"
            className="field mt-[2px]"
            defaultValue={initial.arrondissement || ""}
            maxLength={80}
            placeholder={commune ? "Facultatif" : "Choisissez d'abord une commune"}
          />
        )}
      </label>

      <label className="text-[0.85rem]">
        <span className="font-bold">Ville ou localité</span>
        <input
          name="city"
          list="villes-commune"
          className="field mt-[2px]"
          defaultValue={initial.city || ""}
          maxLength={80}
          placeholder={commune || "Ville ou localité"}
        />
        <datalist id="villes-commune">
          {cities.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
      </label>

      <label className="text-[0.85rem]">
        <span className="font-bold">Quartier</span>
        {listed.length && !other ? (
          <SingleSelectSheet
            name="quartier"
            label="Quartier"
            placeholder="Choisir un quartier"
            value={quartier}
            onChange={(next) => {
              if (next === "__autre__") {
                setOther(true);
                setQuartier("");
              } else setQuartier(next);
            }}
            options={[
              { value: "", label: "Choisir un quartier" },
              ...quartiers.map((item) => ({ value: item, label: item })),
              { value: "__autre__", label: "Autre (saisir)" },
            ]}
          />
        ) : (
          <>
            <input
              name="quartier"
              list="quartiers-connus"
              className="field mt-[2px]"
              value={quartier}
              onChange={(event) => setQuartier(event.target.value)}
              maxLength={80}
            />
            <datalist id="quartiers-connus">
              {quartierSuggestions.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </>
        )}
      </label>

      <label className="text-[0.85rem] sm:col-span-2">
        <span className="font-bold">Adresse précise</span>
        <input
          name="address"
          className="field mt-[2px]"
          defaultValue={initial.address || ""}
          maxLength={160}
          placeholder="Rue, carrefour, numéro de parcelle"
        />
      </label>
    </div>
  );
}