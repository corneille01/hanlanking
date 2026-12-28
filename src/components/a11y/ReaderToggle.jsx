import useReaderVisibility from "@/hooks/useReaderVisibility";

/**
 * Affiche ou masque le bouton « Écouter » de la page. Le choix est conservé sur
 * l'appareil et modifiable depuis le menu et le pied de page, même sans compte.
 */
export function ReaderToggle() {
  const { hidden, supported, setHidden } = useReaderVisibility();
  if (!supported) return null;
  const toggle = () => setHidden(!hidden);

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