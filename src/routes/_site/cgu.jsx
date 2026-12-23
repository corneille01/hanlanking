import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { LEGAL_DOCUMENTS } from "@/lib/legal";

export const Route = createFileRoute("/_site/cgu")({
  head: () => ({
    meta: [
      { title: `${LEGAL_DOCUMENTS.cgu.title} — HANLAN BÉNIN` },
      { name: "description", content: LEGAL_DOCUMENTS.cgu.summary },
    ],
  }),
  component: () => <LegalDocument docKey="cgu" />,
});