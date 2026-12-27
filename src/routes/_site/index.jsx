import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/home/Hero";
import { ReceptionChoice } from "@/components/home/ReceptionChoice";
import { VendorRow } from "@/components/home/VendorRow";
import { Manifesto } from "@/components/home/Manifesto";
import { Steps } from "@/components/home/Steps";
import { StatusLegend } from "@/components/home/StatusLegend";
import { listVendors } from "@/lib/server-fns";

export const Route = createFileRoute("/_site/")({
  loader: () => listVendors({ data: {} }),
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
  const { vendors } = Route.useLoaderData();

  return (
    <>
      <Hero />
      <ReceptionChoice />
      {/* Fonds alternés : la nuance --cendre-3 marque la transition entre deux
          sections sans rupture avec la charte. */}
      <div className="border-y border-[var(--filet)] bg-[var(--cendre-3)]">
        <VendorRow vendors={vendors} />
      </div>
      <Manifesto />
      <div className="border-y border-[var(--filet)] bg-[var(--cendre-3)]">
        <Steps />
      </div>
      <StatusLegend />
    </>
  );
}