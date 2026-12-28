import { Headphones } from "lucide-react";

export default function RestoreReaderButton({ onRestore }) {
  return (
    <button type="button" data-no-read onClick={onRestore}
      className="btn btn-gari fixed bottom-[calc(206px+env(safe-area-inset-bottom,0px))] right-[var(--s3)] z-40 flex-col gap-1 px-2 py-2 shadow-lg lg:bottom-[92px]"
      aria-label="Réafficher le bouton Écouter" title="Réafficher le bouton Écouter">
      <Headphones className="h-5 w-5" aria-hidden="true" />
      <span className="text-[0.65rem]">Réafficher</span>
    </button>
  );
}