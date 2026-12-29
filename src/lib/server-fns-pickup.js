import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 409) => Object.assign(new Error(message), { status });
const PAID = ["regle", "partiellement_rembourse"];
const GONE = ["remise", "livree", "annulee", "remboursee", "en_livraison"];
const id = z.string().min(1).max(80);
const access = {
  vendor_id: id,
  s: z.string().max(64),
  codes: z.array(z.object({ id, code: id })).max(20),
};

const userOf = (context) => context.getBase44().auth.me().catch(() => null);
const emailOf = (user) => String(user?.email || "").toLowerCase();

/** Qui est cette personne pour cette commande ? Livreur affecté, client, ou personne. */
function roleFor(order, user, codes) {
  if (order.mode === "livraison") {
    return user && order.courier_email && order.courier_email === emailOf(user) ? "livreur" : null;
  }
  if (user && order.customer_user_id === user.id) return "client";
  return codes.some((c) => c.id === order.id && c.code === order.access_code) ? "client" : null;
}

async function checkedVendor(service, data) {
  const { signVendor } = await import("@/lib/pickup.server");
  if (data.s !== (await signVendor(service, data.vendor_id))) throw refuse("QR code invalide.", 403);
  return service.entities.Vendor.get(data.vendor_id);
}

export const listPickups = createServerFn({ method: "POST" })
  .validator(z.object(access))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await checkedVendor(service, data);
    const user = await userOf(context);
    const base = { vendor_id: vendor.id, payment_status: { $in: PAID } };
    const queries = [];
    if (user) {
      queries.push({ ...base, customer_user_id: user.id }, { ...base, courier_email: emailOf(user) });
    }
    if (data.codes.length) queries.push({ ...base, id: { $in: data.codes.map((c) => c.id) } });
    const pages = await Promise.all(
      queries.map((q) => service.entities.Order.filter(q, { sort: "-created_date", limit: 30 })),
    );
    const found = [...new Map(pages.flatMap(listOf).map((o) => [o.id, o])).values()]
      .filter((o) => !GONE.includes(o.status) && !o.picked_up_at && roleFor(o, user, data.codes));
    const { promoteIfReady } = await import("@/lib/pickup.server");
    const orders = await Promise.all(found.map((o) => promoteIfReady(service, o, vendor)));
    return {
      vendor_name: vendor.name,
      signed_in: Boolean(user),
      orders: orders.map((o) => ({
        id: o.id,
        reference: o.reference,
        ready: !o.payment_issue && (o.mode === "livraison"
          ? ["prete", "livreur_attribue", "en_recuperation"].includes(o.status)
          : o.status === "prete"),
      })),
    };
  });

export const confirmPickup = createServerFn({ method: "POST" })
  .validator(z.object({ ...access, order_id: id, checked: z.literal(true) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await checkedVendor(service, data);
    const user = await userOf(context);
    const log = (result, detail = "") => service.entities.PickupLog.create({
      order_id: data.order_id, vendor_id: vendor.id, user_id: user?.id || "invite", result, detail,
    });
    const { withPaymentLock } = await import("@/lib/payment-lock.server");
    const { afterOrderStatusChange } = await import("@/lib/order-events.server");
    const { promoteIfReady } = await import("@/lib/pickup.server");
    const { recordVendorPayout } = await import("@/lib/payout.server");
    try {
      return await withPaymentLock(service, data.order_id, async (current) => {
        const order = await promoteIfReady(service, current, vendor);
        const role = roleFor(order, user, data.codes);
        if (!role) throw refuse("Vous n'êtes pas autorisé à retirer cette commande.", 403);
        if (order.vendor_id !== vendor.id) throw refuse("Ce n'est pas le bon point de vente.");
        if (order.picked_up_at || GONE.includes(order.status)) throw refuse("Cette commande a déjà été retirée.");
        if (!PAID.includes(order.payment_status) || order.payment_issue) throw refuse("Le retrait est bloqué pour cette commande.");
        const ready = role === "livreur"
          ? ["prete", "livreur_attribue", "en_recuperation"]
          : ["prete"];
        if (!ready.includes(order.status)) throw refuse("Cette commande n'est pas encore disponible au retrait.");
        const status = role === "livreur" ? "en_livraison" : "remise";
        const updated = await service.entities.Order.update(order.id, {
          status, picked_up_at: new Date().toISOString(), picked_up_by: user?.id || "invite",
        });
        await log("confirme", role);
        // Le professionnel est payable dès que la commande quitte son point de vente.
        await recordVendorPayout(service, updated);
        await afterOrderStatusChange(service, updated, status);
        return { reference: updated.reference, picked_up_at: updated.picked_up_at };
      });
    } catch (error) {
      await log("refuse", String(error.message).slice(0, 200));
      throw error;
    }
  });

export const listPosters = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const query = context.user.role === "admin" ? {} : { owner_email: context.user.email };
    const vendors = listOf(await service.entities.Vendor.filter(query, { limit: 200 }));
    const { signVendor } = await import("@/lib/pickup.server");
    return Promise.all(vendors.map(async ({ id, name, commune }) => ({ id, name, commune, s: await signVendor(service, id) })));
  });

/** Livraisons payées à affecter à un livreur. */
export const listCourierOrders = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw refuse("Administration uniquement.", 403);
    const service = context.getBase44().asServiceRole;
    const orders = listOf(await service.entities.Order.filter(
      { mode: "livraison", payment_status: { $in: PAID } }, { sort: "-created_date", limit: 50 },
    ));
    const { signReception } = await import("@/lib/pickup.server");
    const shown = orders.filter((o) => (!GONE.includes(o.status) && !o.picked_up_at) || (o.status === "en_livraison" && (o.is_gift || o.delivery_dispute)));
    return Promise.all(shown.map(async (o) => ({
      id: o.id, reference: o.reference, vendor_name: o.vendor_name, courier_email: o.courier_email,
      dispute: o.delivery_dispute, recipient: o.is_gift ? `${o.recipient_name} · ${o.recipient_phone}` : "",
      token: o.is_gift ? await signReception(service, o.id) : "",
    })));
  });

export const assignCourier = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ order_id: id, email: z.string().trim().toLowerCase().email() }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw refuse("Administration uniquement.", 403);
    const service = context.getBase44().asServiceRole;
    await service.entities.Order.update(data.order_id, { courier_email: data.email });
    await service.entities.AdminAuditLog.create({
      actor_id: context.user.id, actor_email: context.user.email,
      action: "livreur affecté", target_id: data.order_id, detail: data.email,
    });
    return { ok: true };
  });
