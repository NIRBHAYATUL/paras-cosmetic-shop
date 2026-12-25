import type { CategoryId } from "../types";

/**
 * Item ki photo na ho to category ka saaf silhouette — lipstick, bottle, jar,
 * tube, sachet, cup. Bina photo wale tile ko bhi dukaan jaisa dikhata hai.
 */
type Art = "lipstick" | "bottle" | "jar" | "tube" | "sachet" | "cup" | "box";

const POOL: Record<CategoryId, Art[]> = {
  Cosmetic: ["lipstick", "bottle", "tube", "jar"],
  Personal: ["bottle", "tube", "jar"],
  Sabun: ["tube", "box"],
  Baby: ["bottle", "tube"],
  Pooja: ["jar", "box"],
  Kirana: ["sachet", "box"],
  Chai: ["cup", "sachet"],
  "Cold drink": ["bottle", "cup"],
  Masala: ["jar", "sachet"],
  Other: ["box", "bottle"],
};

const KEYWORDS: Array<[RegExp, Art]> = [
  [/lipstick|lip ?color|matte melt|lip/i, "lipstick"],
  [/mascara|kajal|liner|pencil|eyebrow|eye/i, "tube"],
  [/cream|lotion|moistur|gel|powder|compact|foundation|blush|face wash|facewash/i, "jar"],
  [/perfume|spray|deodorant|shampoo|serum|oil|toner|body wash/i, "bottle"],
  [/soap|sabun|handwash|hand wash/i, "box"],
  [/chai|tea|coffee|cup/i, "cup"],
  [/sachet|pouch|refill|pack/i, "sachet"],
];

function pickArt(category: CategoryId, seed?: string): Art {
  const pool = POOL[category] ?? ["box"];
  if (seed) {
    const hit = KEYWORDS.find(([pattern]) => pattern.test(seed));
    if (hit) return hit[1];
  }
  if (!seed) return pool[0];
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return pool[Math.abs(h) % pool.length];
}

export function ProductArt({
  category,
  size = 48,
  color = "#b7164b",
  tint = "#fce9ef",
  seed,
}: {
  category: CategoryId;
  size?: number;
  color?: string;
  tint?: string;
  seed?: string;
}) {
  const art = pickArt(category, seed);
  const common = { stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {art === "lipstick" && (
        <>
          <rect x="24" y="28" width="16" height="26" rx="4" fill={tint} stroke={color} strokeWidth="2" />
          <path d="M27 28V18l9-7v17" fill={tint} stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 36h16" {...common} />
        </>
      )}
      {art === "bottle" && (
        <>
          <rect x="22" y="24" width="20" height="30" rx="6" fill={tint} stroke={color} strokeWidth="2" />
          <rect x="27" y="12" width="10" height="9" rx="2" fill={tint} stroke={color} strokeWidth="2" />
          <path d="M27 34h10" {...common} />
        </>
      )}
      {art === "jar" && (
        <>
          <path d="M20 30h24v16a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8V30Z" fill={tint} stroke={color} strokeWidth="2" />
          <rect x="18" y="20" width="28" height="10" rx="4" fill={tint} stroke={color} strokeWidth="2" />
          <path d="M27 40h10" {...common} />
        </>
      )}
      {art === "tube" && (
        <>
          <path d="M24 24h16l-3 26a5 5 0 0 1-10 0L24 24Z" fill={tint} stroke={color} strokeWidth="2" />
          <rect x="26" y="14" width="12" height="10" rx="3" fill={tint} stroke={color} strokeWidth="2" />
          <path d="M28 34h8" {...common} />
        </>
      )}
      {art === "sachet" && (
        <>
          <path d="M22 18h20l3 30H19l3-30Z" fill={tint} stroke={color} strokeWidth="2" />
          <path d="M22 26h20" {...common} />
          <path d="M28 36h8" {...common} />
        </>
      )}
      {art === "cup" && (
        <>
          <path d="M20 24h24l-3 20a6 6 0 0 1-6 5h-6a6 6 0 0 1-6-5l-3-20Z" fill={tint} stroke={color} strokeWidth="2" />
          <path d="M44 28h4a5 5 0 0 1 0 10h-3" {...common} />
          <path d="M26 18c2-3 6-3 8 0" {...common} />
        </>
      )}
      {art === "box" && (
        <>
          <rect x="18" y="26" width="28" height="26" rx="5" fill={tint} stroke={color} strokeWidth="2" />
          <path d="M18 36h28" {...common} />
          <path d="M32 26v26" {...common} />
        </>
      )}
    </svg>
  );
}
