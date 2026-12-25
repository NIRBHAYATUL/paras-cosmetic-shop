/**
 * Dukaan ki spelling: "lakmi" -> Lakme, "kajel" -> Kajal, "nyvia" -> Nivea.
 * Sab phone pe, bina internet. Route na ho to bhi kaam karta hai.
 */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097F]+/g, " ")
    .trim();
}

function phonetic(text: string): string {
  return normalize(text)
    .replace(/ph/g, "f")
    .replace(/[vw]/g, "v")
    .replace(/[zj]/g, "j")
    .replace(/q/g, "k")
    .replace(/c(?=[aou])/g, "k")
    .replace(/c(?=[ei])/g, "s")
    .replace(/x/g, "ks")
    .replace(/sh/g, "s")
    .replace(/ch/g, "c")
    .replace(/aa/g, "a")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/y/g, "i")
    .replace(/(.)\1+/g, "$1")
    .replace(/[aeiou]/g, "")
    .replace(/\s+/g, "");
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        prev[j] + 1,
        current[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = current;
  }
  return prev[b.length];
}

function skeleton(text: string): string {
  return normalize(text)
    .replace(/ph/g, "f")
    .replace(/x/g, "ks")
    .replace(/q/g, "k")
    .replace(/c(?=[aou])/g, "k")
    .replace(/c(?=[ei])/g, "s")
    .replace(/[vw]/g, "v")
    .replace(/[zj]/g, "j")
    .replace(/y/g, "i")
    .replace(/sh/g, "s")
    .replace(/[aeiou\s]/g, "")
    .replace(/(.)\1+/g, "$1");
}

export function similarity(query: string, target: string): number {
  const q = normalize(query);
  const t = normalize(target);
  if (!q || !t) return 0;
  if (t === q) return 1;
  if (t.startsWith(q)) return 0.95;
  if (t.includes(q)) return 0.9;
  const distance = levenshtein(q, t);
  const ratio = 1 - distance / Math.max(q.length, t.length);
  const qSkeleton = skeleton(q);
  const tSkeleton = skeleton(t);
  const skeletonRatio =
    qSkeleton.length >= 2 && tSkeleton.length >= 2
      ? (1 - levenshtein(qSkeleton, tSkeleton) / Math.max(qSkeleton.length, tSkeleton.length)) * 0.9
      : 0;
  const qKey = phonetic(q);
  const tKey = phonetic(t);
  const phoneticHit = qKey.length > 1 && tKey.length > 1 && (tKey === qKey || tKey.startsWith(qKey) || tKey.includes(qKey));
  return Math.max(ratio, skeletonRatio, phoneticHit ? 0.84 : 0);
}

export function bestScore(query: string, fields: string[]): number {
  let best = 0;
  for (const field of fields) {
    if (!field) continue;
    const words = normalize(field).split(" ").filter(Boolean);
    best = Math.max(best, similarity(query, field));
    for (const word of words) best = Math.max(best, similarity(query, word));
    if (best >= 1) break;
  }
  return best;
}

export const FUZZY_THRESHOLD = 0.62;
