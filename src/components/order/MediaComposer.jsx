import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";

const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

/**
 * Envoi d'un message vocal (micro) ou d'une courte vidéo.
 * Le fichier est stocké en privé : seul un lien signé temporaire permet la lecture.
 */
export function MediaComposer({ onSend, disabled }) {
  const [supported, setSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const secondsRef = useRef(0);
  const discardRef = useRef(false);
  const videoRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setSupported(
      typeof window !== "undefined" &&
        typeof window.MediaRecorder === "function" &&
        Boolean(navigator.mediaDevices?.getUserMedia),
    );
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
      const stream = recorderRef.current?.stream;
      (stream?.getTracks?.() || []).forEach((track) => track.stop());
    },
    [],
  );

  const tick = () => {
    secondsRef.current += 1;
    setSeconds(secondsRef.current);
  };

  const start = async () => {
    setError("");
    discardRef.current = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data?.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);
        const duration = secondsRef.current;
        if (discardRef.current) return;
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 1200 || duration < 1) {
          setError("Enregistrement trop court : maintenez le micro plus longtemps.");
          return;
        }
        setBusy(true);
        try {
          const file = new File([blob], `vocal-${Date.now()}.webm`, {
            type: blob.type || "audio/webm",
          });
          const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
          await onSend({ media_uri: file_uri, media_kind: "audio", media_seconds: duration });
        } catch (caught) {
          setError(caught?.message || "Le message vocal n'a pas pu être envoyé.");
        } finally {
          setBusy(false);
        }
      };
      recorder.start();
      recorderRef.current = recorder;
      secondsRef.current = 0;
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(tick, 1000);
    } catch {
      setError("Micro indisponible : autorisez l'accès au microphone.");
    }
  };

  const stop = (discard = false) => {
    discardRef.current = discard;
    if (timerRef.current) clearInterval(timerRef.current);
    recorderRef.current?.stop();
    if (discard) setRecording(false);
  };

  const sendFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_VIDEO_BYTES) {
      setError("Fichier trop lourd : 20 Mo maximum.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      await onSend({
        media_uri: file_uri,
        media_kind: "file",
        media_name: file.name,
        media_seconds: 0,
      });
    } catch (caught) {
      setError(caught?.message || "Le fichier n'a pas pu être envoyé.");
    } finally {
      setBusy(false);
    }
  };

  const sendVideo = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_VIDEO_BYTES) {
      setError("Vidéo trop lourde : 20 Mo maximum.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      await onSend({ media_uri: file_uri, media_kind: "video", media_seconds: 0 });
    } catch (caught) {
      setError(caught?.message || "La vidéo n'a pas pu être envoyée.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-[var(--s2)] flex flex-wrap items-center gap-[var(--s2)]">
      {recording ? (
        <>
          <span className="inline-flex items-center gap-[var(--s2)] text-[0.9rem] font-bold text-[var(--kpete)]">
            <span className="braise" aria-hidden="true" />
            Enregistrement · {seconds} s
          </span>
          <button type="button" className="btn btn-primary h-[40px] px-[var(--s3)] text-[0.85rem]" onClick={() => stop(false)}>
            Envoyer
          </button>
          <button type="button" className="btn btn-quiet h-[40px] px-[var(--s3)] text-[0.85rem]" onClick={() => stop(true)}>
            Annuler
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className="btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]"
            onClick={start}
            disabled={disabled || busy || !supported}
            title={supported ? "Enregistrer un message vocal" : "Micro non disponible sur cet appareil"}
          >
            <i className="fa-solid fa-microphone" aria-hidden="true" />
            Vocal
          </button>
          <button
            type="button"
            className="btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]"
            onClick={() => videoRef.current?.click()}
            disabled={disabled || busy}
          >
            <i className="fa-solid fa-video" aria-hidden="true" />
            Vidéo
          </button>
          <button
            type="button"
            className="btn btn-outline h-[40px] px-[var(--s3)] text-[0.85rem]"
            onClick={() => fileRef.current?.click()}
            disabled={disabled || busy}
          >
            <i className="fa-solid fa-paperclip" aria-hidden="true" />
            Fichier
          </button>
          <input
            ref={videoRef}
            type="file"
            accept="video/*"
            capture="environment"
            className="hidden"
            onChange={sendVideo}
            tabIndex={-1}
            aria-hidden="true"
          />
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={sendFile}
            tabIndex={-1}
            aria-hidden="true"
          />
          {busy ? <span className="text-[0.85rem] text-[var(--gris)]">Envoi en cours…</span> : null}
        </>
      )}
      {error ? (
        <p className="w-full text-[0.85rem] text-[var(--erreur)]" role="status">
          {error}
        </p>
      ) : null}
    </div>
  );
}