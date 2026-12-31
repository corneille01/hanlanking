import { useEffect, useState } from "react";
import { communesOf, departmentOfCommune, DEPARTMENTS } from "@/lib/benin-geo";
import { SingleSelectSheet } from "@/components/forms/SingleSelectSheet";

/** Liste fermée : aucune saisie libre, donc aucune faute d'orthographe. */
function Choice({ name, label, value, items, onChange, waiting }) {
  // Une valeur enregistrée avant le référentiel reste proposée, pour ne pas l'effacer.
  const all = value && !items.includes(value) ? [value, ...items] : items;
  return (
    <label className="text-[0.85rem]">
      <span className="font-bold">{label}</span>
      <SingleSelectSheet
        name={name}
        label={label}
        placeholder={all.length ? "Choisir dans la liste" : waiting}
        value={value}
        onChange={onChange}
        options={[{ value: "", label: "Choisir dans la liste" }, ...all.map((item) => ({ value: item, label: item }))]}
      />
    </label>
  );
}

/**
 * Sélection guidée du lieu : département → commune → arrondissement → quartier.
 * Les champs restent soumis dans le formulaire parent (attributs `name`).
 */
export function GeoPicker({ initial = {}, withAddress = true }) {
  const [department, setDepartment] = useState(initial.department || departmentOfCommune(initial.commune)?.name || "");
  const [commune, setCommune] = useState(initial.commune || "");
  const [arrondissement, setArrondissement] = useState(initial.arrondissement || "");
  const [quartier, setQuartier] = useState(initial.quartier || "");
  const [places, setPlaces] = useState({});

  // Référentiel chargé à la demande : il n'alourdit pas les autres pages.
  useEffect(() => {
    import("@/lib/benin-quartiers.json").then((module) => setPlaces(module.default));
  }, []);

  const communes = department ? communesOf(department).map((item) => item.name) : [];
  const arrondissements = Object.keys(places[commune] || {});
  const quartiers = places[commune]?.[arrondissement] || [];

  return (
    <div className="grid gap-[var(--s3)] sm:grid-cols-2">
      <Choice
        name="department"
        label="Département"
        value={department}
        items={DEPARTMENTS.map((item) => item.name)}
        onChange={(next) => { setDepartment(next); setCommune(""); setArrondissement(""); setQuartier(""); }}
      />
      <Choice
        name="commune"
        label="Commune"
        value={commune}
        items={communes}
        waiting="Choisissez d'abord un département"
        onChange={(next) => { setCommune(next); setArrondissement(""); setQuartier(""); }}
      />
      <Choice
        name="arrondissement"
        label="Arrondissement"
        value={arrondissement}
        items={arrondissements}
        waiting="Choisissez d'abord une commune"
        onChange={(next) => { setArrondissement(next); setQuartier(""); }}
      />
      <Choice
        name="quartier"
        label="Quartier ou village"
        value={quartier}
        items={quartiers}
        waiting="Choisissez d'abord un arrondissement"
        onChange={setQuartier}
      />
      {/* La ville suit la commune : plus de saisie libre. */}
      <input type="hidden" name="city" value={commune === initial.commune ? initial.city || commune : commune} />

      {withAddress ? (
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
      ) : null}
    </div>
  );
}
