export function Logo() {
  return (
    <span className="inline-flex items-center gap-[var(--s2)]">
      <span className="inline-block h-[10px] w-[10px] bg-braise" aria-hidden="true" />
      <span className="font-titre text-[1.3rem] font-extrabold leading-none tracking-[-0.02em]">
        HANLAN
      </span>
      <span className="font-titre text-[0.7rem] font-semibold leading-none text-[var(--gris)]">
        BÉNIN
      </span>
    </span>
  );
}