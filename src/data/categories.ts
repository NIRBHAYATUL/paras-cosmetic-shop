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
export const CATEGORY_TINT: Record<CategoryId, { bg: string; ink: string }> = {
  Cosmetic: { bg: "#fbe9ef", ink: "#a63a5e" },
  Personal: { bg: "#f7edf6", ink: "#7d4a76" },
  Sabun: { bg: "#eaf2f0", ink: "#2f6f60" },
  Baby: { bg: "#fdf3e6", ink: "#a2712f" },
  Pooja: { bg: "#fbf0e2", ink: "#a06a2a" },
  Kirana: { bg: "#f6f0e4", ink: "#8a6a3a" },
  Chai: { bg: "#f8ece2", ink: "#95603c" },
  "Cold drink": { bg: "#eaf1f6", ink: "#3f6b85" },
  Masala: { bg: "#f9eee0", ink: "#a2662c" },
  Other: { bg: "#f2eeea", ink: "#6e6266" },
};
