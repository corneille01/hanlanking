import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

const COLUMNS = [
  {
    title: "Explorer",
    links: [
      { to: "/vendeurs", label: "Annuaire des professionnels" },
      { to: "/couronnes", label: "Le programme Roi cochon" },
      { to: "/hanlan", label: "Hanlan : histoire et dictionnaire" },
      { to: "/a-propos", label: "À propos de la plateforme" },
      { to: "/contact", label: "Contact" },
      { to: "/accessibilite", label: "Accessibilité" },
    ],
  },
  {
    title: "Professionnels",
    links: [
      { to: "/pro", label: "Référencer mon activité" },
      { to: "/pro", label: "Espace professionnel" },
      { to: "/panier", label: "Mon panier" },
      { to: "/favoris", label: "Mes favoris" },
    ],
  },
  {
    title: "Informations",
    links: [
      { to: "/mentions-legales", label: "Mentions légales" },
      { to: "/confidentialite", label: "Confidentialité et données" },
      { to: "/cookies", label: "Cookies" },
      { to: "/accessibilite", label: "Déclaration d'accessibilité" },
    ],
  },
  {
    title: "Conditions",
    links: [
      { to: "/cgu", label: "Conditions d'utilisation" },
      { to: "/cgv", label: "Conditions de vente" },
      { to: "/livraison", label: "Livraison" },
      { to: "/retours", label: "Retours et remboursements" },
      { to: "/reclamations", label: "Réclamations" },
    ],
  },
];

/** N'apparaît que si la personne a masqué le bouton « Écouter ». */
function RestoreReader() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const read = () => setHidden(window.localStorage.getItem("hanlan-reader-hidden") === "1");
    read();
    window.addEventListener("hanlan-reader-visibility", read);
    return () => window.removeEventListener("hanlan-reader-visibility", read);
  }, []);
  if (!hidden) return null;
  return (
    <button
      type="button"
      className="btn btn-outline"
      onClick={() => {
        window.localStorage.setItem("hanlan-reader-hidden", "0");
        window.dispatchEvent(new Event("hanlan-reader-visibility"));
      }}
    >
      <i className="fa-solid fa-headphones" aria-hidden="true" />
      Réactiver le bouton Écouter
    </button>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-[var(--s8)] border-t border-[var(--filet)] bg-[var(--cendre-2)]">
      <div className="u-container grid justify-items-center gap-[var(--s6)] py-[var(--s7)] text-center sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
        <div className="flex flex-col items-center">
          <Logo />
          <p className="mt-[var(--s3)] max-w-[38ch] text-[0.95rem] text-[var(--gris)]">
            Découverte, valorisation et commande des professionnels du hanlan, spécialité
            fortement associée à Porto-Novo.
          </p>
          <p className="mt-[var(--s4)] max-w-[38ch] border border-[var(--filet)] p-[var(--s3)] text-[0.85rem] text-[var(--gris)]">
            Plateforme en construction. Les fiches marquées « Démo » sont des exemples fictifs,
            sans valeur contractuelle.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title} className="text-center">
            <h3 className="font-titre text-[1rem] font-bold">{column.title}</h3>
            <ul className="mt-[var(--s3)] space-y-[var(--s2)]">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-[0.95rem] text-[var(--gris)] underline-offset-4 hover:text-[var(--charbon)] hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-[var(--filet)]">
        <div className="u-container flex flex-col items-center justify-center gap-[var(--s2)] py-[var(--s4)] text-center text-[0.85rem] text-[var(--gris)]">
          <RestoreReader />
          <p>© 2026 HANLAN BÉNIN. Contenus patrimoniaux à valider par des personnes ressources.</p>
          <p>Le badge « Profil vérifié » ne remplace pas un contrôle sanitaire.</p>
        </div>
      </div>
    </footer>
  );
}