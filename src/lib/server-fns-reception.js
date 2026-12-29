import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 409) => Object.assign(new Error(message), { status });
const id = z.string().min(1).max(80);
const access = { order_id: id, t: z.string().max(64).optional(), code: z.string().max(80).optional() };
const userOf = (context) => context.getBase44().auth.me().catch(() => null);
const emailOf = (user) => String(user?.email || "").toLowerCase();

/** Seul le bénéficiaire passe : jamais le livreur, ni l'acheteur d'un cadeau. */
async function assertRecipient(service, order, data, user) {
  if (user && order.courier_email === emailOf(user)) throw refuse("Le livreur ne peut pas confirmer la réception.", 403);
  const { signReception } = await import("@/lib/pickup.server");
  if (data.t && data.t === (await signReception(service, order.id))) return;
  if (order.is_gift && user && order.recipient_email === emailOf(user)) return;
  if (order.is_gift) throw refuse("Seul le bénéficiaire du cadeau peut confirmer, avec son lien personnel.", 403);
  if (user && order.customer_user_id === user.id) return;
  if (data.code && data.code === order.access_code) return;
  throw refuse("Vous n'êtes pas autorisé à confirmer cette réception.", 403);
}

const awaiting = (o) => o.mode === "livraison" && o.status === "en_livraison" && Boolean(o.arrived_at) && !o.delivery_dispute;

export const getReception = createServerFn({ method: "POST" })
  .validator(z.object(access))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const order = await service.entities.Order.get(data.order_id);
    await assertRecipient(service, order, data, await userOf(context));
    return { reference: order.reference, awaiting: awaiting(order), delivered: Boolean(order.delivered_at), disputed: Boolean(order.delivery_dispute) };
  });

export const answerReception = createServerFn({ method: "POST" })
  .validator(z.object({ ...access, checked: z.boolean(), problem: z.string().trim().min(5).max(300).optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const user = await userOf(context);
    const { withPaymentLock } = await import("@/lib/payment-lock.server");
    const { afterOrderStatusChange } = await import("@/lib/order-events.server");
    return withPaymentLock(service, data.order_id, async (order) => {
      await assertRecipient(service, order, data, user);
      if (!awaiting(order)) throw refuse("Cette livraison ne peut pas être confirmée.");
      const log = (result) => service.entities.PickupLog.create({
        order_id: order.id, vendor_id: order.vendor_id, user_id: user?.id || "invite", result, detail: data.problem || "",
      });
      if (data.problem) {
        await service.entities.Order.update(order.id, { delivery_dispute: data.problem });
        await log("reception_contestee");
        const { notify } = await import("@/lib/notify.server");
        for (const admin of listOf(await service.entities.User.filter({ role: "admin" }))) {
          await notify(service, {
            user_id: admin.id, user_email: admin.email, kind: "livreur", title: "Livraison contestée",
            body: `Commande ${order.reference} : ${data.problem}`, action_url: "/admin/livreurs",
            dedupe_key: `dispute-${order.id}-${admin.id}`,
          });
        }
        return { disputed: true };
      }
      if (!data.checked) throw refuse("Cochez la case avant de confirmer.");
      const updated = await service.entities.Order.update(order.id, { status: "livree", delivered_at: new Date().toISOString() });
      await log("reception_confirmee");
      await afterOrderStatusChange(service, updated, "livree");
      return { delivered: true };
    });
  });

export const listMissions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const orders = listOf(await service.entities.Order.filter(
      { courier_email: emailOf(context.user), status: "en_livraison" }, { limit: 30 },
    ));
    return orders.map(({ id, reference, delivery_address, arrived_at }) => ({ id, reference, delivery_address, arrived_at }));
  });

export const markArrived = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ order_id: id }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const order = await service.entities.Order.get(data.order_id);
    if (order.courier_email !== emailOf(context.user) || order.status !== "en_livraison") {
      throw refuse("Mission non autorisée.", 403);
    }
    if (order.arrived_at) return { ok: true };
    await service.entities.Order.update(order.id, { arrived_at: new Date().toISOString() });
    const { notifyArrival } = await import("@/lib/reception.server");
    await notifyArrival(service, order, "arrivee");
    return { ok: true };
  });
