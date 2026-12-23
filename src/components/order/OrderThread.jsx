import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import { listOrderMessages, sendOrderMedia, sendOrderMessage } from "@/lib/server-fns";
import { formatHeure } from "@/lib/format";
import { MessageMedia } from "@/components/order/MessageMedia";
import { MediaComposer } from "@/components/order/MediaComposer";

export function OrderThread({ orderId, code, side = "client", vendorName }) {
  const load = useServerFn(listOrderMessages);
  const send = useServerFn(sendOrderMessage);
  const sendMedia = useServerFn(sendOrderMedia);
  const [messages, setMessages] = useState([]);
  const [role, setRole] = useState(side);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    load({ data: { order_id: orderId, code } })
      .then((result) => {
        if (!active) return;
        setMessages(result.messages || []);
        setRole(result.role);
        setError("");
      })
      .catch((caught) => {
        if (active) setError(caught?.message || "Conversation indisponible.");
      });
    return () => {
      active = false;
    };
  }, [orderId, code, load]);

  useEffect(() => {
    let unsubscribe = () => {};
    try {
      unsubscribe = base44.entities.Message.subscribe((event) => {
        const record = event?.data;
        if (!record || record.order_id !== orderId || !record.id) return;
        setMessages((current) => {
          if (current.some((message) => message.id === record.id)) {
            return current.map((message) => (message.id === record.id ? record : message));
          }
          return [...current, record];
        });
      });
    } catch {
      /* conversation en direct indisponible : la liste reste chargée à l'ouverture */
    }
    return () => unsubscribe();
  }, [orderId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  const submit = async (event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    setPending(true);
    try {
      const created = await send({ data: { order_id: orderId, code, body: text } });
      setMessages((current) =>
        current.some((message) => message.id === created.id) ? current : [...current, created],
      );
      setBody("");
      setError("");
    } catch (caught) {
      setError(caught?.message || "Le message n'a pas pu être envoyé.");
    } finally {
      setPending(false);
    }
  };

  const onMedia = async (payload) => {
    const created = await sendMedia({ data: { order_id: orderId, code, ...payload } });
    setMessages((current) =>
      current.some((message) => message.id === created.id) ? current : [...current, created],
    );
    setError("");
  };

  const mine = role === "pro" ? "pro" : "client";

  return (
    <section className="card p-[var(--s4)]" aria-labelledby={`fil-${orderId}`}>
      <h2 id={`fil-${orderId}`} className="font-titre text-[1.15rem]">
        Conversation
      </h2>
      <p className="aide mt-[var(--s1)]">
        Les échanges restent dans l'application. Aucun numéro de téléphone n'est publié.
      </p>

      <div className="mt-[var(--s3)] max-h-[320px] space-y-[var(--s2)] overflow-y-auto">
        {messages.length ? (
          messages.map((message) => {
            const isMine = message.sender_role === mine;
            return (
              <div
                key={message.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className="max-w-[85%] border p-[var(--s2)] px-[var(--s3)] text-[0.95rem]"
                  style={{
                    borderColor: isMine ? "var(--kpete)" : "var(--filet)",
                    background: isMine ? "var(--cendre-2)" : "var(--surface)",
                  }}
                >
                  {message.media_uri ? (
                    <MessageMedia message={message} />
                  ) : (
                    <p>{message.body}</p>
                  )}
                  <p className="mt-[2px] text-[0.75rem] text-[var(--gris)]">
                    {isMine
                      ? "Vous"
                      : message.sender_role === "pro"
                        ? vendorName || message.vendor_name || "Professionnel"
                        : message.customer_name || "Client"}
                    {message.created_date ? ` · ${formatHeure(message.created_date)}` : ""}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-[0.9rem] text-[var(--gris)]">
            Aucun message. Posez votre question ici, la réponse arrive dans cette conversation.
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="mt-[var(--s3)] flex flex-wrap items-end gap-[var(--s2)]">
        <label className="sr-only" htmlFor={`message-${orderId}`}>
          Votre message
        </label>
        <input
          id={`message-${orderId}`}
          className="field flex-1"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={600}
          placeholder="Écrire un message…"
        />
        <button type="submit" className="btn btn-primary" disabled={pending || !body.trim()}>
          {pending ? "Envoi…" : "Envoyer"}
        </button>
      </form>

      <MediaComposer onSend={onMedia} disabled={pending} />

      {error ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]">
          <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </section>
  );
}