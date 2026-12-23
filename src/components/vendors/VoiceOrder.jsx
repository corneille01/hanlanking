import { useEffect, useRef, useState } from "react";
import { normalize } from "@/lib/format";

const COUNTS = {
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
};

const PORTIONS = ["hanlan", "kpete", "kpetessin"];

/**
 * Comprend une consigne courte en français : « hanlan 1500 », « deux cocas ».
 * Renvoie une commande applicable à la carte, ou une incompréhension signalée.
 */
export function parseVoiceOrder(text, products) {
  const clean = normalize(text);
  if (!clean) return { kind: "unknown", heard: text };

  const digits = clean.match(/(\d{2,6})/);
  const amount = digits ? Number(digits[1]) : 0;

  const portion = [...PORTIONS]
    .sort((a, b) => b.length - a.length)
    .find((part) => clean.includes(normalize(part)));
  if (portion && amount > 0) return { kind: "amount", part: portion, value: amount };

  const product = products.find((item) => {
    const name = normalize(item.name || "");
    return name.length >= 3 && clean.includes(name);
  });
  if (product) {
    const word = clean.match(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\b/);
    const qty = digits ? Number(digits[1]) : word ? COUNTS[word[1]] : 1;
    const pool =
      product.menu_part === "boisson"
        ? "boissons"
        : product.menu_part === "accompagnement"
          ? "accompagnements"
          : null;
    if (pool) return { kind: "qty", pool, id: product.id, value: Math.min(20, qty), name: product.name };
  }

  return { kind: "unknown", heard: text };
}

/** Commande à la voix : une consigne courte, comprise puis appliquée à la carte. */
export function VoiceOrder({ products, onCommand }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);
  const onCommandRef = useRef(onCommand);

  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return undefined;
    const recognition = new Recognition();
    recognition.lang = "fr-FR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setHeard(transcript);
      const command = parseVoiceOrder(transcript, products);
      if (command.kind === "unknown") {
        setError("Consigne non comprise. Dites par exemple « hanlan 1500 » ou « deux cocas ».");
        return;
      }
      setError("");
      onCommandRef.current(command);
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
  }, [products]);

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
    <div className="card mb-[var(--s4)] p-[var(--s3)]">
      <div className="flex flex-wrap items-center gap-[var(--s2)]">
        <button
          type="button"
          className={listening ? "btn btn-primary" : "btn btn-outline"}
          onClick={toggle}
          aria-pressed={listening}
        >
          <i className={`fa-solid ${listening ? "fa-stop" : "fa-microphone"}`} aria-hidden="true" />
          {listening ? "J'écoute…" : "Commander à la voix"}
        </button>
        <p className="min-w-0 flex-1 text-[0.85rem] text-[var(--gris)]">
          Dites « hanlan 1500 », « kpete 800 » ou « deux cocas ». Vous corrigez ensuite avec les
          boutons.
        </p>
      </div>
      {heard ? (
        <p className="mt-[var(--s2)] break-words text-[0.85rem]">
          <strong>Entendu :</strong> {heard}
        </p>
      ) : null}
      {error ? (
        <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}