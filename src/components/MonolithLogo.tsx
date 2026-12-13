"use client";

export function MonolithLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="ArchSim Studio Logo"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="monolithBg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id="monolithArch" x1="32" y1="14" x2="32" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#A1A1AA" />
        </linearGradient>
        <linearGradient id="monolithCore" x1="27" y1="36" x2="37" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="15" fill="url(#monolithBg)" />
      <rect
        x="4.75"
        y="4.75"
        width="54.5"
        height="54.5"
        rx="14.25"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />
      <path d="M32 14.5L16.5 47.5H23.2L32 28.4L40.8 47.5H47.5L32 14.5Z" fill="url(#monolithArch)" />
      <path d="M32 36.2L36.2 42L32 47.8L27.8 42L32 36.2Z" fill="url(#monolithCore)" />
    </svg>
  );
}
