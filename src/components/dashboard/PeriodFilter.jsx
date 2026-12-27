import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toDateInput } from "@/lib/period";

/**
 * Filtre de période par dates de début et de fin. La navigation ne remonte
 * jamais la page : le professionnel reste là où il lisait ses chiffres.
 */
export function PeriodFilter({ du, au, from, to, path }) {
  const navigate = useNavigate();
  const [start, setStart] = useState(du || toDateInput(from));
  const [end, setEnd] = useState(au || toDateInput(to));

  useEffect(() => {
    setStart(du || toDateInput(from));
  }, [du, from]);
  useEffect(() => {
    setEnd(au || toDateInput(to));
  }, [au, to]);

  const apply = (nextStart, nextEnd) => {
    navigate({
      to: path,
      replace: true,
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        periode: "custom",
        du: nextStart || undefined,
        au: nextEnd || undefined,
      }),
    });
  };

  return (
    <div className="mt-[var(--s4)] flex flex-wrap items-end justify-center gap-[var(--s2)]">
      <label className="w-[calc(50%-4px)] min-w-[132px] text-[0.85rem]">
        <span className="font-bold">Du</span>
        <input
          type="date"
          className="field mt-[2px]"
          value={start}
          max={end || undefined}
          onChange={(event) => {
            const value = event.target.value;
            setStart(value);
            if (value && end) apply(value, end);
          }}
        />
      </label>
      <label className="w-[calc(50%-4px)] min-w-[132px] text-[0.85rem]">
        <span className="font-bold">Au</span>
        <input
          type="date"
          className="field mt-[2px]"
          value={end}
          min={start || undefined}
          onChange={(event) => {
            const value = event.target.value;
            setEnd(value);
            if (value && start) apply(start, value);
          }}
        />
      </label>
    </div>
  );
}