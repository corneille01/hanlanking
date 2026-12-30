import { test } from "node:test";
import assert from "node:assert/strict";
import { deliveryShare, vendorShare } from "@/lib/commission";
import { recordDeliveryPayout, recordVendorPayout } from "@/lib/payout.server";
import { withPaymentLock } from "@/lib/payment-lock.server";
import { assertPayableVendor } from "@/lib/payment-access.server";

const order = {
  id: "o1", vendor_id: "v", reference: "HN-TEST", subtotal_xof: 5000, discount_xof: 500, total_xof: 5500,
  payment_status: "regle", payment_environment: "live", delivered_at: "2026-01-01",
};

function table(rows = []) {
  return {
    rows,
    get: async (id) => rows.find((r) => r.id === id) || { id, owner_email: "pro@x.bj" },
    filter: async (q) => rows.filter((r) => Object.entries(q).every(([k, v]) => r[k] === v)),
    create: async (data) => { const row = { id: `r${rows.length}`, ...data }; rows.push(row); return row; },
    updateMany: async () => ({ updated: 1 }),
  };
}
const service = () => ({
  entities: {
    Vendor: table(), Payout: table(), DeliveryPayout: table(), Order: table([order]),
    User: table([{ id: "a", role: "admin", email: "admin@x.bj" }]),
  },
});

test("commissions de 10 % sur produits et livraison", () => {
  assert.deepEqual(vendorShare(order), { commission: 450, due: 4050 });
  assert.deepEqual(deliveryShare(order), { commission: 100, due: 900 });
});

test("un seul reversement par bénéficiaire", async () => {
  const s = service();
  for (let i = 0; i < 2; i += 1) {
    await recordVendorPayout(s, order);
    await recordDeliveryPayout(s, order);
  }
  assert.equal(s.entities.Payout.rows.length, 1);
  assert.equal(s.entities.DeliveryPayout.rows.length, 1);
});

test("aucun reversement pour un paiement d'essai", async () => {
  const s = service();
  await recordVendorPayout(s, { ...order, payment_environment: "test" });
  await recordDeliveryPayout(s, { ...order, payment_environment: "test" });
  assert.equal(s.entities.Payout.rows.length + s.entities.DeliveryPayout.rows.length, 0);
});

test("le verrou de paiement refuse un second détenteur", async () => {
  const s = service();
  s.entities.Order.updateMany = async () => ({ updated: 0 });
  await assert.rejects(withPaymentLock(s, "o1", async () => true), /déjà en cours/);
});

test("un administrateur ne peut pas acheter en réel", async () => {
  const s = service();
  await assert.rejects(assertPayableVendor(s, { ...order, customer_user_id: "a" }, "live"), /administrateur/);
  await assertPayableVendor(s, { ...order, customer_user_id: "a" }, "test");
});

test("un paiement au mauvais montant ou dans une autre devise est refusé", async () => {
  const { applyVerifiedPayment } = await import("@/lib/payment.server");
  const attempt = { expected_amount: 5500, currency: "xof", order_id: "o1", provider: "stripe", environment: "live" };
  const verified = { provider: "stripe", state: "succeeded", amount: 5500, currency: "xof", environment: "live", attempt };
  for (const wrong of [{ amount: 100 }, { currency: "eur" }]) {
    await assert.rejects(applyVerifiedPayment(service(), order, { ...verified, ...wrong }), /ne correspond pas/);
  }
});
