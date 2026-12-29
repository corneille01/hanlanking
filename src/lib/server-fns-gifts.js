import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 409) => Object.assign(new Error(message), { status });
const emailOf = (user) => String(user?.email || "").toLowerCase();

export const listGifts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const options = { sort: "-created_date", limit: 100 };
    const [received, sent] = await Promise.all([
      service.entities.Order.filter({ recipient_email: emailOf(context.user), is_gift: true, payment_status: "regle" }, options),
      service.entities.Order.filter({ customer_user_id: context.user.id, is_gift: true }, options),
    ]);
    // Le code d'accès de l'acheteur n'est jamais transmis au bénéficiaire.
    const view = (o) => ({
      id: o.id, reference: o.reference, date: o.created_date, vendor_name: o.vendor_name, total_xof: o.total_xof,
      status: o.status, recipient_name: o.recipient_name, recipient_email: o.recipient_email || "",
      from: o.customer_name, message: o.gift_message, items: (o.items || []).map((i) => `${i.quantity} × ${i.name}`),
      awaiting: o.mode === "livraison" && o.status === "en_livraison" && Boolean(o.arrived_at),
    });
    return { received: listOf(received).map(view), sent: listOf(sent).map(view) };
  });

/** L'acheteur désigne le compte du bénéficiaire : le cadeau apparaît chez lui. */
export const shareGift = createServerFn({ method: "POST" })
  .validator(z.object({
    order_id: z.string().min(1).max(80),
    code: z.string().max(80).optional(),
    email: z.string().trim().toLowerCase().email(),
  }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const user = await context.getBase44().auth.me().catch(() => null);
    const order = await service.entities.Order.get(data.order_id);
    const buyer = (user && order.customer_user_id === user.id) || (data.code && data.code === order.access_code);
    if (!buyer || !order.is_gift) throw refuse("Action non autorisée.", 403);
    if (order.delivered_at || (order.arrived_at && order.recipient_email)) throw refuse("Le bénéficiaire ne peut plus être modifié.");
    if (data.email === emailOf(user) || data.email === String(order.customer_email || "").toLowerCase()) {
      throw refuse("Indiquez l'adresse du bénéficiaire, pas la vôtre.");
    }
    const [recipient] = listOf(await service.entities.User.filter({ email: data.email }));
    if (!recipient) throw refuse("Aucun compte avec cette adresse. Le bénéficiaire doit d'abord s'inscrire.", 404);
    await service.entities.Order.update(order.id, { recipient_email: data.email });
    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: recipient.id, user_email: recipient.email, kind: "recompense", title: "Vous avez reçu un cadeau",
      body: `${order.customer_name} vous offre une commande chez ${order.vendor_name}.`,
      action_url: "/cadeaux", dedupe_key: `gift-${order.id}-${recipient.id}`,
    });
    return { ok: true };
  });
