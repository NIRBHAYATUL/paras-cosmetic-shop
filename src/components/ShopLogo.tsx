interface ShopLogoProps {
  size?: number;
  className?: string;
}

/**
 * Brand logo: Cream shop front with amber awning inside a deep green (#1f6f5c) rounded square.
 * Crafted to remain sharp and readable at 48px and smaller.
 */
export function ShopLogo({ size = 48, className = "" }: ShopLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Dukaan app logo"
    >
      {/* Deep green rounded square base */}
      <rect width="64" height="64" rx="16" fill="#1f6f5c" />

      {/* Cream shop body */}
      <rect x="14" y="28" width="36" height="22" rx="3" fill="#faf6ee" />

      {/* Doorway & counter window */}
      <rect x="20" y="34" width="11" height="16" rx="2" fill="#1f6f5c" />
      <rect x="35" y="34" width="10" height="9" rx="1.8" fill="#d97706" opacity="0.28" />
      <rect x="35" y="34" width="10" height="9" rx="1.8" stroke="#1f6f5c" strokeWidth="1.8" />
      {/* Door handle */}
      <circle cx="28" cy="42.5" r="1.3" fill="#f59e0b" />

      {/* Ground step */}
      <rect x="11" y="49" width="42" height="3.5" rx="1.75" fill="#e5d9c3" />

      {/* Amber awning roof */}
      <path d="M10 25L15 14H49L54 25H10Z" fill="#f59e0b" />
      {/* Cream awning stripes for village shop charm */}
      <path d="M21 25L23.5 14H28L27 25H21Z" fill="#faf6ee" opacity="0.88" />
      <path d="M36 25L35 14H39.5L42 25H36Z" fill="#faf6ee" opacity="0.88" />

      {/* Scalloped awning valance */}
      <path
        d="M10 25H21C21 28.0376 18.5376 30.5 15.5 30.5C12.4624 30.5 10 28.0376 10 25Z"
        fill="#d97706"
      />
      <path
        d="M21 25H32C32 28.0376 29.5376 30.5 26.5 30.5C23.4624 30.5 21 28.0376 21 25Z"
        fill="#faf6ee"
      />
      <path
        d="M32 25H43C43 28.0376 40.5376 30.5 37.5 30.5C34.4624 30.5 32 28.0376 32 25Z"
        fill="#d97706"
      />
      <path
        d="M43 25H54C54 28.0376 51.5376 30.5 48.5 30.5C45.4624 30.5 43 28.0376 43 25Z"
        fill="#faf6ee"
      />
    </svg>
  );
}
