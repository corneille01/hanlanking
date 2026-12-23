/* Règles de la messagerie : conservation, modification, suppression et preuve. */

/** Durée de conservation des conversations de commande, en mois. */
export const MESSAGE_RETENTION_MONTHS = 24;

/** Délai pendant lequel l'auteur peut modifier son message. */
export const MESSAGE_EDIT_MINUTES = 15;

export const RETENTION_NOTICE = `Conservation : ${MESSAGE_RETENTION_MONTHS} mois après la dernière activité de la commande, pour la traçabilité des échanges et le traitement des litiges. Un message supprimé pour tous disparaît de la conversation, mais l'existence de l'échange et son auteur sont conservés comme preuve : la suppression définitive n'est pas garantie lorsqu'une obligation de conservation s'applique.`;

export const MEDIA_LABEL = {
  audio: "Message vocal",
  video: "Vidéo",
  file: "Pièce jointe",
};

export const canStillEdit = (message, now = Date.now()) => {
  if (!message?.created_date || message.deleted_for_all) return false;
  return now - new Date(message.created_date).getTime() <= MESSAGE_EDIT_MINUTES * 60000;
};