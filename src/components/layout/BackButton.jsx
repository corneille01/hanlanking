import { useRouter } from "@tanstack/react-router";

/** Retour à l'écran précédent, cible tactile de 44px, pour les écrans secondaires. */
export function BackButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      // Ouverture directe (lien, notification) : pas d'historique, retour à l'accueil.
      onClick={() =>
        router.history.canGoBack() ? router.history.back() : router.navigate({ to: "/" })
      }
      aria-label="Revenir à l'écran précédent"
      className="btn btn-quiet h-[var(--cible-min)] w-[var(--cible-min)] shrink-0 px-0"
    >
      <i className="fa-solid fa-arrow-left" aria-hidden="true" />
    </button>
  );
}