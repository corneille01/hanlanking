import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import AssistantChat from "@/components/assistant/AssistantChat";

export const Route = createFileRoute("/_site/assistant")({
  ssr: false,
  validateSearch: (search) => ({
    order: typeof search.order === "string" && search.order ? search.order : undefined,
    code: typeof search.code === "string" && search.code ? search.code : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Assistant de suivi — HANLAN BÉNIN" },
      {
        name: "description",
        content:
          "Posez vos questions sur une commande : état réel, code de retrait, livraison, et transmission de vos instructions au professionnel.",
      },
    ],
  }),
  component: AssistantPage,
});

function AssistantPage() {
  const { order, code } = Route.useSearch();
  const { user, isLoadingAuth, navigateToLogin } = useAuth();

  return (
    <div className="u-container py-[var(--s6)]">
      <Breadcrumbs items={[{ label: "Assistant de suivi" }]} />
      <h1 className="mt-[var(--s3)] font-titre text-[clamp(1.8rem,4vw,2.4rem)]">
        Assistant de suivi
      </h1>
      <p className="justifie mesure mt-[var(--s2)] text-[var(--gris)]">
        L'assistant lit l'état réel de votre commande et transmet vos instructions au professionnel
        qui prépare et coordonne la livraison. Il ne décide d'aucun remboursement et ne remplace pas
        la conversation avec le professionnel.
      </p>

      <div className="mt-[var(--s5)]">
        {isLoadingAuth ? (
          <p className="aide">Vérification de votre session…</p>
        ) : user ? (
          <AssistantChat reference={order} code={code} />
        ) : (
          <section className="card max-w-[var(--mesure)] p-[var(--s5)]">
            <h2 className="font-titre text-[1.15rem]">Connectez-vous pour discuter</h2>
            <p className="mt-[var(--s2)] text-[0.95rem]">
              L'assistant a besoin d'un compte pour ouvrir une conversation et retrouver vos
              commandes. Le suivi détaillé d'une commande reste consultable sans compte depuis sa
              page, avec son code de suivi.
            </p>
            <button type="button" className="btn btn-primary mt-[var(--s3)]" onClick={navigateToLogin}>
              Se connecter
            </button>
          </section>
        )}
      </div>
    </div>
  );
}