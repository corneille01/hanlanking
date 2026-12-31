import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { deleteVendor } from "@/lib/server-fns-vendor-delete";
import { ask } from "@/lib/ask";

export function DeleteVendorButton({ vendor }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!(await ask(`Supprimer définitivement « ${vendor.name} » et sa carte ?`, { confirm: "Supprimer" }))) return;
    setBusy(true);
    try {
      await deleteVendor({ data: { vendor_id: vendor.id } });
      await router.invalidate();
    } catch (caught) {
      await ask(caught.message, { confirm: "Fermer", cancel: "" });
    }
    setBusy(false);
  }

  return (
    <button type="button" className="btn btn-outline text-[var(--erreur)]" disabled={busy} onClick={remove}>
      Supprimer ce point de vente
    </button>
  );
}
