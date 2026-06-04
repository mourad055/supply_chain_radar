import { cn } from "@/lib/utils"

interface ScrLogoProps {
  size?: number
  showWordmark?: boolean
  wordmarkClassName?: string
  className?: string
}

/** Logo radar Supply Chain Radar — emerald + points logistiques. */
export function ScrLogo({
  size = 40,
  showWordmark = false,
  wordmarkClassName,
  className,
}: ScrLogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Supply Chain Radar"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id="scr-logo-bg"
            x1="4"
            y1="4"
            x2="60"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#10B981" />
            <stop offset="1" stopColor="#047857" />
          </linearGradient>
          <linearGradient
            id="scr-logo-sweep"
            x1="32"
            y1="8"
            x2="48"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#A7F3D0" stopOpacity="0.9" />
            <stop offset="1" stopColor="#A7F3D0" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#scr-logo-bg)" />
        <g
          stroke="#ECFDF5"
          strokeWidth="1.5"
          fill="none"
          opacity="0.5"
        >
          <circle cx="32" cy="32" r="10" />
          <circle cx="32" cy="32" r="18" />
          <circle cx="32" cy="32" r="26" />
        </g>
        <path
          d="M32 32 L32 6 A26 26 0 0 1 54 20 Z"
          fill="url(#scr-logo-sweep)"
          opacity="0.55"
        />
        <circle cx="32" cy="32" r="4" fill="#ECFDF5" />
        <circle cx="46" cy="28" r="2.5" fill="#22D3EE" />
        <circle cx="24" cy="38" r="2" fill="#F59E0B" />
        <circle cx="38" cy="42" r="2" fill="#6EE7B7" />
        <circle cx="20" cy="24" r="1.8" fill="#ECFDF5" />
      </svg>
      {showWordmark ? (
        <div className={cn("min-w-0", wordmarkClassName)}>
          <p className="truncate text-sm font-semibold leading-tight text-gray-900 dark:text-white">
            Supply Chain Radar
          </p>
          <p className="truncate text-[10px] font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Supervision logistique
          </p>
        </div>
      ) : null}
    </div>
  )
}
