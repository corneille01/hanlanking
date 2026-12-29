import { createFileRoute, useRouter } from "@tanstack/react-router";
import { listMissions, markArrived } from "@/lib/server-fns-reception";

export const Route = createFileRoute("/_authed/missions")({
  loader: () => listMissions(),
  head: () => ({ meta: [{ title: "Mes livraisons" }, { name: "robots", content: "noindex" }] }),
  component: MissionsPage,
});

function MissionsPage() {
  const missions = Route.useLoaderData();
  const router = useRouter();
  return (
    <div className="mx-auto w-full max-w-[480px] p-[var(--s4)]">
      <h1 className="font-titre text-[1.6rem]">Mes livraisons</h1>
      <p className="card mt-[var(--s3)] p-[var(--s3)] font-bold">
        Faites confirmer le client devant vous, colis vérifié : cette confirmation est le gage de votre paiement.
      </p>
      {missions.length ? null : <p>Aucune livraison en cours.</p>}
      {missions.map((mission) => (
        <section key={mission.id} className="card mt-[var(--s3)] space-y-2 p-[var(--s3)]">
          <p className="font-bold">{mission.reference}</p>
          <p>{mission.delivery_address}</p>
          <button
            type="button"
            className="btn btn-primary w-full"
            disabled={Boolean(mission.arrived_at)}
            onClick={async () => {
              await markArrived({ data: { order_id: mission.id } });
              await router.invalidate();
            }}
          >
            {mission.arrived_at ? "Arrivée signalée, en attente du client" : "Je suis arrivé"}
          </button>
        </section>
      ))}
    </div>
  );
}
