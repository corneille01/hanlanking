import { useState } from "react";
import QRCode from "qrcode";
import { courierQr, resendCode, verifyCode } from "@/lib/server-fns-reception";

export function CourierProof({ orderId, onDone }) {
  const [qr, setQr] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");

  async function run(action) {
    setMessage("");
    try {
      await action();
    } catch (caught) {
      setMessage(caught.message);
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-outline w-full" onClick={() => run(async () => {
        const { path } = await courierQr({ data: { order_id: orderId } });
        setQr(await QRCode.toDataURL(window.location.origin + path, { width: 400 }));
      })}>
        Afficher le QR à faire scanner au client
      </button>
      {qr ? <img src={qr} alt="QR code de réception" className="mx-auto w-full max-w-[240px]" /> : null}
      <label className="label">
        Code donné par le client
        <input className="field" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
      </label>
      <button type="button" className="btn btn-primary w-full" disabled={otp.length !== 6} onClick={() => run(async () => {
        await verifyCode({ data: { order_id: orderId, otp } });
        await onDone();
      })}>
        Valider le code
      </button>
      <button type="button" className="btn btn-quiet w-full" onClick={() => run(async () => {
        const { channels } = await resendCode({ data: { order_id: orderId } });
        setMessage(channels.length ? `Code envoyé : ${channels.join(", ")}.` : "Aucun envoi n'a abouti.");
      })}>
        Renvoyer le code
      </button>
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}
