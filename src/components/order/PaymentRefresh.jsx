import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

export default function PaymentRefresh({ processing }) {
  const router = useRouter();
  useEffect(() => {
    if (!processing) return;
    let count = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (++count >= 10) clearInterval(timer);
      router.invalidate();
    }, 15000);
    return () => clearInterval(timer);
  }, [processing, router]);
  return processing ? <div className="space-y-2">
    <p className="aide" role="status">Vérification auprès du prestataire. Si vous avez déjà été débité, ne payez pas une seconde fois.</p>
    <button type="button" className="btn btn-quiet text-sm" onClick={() => router.invalidate()}>Actualiser le suivi</button>
  </div> : null;
}