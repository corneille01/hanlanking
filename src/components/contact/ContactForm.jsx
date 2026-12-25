import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { sendContactMessage } from "@/lib/server-fns-contact";

const EMPTY = { name: "", email: "", message: "" };

export default function ContactForm() {
  const send = useServerFn(sendContactMessage);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await send({ data: form });
      setForm(EMPTY);
      setSent(true);
    } catch {
      setError(
        "Votre message n'a pas pu être enregistré. Vérifiez les champs et réessayez dans un instant.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <section className="card p-[var(--s5)]" role="status">
        <h2 className="font-titre text-[1.15rem]">Message envoyé</h2>
        <p className="mt-[var(--s2)] text-[0.95rem]">
          Votre message est bien enregistré. L'équipe le lit et répond à l'adresse indiquée.
        </p>
        <button
          type="button"
          className="btn btn-outline mt-[var(--s3)]"
          onClick={() => setSent(false)}
        >
          Écrire un autre message
        </button>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="card p-[var(--s5)]">
      <h2 className="font-titre text-[1.15rem]">Écrire à l'équipe</h2>
      <div className="mt-[var(--s3)] grid gap-[var(--s3)] sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="contact-name">
            Votre nom
          </label>
          <input
            id="contact-name"
            className="field"
            value={form.name}
            onChange={update("name")}
            maxLength={80}
            required
            autoComplete="name"
          />
        </div>
        <div>
          <label className="label" htmlFor="contact-email">
            Votre adresse électronique
          </label>
          <input
            id="contact-email"
            className="field"
            type="email"
            value={form.email}
            onChange={update("email")}
            maxLength={120}
            required
            autoComplete="email"
          />
        </div>
      </div>
      <div className="mt-[var(--s3)]">
        <label className="label" htmlFor="contact-message">
          Votre message
        </label>
        <textarea
          id="contact-message"
          className="field"
          value={form.message}
          onChange={update("message")}
          maxLength={1000}
          required
          placeholder="Décrivez votre demande en quelques lignes."
        />
        <p className="aide mt-[var(--s2)]">{form.message.length} / 1000 caractères.</p>
      </div>
      {error ? (
        <p role="alert" className="mt-[var(--s3)] text-[0.9rem] text-[var(--erreur)]">
          {error}
        </p>
      ) : null}
      <button type="submit" className="btn btn-primary mt-[var(--s4)]" disabled={busy}>
        {busy ? "Envoi…" : "Envoyer le message"}
      </button>
      <p className="aide mt-[var(--s2)]">
        N'indiquez ni mot de passe ni numéro de carte. Pour une commande en cours, écrivez plutôt au
        professionnel depuis la conversation de la commande.
      </p>
    </form>
  );
}