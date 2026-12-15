import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { normalize } from "@/lib/format";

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
      mode: z.enum(["retrait", "livraison"]).optional(),
      accessible: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const query = { status: "publie" };
    if (data.commune) query.commune = data.commune;
    if (data.mode === "retrait") query.offers_pickup = true;
    if (data.mode === "livraison") query.offers_delivery = true;
    if (data.accessible) query.easy_access = true;
    const q = normalize(data.q);
    if (q) query.search_text = { $regex: q };

    const page = await db.entities.Vendor.filter(query, { sort: "-verified", limit: 60 });
    const all = await db.entities.Vendor.filter({ status: "publie" }, { limit: 200 });
    const communes = [...new Set(listOf(all).map((vendor) => vendor.commune).filter(Boolean))].sort();

    return { vendors: listOf(page), communes };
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
    const [products, options] = await Promise.all([
      db.entities.Product.filter({ vendor_id: vendor.id }, { sort: "position", limit: 60 }),
      db.entities.ProductOption.filter({ vendor_id: vendor.id }, { limit: 200 }),
    ]);
    return { vendor, products: listOf(products), options: listOf(options) };
  });

/* ------------------------------------------------------------------- devis */

const itemSchema = z.object({
  product_id: z.string().min(1).max(80),
  qty: z.number().int().min(1).max(50),
  options: z
    .array(
      z.object({
        option_id: z.string().min(1).max(80),
        qty: z.number().int().min(0).max(30),
      }),
    )
    .max(20)
    .default([]),
});

async function computeQuote(db, vendorId, items) {
  const productIds = [...new Set(items.map((item) => item.product_id))];

  // Deux requêtes menées en parallèle : les articles et tous leurs choix.
  const [productPage, optionPage] = await Promise.all([
    db.entities.Product.filter({ vendor_id: vendorId, id: { $in: productIds } }, { limit: 100 }),
    db.entities.ProductOption.filter(
      { vendor_id: vendorId, product_id: { $in: productIds } },
      { limit: 400 },
    ),
  ]);
  const products = new Map(listOf(productPage).map((product) => [product.id, product]));

  const optionsByProduct = new Map();
  for (const option of listOf(optionPage)) {
    const list = optionsByProduct.get(option.product_id) || [];
    list.push(option);
    optionsByProduct.set(option.product_id, list);
  }

  const lines = items.map((item) => {
    const product = products.get(item.product_id);
    if (!product || product.is_available === false) {
      throw refuse("Un article de votre panier n'est plus disponible.", 409);
    }

    const productOptions = optionsByProduct.get(product.id) || [];
    const available = new Map(productOptions.map((option) => [option.id, option]));
    const picked = (item.options || [])
      .map(({ option_id, qty }) => ({ option: available.get(option_id), qty }))
      .filter(({ option, qty }) => option && qty > 0);

    // Un menu composé exige une base : sans choix, la base par défaut s'applique.
    const bases = productOptions.filter((option) => option.group === "base");
    if (bases.length && !picked.some(({ option }) => option.group === "base")) {
      const fallback = bases.find((option) => option.is_default) || bases[0];
      picked.push({ option: fallback, qty: fallback.unit === "gramme" ? 5 : 1 });
    }

    // Base et accompagnement sont uniques : on ne retient que le premier de chaque.
    const seen = new Set();
    const chosen = picked
      .filter(({ option }) => {
        if (option.group !== "base" && option.group !== "accompagnement") return true;
        if (seen.has(option.group)) return false;
        seen.add(option.group);
        return true;
      })
      .map(({ option, qty }) => {
        const included = Number(option.included_qty) || 0;
        const max = Number(option.max_qty) || 6;
        const total = Math.min(qty, max);
        const billed = Math.max(0, total - included);
        return {
          id: option.id,
          name: option.name,
          group: option.group || "accompagnement",
          unit: option.unit || "piece",
          gram_step: option.gram_step || 0,
          price_xof: option.price_xof || 0,
          qty: total,
          included_qty: included,
          billed_qty: billed,
          line_xof: billed * (option.price_xof || 0),
        };
      });

    const hasBase = chosen.some((option) => option.group === "base");
    const unit =
      (hasBase ? 0 : product.price_xof || 0) +
      chosen.reduce((sum, option) => sum + option.line_xof, 0);

    return {
      product_id: product.id,
      name: product.name,
      image_url: product.image_url || "",
      contains_pork: product.contains_pork !== false,
      base_type: product.base_type || "",
      options: chosen,
      qty: item.qty,
      unit_price_xof: unit,
      line_total_xof: unit * item.qty,
    };
  });

  return { lines, subtotal_xof: lines.reduce((sum, line) => sum + line.line_total_xof, 0) };
}

export const quote = createServerFn({ method: "POST" })
  .validator(
    z.object({
      vendor_id: z.string().min(1).max(80),
      items: z.array(itemSchema).max(30),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    if (!data.items.length) return { lines: [], subtotal_xof: 0 };
    return computeQuote(db, data.vendor_id, data.items);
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
  items: z.array(itemSchema).min(1).max(30),
});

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

    const computed = await computeQuote(service, vendor.id, data.items);
    if (vendor.min_order_xof && computed.subtotal_xof < vendor.min_order_xof) {
      throw refuse(
        `Le minimum de commande chez ${vendor.name} est de ${vendor.min_order_xof} FCFA.`,
        409,
      );
    }

    const user = await currentUser(context);
    const accessCode =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const order = await service.entities.Order.create({
      reference: `HN-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      access_code: accessCode,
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
      items: computed.lines,
      subtotal_xof: computed.subtotal_xof,
      courier_name: data.courier_name || "",
      courier_phone: data.courier_phone || "",
      delivery_fee_xof: 0,
      delivery_fee_pending: false,
      total_xof: computed.subtotal_xof,
      pickup_code: String(Math.floor(1000 + Math.random() * 9000)),
    });

    return {
      id: order.id,
      reference: order.reference,
      access_code: accessCode,
      pickup_code: order.pickup_code,
    };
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
    if (!vendor) return { vendor: null, products: [], options: [], orders: [] };
    const products = await service.entities.Product.filter(
      { vendor_id: vendor.id },
      { sort: "position", limit: 60 },
    );
    const options = await service.entities.ProductOption.filter(
      { vendor_id: vendor.id },
      { limit: 200 },
    );
    const orders = await service.entities.Order.filter(
      { vendor_id: vendor.id },
      { sort: "-created_date", limit: 40 },
    );
    return {
      vendor,
      products: listOf(products),
      options: listOf(options),
      orders: listOf(orders),
    };
  });

export const applyAsVendor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      name: z.string().min(2).max(80),
      commune: z.string().min(2).max(60),
      quartier: z.string().max(60).optional(),
      landmark: z.string().max(160).optional(),
      phone: z.string().min(6).max(30),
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

    const slugBase = normalize(data.name).replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const slug = `${slugBase || "profil"}-${Math.random().toString(36).slice(2, 6)}`;

    return service.entities.Vendor.create({
      ...data,
      quartier: data.quartier || "",
      landmark: data.landmark || "",
      slug,
      status: "en_attente",
      verified: false,
      is_open: false,
      is_demo: false,
      owner_email: context.user.email,
      search_text: normalize(
        [data.name, data.commune, data.quartier, "hanlan porc grillé"].filter(Boolean).join(" "),
      ),
      trades: ["Grillard"],
    });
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

export const setProductAvailability = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ product_id: z.string().min(1).max(80), is_available: z.boolean() }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const vendor = await vendorForUser(context);
    if (!vendor) throw refuse("Aucun profil associé à votre compte.");
    const products = await service.entities.Product.filter(
      { id: data.product_id, vendor_id: vendor.id },
      { limit: 1 },
    );
    if (!listOf(products)[0]) throw refuse("Cet article n'appartient pas à votre boutique.");
    return service.entities.Product.update(data.product_id, { is_available: data.is_available });
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      order_id: z.string().min(1).max(80),
      status: z.enum(["en_attente", "acceptee", "en_preparation", "prete", "remise", "annulee"]),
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

    return service.entities.Order.update(order.id, {
      status: data.status,
      ...(data.status === "remise" ? { payment_status: "regle" } : {}),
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
    const [vendors, orders, reports] = await Promise.all([
      service.entities.Vendor.filter({}, { sort: "-created_date", limit: 100 }),
      service.entities.Order.filter({}, { sort: "-created_date", limit: 40 }),
      service.entities.Report.filter({}, { sort: "-created_date", limit: 40 }),
    ]);
    return {
      vendors: listOf(vendors),
      orders: listOf(orders),
      reports: listOf(reports),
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