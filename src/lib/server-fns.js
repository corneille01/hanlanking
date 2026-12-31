import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { normalize } from "@/lib/format";
import { isInBenin } from "@/lib/geo-bounds";
import { buildMenu, emptyDraft, PART, PART_LABELS } from "@/lib/menu";
import { clientFeeFor, courierSearchMoment, splitDelivery } from "@/lib/delivery";
import { LEGAL_VERSION } from "@/lib/legal";
import { assertNoPhone } from "@/lib/contact-filter";
import { openState } from "@/lib/opening";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

// Coordonnées privées du professionnel : jamais transmises au public, même si
// l'interface ne les affiche pas.
const PRIVATE_VENDOR_FIELDS = [
  "phone",
  "whatsapp",
  "email",
  "owner_name",
  "owner_phone",
  "proof_uri",
  "contact_name",
  "ifu",
  "owner_email",
  "search_text",
];

const publicVendor = (vendor) => {
  if (!vendor) return vendor;
  const copy = { ...vendor };
  for (const field of PRIVATE_VENDOR_FIELDS) delete copy[field];
  return copy;
};

const refuse = (message, status = 403) => Object.assign(new Error(message), { status });

async function currentUser(context) {
  return context.getBase44().auth.me().catch((error) => {
    if (error?.status === 401 || error?.status === 403) return null;
    throw error;
  });
}

function assertAdmin(context) {
  if (context.user?.role !== "admin") throw refuse("Action réservée à l'administration.");
}

/* ------------------------------------------------------------------ annuaire */

// Les listes de villes, communes et quartiers ne dépendent pas du filtre : elles
// sont gardées une minute au lieu d'être recalculées à chaque changement.
let facetsCache = { at: 0, value: null };
const FACETS_TTL_MS = 60 * 1000;

async function vendorFacets(db) {
  if (facetsCache.value && Date.now() - facetsCache.at < FACETS_TTL_MS) {
    return facetsCache.value;
  }
  const all = await db.entities.Vendor.filter({ status: "publie" }, { limit: 200 });
  const values = (key) =>
    [...new Set(listOf(all).map((vendor) => vendor[key]).filter(Boolean))].sort();
  const value = {
    communes: values("commune"),
    cities: values("city"),
    quartiers: values("quartier"),
  };
  facetsCache = { at: Date.now(), value };
  return value;
}

export const listVendors = createServerFn({ method: "GET" })
  .validator(
    z.object({
      q: z.string().max(80).optional(),
      commune: z.string().max(60).optional(),
      city: z.string().max(80).optional(),
      quartier: z.string().max(80).optional(),
      category: z
        .enum(["hanlan", "kpete", "kpetessin", "garniture", "accompagnement", "boisson"])
        .optional(),
      mode: z.enum(["retrait", "livraison"]).optional(),
      open: z.boolean().optional(),
      crowns: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const query = { status: "publie" };
    if (data.commune) query.commune = data.commune;
    if (data.city) query.city = data.city;
    if (data.quartier) query.quartier = data.quartier;
    if (data.mode === "retrait") query.offers_pickup = true;
    if (data.mode === "livraison") query.offers_delivery = true;
    if (data.open) query.is_open = true;
    if (data.crowns) query.crown_earn = true;
    const q = normalize(data.q);
    if (q) query.search_text = { $regex: q };

    // Récompenses réellement disponibles : offre active et quota restant.
    const offersPage = await db.entities.CrownOffer.filter({ is_active: true }, { limit: 300 });
    const rewardVendors = new Set(
      listOf(offersPage)
        .filter(
          (offer) => Number(offer.quantity_claimed || 0) < Number(offer.quantity_total || 0),
        )
        .map((offer) => offer.vendor_id),
    );

    let allowed = null;
    if (data.category) {
      const products = await db.entities.Product.filter(
        { menu_part: data.category },
        { limit: 300 },
      );
      allowed = [...new Set(listOf(products).map((product) => product.vendor_id))];
    }
    if (allowed) {
      if (!allowed.length) return { vendors: [], communes: [], cities: [], quartiers: [] };
      query.id = { $in: allowed };
    }

    const [page, facets] = await Promise.all([
      db.entities.Vendor.filter(query, { sort: "-verified", limit: data.open ? 200 : 60 }),
      vendorFacets(db),
    ]);

    return {
      // « Ouvert maintenant » suit les horaires affichés sur la fiche, pas
      // seulement l'interrupteur du professionnel.
      vendors: listOf(page)
        .filter((vendor) => !data.open || openState(vendor).open)
        .map((vendor) => ({
          ...publicVendor(vendor),
          crown_rewards_available: rewardVendors.has(vendor.id),
        })),
      ...facets,
    };
  });

export const listVendorsByIds = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(z.string().min(1).max(80)).max(60) }))
  .handler(async ({ data, context }) => {
    if (!data.ids.length) return { vendors: [] };
    const db = context.getBase44();
    const [page, offersPage] = await Promise.all([
      db.entities.Vendor.filter({ id: { $in: data.ids }, status: "publie" }, { limit: 60 }),
      db.entities.CrownOffer.filter({ is_active: true }, { limit: 300 }),
    ]);
    const rewardVendors = new Set(
      listOf(offersPage)
        .filter(
          (offer) => Number(offer.quantity_claimed || 0) < Number(offer.quantity_total || 0),
        )
        .map((offer) => offer.vendor_id),
    );
    return {
      vendors: listOf(page).map((vendor) => ({
        ...publicVendor(vendor),
        crown_rewards_available: rewardVendors.has(vendor.id),
      })),
    };
  });

export const getVendor = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const vendors = await db.entities.Vendor.filter(
      { slug: data.slug, status: "publie" },
      { limit: 1 },
    );
    const vendor = listOf(vendors)[0];
    if (!vendor) return null;
    const [products, lexicon, offersPage] = await Promise.all([
      db.entities.Product.filter({ vendor_id: vendor.id }, { sort: "position", limit: 120 }),
      db.entities.Lexicon.list({ sort: "position", limit: 60 }),
      db.entities.CrownOffer.filter(
        { vendor_id: vendor.id, is_active: true },
        { limit: 60 },
      ),
    ]);

    const rewardsAvailable = listOf(offersPage).some(
      (offer) => Number(offer.quantity_claimed || 0) < Number(offer.quantity_total || 0),
    );

    return {
      vendor: { ...publicVendor(vendor), crown_rewards_available: rewardsAvailable },
      products: listOf(products),
      lexicon: listOf(lexicon),
    };
  });

export const listLexicon = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const page = await context.getBase44().entities.Lexicon.list({ sort: "position", limit: 60 });
  return { terms: listOf(page) };
});

/** Choix du parcours « Commander » : villes, quartiers, professionnels, catégories. */
export const getCommanderOptions = createServerFn({ method: "GET" }).handler(
  async ({ context }) => {
    const page = await context
      .getBase44()
      .entities.Vendor.filter({ status: "publie" }, { sort: "-verified", limit: 300 });
    const vendors = listOf(page).map((vendor) => ({
      id: vendor.id,
      name: vendor.name,
      slug: vendor.slug,
      commune: vendor.commune || "",
      quartier: vendor.quartier || "",
    }));
    return {
      vendors,
      communes: [...new Set(vendors.map((vendor) => vendor.commune).filter(Boolean))].sort(),
      categories: Object.entries(PART_LABELS).map(([key, label]) => ({ key, label })),
    };
  },
);

/* ------------------------------------------------------------------- devis */

const draftSchema = z.object({
  amounts: z.record(z.string(), z.number().min(0).max(100000)).default({}),
  garnitures: z.record(z.string(), z.number().min(0).max(8)).default({}),
  accompagnements: z.record(z.string(), z.number().min(0).max(20)).default({}),
  boissons: z.record(z.string(), z.number().min(0).max(20)).default({}),
});

async function menuOf(db, vendorId) {
  const page = await db.entities.Product.filter(
    { vendor_id: vendorId },
    { sort: "position", limit: 120 },
  );
  return listOf(page);
}

export const quote = createServerFn({ method: "POST" })
  .validator(z.object({ vendor_id: z.string().min(1).max(80), draft: draftSchema }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const vendors = await db.entities.Vendor.filter(
      { id: data.vendor_id, status: "publie" },
      { limit: 1 },
    );
    const vendor = listOf(vendors)[0];
    if (!vendor) throw refuse("Ce professionnel n'est plus disponible.", 404);
    const products = await menuOf(db, vendor.id);
    return {
      menu: buildMenu(products, data.draft || emptyDraft()),
      vendor: {
        id: vendor.id,
        name: vendor.name,
        slug: vendor.slug,
        offers_pickup: vendor.offers_pickup !== false,
        offers_delivery: vendor.offers_delivery === true,
        min_order_xof: vendor.min_order_xof || 0,
        prep_minutes: vendor.prep_minutes || 0,
      },
    };
  });

/* ----------------------------------------------------------------- commandes */

const orderSchema = z.object({
  vendor_id: z.string().min(1).max(80),
  mode: z.enum(["retrait", "livraison"]),
  customer_name: z.string().min(2).max(80),
  customer_phone: z.string().min(6).max(30),
  customer_note: z.string().max(400).optional(),
  pickup_contact: z.string().max(80).optional(),
  delivery_quartier: z.string().max(80).optional(),
  delivery_landmark: z.string().max(160).optional(),
  courier_name: z.string().max(80).optional(),
  courier_phone: z.string().max(30).optional(),
  scheduled_for: z.string().max(80).optional(),
  idempotency_key: z.string().min(8).max(80).optional(),
  terms_accepted: z.boolean(),
  marketing_consent: z.boolean().optional(),
  // Commande offerte : le bénéficiaire est distinct de l'acheteur.
  is_gift: z.boolean().optional(),
  recipient_name: z.string().max(80).optional(),
  recipient_phone: z.string().max(30).optional(),
  gift_message: z.string().max(300).optional(),
  draft: draftSchema,
  coupon_code: z.string().max(20).optional(),
});

const STOCK_HOLD_MINUTES = 10;

/**
 * Code de retrait alphanumérique, tiré du générateur cryptographique du runtime.
 * L'alphabet exclut les caractères ambigus (0/O, 1/I/L) pour rester lisible au
 * comptoir ; 8 caractères sur 31 donnent ~8,5 × 10^11 combinaisons, hors de
 * portée d'une saisie par essais. Math.random serait devinable.
 */
const PICKUP_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newPickupCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let code = "";
  for (const byte of bytes) code += PICKUP_ALPHABET[byte % PICKUP_ALPHABET.length];
  return code;
}

/** Vérifie qu'aucune autre commande ne porte déjà ce code de retrait. */
async function uniquePickupCode(service) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = newPickupCode();
    const existing = await service.entities.Order.filter({ pickup_code: code }, { limit: 1 });
    if (!listOf(existing).length) return code;
  }
  // Après trois collisions, un suffixe d'horodatage garantit l'unicité.
  return `${newPickupCode()}${Date.now().toString(36).toUpperCase().slice(-2)}`;
}

/**
 * Réservation temporaire du stock des articles comptables (accompagnements et
 * boissons). Les portions à montant ne sont pas comptées à l'unité.
 * La vérification définitive reste faite ici, jamais dans le navigateur.
 */
async function reserveStock(service, menu) {
  const lines = [...menu.accompagnements, ...menu.boissons].filter((item) => item.qty > 0);
  const holds = [];

  for (const line of lines) {
    const product = await service.entities.Product.get(line.id).catch(() => null);
    if (!product) continue;
    const stock = Number(product.stock_qty ?? -1);
    if (stock < 0) continue;
    const reserved = Number(product.reserved_qty || 0);
    if (stock - reserved < line.qty) {
      await releaseHolds(service, holds);
      throw refuse(`Il ne reste pas assez de ${line.name} en stock.`, 409);
    }
    await service.entities.Product.update(product.id, { reserved_qty: reserved + line.qty });

    // Relecture après écriture : deux commandes simultanées peuvent avoir lu la
    // même quantité. La seconde voit le dépassement et annule sa réservation.
    const after = await service.entities.Product.get(product.id).catch(() => null);
    if (Number(after?.reserved_qty || 0) > stock) {
      await service.entities.Product.update(product.id, {
        reserved_qty: Math.max(0, Number(after?.reserved_qty || 0) - line.qty),
      });
      await releaseHolds(service, holds);
      throw refuse(`Il ne reste pas assez de ${line.name} en stock.`, 409);
    }

    holds.push({ product_id: product.id, qty: line.qty });
  }

  return holds;
}

async function releaseHolds(service, holds) {
  for (const hold of holds || []) {
    const product = await service.entities.Product.get(hold.product_id).catch(() => null);
    if (!product) continue;
    await service.entities.Product.update(product.id, {
      reserved_qty: Math.max(0, Number(product.reserved_qty || 0) - Number(hold.qty || 0)),
    });
  }
}

export const createOrder = createServerFn({ method: "POST" })
  .validator(orderSchema)
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    // Un compte suspendu ne peut plus commander.
    const { assertNotSuspended } = await import("@/lib/account-status.server");
    await assertNotSuspended(service, (await currentUser(context))?.id);
    const vendors = await service.entities.Vendor.filter(
      { id: data.vendor_id, status: "publie" },
      { limit: 1 },
    );
    const vendor = listOf(vendors)[0];
    if (!vendor) throw refuse("Ce professionnel n'est plus disponible.", 409);
    if (data.mode === "retrait" && !vendor.offers_pickup) {
      throw refuse("Ce professionnel ne propose pas le retrait.", 409);
    }
    if (data.mode === "livraison" && !vendor.offers_delivery) {
      throw refuse("Ce professionnel ne remet pas les commandes aux livreurs.", 409);
    }
    if (data.mode === "livraison" && (!data.courier_name || !data.courier_phone)) {
      throw refuse(
        "Indiquez le nom et le numéro de la personne que vous envoyez chercher la commande.",
        409,
      );
    }
    // L'acceptation des conditions est vérifiée ici : la case ne peut pas être
    // cochée par le navigateur à la place de la personne.
    if (data.terms_accepted !== true) {
      throw refuse("Vous devez accepter les conditions de vente avant de commander.", 409);
    }
    // Un cadeau doit désigner son bénéficiaire : c'est lui qui retire ou reçoit.
    if (data.is_gift === true && (!data.recipient_name || !data.recipient_phone)) {
      throw refuse(
        "Pour offrir cette commande, indiquez le nom et le numéro du bénéficiaire.",
        409,
      );
    }

    assertNoPhone(data.customer_note, data.gift_message, data.delivery_landmark);

    const products = await menuOf(service, vendor.id);
    const menu = buildMenu(products, data.draft);
    if (menu.subtotal_xof <= 0) {
      throw refuse("Votre commande est vide : indiquez au moins un montant ou un article.", 409);
    }
    if (vendor.min_order_xof && menu.subtotal_xof < vendor.min_order_xof) {
      throw refuse(
        `Le minimum de commande chez ${vendor.name} est de ${vendor.min_order_xof} FCFA.`,
        409,
      );
    }

    const user = await currentUser(context);

    // Rejeu d'une même validation (double clic, réseau instable) : la commande
    // déjà créée est renvoyée au lieu d'en ouvrir une seconde.
    if (data.idempotency_key) {
      const previous = await service.entities.Order.filter(
        { idempotency_key: data.idempotency_key },
        { limit: 1 },
      );
      const existing = listOf(previous)[0];
      const sameBuyer =
        existing &&
        ((user && existing.customer_user_id === user.id) ||
          (!user && existing.customer_phone === data.customer_phone));
      if (sameBuyer) {
        return {
          id: existing.id,
          reference: existing.reference,
          access_code: existing.access_code,
          pickup_code: existing.pickup_code,
        };
      }
    }

    const accessCode =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const { applyCoupon } = await import("@/lib/coupon.server");
    const promo = await applyCoupon(service, data.coupon_code, menu.subtotal_xof);

    const holds = await reserveStock(service, menu);
    let order;
    try {
      order = await service.entities.Order.create({
      reference: `HN-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      access_code: accessCode,
      idempotency_key: data.idempotency_key || "",
      stock_holds: holds,
      stock_hold_until: holds.length
        ? new Date(Date.now() + STOCK_HOLD_MINUTES * 60000).toISOString()
        : "",
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      mode: data.mode,
      status: "en_attente_paiement",
      payment_method: "en_ligne",
      payment_status: "a_regler",
      customer_name: data.customer_name,
      customer_phone: data.customer_phone,
      customer_email: user?.email || "",
      customer_user_id: user?.id || "",
      customer_note: data.customer_note || "",
      terms_version: LEGAL_VERSION,
      terms_accepted_at: new Date().toISOString(),
      marketing_consent: data.marketing_consent === true,
      is_gift: data.is_gift === true,
      recipient_name: data.is_gift === true ? data.recipient_name || "" : "",
      recipient_phone: data.is_gift === true ? data.recipient_phone || "" : "",
      gift_message: data.is_gift === true ? data.gift_message || "" : "",
      // Sur un cadeau, c'est le bénéficiaire qui se présente au retrait.
      pickup_contact:
        data.pickup_contact || (data.is_gift === true ? data.recipient_name || "" : ""),
      delivery_quartier: data.delivery_quartier || "",
      delivery_landmark: data.delivery_landmark || "",
      scheduled_for: data.scheduled_for || "",
      courier_name: data.courier_name || "",
      courier_phone: data.courier_phone || "",
      menu: {
        hanlan_xof: menu.amounts[PART.HANLAN] || 0,
        kpete_xof: menu.amounts[PART.KPETE] || 0,
        kpetessin_xof: menu.amounts[PART.KPETESSIN] || 0,
        lines: menu.lines,
        garnitures: menu.garnitures.map((item) => ({
          name: item.name,
          included_grams: item.included_grams,
          extra_grams: item.extra_grams,
          line_xof: item.line_xof,
        })),
        accompagnements: menu.accompagnements
          .filter((item) => item.qty > 0)
          .map((item) => ({
            name: item.name,
            qty: item.qty,
            unit_price_xof: item.price_xof,
            line_xof: item.line_xof,
          })),
        boissons: menu.boissons
          .filter((item) => item.qty > 0)
          .map((item) => ({
            name: item.name,
            qty: item.qty,
            unit_price_xof: item.price_xof,
            line_xof: item.line_xof,
          })),
      },
      subtotal_xof: menu.subtotal_xof,
      delivery_fee_xof: 0,
      ...promo,
      total_xof: menu.subtotal_xof - promo.discount_xof,
      pickup_code: await uniquePickupCode(service),
      });
    } catch (error) {
      await releaseHolds(service, holds);
      throw error;
    }

    return {
      id: order.id,
      reference: order.reference,
      access_code: accessCode,
      pickup_code: order.pickup_code,
    };
  });

/** Ouvre la page de paiement du prestataire pour une commande enregistrée. */
export const createCheckoutSession = createServerFn({ method: "POST" })
  .validator(
    z.object({
      order_id: z.string().min(1).max(80),
      code: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { startCheckout } = await import("@/lib/stripe.server");
    return startCheckout({ data, context, currentUser });
  });

/** Repli : page de paiement Stripe, si le formulaire intégré ne s'affiche pas. */
export const createHostedCheckout = createServerFn({ method: "POST" })
  .validator(
    z.object({
      order_id: z.string().min(1).max(80),
      code: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { startHostedCheckout } = await import("@/lib/stripe.server");
    return startHostedCheckout({ data, context, currentUser });
  });

export const getOrder = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.string().min(1).max(80), code: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    let order = null;
    try {
      order = await service.entities.Order.get(data.id);
    } catch {
      return null;
    }
    if (!order) return null;

    const user = await currentUser(context);
    const vendor = await service.entities.Vendor.get(order.vendor_id).catch(() => null);

    let role = null;
    if (user && user.role === "admin") role = "admin";
    else if (user && order.customer_user_id && order.customer_user_id === user.id) role = "client";
    else if (data.code && order.access_code && data.code === order.access_code) role = "client";
    else if (user && order.customer_email && order.customer_email === user.email) role = "client";
    else if (user && vendor?.owner_email && vendor.owner_email === user.email) role = "pro";
    if (!role) return null;

    // Recherche du livreur déclenchée à l'échéance, jamais pour une commande
    // non payée. Le contrôle est refait côté serveur à chaque ouverture.
    const { maybeDispatchCourier } = await import("@/lib/delivery.server");
    const refreshed = await maybeDispatchCourier(service, order, vendor);
    // « Le professionnel est prévenu » ne s'affiche que si l'avis a été enregistré.
    const notice = await service.entities.Notification.filter(
      { dedupe_key: `paid-pro-${order.id}` },
      { limit: 1 },
    );
    return {
      ...refreshed,
      viewer_role: role,
      professional_notified: listOf(notice).length > 0,
    };
  });

export const listMyOrders = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const page = await service.entities.Order.filter(
      { customer_user_id: context.user.id },
      { sort: "-created_date", limit: 40 },
    );
    return { orders: listOf(page) };
  });

/* ------------------------------------------------------------ espace pro */

/** Tous les points de vente du compte connecté. */
async function myVendors(context) {
  const service = context.getBase44().asServiceRole;
  const page = await service.entities.Vendor.filter(
    { owner_email: context.user.email },
    { sort: "-created_date", limit: 50 },
  );
  return listOf(page);
}

/**
 * Le point de vente demandé, après vérification qu'il appartient bien au
 * compte connecté. Sans identifiant, le premier point de vente est renvoyé.
 */
async function vendorForUser(context, vendorId) {
  if (vendorId && context.user.role === "admin") {
    const service = context.getBase44().asServiceRole;
    return service.entities.Vendor.get(vendorId).catch(() => null);
  }
  const vendors = await myVendors(context);
  if (!vendorId) return vendors[0] || null;
  const found = vendors.find((vendor) => vendor.id === vendorId);
  if (!found) throw refuse("Ce point de vente n'est pas rattaché à votre compte.");
  return found;
}

export const getProSpace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ vendor_id: z.string().max(80).optional() }).optional())
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendors = await myVendors(context);
    if (!vendors.length) {
      return { vendors: [], vendor: null, products: [], orders: [], stats: null, totals: null };
    }
    const chosen = data?.vendor_id
      ? vendors.find((vendor) => vendor.id === data.vendor_id)
      : null;
    if (data?.vendor_id && !chosen) {
      throw refuse("Ce point de vente n'est pas rattaché à votre compte.");
    }
    const vendor = chosen || vendors[0];
    const { loadProOrders, loadProTotals } = await import("@/lib/pro-orders.server");
    const [space, totals] = await Promise.all([
      loadProOrders(service, vendor),
      loadProTotals(service, vendors),
    ]);
    return { ...space, vendors, totals };
  });

export const applyAsVendor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      contact_name: z.string().max(80).optional(),
      category: z.string().max(60).optional(),
      // La localisation est obligatoire : elle place le point de vente sur la
      // carte et sert au contrôle des doublons.
      commune: z.string().min(2).max(60),
      department: z.string().min(2).max(60),
      arrondissement: z.string().min(2).max(80),
      city: z.string().max(80).optional(),
      quartier: z.string().max(80).optional(),
      address: z.string().max(160).optional(),
      landmark: z.string().max(160).optional(),
      phone: z.string().min(6).max(30),
      email: z.string().max(120).optional(),
      owner_name: z.string().max(80).optional(),
      owner_phone: z.string().max(30).optional(),
      proof_uri: z.string().max(400).optional(),
      hours: z.string().max(160).optional(),
      closed_days: z.string().max(160).optional(),
      prep_minutes: z.number().min(0).max(600).optional(),
      min_order_xof: z.number().min(0).max(100000).optional(),
      image_url: z.string().max(600).optional(),
      video_url: z.string().max(600).optional(),
      description: z.string().min(20).max(1200),
      offers_pickup: z.boolean(),
      offers_delivery: z.boolean(),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    }),
  )
  .handler(async ({ data, context }) => {
    if (context.user.role === "admin") {
      throw Object.assign(new Error("Un compte administrateur ne peut pas créer de boutique."), { status: 403 });
    }
    const service = context.getBase44().asServiceRole;
    // Un même compte peut gérer plusieurs points de vente : aucun nouveau
    // compte n'est nécessaire pour en enregistrer un autre.
    const owned = await myVendors(context);
    if (owned.length >= 20) {
      throw refuse("Vous avez atteint la limite de 20 points de vente par compte.", 409);
    }

    // La position doit être réellement au Bénin : une coordonnée d'un autre pays
    // rendait la carte inutilisable (elle s'ouvrait hors du territoire).
    assertNoPhone(data.name, data.description, data.address, data.landmark);
    if (!isInBenin(data.latitude, data.longitude)) {
      throw refuse(
        "La position enregistrée n'est pas au Bénin. Reprenez-la depuis le point de vente.",
        409,
      );
    }

    // Un même établissement ne doit pas être enregistré deux fois : nom
    // normalisé identique dans la même commune = doublon refusé.
    const key = (value) =>
      normalize(value || "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    const sameCommune = await service.entities.Vendor.filter(
      { commune: data.commune },
      { limit: 200 },
    );
    // Une même enseigne peut avoir plusieurs points de vente : un nom déjà
    // utilisé n'est refusé que si la position est identique (moins de ~100 m).
    const tooClose = listOf(sameCommune).find(
      (vendor) =>
        key(data.name) &&
        key(vendor.name) === key(data.name) &&
        (vendor.latitude === undefined ||
          vendor.longitude === undefined ||
          (Math.abs(Number(vendor.latitude) - data.latitude) < 0.001 &&
            Math.abs(Number(vendor.longitude) - data.longitude) < 0.001)),
    );
    if (tooClose) {
      throw refuse(
        `Un établissement nommé « ${tooClose.name} » est déjà enregistré à cet endroit. Indiquez la position exacte de ce point de vente, ou un autre nom.`,
        409,
      );
    }

    const slugBase = normalize(data.name)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${slugBase || "profil"}-${Math.random().toString(36).slice(2, 6)}`;

    return service.entities.Vendor.create({
      ...data,
      contact_name: data.contact_name || "",
      department: data.department || "",
      arrondissement: data.arrondissement || "",
      city: data.city || "",
      email: data.email || "",
      quartier: data.quartier || "",
      address: data.address || "",
      landmark: data.landmark || "",
      owner_name: data.owner_name || "",
      owner_phone: data.owner_phone || "",
      proof_uri: data.proof_uri || "",
      hours: data.hours || "",
      closed_days: data.closed_days || "",
      slug,
      status: "en_attente",
      verified: false,
      is_open: false,
      is_demo: false,
      owner_email: context.user.email,
      search_text: normalize(
        [
          data.name,
          data.commune,
          data.arrondissement,
          data.city,
          data.quartier,
          "hanlan porc grillé",
        ]
          .filter(Boolean)
          .join(" "),
      ),
      trades: [data.category || "Grillard"],
    });
  });

const profileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  contact_name: z.string().max(80).optional(),
  tagline: z.string().max(160).optional(),
  description: z.string().max(1600).optional(),
  department: z.string().max(60).optional(),
  commune: z.string().min(2).max(60).optional(),
  arrondissement: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  quartier: z.string().max(80).optional(),
  address: z.string().max(160).optional(),
  landmark: z.string().max(160).optional(),
  phone: z.string().min(6).max(30).optional(),
  email: z.string().max(120).optional(),
  owner_name: z.string().max(80).optional(),
  owner_phone: z.string().max(30).optional(),
  video_url: z.string().max(600).optional(),
  promo_image_url: z.string().max(600).optional(),
  hours: z.string().max(160).optional(),
  closed_days: z.string().max(160).optional(),
  delivery_zones: z.string().max(240).optional(),
  min_order_xof: z.number().min(0).max(100000).optional(),
  prep_minutes: z.number().min(0).max(600).optional(),
  offers_pickup: z.boolean().optional(),
  offers_delivery: z.boolean().optional(),
  easy_access: z.boolean().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  image_url: z.string().max(600).optional(),
  image_alt: z.string().max(200).optional(),
  cover_image_url: z.string().max(600).optional(),
  vendor_id: z.string().max(80).optional(),
});

export const updateVendorProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileSchema)
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    if (context.user.role !== "admin" && vendor.status === "suspendu") {
      throw refuse("Votre fiche est suspendue : contactez la modération.", 409);
    }

    assertNoPhone(
      data.name,
      data.tagline,
      data.description,
      data.address,
      data.landmark,
      data.delivery_zones,
    );
    const patch = { ...data };
    delete patch.vendor_id;
    const search = normalize(
      [
        data.name || vendor.name,
        data.commune || vendor.commune,
        data.arrondissement ?? vendor.arrondissement,
        data.city ?? vendor.city,
        data.quartier ?? vendor.quartier,
        "hanlan porc grillé",
      ]
        .filter(Boolean)
        .join(" "),
    );
    patch.search_text = search;

    return service.entities.Vendor.update(vendor.id, patch);
  });

export const setVendorOpen = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({ is_open: z.boolean(), vendor_id: z.string().max(80).optional() }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    if (data.is_open && vendor.status === "suspendu") {
      throw refuse("Votre fiche est suspendue : contactez la modération.", 409);
    }
    return service.entities.Vendor.update(vendor.id, {
      is_open: data.is_open,
      fournee_at: data.is_open ? new Date().toISOString() : vendor.fournee_at,
    });
  });

export const deleteVendor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ vendor_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data.vendor_id);
    if (!vendor) throw refuse("Point de vente introuvable.", 404);
    // Sinon, supprimer puis réinscrire effacerait la sanction.
    if (context.user.role !== "admin" && vendor.status === "suspendu") {
      throw refuse("Une fiche suspendue ne peut être supprimée que par la modération.", 409);
    }
    const [orders, claims, payouts] = await Promise.all([
      service.entities.Order.filter(
        {
          vendor_id: vendor.id,
          payment_status: "regle",
          status: { $nin: ["remise", "livree", "annulee", "remboursee"] },
        },
        { limit: 1 },
      ),
      service.entities.CrownClaim.filter(
        { vendor_id: vendor.id, status: "a_recuperer" },
        { limit: 1 },
      ),
      service.entities.Payout.filter({ vendor_id: vendor.id, status: "a_reverser" }, { limit: 1 }),
    ]);
    if (listOf(orders).length || listOf(claims).length || listOf(payouts).length) {
      throw refuse(
        `« ${vendor.name} » a encore des commandes payées, des récompenses à remettre ou des versements en attente : terminez-les avant de supprimer.`,
        409,
      );
    }
    // L'historique des commandes reste : seules les non payées sont annulées.
    await service.entities.Order.updateMany(
      { vendor_id: vendor.id, payment_status: "a_regler" },
      { $set: { status: "annulee" } },
    );
    await service.entities.Product.deleteMany({ vendor_id: vendor.id });
    await service.entities.CrownOffer.deleteMany({ vendor_id: vendor.id });
    await service.entities.Vendor.delete(vendor.id);
    await service.entities.AdminAuditLog.create({
      actor_id: context.user.id,
      actor_email: context.user.email,
      action: "point de vente supprimé",
      target_id: vendor.id,
      detail: vendor.name,
    });
    facetsCache = { at: 0, value: null };
    return { ok: true };
  });

const menuProductSchema = z.object({
  id: z.string().max(80).optional(),
  menu_part: z.enum(["hanlan", "kpete", "kpetessin", "garniture", "accompagnement", "boisson"]),
  name: z.string().min(2).max(80),
  description: z.string().max(400).optional(),
  price_xof: z.number().min(0).max(100000),
  min_amount_xof: z.number().min(0).max(100000).optional(),
  amount_step_xof: z.number().min(1).max(10000).optional(),
  max_amount_xof: z.number().min(0).max(200000).optional(),
  included_grams: z.number().min(0).max(1000).optional(),
  supplement_step_grams: z.number().min(1).max(1000).optional(),
  drink_family: z.enum(["local", "gazeuse", "eau", "jus", "autre"]).optional(),
  image_url: z.string().max(600).optional(),
  image_alt: z.string().max(200).optional(),
  is_available: z.boolean().optional(),
  position: z.number().min(0).max(999).optional(),
  vendor_id: z.string().max(80).optional(),
});

export const saveMenuProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(menuProductSchema)
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    assertNoPhone(data.name, data.description, data.image_alt);

    if (data.id) {
      const existing = await service.entities.Product.get(data.id).catch(() => null);
      if (!existing || existing.vendor_id !== vendor.id) {
        throw refuse("Cet article n'appartient pas à votre carte.");
      }
      const { id, ...patch } = data;
      delete patch.vendor_id;
      return service.entities.Product.update(id, patch);
    }

    const current = await service.entities.Product.count({ vendor_id: vendor.id });
    if (current >= 80) throw refuse("Votre carte a atteint la limite de 80 articles.", 409);

    return service.entities.Product.create({
      ...data,
      vendor_id: vendor.id,
      is_available: data.is_available !== false,
    });
  });

export const deleteMenuProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({ product_id: z.string().min(1).max(80), vendor_id: z.string().max(80).optional() }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    const existing = await service.entities.Product.get(data.product_id).catch(() => null);
    if (!existing || existing.vendor_id !== vendor.id) {
      throw refuse("Cet article n'appartient pas à votre carte.");
    }
    await service.entities.Product.delete(data.product_id);
    return { ok: true };
  });

export const setProductAvailability = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      product_id: z.string().min(1).max(80),
      is_available: z.boolean(),
      vendor_id: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context, data.vendor_id);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    const product = await service.entities.Product.get(data.product_id).catch(() => null);
    if (!product || product.vendor_id !== vendor.id) {
      throw refuse("Cet article n'appartient pas à votre boutique.");
    }
    return service.entities.Product.update(data.product_id, { is_available: data.is_available });
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(80),
      // Code de retrait présenté par le client : exigé pour clôturer.
      pickup_code: z.string().max(40).optional(),
      status: z.enum([
        "en_attente_paiement",
        "paiement_en_cours",
        "payee",
        "en_preparation",
        "prete",
        "livreur_recherche",
        "livreur_attribue",
        "en_recuperation",
        "en_livraison",
        "livree",
        "annulee",
        "remboursee",
        "en_attente",
        "acceptee",
        "remise",
      ]),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const order = await service.entities.Order.get(data.order_id).catch(() => null);
    if (!order) throw refuse("Commande introuvable.", 404);

    if (context.user.role !== "admin") {
      const vendors = await myVendors(context);
      if (!vendors.some((vendor) => vendor.id === order.vendor_id)) {
        throw refuse("Cette commande n'appartient pas à votre boutique.");
      }
    }

    const { changeOperationalStatus } = await import("@/lib/order-operations.server");
    return changeOperationalStatus({ service, order, data, context });
  });

/* --------------------------------------------------------------- signalement */

export const reportVendor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      vendor_id: z.string().min(1).max(80),
      category: z.enum([
        "donnee_erronee",
        "etablissement_ferme",
        "contenu_inapproprie",
        "usurpation",
        "autre",
      ]),
      message: z.string().min(10).max(1200),
      contact: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    // Le client visiteur : les règles d'accès de Report s'appliquent, et le
    // signalement est rattaché à son auteur (created_by_id).
    const db = context.getBase44();
    const vendors = await db.entities.Vendor.filter({ id: data.vendor_id }, { limit: 1 });
    const vendor = listOf(vendors)[0];
    if (!vendor) throw refuse("Fiche introuvable.", 404);
    await db.entities.Report.create({
      vendor_id: vendor.id,
      vendor_name: vendor.name,
      category: data.category,
      message: data.message,
      contact: data.contact || "",
      status: "nouveau",
    });
    return { ok: true };
  });

/* --------------------------------------------------------------- administration */

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    // Chaque lecture compte dans la limite d'appels de l'application : les
    // répartitions sont déduites des listes déjà chargées au lieu d'être
    // redemandées au serveur.
    const [
      vendorsPage,
      ordersPage,
      reportsPage,
      lexicon,
      usersPage,
      orderStatus,
      paidTotals,
      deliveryStatus,
      productAvailability,
      outOfStockCount,
      crownKinds,
      unreadNotifications,
      paymentAlerts,
    ] = await Promise.all([
      service.entities.Vendor.filter({}, { sort: "-created_date", limit: 100 }),
      service.entities.Order.filter({}, { sort: "-created_date", limit: 40 }),
      service.entities.Report.filter({}, { sort: "-created_date", limit: 40 }),
      service.entities.Lexicon.list({ sort: "position", limit: 60 }),
      service.entities.User.list("-created_date", 500),
      service.entities.Order.aggregate({ query: {}, groupBy: "status" }),
      service.entities.Order.aggregate({
        query: { payment_status: { $in: ["regle", "partiellement_rembourse"] } },
        sum: ["total_xof", "payment_refunded_amount", "delivery_commission_xof"],
      }),
      service.entities.Order.aggregate({ query: {}, groupBy: "delivery_status" }),
      service.entities.Product.aggregate({ query: {}, groupBy: "is_available" }),
      service.entities.Product.count({ stock_qty: 0 }),
      service.entities.CrownEntry.aggregate({ query: {}, groupBy: "kind", sum: ["points"] }),
      service.entities.Notification.count({ read: false }),
      service.entities.PaymentAlert.filter({ status: "open" }, { sort: "-detected_at", limit: 20 }),
    ]);

    const rowsOf = (result) => result?.rows || [];
    const totals = rowsOf(paidTotals)[0] || {};
    const vendors = listOf(vendorsPage);
    const orders = listOf(ordersPage);
    const reports = listOf(reportsPage);
    const usersList = listOf(usersPage);
    const orderRows = rowsOf(orderStatus);
    const productRows = rowsOf(productAvailability);
    const productsTotal = productRows.reduce((sum, row) => sum + (row.count || 0), 0);
    const productsUnavailable = productRows
      .filter((row) => row.is_available === false)
      .reduce((sum, row) => sum + (row.count || 0), 0);
    const crownRows = rowsOf(crownKinds);
    const crownsIssued = crownRows
      .filter((row) => row.kind === "acquisition")
      .reduce((sum, row) => sum + Number(row.sum_points || 0), 0);
    const crownsUsed = Math.abs(
      crownRows
        .filter((row) => row.kind === "utilisation")
        .reduce((sum, row) => sum + Number(row.sum_points || 0), 0),
    );
    const tally = (items, key) =>
      Object.entries(
        items.reduce((acc, item) => {
          const value = item[key] || "—";
          acc[value] = (acc[value] || 0) + 1;
          return acc;
        }, {}),
      );
    const reportsByStatus = tally(reports, "status").map(([status, count]) => ({
      status: status === "—" ? "nouveau" : status,
      count,
    }));
    const publishedCommunes = tally(
      vendors.filter((item) => item.status === "publie"),
      "commune",
    )
      .map(([name, count]) => ({ name: name === "—" ? "Non précisé" : name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return {
      vendors,
      orders,
      reports,
      paymentAlerts: listOf(paymentAlerts),
      lexicon: listOf(lexicon),
      stats: {
        users: {
          total: usersList.length,
          admins: usersList.filter((item) => item.role === "admin").length,
        },
        vendors: {
          total: vendors.length,
          publie: vendors.filter((item) => item.status === "publie").length,
          en_attente: vendors.filter((item) => item.status === "en_attente").length,
          suspendu: vendors.filter((item) => item.status === "suspendu").length,
          verified: vendors.filter((item) => item.verified).length,
        },
        products: {
          total: productsTotal,
          unavailable: productsUnavailable,
          outOfStock: outOfStockCount,
        },
        orders: {
          total: orderRows.reduce((sum, row) => sum + (row.count || 0), 0),
          paid: totals.count || 0,
          refunded: orderRows.find((row) => row.status === "remboursee")?.count || 0,
          cancelled: orderRows.find((row) => row.status === "annulee")?.count || 0,
          revenue_xof: Number(totals.sum_total_xof || 0) - Number(totals.sum_payment_refunded_amount || 0),
          commission_xof: totals.sum_delivery_commission_xof || 0,
          // Répartition par statut : alimente le graphique du tableau de bord.
          statuses: orderRows.map((row) => ({
            status: row.status || "en_attente_paiement",
            count: row.count,
          })),
        },
        deliveries: rowsOf(deliveryStatus).map((row) => ({
          status: row.delivery_status || "non_demande",
          count: row.count,
        })),
        crowns: { issued: crownsIssued, used: crownsUsed },
        notifications: { unread: unreadNotifications },
        reports: reportsByStatus,
        communes: publishedCommunes,
      },
    };
  });

export const setVendorStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      vendor_id: z.string().min(1).max(80),
      status: z.enum(["brouillon", "en_attente", "publie", "suspendu"]),
      verified: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    return service.entities.Vendor.update(data.vendor_id, {
      status: data.status,
      ...(typeof data.verified === "boolean"
        ? {
            verified: data.verified,
            verified_at: data.verified ? new Date().toISOString() : "",
            verification_scope: data.verified
              ? "Identité, existence de l'activité, adresse et téléphone"
              : "",
          }
        : {}),
    });
  });

export const setReportStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      report_id: z.string().min(1).max(80),
      status: z.enum(["nouveau", "en_cours", "traite"]),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    return service.entities.Report.update(data.report_id, { status: data.status });
  });

const lexiconSchema = z.object({
  id: z.string().max(80).optional(),
  term: z.string().trim().min(2).max(60),
  language: z.string().max(60).optional(),
  meaning: z.string().trim().min(2).max(200),
  description: z.string().max(1200).optional(),
  image_url: z.string().max(600).optional(),
  position: z.number().min(0).max(999).optional(),
});

const slugOf = (term) =>
  normalize(term)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const saveLexiconTerm = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(lexiconSchema)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const service = context.getBase44().asServiceRole;
    const { id, ...patch } = data;
    const payload = {
      ...patch,
      slug: slugOf(patch.term),
      language: patch.language || "",
      description: patch.description || "",
      position: patch.position ?? 0,
    };
    if (id) return service.entities.Lexicon.update(id, payload);
    return service.entities.Lexicon.create(payload);
  });

export const deleteLexiconTerm = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    await context.getBase44().asServiceRole.entities.Lexicon.delete(data.id);
    return { ok: true };
  });

/* --------------------------------------------------------------- messagerie */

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
      {
        order_id: order.id,
        ...(role === "pro" ? { hidden_by_pro: { $ne: true } } : { hidden_by_client: { $ne: true } }),
      },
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
    // Un message supprimé pour tous n'est plus affiché, mais reste conservé en
    // base comme preuve de l'échange.
    const messages = listOf(page).map((message) =>
      message.deleted
        ? { ...message, body: "", media_uri: "", attachment_uri: "", attachment_name: "" }
        : message,
    );
    return { messages, role };
  });

export const sendOrderMessage = createServerFn({ method: "POST" })
  .validator(threadSchema.extend({ body: z.string().trim().min(1).max(600) }))
  .handler(async ({ data, context }) => {
    const { service, order, vendor, role } = await openThread(context, data);
    const fromPro = role === "pro";
    assertNoPhone(data.body);
    return service.entities.Message.create({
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
  });

export const sendOrderMedia = createServerFn({ method: "POST" })
  .validator(
    threadSchema.extend({
      media_uri: z.string().min(4).max(400),
      media_kind: z.enum(["audio", "video"]),
      media_seconds: z.number().min(0).max(300).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, vendor, role } = await openThread(context, data);
    const fromPro = role === "pro";
    const { assertCleanMedia } = await import("@/lib/contact-media.server");
    await assertCleanMedia(service, data.media_uri);
    return service.entities.Message.create({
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
      media_seconds: data.media_seconds || 0,
      read_by_pro: fromPro,
      read_by_client: !fromPro,
    });
  });

/* ------------------------------------------------------------ notifications */

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const page = await service.entities.Notification.filter(
      { user_id: context.user.id },
      { sort: "-created_date", limit: 30 },
    );
    const items = listOf(page);
    return { items, unread: items.filter((item) => !item.read).length };
  });

export const markNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    await service.entities.Notification.updateMany(
      { user_id: context.user.id, read: false },
      { $set: { read: true } },
    );
    return { ok: true };
  });

/* ----------------------------------------------------------------- livraison */

/** Ouvre une commande au client (code de suivi ou compte), au professionnel ou à l'administration. */
async function orderAccess(context, data) {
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
  else if (user && vendor?.owner_email && vendor.owner_email === user.email) role = "pro";

  if (!role) throw refuse("Cette commande n'est pas accessible depuis ce compte.", 403);
  return { service, order, vendor, role, user };
}

export const getDeliveryPartners = createServerFn({ method: "GET" }).handler(
  async ({ context }) => {
    const page = await context
      .getBase44()
      .entities.DeliveryPartner.filter({ is_enabled: true }, { sort: "position", limit: 20 });
    return { partners: listOf(page) };
  },
);

export const requestCourier = createServerFn({ method: "POST" })
  .validator(
    z.object({
      order_id: z.string().min(1).max(80),
      code: z.string().max(80).optional(),
      partner_slug: z.string().min(2).max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, vendor } = await orderAccess(context, data);
    if (order.payment_status !== "regle") {
      throw refuse("La commande doit être payée avant de réserver un livreur.", 409);
    }
    if (order.status === "annulee" || order.status === "remboursee") {
      throw refuse("Cette commande est annulée.", 409);
    }

    const partners = await service.entities.DeliveryPartner.filter(
      { slug: data.partner_slug, is_enabled: true },
      { limit: 1 },
    );
    const partner = listOf(partners)[0];
    if (!partner) throw refuse("Ce partenaire de livraison n'est pas disponible.", 409);

    return service.entities.Order.update(order.id, {
      delivery_partner: partner.slug,
      delivery_partner_name: partner.name,
      delivery_status: "a_rechercher",
      courier_search_at:
        order.courier_search_at ||
        courierSearchMoment(order.paid_at, vendor?.prep_minutes) ||
        "",
    });
  });

export const cancelCourier = createServerFn({ method: "POST" })
  .validator(z.object({ order_id: z.string().min(1).max(80), code: z.string().max(80).optional() }))
  .handler(async ({ data, context }) => {
    const { service, order } = await orderAccess(context, data);
    if (order.delivery_status === "livree") throw refuse("La livraison est déjà terminée.", 409);
    if (order.delivery_status === "non_demande") return order;

    const refund = Math.max(0, Math.round(Number(order.delivery_client_fee_xof) || 0));
    const updated = await service.entities.Order.update(order.id, {
      delivery_status: "annulee",
      delivery_cancelled_at: new Date().toISOString(),
      delivery_refund_xof: refund,
    });

    const { notify } = await import("@/lib/notify.server");
    await notify(service, {
      user_id: order.customer_user_id,
      user_email: order.customer_email,
      kind: "livreur",
      title: "Livraison annulée",
      body: `Commande ${order.reference} : la livraison est annulée.${refund > 0 ? ` Un remboursement de ${refund} FCFA est à traiter.` : ""}`,
      action_url: `/commandes/${order.id}?code=${order.access_code || ""}`,
      dedupe_key: `delivery-cancel-${order.id}-${Date.now()}`,
    });

    return updated;
  });

export const setDeliveryQuote = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(80),
      partner_slug: z.string().min(2).max(40),
      partner_fee_xof: z.number().min(0).max(100000),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, role } = await orderAccess(context, { order_id: data.order_id });
    if (role === "client") {
      throw refuse("Seuls le professionnel et l'administration fixent le tarif de livraison.");
    }

    const partners = await service.entities.DeliveryPartner.filter(
      { slug: data.partner_slug },
      { limit: 1 },
    );
    const partner = listOf(partners)[0];
    if (!partner) throw refuse("Partenaire de livraison inconnu.", 404);

    const clientFee = clientFeeFor(data.partner_fee_xof, partner.commission_percent);
    const split = splitDelivery({ clientFee, partnerFee: data.partner_fee_xof });
    const paid = order.payment_status === "regle";

    return service.entities.Order.update(order.id, {
      delivery_partner: partner.slug,
      delivery_partner_name: partner.name,
      delivery_partner_fee_xof: split.partner,
      delivery_client_fee_xof: split.client,
      delivery_commission_xof: split.commission,
      delivery_partner_due_xof: split.partnerDue,
      delivery_fee_xof: split.client,
      ...(paid ? {} : { total_xof: Number(order.subtotal_xof || 0) - Number(order.discount_xof || 0) + split.client }),
      delivery_status: "attribue",
      courier_assigned_at: new Date().toISOString(),
    });
  });

export const setDeliveryStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(80),
      status: z.enum([
        "attribue",
        "en_recuperation",
        "en_livraison",
        "echouee",
        "annulee",
      ]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, role } = await orderAccess(context, { order_id: data.order_id });
    if (role === "client") throw refuse("Action réservée au professionnel et à l'administration.");

    if (!["regle", "partiellement_rembourse"].includes(order.payment_status)) {
      throw refuse("Le prestataire doit confirmer le paiement avant toute livraison.", 409);
    }
    if (["annulee", "remboursee"].includes(order.status)) throw refuse("Cette commande est annulée.", 409);
    const mirrored = {
      en_recuperation: "en_recuperation",
      en_livraison: "en_livraison",
    }[data.status];

    const updated = await service.entities.Order.update(order.id, {
      delivery_status: data.status,
      ...(mirrored ? { status: mirrored } : {}),
    });

    const { afterOrderStatusChange } = await import("@/lib/order-events.server");
    await afterOrderStatusChange(service, updated, data.status);
    return updated;
  });

/* ----------------------------------------------------------------- couronnes */

export const getCrowns = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const [entriesPage, rewardsPage, aggregate] = await Promise.all([
      service.entities.CrownEntry.filter(
        { user_id: context.user.id },
        { sort: "-created_date", limit: 40 },
      ),
      service.entities.CrownReward.filter(
        { is_active: true },
        { sort: "position", limit: 20 },
      ),
      service.entities.CrownEntry.aggregate({
        query: { user_id: context.user.id },
        sum: ["points"],
      }),
    ]);

    return {
      balance: Number(aggregate?.rows?.[0]?.sum_points || 0),
      entries: listOf(entriesPage),
      rewards: listOf(rewardsPage),
    };
  });

export const redeemCrownReward = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      reward_id: z.string().min(1).max(80),
      idempotency_key: z.string().min(8).max(80),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const reward = await service.entities.CrownReward.get(data.reward_id).catch(() => null);
    if (!reward || !reward.is_active) {
      throw refuse("Cette récompense n'est plus disponible.", 404);
    }

    const existing = await service.entities.CrownEntry.filter(
      { idempotency_key: data.idempotency_key },
      { limit: 1 },
    );
    if (listOf(existing).length) throw refuse("Cette utilisation a déjà été enregistrée.", 409);

    const aggregate = await service.entities.CrownEntry.aggregate({
      query: { user_id: context.user.id },
      sum: ["points"],
    });
    const balance = Number(aggregate?.rows?.[0]?.sum_points || 0);
    const cost = Math.max(0, Math.round(Number(reward.cost_points) || 0));
    if (balance < cost) {
      throw refuse(`Il vous manque ${cost - balance} Couronnes pour cette récompense.`, 409);
    }

    const code = `CR-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const entry = await service.entities.CrownEntry.create({
      user_id: context.user.id,
      user_email: context.user.email,
      points: -cost,
      kind: "utilisation",
      reason: reward.name,
      code,
      idempotency_key: data.idempotency_key,
    });

    // Vérification après écriture : deux utilisations simultanées peuvent avoir
    // lu le même solde. Si le solde recalculé devient négatif, l'écriture est
    // retirée et la récompense refusée.
    const after = await service.entities.CrownEntry.aggregate({
      query: { user_id: context.user.id },
      sum: ["points"],
    });
    const remaining = Number(after?.rows?.[0]?.sum_points || 0);
    if (remaining < 0) {
      await service.entities.CrownEntry.delete(entry.id);
      throw refuse("Votre solde de Couronnes ne suffit pas pour cette récompense.", 409);
    }

    return { code, reward: reward.name, balance: remaining };
  });

/* -------------------------------------------------- messagerie : pièces jointes */

export const sendOrderAttachment = createServerFn({ method: "POST" })
  .validator(
    threadSchema.extend({
      attachment_uri: z.string().min(4).max(400),
      attachment_name: z.string().min(1).max(120),
      attachment_kind: z.enum(["image", "document", "autre"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, vendor, role } = await openThread(context, data);
    const fromPro = role === "pro";
    assertNoPhone(data.attachment_name);
    return service.entities.Message.create({
      order_id: order.id,
      order_reference: order.reference,
      vendor_id: order.vendor_id,
      vendor_name: order.vendor_name,
      vendor_owner_email: vendor?.owner_email || "",
      customer_user_id: order.customer_user_id || "",
      customer_name: order.customer_name,
      sender_role: fromPro ? "pro" : "client",
      body: "",
      attachment_uri: data.attachment_uri,
      attachment_name: data.attachment_name,
      attachment_kind: data.attachment_kind,
      read_by_pro: fromPro,
      read_by_client: !fromPro,
    });
  });

/**
 * Modifier ou supprimer un message n'est possible que pour son auteur réel :
 * le titulaire du compte client, le professionnel de la commande, ou
 * l'administration. Le seul code de suivi ne suffit pas.
 */
function assertMessageAuthor(context, order, role) {
  if (role === "admin" || role === "pro") return;
  if (role === "client" && context.user && order.customer_user_id === context.user.id) return;
  throw refuse(
    "Connectez-vous avec le compte de la commande pour modifier ou supprimer un message.",
    403,
  );
}

export const editOrderMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    threadSchema.extend({
      message_id: z.string().min(1).max(80),
      body: z.string().trim().min(1).max(600),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, role } = await openThread(context, data);
    assertMessageAuthor(context, order, role);
    const message = await service.entities.Message.get(data.message_id).catch(() => null);
    if (!message || message.order_id !== order.id) throw refuse("Message introuvable.", 404);
    if (message.deleted) throw refuse("Ce message a été supprimé.", 409);
    if (message.media_uri || message.attachment_uri) {
      throw refuse("Une pièce jointe ne peut pas être modifiée.", 409);
    }
    const side = role === "pro" ? "pro" : "client";
    if (message.sender_role !== side && role !== "admin") {
      throw refuse("Vous ne pouvez modifier que vos propres messages.", 403);
    }
    assertNoPhone(data.body);
    return service.entities.Message.update(message.id, {
      body: data.body,
      edited_at: new Date().toISOString(),
    });
  });

export const deleteOrderMessage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    threadSchema.extend({
      message_id: z.string().min(1).max(80),
      scope: z.enum(["self", "all"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { service, order, role } = await openThread(context, data);
    assertMessageAuthor(context, order, role);
    const message = await service.entities.Message.get(data.message_id).catch(() => null);
    if (!message || message.order_id !== order.id) throw refuse("Message introuvable.", 404);
    const side = role === "pro" ? "pro" : "client";

    if (data.scope === "self") {
      return service.entities.Message.update(
        message.id,
        side === "pro" ? { hidden_by_pro: true } : { hidden_by_client: true },
      );
    }

    if (message.sender_role !== side && role !== "admin") {
      throw refuse("Seul l'auteur peut supprimer un message pour tout le monde.", 403);
    }

    // Le texte reste en base pour la preuve ; il n'est plus transmis ni affiché.
    return service.entities.Message.update(message.id, {
      deleted: true,
      media_uri: "",
      attachment_uri: "",
    });
  });