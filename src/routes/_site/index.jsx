import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/home/Hero";
import { LoyaltyProgram } from "@/components/home/LoyaltyProgram";
import { GiftIdea } from "@/components/home/GiftIdea";
import { Manifesto } from "@/components/home/Manifesto";
import { Steps } from "@/components/home/Steps";
import { StatusLegend } from "@/components/home/StatusLegend";
import { HomeHighlights } from "@/components/home/HomeHighlights";
import { listVendors } from "@/lib/server-fns";
import { getTrends } from "@/lib/server-fns-trends";

export const Route = createFileRoute("/_site/")({
  loader: async () => {
    const [vendors, trends] = await Promise.all([
      listVendors({ data: {} }),
      getTrends(),
    ]);
    return { ...vendors, trends: trends.entries || [] };
  },
  head: () => ({
    meta: [
      { title: "HANLAN BÉNIN — Commander le HANLAN de Porto-Novo" },
      {
        name: "description",
        content:
          "Trouvez les professionnels du porc grillé de Porto-Novo, composez votre portion et choisissez le retrait sur place ou la livraison.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { vendors, trends } = Route.useLoaderData();

  return (
    <>
      <Hero />
      <HomeHighlights initialTrends={trends} vendors={vendors} />
      {/* Fonds alternés : une nuance plus blanche (--cendre-3) sépare une
          section sur deux, sans rupture avec la charte. */}
      <div className="bg-[var(--cendre-3)]">
        <LoyaltyProgram />
      </div>
      <Manifesto />
      <div className="bg-[var(--cendre-3)]">
        <GiftIdea />
      </div>
      <Steps />
      <div className="bg-[var(--cendre-3)]">
        <StatusLegend />
      </div>
    </>
  );
}