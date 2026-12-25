interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Chhote size ke liye saral nishaan — sirf crown + "BB", pink aur gold.
 * Poora artwork 48px pe dhabba lagta hai, isliye icon/favicon me yahi.
 */
export function BrandMark({ size = 48, className = "" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Bahu Beti Cosmetics"
    >
      <rect width="64" height="64" rx="16" fill="#fdf8f6" />
      <rect x="0.6" y="0.6" width="62.8" height="62.8" rx="15.4" stroke="#e8cfc6" strokeWidth="1.2" />

      {/* Crown */}
      <path d="M20 21.5V13.5L26.5 17.5L32 9.5L37.5 17.5L44 13.5V21.5Z" fill="#c08a2e" />
      <circle cx="20" cy="12.2" r="1.9" fill="#b7164b" />
      <circle cx="32" cy="8.4" r="1.9" fill="#b7164b" />
      <circle cx="44" cy="12.2" r="1.9" fill="#b7164b" />

      {/* B (magenta) */}
      <path
        d="M15 26.5V52M15 26.5h6.5a6 6 0 0 1 0 12H15M15 38.5h8a6.5 6.5 0 0 1 0 13.5H15"
        stroke="#b7164b"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* B (gold, thoda peeche) */}
      <path
        d="M35 26.5V52M35 26.5h6a5.5 5.5 0 0 1 0 11H35M35 37.5h7.5a6.5 6.5 0 0 1 0 14.5H35"
        stroke="#c08a2e"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
