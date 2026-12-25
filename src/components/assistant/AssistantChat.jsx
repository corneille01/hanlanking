import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import MessageBubble from "@/components/assistant/MessageBubble";

const AGENT = "order_assistant";
const SESSION_KEY = "hanlan-assistant-conversation";

const openingMessage = (reference, code) =>
  reference
    ? `Bonjour, je souhaite le suivi de ma commande ${reference}.${code ? ` Code de suivi : ${code}.` : ""}`
    : "Bonjour, je souhaite suivre une commande.";

export default function AssistantChat({ reference, code }) {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const endRef = useRef(null);

  useEffect(() => {
    let alive = true;
    let unsubscribe = () => {};

    const start = async () => {
      try {
        const savedId = window.sessionStorage.getItem(SESSION_KEY);
        let active = savedId
          ? await base44.agents.getConversation(savedId).catch(() => null)
          : null;
        if (!active) {
          active = await base44.agents.createConversation({
            agent_name: AGENT,
            metadata: {
              name: reference ? `Suivi ${reference}` : "Assistant de suivi",
              description: "Suivi de commande et coordination de la livraison",
            },
          });
          window.sessionStorage.setItem(SESSION_KEY, active.id);
        }
        if (!alive) return;

        setConversation(active);
        const full = await base44.agents.getConversation(active.id);
        if (!alive) return;
        const history = full?.messages || [];
        setMessages(history);
        unsubscribe = base44.agents.subscribeToConversation(active.id, (data) => {
          setMessages(data.messages || []);
        });
        setLoading(false);

        if (!history.length) {
          setSending(true);
          await base44.agents.addMessage(active, {
            role: "user",
            content: openingMessage(reference, code),
          });
          if (alive) setSending(false);
        }
      } catch {
        if (!alive) return;
        setLoading(false);
        setSending(false);
        setError("L'assistant n'a pas pu être ouvert. Réessayez dans un instant.");
      }
    };

    start();
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, sending]);

  const send = async (event) => {
    event.preventDefault();
    const content = text.trim();
    if (!content || !conversation || sending) return;
    setText("");
    setError("");
    setSending(true);
    try {
      await base44.agents.addMessage(conversation, { role: "user", content });
    } catch {
      setError("Votre message n'est pas parti. Réessayez.");
      setText(content);
    } finally {
      setSending(false);
    }
  };

  const waiting = sending || (messages.length > 0 && messages[messages.length - 1].role === "user");

  return (
    <section className="card flex flex-col">
      <div
        className="max-h-[62vh] min-h-[280px] space-y-[var(--s3)] overflow-y-auto p-[var(--s4)]"
        aria-live="polite"
      >
        {loading ? <p className="aide">Ouverture de l'assistant…</p> : null}
        {messages.map((message, index) => (
          <MessageBubble key={message.id || index} message={message} />
        ))}
        {waiting && !loading ? (
          <p className="aide flex items-center gap-[var(--s2)]">
            <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
            L'assistant vérifie…
          </p>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={send}
        className="border-t border-[var(--filet)] p-[var(--s3)]"
        aria-label="Écrire à l'assistant"
      >
        {error ? (
          <p role="alert" className="mb-[var(--s2)] text-[0.85rem] text-[var(--erreur)]">
            {error}
          </p>
        ) : null}
        <label className="label" htmlFor="assistant-message">
          Votre message
        </label>
        <div className="flex flex-col gap-[var(--s2)] sm:flex-row">
          <textarea
            id="assistant-message"
            className="field flex-1"
            rows={2}
            value={text}
            maxLength={600}
            placeholder="Par exemple : où en est ma commande ?"
            onChange={(event) => setText(event.target.value)}
          />
          <button
            type="submit"
            className="btn btn-primary sm:self-end"
            disabled={sending || !text.trim()}
          >
            Envoyer
          </button>
        </div>
        <p className="aide mt-[var(--s2)]">
          L'assistant ne remplace pas le professionnel : il lit l'état réel de votre commande et
          peut transmettre vos instructions dans la conversation de la commande.
        </p>
      </form>
    </section>
  );
}