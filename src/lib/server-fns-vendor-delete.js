import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 409) => Object.assign(new Error(message), { status });

/** Le pro supprime ses points de vente, l'admin n'importe lequel. L'historique des commandes reste. */
export const deleteVendor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ vendor_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await service.entities.Vendor.get(data.vendor_id);
    if (context.user.role !== "admin" && vendor.owner_email !== context.user.email) {
      throw refuse("Ce point de vente ne vous appartient pas.", 403);
    }
    const running = listOf(await service.entities.Order.filter(
      { vendor_id: vendor.id, payment_status: "regle", status: { $nin: ["remise", "livree", "annulee", "remboursee"] } },
      { limit: 1 },
    ));
    const unpaid = listOf(await service.entities.Payout.filter({ vendor_id: vendor.id, status: "a_reverser" }, { limit: 1 }));
    if (running.length || unpaid.length) {
      throw refuse("Des commandes payées ou des versements sont encore en cours.");
    }
    const products = listOf(await service.entities.Product.filter({ vendor_id: vendor.id }, { limit: 500 }));
    for (const product of products) await service.entities.Product.delete(product.id);
    await service.entities.Vendor.delete(vendor.id);
    await service.entities.AdminAuditLog.create({
      actor_id: context.user.id, actor_email: context.user.email,
      action: "point de vente supprimé", target_id: vendor.id, detail: vendor.name,
    });
    return { ok: true };
  });
