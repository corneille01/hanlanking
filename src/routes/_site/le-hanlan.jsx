import { createFileRoute, redirect } from "@tanstack/react-router";

// Cette rubrique a fusionné avec le lexique : une seule page les réunit.
export const Route = createFileRoute("/_site/le-hanlan")({
  beforeLoad: () => {
    throw redirect({ to: "/hanlan" });
  },
});