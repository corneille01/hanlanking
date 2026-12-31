import { useEffect } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useIsNativeApp } from "@/lib/nativeApp";
import { useCart } from "@/lib/CartContext";
import { useAuth } from "@/lib/AuthContext";

const LEFT_TABS = [
  { to: "/couronnes", label: "Roi cochon", full: "Mon Roi cochon", icon: "fa-crown" },
  { to: "/vendeurs", label: "Pros", full: "Professionnels", icon: "fa-store" },
];

const RIGHT_TABS = [
  { to: "/panier", label: "Panier", full: "Panier", icon: "fa-basket-shopping" },
  { to: "/compte", label: "Compte", full: "Mon compte", icon: "fa-user" },
];

const isActive = (pathname, to) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

// Application installée : dernier écran visité dans chaque onglet.
const TAB_ROOTS = ["/couronnes", "/vendeurs", "/panier", "/compte"];
const lastScreen = new Map();

/** Cible d'un onglet : son dernier écran, ou sa racine s'il est déjà actif. */
const tabTarget = (native, pathname, to) =>
  native
    ? { to: isActive(pathname, to) ? to : (lastScreen.get(to) ?? to), replace: isActive(pathname, to) }
    : { to };

function Tab({ tab, pathname, count, isAuthenticated, native }) {
  const active = isActive(pathname, tab.to);
  const badge = tab.to === "/panier" && count > 0 ? count : 0;

  return (
    <Link
      {...tabTarget(native, pathname, tab.to)}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-[var(--cible-min)] flex-1 flex-col items-center justify-center gap-[2px] px-[var(--s1)] text-[0.7rem] font-semibold leading-[1.15] ${
        active ? "text-[var(--kpete)]" : "text-[var(--gris)]"
      }`}
    >
      <span className="relative flex h-[22px] items-center justify-center">
        <i className={`fa-solid ${tab.icon} text-[1.05rem]`} aria-hidden="true" />
        {badge ? (
          <span className="absolute -right-[10px] -top-[7px] inline-flex h-[16px] min-w-[16px] items-center justify-center bg-[var(--kpete)] px-[3px] text-[0.62rem] font-bold text-[var(--sur-kpete)]">
            {badge > 99 ? "99+" : badge}
          </span>
        ) : null}
      </span>
      <span aria-hidden="true" className="texte-app">{tab.label}</span>
      <span className="sr-only">
        {tab.to === "/compte" && !isAuthenticated ? "Se connecter" : tab.full}
      </span>
    </Link>
  );
}

/**
 * Barre de menu du bas, sur téléphone et tablette : le bouton « Commander »
 * occupe le centre, dans un cercle blanc légèrement plus grand que les autres
 * éléments, cerclé d'un filet visible pour ressortir sans déséquilibrer la barre.
 */
export function BottomTabs() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { count } = useCart();
  const { isAuthenticated } = useAuth();
  const native = useIsNativeApp();
  const root = TAB_ROOTS.find((to) => isActive(pathname, to));
  useEffect(() => {
    if (root) lastScreen.set(root, pathname);
  }, [root, pathname]);
  const commanderActive = isActive(pathname, "/vendeurs");

  return (
    <nav
      aria-label="Navigation de l'application"
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[var(--filet)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-2px_14px_var(--filet)] ${native ? "" : "lg:hidden"}`}
    >
      <div className="relative mx-auto flex max-w-[720px] items-stretch px-[var(--s2)]">
        {LEFT_TABS.map((tab) => (
          <Tab
            key={tab.to}
            tab={tab}
            pathname={pathname}
            count={count}
            isAuthenticated={isAuthenticated}
            native={native}
          />
        ))}

        <div className="relative flex w-[88px] shrink-0 justify-center">
          {/* La barre remonte en courbe autour du bouton central, qui vient
              s'asseoir dans cette arche. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-[37px] left-1/2 h-[37px] w-[74px] -translate-x-1/2 rounded-t-[999px] border border-b-0 border-[var(--filet)] bg-[var(--surface)]"
          />
          <Link
            {...tabTarget(native, pathname, "/vendeurs")}
            aria-label="Commander : choisir un professionnel"
            aria-current={commanderActive ? "page" : undefined}
            className="forme-ronde absolute -top-[30px] flex h-[66px] w-[66px] flex-col items-center justify-center border-2 border-[var(--braise)] bg-[var(--blanc)] text-[var(--braise)] shadow-[0_6px_18px_var(--voile)] transition-transform active:scale-95"
          >
            <i className="fa-solid fa-utensils text-[1.15rem]" aria-hidden="true" />
            <span className="mt-[1px] text-[0.46rem] font-extrabold">
              Commander
            </span>
          </Link>
        </div>

        {RIGHT_TABS.map((tab) => (
          <Tab
            key={tab.to}
            tab={tab}
            pathname={pathname}
            count={count}
            isAuthenticated={isAuthenticated}
            native={native}
          />
        ))}
      </div>
    </nav>
  );
}