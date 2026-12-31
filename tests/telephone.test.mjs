import test from "node:test";
import assert from "node:assert/strict";
import { containsPhone } from "../src/lib/contact-filter.js";
import { openState } from "../src/lib/opening.js";

test("les numéros sont détectés", () => {
  for (const text of [
    "Appelez le 0197123456",
    "01 97 12 34 56",
    "+229 01-97-12-34-56",
    "mon ancien numéro : 97.12.34.56",
    "whatsapp +33 6 12 34 56 78",
    "zéro un quatre-vingt-dix-sept douze trente-quatre cinquante-six",
  ]) assert.ok(containsPhone(text), text);
});

test("les textes courants passent", () => {
  for (const text of [
    "Une portion à 1 000 FCFA et deux à 2 500 FCFA",
    "Ouvert de 11:00 à 22:00, lot 1234",
    "Retrait le 30/12/2026",
    "Trois portions, deux akassa et une boisson",
    "Minimum 500, livraison 1000",
  ]) assert.ok(!containsPhone(text), text);
});

test("ouverture selon l'interrupteur et les horaires du Bénin", () => {
  const vendor = { is_open: true, hours: "11:00 - 22:00" };
  const at = (v, time) => openState(v, new Date(time)).open;
  assert.ok(at(vendor, "2026-12-30T12:00:00Z"));
  assert.ok(!at(vendor, "2026-12-30T22:30:00Z"));
  assert.ok(!at({ ...vendor, is_open: false }, "2026-12-30T12:00:00Z"));
});
