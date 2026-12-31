/* Aides serveur du programme Roi cochon (réglages, lots, accès). */

import { CROWN_VALIDITY_DAYS, DEFAULT_CROWN_SETTINGS } from "@/lib/crowns";
import { availablePoints, buildLots } from "@/lib/crown-lots";

export const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

/** Réglages du programme, créés à la première lecture s'ils n'existent pas. */
export async function loadSettings(service) {
  const page = await service.entities.CrownSetting.filter({ key: "programme" }, { limit: 1 });
  const found = listOf(page)[0];
  if (found) return { ...DEFAULT_CROWN_SETTINGS, ...found };
  const created = await service.entities.CrownSetting.create({ ...DEFAULT_CROWN_SETTINGS });
  return { ...DEFAULT_CROWN_SETTINGS, ...created };
}

export const costsOf = (settings) => ({
  boisson: Number(settings.cost_boisson ?? DEFAULT_CROWN_SETTINGS.cost_boisson),
  akassa: Number(settings.cost_akassa ?? DEFAULT_CROWN_SETTINGS.cost_akassa),
  piron: Number(settings.cost_piron ?? DEFAULT_CROWN_SETTINGS.cost_piron),
});

export async function entriesOf(service, userId, limit = 300) {
  const page = await service.entities.CrownEntry.filter(
    { user_id: userId },
    { sort: "-created_date", limit },
  );
  return listOf(page);
}

export async function lotsOf(service, userId, settings) {
  const entries = await entriesOf(service, userId);
  return buildLots(entries, {
    validityDays: Number(settings.validity_days || CROWN_VALIDITY_DAYS),
    validityMonths: settings.validity_months,
    expiryEnabled: settings.expiry_enabled,
  });
}

/** Solde disponible et lots détaillés d'un client. */
export async function balanceOf(service, userId, settings) {
  const lots = await lotsOf(service, userId, settings);
  return { balance: availablePoints(lots), lots };
}

/** Journal d'audit des opérations d'administration. */
export async function writeAudit(service, context, entry) {
  return service.entities.CrownAuditLog.create({
    actor_id: context.user?.id || "",
    actor_email: context.user?.email || "",
    action: entry.action,
    target_type: entry.target_type || "",
    target_id: entry.target_id || "",
    old_value: entry.old_value === undefined ? "" : String(entry.old_value),
    new_value: entry.new_value === undefined ? "" : String(entry.new_value),
    reason: entry.reason || "",
  });
}

/** Identifiant du compte d'un professionnel, pour l'avertir dans l'application. */
export async function userIdByEmail(service, email) {
  if (!email) return "";
  const page = await service.entities.User.filter({ email }, { limit: 1 }).catch(() => []);
  return listOf(page)[0]?.id || "";
}

export async function vendorForUser(context, vendorId) {
  const service = context.getBase44().asServiceRole;
  const page = await service.entities.Vendor.filter(
    { owner_email: context.user.email, ...(vendorId ? { id: vendorId } : {}) },
    { limit: 1 },
  );
  return listOf(page)[0] || null;
}