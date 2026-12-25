import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Formulaire de contact public : le message est enregistré pour l'administration.
 * L'écriture passe par le client visiteur, donc par les règles d'accès de
 * l'entité (création ouverte, lecture réservée à l'administration).
 */
export const sendContactMessage = createServerFn({ method: "POST" })
  .validator(
    z.object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email().max(120),
      message: z.string().trim().min(10).max(1000),
    }),
  )
  .handler(async ({ data, context }) => {
    await context.getBase44().entities.ContactMessage.create({
      name: data.name,
      email: data.email,
      message: data.message,
      status: "nouveau",
    });
    return { ok: true };
  });