import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { useCart } from "@/lib/CartContext";
import { useAuth } from "@/lib/AuthContext";
import { useFavorites } from "@/lib/FavoritesContext";

const NAV = [
  { to: "/vendeurs", label: "Trouver un professionnel" },
  { to: "/le-hanlan", label: "Le hanlan" },
  { to: "/lexique", label: "Lexique" },
  { to: "/pro", label: "Espace professionnel" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const { count: favorites } = useFavorites();
  const { user, isAuthenticated, isLoadingAuth, logout, navigateToLogin } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--filet)] bg-[var(--cendre)]">
      <div className="u-container flex h-[68px] items-center justify-between gap-[var(--s4)]">
        <Link to="/" aria-label="HANLAN BÉNIN, retour à l'accueil">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-[var(--s1)] lg:flex" aria-label="Navigation principale">
          {NAV.map((item) => (
            <Link key={item.to} to={item.to} className="btn btn-quiet px-[var(--s3)] text-[0.95rem]">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-[var(--s1)]">
          <Link to="/favoris" className="btn btn-quiet px-[var(--s3)] text-[0.95rem]">
            <i className="fa-regular fa-heart" aria-hidden="true" />
            <span className="hidden sm:inline">Favoris</span>
            <span className="sr-only sm:hidden">Favoris</span>
            {favorites > 0 ? (
              <span className="ml-[var(--s1)] inline-flex h-[20px] min-w-[20px] items-center justify-center bg-[var(--kpete)] px-[var(--s1)] text-[0.75rem] font-bold text-[var(--sur-kpete)]">
                {favorites}
              </span>
            ) : null}
          </Link>

          <Link to="/panier" className="btn btn-quiet px-[var(--s3)] text-[0.95rem]">
            <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
            <span className="hidden sm:inline">Panier</span>
            <span className="sr-only sm:hidden">Panier</span>
            {count > 0 ? (
              <span className="ml-[var(--s1)] inline-flex h-[20px] min-w-[20px] items-center justify-center bg-[var(--kpete)] px-[var(--s1)] text-[0.75rem] font-bold text-[var(--sur-kpete)]">
                {count}
              </span>
            ) : null}
          </Link>

          {isLoadingAuth ? null : isAuthenticated ? (
            <>
              <Link to="/compte" className="btn btn-outline hidden px-[var(--s4)] text-[0.95rem] sm:inline-flex">
                <i className="fa-solid fa-user" aria-hidden="true" />
                {user?.full_name?.split(" ")[0] || "Mon compte"}
              </Link>
              <button type="button" className="btn btn-quiet px-[var(--s3)]" onClick={() => logout()}>
                <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                <span className="sr-only">Se déconnecter</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-outline hidden px-[var(--s4)] text-[0.95rem] sm:inline-flex"
              onClick={() => navigateToLogin()}
            >
              Se connecter
            </button>
          )}

          <button
            type="button"
            className="btn btn-quiet px-[var(--s3)] lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpen((value) => !value)}
          >
            <i className={open ? "fa-solid fa-xmark" : "fa-solid fa-bars"} aria-hidden="true" />
            <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
          </button>
        </div>
      </div>

      {open ? (
        <div id="menu-mobile" className="border-t border-[var(--filet)] lg:hidden">
          <nav className="u-container flex flex-col py-[var(--s2)]" aria-label="Navigation mobile">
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
              to={isAuthenticated ? "/compte" : "/login"}
              className="flex min-h-[var(--cible-min)] items-center font-semibold text-[var(--lagune)]"
              onClick={() => setOpen(false)}
            >
              {isAuthenticated ? "Mon compte" : "Se connecter"}
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}