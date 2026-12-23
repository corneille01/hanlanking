import { Image } from "@/components/ui/image";

/**
 * Emplacement média réutilisable : photo ou vidéo, avec texte alternatif
 * obligatoire et affichage de remplacement quand la source est absente.
 * Aucune image n'est générée : on n'affiche que ce que l'exploitant fournit.
 */
export function MediaFrame({
  kind = "image",
  src,
  alt,
  poster,
  ratio = "aspect-[16/9]",
  className = "",
}) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center border border-[var(--filet)] bg-[var(--cendre-2)] p-[var(--s3)] ${ratio} ${className}`}
        role="img"
        aria-label={alt || "Visuel à venir"}
      >
        <p className="text-center text-[0.85rem] text-[var(--gris)]">{alt || "Visuel à venir"}</p>
      </div>
    );
  }

  if (kind === "video") {
    return (
      <video
        controls
        preload="metadata"
        poster={poster || undefined}
        aria-label={alt}
        className={`w-full bg-[var(--charbon)] object-cover ${ratio} ${className}`}
      >
        <source src={src} />
        {alt}
      </video>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fittingType="fill"
      className={`w-full object-cover ${ratio} ${className}`}
    />
  );
}