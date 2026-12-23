import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { normalize } from "@/lib/format";
import { buildMenu, emptyDraft, PART, PART_LABELS } from "@/lib/menu";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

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
      accessible: z.boolean().optional(),
      open: z.boolean().optional(),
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
    if (data.accessible) query.easy_access = true;
    if (data.open) query.is_open = true;
    const q = normalize(data.q);
    if (q) query.search_text = { $regex: q };

    if (data.category) {
      const products = await db.entities.Product.filter(
        { menu_part: data.category },
        { limit: 300 },
      );
      const vendorIds = [...new Set(listOf(products).map((product) => product.vendor_id))];
      if (!vendorIds.length) return { vendors: [], communes: [], cities: [], quartiers: [] };
      query.id = { $in: vendorIds };
    }

    const [page, all] = await Promise.all([
      db.entities.Vendor.filter(query, { sort: "-verified", limit: 60 }),
      db.entities.Vendor.filter({ status: "publie" }, { limit: 200 }),
    ]);
    const values = (key) =>
      [...new Set(listOf(all).map((vendor) => vendor[key]).filter(Boolean))].sort();

    return {
      vendors: listOf(page),
      communes: values("commune"),
      cities: values("city"),
      quartiers: values("quartier"),
    };
  });

export const listVendorsByIds = createServerFn({ method: "POST" })
  .validator(z.object({ ids: z.array(z.string().min(1).max(80)).max(60) }))
  .handler(async ({ data, context }) => {
    if (!data.ids.length) return { vendors: [] };
    const page = await context
      .getBase44()
      .entities.Vendor.filter({ id: { $in: data.ids }, status: "publie" }, { limit: 60 });
    return { vendors: listOf(page) };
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
    const [products, lexicon] = await Promise.all([
      db.entities.Product.filter({ vendor_id: vendor.id }, { sort: "position", limit: 120 }),
      db.entities.Lexicon.list({ sort: "position", limit: 60 }),
    ]);
    return { vendor, products: listOf(products), lexicon: listOf(lexicon) };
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
  draft: draftSchema,
});

const STOCK_HOLD_MINUTES = 20;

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
      vendor_phone: vendor.phone || "",
      mode: data.mode,
      status: "en_attente",
      payment_method: data.mode === "retrait" ? "au_retrait" : "a_la_livraison",
      payment_status: "a_regler",
      customer_name: data.customer_name,
      customer_phone: data.customer_phone,
      customer_email: user?.email || "",
      customer_user_id: user?.id || "",
      customer_note: data.customer_note || "",
      pickup_contact: data.pickup_contact || "",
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
      total_xof: menu.subtotal_xof,
      pickup_code: String(Math.floor(1000 + Math.random() * 9000)),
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
    if (data.code && order.access_code && data.code === order.access_code) return order;
    const user = await currentUser(context);
    if (user && (user.role === "admin" || order.customer_user_id === user.id)) return order;
    return null;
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

async function vendorForUser(context) {
  const service = context.getBase44().asServiceRole;
  const page = await service.entities.Vendor.filter(
    { owner_email: context.user.email },
    { limit: 1 },
  );
  return listOf(page)[0] || null;
}

export const getProSpace = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) return { vendor: null, products: [], orders: [] };
    const [products, orders] = await Promise.all([
      service.entities.Product.filter({ vendor_id: vendor.id }, { sort: "position", limit: 120 }),
      service.entities.Order.filter(
        { vendor_id: vendor.id },
        { sort: "-created_date", limit: 40 },
      ),
    ]);
    return {
      vendor,
      products: listOf(products),
      orders: listOf(orders),
    };
  });

export const applyAsVendor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      contact_name: z.string().max(80).optional(),
      category: z.string().max(60).optional(),
      commune: z.string().min(2).max(60),
      department: z.string().max(60).optional(),
      arrondissement: z.string().max(80).optional(),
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
      latitude: z.number().min(-90).max(90).optional(),
      longitude: z.number().min(-180).max(180).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const existing = await vendorForUser(context);
    if (existing) throw refuse("Un profil est déjà associé à votre compte.", 409);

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
});

export const updateVendorProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileSchema)
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    if (context.user.role !== "admin" && vendor.status === "suspendu") {
      throw refuse("Votre fiche est suspendue : contactez la modération.", 409);
    }

    const patch = { ...data };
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
  .validator(z.object({ is_open: z.boolean() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    return service.entities.Vendor.update(vendor.id, {
      is_open: data.is_open,
      fournee_at: data.is_open ? new Date().toISOString() : vendor.fournee_at,
    });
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
});

export const saveMenuProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(menuProductSchema)
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");

    if (data.id) {
      const existing = await service.entities.Product.get(data.id).catch(() => null);
      if (!existing || existing.vendor_id !== vendor.id) {
        throw refuse("Cet article n'appartient pas à votre carte.");
      }
      const { id, ...patch } = data;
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
  .validator(z.object({ product_id: z.string().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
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
  .validator(z.object({ product_id: z.string().min(1).max(80), is_available: z.boolean() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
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
      const vendor = await vendorForUser(context);
      if (!vendor || vendor.id !== order.vendor_id) {
        throw refuse("Cette commande n'appartient pas à votre boutique.");
      }
    }

    const closing = data.status === "annulee" || data.status === "remboursee";
    if (closing && order.stock_holds?.length) {
      await releaseHolds(service, order.stock_holds);
    }

    return service.entities.Order.update(order.id, {
      status: data.status,
      ...(data.status === "remise" || data.status === "livree"
        ? { payment_status: "regle", paid_at: order.paid_at || new Date().toISOString() }
        : {}),
      ...(data.status === "remboursee"
        ? { payment_status: "rembourse", refunded_at: new Date().toISOString() }
        : {}),
      ...(closing ? { stock_holds: [], stock_hold_until: "" } : {}),
    });
  });

/* --------------------------------------------------------------- signalement */

export const reportVendor = createServerFn({ method: "POST" })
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
    const service = context.getBase44().asServiceRole;
    const vendors = await service.entities.Vendor.filter({ id: data.vendor_id }, { limit: 1 });
    const vendor = listOf(vendors)[0];
    if (!vendor) throw refuse("Fiche introuvable.", 404);
    await service.entities.Report.create({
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
    const [vendors, orders, reports, lexicon] = await Promise.all([
      service.entities.Vendor.filter({}, { sort: "-created_date", limit: 100 }),
      service.entities.Order.filter({}, { sort: "-created_date", limit: 40 }),
      service.entities.Report.filter({}, { sort: "-created_date", limit: 40 }),
      service.entities.Lexicon.list({ sort: "position", limit: 60 }),
    ]);
    return {
      vendors: listOf(vendors),
      orders: listOf(orders),
      reports: listOf(reports),
      lexicon: listOf(lexicon),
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
    return { messages: listOf(page), role };
  });

export const sendOrderMessage = createServerFn({ method: "POST" })
  .validator(threadSchema.extend({ body: z.string().trim().min(1).max(600) }))
  .handler(async ({ data, context }) => {
    const { service, order, vendor, role } = await openThread(context, data);
    const fromPro = role === "pro";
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