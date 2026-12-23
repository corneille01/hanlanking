/** Étoiles de notation, en lecture et en saisie. */
export function Stars({ value = 0, count = 0, size = "0.95rem", showLabel = true }) {
  const rounded = Math.round(Number(value) || 0);

  return (
    <span className="inline-flex items-center gap-[6px]">
      <span className="inline-flex" aria-hidden="true" style={{ fontSize: size }}>
        {[1, 2, 3, 4, 5].map((step) => (
          <i
            key={step}
            className={
              step <= rounded
                ? "fa-solid fa-star text-[var(--gari)]"
                : "fa-regular fa-star text-[var(--trait)]"
            }
          />
        ))}
      </span>
      {showLabel ? (
        <span className="text-[0.85rem] text-[var(--gris)]">
          {count
            ? `${Number(value).toFixed(1).replace(".", ",")} sur 5 · ${count} avis`
            : "Pas encore d'avis"}
        </span>
      ) : null}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="flex items-center gap-[var(--s1)]" role="group" aria-label="Votre note">
      {[1, 2, 3, 4, 5].map((step) => (
        <button
          key={step}
          type="button"
          onClick={() => onChange(step)}
          aria-label={`${step} étoile${step > 1 ? "s" : ""} sur 5`}
          aria-pressed={value === step}
          className="btn btn-quiet h-[48px] w-[48px] p-0 text-[1.15rem]"
        >
          <i
            className={
              step <= value
                ? "fa-solid fa-star text-[var(--gari)]"
                : "fa-regular fa-star text-[var(--trait)]"
            }
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}