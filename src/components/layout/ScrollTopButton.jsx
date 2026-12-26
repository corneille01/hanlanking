import { useEffect, useState } from "react";

/** Flèche flottante de retour en haut, affichée après un premier défilement. */
export function ScrollTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Remonter en haut de la page"
      className="fixed left-[var(--s3)] z-40 inline-flex h-[var(--cible-min)] w-[var(--cible-min)] items-center justify-center border border-[var(--filet)] bg-[var(--surface)] text-[var(--kpete)] shadow-[0_2px_10px_var(--filet)]"
      style={{ bottom: "calc(150px + env(safe-area-inset-bottom, 0px))" }}
    >
      <i className="fa-solid fa-arrow-up" aria-hidden="true" />
    </button>
  );
}