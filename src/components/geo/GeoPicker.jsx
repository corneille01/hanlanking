import { useState } from "react";
import {
  arrondissementsOf,
  citySuggestionsOf,
  communesOf,
  departmentOfCommune,
  DEPARTMENTS,
} from "@/lib/benin-geo";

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

  const communes = department ? communesOf(department) : [];
  const arrondissements = arrondissementsOf(commune);
  const cities = citySuggestionsOf(commune);

  return (
    <div className="grid gap-[var(--s3)] sm:grid-cols-2">
      <label className="text-[0.85rem]">
        <span className="font-bold">Département</span>
        <select
          name="department"
          className="field mt-[2px]"
          value={department}
          onChange={(event) => {
            setDepartment(event.target.value);
            setCommune("");
          }}
        >
          <option value="">Choisir un département</option>
          {DEPARTMENTS.map((item) => (
            <option key={item.code} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
      </label>

      <label className="text-[0.85rem]">
        <span className="font-bold">Commune</span>
        <select
          name="commune"
          className="field mt-[2px]"
          required
          value={commune}
          onChange={(event) => {
            const next = event.target.value;
            setCommune(next);
            const parent = departmentOfCommune(next);
            if (parent) setDepartment(parent.name);
          }}
        >
          <option value="">Choisir une commune</option>
          {(communes.length ? communes : departmentOfCommune(commune)?.communes || []).map(
            (item) => (
              <option key={item.code} value={item.name}>
                {item.name}
              </option>
            ),
          )}
        </select>
      </label>

      <label className="text-[0.85rem]">
        <span className="font-bold">Arrondissement</span>
        {arrondissements.length ? (
          <select
            name="arrondissement"
            className="field mt-[2px]"
            defaultValue={initial.arrondissement || ""}
          >
            <option value="">Choisir un arrondissement</option>
            {arrondissements.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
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
        <input
          name="quartier"
          list="quartiers-connus"
          className="field mt-[2px]"
          defaultValue={initial.quartier || ""}
          maxLength={80}
        />
        <datalist id="quartiers-connus">
          {quartierSuggestions.map((quartier) => (
            <option key={quartier} value={quartier} />
          ))}
        </datalist>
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