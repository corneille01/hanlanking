import { Breadcrumbs } from "@/components/Breadcrumbs";
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import QRCode from "qrcode";
import { listPosters } from "@/lib/server-fns-pickup";

export const Route = createFileRoute("/_authed/affiches")({
  loader: () => listPosters(),
  head: () => ({ meta: [{ title: "QR codes de retrait" }, { name: "robots", content: "noindex" }] }),
  component: PostersPage,
});

function Poster({ vendor }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    QRCode.toDataURL(`${window.location.origin}/retrait/${vendor.id}?s=${vendor.s}`, { width: 600, margin: 2 }).then(setSrc);
  }, [vendor.id, vendor.s]);
  return (
    <figure className="card p-[var(--s4)] text-center">
      {src ? <img src={src} alt={`QR code de retrait de ${vendor.name}`} className="mx-auto w-full max-w-[280px]" /> : null}
      <figcaption className="font-bold">{vendor.name} · {vendor.commune}<br />Client ou livreur : scannez avec votre téléphone pour retirer la commande</figcaption>
      {src ? <a className="btn btn-outline mt-2" href={src} download={`qr-retrait-${vendor.id}.png`}>Télécharger</a> : null}
    </figure>
  );
}

function PostersPage() {
  const vendors = Route.useLoaderData();
  return (
    <div className="mx-auto w-full max-w-[900px] p-[var(--s4)]">
      <Breadcrumbs items={[{"label": "QR codes de retrait"}]} />
      <h1 className="font-titre text-[1.6rem]">QR codes de retrait</h1>
      <p>À imprimer et afficher au point de vente. Le professionnel n'a rien à scanner.</p>
      {vendors.length ? null : <p>Aucun point de vente rattaché à ce compte.</p>}
      <div className="mt-[var(--s4)] grid gap-[var(--s4)] sm:grid-cols-2">
        {vendors.map((vendor) => <Poster key={vendor.id} vendor={vendor} />)}
      </div>
    </div>
  );
}
