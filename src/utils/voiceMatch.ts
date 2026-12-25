import type { Product } from "../types";
import { bestScore } from "./fuzzy";

/**
 * Mic se aaya Hindi/Hinglish vaakya tod kar dukaan ke item se milata hai.
 * Koi andaza nahi: jo saaf match na ho wo "unknown" me jaata hai, taaki
 * dukaandaar khud sahi item chun sake.
 */

const NUMBER_WORDS: Record<string, number> = {
  ek: 1,
  ik: 1,
  one: 1,
  do: 2,
  two: 2,
  teen: 3,
  three: 3,
  char: 4,
  chaar: 4,
  four: 4,
  panch: 5,
  paanch: 5,
  five: 5,
  chhe: 6,
  chhah: 6,
  che: 6,
  six: 6,
  saat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  ten: 10,
  dedh: 1.5,
  dhai: 2.5,
  dhaai: 2.5,
  aadha: 0.5,
  adha: 0.5,
  half: 0.5,
};

export interface VoiceMatch {
  product: Product;
  quantity: number;
  phrase: string;
}

export interface VoiceUnknown {
  heardText: string;
  quantity: number;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,!?;:()"'“”]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function quantityFromPhrase(phrase: string): number {
  for (const token of tokenize(phrase)) {
    if (/^\d+(\.\d+)?$/.test(token)) {
      const n = Number(token);
      if (n > 0) return n;
    }
    const word = NUMBER_WORDS[token];
    if (word) return word;
  }
  return 1;
}

export function splitPhrases(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.!?;:()"'“”]/g, " ")
    .split(/\s+aur\s+|\s+and\s+|\s+plus\s+|\s+ke\s+sath\s+|,|\+|&/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function scorePhrase(phrase: string, product: Product): number {
  const haystacks = [product.name, product.brand, ...(product.aliases ?? [])]
    .map((value) => (value ?? "").toLowerCase().trim())
    .filter(Boolean);

  let score = 0;
  // Spelling galat ho ("lakmi", "kajel") to bhi sahi item mile — bina internet.
  if (bestScore(phrase, haystacks) >= 0.8) return 40;
  for (const hay of haystacks) {
    if (!hay) continue;
    if (phrase.includes(hay)) {
      score += hay.split(/\s+/).length * 10 + hay.length;
      continue;
    }
    // Poora naam na mile to uske sabse lambe shabd se hisaab karo
    const words = hay.split(/\s+/).filter((w) => w.length >= 4);
    for (const word of words) {
      if (phrase.includes(word)) score += word.length;
    }
  }
  return score;
}

export function parseVoiceOrder(
  text: string,
  products: Product[]
): { matches: VoiceMatch[]; unknown: VoiceUnknown[] } {
  const matches: VoiceMatch[] = [];
  const unknown: VoiceUnknown[] = [];

  for (const phrase of splitPhrases(text)) {
    let best: { product: Product; score: number } | null = null;
    for (const product of products) {
      const score = scorePhrase(phrase, product);
      if (score > 0 && (!best || score > best.score)) {
        best = { product, score };
      }
    }

    const quantity = quantityFromPhrase(phrase);

    if (best) {
      const existing = matches.find((m) => m.product.id === best!.product.id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        matches.push({ product: best.product, quantity, phrase });
      }
    } else {
      unknown.push({ heardText: phrase, quantity });
    }
  }

  return { matches, unknown };
}
