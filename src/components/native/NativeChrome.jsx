import { useEffect } from "react";
import { isNativeApp } from "@/lib/nativeApp";

/**
 * Pose un attribut sur <html> uniquement dans l'application installée : c'est
 * lui qui active les règles CSS natives (rebond de défilement, place de la
 * barre d'onglets). Le site dans un navigateur n'est pas modifié.
 */
export function NativeChrome() {
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    document.documentElement.dataset.native = "1";
    return () => {
      delete document.documentElement.dataset.native;
    };
  }, []);

  return null;
}