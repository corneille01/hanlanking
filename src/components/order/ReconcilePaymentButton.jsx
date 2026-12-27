import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { reconcileOrderPayment } from "@/lib/server-fns-payments";

export default function ReconcilePaymentButton({ orderId }) {
  const reconcile = useServerFn(reconcileOrderPayment);
  const router = useRouter();
  const mutation = useMutation({ mutationFn: () => reconcile({ data: { order_id: orderId } }), onSuccess: () => router.invalidate() });
  return <div className="space-y-2">
    <button type="button" className="btn btn-outline text-sm" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
      {mutation.isPending ? "Vérification auprès de Stripe…" : "Réconcilier avec Stripe"}
    </button>
    {mutation.error ? <p className="text-erreur text-sm" role="alert">{mutation.error.message}</p> : null}
    {mutation.isSuccess ? <p className="aide" role="status">État vérifié auprès de Stripe.</p> : null}
  </div>;
}