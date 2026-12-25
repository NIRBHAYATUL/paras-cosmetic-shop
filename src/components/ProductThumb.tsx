import { useState } from "react";
import type { Product } from "../types";
import { CATEGORY_META } from "../data/categories";

interface ProductThumbProps {
  product: Product;
  size?: "sm" | "md" | "lg";
  showDemoTag?: boolean;
}

const SIZE_CLASSES = {
  sm: "w-11 h-11 rounded-xl",
  md: "w-14 h-14 rounded-2xl",
  lg: "w-full aspect-[4/3] rounded-2xl",
};

/**
 * Resilient product thumbnail using custom uploaded photo or generated demo category photo.
 * Falls back cleanly to a warm tinted monogram badge if an image fails to load offline.
 */
export function ProductThumb({ product, size = "md", showDemoTag = false }: ProductThumbProps) {
  const [failed, setFailed] = useState(false);
  const meta = CATEGORY_META[product.category];
  const src = product.photoUrl || meta.image;
  const initials =
    product.badgeHint ||
    product.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("");

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${SIZE_CLASSES[size]}`}
      style={{ backgroundColor: meta.bgTint }}
    >
      {!failed ? (
        <img
          src={src}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center font-display font-bold text-sm"
          style={{ color: meta.accentText }}
        >
          {initials}
        </div>
      )}

      {!product.photoUrl && showDemoTag && (
        <span className="absolute bottom-1 left-1 right-1 text-[9px] leading-none font-medium text-white bg-black/55 px-1.5 py-0.5 rounded text-center truncate">
          Demo photo
        </span>
      )}
    </div>
  );
}
