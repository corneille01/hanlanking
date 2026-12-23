import { useEffect, useRef, useState } from "react";
import { buildMenu, emptyDraft } from "@/lib/menu";
import { formatXof } from "@/lib/format";
import { VOICE_EXAMPLES, parseVoiceCommand } from "@/lib/voice-orders";

/**
 * Commande à la voix : la phrase dictée est comprise puis appliquée à la carte.
 * Rien n'est payé ni validé ici : le récapitulatif reste une action explicite.
 */
export function VoiceOrderPanel({ products, draft, patch, onReview }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [spoken, setSpoken] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);
  const historyRef = useRef([]);

  useEffect(() => {
    const api =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;
    setSupported(Boolean(api));
    return () => {
      recognitionRef.current?.abort?.();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const say = (text) => {
    setSpoken(text);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "fr-FR";
    window.speechSynthesis.speak(utterance);
  };

  const handle = (said) => {
    const parsed = parseVoiceCommand(said, products);
    if (!parsed) {
      say("Je n'ai pas compris. Dites par exemple : ajoute cinq cents francs de hanlan.");
      return;
    }

    if (parsed.intent === "recap") {
      const menu = buildMenu(products, draft);
      say(
        `Votre commande totalise ${menu.subtotal_xof} francs, ${menu.lines.length} ligne${menu.lines.length > 1 ? "s" : ""}.`,
      );
      return;
    }

    if (parsed.intent === "cart") {
      say("J'ouvre votre récapitulatif.");
      onReview?.();
      return;
    }

    if (parsed.intent === "reset") {
      historyRef.current.push(draft);
      patch({ ...emptyDraft() });
      say("Commande vidée.");
      return;
    }

    if (parsed.intent === "undo") {
      const previous = historyRef.current.pop();
      if (!previous) {
        say("Rien à annuler.");
        return;
      }
      patch({ ...previous });
      say("Action annulée.");
      return;
    }

    const next = {
      amounts: { ...draft.amounts },
      garnitures: { ...draft.garnitures },
      accompagnements: { ...draft.accompagnements },
      boissons: { ...draft.boissons },
    };

    if (parsed.intent === "amount") {
      next.amounts[parsed.product.menu_part] = parsed.amount;
    } else if (parsed.product.menu_part === "boisson") {
      next.boissons[parsed.product.id] = parsed.qty;
    } else if (parsed.product.menu_part === "garniture") {
      next.garnitures[parsed.product.id] = parsed.qty;
    } else {
      next.accompagnements[parsed.product.id] = parsed.qty;
    }

    historyRef.current.push(draft);
    patch(next);
    const menu = buildMenu(products, next);
    say(`${parsed.product.name} enregistré. Total ${formatXof(menu.subtotal_xof)}.`);
  };

  const listen = () => {
    setError("");
    setTranscript("");
    const api = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!api) return;

    const recognition = new api();
    recognition.lang = "fr-FR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const said = event.results?.[0]?.[0]?.transcript || "";
      setTranscript(said);
      handle(said);
    };
    recognition.onerror = (event) => {
      setListening(false);
      setError(
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone refusé : autorisez l'accès dans les réglages du navigateur."
          : "Je n'ai pas pu écouter. Réessayez.",
      );
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setError("Le microphone est déjà en cours d'utilisation.");
    }
  };

  return (
    <div className="card mb-[var(--s4)] p-[var(--s3)]">
      <div className="flex flex-wrap items-center gap-[var(--s2)]">
        <button
          type="button"
          className="btn btn-gari h-[42px] px-[var(--s3)] text-[0.9rem]"
          onClick={listen}
          disabled={!supported || listening}
          aria-label="Commander à la voix"
        >
          <i className="fa-solid fa-microphone-lines" aria-hidden="true" />
          {listening ? "Je vous écoute…" : "Commander à la voix"}
        </button>
        <button
          type="button"
          className="btn btn-quiet h-[42px] px-[var(--s3)] text-[0.85rem]"
          onClick={() => {
            const previous = historyRef.current.pop();
            if (!previous) {
              say("Rien à annuler.");
              return;
            }
            patch({ ...previous });
            say("Action annulée.");
          }}
        >
          <i className="fa-solid fa-rotate-left" aria-hidden="true" />
          Corriger
        </button>
      </div>

      {!supported ? (
        <p className="aide mt-[var(--s2)]">
          La commande vocale n'est pas disponible sur ce navigateur. Vous pouvez composer la carte
          normalement.
        </p>
      ) : (
        <p className="aide mt-[var(--s2)]">
          Dites par exemple : « {VOICE_EXAMPLES.join(" », « ")} ». La reconnaissance fonctionne en
          français ; les langues locales ne sont pas encore prises en charge par le navigateur.
        </p>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {listening ? "Écoute en cours" : ""}
        {transcript ? ` Entendu : ${transcript}.` : ""}
        {spoken ? ` ${spoken}` : ""}
      </p>

      {transcript ? (
        <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--gris)]">
          <i className="fa-solid fa-waveform-lines mr-[var(--s2)]" aria-hidden="true" />
          Entendu : « {transcript} »
        </p>
      ) : null}
      {spoken ? <p className="mt-[var(--s1)] text-[0.85rem]">{spoken}</p> : null}
      {error ? (
        <p className="mt-[var(--s2)] text-[0.85rem] text-[var(--erreur)]" role="alert">
          {error}
        </p>
      ) : null}
      <p className="aide mt-[var(--s2)]">
        Aucun paiement n'est déclenché à la voix : la validation et le règlement restent des gestes
        explicites.
      </p>
    </div>
  );
}