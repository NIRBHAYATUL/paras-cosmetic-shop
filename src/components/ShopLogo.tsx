import logoUrl from "../assets/logo.jpg";

interface ShopLogoProps {
  size?: number;
  className?: string;
}

/**
 * Dukaan ka asli nishaan (pink/gold, crown + BB + wordmark). Bade size pe
 * splash, header aur settings me yahi lagta hai.
 */
export function ShopLogo({ size = 44, className = "" }: ShopLogoProps) {
  return (
    <img
      src={logoUrl}
      width={size}
      height={size}
      alt="Bahu Beti Cosmetics"
      className={`rounded-full object-cover ring-1 ring-[#f3e0d8] shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
