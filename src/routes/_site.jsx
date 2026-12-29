import { useEffect, useRef } from "react";
import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BottomTabs } from "@/components/layout/BottomTabs";
import { NativeChrome } from "@/components/native/NativeChrome";
import { HomeReturn } from "@/components/layout/HomeReturn";
import { ScrollTopButton } from "@/components/layout/ScrollTopButton";
import { rememberOrderAccess } from "@/lib/order-access";
import { SectionTabs } from "@/components/layout/SectionTabs";
import { CartProvider } from "@/lib/CartContext";
import { FavoritesProvider } from "@/lib/FavoritesContext";

export const Route = createFileRoute("/_site")({
  component: SiteLayout,
});

function SiteLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const contentRef = useRef(null);

  // La transition est relancée sur place, sans remonter la page : démonter tout
  // le contenu à chaque navigation forçait React à refaire un rendu synchrone
  // complet et effaçait l'état des écrans (recherche, filtres).
  useEffect(() => {
    // Chaque nouvelle page s'ouvre en haut : la transition ne déroule jamais
    // le contenu depuis le bas.
    window.scrollTo(0, 0);
    rememberOrderAccess(pathname, window.location.search);
    const node = contentRef.current;
    if (!node) return;
    node.classList.remove("page-enter");
    void node.offsetWidth;
    node.classList.add("page-enter");
  }, [pathname]);

  return (
    <CartProvider>
      <FavoritesProvider>
        <div className="flex min-h-screen flex-col bg-[var(--cendre)]">
          <a
            href="#contenu"
            className="sr-only focus:not-sr-only focus:fixed focus:left-[var(--s4)] focus:top-[var(--s4)] focus:z-50 focus:bg-[var(--surface)] focus:px-[var(--s4)] focus:py-[var(--s3)] focus:font-bold"
          >
            Aller au contenu
          </a>
          <SiteHeader />
          <main id="contenu" className="site-main flex-1">
            <div ref={contentRef} className="page-enter">
              <SectionTabs />
              <Outlet />
            </div>
            <HomeReturn />
          </main>
          <SiteFooter />
          <div id="menu-cart-overlay" />
          <BottomTabs />
          <NativeChrome />
          <ScrollTopButton />
        </div>
      </FavoritesProvider>
    </CartProvider>
  );
}