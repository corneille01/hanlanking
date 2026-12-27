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
      validityDays: Number(settings.validity_days || 45),
      expiryEnabled: settings.expiry_enabled !== false,
      costs: {
        boisson: Number(settings.cost_boisson || 5),
        akassa: Number(settings.cost_akassa || 8),
        piron: Number(settings.cost_piron || 10),
      },
      bonuses: {
        first: Number(settings.bonus_first_order ?? 5),
        frequencyCount: Number(settings.bonus_frequency_count ?? 5),
        frequencyPoints: Number(settings.bonus_frequency_points ?? 5),
        day: Number(settings.bonus_day ?? -1),
        multiplier: Number(settings.bonus_multiplier ?? 2),
      },
    };
  },
);