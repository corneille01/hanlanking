import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { LEGAL_DOCUMENTS } from "@/lib/legal";

export const Route = createFileRoute("/_site/livraison")({
  head: () => ({
    meta: [
      { title: `${LEGAL_DOCUMENTS.livraison.title} — HANLAN BÉNIN` },
      { name: "description", content: LEGAL_DOCUMENTS.livraison.summary },
    ],
  }),
  component: () => <LegalDocument docKey="livraison" />,
});