import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { InfoHint } from "@/components/InfoHint";
import { HanlanText } from "@/components/HanlanTerm";

const COLUMNS = [
  {
    title: "Explorer",
    links: [
      { to: "/vendeurs", label: "Annuaire des professionnels" },
      { to: "/couronnes", label: "Le programme Roi cochon" },
      { to: "/hanlan", label: "HANLAN : histoire et dictionnaire" },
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

export function SiteFooter() {
  return (
    <footer className="mt-[var(--s8)] border-t border-[var(--filet)] bg-[var(--cendre-2)]">
      <div className="u-container grid justify-items-center gap-[var(--s6)] py-[var(--s7)] text-center sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr]">
        <div className="flex flex-col items-center">
          <span className="inline-flex items-center gap-[var(--s1)]">
            <Logo />
            <InfoHint compact label="Définition de HANLAN">
              HANLAN désigne le porc grillé à la braise et les métiers qui l'entourent à Porto-Novo.
            </InfoHint>
          </span>
          <p className="mt-[var(--s3)] max-w-[38ch] text-[0.95rem] text-[var(--gris)]">
            <HanlanText>
              Découverte, valorisation et commande des professionnels du hanlan, spécialité fortement
              associée à Porto-Novo.
            </HanlanText>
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
                  {link.to === "/hanlan" ? (
                    <span className="inline-flex items-center gap-[var(--s1)]">
                      <Link
                        to={link.to}
                        className="text-[0.95rem] text-[var(--gris)] underline-offset-4 hover:text-[var(--charbon)] hover:underline"
                      >
                        <span className="hanlan-marque">HANLAN</span> : histoire et dictionnaire
                      </Link>
                      <InfoHint compact label="Définition de HANLAN">
                        HANLAN désigne le porc grillé à la braise et les métiers qui l'entourent à
                        Porto-Novo.
                      </InfoHint>
                    </span>
                  ) : (
                    <Link
                      to={link.to}
                      className="text-[0.95rem] text-[var(--gris)] underline-offset-4 hover:text-[var(--charbon)] hover:underline"
                    >
                      <HanlanText>{link.label}</HanlanText>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-[var(--filet)]">
        <div className="u-container flex flex-col items-center justify-center gap-[var(--s2)] py-[var(--s4)] text-center text-[0.85rem] text-[var(--gris)]">
          <button
            type="button"
            className="lien"
            onClick={() => {
              window.localStorage.setItem("hanlan-reader-hidden", "0");
              window.dispatchEvent(new Event("hanlan-reader-visibility"));
            }}
          >
            Réactiver le bouton « Écouter »
          </button>
          <p>
            <HanlanText>© 2026 HANLAN BÉNIN. Contenus patrimoniaux à valider par des personnes ressources.</HanlanText>
          </p>
          <p>Le badge « Profil vérifié » ne remplace pas un contrôle sanitaire.</p>
        </div>
      </div>
    </footer>
  );
}
