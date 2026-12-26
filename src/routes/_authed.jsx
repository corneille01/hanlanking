import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { HomeReturn } from "@/components/layout/HomeReturn";
import { ScrollTopButton } from "@/components/layout/ScrollTopButton";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  return (
    <>
      <Outlet />
      <HomeReturn />
      <ScrollTopButton />
    </>
  );
}