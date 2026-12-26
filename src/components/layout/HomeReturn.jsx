import { Link, useRouterState } from "@tanstack/react-router";

/** Bouton de retour à l'accueil, affiché sur toutes les pages sauf l'accueil. */
export function HomeReturn() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (pathname === "/") return null;

  return (
    <div className="u-container py-[var(--s5)] text-center">
      <Link to="/" className="btn btn-outline">
        <i className="fa-solid fa-house" aria-hidden="true" />
        Retour à l'accueil
      </Link>
    </div>
  );
}