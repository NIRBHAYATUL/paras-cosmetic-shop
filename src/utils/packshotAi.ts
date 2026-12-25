/**
 * Product detection (free-tier vision, server-side key in the Apps Script route).
 * Sirf bounding box + background note maangta hai — image generation nahi.
 * Route na ho / fail ho / timeout ho to null lautata hai, phir local pipeline chalta hai.
 */
import type { Box } from "./packshot";

export const PACKSHOT_ROUTE = ""; // set when the Apps Script action is live

export interface Detection {
  box: Box;
  background: string;
}

export async function detectProduct(file: File, timeoutMs = 8000): Promise<Detection | null> {
  if (!PACKSHOT_ROUTE) return null;
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("read-failed"));
      reader.readAsDataURL(file);
    });
    const imageBase64 = dataUrl.includes(",") ? dataUrl.slice(dataUrl.indexOf(",") + 1) : dataUrl;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetch(PACKSHOT_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ task: "packshot", imageBase64, imageMime: file.type || "image/jpeg" }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!response.ok) return null;
    const json = (await response.json()) as {
      ok?: boolean;
      box?: Box;
      background?: string;
      code?: string;
    };
    if (json.ok === false || !json.box) return null;
    const { x, y, w, h } = json.box;
    if ([x, y, w, h].some((v) => typeof v !== "number" || Number.isNaN(v))) return null;
    return { box: { x, y, w, h }, background: json.background ?? "" };
  } catch {
    return null;
  }
}
