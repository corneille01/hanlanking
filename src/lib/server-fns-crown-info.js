import { createServerFn } from "@tanstack/react-start";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

/**
 * Paramètres publics du programme Roi cochon, lisibles sans compte : la page
 * d'explication et l'espace professionnel s'appuient sur les mêmes réglages que
 * le calcul des points (CrownSetting), jamais sur des valeurs inventées.
 */
export const getCrownPublicInfo = createServerFn({ method: "GET" }).handler(
  async ({ context }) => {
    const page = await context
      .getBase44()
      .entities.CrownSetting.filter({ key: "programme" }, { limit: 1 });
    const settings = listOf(page)[0] || {};

    return {
      isActive: settings.is_active !== false,
      perXof: Number(settings.per_xof || 1000),
      cap: Number(settings.cap || 1000),
      validityMonths: Number(settings.validity_months || 12),
      expiryEnabled: settings.expiry_enabled !== false,
      costs: {
        boisson: Number(settings.cost_boisson || 5),
        akassa: Number(settings.cost_akassa || 8),
        piron: Number(settings.cost_piron || 10),
      },
    };
  },
);