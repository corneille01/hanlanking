import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

function adminService(context) {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("Administration uniquement."), { status: 403 });
  }
  return context.getBase44().asServiceRole;
}

export const listDeliveryPayouts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const page = await adminService(context).entities.DeliveryPayout.filter({}, { sort: "-created_date", limit: 100 });
    return Array.isArray(page) ? page : (page?.items ?? []);
  });

/** Enregistre un versement déjà effectué, avec sa référence de transaction. */
export const markDeliveryPaid = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80), reference: z.string().trim().min(4).max(80) }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const result = await service.entities.DeliveryPayout.updateMany(
      { id: data.id, status: "a_reverser" },
      { $set: { status: "envoye", reference: data.reference } },
    );
    if (result.updated !== 1) throw Object.assign(new Error("Ce reversement a déjà été traité."), { status: 409 });
    await service.entities.AdminAuditLog.create({
      actor_id: context.user.id, actor_email: context.user.email,
      action: "reversement livraison", target_id: data.id, detail: data.reference,
    });
    const payout = await service.entities.DeliveryPayout.get(data.id);
    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_email: payout.courier_email, kind: "paiement", title: "Reversement effectué",
      body: `Commande ${payout.order_reference} : ${payout.amount_xof} FCFA versés.`,
      action_url: "/gains", dedupe_key: `delivery-paid-${data.id}`,
    });
    return { ok: true };
  });
