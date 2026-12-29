import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const view = (p, place) => ({
  id: p.id, date: p.created_date, reference: p.order_reference, place,
  amount: Number(p.amount_xof || 0), commission: Number(p.commission_xof || 0), status: p.status,
});

/** Chacun ne voit que ses propres reversements : professionnel et livreur. */
export const getEarnings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const email = String(context.user.email || "");
    const options = { sort: "-created_date", limit: 500 };
    const [sales, courses] = await Promise.all([
      service.entities.Payout.filter({ vendor_owner_email: email }, options),
      service.entities.DeliveryPayout.filter({ courier_email: email.toLowerCase() }, options),
    ]);
    return [
      ...listOf(sales).map((p) => view(p, p.vendor_name || "Point de vente")),
      ...listOf(courses).map((p) => view(p, "Livraisons")),
    ];
  });
