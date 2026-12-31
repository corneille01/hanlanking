import { createServerFn } from "@tanstack/react-start";
import { assertNoPhone } from "@/lib/contact-filter";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

/** Avis publiés d'un professionnel, avec la possibilité d'en déposer un. */
export const getVendorReviews = createServerFn({ method: "GET" })
  .validator(z.object({ vendor_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const page = await db.entities.Review.filter(
      { vendor_id: data.vendor_id, published: true },
      { sort: "-created_date", limit: 40 },
    );
    const reviews = listOf(page);
    const count = reviews.length;
    const avg = count
      ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / count
      : 0;

    const user = await db.auth.me().catch(() => null);
    let canReview = false;
    let orderId = "";
    let mine = null;
    // Le professionnel concerné et l'administration peuvent gérer les avis de
    // ce professionnel ; aucun pro ne peut toucher aux avis d'un autre.
    let canManage = false;

    if (user) {
      // owner_email n'est lisible que par l'administration : lecture en rôle service.
      const ownerPage = await context.getBase44().asServiceRole.entities.Vendor.filter({ id: data.vendor_id }, { limit: 1 });
      const owner = listOf(ownerPage)[0];
      canManage =
        user.role === "admin" ||
        Boolean(owner?.owner_email && owner.owner_email === user.email);
      mine = reviews.find((review) => review.user_id === user.id) || null;
      if (!mine) {
        // Un avis n'est possible qu'après une commande réellement payée chez ce
        // professionnel. La commande peut avoir été passée sans compte : elle
        // est alors rattachée au compte par l'adresse électronique.
        const orders = await db.entities.Order.filter(
          {
            vendor_id: data.vendor_id,
            $or: [{ customer_user_id: user.id }, { customer_email: user.email }],
          },
          { sort: "-created_date", limit: 20 },
        );
        const list = listOf(orders).filter(
          (order) =>
            order.payment_status === "regle" ||
            order.status === "remise" ||
            order.status === "livree",
        );
        const eligible =
          list.find((order) => order.status === "livree" || order.status === "remise") || list[0];
        if (eligible) {
          canReview = true;
          orderId = eligible.id;
        }
      }
    }

    return {
      reviews,
      count,
      avg,
      mine,
      canReview,
      orderId,
      canManage,
      viewerId: user?.id || "",
    };
  });

export const createReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      vendor_id: z.string().min(1).max(80),
      order_id: z.string().min(1).max(80),
      rating: z.number().int().min(1).max(5),
      comment: z.string().max(600).optional(),
      media_uri: z.string().max(400).optional(),
      media_kind: z.enum(["audio", "video"]).optional(),
      media_seconds: z.number().min(0).max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const order = await service.entities.Order.get(data.order_id).catch(() => null);
    if (!order || order.vendor_id !== data.vendor_id) {
      throw refuse("Commande introuvable pour ce professionnel.", 404);
    }
    // Auteur de la commande : le titulaire du compte, ou l'adresse utilisée
    // lors d'une commande passée sans compte.
    const isOwner =
      order.customer_user_id === context.user.id ||
      Boolean(order.customer_email && order.customer_email === context.user.email);
    if (!isOwner) {
      throw refuse("Seul le client de la commande peut laisser un avis.");
    }
    const settled =
      order.payment_status === "regle" ||
      order.status === "remise" ||
      order.status === "livree";
    if (!settled) {
      throw refuse("Une commande payée est nécessaire pour laisser un avis.", 409);
    }

    const existing = await service.entities.Review.filter(
      { order_id: order.id },
      { limit: 1 },
    );
    if (listOf(existing).length) {
      throw refuse("Un avis a déjà été déposé pour cette commande.", 409);
    }

    const vendor = await service.entities.Vendor.get(data.vendor_id).catch(() => null);
    assertNoPhone(data.comment);
    if (data.media_uri) {
      const { assertCleanMedia } = await import("@/lib/contact-media.server");
      await assertCleanMedia(service, data.media_uri);
    }

    return service.entities.Review.create({
      vendor_id: data.vendor_id,
      vendor_slug: vendor?.slug || "",
      order_id: order.id,
      user_id: context.user.id,
      user_name: context.user.full_name || "Client",
      rating: data.rating,
      comment: data.comment || "",
      media_uri: data.media_uri || "",
      media_kind: data.media_uri ? data.media_kind || "audio" : undefined,
      media_seconds: data.media_seconds || 0,
      published: true,
    });
  });

/** Auteur de l'avis, professionnel concerné ou administration. */
async function assertCanManageReview(context, review, service) {
  if (context.user.role === "admin") return;
  if (review.user_id === context.user.id) return;
  const vendor = await service.entities.Vendor.get(review.vendor_id).catch(() => null);
  if (vendor?.owner_email && vendor.owner_email === context.user.email) return;
  throw refuse("Vous ne pouvez pas gérer cet avis.");
}

export const updateReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      review_id: z.string().min(1).max(80),
      rating: z.number().int().min(1).max(5).optional(),
      comment: z.string().max(600).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const review = await service.entities.Review.get(data.review_id).catch(() => null);
    if (!review) throw refuse("Avis introuvable.", 404);
    await assertCanManageReview(context, review, service);
    assertNoPhone(data.comment);

    return service.entities.Review.update(review.id, {
      ...(data.rating ? { rating: data.rating } : {}),
      ...(typeof data.comment === "string" ? { comment: data.comment } : {}),
      edited_at: new Date().toISOString(),
    });
  });

export const deleteReview = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ review_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const review = await service.entities.Review.get(data.review_id).catch(() => null);
    if (!review) throw refuse("Avis introuvable.", 404);
    await assertCanManageReview(context, review, service);
    await service.entities.Review.delete(review.id);
    return { ok: true };
  });