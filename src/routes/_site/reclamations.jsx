import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { LEGAL_DOCUMENTS } from "@/lib/legal";

export const Route = createFileRoute("/_site/reclamations")({
  head: () => ({
    meta: [
      { title: `${LEGAL_DOCUMENTS.reclamations.title} — HANLAN BÉNIN` },
      { name: "description", content: LEGAL_DOCUMENTS.reclamations.summary },
    ],
  }),
  component: () => <LegalDocument docKey="reclamations" />,
});