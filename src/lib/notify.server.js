/** Écriture d'une notification, protégée contre les doublons par `dedupe_key`. */
export async function notify(service, entry) {
  const { user_id, user_email, kind, audience = "operationnel", title, body, action_url, dedupe_key } = entry;
  if (!user_id && !user_email) return null;
  let recipientId = user_id;
  if (!recipientId && user_email) {
    const page = await service.entities.User.filter({ email: user_email });
    recipientId = (Array.isArray(page) ? page : page?.items || [])[0]?.id;
  }
  if (!recipientId) return null;

  if (dedupe_key) {
    const existing = await service.entities.Notification.filter(
      { dedupe_key },
      { limit: 1 },
    );
    const items = Array.isArray(existing) ? existing : (existing?.items ?? []);
    if (items.length) return items[0];
  }

  return service.entities.Notification.create({
    user_id: recipientId,
    user_email: user_email || "",
    kind,
    audience,
    title,
    body: body || "",
    action_url: action_url || "",
    read: false,
    dedupe_key: dedupe_key || "",
  });
}