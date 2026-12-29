import { secrets } from "base44:runtime";
import { sign } from "@/lib/pickup.server";
import { notify } from "@/lib/notify.server";

const listOf = (page) => (Array.isArray(page) ? page : (page?.items ?? []));
const refuse = (message, status = 409) => Object.assign(new Error(message), { status });

/** Numéros béninois sans indicatif convertis au format international. */
function international(phone) {
  const raw = String(phone || "").replace(/[^\d+]/g, "");
  if (raw.startsWith("+")) return raw;
  if (/^01\d{8}$/.test(raw)) return `+229${raw}`;
  return /^\d{8}$/.test(raw) ? `+22901${raw}` : "";
}

async function twilio(fields) {
  const account = secrets.get("TWILIO_ACCOUNT_SID");
  const token = secrets.get("TWILIO_AUTH_TOKEN");
  if (!account || !token) throw new Error("Twilio non configuré");
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${account}/Messages.json`, {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${account}:${token}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields),
  });
  if (!response.ok) throw new Error(`Twilio ${response.status}`);
}

/** Envoie un nouveau code par tous les canaux disponibles. Le code n'est jamais renvoyé au livreur. */
export async function sendDeliveryCode(service, order) {
  const [row] = listOf(await service.entities.DeliveryCode.filter({ order_id: order.id }, { limit: 1 }));
  if (row && Date.now() - Date.parse(row.sent_at) < 60000) throw refuse("Patientez une minute avant un nouvel envoi.", 429);
  if (row && row.sends >= 5) throw refuse("Nombre maximal d'envois atteint.", 429);
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const values = {
    order_id: order.id,
    hash: await sign(service, `otp:${order.id}:${code}`),
    expires_at: new Date(Date.now() + 30 * 60000).toISOString(),
    sent_at: new Date().toISOString(),
    sends: (row?.sends || 0) + 1,
    attempts: row?.attempts || 0,
  };
  if (row) await service.entities.DeliveryCode.update(row.id, values);
  else await service.entities.DeliveryCode.create(values);

  const phone = international(order.is_gift ? order.recipient_phone : order.customer_phone);
  const email = order.is_gift ? order.recipient_email : order.customer_email;
  const text = `HANLAN, commande ${order.reference}. Code de réception : ${code}. Ne le donnez au livreur qu'après avoir vérifié votre colis.`;
  const tasks = [];
  const smsFrom = secrets.get("TWILIO_SMS_FROM");
  if (phone && smsFrom) tasks.push(["SMS", twilio({ To: phone, From: smsFrom, Body: text })]);
  const waFrom = secrets.get("TWILIO_WHATSAPP_FROM");
  const template = secrets.get("TWILIO_WHATSAPP_CONTENT_SID");
  if (phone && waFrom && template) {
    tasks.push(["WhatsApp", twilio({
      To: `whatsapp:${phone}`, From: `whatsapp:${waFrom}`,
      ContentSid: template, ContentVariables: JSON.stringify({ 1: code }),
    })]);
  }
  if (email) {
    tasks.push(["e-mail", service.integrations.Core.SendEmail({ to: email, subject: "Votre code de réception", body: text })]);
    tasks.push(["application", notify(service, {
      user_email: email, kind: "livreur", title: "Votre code de réception", body: text,
      action_url: "", dedupe_key: `otp-${order.id}-${values.sends}`,
    }).then((created) => { if (!created) throw new Error("sans compte"); })]);
  }
  const results = await Promise.allSettled(tasks.map(([, task]) => task));
  results.forEach((r, i) => r.status === "rejected" && console.warn("otp_send_failed", tasks[i][0], r.reason?.message));
  return tasks.filter((_, i) => results[i].status === "fulfilled").map(([name]) => name);
}
