import { useEffect, useState } from "react";

/**
 * Affiche ou masque le bouton « Écouter » de la page. Le choix est conservé sur
 * l'appareil : le bouton revient de lui-même à la visite suivante.
 */
export function ReaderToggle() {
  const [hidden, setHidden] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported("speechSynthesis" in window);
    const read = () => setHidden(window.localStorage.getItem("hanlan-reader-hidden") === "1");
    read();
    window.addEventListener("hanlan-reader-visibility", read);
    return () => window.removeEventListener("hanlan-reader-visibility", read);
  }, []);

  if (!supported) return null;

  const toggle = () => {
    window.localStorage.setItem("hanlan-reader-hidden", hidden ? "0" : "1");
    window.dispatchEvent(new Event("hanlan-reader-visibility"));
  };

  return (
    <section className="card mt-[var(--s5)] p-[var(--s4)]">
      <h2 className="font-titre text-[1.1rem]">Lecture vocale</h2>
      <p className="aide mt-[var(--s1)]">
        Le bouton « Écouter » lit la page à voix haute. Masquez-le pour libérer l'écran, il se
        réaffiche quand vous le souhaitez.
      </p>
      <button
        type="button"
        className="btn btn-outline mt-[var(--s3)]"
        onClick={toggle}
        aria-pressed={!hidden}
      >
        <i className={`fa-solid ${hidden ? "fa-eye" : "fa-eye-slash"}`} aria-hidden="true" />
        {hidden ? "Afficher le bouton Écouter" : "Masquer le bouton Écouter"}
      </button>
    </section>
  );
}