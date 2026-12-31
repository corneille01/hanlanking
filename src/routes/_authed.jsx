import { useEffect, useRef } from "react";
import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { HomeReturn } from "@/components/layout/HomeReturn";
import { ScrollTopButton } from "@/components/layout/ScrollTopButton";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BottomTabs } from "@/components/layout/BottomTabs";
import { CartProvider } from "@/lib/CartContext";
import { FavoritesProvider } from "@/lib/FavoritesContext";
import { useIsNativeApp } from "@/lib/nativeApp";
import { SectionTabs } from "@/components/layout/SectionTabs";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const native = useIsNativeApp();
  const contentRef = useRef(null);

  // Un nouvel écran s'ouvre toujours en haut de page.
  useEffect(() => {
    window.scrollTo(0, 0);
    const node = contentRef.current;
    if (!native || !node) return;
    node.classList.remove("page-enter");
    void node.offsetWidth;
    node.classList.add("page-enter");
  }, [pathname, native]);

  // En-tête et barre d'onglets : dans l'application installée seulement.
  const chrome = (child) => (
    <CartProvider>
      <FavoritesProvider>{child}</FavoritesProvider>
    </CartProvider>
  );

  return (
    <>
      {native ? chrome(<SiteHeader />) : null}
      <div className={native ? "site-main" : undefined}>
        <div ref={contentRef}>
          <SectionTabs />
          <Outlet />
        </div>
        <HomeReturn />
      </div>
      {native ? chrome(<BottomTabs />) : null}
      <ScrollTopButton />
    </>
  );
}
