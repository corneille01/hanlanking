import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import {
  deleteOrderMessage,
  editOrderMessage,
  listOrderMessages,
  sendOrderAttachment,
  sendOrderMedia,
  sendOrderMessage,
} from "@/lib/server-fns";
import { MediaComposer } from "@/components/order/MediaComposer";
import { MessageBubble } from "@/components/order/MessageBubble";
import { AttachmentButton } from "@/components/order/AttachmentButton";
import { toast } from "sonner";

export function OrderThread({ orderId, code, side = "client", vendorName }) {
  const load = useServerFn(listOrderMessages);
  const send = useServerFn(sendOrderMessage);
  const sendMedia = useServerFn(sendOrderMedia);
  const sendAttachment = useServerFn(sendOrderAttachment);
  const edit = useServerFn(editOrderMessage);
  const remove = useServerFn(deleteOrderMessage);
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

  const append = (created) =>
    setMessages((current) =>
      current.some((message) => message.id === created.id) ? current : [...current, created],
    );

  const submit = async (event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    // Le message apparaît tout de suite ; il est retiré si l'envoi échoue.
    const tempId = `local-${Date.now()}`;
    setMessages((current) => [
      ...current,
      {
        id: tempId,
        sender_role: role === "pro" ? "pro" : "client",
        body: text,
        customer_name: "Vous",
      },
    ]);
    setBody("");
    setPending(true);
    try {
      const created = await send({ data: { order_id: orderId, code, body: text } });
      setMessages((current) =>
        current.map((message) => (message.id === tempId ? created : message)),
      );
      setError("");
    } catch (caught) {
      setMessages((current) => current.filter((message) => message.id !== tempId));
      setBody(text);
      toast.error(caught?.message || "Le message n'a pas pu être envoyé.");
    } finally {
      setPending(false);
    }
  };

  const onMedia = async (payload) => {
    append(await sendMedia({ data: { order_id: orderId, code, ...payload } }));
    setError("");
  };

  const onAttachment = async (payload) => {
    append(await sendAttachment({ data: { order_id: orderId, code, ...payload } }));
    setError("");
  };

  const onEdit = async (messageId, text) => {
    const updated = await edit({ data: { order_id: orderId, code, message_id: messageId, body: text } });
    setMessages((current) => current.map((item) => (item.id === messageId ? updated : item)));
  };

  const onDelete = async (messageId, scope) => {
    const updated = await remove({ data: { order_id: orderId, code, message_id: messageId, scope } });
    setMessages((current) =>
      current
        .map((item) => (item.id === messageId ? updated : item))
        .filter((item) => !(scope === "self" && item.id === messageId)),
    );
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
            const author = isMine
              ? "Vous"
              : message.sender_role === "pro"
                ? vendorName || message.vendor_name || "Professionnel"
                : message.customer_name || "Client";
            return (
              <MessageBubble
                key={message.id}
                message={message}
                isMine={isMine}
                authorLabel={author}
                onEdit={onEdit}
                onDelete={onDelete}
              />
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
          className="field min-w-0 flex-1 basis-[180px]"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={600}
          placeholder="Écrire un message…"
        />
        <button type="submit" className="btn btn-primary" disabled={pending || !body.trim()}>
          {pending ? "Envoi…" : "Envoyer"}
        </button>
      </form>

      <div className="mt-[var(--s2)] flex flex-wrap items-center gap-[var(--s2)]">
        <AttachmentButton onSend={onAttachment} disabled={pending} />
        <MediaComposer onSend={onMedia} disabled={pending} />
      </div>

      <p className="aide mt-[var(--s2)]">
        Les fichiers sont conservés dans un stockage privé et ouverts par lien temporaire. Un message
        masqué disparaît pour vous ; un message supprimé pour tous n'est plus affiché, mais reste
        conservé comme preuve de l'échange.
      </p>

      {error ? (
        <p className="mt-[var(--s2)] text-[0.9rem] text-[var(--erreur)]" role="alert">
          <i className="fa-solid fa-circle-exclamation mr-[var(--s2)]" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </section>
  );
}