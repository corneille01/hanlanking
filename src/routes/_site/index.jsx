import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/home/Hero";
import { ReceptionChoice } from "@/components/home/ReceptionChoice";
import { VendorRow } from "@/components/home/VendorRow";
import { Manifesto } from "@/components/home/Manifesto";
import { Steps } from "@/components/home/Steps";
import { StatusLegend } from "@/components/home/StatusLegend";
import { HonoredVendors } from "@/components/home/HonoredVendors";
import { listVendors } from "@/lib/server-fns";
import { getHonoredVendors } from "@/lib/server-fns-ranking";

export const Route = createFileRoute("/_site/")({
  loader: async () => {
    const [vendors, honored] = await Promise.all([
      listVendors({ data: {} }),
      getHonoredVendors(),
    ]);
    return { ...vendors, honored };
  },
  head: () => ({
    meta: [
      { title: "HANLAN BÉNIN — Commander le hanlan de Porto-Novo" },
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
  const { vendors, honored } = Route.useLoaderData();

  return (
    <>
      <Hero />
      <HonoredVendors data={honored} />
      {/* Fonds alternés : une nuance plus blanche (--cendre-3) sépare une
          section sur deux, sans rupture avec la charte. */}
      <div className="bg-[var(--cendre-3)]">
        <ReceptionChoice />
      </div>
      <VendorRow vendors={vendors} />
      <Manifesto />
      <Steps />
      <div className="bg-[var(--cendre-3)]">
        <StatusLegend />
      </div>
    </>
  );
}