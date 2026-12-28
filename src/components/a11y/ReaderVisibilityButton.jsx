import { Eye, EyeOff } from "lucide-react";
import useReaderVisibility from "@/hooks/useReaderVisibility";

export default function ReaderVisibilityButton({ className = "btn btn-outline mt-[var(--s3)] text-[0.85rem]" }) {
  const { hidden, supported, setHidden } = useReaderVisibility();
  if (!supported) return null;
  return (
    <button type="button" data-no-read className={className} onClick={() => setHidden(!hidden)} aria-pressed={!hidden}>
      {hidden ? <Eye className="h-4 w-4 shrink-0" aria-hidden="true" /> : <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />}
      {hidden ? "Réafficher le bouton Écouter" : "Masquer le bouton Écouter"}
    </button>
  );
}