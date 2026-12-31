import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

/**
 * Suppression du compte : les données personnelles sont effacées, les
 * commandes restent en base pour la comptabilité mais détachées de la personne.
 * Le compte de connexion lui-même est géré par la plateforme : il est fermé
 * côté navigateur, aucune donnée applicative ne subsiste.
 */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { eraseAccountData } = await import("@/lib/account-erase.server");
    await eraseAccountData(context.getBase44().asServiceRole, context.user);

    return { ok: true };
  });
