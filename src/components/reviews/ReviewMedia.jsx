import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

/**
 * Média d'un avis (audio ou vidéo). Le fichier est stocké en privé : il est
 * signé à l'affichage, et le lien signé n'est jamais conservé.
 */
export function ReviewMedia({ uri, kind }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!uri) return undefined;
    let alive = true;
    setUrl("");
    setFailed(false);
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri })
      .then((result) => {
        if (alive) setUrl(result.signed_url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [uri]);

  if (!uri) return null;
  if (failed) {
    return <p className="aide mt-[var(--s1)]">Le média de cet avis n'est pas disponible.</p>;
  }
  if (!url) return <p className="aide mt-[var(--s1)]">Chargement du média…</p>;

  return kind === "video" ? (
    <video
      controls
      preload="metadata"
      src={url}
      className="mt-[var(--s2)] w-full max-w-[420px] border border-[var(--filet)] bg-[var(--cendre-2)]"
    />
  ) : (
    <audio controls preload="metadata" src={url} className="mt-[var(--s2)] w-full max-w-[420px]" />
  );
}