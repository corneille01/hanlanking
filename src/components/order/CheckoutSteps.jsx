import { Link, useNavigate } from "@tanstack/react-router";
import { useCart } from "@/lib/CartContext";

const KEY = "hanlan-derniere-carte";
const STEPS = [["Panier", "/panier"], ["Informations", "/commande"], ["Paiement"]];

/** À appeler avant de vider le panier, pour pouvoir revenir en arrière depuis le paiement. */
export function keepCart(cart) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(cart));
  } catch {
    // Stockage indisponible : le retour repartira d'un panier vide.
  }
}

export function CheckoutSteps({ current, paid = false }) {
  const { hasItems, setMenu } = useCart();
  const navigate = useNavigate();

  function back(to) {
    let saved = null;
    try {
      saved = JSON.parse(window.sessionStorage.getItem(KEY));
    } catch {
      // Rien à restaurer.
    }
    if (!hasItems && saved?.vendor) setMenu(saved.vendor, saved.draft);
    navigate({ to });
  }

  return (
    <nav aria-label="Étapes de la commande" className="my-[var(--s3)]">
      <p className="text-[0.875rem]">Étape {current} sur 3</p>
      <ol className="mt-1 grid grid-cols-3 gap-[var(--s2)]">
        {STEPS.map(([label, to], index) => {
          const step = index + 1;
          const style = `block w-full border-t-4 py-2 text-left font-bold ${step <= current ? "border-[var(--charbon)]" : "border-[var(--filet)]"}`;
          return (
            <li key={label} aria-current={step === current ? "step" : undefined}>
              {step < current && !paid ? (
                current === 3 ? (
                  <button type="button" className={`${style} underline`} onClick={() => back(to)}>{step}. {label}</button>
                ) : (
                  <Link to={to} className={`${style} underline`}>{step}. {label}</Link>
                )
              ) : (
                <span className={style}>{step}. {label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
