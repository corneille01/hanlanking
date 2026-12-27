import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

const OFFSET_MS = 60 * 60 * 1000; // Bénin, UTC+1 sans heure d'été
const DAY_MS = 24 * 60 * 60 * 1000;

const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

/** Date du jour au Bénin, au format AAAA-MM-JJ. */
export const todayInBenin = (now = new Date()) =>
  new Date(now.getTime() + OFFSET_MS).toISOString().slice(0, 10);

export const shiftDate = (dateStr, days) =>
  new Date(new Date(`${dateStr}T00:00:00Z`).getTime() + days * DAY_MS)
    .toISOString()
    .slice(0, 10);

/** Fenêtre complète d'une journée béninoise, en ISO UTC. */
export function dayWindow(dateStr) {
  const start = new Date(`${dateStr}T00:00:00Z`).getTime() - OFFSET_MS;
  return {
    from: new Date(start).toISOString(),
    to: new Date(start + DAY_MS - 1).toISOString(),
  };
}

/**
 * Borne basse du score de Wilson à 95 %. Elle récompense la note moyenne tout
 * en exigeant un nombre d'avis suffisant : un seul 5 étoiles ne peut pas
 * dépasser un établissement noté 4,6 sur cinquante avis.
 */
export function wilsonLowerBound(ratingSum, count, z = 1.96) {
  if (!count) return 0;
  const positive = ratingSum / 5; // note ramenée à une proportion
  const p = positive / count;
  const z2 = z * z;
  const centre = p + z2 / (2 * count);
  const spread = z * Math.sqrt((p * (1 - p) + z2 / (4 * count)) / count);
  return (centre - spread) / (1 + z2 / count);
}

async function settingsOf(service) {
  const page = await service.entities.RankingSetting.filter(
    { key: "classement" },
    { limit: 1 },
  );
  const found = listOf(page)[0];
  return {
    min_reviews: Math.max(1, Math.round(Number(found?.min_reviews) || 3)),
    is_active: found?.is_active !== false,
  };
}

/**
 * Calcule et enregistre le classement d'une date. Les avis pris en compte sont
 * ceux de la veille, uniquement des avis rattachés à une commande, publiés,
 * un seul par commande, et jamais écrits par le propriétaire de l'établissement.
 */
export async function computeRankingFor(service, dateStr, origin = "auto") {
  const target = dateStr || todayInBenin();
  const source = shiftDate(target, -1);
  const window = dayWindow(source);
  const settings = await settingsOf(service);

  const vendorsPage = await service.entities.Vendor.filter(
    { status: "publie" },
    { limit: 300 },
  );
  const vendors = listOf(vendorsPage);
  if (!vendors.length) {
    return {
      date: target,
      window,
      settings,
      entries: [],
      eligible: 0,
      considered: 0,
      status: "publie",
      error: "",
    };
  }

  const [reviewsPage, usersPage] = await Promise.all([
    service.entities.Review.filter(
      { vendor_id: { $in: vendors.map((vendor) => vendor.id) } },
      { sort: "-created_date", limit: 400 },
    ),
    service.entities.User.list("-created_date", 500),
  ]);

  // Identifiants des propriétaires : un professionnel ne peut pas se noter.
  const ownerEmails = new Set(vendors.map((vendor) => vendor.owner_email).filter(Boolean));
  const ownerIds = new Set(
    listOf(usersPage)
      .filter((user) => ownerEmails.has(user.email))
      .map((user) => user.id),
  );

  const seenOrders = new Set();
  const perVendor = new Map();
  let considered = 0;

  for (const review of listOf(reviewsPage)) {
    if (review.published === false) continue;
    if (!review.order_id) continue;
    if (ownerIds.has(review.user_id)) continue;
    if (review.created_date < window.from || review.created_date > window.to) continue;
    // Un seul avis par commande : le plus récent est conservé.
    if (seenOrders.has(review.order_id)) continue;
    seenOrders.add(review.order_id);
    considered += 1;
    const entry = perVendor.get(review.vendor_id) || { sum: 0, count: 0 };
    entry.sum += Number(review.rating) || 0;
    entry.count += 1;
    perVendor.set(review.vendor_id, entry);
  }

  const scored = vendors
    .map((vendor) => {
      const stats = perVendor.get(vendor.id);
      if (!stats) return null;
      const average = stats.sum / stats.count;
      return {
        vendor,
        reviews: stats.count,
        average,
        score: wilsonLowerBound(stats.sum, stats.count),
      };
    })
    .filter(Boolean)
    .filter((item) => item.reviews >= settings.min_reviews);

  // Départage déterministe : score, puis note moyenne, puis nombre d'avis,
  // puis ordre alphabétique du nom.
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.average - a.average ||
      b.reviews - a.reviews ||
      a.vendor.name.localeCompare(b.vendor.name, "fr"),
  );

  const entries = scored.slice(0, 3).map((item, index) => ({
    rank: index + 1,
    vendor_id: item.vendor.id,
    vendor_name: item.vendor.name,
    vendor_slug: item.vendor.slug,
    score: Math.round(item.score * 10000) / 10000,
    average: Math.round(item.average * 100) / 100,
    reviews: item.reviews,
    image_url: item.vendor.image_url || "",
    commune: item.vendor.commune || "",
    tagline: item.vendor.tagline || "",
  }));

  return {
    date: target,
    window,
    settings,
    entries,
    eligible: scored.length,
    considered,
    status: "publie",
    error: "",
  };
}

/** Enregistre le classement, en remplaçant celui de la même date. */
export async function storeRanking(service, result, origin, actorEmail = "") {
  const payload = {
    date: result.date,
    window_from: result.window.from,
    window_to: result.window.to,
    min_reviews: result.settings.min_reviews,
    eligible_count: result.eligible,
    reviews_considered: result.considered,
    method: "Score de Wilson (borne basse à 95 %), avis vérifiés de la veille",
    computed_at: new Date().toISOString(),
    computed_by: origin,
    status: result.status || "publie",
    error: result.error || "",
    entries: result.entries,
  };
  const existing = await service.entities.DailyRanking.filter(
    { date: result.date },
    { limit: 1 },
  );
  const found = listOf(existing)[0];
  const saved = found
    ? await service.entities.DailyRanking.update(found.id, payload)
    : await service.entities.DailyRanking.create(payload);

  if (actorEmail) {
    await service.entities.AdminAuditLog.create({
      actor_email: actorEmail,
      action: "classement_recalcul",
      detail: `Classement du ${result.date} recalculé : ${result.entries.length} professionnel(s), ${result.considered} avis pris en compte`,
    });
  }
  return saved;
}

/** Section publique « Les professionnels à l'honneur ». */
export const getHonoredVendors = createServerFn({ method: "GET" }).handler(
  async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const page = await service.entities.DailyRanking.filter(
      { status: "publie" },
      { sort: "-date", limit: 1 },
    );
    const ranking = listOf(page)[0];
    if (!ranking) return { ranking: null, entries: [] };
    return {
      ranking: {
        date: ranking.date,
        computed_at: ranking.computed_at,
        min_reviews: ranking.min_reviews,
        reviews_considered: ranking.reviews_considered,
      },
      entries: ranking.entries || [],
    };
  },
);

/** Administration : classement du jour, historique et seuil. */
export const getRankingAdmin = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user?.role !== "admin") throw refuse("Action réservée à l'administration.");
    const service = context.getBase44().asServiceRole;
    const [historyPage, settings] = await Promise.all([
      service.entities.DailyRanking.list({ sort: "-date", limit: 30 }),
      settingsOf(service),
    ]);
    return { history: listOf(historyPage), settings };
  });

export const saveRankingSettings = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ min_reviews: z.number().min(1).max(100) }))
  .handler(async ({ data, context }) => {
    if (context.user?.role !== "admin") throw refuse("Action réservée à l'administration.");
    const service = context.getBase44().asServiceRole;
    const page = await service.entities.RankingSetting.filter(
      { key: "classement" },
      { limit: 1 },
    );
    const found = listOf(page)[0];
    const payload = { key: "classement", min_reviews: Math.round(data.min_reviews) };
    const saved = found
      ? await service.entities.RankingSetting.update(found.id, payload)
      : await service.entities.RankingSetting.create(payload);
    await service.entities.AdminAuditLog.create({
      actor_email: context.user.email,
      action: "classement_seuil",
      detail: `Seuil minimal d'avis fixé à ${payload.min_reviews}`,
    });
    return saved;
  });

/** Recalcul manuel, toujours tracé. */
export const recomputeRanking = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ date: z.string().max(10).optional() }))
  .handler(async ({ data, context }) => {
    if (context.user?.role !== "admin") throw refuse("Action réservée à l'administration.");
    const service = context.getBase44().asServiceRole;
    const result = await computeRankingFor(service, data.date || todayInBenin(), "manuel");
    return storeRanking(service, result, "manuel", context.user.email);
  });