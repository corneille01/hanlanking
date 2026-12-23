import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { LEGAL_DOCUMENTS } from "@/lib/legal";

export const Route = createFileRoute("/_site/retours")({
  head: () => ({
    meta: [
      { title: `${LEGAL_DOCUMENTS.retours.title} — HANLAN BÉNIN` },
      { name: "description", content: LEGAL_DOCUMENTS.retours.summary },
    ],
  }),
  component: () => <LegalDocument docKey="retours" />,
});