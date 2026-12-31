/**
 * Efface les données personnelles d'un compte. Les commandes restent en base
 * pour la comptabilité, détachées de la personne.
 */
const DELETED_NAME = "Compte supprimé";

export async function eraseAccountData(service, { id, email }) {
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
}
