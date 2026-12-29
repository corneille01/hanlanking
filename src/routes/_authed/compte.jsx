import { createFileRoute, Link } from "@tanstack/react-router";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import DeleteAccountSection from "@/components/account/DeleteAccountSection";
import { InfoHint } from "@/components/InfoHint";
import { ReaderToggle } from "@/components/a11y/ReaderToggle";

export const Route = createFileRoute("/_authed/compte")({
  head: () => ({ meta: [{ title: "Mon compte — HANLAN BÉNIN" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user } = Route.useRouteContext();

  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Mon compte" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">Mon compte</h1>
      <p className="mt-[var(--s2)] text-[var(--gris)]">{user?.email}</p>

      {/* Deux boutons par ligne sur téléphone, le troisième (ou le dernier)
          centré sur la ligne suivante ; alignement normal dès la tablette. */}
      <div className="mt-[var(--s5)] flex flex-wrap justify-center gap-[var(--s2)]">
        <Link to="/gains" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          Mes gains
        </Link>
        <Link to="/cadeaux" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          Commandes offertes
        </Link>
        <Link to="/" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          <i className="fa-solid fa-house" aria-hidden="true" />
          Retour à l'accueil
        </Link>
        <Link
          to="/tableau-de-bord"
          className="btn btn-primary w-[calc(50%-4px)] text-[0.9rem] sm:w-auto"
        >
          <i className="fa-solid fa-chart-line" aria-hidden="true" />
          Mon tableau de bord
        </Link>
        <Link to="/couronnes" className="btn btn-gari w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          <i className="fa-solid fa-crown" aria-hidden="true" />
          Mon Roi cochon
        </Link>
        <Link to="/pro" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
          <i className="fa-solid fa-shop" aria-hidden="true" />
          Espace pro
        </Link>
        <span className="flex w-full items-center justify-center gap-[var(--s1)] sm:w-auto">
          <Link to="/pro/nouveau" className="btn btn-gari text-[0.9rem] sm:w-auto">
            <i className="fa-solid fa-plus" aria-hidden="true" />
            Enregistrer un PDV
          </Link>
          <InfoHint label="Qu'est-ce qu'un PDV ?">
            Un PDV est un point de vente : un établissement précis, avec sa propre adresse, sa
            carte, ses commandes et ses statistiques.
          </InfoHint>
        </span>
        {user?.role === "admin" ? (
          <Link to="/admin" className="btn btn-outline w-[calc(50%-4px)] text-[0.9rem] sm:w-auto">
            <i className="fa-solid fa-users-gear" aria-hidden="true" />
            Administration
          </Link>
        ) : null}
      </div>

      <ReaderToggle />

      <DeleteAccountSection />
    </div>
  );
}