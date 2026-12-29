import { secrets } from "base44:runtime";
import { afterOrderStatusChange } from "@/lib/order-events.server";

/** Signature du QR code : sans le secret, impossible d'en fabriquer un valide. */
/** Secret de signature : créé automatiquement au premier besoin, puis réutilisé. */
async function signingSecret(service) {
  const configured = secrets.get("PICKUP_QR_SECRET");
  if (configured) return configured;
  const oldest = async () => {
    const page = await service.entities.AppSecret.filter({ name: "qr" }, { sort: "created_date", limit: 1 });
    return (Array.isArray(page) ? page : page?.items || [])[0]?.value;
  };
  const existing = await oldest();
  if (existing) return existing;
  const value = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  await service.entities.AppSecret.create({ name: "qr", value });
  // Si deux demandes se croisent, toutes retiennent le plus ancien.
  return oldest();
}

export const signVendor = (service, vendorId) => sign(service, `retrait:${vendorId}`);
export const signReception = (service, orderId) => sign(service, `reception:${orderId}`);

export async function sign(service, value) {
  const secret = await signingSecret(service);
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(value));
  return Array.from(new Uint8Array(mac).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Passe une commande payée à « prête » une fois le délai du professionnel écoulé. */
export async function promoteIfReady(service, order, vendor) {
  if (!["payee", "acceptee", "en_preparation"].includes(order.status)) return order;
  if (!["regle", "partiellement_rembourse"].includes(order.payment_status) || order.payment_issue) return order;
  const delay = Number(vendor?.prep_minutes) > 0 ? Number(vendor.prep_minutes) : 30;
  const start = Date.parse(order.paid_at || order.created_date);
  // Une commande programmée est prête à l'heure choisie par le client.
  const readyAt = Date.parse(order.scheduled_for) || start + delay * 60000;
  if (!(Date.now() >= readyAt)) return order;
  const result = await service.entities.Order.updateMany({ id: order.id, status: order.status }, { $set: { status: "prete" } });
  const updated = await service.entities.Order.get(order.id);
  if (result.updated === 1) await afterOrderStatusChange(service, updated, "prete");
  return updated;
}

/** Passage périodique : promeut les commandes dont le délai est écoulé. */
export async function promoteDueOrders(service) {
  const page = await service.entities.Order.filter(
    { status: { $in: ["payee", "acceptee", "en_preparation"] }, payment_status: { $in: ["regle", "partiellement_rembourse"] } },
    { sort: "created_date", limit: 100 },
  );
  let ready = 0;
  for (const order of Array.isArray(page) ? page : (page?.items ?? [])) {
    const vendor = await service.entities.Vendor.get(order.vendor_id).catch(() => null);
    if (vendor && (await promoteIfReady(service, order, vendor)).status === "prete") ready += 1;
  }
  return ready;
}
