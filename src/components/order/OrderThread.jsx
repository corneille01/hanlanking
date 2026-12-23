import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import {
  deleteOrderMessage,
  editOrderMessage,
  listOrderMessages,
  sendOrderMedia,
  sendOrderMessage,
} from "@/lib/server-fns";
import { formatHeure } from "@/lib/format";
import { RETENTION_NOTICE, canStillEdit } from "@/lib/messaging";
import { MessageMedia } from "@/components/order/MessageMedia";
import { MediaComposer } from "@/components/order/MediaComposer";

export function OrderThread({ orderId, code, side = "client", vendorName }) {
  const load = useServerFn(listOrderMessages);
  const send = useServerFn(sendOrderMessage);
  const sendMedia = useServerFn(sendOrderMedia);
  const edit = useServerFn(editOrderMessage);
  const removeMessage = useServerFn(deleteOrderMessage);
  const [messages, setMessages] = useState([]);
  const [role, setRole] = useState(side);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [editingBody, setEditingBody] = useState("");
  const [now, setNow] = useState(0);
  const endRef = useRef(null);

  useEffect(() => {
    setNow(Date.now());
  }, []);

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
        if (role === "pro" ? record.hidden_for_pro : record.hidden_for_client) return;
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
  }, [orderId, role]);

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

  const saveEdit = async (event) => {
    event.preventDefault();
    const text = editingBody.trim();
    if (!text) return;
    try {
      const updated = await edit({
        data: { order_id: orderId, code, message_id: editingId, body: text },
      });
      setMessages((current) =>
        current.map((message) => (message.id === updated.id ? updated : message)),
      );
      setEditingId("");
      setError("");
    } catch (caught) {
      setError(caught?.message || "Modification impossible.");
    }
  };

  const remove = async (message, scope) => {
    if (
      scope === "all" &&
      !window.confirm(
        "Supprimer ce message pour les deux parties ? Le contenu disparaîtra de la conversation.",
      )
    ) {
      return;
    }
    try {
      await removeMessage({ data: { order_id: orderId, code, message_id: message.id, scope } });
      setMessages((current) =>
        scope === "me"
          ? current.filter((item) => item.id !== message.id)
          : current.map((item) =>
              item.id === message.id
                ? { ...item, deleted_for_all: true, body: "", media_uri: "", media_kind: "" }
                : item,
            ),
      );
      setError("");
    } catch (caught) {
      setError(caught?.message || "Suppression impossible.");
    }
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
            const deleted = Boolean(message.deleted_for_all);
            const editable = now > 0 && isMine && !deleted && !message.media_uri && canStillEdit(message, now);
            return (
              <div key={message.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div
                  className="max-w-[85%] border p-[var(--s2)] px-[var(--s3)] text-[0.95rem]"
                  style={{
                    borderColor: isMine ? "var(--kpete)" : "var(--filet)",
                    background: isMine ? "var(--cendre-2)" : "var(--surface)",
                  }}
                >
                  {deleted ? (
                    <p className="italic text-[var(--gris)]">
                      <i className="fa-solid fa-ban mr-[var(--s2)]" aria-hidden="true" />
                      Message supprimé
                    </p>
                  ) : editingId === message.id ? (
                    <form onSubmit={saveEdit} className="space-y-[var(--s2)]">
                      <label className="sr-only" htmlFor={`edit-${message.id}`}>
                        Modifier le message
                      </label>
                      <input
                        id={`edit-${message.id}`}
                        className="field"
                        value={editingBody}
                        onChange={(event) => setEditingBody(event.target.value)}
                        maxLength={600}
                      />
                      <div className="flex gap-[var(--s2)]">
                        <button
                          type="submit"
                          className="btn btn-primary h-[36px] px-[var(--s3)] text-[0.8rem]"
                        >
                          Enregistrer
                        </button>
                        <button
                          type="button"
                          className="btn btn-quiet h-[36px] px-[var(--s3)] text-[0.8rem]"
                          onClick={() => setEditingId("")}
                        >
                          Annuler
                        </button>
                      </div>
                    </form>
                  ) : message.media_uri ? (
                    <MessageMedia message={message} />
                  ) : (
                    <p className="whitespace-pre-line">{message.body}</p>
                  )}

                  <p className="mt-[2px] text-[0.75rem] text-[var(--gris)]">
                    {isMine
                      ? "Vous"
                      : message.sender_role === "pro"
                        ? vendorName || message.vendor_name || "Professionnel"
                        : message.customer_name || "Client"}
                    {message.created_date ? ` · ${formatHeure(message.created_date)}` : ""}
                    {message.edited_at && !deleted ? " · modifié" : ""}
                  </p>

                  {!deleted ? (
                    <div className="mt-[2px] flex flex-wrap gap-[var(--s3)] text-[0.75rem]">
                      {editable && editingId !== message.id ? (
                        <button
                          type="button"
                          className="underline"
                          onClick={() => {
                            setEditingId(message.id);
                            setEditingBody(message.body || "");
                          }}
                        >
                          Modifier
                        </button>
                      ) : null}
                      <button type="button" className="underline" onClick={() => remove(message, "me")}>
                        Supprimer pour moi
                      </button>
                      {isMine ? (
                        <button
                          type="button"
                          className="underline"
                          onClick={() => remove(message, "all")}
                        >
                          Supprimer pour tous
                        </button>
                      ) : null}
                    </div>
                  ) : null}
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

      <p className="aide mt-[var(--s3)] border-t border-[var(--filet)] pt-[var(--s3)]">
        {RETENTION_NOTICE}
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