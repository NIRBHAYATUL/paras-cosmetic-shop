import { useState } from "react";
import type { Product } from "../types";
import { CATEGORY_TINT } from "../data/categories";
import { ProductArt } from "./ProductArt";

interface ProductThumbProps {
  product: Product;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: "w-11 h-11 rounded-[10px]",
  md: "w-14 h-14 rounded-[12px]",
  lg: "w-full aspect-[4/3] rounded-[12px]",
};

const ART_SIZE = { sm: 26, md: 34, lg: 64 };

/**
 * Item ki asli photo (dukaandaar ne khud li) ya category ka silhouette halke
 * rang me. Koi stock photo nahi — jo item hai wahi dikhta hai.
 */
export function ProductThumb({ product, size = "md", className = "" }: ProductThumbProps) {
  const [failed, setFailed] = useState(false);
  const tint = CATEGORY_TINT[product.category] ?? CATEGORY_TINT.Other;

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-center justify-center ${SIZES[size]} ${className}`}
      style={{
        backgroundColor: tint.bg,
        boxShadow: "inset 0 0 0 1px rgba(27,18,20,0.04)",
      }}
    >
      {product.photoUrl && !failed ? (
        <img
          src={product.photoUrl}
          alt={product.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover ${size === "lg" ? "scale-105" : "scale-[1.3]"}`}
        />
      ) : (
        <ProductArt
          category={product.category}
        seed={`${product.name} ${product.brand}`}
          size={ART_SIZE[size]}
          color={tint.ink}
          tint="#ffffff"
        />
      )}
    </div>
  );
}
