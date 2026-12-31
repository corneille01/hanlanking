import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { isNativeApp } from "@/lib/nativeApp";

/**
 * Pose un attribut sur <html> uniquement dans l'application installée : c'est
 * lui qui active les règles CSS natives (rebond de défilement, glissement entre
 * écrans, tailles de texte). Le site dans un navigateur n'est pas modifié.
 */
export function NativeChrome() {
  const router = useRouter();

  useEffect(() => {
    if (!isNativeApp()) return undefined;
    const root = document.documentElement;
    root.dataset.native = "1";
    // Sens du glissement : depuis la gauche quand on revient en arrière.
    const unsubscribe = router.history.subscribe(({ action }) => {
      root.dataset.nav = action?.type === "BACK" ? "back" : "push";
    });
    return () => {
      unsubscribe();
      delete root.dataset.native;
      delete root.dataset.nav;
    };
  }, [router]);

  return null;
}
