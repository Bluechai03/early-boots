import type { Outfit } from "@/lib/outfits";

/** A block person from the back, with a bag. They have no face, because the people are made up. */
export function Person({ outfit: { hat, shirt, bag, trousers, skin }, className }: { outfit: Outfit; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 80 130"
      stroke="var(--night)"
      strokeWidth="4"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="8" y="46" width="64" height="40" rx="6" fill={bag} />
      <path d="M22 84H38V114H22ZM42 84H58V114H42Z" fill={trousers} />
      <path d="M18 126V110H40V126ZM40 126V110H62V126Z" fill="#7a4a2a" />
      <rect x="18" y="44" width="44" height="44" rx="5" fill={shirt} />
      <path d="M30 44V88M50 44V88" strokeWidth="5" />
      <rect x="22" y="12" width="36" height="34" rx="6" fill={skin} />
      <path d="M12 22H68V16H58V4H22V16H12Z" fill={hat} />
    </svg>
  );
}
