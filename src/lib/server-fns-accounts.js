import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

function adminService(context) {
  if (context.user?.role !== "admin") throw refuse("Action réservée à l'administration.");
  return context.getBase44().asServiceRole;
}

export const listAccounts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = adminService(context);
    const [users, statuses, logs] = await Promise.all([
      // Lecture du registre User : forme positionnelle obligatoire.
      service.entities.User.filter({}, "-created_date", 200),
      service.entities.AccountStatus.filter({ suspended: true }, { limit: 500 }),
      service.entities.AdminAuditLog.filter({}, { sort: "-created_date", limit: 30 }),
    ]);
    const suspended = new Set(listOf(statuses).map((s) => s.user_id));
    return {
      me: context.user.id,
      accounts: listOf(users).map(({ id, email, full_name, role }) => ({
        id,
        email,
        full_name,
        role,
        suspended: suspended.has(id),
      })),
      logs: listOf(logs).map(({ id, actor_email, action, detail, created_date }) => ({
        id,
        actor_email,
        action,
        detail,
        created_date,
      })),
    };
  });

export const updateAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      user_id: z.string().min(1).max(80),
      role: z.enum(["admin", "user"]).optional(),
      suspended: z.boolean().optional(),
      reason: z.string().trim().min(3).max(300),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const { user_id, role, suspended, reason } = data;
    if (user_id === context.user.id) throw refuse("Vous ne pouvez pas modifier votre propre compte.", 409);
    const target = await service.entities.User.get(user_id);
    if (suspended === true && target.role === "admin") {
      throw refuse("Retirez d'abord le rôle administrateur.", 409);
    }

    const log = (action) =>
      service.entities.AdminAuditLog.create({
        actor_id: context.user.id,
        actor_email: context.user.email,
        action,
        target_id: user_id,
        detail: `${target.email} : ${reason}`,
      });

    if (role && role !== target.role) {
      await service.entities.User.update(user_id, { role });
      await log(`rôle → ${role}`);
    }
    if (typeof suspended === "boolean") {
      const [row] = listOf(await service.entities.AccountStatus.filter({ user_id }, { limit: 1 }));
      const values = { user_id, suspended, reason };
      if (row) await service.entities.AccountStatus.update(row.id, values);
      else await service.entities.AccountStatus.create(values);
      await log(suspended ? "suspension" : "réactivation");
    }
    return { ok: true };
  });

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({ user_id: z.string().min(1).max(80), reason: z.string().trim().min(3).max(300) }),
  )
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    if (data.user_id === context.user.id) {
      throw refuse("Vous ne pouvez pas supprimer votre propre compte ici.", 409);
    }
    const target = await service.entities.User.get(data.user_id);
    if (target.role === "admin") throw refuse("Retirez d'abord le rôle administrateur.", 409);
    const owned = await service.entities.Vendor.filter({ owner_email: target.email }, { limit: 1 });
    if (listOf(owned).length) {
      throw refuse("Supprimez d'abord ses points de vente (tableau d'administration).", 409);
    }
    const { eraseAccountData } = await import("@/lib/account-erase.server");
    await eraseAccountData(service, target);
    await service.entities.User.delete(target.id);
    await service.entities.AdminAuditLog.create({
      actor_id: context.user.id,
      actor_email: context.user.email,
      action: "suppression",
      target_id: target.id,
      detail: `${target.email} : ${data.reason}`,
    });
    return { ok: true };
  });
