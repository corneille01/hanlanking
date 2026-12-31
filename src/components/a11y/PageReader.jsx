import { useEffect, useRef, useState } from "react";
import { AppSelect } from "@/components/forms/AppSelect";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import RestoreReaderButton from "@/components/a11y/RestoreReaderButton";

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "svg", "SVG", "CODE", "PRE"]);
const MAX_CHUNK = 180;

/** Rassemble le texte lisible de toute la page, dans l'ordre du document. */
function collectChunks() {
  if (typeof document === "undefined") return [];
  const root = document.querySelector("main") || document.body;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      if (parent.closest("[data-no-read]")) return NodeFilter.FILTER_REJECT;
      if (parent.closest("[aria-hidden='true']")) return NodeFilter.FILTER_REJECT;
      if (!node.textContent.trim()) return NodeFilter.FILTER_REJECT;
      if (parent.getClientRects().length === 0) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const chunks = [];
  let buffer = "";
  let current = walker.nextNode();
  while (current) {
    const text = current.textContent.replace(/\s+/g, " ").trim();
    if (text) {
      buffer = buffer ? `${buffer} ${text}` : text;
      if (buffer.length >= MAX_CHUNK) {
        chunks.push(buffer);
        buffer = "";
      }
    }
    current = walker.nextNode();
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

/**
 * Lecture vocale de la page entière. Les réglages s'ouvrent dans une bulle qui
 * se referme au moindre clic ailleurs : la lecture continue sans gêner.
 */
export function PageReader() {
  const [supported, setSupported] = useState(false);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("idle");
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState([]);
  const [voiceName, setVoiceName] = useState("");
  const [hidden, setHidden] = useState(false);
  const chunksRef = useRef([]);
  const rateRef = useRef(1);
  const voiceRef = useRef("");

  // Un contrôle compact reste accessible sur chaque page, sans connexion,
  // lorsque le bouton principal est masqué.
  useEffect(() => {
    const read = () => setHidden(window.localStorage.getItem("hanlan-reader-hidden") === "1");
    read();
    window.addEventListener("hanlan-reader-visibility", read);
    return () => window.removeEventListener("hanlan-reader-visibility", read);
  }, []);

  const setReaderHidden = (value) => {
    setHidden(value);
    window.localStorage.setItem("hanlan-reader-hidden", value ? "1" : "0");
    window.dispatchEvent(new Event("hanlan-reader-visibility"));
    setOpen(false);
  };

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    voiceRef.current = voiceName;
  }, [voiceName]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
    setSupported(true);
    const synth = window.speechSynthesis;
    const load = () => {
      const list = synth.getVoices().filter((voice) => voice.lang?.toLowerCase().startsWith("fr"));
      setVoices(list);
      setVoiceName((current) => current || list[0]?.name || "");
    };
    load();
    synth.addEventListener("voiceschanged", load);
    return () => {
      synth.removeEventListener("voiceschanged", load);
      synth.cancel();
    };
  }, []);

  const speakFrom = (index) => {
    const synth = window.speechSynthesis;
    if (!synth || index >= chunksRef.current.length) {
      setStatus("idle");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(chunksRef.current[index]);
    utterance.lang = "fr-FR";
    utterance.rate = rateRef.current;
    const voice = synth.getVoices().find((item) => item.name === voiceRef.current);
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      if (synth.speaking || synth.pending) return;
      speakFrom(index + 1);
    };
    utterance.onerror = () => setStatus("idle");
    synth.speak(utterance);
  };

  const play = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (synth.paused) {
      synth.resume();
      setStatus("playing");
      return;
    }
    synth.cancel();
    chunksRef.current = collectChunks();
    if (!chunksRef.current.length) return;
    setStatus("playing");
    speakFrom(0);
  };

  const pause = () => {
    window.speechSynthesis?.pause();
    setStatus("paused");
  };

  const stop = () => {
    window.speechSynthesis?.cancel();
    setStatus("idle");
  };

  if (!supported) return null;
  if (hidden) return null;

  return (
    <div
      data-no-read
      className="fixed bottom-[calc(206px+env(safe-area-inset-bottom,0px))] right-[var(--s3)] z-40 lg:bottom-[92px]"
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={`btn ${status === "idle" ? "btn-gari" : "btn-primary"} h-[48px] px-[var(--s3)] shadow-lg`}
            aria-label="Écouter la page et régler la lecture vocale"
          >
            <i
              className={`fa-solid ${status === "playing" ? "fa-volume-high" : "fa-headphones"}`}
              aria-hidden="true"
            />
            Écouter
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          side="top"
          className="w-[264px] border-[var(--filet)] bg-[var(--surface)] p-[var(--s3)]"
        >
          <p className="font-titre text-[0.95rem] font-bold">Lecture de la page</p>

          <div className="mt-[var(--s2)] flex items-center gap-[var(--s2)]">
            {status === "playing" ? (
              <button type="button" className="btn btn-outline flex-1" onClick={pause}>
                <i className="fa-solid fa-pause" aria-hidden="true" /> Pause
              </button>
            ) : (
              <button type="button" className="btn btn-primary flex-1" onClick={play}>
                <i className="fa-solid fa-play" aria-hidden="true" />
                {status === "paused" ? "Reprendre" : "Lire"}
              </button>
            )}
            <button
              type="button"
              className="btn btn-quiet"
              onClick={stop}
              disabled={status === "idle"}
              aria-label="Arrêter la lecture"
            >
              <i className="fa-solid fa-stop" aria-hidden="true" />
            </button>
          </div>

          <label className="label mt-[var(--s3)]" htmlFor="lecture-vitesse">
            Vitesse
          </label>
          <AppSelect
            id="lecture-vitesse"
            className="field"
            value={rate}
            onChange={(event) => setRate(Number(event.target.value))}
          >
            <option value="0.8">Lente</option>
            <option value="1">Normale</option>
            <option value="1.2">Rapide</option>
            <option value="1.5">Très rapide</option>
          </AppSelect>

          {voices.length ? (
            <>
              <label className="label mt-[var(--s2)]" htmlFor="lecture-voix">
                Voix
              </label>
              <AppSelect
                id="lecture-voix"
                className="field"
                value={voiceName}
                onChange={(event) => setVoiceName(event.target.value)}
              >
                {voices.map((voice) => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </AppSelect>
            </>
          ) : null}

          <p className="aide mt-[var(--s2)]" role="status" aria-live="polite">
            {status === "playing"
              ? "Lecture en cours. Fermez cette bulle, elle continue."
              : status === "paused"
                ? "Lecture en pause."
                : "La page entière sera lue à voix haute."}
          </p>

          <button
            type="button"
            className="btn btn-quiet mt-[var(--s3)] w-full text-[0.85rem]"
            onClick={() => setReaderHidden(true)}
          >
            <i className="fa-solid fa-eye-slash" aria-hidden="true" />
            Masquer le bouton Écouter
          </button>
        </PopoverContent>
      </Popover>
    </div>
  );
}