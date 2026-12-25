import { useEffect, useRef, useState } from "react";
import type { Translate } from "../i18n";

/**
 * Andar hi camera — WebView/picker "capture" ko ignore kare tab bhi
 * Camera button seedha camera kholta hai. Na chale to null deta hai aur
 * caller purane capture-input par gir jaata hai.
 */
export function CameraSheet({
  open,
  t,
  onClose,
  onCapture,
  onFallback,
}: {
  open: boolean;
  t: Translate;
  onClose: () => void;
  onCapture: (file: File) => void;
  onFallback?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setError(null);
      } catch {
        setError(t("cameraUnavailable"));
      }
    }
    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [open, t]);

  if (!open) return null;

  function shoot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        onCapture(new File([blob], "camera.jpg", { type: "image/jpeg" }));
        onClose();
      },
      "image/jpeg",
      0.92
    );
  }

  return (
    <div className="fixed inset-0 z-[70] bg-black flex flex-col">
      <div className="flex items-center justify-between px-4 pt-safe pb-3">
        <button
          type="button"
          onClick={onClose}
          className="tap min-h-[44px] px-4 rounded-full bg-white/15 text-white text-[14px] font-semibold"
        >
          {t("cancel")}
        </button>
        <p className="text-white/80 text-[12.5px] font-medium text-center px-2">{t("photoGuide")}</p>
        <span className="w-[70px]" />
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" />
        <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-white/45" />
        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="text-white text-[14px] font-semibold">{error}</p>
            {onFallback ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFallback();
                }}
                className="tap min-h-[44px] px-5 rounded-full bg-white text-ink text-[14px] font-bold"
              >
                {t("gallery")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-center py-5 pb-safe">
        <button
          type="button"
          onClick={shoot}
          disabled={!!error}
          className="tap w-[72px] h-[72px] rounded-full bg-white border-[5px] border-white/40 disabled:opacity-40"
          aria-label={t("camera")}
        />
      </div>
    </div>
  );
}
