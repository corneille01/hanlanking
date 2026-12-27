import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";

/** Rafraîchit la page dès qu'une alerte, une commande ou un événement change. */
export default function useLiveMonitor() {
  const router = useRouter();
  useEffect(() => {
    const unsubscribes = ["PaymentAlert", "Order", "PaymentEvent"].map((name) =>
      base44.entities[name].subscribe(() => router.invalidate()),
    );
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [router]);
}