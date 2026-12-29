import { test } from "node:test";
import assert from "node:assert/strict";
import { promoteIfReady, signReception, signVendor } from "@/lib/pickup.server";
import { allocateLots, availablePoints, buildLots } from "@/lib/crown-lots";

const secretStore = () => {
  const rows = [];
  return { entities: { AppSecret: { filter: async () => rows.slice(0, 1), create: async (r) => rows.push(r) } } };
};

test("signature QR stable, distincte par point de vente et par usage", async () => {
  const s = secretStore();
  const a = await signVendor(s, "v1");
  assert.equal(a, await signVendor(s, "v1"));
  assert.notEqual(a, await signVendor(s, "v2"));
  assert.notEqual(a, await signReception(s, "v1"));
});

test("une commande n'est pas prête avant le délai, ni sans paiement", async () => {
  const recent = { id: "o", status: "payee", payment_status: "regle", paid_at: new Date().toISOString() };
  assert.equal((await promoteIfReady({}, recent, { prep_minutes: 30 })).status, "payee");
  const unpaid = { ...recent, payment_status: "a_regler", paid_at: "2020-01-01" };
  assert.equal((await promoteIfReady({}, unpaid, { prep_minutes: 1 })).status, "payee");
});

test("un lot expiré n'est plus utilisable", () => {
  const lots = buildLots([
    { id: "a", points: 5, expires_at: "2000-01-01" },
    { id: "b", points: 3, expires_at: "2999-01-01" },
  ]);
  assert.equal(availablePoints(lots), 3);
  assert.deepEqual(allocateLots(lots, 2).map((p) => p.lot_id), ["b"]);
});
