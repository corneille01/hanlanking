import { hasPhone, NO_PHONE } from "@/lib/contact-filter";

const refuse = (message, status) => Object.assign(new Error(message), { status });

/** Transcrit un vocal ou une vidéo et refuse l'envoi s'il contient un numéro. */
export async function assertMediaWithoutPhone(service, fileUri) {
  let transcript;
  try {
    const { signed_url } = await service.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri });
    const result = await service.integrations.Core.TranscribeAudio({ audio_url: signed_url });
    transcript = typeof result === "string" ? result : result?.text;
  } catch {
    transcript = null;
  }
  // Sans transcription, on ne peut rien garantir : le message n'est pas publié.
  if (typeof transcript !== "string") {
    throw refuse("Ce message vocal ou vidéo n'a pas pu être vérifié. Réessayez ou écrivez votre message.", 503);
  }
  if (hasPhone(transcript)) throw refuse(NO_PHONE, 422);
}
