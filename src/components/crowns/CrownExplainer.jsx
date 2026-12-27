import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { getCrownPublicInfo } from "@/lib/server-fns-crown-info";
import { InfoHint } from "@/components/InfoHint";
import { Image } from "@/components/ui/image";
import { CROWN_ART } from "@/lib/crown-assets";
import { formatXof } from "@/lib/format";

const STEPS = [
  {
    icon: "fa-user-plus",
    title: "Créez votre compte",
    text: "Gratuit. Il garde vos cochons d'un professionnel à l'autre.",
  },
  {
    icon: "fa-utensils",
    title: "Commandez chez un partenaire",
    text: "Chaque professionnel au badge Roi cochon alimente le même portefeuille.",
  },
  {
    icon: "fa-crown",
    title: "Cumulez des couronnes",
    text: "Créditées dès que la commande est réellement payée, jamais avant.",
  },
  {
    icon: "fa-gift",
    title: "Échangez vos récompenses",
    text: "Choisissez une récompense, présentez votre code, repartez avec le produit.",
  },
];

const REWARDS = [
  { key: "boisson", label: "Une boisson locale", icon: "fa-bottle-water" },
  { key: "akassa", label: "Une portion d'akassa", icon: "fa-bowl-rice" },
  { key: "piron", label: "Une boule de piron", icon: "fa-circle-dot" },
];

/**
 * Le programme expliqué avant le solde : comment ça marche, comment gagner,
 * à quoi correspondent les couronnes, comment les utiliser et les conditions.
 * Les taux viennent des réglages réels du programme, jamais d'une valeur écrite ici.
 */
export function CrownExplainer() {
  const load = useServerFn(getCrownPublicInfo);
  const [rules, setRules] = useState(null);

  useEffect(() => {
    load()
      .then(setRules)
      .catch(() => setRules(null));
  }, [load]);

  if (!rules) return null;

  return (
    <div className="space-y-[var(--s5)] text-center">
      <Image
        src={CROWN_ART.mascot}
        alt="Le Roi cochon, mascotte du programme de fidélité"
        fittingType="fit"
        className="mx-auto h-[120px] w-[120px] object-contain"
      />

      <div>
        <h2 className="font-titre text-[1.25rem]">Comment ça marche</h2>
        <ol className="mt-[var(--s4)] grid gap-[var(--s4)] sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col items-center">
              <span className="forme-ronde flex h-[46px] w-[46px] items-center justify-center bg-[var(--kpete)] text-[1rem] text-[var(--sur-kpete)]">
                <i className={`fa-solid ${step.icon}`} aria-hidden="true" />
              </span>
              <strong className="mt-[var(--s2)] font-titre text-[0.88rem] uppercase">
                {index + 1}. {step.title}
              </strong>
              <p className="justifie mt-[var(--s1)] text-[0.88rem] text-[var(--gris)]">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-[var(--s4)] text-start md:grid-cols-2">
        <div className="card p-[var(--s4)]">
          <h3 className="flex items-center justify-center gap-[var(--s2)] font-titre text-[1rem]">
            Gagner des cochons
            <InfoHint label="Comment les cochons sont calculés">
              Le calcul porte sur les produits payés, hors livraison et hors récompenses offertes.
            </InfoHint>
          </h3>
          <p className="justifie mt-[var(--s2)] text-[0.9rem] text-[var(--gris)]">
            <strong className="text-[var(--charbon)]">{formatXof(rules.perXof)} d'achats = 1 cochon</strong>{" "}
            chez n'importe quel partenaire.
          </p>
          <ul className="mt-[var(--s2)] space-y-[var(--s1)] text-[0.88rem] text-[var(--gris)]">
            <li className="flex justify-between border-b border-[var(--filet)] pb-[var(--s1)]">
              <span>{formatXof(rules.perXof * 5)}</span>
              <strong className="text-[var(--charbon)]">5 cochons</strong>
            </li>
            <li className="flex justify-between">
              <span>{formatXof(rules.perXof * 10)}</span>
              <strong className="text-[var(--charbon)]">10 cochons</strong>
            </li>
          </ul>
        </div>

        <div className="card p-[var(--s4)]">
          <h3 className="flex items-center justify-center gap-[var(--s2)] font-titre text-[1rem]">
            Utiliser mes couronnes
            <InfoHint label="Pourquoi les coûts diffèrent">
              Le coût de chaque récompense est fixé par HANLAN : le même code vaut le même produit
              partout.
            </InfoHint>
          </h3>
          <ul className="mt-[var(--s2)] space-y-[var(--s2)] text-[0.9rem]">
            {REWARDS.map((reward) => (
              <li key={reward.key} className="flex items-center justify-between gap-[var(--s3)]">
                <span className="flex items-center gap-[var(--s2)]">
                  <i className={`fa-solid ${reward.icon} text-[var(--kpete)]`} aria-hidden="true" />
                  {reward.label}
                </span>
                <strong className="whitespace-nowrap">{rules.costs[reward.key]} cochons</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ul className="justifie mx-auto max-w-[640px] space-y-[var(--s2)] text-start text-[0.85rem] text-[var(--gris)]">
        <li>
          <i className="fa-solid fa-check mr-[var(--s2)] text-[var(--piment)]" aria-hidden="true" />
          Créditées après une commande réellement payée, annulées si la commande est annulée.
        </li>
        <li>
          <i className="fa-solid fa-check mr-[var(--s2)] text-[var(--piment)]" aria-hidden="true" />
          Valables <strong className="text-[var(--charbon)]">{rules.validityDays} jours</strong> à
          compter de leur attribution ; ceux qui expirent le plus tôt sont utilisés en premier.
        </li>
        <li>
          <i className="fa-solid fa-check mr-[var(--s2)] text-[var(--piment)]" aria-hidden="true" />
          Portefeuille plafonné à <strong className="text-[var(--charbon)]">{rules.cap} cochons</strong>{" "}
          et sans valeur monétaire : jamais convertis en francs CFA.
        </li>
        {rules.bonuses?.first > 0 ? (
          <li>
            <i
              className="fa-solid fa-gift mr-[var(--s2)] text-[var(--piment)]"
              aria-hidden="true"
            />
            Bonus :{" "}
            <strong className="text-[var(--charbon)]">
              {rules.bonuses.first} cochons à la première commande
            </strong>
            {rules.bonuses.frequencyPoints > 0
              ? `, ${rules.bonuses.frequencyPoints} cochons à la ${rules.bonuses.frequencyCount}e commande du mois`
              : ""}
            {rules.bonuses.day >= 0 && rules.bonuses.multiplier > 1
              ? `, et cochons multipliés par ${rules.bonuses.multiplier} le ${
                  ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][
                    rules.bonuses.day
                  ] || ""
                }`
              : ""}
            .
          </li>
        ) : null}
      </ul>

      <p className="aide">
        Professionnel ? <Link to="/pro" className="lien">Découvrez ce que le programme implique pour votre boutique</Link>.
      </p>
    </div>
  );
}