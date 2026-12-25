import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";

const DELETED_NAME = "Compte supprimé";

/**
 * Suppression du compte : les données personnelles sont effacées, les
 * commandes restent en base pour la comptabilité mais détachées de la personne.
 * Le compte de connexion lui-même est géré par la plateforme : il est fermé
 * côté navigateur, aucune donnée applicative ne subsiste.
 */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = context.getBase44().asServiceRole;
    const { id, email } = context.user;

    await service.entities.Order.updateMany(
      { customer_user_id: id },
      {
        $set: {
          customer_name: DELETED_NAME,
          customer_phone: "",
          customer_email: "",
          customer_user_id: "",
          customer_note: "",
          courier_name: "",
          courier_phone: "",
          delivery_landmark: "",
        },
      },
    );

    if (email) {
      await service.entities.Order.updateMany(
        { customer_email: email },
        { $set: { customer_email: "", customer_user_id: "", customer_name: DELETED_NAME } },
      );
      await service.entities.Report.updateMany({ contact: email }, { $set: { contact: "" } });
    }

    await service.entities.Message.updateMany(
      { customer_user_id: id },
      { $set: { customer_name: DELETED_NAME, customer_user_id: "" } },
    );

    await service.entities.Review.updateMany(
      { user_id: id },
      { $set: { user_name: DELETED_NAME, user_id: "" } },
    );

    await service.entities.CrownEntry.deleteMany({ user_id: id });
    await service.entities.Notification.deleteMany({ user_id: id });

    return { ok: true };
  });