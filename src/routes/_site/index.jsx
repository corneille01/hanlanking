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
      <VendorRow vendors={vendors.slice(0, 4)} />
      <Manifesto />
      <Steps />
      <StatusLegend />
    </>
  );
}