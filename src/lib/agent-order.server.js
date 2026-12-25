const refuse = (message, status) => Object.assign(new Error(message), { status });

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

/**
 * Retrouve une commande pour l'assistant, sans jamais exposer une commande qui
 * n'appartient pas au demandeur : il faut soit le code de suivi (remis au
 * client à la validation), soit un compte client correspondant.
 */
export async function resolveAgentOrder(context, input) {
  const reference = String(input?.reference || "")
    .trim()
    .toUpperCase();
  const code = String(input?.code || "").trim();
  if (!reference) {
    throw refuse("Indiquez la référence de la commande, par exemple HN-ABC123.", 400);
  }

  const service = context.getBase44().asServiceRole;
  const page = await service.entities.Order.filter({ reference }, { limit: 1 });
  const order = listOf(page)[0];
  if (!order) throw refuse("Aucune commande ne porte cette référence.", 404);

  const user = await context.getBase44().auth.me().catch(() => null);
  const byCode = Boolean(code && order.access_code && code === order.access_code);
  const byAccount = Boolean(
    user &&
      (order.customer_user_id === user.id ||
        (order.customer_email && order.customer_email === user.email)),
  );
  if (!byCode && !byAccount) {
    throw refuse("Le code de suivi ne correspond pas à cette référence.", 403);
  }

  return { service, order, byCode };
}