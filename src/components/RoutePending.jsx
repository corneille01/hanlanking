/**
 * Écran de chargement d'une page.
 * Il est déclaré comme pendingComponent par défaut du routeur : le serveur et le
 * navigateur enveloppent alors chaque page dans la même limite de chargement,
 * ce qui évite toute divergence d'hydratation sur les pages différées.
 */
export function RoutePending() {
  return (
    <div className="u-container py-[var(--s6)]" role="status" aria-live="polite">
      <p className="text-[0.95rem] text-[var(--gris)]">
        <i className="fa-solid fa-spinner fa-spin mr-[var(--s2)]" aria-hidden="true" />
        Chargement de la page…
      </p>
    </div>
  );
}