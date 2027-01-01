import { cloneElement, isValidElement } from "react";
import { InfoHint } from "@/components/InfoHint";

const DEFINITION =
  "HANLAN désigne le porc grillé à la braise et les métiers qui l'entourent à Porto-Novo.";

/** Nom de marque/terme culturel, toujours en capitales avec sa définition. */
export function HanlanTerm({ info = true }) {
  return (
    <span className="inline-flex items-baseline gap-[3px] whitespace-nowrap">
      <span className="hanlan-marque">HANLAN</span>
      {info ? <InfoHint compact label="Définition de HANLAN">{DEFINITION}</InfoHint> : null}
    </span>
  );
}

function renderBrandText(node, key = "hanlan", info = true) {
  if (typeof node === "string") {
    return node.split(/(\bhanlan\b)/gi).map((part, index) =>
      /^hanlan$/i.test(part) ? <HanlanTerm key={`${key}-${index}`} info={info} /> : part,
    );
  }
  if (Array.isArray(node)) {
    return node.map((child, index) => renderBrandText(child, `${key}-${index}`, info));
  }
  if (!isValidElement(node) || node.type === InfoHint || node.type === HanlanTerm) return node;

  // Ne pas placer le bouton d'information dans un lien ou un autre contrôle.
  if (
    node.props?.to ||
    node.props?.href ||
    node.props?.onClick ||
    ["a", "button", "input", "option", "select", "textarea"].includes(node.type)
  ) {
    return node;
  }

  const children = node.props?.children;
  return children === undefined
    ? node
    : cloneElement(node, {}, renderBrandText(children, `${key}-child`, info));
}

/** Met en forme les mentions statiques de HANLAN dans les textes visibles. */
export function HanlanText({ children, info = true }) {
  return <>{renderBrandText(children, "hanlan", info)}</>;
}
