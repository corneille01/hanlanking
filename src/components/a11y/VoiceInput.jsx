import { useEffect, useRef, useState } from "react";

/**
 * Dictée vocale d'un champ texte (reconnaissance du navigateur, en français).
 * La permission du microphone est demandée par le navigateur au premier usage.
 */
export function VoiceInput({ onText, label = "Dicter à la voix" }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);
  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.lang = "fr-FR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) onTextRef.current(transcript);
    };
    recognition.onerror = (event) => {
      setError(
        event.error === "not-allowed"
          ? "Microphone refusé : autorisez-le dans les réglages du navigateur."
          : "La dictée n'a pas abouti. Réessayez.",
      );
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setSupported(true);
    return () => {
      try {
        recognition.abort();
      } catch {
        /* déjà arrêtée */
      }
    };
  }, []);

  if (!supported) return null;

  const toggle = () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    setError("");
    if (listening) {
      recognition.stop();
      setListening(false);
      return;
    }
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("La dictée est déjà en cours.");
    }
  };

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        className={`btn ${listening ? "btn-primary" : "btn-outline"} h-[44px] px-[var(--s3)]`}
        onClick={toggle}
        aria-pressed={listening}
        aria-label={label}
        title={label}
      >
        <i className={`fa-solid ${listening ? "fa-stop" : "fa-microphone"}`} aria-hidden="true" />
      </button>
      {error ? (
        <span className="mt-[2px] max-w-[180px] text-[0.75rem] text-[var(--erreur)]" role="alert">
          {error}
        </span>
      ) : null}
    </span>
  );
}