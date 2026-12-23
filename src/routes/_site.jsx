import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartProvider } from "@/lib/CartContext";
import { FavoritesProvider } from "@/lib/FavoritesContext";

export const Route = createFileRoute("/_site")({
  component: SiteLayout,
});

function SiteLayout() {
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
          <main id="contenu" className="flex-1">
            <Outlet />
          </main>
          <SiteFooter />
        </div>
      </FavoritesProvider>
    </CartProvider>
  );
}