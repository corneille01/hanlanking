import { test } from "node:test";
import assert from "node:assert/strict";
import { hasPhone } from "@/lib/contact-filter";
import { openState } from "@/lib/opening";

test("les numéros sont repérés, les prix et heures passent", () => {
  assert.ok(hasPhone("appelle +229 01 97 00 00 00"));
  assert.ok(hasPhone("97.00.00.00"));
  assert.ok(hasPhone("zéro un quatre-vingt-dix-sept zéro zéro, douze trente"));
  assert.ok(hasPhone("neuf sept un deux trois quatre cinq six"));
  assert.ok(!hasPhone("je veux une portion et deux boissons à vingt heures"));
  assert.ok(!hasPhone("2 portions à 15 000 FCFA à 19h30"));
});

test("ouverture selon l'interrupteur et les horaires du Bénin", () => {
  const vendor = { is_open: true, hours: "11:00 - 22:00" };
  const isOpenNow = (v, date) => openState(v, date).open;
  assert.ok(isOpenNow(vendor, new Date("2026-12-30T12:00:00Z")));
  assert.ok(!isOpenNow(vendor, new Date("2026-12-30T22:30:00Z")));
  assert.ok(!isOpenNow({ ...vendor, is_open: false }, new Date("2026-12-30T12:00:00Z")));
});
