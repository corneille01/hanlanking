import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

async function currentUser(context) {
  return context.getBase44().auth.me().catch((error) => {
    if (error?.status === 401 || error?.status === 403) return null;
    throw error;
  });
}

const threadSchema = z.object({
  order_id: z.string().min(1).max(80),
  code: z.string().max(80).optional(),
});

async function openThread(context, data) {
  const service = context.getBase44().asServiceRole;
  const order = await service.entities.Order.get(data.order_id).catch(() => null);
  if (!order) throw refuse("Commande introuvable.", 404);

  const user = await currentUser(context);
  const vendors = await service.entities.Vendor.filter({ id: order.vendor_id }, { limit: 1 });
  const vendor = listOf(vendors)[0] || null;

  let role = null;
  if (user && user.role === "admin") role = "admin";
  else if (user && order.customer_user_id && order.customer_user_id === user.id) role = "client";
  else if (data.code && order.access_code && data.code === order.access_code) role = "client";
  else if (user && vendor && vendor.owner_email && vendor.owner_email === user.email) role = "pro";

  if (!role) throw refuse("Cette conversation n'est pas accessible depuis ce compte.", 403);
  return { service, order, vendor, role, user };
}

export const listOrderMessages = createServerFn({ method: "POST" })
  .validator(threadSchema)
  .handler(async ({ data, context }) => {
    const { service, order, role } = await openThread(context, data);
    const page = await service.entities.Message.filter(
      { order_id: order.id },
      { sort: "created_date", limit: 100 },
    );
    if (role === "pro") {
      await service.entities.Message.updateMany(
        { order_id: order.id, sender_role: "client", read_by_pro: false },
        { $set: { read_by_pro: true } },
      );
    }
    if (role === "client") {
      await service.entities.Message.updateMany(
        { order_id: order.id, sender_role: "pro", read_by_client: false },
        { $set: { read_by_client: true } },
      );
    }

    const visible = listOf(page)
      .filter((message) =>
        role === "pro"
          ? !message.hidden_for_pro
          : role === "client"
            ? !message.hidden_for_client
            : true,
      )
      .map((message) =>
        message.deleted_for_all
          ? { ...message, body: "", media_uri: "", media_name: "", media_kind: "" }
          : message,
      );

    return { messages: visible, role };
  });

/** Prévenir l'autre partie qu'un message vient d'arriver, sans doublon. */
async function notifyMessage(service, message, order, vendor, fromPro) {
  const { notify } = await import("@/lib/notify.server");
  const preview = message.body
    ? message.body.slice(0, 90)
    : message.media_kind === "audio"
      ? "Message vocal reçu."
      : message.media_kind === "video"
        ? "Vidéo reçue."
        : "Pièce jointe reçue.";

  if (fromPro) {
    await notify(service, {
      user_id: order.customer_user_id,
      user_email: order.customer_email,
      kind: "commande",
      title: "Nouveau message du professionnel",
      body: preview,
      action_url: `/commandes/${order.id}?code=${order.access_code || ""}`,
      dedupe_key: `msg-${message.id}`,
    });
    return;
  }

  await notify(service, {
    user_email: vendor?.owner_email || message.vendor_owner_email,
    kind: "commande",
    title: "Nouveau message d'un client",
    body: preview,
    action_url: "/pro",
    dedupe_key: `msg-${message.id}`,
  });
}

export const sendOrderMessage = createServerFn({ method: "POST" })
  .validator(threadSchema.extend({ body: z.string().trim().min(1).max(600) }))
  .handler(async ({ data, context }) => {
    const { service, order, vendor, role } = await openThread(context, data);
    const fromPro = role === "pro";
    const created = await service.entities.Message.create({
      order_id: order.id,
      order_reference: order.reference,
      vendor_id: order.vendor_id,
      vendor_name: order.vendor_name,
      vendor_owner_email: vendor?.owner_email || "",
      customer_user_id: order.customer_user_id || "",
      customer_name: order.customer_name,
      sender_role: fromPro ? "pro" : "client",
      body: data.body,
      read_by_pro: fromPro,
      read_by_client: !fromPro,
    });
    await notifyMessage(service, created, order, vendor, fromPro);
    return created;
  });

export const editOrderMessage = createServerFn({ method: "POST" })
  .validator(
    threadSchema.extend({
      message_id: z.string().min(1).max(80),
      body: z.string().trim().min(1).max(600),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, role } = await openThread(context, data);
    const message = await service.entities.Message.get(data.message_id).catch(() => null);
    if (!message) throw refuse("Message introuvable.", 404);

    const author = role === "pro" ? "pro" : "client";
    if (message.sender_role !== author && role !== "admin") {
      throw refuse("Seul l'auteur peut modifier ce message.", 403);
    }
    if (message.deleted_for_all) throw refuse("Ce message a été supprimé.", 409);
    if (message.media_uri) throw refuse("Une pièce jointe ne peut pas être modifiée.", 409);

    return service.entities.Message.update(message.id, {
      body: data.body,
      edited_at: new Date().toISOString(),
    });
  });

export const deleteOrderMessage = createServerFn({ method: "POST" })
  .validator(
    threadSchema.extend({
      message_id: z.string().min(1).max(80),
      scope: z.enum(["me", "all"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, role } = await openThread(context, data);
    const message = await service.entities.Message.get(data.message_id).catch(() => null);
    if (!message) throw refuse("Message introuvable.", 404);

    const author = role === "pro" ? "pro" : "client";

    if (data.scope === "me") {
      return service.entities.Message.update(message.id, {
        [role === "pro" ? "hidden_for_pro" : "hidden_for_client"]: true,
      });
    }

    if (message.sender_role !== author && role !== "admin") {
      throw refuse("Seul l'auteur peut supprimer ce message pour tous.", 403);
    }

    // Le contenu disparaît, l'existence de l'échange reste tracée comme preuve.
    return service.entities.Message.update(message.id, {
      deleted_for_all: true,
      body: "",
      media_uri: "",
      media_name: "",
      edited_at: new Date().toISOString(),
    });
  });

export const sendOrderMedia = createServerFn({ method: "POST" })
  .validator(
    threadSchema.extend({
      media_uri: z.string().min(4).max(400),
      media_kind: z.enum(["audio", "video", "file"]),
      media_name: z.string().max(120).optional(),
      media_seconds: z.number().min(0).max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, vendor, role } = await openThread(context, data);
    const fromPro = role === "pro";
    const created = await service.entities.Message.create({
      order_id: order.id,
      order_reference: order.reference,
      vendor_id: order.vendor_id,
      vendor_name: order.vendor_name,
      vendor_owner_email: vendor?.owner_email || "",
      customer_user_id: order.customer_user_id || "",
      customer_name: order.customer_name,
      sender_role: fromPro ? "pro" : "client",
      body: "",
      media_kind: data.media_kind,
      media_uri: data.media_uri,
      media_name: data.media_name || "",
      media_seconds: data.media_seconds || 0,
      read_by_pro: fromPro,
      read_by_client: !fromPro,
    });
    await notifyMessage(service, created, order, vendor, fromPro);
    return created;
  });