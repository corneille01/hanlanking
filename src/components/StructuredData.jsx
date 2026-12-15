import { useEffect, useRef, useState } from "react";

/**
 * Injecte un bloc JSON-LD (Schema.org) une fois l'origine connue du navigateur,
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

  if (!json) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}