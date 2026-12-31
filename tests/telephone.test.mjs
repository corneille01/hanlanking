import test from "node:test";
import assert from "node:assert/strict";
import { containsPhone } from "../src/lib/contact-filter.js";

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
