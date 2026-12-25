import { useState } from "react";
import {
  Baby,
  Box,
  Coffee,
  CupSoda,
  Droplet,
  Droplets,
  Flame,
  Package,
  Palette,
  Sparkles,
} from "lucide-react";
import type { CategoryId, Product } from "../types";
import { CATEGORY_TINT } from "../data/categories";

interface ProductThumbProps {
  product: Product;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const CATEGORY_ICON: Record<CategoryId, typeof Palette> = {
  Cosmetic: Palette,
  Personal: Droplets,
  Sabun: Droplet,
  Baby: Baby,
  Pooja: Sparkles,
  Kirana: Package,
  Chai: Coffee,
  "Cold drink": CupSoda,
  Masala: Flame,
  Other: Box,
};

const SIZES = {
  sm: "w-11 h-11 rounded-[10px]",
  md: "w-14 h-14 rounded-[12px]",
  lg: "w-full aspect-square rounded-[12px]",
};

const ICON_SIZE = { sm: 18, md: 22, lg: 34 };

/**
 * Item ki asli photo (dukaandaar ne khud li) ya category ka nishaan halke rang
 * me. Koi stock photo nahi — jo item hai wahi dikhta hai.
 */
export function ProductThumb({ product, size = "md", className = "" }: ProductThumbProps) {
  const [failed, setFailed] = useState(false);
  const tint = CATEGORY_TINT[product.category] ?? CATEGORY_TINT.Other;
  const Icon = CATEGORY_ICON[product.category] ?? Box;

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-center justify-center ${SIZES[size]} ${className}`}
      style={{
        backgroundColor: tint.bg,
        backgroundImage: `linear-gradient(160deg, ${tint.bg} 0%, #ffffff 92%)`,
        boxShadow: "inset 0 0 0 1px rgba(26,21,24,0.04)",
      }}
    >
      {product.photoUrl && !failed ? (
        <img
          src={product.photoUrl}
          alt={product.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <Icon size={ICON_SIZE[size]} strokeWidth={1.6} style={{ color: tint.ink, opacity: 0.75 }} />
      )}
    </div>
  );
}
