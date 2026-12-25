import React from "react";
import ReactMarkdown from "react-markdown";

const FAILED = new Set(["failed", "error"]);
const RUNNING = new Set(["pending", "running", "in_progress"]);

const MARKDOWN = {
  p: ({ children }) => <p className="mb-[var(--s2)] last:mb-0">{children}</p>,
  ul: ({ children }) => (
    <ul className="mb-[var(--s2)] list-disc pl-[var(--s4)] last:mb-0">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-[var(--s2)] list-decimal pl-[var(--s4)] last:mb-0">{children}</ol>
  ),
  a: ({ children, href }) => (
    <a href={href} className="lien">
      {children}
    </a>
  ),
};

/** Une vérification faite par l'assistant, réduite à son état lisible. */
function ToolCall({ toolCall }) {
  const projection = toolCall.display_projection || {};
  const failed =
    FAILED.has(toolCall.status) ||
    /error|failed/i.test(String(toolCall.results || "")) ||
    (() => {
      try {
        return JSON.parse(toolCall.results)?.success === false;
      } catch {
        return false;
      }
    })();
  const running = RUNNING.has(toolCall.status);
  const label = failed
    ? projection.error_label || "La vérification a échoué"
    : running
      ? projection.active_label || "Vérification en cours…"
      : projection.label || "Vérification effectuée";

  return (
    <p
      className={`mt-[var(--s2)] flex items-center gap-[var(--s2)] text-[0.78rem] ${
        failed ? "text-[var(--erreur)]" : "text-[var(--gris)]"
      }`}
    >
      <i
        className={`fa-solid ${
          failed ? "fa-circle-exclamation" : running ? "fa-spinner fa-spin" : "fa-circle-check"
        }`}
        aria-hidden="true"
      />
      {label}
    </p>
  );
}

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";
  if (!message.content && !message.tool_calls?.length) return null;

  return (
    <div className={isUser ? "flex justify-end" : "flex justify-start"}>
      <div
        className={`max-w-[88%] border px-[var(--s3)] py-[var(--s2)] text-[0.95rem] ${
          isUser
            ? "border-[var(--kpete)] bg-[var(--kpete)] text-[var(--sur-kpete)]"
            : "border-[var(--filet)] bg-[var(--surface)]"
        }`}
      >
        {message.content ? (
          isUser ? (
            <p className="whitespace-pre-line">{message.content}</p>
          ) : (
            <ReactMarkdown components={MARKDOWN}>{message.content}</ReactMarkdown>
          )
        ) : null}
        {(message.tool_calls || []).map((toolCall, index) => (
          <ToolCall key={`${toolCall.name}-${index}`} toolCall={toolCall} />
        ))}
      </div>
    </div>
  );
}