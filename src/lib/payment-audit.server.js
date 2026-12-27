import { paymentItems } from "@/lib/payment-lock.server";

export async function paymentAudit(service, entry, action) {
  const existing = paymentItems(await service.entities.PaymentEvent.filter({ provider: entry.provider, event_id: entry.event_id }, { limit: 1 }))[0];
  if (existing?.state === "processed") return { duplicate: true };
  const log = existing || await service.entities.PaymentEvent.create({ ...entry, state: "received" });
  try {
    const result = await action();
    await service.entities.PaymentEvent.update(log.id, { state: "processed", processed_at: new Date().toISOString(), message: result?.ignored ? "Événement sans effet financier." : "État vérifié auprès du prestataire." });
    return result;
  } catch (error) {
    console.error("payment_event_error", entry.provider, entry.event_id, entry.order_id, error.message);
    await service.entities.PaymentEvent.update(log.id, { state: error.status < 500 ? "rejected" : "error", message: String(error.message).slice(0, 500) });
    throw error;
  }
}