import { useEffect, useRef, useState } from "react";

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "svg", "SVG", "CODE", "PRE"]);
const MAX_CHUNK = 180;

/**
 * Rassemble le texte lisible de TOUTE la page (titres, paragraphes, listes,
 * boutons, liens, cellules), dans l'ordre de lecture du document.
 */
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

/** Lecture vocale de la page entière : lecture, pause, arrêt, vitesse et voix. */
export function PageReader() {
  const [supported, setSupported] = useState(false);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("idle");
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState([]);
  const [voiceName, setVoiceName] = useState("");
  const chunksRef = useRef([]);
  const indexRef = useRef(0);
  const rateRef = useRef(1);
  const voiceRef = useRef("");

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
    indexRef.current = index;
    const utterance = new SpeechSynthesisUtterance(chunksRef.current[index]);
    utterance.lang = "fr-FR";
    utterance.rate = rateRef.current;
    const voice = window.speechSynthesis
      .getVoices()
      .find((item) => item.name === voiceRef.current);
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
    indexRef.current = 0;
    setStatus("idle");
  };

  if (!supported) return null;

  return (
    <div
      data-no-read
      className="fixed bottom-[92px] right-[var(--s3)] z-40 max-w-[calc(100%-var(--s3)*2)]"
    >
      {open ? (
        <div className="card w-[268px] p-[var(--s3)] shadow-lg">
          <div className="flex items-center justify-between gap-[var(--s2)]">
            <p className="font-titre text-[0.95rem] font-bold">Lecture de la page</p>
            <button
              type="button"
              className="btn btn-quiet h-[36px] min-h-[36px] px-[var(--s2)]"
              aria-label="Fermer la lecture vocale"
              onClick={() => {
                stop();
                setOpen(false);
              }}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>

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
          <select
            id="lecture-vitesse"
            className="field"
            value={rate}
            onChange={(event) => setRate(Number(event.target.value))}
          >
            <option value="0.8">Lente</option>
            <option value="1">Normale</option>
            <option value="1.2">Rapide</option>
            <option value="1.5">Très rapide</option>
          </select>

          {voices.length ? (
            <>
              <label className="label mt-[var(--s2)]" htmlFor="lecture-voix">
                Voix
              </label>
              <select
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
              </select>
            </>
          ) : null}

          <p className="aide mt-[var(--s2)]" role="status" aria-live="polite">
            {status === "playing"
              ? "Lecture en cours de la page."
              : status === "paused"
                ? "Lecture en pause."
                : "La page entière sera lue à voix haute."}
          </p>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-gari shadow-lg"
          onClick={() => setOpen(true)}
          aria-label="Écouter toute la page"
        >
          <i className="fa-solid fa-volume-high" aria-hidden="true" />
          Écouter
        </button>
      )}
    </div>
  );
}