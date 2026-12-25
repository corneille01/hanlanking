import { Link, useRouterState } from "@tanstack/react-router";
import { useCart } from "@/lib/CartContext";
import { useAuth } from "@/lib/AuthContext";
import { useIsNativeApp } from "@/lib/nativeApp";

const TABS = [
  { to: "/", label: "Accueil", full: "Accueil", icon: "fa-house" },
  { to: "/vendeurs", label: "Pros", full: "Professionnels", icon: "fa-store" },
  { to: "/panier", label: "Panier", full: "Panier", icon: "fa-basket-shopping" },
  { to: "/compte", label: "Compte", full: "Mon compte", icon: "fa-user" },
];

const isActive = (pathname, to) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

/**
 * Barre d'onglets de l'application installée : flottante, à 8px du bas et des
 * côtés. Le site dans un navigateur ne l'affiche jamais.
 */
export function BottomTabs() {
  const native = useIsNativeApp();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { count } = useCart();
  const { isAuthenticated } = useAuth();

  if (!native) return null;

  return (
    <nav
      aria-label="Navigation de l'application"
      className="fixed inset-x-[8px] bottom-[8px] z-30 flex items-stretch border border-[var(--filet)] bg-[var(--surface)] shadow-[0_-2px_14px_var(--filet)] lg:hidden"
      style={{ paddingBottom: "max(10px, calc(env(safe-area-inset-bottom, 0px) - 8px))" }}
    >
      {TABS.map((tab) => {
        const active = isActive(pathname, tab.to);
        const badge = tab.to === "/panier" && count > 0 ? count : 0;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-[var(--cible-min)] flex-1 flex-col items-center justify-center gap-[2px] px-[var(--s1)] text-[0.875rem] font-semibold leading-[1.15] ${
              active ? "text-[var(--kpete)]" : "text-[var(--gris)]"
            }`}
          >
            <span className="relative">
              <i className={`fa-solid ${tab.icon} text-[1.05rem]`} aria-hidden="true" />
              {badge ? (
                <span className="absolute -right-[10px] -top-[6px] inline-flex h-[16px] min-w-[16px] items-center justify-center bg-[var(--kpete)] px-[3px] text-[0.65rem] font-bold text-[var(--sur-kpete)]">
                  {badge}
                </span>
              ) : null}
            </span>
            <span aria-hidden="true">{tab.label}</span>
            <span className="sr-only">
              {tab.to === "/compte" && !isAuthenticated ? "Se connecter" : tab.full}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}