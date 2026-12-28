import { useCallback, useEffect, useState } from "react";

const KEY = "hanlan-reader-hidden";
const EVENT = "hanlan-reader-visibility";

export default function useReaderVisibility() {
  const [hidden, updateHidden] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported("speechSynthesis" in window);
    const read = () => {
      try { updateHidden(window.localStorage.getItem(KEY) === "1"); }
      catch { /* Le réglage reste utilisable sans stockage navigateur. */ }
    };
    const receive = (event) => {
      if (typeof event.detail?.hidden === "boolean") updateHidden(event.detail.hidden);
      else read();
    };
    const onStorage = (event) => { if (event.key === KEY || event.key === null) read(); };
    read();
    window.addEventListener(EVENT, receive);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, receive);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const setHidden = useCallback((next) => {
    updateHidden(next);
    try { window.localStorage.setItem(KEY, next ? "1" : "0"); }
    catch { /* Ne pas bloquer le bouton si le stockage est désactivé. */ }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { hidden: next } }));
  }, []);
  return { hidden, setHidden, supported };
}