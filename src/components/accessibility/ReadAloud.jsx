import { useEffect, useState } from "react";

/**
 * Lecture vocale d'un contenu, avec pause, arrêt, vitesse et choix de voix.
 * Utilise la synthèse vocale du navigateur : aucun service externe, aucun son
 * envoyé ailleurs. Les commandes sont des boutons natifs, donc accessibles au
 * clavier et aux lecteurs d'écran.
 */
export function ReadAloud({ text, label = "Écouter ce texte" }) {
  const [supported, setSupported] = useState(false);
  const [voices, setVoices] = useState([]);
  const [voiceName, setVoiceName] = useState("");
  const [rate, setRate] = useState("1");
  const [state, setState] = useState("idle");

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
    setSupported(true);

    const loadVoices = () => {
      const list = window.speechSynthesis
        .getVoices()
        .filter((voice) => voice.lang?.toLowerCase().startsWith("fr"));
      setVoices(list);
      setVoiceName((current) => current || list[0]?.name || "");
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  if (!supported || !text) return null;

  const speak = () => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "fr-FR";
    utterance.rate = Number(rate) || 1;
    const voice = voices.find((item) => item.name === voiceName);
    if (voice) utterance.voice = voice;
    utterance.onend = () => setState("idle");
    utterance.onerror = () => setState("idle");
    window.speechSynthesis.speak(utterance);
    setState("speaking");
  };

  const pause = () => {
    window.speechSynthesis.pause();
    setState("paused");
  };

  const resume = () => {
    window.speechSynthesis.resume();
    setState("speaking");
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setState("idle");
  };

  return (
    <div className="mt-[var(--s3)] flex flex-wrap items-center gap-[var(--s2)]">
      {state === "idle" ? (
        <button
          type="button"
          className="btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]"
          onClick={speak}
        >
          <i className="fa-solid fa-volume-high" aria-hidden="true" />
          {label}
        </button>
      ) : null}

      {state === "speaking" ? (
        <button
          type="button"
          className="btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]"
          onClick={pause}
        >
          <i className="fa-solid fa-pause" aria-hidden="true" />
          Pause
        </button>
      ) : null}

      {state === "paused" ? (
        <button
          type="button"
          className="btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]"
          onClick={resume}
        >
          <i className="fa-solid fa-play" aria-hidden="true" />
          Reprendre
        </button>
      ) : null}

      {state !== "idle" ? (
        <button
          type="button"
          className="btn btn-quiet h-[40px] px-[var(--s3)] text-[0.85rem]"
          onClick={stop}
        >
          <i className="fa-solid fa-stop" aria-hidden="true" />
          Arrêter
        </button>
      ) : null}

      <label className="inline-flex items-center gap-[var(--s2)] text-[0.85rem]">
        Vitesse
        <select
          className="field h-[40px] w-auto"
          value={rate}
          onChange={(event) => setRate(event.target.value)}
        >
          <option value="0.8">Lente</option>
          <option value="1">Normale</option>
          <option value="1.2">Rapide</option>
        </select>
      </label>

      {voices.length > 1 ? (
        <label className="inline-flex items-center gap-[var(--s2)] text-[0.85rem]">
          Voix
          <select
            className="field h-[40px] w-auto max-w-[190px]"
            value={voiceName}
            onChange={(event) => setVoiceName(event.target.value)}
          >
            {voices.map((voice) => (
              <option key={voice.name} value={voice.name}>
                {voice.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {state === "speaking" ? "Lecture en cours" : state === "paused" ? "Lecture en pause" : ""}
      </p>
    </div>
  );
}