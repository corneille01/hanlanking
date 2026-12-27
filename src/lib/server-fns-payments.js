import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

export const reconcileOrderPayment = createServerFn({ method: "POST" }).middleware([requireUser])
  .validator(z.object({ order_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Administration uniquement."), { status: 403 });
    const { reconcileStripeOrder } = await import("@/lib/stripe-events.server");
    await reconcileStripeOrder(context.getBase44().asServiceRole, data.order_id);
    return { ok: true };
  });