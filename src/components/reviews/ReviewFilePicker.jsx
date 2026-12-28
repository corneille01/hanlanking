import { useRef } from "react";
import { LoaderCircle, Paperclip } from "lucide-react";

export default function ReviewFilePicker({ disabled, uploading, onChange }) {
  const input = useRef(null);
  return (
    <>
      <input ref={input} id="review-media" type="file" accept="audio/*,video/*"
        onChange={onChange} disabled={disabled} className="sr-only" tabIndex={-1} />
      <button type="button" className="btn btn-outline w-full" disabled={disabled}
        onClick={() => input.current?.click()} aria-describedby="review-media-help">
        {uploading ? <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Paperclip className="h-5 w-5" aria-hidden="true" />}
        {uploading ? "Envoi du fichier…" : "Choisir un fichier"}
      </button>
    </>
  );
}