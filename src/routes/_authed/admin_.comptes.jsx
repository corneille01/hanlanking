import { ask as confirmDialog } from "@/lib/ask";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { deleteAccount, listAccounts, updateAccount } from "@/lib/server-fns-accounts";
import ReasonDialog from "@/components/admin/ReasonDialog";

// Une erreur de validation du serveur arrive sous forme de tableau JSON : on la
// traduit en une phrase compréhensible.
function friendlyError(error) {
  const raw = String(error?.message || "").trim();
  try {
    const issues = JSON.parse(raw);
    if (Array.isArray(issues)) {
      if (issues.some((issue) => String(issue?.path?.join(".")).includes("reason"))) {
        return "Le motif doit contenir au moins 3 caractères.";
      }
      return "Les informations envoyées ne sont pas valides. Réessayez.";
    }
  } catch {
    // Le message est déjà une phrase lisible.
  }
  return raw || "La modification n'a pas pu être enregistrée.";
}

export const Route = createFileRoute("/_authed/admin_/comptes")({
  loader: () => listAccounts(),
  head: () => ({
    meta: [{ title: "Comptes — HANLAN BÉNIN" }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: () => <p className="p-[var(--s4)]">Accès réservé ou chargement impossible.</p>,
  component: AccountsPage,
});

function AccountsPage() {
  const { me, accounts, logs } = Route.useLoaderData();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const shown = accounts.filter((a) =>
    `${a.email} ${a.full_name ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );

  function ask(account, patch) {
    setError("");
    setPending({ account, patch });
  }

  async function confirm(reason) {
    if (!pending) return;
    setBusy(true);
    setError("");
    try {
      await updateAccount({
        data: { user_id: pending.account.id, reason, ...pending.patch },
      });
      setPending(null);
      await router.invalidate();
    } catch (caught) {
      setError(friendlyError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[900px] px-[var(--s4)] py-[var(--s6)]">
      <Link to="/admin" className="btn btn-quiet">
        Retour à l'administration
      </Link>
      <Breadcrumbs items={[{"label": "Administration", "to": "/admin"}, {"label": "Comptes"}]} />
      <h1 className="mt-[var(--s3)] font-titre text-[1.8rem]">Comptes</h1>
      <input
        type="search"
        aria-label="Rechercher un compte"
        placeholder="Nom ou e-mail"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="field mt-[var(--s3)]"
      />
      <ul className="mt-[var(--s4)] divide-y divide-[var(--filet)] border-y border-[var(--filet)]">
        {shown.map((account) => (
          <li
            key={account.id}
            className="flex flex-wrap items-center gap-[var(--s2)] py-[var(--s3)]"
          >
            <span className="mr-auto break-all text-[0.95rem]">
              {account.full_name || account.email} · {account.email} · {account.role}
              {account.suspended ? " · suspendu" : ""}
            </span>
            {account.id !== me ? (
              <>
                <button
                  type="button"
                  className="btn btn-outline h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                  disabled={busy}
                  onClick={() =>
                    ask(account, { role: account.role === "admin" ? "user" : "admin" })
                  }
                >
                  {account.role === "admin" ? "Retirer admin" : "Nommer admin"}
                </button>
                <button
                  type="button"
                  className="btn btn-danger h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                  disabled={busy}
                  onClick={() => ask(account, { suspended: !account.suspended })}
                >
                  {account.suspended ? "Réactiver" : "Suspendre"}
                </button>
                <button
                  type="button"
                  className="btn btn-danger h-[var(--cible-min)] px-[var(--s3)] text-[0.875rem]"
                  onClick={async () => {
                    if (!(await confirmDialog(`Supprimer définitivement ${account.email} ?`, { confirm: "Supprimer" }))) return;
                    try {
                      await deleteAccount({ data: { user_id: account.id } });
                      await router.invalidate();
                    } catch (caught) {
                      await confirmDialog(caught.message, { confirm: "Fermer", cancel: "" });
                    }
                  }}
                >
                  Supprimer
                </button>
              </>
            ) : null}
          </li>
        ))}
      </ul>

      <h2 className="mt-[var(--s6)] font-titre text-[1.3rem]">Journal des actions</h2>
      {logs.length ? (
        <ul className="mt-[var(--s3)] space-y-[var(--s1)] text-[0.9rem]">
          {logs.map((entry) => (
            <li key={entry.id}>
              {new Date(entry.created_date).toLocaleString("fr-FR", {
                timeZone: "Africa/Porto-Novo",
              })}{" "}
              · {entry.actor_email} · {entry.action} · {entry.detail}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-[var(--s3)] border border-[var(--filet)] p-[var(--s4)] text-[var(--gris)]">
          Aucune action enregistrée.
        </p>
      )}

      <ReasonDialog
        open={Boolean(pending)}
        account={pending?.account}
        patch={pending?.patch}
        busy={busy}
        error={error}
        onCancel={() => {
          setPending(null);
          setError("");
        }}
        onConfirm={confirm}
      />
    </div>
  );
}