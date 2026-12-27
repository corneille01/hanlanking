import { createFileRoute } from "@tanstack/react-router";
import { getRankingAdmin } from "@/lib/server-fns-ranking";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RankingAdmin } from "@/components/admin/RankingAdmin";

export const Route = createFileRoute("/_authed/admin_/classement")({
  loader: () => getRankingAdmin(),
  head: () => ({ meta: [{ title: "Classement quotidien — HANLAN BÉNIN" }] }),
  component: RankingPage,
});

function RankingPage() {
  const data = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-[1000px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs
        items={[{ label: "Administration", to: "/admin" }, { label: "Classement" }]}
      />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Classement quotidien
      </h1>
      <p className="mx-auto mt-[var(--s2)] max-w-[640px] text-[0.95rem] text-[var(--gris)]">
        Publié chaque jour à 00 h 00 min 01 s, heure du Bénin, à partir des avis vérifiés de la
        veille. Toute intervention manuelle est inscrite au journal d'audit.
      </p>
      <div className="mt-[var(--s5)]">
        <RankingAdmin history={data.history} settings={data.settings} />
      </div>
    </div>
  );
}