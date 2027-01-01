import { Check } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { readOrderAccess } from "@/lib/order-access";
import { answerReception, getReception } from "@/lib/server-fns-reception";

const savedCode = (orderId) => readOrderAccess().find((entry) => entry.id === orderId)?.code;
const text = (value) => (typeof value === "string" && value ? value : undefined);

export const Route = createFileRoute("/_site/reception/$orderId")({
  ssr: false,
  validateSearch: (search) => ({ t: text(search.t), code: text(search.code), q: text(search.q), exp: Number(search.exp) || undefined }),
  loaderDeps: ({ search }) => search,
  loader: ({ params, deps }) => getReception({ data: { order_id: params.orderId, ...deps, code: deps.code || savedCode(params.orderId) } }),
  head: () => ({ meta: [{ title: "Réception — HANLAN BÉNIN" }, { name: "robots", content: "noindex" }] }),
  errorComponent: ({ error }) => <p className="p-[var(--s4)]" role="alert">{error.message}</p>,
  component: ReceptionPage,
});

function ReceptionPage() {
  const reception = Route.useLoaderData();
  const { orderId } = Route.useParams();
  const search = Route.useSearch();
  const orderCode = search.code || savedCode(orderId);
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(extra) {
    setBusy(true);
    setError("");
    try {
      await answerReception({ data: { order_id: orderId, ...search, code: search.code || savedCode(orderId), checked, ...extra } });
      await router.invalidate();
    } catch (caught) {
      setError(caught.message);
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto w-full max-w-[480px] space-y-3 p-[var(--s4)]">
      <Breadcrumbs
        items={[
          {
            label: `Commande ${reception.reference}`,
            ...(orderCode
              ? {
                  to: "/commandes/$orderId",
                  params: { orderId },
                  search: { code: orderCode },
                }
              : {}),
          },
          { label: "Réception" },
        ]}
      />
      <h1 className="font-titre text-[1.6rem]">Commande {reception.reference}</h1>
      {reception.delivered ? <p role="status"><Check aria-hidden="true" className="mr-2 inline h-5 w-5 text-[var(--piment)]" />Réception confirmée. Merci.</p> : null}
      {reception.disputed ? <p role="status">Votre signalement a été transmis à l'administration.</p> : null}
      {!reception.awaiting && !reception.delivered && !reception.disputed ? <p>Le livreur n'a pas encore signalé son arrivée.</p> : null}
      {reception.awaiting ? (
        <>
          <p>Vérifiez que vous avez bien reçu votre commande avant de confirmer.</p>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="h-6 w-6" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            J'ai bien reçu ma commande.
          </label>
          <button type="button" className="btn btn-primary w-full" disabled={!checked || busy} onClick={() => send()}>
            Confirmer la réception
          </button>
          <label className="label">
            Un problème ?
            <textarea className="field" value={problem} onChange={(e) => setProblem(e.target.value)} maxLength={300} />
          </label>
          <button type="button" className="btn btn-outline w-full" disabled={problem.trim().length < 5 || busy} onClick={() => send({ problem })}>
            Signaler le problème
          </button>
        </>
      ) : null}
      {error ? <p role="alert" className="text-erreur">{error}</p> : null}
    </div>
  );
}
