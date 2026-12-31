import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { InfoHint } from "@/components/InfoHint";
import { Logo } from "@/components/Logo";
import { BackButton } from "@/components/layout/BackButton";
import { useCart } from "@/lib/CartContext";
import { useAuth } from "@/lib/AuthContext";
import { useFavorites } from "@/lib/FavoritesContext";
import { NotificationsBell } from "@/components/layout/NotificationsBell";

// Chaque entrée du menu porte son icône, la même que dans la barre du bas.
const NAV = [
  { to: "/vendeurs", label: "Professionnels", icon: "fa-store" },
  { to: "/hanlan", label: "Histoire et dictionnaire", icon: "fa-book-open" },
];

// Compteur posé dans l'angle supérieur droit de l'icône.
const Badge = ({ value }) =>
  value > 0 ? (
    <span className="absolute -right-[7px] -top-[7px] inline-flex h-[17px] min-w-[17px] items-center justify-center bg-[var(--kpete)] px-[3px] text-[0.65rem] font-bold text-[var(--sur-kpete)]">
      {value > 99 ? "99+" : value}
    </span>
  ) : null;

// Écrans racines : ils gardent le logo, les autres affichent le retour.
const ROOT_PATHS = ["/", "/vendeurs", "/compte", "/pro"];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // Pas de retour sur la fiche d'un professionnel : il décalait le logo et
  // masquait une partie du menu sur téléphone.
  const showBack = !ROOT_PATHS.includes(pathname) && !pathname.startsWith("/vendeurs/");
  const { count } = useCart();
  const { count: favorites } = useFavorites();
  const { user, isAuthenticated, isLoadingAuth, logout, navigateToLogin } = useAuth();
  const menuRef = useRef(null);
  const toggleRef = useRef(null);

  // Le menu se ferme en changeant de page, avec Échap ou en touchant ailleurs.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => {
      if (menuRef.current?.contains(event.target) || toggleRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const escape = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--filet)] bg-[var(--cendre)] pt-[env(safe-area-inset-top)]">
        <div className="u-container flex min-h-[80px] items-center gap-[var(--s2)]">
          {/* Sur téléphone, la barre du bas suffit : pas de flèche de retour
              à côté du logo. */}
          {showBack ? (
            <span className="hidden lg:block">
              <BackButton />
            </span>
          ) : null}
          <Link to="/" aria-label="HANLAN, retour à l'accueil" className="shrink-0">
            <Logo />
          </Link>

          <Link to="/vendeurs" className="btn btn-quiet hidden px-[var(--s3)] lg:inline-flex">
            <i className="fa-solid fa-store" aria-hidden="true" />
            Points de vente
          </Link>

          <div className="ml-auto flex items-center gap-[var(--s1)]">
            {/* Sur téléphone, la barre du bas porte déjà panier, Roi cochon et
                compte : l'en-tête propose l'enregistrement du point de vente. */}
            <span className="relative inline-flex lg:hidden">
              <Link
                to="/pro"
                aria-label="Enregistrer mon point de vente"
                className="btn btn-gari btn-gari-blanc pl-[var(--s2)] pr-[calc(var(--s2)+20px)] text-[0.85rem] font-extrabold"
              >
                <i className="fa-solid fa-shop text-[0.9em]" aria-hidden="true" />
                Enregistrer un PDV
              </Link>
              <span className="absolute right-[4px] top-1/2 -translate-y-1/2 [&_button]:border-[var(--blanc)] [&_button]:text-[var(--blanc)]">
                <InfoHint label="PDV : point de vente">
                  Un PDV est un point de vente : un établissement précis, avec sa propre adresse,
                  sa carte, ses commandes et ses statistiques.
                </InfoHint>
              </span>
            </span>

            {/* Bureau : enregistrement d'un point de vente, toujours en couleur. */}
            <span className="relative hidden lg:inline-flex">
              <Link
                to="/pro"
                className="btn btn-gari btn-gari-blanc px-[var(--s4)] pr-[calc(var(--s4)+22px)] text-[0.95rem] font-extrabold"
              >
                <i className="fa-solid fa-shop" aria-hidden="true" />
                Enregistrer un PDV
              </Link>
              <span className="absolute right-[4px] top-1/2 -translate-y-1/2 [&_button]:border-[var(--blanc)] [&_button]:text-[var(--blanc)]">
                <InfoHint label="PDV : point de vente">
                  Un PDV est un point de vente : un établissement précis, avec sa propre adresse,
                  sa carte, ses commandes et ses statistiques.
                </InfoHint>
              </span>
            </span>

            <Link to="/vendeurs" className="btn btn-commander hidden text-[0.9rem] md:inline-flex">
              <i className="fa-solid fa-utensils" aria-hidden="true" />
              Commander
            </Link>

            <Link
              to="/couronnes"
              className="btn btn-quiet hidden px-[var(--s2)] lg:inline-flex"
              aria-label="Mon Roi cochon"
            >
              <i className="fa-solid fa-crown" aria-hidden="true" />
              <span className="hidden xl:inline">Roi cochon</span>
            </Link>

            <NotificationsBell />

            <Link to="/favoris" className="btn btn-quiet hidden px-[var(--s2)] sm:inline-flex">
              <span className="relative">
                <i className="fa-regular fa-heart" aria-hidden="true" />
                <Badge value={favorites} />
              </span>
              <span className="hidden xl:inline">Favoris</span>
              <span className="sr-only xl:hidden">Favoris</span>
            </Link>

            <Link to="/panier" className="btn btn-quiet hidden px-[var(--s2)] lg:inline-flex">
              <span className="relative">
                <i className="fa-solid fa-basket-shopping" aria-hidden="true" />
                <Badge value={count} />
              </span>
              <span className="hidden xl:inline">Panier</span>
              <span className="sr-only xl:hidden">Panier</span>
            </Link>

            {isLoadingAuth ? null : isAuthenticated ? (
              <Link
                to="/compte"
                className="btn btn-outline hidden px-[var(--s3)] lg:inline-flex"
                aria-label="Mon compte"
                title={user?.full_name || "Mon compte"}
              >
                <i className="fa-solid fa-user" aria-hidden="true" />
                <span className="hidden whitespace-nowrap xl:inline">Mon compte</span>
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-outline hidden px-[var(--s3)] text-[0.95rem] lg:inline-flex"
                onClick={() => navigateToLogin()}
              >
                <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />
                <span className="hidden md:inline">Se connecter</span>
                <span className="sr-only md:hidden">Se connecter</span>
              </button>
            )}

            <button
              ref={toggleRef}
              type="button"
              className="btn btn-quiet px-[var(--s2)]"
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
          <div
            ref={menuRef}
            id="menu-mobile"
            className="absolute inset-x-0 top-full max-h-[75vh] overflow-y-auto border border-[var(--filet)] bg-[var(--surface)] shadow-lg sm:left-auto sm:right-[var(--s3)] sm:w-[360px]"
          >
            <nav className="flex flex-col px-[var(--s4)] py-[var(--s2)]" aria-label="Menu">
              {isAuthenticated ? (
                <p className="py-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
                  Connecté : <strong className="text-[var(--charbon)]">{user?.full_name}</strong>
                </p>
              ) : null}
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex min-h-[var(--cible-min)] items-center justify-start gap-[var(--s2)] border-b border-[var(--filet)] text-left font-semibold"
                  onClick={() => setOpen(false)}
                >
                  <i className={`fa-solid ${item.icon} text-[0.95em] text-[var(--kpete)]`} aria-hidden="true" />
                  {item.label}
                </Link>
              ))}
              <Link to="/pro" className="btn btn-gari btn-gari-blanc my-[var(--s2)] font-extrabold">
                <i className="fa-solid fa-shop" aria-hidden="true" />
                Enregistrer un point de vente
              </Link>
              <Link to="/vendeurs" className="btn btn-commander mb-[var(--s2)]">
                <i className="fa-solid fa-utensils" aria-hidden="true" />
                Commander
              </Link>
              <Link
                to="/couronnes"
                className="flex min-h-[var(--cible-min)] items-center justify-start gap-[var(--s2)] border-b border-[var(--filet)] text-left font-semibold"
                onClick={() => setOpen(false)}
              >
                <i className="fa-solid fa-crown text-[0.95em] text-[var(--kpete)]" aria-hidden="true" />
                Mon Roi cochon
              </Link>
              <Link
                to="/favoris"
                className="flex min-h-[var(--cible-min)] items-center justify-start gap-[var(--s2)] border-b border-[var(--filet)] text-left font-semibold"
                onClick={() => setOpen(false)}
              >
                <i className="fa-regular fa-heart text-[0.95em] text-[var(--kpete)]" aria-hidden="true" />
                Mes favoris{favorites > 0 ? ` (${favorites})` : ""}
              </Link>
              <Link
                to="/panier"
                className="flex min-h-[var(--cible-min)] items-center justify-start gap-[var(--s2)] border-b border-[var(--filet)] text-left font-semibold"
                onClick={() => setOpen(false)}
              >
                <i className="fa-solid fa-basket-shopping text-[0.95em] text-[var(--kpete)]" aria-hidden="true" />
                Mon panier{count > 0 ? ` (${count})` : ""}
              </Link>
              <Link
                to={isAuthenticated ? "/compte" : "/login"}
                className="flex min-h-[var(--cible-min)] items-center justify-start gap-[var(--s2)] border-b border-[var(--filet)] text-left font-semibold"
                onClick={() => setOpen(false)}
              >
                <i className="fa-solid fa-user text-[0.95em] text-[var(--kpete)]" aria-hidden="true" />
                {isAuthenticated ? "Mon compte et mes commandes" : "Se connecter"}
              </Link>
              {isAuthenticated ? (
                <button
                  type="button"
                  className="flex min-h-[var(--cible-min)] items-center justify-center gap-[var(--s2)] font-semibold text-[var(--erreur)]"
                  onClick={() => {
                    setOpen(false);
                    logout();
                  }}
                >
                  <i className="fa-solid fa-arrow-right-from-bracket text-[0.95em]" aria-hidden="true" />
                  Se déconnecter
                </button>
              ) : null}
            </nav>
          </div>
        ) : null}
      </header>
    </>
  );
}