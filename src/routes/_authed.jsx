import { useEffect } from "react";
import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { HomeReturn } from "@/components/layout/HomeReturn";
import { ScrollTopButton } from "@/components/layout/ScrollTopButton";
import { SectionTabs } from "@/components/layout/SectionTabs";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  // Un nouvel écran s'ouvre toujours en haut de page.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <SectionTabs />
      <Outlet />
      <HomeReturn />
      <ScrollTopButton />
    </>
  );
}