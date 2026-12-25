import type { Product, Bill } from "../types";

export function formatRupees(value: number): string {
  const rounded = Math.round(value);
  return `₹${rounded.toLocaleString("en-IN")}`;
}

export function formatRupeesExact(value: number): string {
  if (Number.isInteger(value)) return formatRupees(value);
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}`;
}

export function formatQty(value: number): string {
  if (Number.isInteger(value)) return String(value);
  if (Math.abs(value - Math.floor(value) - 0.5) < 0.01) {
    const whole = Math.floor(value);
    return whole > 0 ? `${whole}.5` : "0.5";
  }
  return value.toFixed(2).replace(/\.?0+$/, "");
}

export function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isSameDay(iso: string, key = todayKey()): boolean {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}` === key;
}

export function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDateShort(isoOrYmd: string): string {
  const d = isoOrYmd.length === 10 ? new Date(`${isoOrYmd}T00:00:00`) : new Date(isoOrYmd);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export type ExpiryStatus = "expired" | "soon" | "ok" | "none";

export function getExpiryStatus(expiryDate?: string): { status: ExpiryStatus; label: string; daysLeft?: number } {
  if (!expiryDate) return { status: "none", label: "" };
  const today = new Date(`${todayKey()}T00:00:00`).getTime();
  const exp = new Date(`${expiryDate}T00:00:00`).getTime();
  if (Number.isNaN(exp)) return { status: "none", label: "" };
  const days = Math.round((exp - today) / (1000 * 60 * 60 * 24));
  if (days < 0) return { status: "expired", label: "Exp ho gaya", daysLeft: days };
  if (days <= 10) return { status: "soon", label: days === 0 ? "Aaj exp" : `${days} din baki`, daysLeft: days };
  if (days <= 30) return { status: "soon", label: `${days} din baki`, daysLeft: days };
  return { status: "ok", label: formatDateShort(expiryDate), daysLeft: days };
}

export function getBilledQtyMap(bills: Bill[], dayKey = todayKey()): Record<string, number> {
  const map: Record<string, number> = {};
  for (const bill of bills) {
    if (!isSameDay(bill.createdAt, dayKey)) continue;
    for (const line of bill.lines) {
      map[line.productId] = (map[line.productId] ?? 0) + line.quantity;
    }
  }
  return map;
}

export function suggestPurchasePrice(salesPrice: number): number {
  return Math.max(1, Math.round(salesPrice * 0.8));
}

export function computeProductMargin(p: Pick<Product, "salesPrice" | "purchasePrice">): number {
  return Math.round((p.salesPrice - p.purchasePrice) * 100) / 100;
}

export function compressImageFile(file: File, maxDim = 768, quality = 0.72): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Photo padhne me dikkat aayi"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Photo sahi format me nahi hai"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Photo compress nahi ho payi"));
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const base64 = dataUrl.split(",")[1] ?? "";
        resolve({ base64, mimeType: "image/jpeg", dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function makeUdhaarMessage(customerName: string, balance: number, shopName: string): string {
  return `Namaste ${customerName} ji, ${shopName} me aapka ${formatRupees(balance)} udhaar baki hai. Jab mauka mile jama kar dijiyega. Dhanyavaad!`;
}
