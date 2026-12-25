import type { CategoryId } from "../types";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortHint: string;
  image: string;
  bgTint: string;
  accentText: string;
  dotColor: string;
}

export const CATEGORY_LIST: CategoryId[] = [
  "Kirana",
  "Chai",
  "Cold drink",
  "Masala",
  "Sabun",
  "Personal",
  "Baby",
  "Pooja",
  "Cosmetic",
  "Other",
];

// Six generated demo product photographs mapped cleanly across the 10 categories
const IMG_KIRANA = "/src/assets/images/cat_kirana_staples_1798169694276.jpg";
const IMG_CHAI = "/src/assets/images/cat_chai_snacks_1798169694792.jpg";
const IMG_MASALA = "/src/assets/images/cat_masala_oil_1798169695351.jpg";
const IMG_SABUN = "/src/assets/images/cat_sabun_cleaning_1798169694805.jpg";
const IMG_PERSONAL = "/src/assets/images/cat_personal_baby_1798169695690.jpg";
const IMG_COSMETIC = "/src/assets/images/cat_cosmetic_pooja_1798169695865.jpg";

export const CATEGORY_META: Record<CategoryId, CategoryMeta> = {
  Kirana: {
    id: "Kirana",
    label: "Kirana",
    shortHint: "Atta, chawal, dal, cheeni",
    image: IMG_KIRANA,
    bgTint: "#f3ecdc",
    accentText: "#7c4a15",
    dotColor: "#b45309",
  },
  Chai: {
    id: "Chai",
    label: "Chai",
    shortHint: "Chai, biscuit, namkeen, chips",
    image: IMG_CHAI,
    bgTint: "#faebd9",
    accentText: "#9a3412",
    dotColor: "#c2410c",
  },
  "Cold drink": {
    id: "Cold drink",
    label: "Cold drink",
    shortHint: "Thanda, juice, paani",
    image: IMG_CHAI,
    bgTint: "#e3f2ee",
    accentText: "#1f6f5c",
    dotColor: "#1f6f5c",
  },
  Masala: {
    id: "Masala",
    label: "Masala",
    shortHint: "Haldi, mirch, jeera, tel",
    image: IMG_MASALA,
    bgTint: "#fbf0d5",
    accentText: "#92400e",
    dotColor: "#d97706",
  },
  Sabun: {
    id: "Sabun",
    label: "Sabun",
    shortHint: "Sabun, surf, phenyl, safai",
    image: IMG_SABUN,
    bgTint: "#e5eff5",
    accentText: "#1e4e68",
    dotColor: "#2563eb",
  },
  Personal: {
    id: "Personal",
    label: "Personal",
    shortHint: "Paste, shampoo, tel, pad",
    image: IMG_PERSONAL,
    bgTint: "#e9f2ee",
    accentText: "#1a5c4c",
    dotColor: "#0f766e",
  },
  Baby: {
    id: "Baby",
    label: "Baby",
    shortHint: "Diaper, powder, lotion",
    image: IMG_PERSONAL,
    bgTint: "#f7ebe9",
    accentText: "#8a3e38",
    dotColor: "#be123c",
  },
  Pooja: {
    id: "Pooja",
    label: "Pooja",
    shortHint: "Agarbatti, maachis, diya",
    image: IMG_COSMETIC,
    bgTint: "#faeed8",
    accentText: "#9a4d09",
    dotColor: "#ea580c",
  },
  Cosmetic: {
    id: "Cosmetic",
    label: "Cosmetic",
    shortHint: "Cream, bindi, kajal, chudi",
    image: IMG_COSMETIC,
    bgTint: "#f6e8ee",
    accentText: "#88294f",
    dotColor: "#be185d",
  },
  Other: {
    id: "Other",
    label: "Other",
    shortHint: "Copy, pen, cell, bulb",
    image: IMG_SABUN,
    bgTint: "#ecefe9",
    accentText: "#3f4f46",
    dotColor: "#4b5563",
  },
};
