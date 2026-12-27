const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));

export async function assertNotSuspended(service, userId) {
  if (!userId) return;
  const [row] = listOf(await service.entities.AccountStatus.filter({ user_id: userId }, { limit: 1 }));
  if (row?.suspended) {
    throw Object.assign(new Error("Ce compte est suspendu. Contactez l'administration."), { status: 403 });
  }
}