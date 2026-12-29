import { createFileRoute, Link } from "@tanstack/react-router";
import { getPaymentMonitor } from "@/lib/server-fns-monitor";
import useLiveMonitor from "@/hooks/useLiveMonitor";
import { MonitorStats } from "@/components/admin/monitor/MonitorStats";
import { PendingOrderList } from "@/components/admin/monitor/PendingOrderList";
import { SyncErrorList } from "@/components/admin/monitor/SyncErrorList";
import { Anomalies } from "@/components/admin/Anomalies";
import { PlatformMargin } from "@/components/admin/PlatformMargin";
import { DeliveryPayouts } from "@/components/admin/DeliveryPayouts";
import { PaymentSetup } from "@/components/admin/PaymentSetup";
import { PaymentAlerts } from "@/components/admin/PaymentAlerts";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const Route = createFileRoute("/_authed/admin_/paiements")({
  loader: () => getPaymentMonitor(),
  head: () => ({ meta: [{ title: "Surveillance des paiements - HANLAN BÉNIN" }] }),
  component: PaymentMonitorPage,
});

function PaymentMonitorPage() {
  const data = Route.useLoaderData();
  useLiveMonitor();

  return (
    <div className="mx-auto w-full max-w-[1100px] px-[var(--s4)] py-[var(--s6)]">
      <Breadcrumbs
        items={[
          { label: "Administration", to: "/admin" },
          { label: "Surveillance des paiements" },
        ]}
      />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.7rem,4vw,2.3rem)]">
        Surveillance des paiements
      </h1>
      <PaymentSetup />
      <Anomalies />
      <PlatformMargin />
      <DeliveryPayouts />
      <p className="aide mt-[var(--s2)]">
        Mise à jour automatique à chaque changement. Une incohérence n'est corrigée qu'après
        vérification auprès du prestataire.
      </p>

      <div className="mt-[var(--s4)]">
        <MonitorStats stats={data.stats} />
      </div>

      <div className="mt-[var(--s6)] space-y-[var(--s6)]">
        <PaymentAlerts alerts={data.alerts || []} />
        <PendingOrderList orders={data.pending || []} />
        <SyncErrorList events={data.errors || []} />
      </div>

      <div className="mt-[var(--s5)]">
        <Link to="/admin" className="btn btn-outline">
          Retour à l'administration
        </Link>
      </div>
    </div>
  );
}