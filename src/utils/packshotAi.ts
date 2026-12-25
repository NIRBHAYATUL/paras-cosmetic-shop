/**
 * Free-tier Apps Script route: product box, item match, voice fix, identify.
 * Key server side hai. Route fail / QUOTA / timeout -> null, app local mode me chalti hai.
 */
import type { Box } from "./packshot";

export const AI_ROUTE =
  "https://script.google.com/macros/s/AKfycbyhdzPeNdkO9IQAgWizBzpAoGN3VUjoEQiqsNQWtTiuX5ZrI0pBebt6BziX3LlUcFp7/exec";

const TEXT_TIMEOUT = 15000;
const VISION_TIMEOUT = 40000;

let quotaBlockedUntil = 0;

function quotaBlocked(): boolean {
  return Date.now() < quotaBlockedUntil;
}

function noteQuota(code: string | undefined) {
  if (code === "QUOTA" || code === "NO_MODEL") {
    quotaBlockedUntil = Date.now() + 10 * 60 * 1000;
  }
}

async function callRoute<T>(payload: Record<string, unknown>, timeoutMs: number): Promise<T | null> {
  if (quotaBlocked()) return null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetch(AI_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!response.ok) return null;
    const json = (await response.json()) as Record<string, unknown>;
    noteQuota(typeof json.code === "string" ? json.code : undefined);
    return json as T;
  } catch {
    return null;
  }
}

function fileToBase64(file: File): Promise<{ base64: string; mime: string } | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.includes(",") ? dataUrl.slice(dataUrl.indexOf(",") + 1) : dataUrl;
      resolve(base64 ? { base64, mime: file.type || "image/jpeg" } : null);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export interface Detection {
  box: Box;
  background: string;
}

function normalizeBox(raw: Record<string, unknown>, width: number, height: number): Box | null {
  const box = raw.box as Record<string, number> | undefined;
  if (!box) return null;
  const { x, y, w, h } = box;
  if ([x, y, w, h].some((v) => typeof v !== "number" || Number.isNaN(v))) return null;
  if (x <= 1 && y <= 1 && w <= 1 && h <= 1) return { x, y, w, h };
  // Route ne pixels bheje hain — normalize kar lete hain.
  if (!width || !height) return null;
  return { x: x / width, y: y / height, w: w / width, h: h / height };
}

export async function detectProduct(file: File): Promise<Detection | null> {
  const image = await fileToBase64(file);
  if (!image) return null;
  const dims = await new Promise<{ w: number; h: number }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 0, h: 0 });
    img.src = URL.createObjectURL(file);
  });
  const json = await callRoute<Record<string, unknown>>(
    { task: "packshot", imageBase64: image.base64, imageMime: image.mime },
    VISION_TIMEOUT
  );
  if (!json) return null;
  if (json.ok === true) {
    const box = normalizeBox(json, dims.w, dims.h);
    return box ? { box, background: String(json.background ?? "") } : null;
  }
  // Route kabhi box ko "raw" string me pixels ke saath bhejta hai — use bhi le lete hain.
  if (typeof json.raw === "string") {
    try {
      const raw = JSON.parse(json.raw) as Record<string, unknown>;
      const box = normalizeBox(raw, dims.w, dims.h);
      if (box) return { box, background: String(raw.background ?? "") };
    } catch {
      return null;
    }
  }
  return null;
}

export interface ItemRef {
  id: string;
  brand: string;
  name: string;
  size?: string;
}

export interface ItemMatch {
  itemId: string;
  confidence: number;
  heard: string;
}

export async function matchItem(text: string, items: ItemRef[]): Promise<ItemMatch | null> {
  if (!text.trim() || items.length === 0) return null;
  const json = await callRoute<Record<string, unknown>>(
    { task: "match-item", text, items: items.slice(0, 40) },
    TEXT_TIMEOUT
  );
  if (!json || json.ok !== true) return null;
  const itemId = typeof json.itemId === "string" ? json.itemId : "";
  const confidence = typeof json.confidence === "number" ? json.confidence : 0;
  if (!itemId || confidence < 0.5) return null;
  return { itemId, confidence, heard: String(json.heard ?? text) };
}

export async function fixVoice(text: string): Promise<string | null> {
  if (!text.trim()) return null;
  const json = await callRoute<Record<string, unknown>>({ task: "fix-voice", text }, TEXT_TIMEOUT);
  if (!json || json.ok !== true) return null;
  const fixed = typeof json.text === "string" ? json.text.trim() : "";
  return fixed || null;
}

export interface IdentifiedItem {
  name: string;
  brand: string;
  category: string;
  confidence: number;
}

export async function identifyItem(file: File): Promise<IdentifiedItem | null> {
  const image = await fileToBase64(file);
  if (!image) return null;
  const json = await callRoute<Record<string, unknown>>(
    { task: "identify-item", imageBase64: image.base64, imageMime: image.mime },
    VISION_TIMEOUT
  );
  if (!json || json.ok !== true) return null;
  const confidence = typeof json.confidence === "number" ? json.confidence : 0;
  const name = typeof json.name === "string" ? json.name.trim() : "";
  if (!name || confidence < 0.45) return null;
  return {
    name,
    brand: typeof json.brand === "string" ? json.brand.trim() : "",
    category: typeof json.category === "string" ? json.category : "Other",
    confidence,
  };
}
