import { createFileRoute } from "@tanstack/react-router";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { LEGAL_DOCUMENTS } from "@/lib/legal";

export const Route = createFileRoute("/_site/cookies")({
  head: () => ({
    meta: [
      { title: `${LEGAL_DOCUMENTS.cookies.title} — HANLAN BÉNIN` },
      { name: "description", content: LEGAL_DOCUMENTS.cookies.summary },
    ],
  }),
  component: () => <LegalDocument docKey="cookies" />,
});