import { useEffect, useRef, useState } from "react";
import { JsonLd } from "@/components/JsonLd";

/**
 * Bloc JSON-LD (Schema.org) d'une page, construit avec l'origine du navigateur
 * pour que les URL soient absolues sans figer de domaine dans le code.
 */
export function StructuredData({ build }) {
  const buildRef = useRef(build);
  buildRef.current = build;
  const [json, setJson] = useState("");

  useEffect(() => {
    try {
      setJson(JSON.stringify(buildRef.current(window.location.origin)));
    } catch {
      setJson("");
    }
  }, []);

  return <JsonLd json={json} />;
}