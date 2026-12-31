import { assertNoPhone } from "@/lib/contact-filter";

/**
 * Transcrit un vocal ou une vidéo et refuse s'il contient un numéro. Sans
 * transcription possible, l'envoi est refusé : rien ne passe sans contrôle.
 */
export async function assertCleanMedia(service, fileUri) {
  let transcript;
  try {
    const { signed_url } = await service.integrations.Core.CreateFileSignedUrl({
      file_uri: fileUri,
    });
    transcript = await service.integrations.Core.TranscribeAudio({ audio_url: signed_url });
  } catch (error) {
    console.error("Transcription impossible", error?.message);
    throw Object.assign(
      new Error("Impossible de vérifier cet enregistrement pour le moment : envoyez un message écrit."),
      { status: 503 },
    );
  }
  assertNoPhone(typeof transcript === "string" ? transcript : transcript?.text);
}
