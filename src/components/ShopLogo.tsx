interface ShopLogoProps {
  size?: number;
  className?: string;
}

/**
 * Paras Cosmetic ka nishaan: cream shopping bag, amber "P" aur amber sparkle
 * deep green (#1f6f5c) rounded square ke andar. Text nahi, isliye 48px aur
 * 104px dono pe saaf padhta hai. Brand hex: #1f6f5c / #f7f2e4 / #d9822b.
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
      role="img"
      aria-label="Paras Cosmetic logo"
    >
      <rect width="64" height="64" rx="15" fill="#1f6f5c" />

      {/* Bag handle */}
      <path
        d="M26 29 v-4 a6 6 0 0 1 12 0 v4"
        fill="none"
        stroke="#f7f2e4"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Bag body */}
      <path
        d="M13 28 h38 a3 3 0 0 1 3 3 v19 a6 6 0 0 1 -6 6 H16 a6 6 0 0 1 -6 -6 V31 a3 3 0 0 1 3 -3 z"
        fill="#f7f2e4"
      />

      {/* "P" stem */}
      <rect x="22.5" y="32" width="7.5" height="19" rx="1.6" fill="#d9822b" />
      {/* "P" bowl */}
      <path
        d="M30 35.5 a7 7 0 0 1 0 14"
        fill="none"
        stroke="#d9822b"
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Sparkle */}
      <path
        d="M47 7 l2.6 5.4 5.4 2.6 -5.4 2.6 -2.6 5.4 -2.6 -5.4 -5.4 -2.6 5.4 -2.6 z"
        fill="#d9822b"
      />
    </svg>
  );
}
