import { createUniqueId } from "solid-js";

interface BrandLogoProps {
  isPlaying?: boolean;
  size?: number;
}

const WAVE_BARS = [
  { x: 16.5, y: 26, h: 12, delay: "0s", cls: "b1" },
  { x: 23.25, y: 19.5, h: 25, delay: "0.14s", cls: "b2" },
  { x: 30, y: 14, h: 36, delay: "0.28s", cls: "b3" },
  { x: 36.75, y: 21, h: 22, delay: "0.42s", cls: "b4" },
  { x: 43.5, y: 25, h: 14, delay: "0.56s", cls: "b5" },
] as const;

export default function BrandLogo(props: BrandLogoProps) {
  const uid = createUniqueId();
  const size = () => props.size || 40;

  const bgGrad = `ytx-bg-${uid}`;
  const rimGrad = `ytx-rim-${uid}`;
  const waveGrad = `ytx-wave-${uid}`;
  const coralBloom = `ytx-coral-${uid}`;
  const violetBloom = `ytx-violet-${uid}`;
  const sheenGrad = `ytx-sheen-${uid}`;
  const clipId = `ytx-clip-${uid}`;
  const barGlow = `ytx-barglow-${uid}`;

  return (
    <span
      class="ytx-logo-mark"
      classList={{ "is-playing": Boolean(props.isPlaying) }}
      style={{ width: `${size()}px`, height: `${size()}px` }}
      aria-hidden="true"
    >
      {/* Smooth ambient outer halo ring */}
      <span class="ytx-logo-aura" />
      <svg
        viewBox="0 0 64 64"
        width={size()}
        height={size()}
        class="ytx-logo-svg"
        fill="none"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="2" y="2" width="60" height="60" rx="16.5" />
          </clipPath>

          {/* Precision obsidian-slate studio surface */}
          <linearGradient id={bgGrad} x1="6" y1="2" x2="58" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#221e35" />
            <stop offset="48%" stop-color="#12111d" />
            <stop offset="100%" stop-color="#090810" />
          </linearGradient>

          {/* Crisp hairline anodized rim */}
          <linearGradient id={rimGrad} x1="2" y1="2" x2="62" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="rgba(255,255,255,0.42)" />
            <stop offset="35%" stop-color="rgba(255,59,92,0.5)" />
            <stop offset="70%" stop-color="rgba(255,110,97,0.28)" />
            <stop offset="100%" stop-color="rgba(168,85,247,0.58)" />
          </linearGradient>

          {/* Signature coral -> rose -> violet waveform gradient */}
          <linearGradient id={waveGrad} x1="16" y1="48" x2="48" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ff3358" />
            <stop offset="46%" stop-color="#ff6b6b" />
            <stop offset="78%" stop-color="#d946ef" />
            <stop offset="100%" stop-color="#8b5cf6" />
          </linearGradient>

          {/* Dual corner studio lighting blooms */}
          <radialGradient id={coralBloom} cx="14" cy="52" r="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="rgba(255,59,92,0.34)" />
            <stop offset="100%" stop-color="rgba(255,59,92,0)" />
          </radialGradient>
          <radialGradient id={violetBloom} cx="52" cy="12" r="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="rgba(139,92,246,0.36)" />
            <stop offset="100%" stop-color="rgba(139,92,246,0)" />
          </radialGradient>

          {/* Diagonal live glass sheen */}
          <linearGradient id={sheenGrad} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="rgba(255,255,255,0)" />
            <stop offset="50%" stop-color="rgba(255,255,255,0.2)" />
            <stop offset="100%" stop-color="rgba(255,255,255,0)" />
          </linearGradient>

          {/* Subtle crisp glow behind center waveform */}
          <filter id={barGlow} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="1.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Rounded-squircle dark chassis */}
        <rect x="2" y="2" width="60" height="60" rx="16.5" fill={`url(#${bgGrad})`} />

        {/* Ambient interior lighting + live sheen clipped to chassis */}
        <g clip-path={`url(#${clipId})`}>
          <rect class="ytx-logo-bloom" x="2" y="2" width="60" height="60" fill={`url(#${coralBloom})`} />
          <rect class="ytx-logo-bloom bloom-v" x="2" y="2" width="60" height="60" fill={`url(#${violetBloom})`} />

          {/* Subtle micro top highlight bevel */}
          <path
            d="M 18 3 H 46 C 54.3 3 61 9.7 61 18 V 19 C 45 24 19 24 3 19 V 18 C 3 9.7 9.7 3 18 3 Z"
            fill="rgba(255,255,255,0.065)"
          />

          {/* Fine diagonal light sweep animating across the glass */}
          <rect
            class="ytx-logo-sheen"
            x="-28"
            y="-14"
            width="20"
            height="92"
            transform="skewX(-22)"
            fill={`url(#${sheenGrad})`}
          />
        </g>

        {/* Crisp inner studio hairline ring */}
        <rect
          x="2.75"
          y="2.75"
          width="58.5"
          height="58.5"
          rx="15.75"
          stroke={`url(#${rimGrad})`}
          stroke-width="1.35"
        />

        {/* Sculpted 5-bar live acoustic waveform */}
        <g class="ytx-eq-group" filter={`url(#${barGlow})`}>
          {WAVE_BARS.map((bar) => (
            <rect
              class={`ytx-eq-bar ${bar.cls}`}
              x={bar.x}
              y={bar.y}
              width="4.2"
              height={bar.h}
              rx="2.1"
              fill={`url(#${waveGrad})`}
              style={{ "--bd": bar.delay }}
            />
          ))}
        </g>

        {/* Tiny luminous center core highlight for depth */}
        <circle
          class="ytx-eq-core"
          cx="32.1"
          cy="32"
          r="1.35"
          fill="rgba(255,255,255,0.88)"
        />
      </svg>
    </span>
  );
}

const WORDMARK_LETTERS = ["Y", "T", "S", "o", "n", "g", "X"] as const;

interface BrandWordmarkProps {
  isPlaying?: boolean;
  size?: "sm" | "md" | "lg";
  withDot?: boolean;
}

export function BrandWordmark(props: BrandWordmarkProps) {
  return (
    <span
      class="ytx-wordmark"
      classList={{
        "is-playing": Boolean(props.isPlaying),
        "is-sm": props.size === "sm",
        "is-lg": props.size === "lg",
      }}
      aria-label="YTSongX"
    >
      {WORDMARK_LETTERS.map((ch, idx) => (
        <span
          class="ytx-wm-ch"
          classList={{
            "is-accent-x": ch === "X",
            "is-yt": idx < 2,
          }}
          style={{ "--li": String(idx) }}
          aria-hidden="true"
        >
          {ch}
        </span>
      ))}
      {props.withDot && <span class="ytx-ft-dot" aria-hidden="true">.</span>}
    </span>
  );
}
