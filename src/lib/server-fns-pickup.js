import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 409) => Object.assign(new Error(message), { status });
const PAID = ["regle", "partiellement_rembourse"];
const id = z.string().min(1).max(80);

/** Uniquement les commandes du client connecté, pour ce point de vente. */
export const listPickups = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ vendor_id: id }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await service.entities.Vendor.get(data.vendor_id).catch(() => null);
    if (!vendor) throw refuse("QR code invalide.", 404);
    const orders = listOf(await service.entities.Order.filter(
      { vendor_id: vendor.id, customer_user_id: context.user.id, payment_status: { $in: PAID } },
      { sort: "-created_date", limit: 30 },
    )).filter((o) => o.mode !== "livraison" && !["remise", "livree", "annulee", "remboursee"].includes(o.status));
    return {
      vendor_name: vendor.name,
      orders: orders.map(({ id, reference, status, total_xof, payment_issue }) => ({
        id, reference, total_xof, ready: status === "prete" && !payment_issue,
      })),
    };
  });

export const confirmPickup = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ order_id: id, vendor_id: id, checked: z.literal(true) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const log = (result, detail = "") => service.entities.PickupLog.create({
      order_id: data.order_id, vendor_id: data.vendor_id, user_id: context.user.id, result, detail,
    });
    const { withPaymentLock } = await import("@/lib/payment-lock.server");
    const { afterOrderStatusChange } = await import("@/lib/order-events.server");
    try {
      return await withPaymentLock(service, data.order_id, async (order) => {
        if (order.customer_user_id !== context.user.id) throw refuse("Cette commande ne vous appartient pas.", 403);
        if (order.vendor_id !== data.vendor_id) throw refuse("Ce n'est pas le bon point de vente.");
        if (order.mode === "livraison") throw refuse("Cette commande est prévue en livraison.");
        if (order.picked_up_at || order.status === "remise") throw refuse("Cette commande a déjà été retirée.");
        if (!PAID.includes(order.payment_status) || order.payment_issue) throw refuse("Le retrait est bloqué pour cette commande.");
        if (order.status !== "prete") throw refuse("Cette commande n'est pas encore disponible au retrait.");
        const updated = await service.entities.Order.update(order.id, {
          status: "remise", picked_up_at: new Date().toISOString(), picked_up_by: context.user.id,
        });
        await log("confirme");
        await afterOrderStatusChange(service, updated, "remise");
        return { reference: updated.reference, picked_up_at: updated.picked_up_at };
      });
    } catch (error) {
      await log("refuse", String(error.message).slice(0, 200));
      throw error;
    }
  });

/** Points de vente dont l'utilisateur peut imprimer le QR code. */
export const listPosters = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const query = context.user.role === "admin" ? {} : { owner_email: context.user.email };
    const vendors = listOf(await service.entities.Vendor.filter(query, { limit: 200 }));
    return vendors.map(({ id, name, commune }) => ({ id, name, commune }));
  });
