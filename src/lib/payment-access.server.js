import { paymentError } from "@/lib/payment-lock.server";

export async function openPaymentOrder(context, data) {
  const service = context.getBase44().asServiceRole;
  const order = await service.entities.Order.get(data.order_id);
  // Guest checkout uses the unguessable tracking code and never requires auth.me().
  if (data.code && order.access_code && data.code === order.access_code) return { service, order };
  const user = await context.getBase44().auth.me().catch((error) => {
    if (error.status === 401 || error.status === 403) return null;
    throw error;
  });
  if (!user || (user.role !== "admin" && order.customer_user_id !== user.id)) {
    throw paymentError("Cette commande n'est pas accessible depuis ce compte.", 403);
  }
  return { service, order };
}

export async function assertPayableVendor(service, order, environment) {
  if (environment !== "live") return;
  const page = await service.entities.User.filter({ role: "admin" });
  const admins = Array.isArray(page) ? page : (page?.items ?? []);
  const buyer = String(order.customer_email || "").toLowerCase();
  if (admins.some((a) => a.id === order.customer_user_id || (buyer && String(a.email).toLowerCase() === buyer))) {
    throw paymentError("Un compte administrateur ne peut pas effectuer d'achat réel.");
  }
  const vendor = await service.entities.Vendor.get(order.vendor_id);
  if (vendor.is_demo) throw paymentError("Paiement réel indisponible sur une fiche de démonstration.");
  if (!vendor.owner_email) throw paymentError("Ce point de vente n'est pas encore rattaché à un compte professionnel.");
  const owners = await service.entities.User.filter({ email: vendor.owner_email });
  if (!owners.length) throw paymentError("Le compte professionnel de ce point de vente n'est pas encore actif.");
}