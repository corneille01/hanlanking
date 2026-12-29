import { notify } from "@/lib/notify.server";

export async function notifyArrival(service, order, step) {
  if (order.is_gift && order.recipient_email) {
    const page = await service.entities.User.filter({ email: order.recipient_email });
    const recipient = (Array.isArray(page) ? page : page?.items || [])[0];
    if (recipient) {
      await notify(service, {
        user_id: recipient.id, user_email: recipient.email, kind: "livreur",
        title: "Votre cadeau est arrivé !",
        body: `Commande ${order.reference} : vérifiez le colis devant le livreur, puis confirmez.`,
        action_url: `/reception/${order.id}`, dedupe_key: `${step}-gift-${order.id}`,
      });
    }
  }
  await notify(service, {
    user_id: order.customer_user_id,
    user_email: order.customer_email,
    kind: "livreur",
    title: step === "arrivee" ? "Votre commande est arrivée !" : "Confirmez la réception",
    body: order.is_gift
      ? `Commande ${order.reference} : le bénéficiaire doit confirmer la réception.`
      : `Commande ${order.reference} : vérifiez que vous l'avez bien reçue avant de confirmer.`,
    action_url: order.is_gift
      ? `/commandes/${order.id}?code=${encodeURIComponent(order.access_code || "")}`
      : `/reception/${order.id}?code=${encodeURIComponent(order.access_code || "")}`,
    dedupe_key: `${step}-${order.id}`,
  });
}

/** Un seul rappel après 30 minutes. Le silence ne vaut jamais confirmation. */
export async function remindReceptions(service) {
  const page = await service.entities.Order.filter({ status: "en_livraison" }, { limit: 100 });
  for (const order of Array.isArray(page) ? page : (page?.items ?? [])) {
    if (order.arrived_at && !order.delivery_dispute && Date.now() - Date.parse(order.arrived_at) > 30 * 60000) {
      await notifyArrival(service, order, "rappel");
    }
  }
}
