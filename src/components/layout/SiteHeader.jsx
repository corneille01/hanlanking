import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { BackButton } from "@/components/layout/BackButton";
import { useCart } from "@/lib/CartContext";
import { useAuth } from "@/lib/AuthContext";
import { useFavorites } from "@/lib/FavoritesContext";
import { CommanderDialog } from "@/components/layout/CommanderDialog";
import { NotificationsBell } from "@/components/layout/NotificationsBell";

const NAV = [
  { to: "/vendeurs", label: "Professionnels" },
  { to: "/hanlan", label: "Histoire et dictionnaire" },
  { to: "/pro", label: "Espace pro" },
];

const Badge = ({ value }) =>
  value > 0 ? (
    <span className="ml-[var(--s1)] inline-flex h-[20px] min-w-[20px] items-center justify-center bg-[var(--kpete)] px-[var(--s1)] text-[0.75rem] font-bold text-[var(--sur-kpete)]">
      {value}
    </span>
  ) : null;

// Écrans racines : ils gardent le logo, les autres affichent le retour.
const ROOT_PATHS = ["/", "/vendeurs", "/compte", "/pro"];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [commander, setCommander] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const showBack = !ROOT_PATHS.includes(pathname);
  const { count } = useCart();
  const { count: favorites } = useFavorites();
  const { user, isAuthenticated, isLoadingAuth, logout, navigateToLogin } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--filet)] bg-[var(--cendre)] pt-[env(safe-area-inset-top)]">
        <div className="u-container flex h-[68px] items-center gap-[var(--s3)]">
          {showBack ? <BackButton /> : null}
          <Link to="/" aria-label="HANLAN BÉNIN GO, retour à l'accueil" className="shrink-0">
            <Logo />
          </Link>

          <nav
            className="hidden items-center gap-[var(--s1)] xl:flex"
            aria-label="Navigation principale"
          >
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} className="btn btn-quiet px-[var(--s3)] text-[0.95rem]">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-[var(--s1)]">
            <button
              type="button"
              className="btn btn-commander hidden md:inline-flex"
              onClick={() => setCommander(true)}
            >
              <i className="fa-solid fa-utensils" aria-hidden="true" />
              Commander
            </button>

            <NotificationsBell />

            <Link to="/favoris" className="btn btn-quiet hidden px-[var(--s2)] sm:inline-flex">
              <i className="fa-regular fa-heart" aria-hidden="true" />
              <span className="hidden xl:inline">Favoris</span>
              <span className="sr-only xl:hidden">Favoris</span>
              <Badge value={favorites} />
            </Link>

            <Link to="/panier" className="btn btn-quiet px-[var(--s2)]">
              <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
              <span className="hidden xl:inline">Panier</span>
              <span className="sr-only xl:hidden">Panier</span>
              <Badge value={count} />
            </Link>

            {isLoadingAuth ? null : isAuthenticated ? (
              <>
                <Link to="/compte" className="btn btn-outline px-[var(--s3)] text-[0.95rem]">
                  <i className="fa-solid fa-user" aria-hidden="true" />
                  <span className="hidden max-w-[150px] truncate xl:inline">
                    {user?.full_name || "Mon compte"}
                  </span>
                  <span className="sr-only xl:hidden">Mon compte</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-quiet hidden px-[var(--s2)] lg:inline-flex"
                  onClick={() => logout()}
                  aria-label="Se déconnecter"
                >
                  <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-outline px-[var(--s3)] text-[0.95rem]"
                onClick={() => navigateToLogin()}
              >
                <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />
                <span className="hidden md:inline">Se connecter</span>
                <span className="sr-only md:hidden">Se connecter</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-quiet px-[var(--s2)] xl:hidden"
              aria-expanded={open}
              aria-controls="menu-mobile"
              onClick={() => setOpen((value) => !value)}
            >
              <i className={open ? "fa-solid fa-xmark" : "fa-solid fa-bars"} aria-hidden="true" />
              <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
            </button>
          </div>
        </div>

        <div className="u-container pb-[var(--s3)] md:hidden">
          <button
            type="button"
            className="btn btn-commander w-full"
            onClick={() => setCommander(true)}
          >
            <i className="fa-solid fa-utensils" aria-hidden="true" />
            Commander
          </button>
        </div>

        {open ? (
          <div id="menu-mobile" className="border-t border-[var(--filet)] xl:hidden">
            <nav className="u-container flex flex-col py-[var(--s2)]" aria-label="Navigation mobile">
              {isAuthenticated ? (
                <p className="py-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
                  Connecté : <strong className="text-[var(--charbon)]">{user?.full_name}</strong>
                </p>
              ) : null}
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex min-h-[var(--cible-min)] items-center border-b border-[var(--filet)] font-semibold"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/favoris"
                className="flex min-h-[var(--cible-min)] items-center border-b border-[var(--filet)] font-semibold"
                onClick={() => setOpen(false)}
              >
                Mes favoris{favorites > 0 ? ` (${favorites})` : ""}
              </Link>
              <Link
                to="/panier"
                className="flex min-h-[var(--cible-min)] items-center border-b border-[var(--filet)] font-semibold"
                onClick={() => setOpen(false)}
              >
                Mon panier{count > 0 ? ` (${count})` : ""}
              </Link>
              <Link
                to={isAuthenticated ? "/compte" : "/login"}
                className="flex min-h-[var(--cible-min)] items-center border-b border-[var(--filet)] font-semibold"
                onClick={() => setOpen(false)}
              >
                {isAuthenticated ? "Mon compte et mes commandes" : "Se connecter"}
              </Link>
              {isAuthenticated ? (
                <button
                  type="button"
                  className="flex min-h-[var(--cible-min)] items-center font-semibold text-[var(--erreur)]"
                  onClick={() => {
                    setOpen(false);
                    logout();
                  }}
                >
                  Se déconnecter
                </button>
              ) : null}
            </nav>
          </div>
        ) : null}
      </header>

      <CommanderDialog open={commander} onOpenChange={setCommander} />
    </>
  );
}