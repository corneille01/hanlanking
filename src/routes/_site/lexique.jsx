import { createFileRoute, redirect } from "@tanstack/react-router";

// Le lexique fait désormais partie de la page unique « Hanlan : histoire et dictionnaire ».
export const Route = createFileRoute("/_site/lexique")({
  beforeLoad: () => {
    throw redirect({ to: "/hanlan" });
  },
});