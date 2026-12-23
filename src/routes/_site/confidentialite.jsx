import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { LEGAL_DOCUMENTS } from "@/lib/legal";

export const Route = createFileRoute("/_site/confidentialite")({
  head: () => ({
    meta: [
      { title: `${LEGAL_DOCUMENTS.confidentialite.title} — HANLAN BÉNIN` },
      { name: "description", content: LEGAL_DOCUMENTS.confidentialite.summary },
    ],
  }),
  component: () => <LegalDocument docKey="confidentialite" />,
});