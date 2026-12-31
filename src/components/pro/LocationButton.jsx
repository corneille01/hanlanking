import { lazy, Suspense, useState } from "react";

const LocationMap = lazy(() => import("@/components/pro/LocationMap"));

export function LocationButton({ initial, onPick }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-outline text-[0.85rem]" onClick={() => setOpen(true)}>
        Choisir sur la carte
      </button>
      {open ? (
        <Suspense fallback={<p role="status">Chargement de la carte…</p>}>
          <LocationMap
            initial={initial}
            onClose={() => setOpen(false)}
            onValidate={([lat, lng]) => {
              setOpen(false);
              onPick(lat, lng);
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
