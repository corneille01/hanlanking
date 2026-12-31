import { createFileRoute } from "@tanstack/react-router";
import { resolveAgentOrder } from "@/lib/agent-order.server";

import { hasPhone, NO_PHONE } from "@/lib/contact-filter";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export const Route = createFileRoute("/api/agent/order-message")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const body = await request.json().catch(() => ({}));
        const message = String(body?.message || "").trim();
        if (message.length < 2 || message.length > 600) {
          return Response.json(
            { error: "Le message doit contenir entre 2 et 600 caractères." },
            { status: 400 },
          );
        }

        if (hasPhone(message)) return Response.json({ error: NO_PHONE }, { status: 400 });

        try {
          const { service, order } = await resolveAgentOrder(context, body);
          const vendors = await service.entities.Vendor.filter(
            { id: order.vendor_id },
            { limit: 1 },
          );
          const vendor = listOf(vendors)[0] || null;

          await service.entities.Message.create({
            order_id: order.id,
            order_reference: order.reference,
            vendor_id: order.vendor_id,
            vendor_name: order.vendor_name,
            vendor_owner_email: vendor?.owner_email || "",
            customer_user_id: order.customer_user_id || "",
            customer_name: order.customer_name,
            sender_role: "client",
            body: message,
            read_by_pro: false,
            read_by_client: true,
          });

          return Response.json({ sent: true, reference: order.reference });
        } catch (error) {
          return Response.json(
            { error: error.message || "Le message n'a pas pu être transmis." },
            { status: error.status || 500 },
          );
        }
      },
    },
  },
});