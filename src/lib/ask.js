/**
 * Remplace window.prompt / confirm / alert par le <dialog> natif, aux couleurs du site.
 * Résout : le texte saisi ou true si validé, null si annulé.
 */
export function ask(message, { input = false, confirm = "Valider", cancel = "Annuler" } = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "card m-auto w-[min(92vw,420px)] p-[var(--s5)] text-[var(--charbon)] backdrop:bg-[var(--voile)]";
    const form = document.createElement("form");
    form.method = "dialog";
    form.className = "space-y-3";
    const label = document.createElement("label");
    label.className = "label block";
    label.textContent = message;
    const field = input ? Object.assign(document.createElement("input"), { className: "field mt-2", required: true }) : null;
    if (field) label.append(field);
    const actions = document.createElement("div");
    actions.className = "flex justify-end gap-2";
    if (cancel) {
      const no = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-quiet", textContent: cancel });
      no.onclick = () => dialog.close("");
      actions.append(no);
    }
    actions.append(Object.assign(document.createElement("button"), { className: "btn btn-primary", value: "ok", textContent: confirm }));
    form.append(label, actions);
    dialog.append(form);
    dialog.addEventListener("close", () => {
      const ok = dialog.returnValue === "ok";
      dialog.remove();
      resolve(ok ? (field ? field.value.trim() : true) : null);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
