import type { CategoryId } from "../types";

export const CATEGORY_LIST: CategoryId[] = [
  "Cosmetic",
  "Personal",
  "Sabun",
  "Baby",
  "Pooja",
  "Kirana",
  "Chai",
  "Cold drink",
  "Masala",
  "Other",
];

/** Har category ka halka rang — product tile aur monogram isi me baithta hai. */
const NEUTRAL = { bg: "#f6f2f0", ink: "#9a7c80" };

export const CATEGORY_TINT: Record<CategoryId, { bg: string; ink: string }> = {
  Cosmetic: NEUTRAL,
  Personal: NEUTRAL,
  Sabun: NEUTRAL,
  Baby: NEUTRAL,
  Pooja: NEUTRAL,
  Kirana: NEUTRAL,
  Chai: NEUTRAL,
  "Cold drink": NEUTRAL,
  Masala: NEUTRAL,
  Other: NEUTRAL,
};
