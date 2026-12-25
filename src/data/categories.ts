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
  Cosmetic: { bg: "#fbf3f5", ink: "#9a6b76" },
  Personal: { bg: "#f6f3f9", ink: "#7b7290" },
  Sabun: { bg: "#f2f6f4", ink: "#6f8580" },
  Baby: { bg: "#f3f5f8", ink: "#71809a" },
  Pooja: { bg: "#f9f5ec", ink: "#8a7a5c" },
  Kirana: { bg: "#f6f4ef", ink: "#807862" },
  Chai: { bg: "#f8f3ef", ink: "#8a715c" },
  "Cold drink": { bg: "#f6f4ef", ink: "#807862" },
  Masala: { bg: "#f9f2ee", ink: "#95705f" },
  Other: NEUTRAL,
};
