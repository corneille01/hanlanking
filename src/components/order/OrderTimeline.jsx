import { ORDER_STATUS, ORDER_TIMELINE, isClosedStatus, timelineIndex } from "@/lib/order-status";

/**
 * Chronologie visuelle de la commande : paiement, préparation, livraison.
 * Les statuts historiques sont ramenés sur la même échelle.
 */
export function OrderTimeline({ status }) {
  const current = timelineIndex(status);
  const stopped = isClosedStatus(status);

  return (
    <>
      <ol className="relative mt-[var(--s3)] space-y-[var(--s3)] border-l border-[var(--filet)] pl-[var(--s4)]">
        {ORDER_TIMELINE.map((step, index) => {
          const reached = !stopped && current >= index;
          const active = !stopped && current === index;
          return (
            <li key={step} className="relative">
              <span
                className={`absolute -left-[calc(var(--s4)+5px)] top-[7px] inline-block h-[10px] w-[10px] border ${
                  active
                    ? "border-[var(--braise)] bg-[var(--braise)]"
                    : reached
                      ? "border-[var(--piment)] bg-[var(--piment)]"
                      : "border-[var(--trait)] bg-[var(--surface)]"
                }`}
                aria-hidden="true"
              />
              <p
                className={`text-[0.95rem] ${
                  active
                    ? "font-bold text-[var(--charbon)]"
                    : reached
                      ? "text-[var(--charbon)]"
                      : "text-[var(--gris)]"
                }`}
              >
                {ORDER_STATUS[step].label}
              </p>
              {active ? <p className="aide">Étape en cours</p> : null}
            </li>
          );
        })}
      </ol>

      {stopped ? (
        <p className="mt-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
          <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
          {status === "remboursee"
            ? "Cette commande a été annulée et remboursée."
            : "Cette commande a été annulée. Contactez le professionnel pour toute question."}
        </p>
      ) : null}
    </>
  );
}