import { useState } from "react";
import { shareGift } from "@/lib/server-fns-gifts";

export function ShareGift({ orderId, code, current }) {
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    try {
      await shareGift({ data: { order_id: orderId, code, email } });
      setMessage("Cadeau envoyé sur son compte.");
    } catch (caught) {
      setMessage(caught.message);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-2">
      <label className="label">
        E-mail du compte du bénéficiaire
        <input className="field" type="email" name="email" required defaultValue={current} />
      </label>
      <button className="btn btn-outline w-full">Envoyer le cadeau dans l'application</button>
      {message ? <p role="status">{message}</p> : null}
    </form>
  );
}
