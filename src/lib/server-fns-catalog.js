import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

function adminService(context) {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("Action réservée à l'administration."), { status: 403 });
  }
  return context.getBase44().asServiceRole;
}
const audit = (service, context, action, target_id, detail) =>
  service.entities.AdminAuditLog.create({
    actor_id: context.user.id, actor_email: context.user.email, action, target_id, detail,
  });

export const getCatalogAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = adminService(context);
    const [coupons, products] = await Promise.all([
      service.entities.Coupon.filter({}, { sort: "-created_date", limit: 100 }),
      service.entities.Product.filter({}, { sort: "-created_date", limit: 200 }),
    ]);
    return { coupons: listOf(coupons), products: listOf(products) };
  });

export const createCoupon = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/),
    percent: z.coerce.number().int().min(1).max(50),
    min_xof: z.coerce.number().int().min(0),
    max_uses: z.coerce.number().int().min(1).max(1000),
    expires_at: z.string().date(),
  }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    if (listOf(await service.entities.Coupon.filter({ code: data.code }, { limit: 1 })).length) {
      throw Object.assign(new Error("Ce code existe déjà."), { status: 409 });
    }
    const coupon = await service.entities.Coupon.create({
      ...data, expires_at: `${data.expires_at}T23:59:59+01:00`, active: true,
    });
    await audit(service, context, "coupon créé", coupon.id, data.code);
    return { ok: true };
  });

export const toggleItem = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: z.enum(["coupon", "product"]), id: z.string().min(1).max(80), on: z.boolean() }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    if (data.kind === "coupon") await service.entities.Coupon.update(data.id, { active: data.on });
    else await service.entities.Product.update(data.id, { is_available: data.on });
    await audit(service, context, `${data.kind} ${data.on ? "activé" : "désactivé"}`, data.id, data.id);
    return { ok: true };
  });
