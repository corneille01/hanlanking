import { createStart } from "@tanstack/react-start";
import { authMiddleware, base44RequestMiddleware } from "@/lib/auth-middleware";
import { errorCaptureFunctionMiddleware, errorCaptureRequestMiddleware } from "@/lib/error-capture";

// Every server function and server route gets `context.getBase44()`, acting as the visitor.
// Error capture goes first, so it sees what the other middlewares and the handlers throw.
export const startInstance = createStart(() => ({
  // Les pages et leurs chargements s'exécutent dans le navigateur, avec la
  // session du visiteur : le rendu serveur produisait un HTML différent de
  // celui du navigateur (dates, tris, session absente), que React devait
  // abandonner et reconstruire entièrement à l'hydratation.
  defaultSsr: false,
  requestMiddleware: [errorCaptureRequestMiddleware, base44RequestMiddleware],
  functionMiddleware: [errorCaptureFunctionMiddleware, authMiddleware],
}));