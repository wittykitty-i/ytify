import { createUniqueId } from "solid-js";

interface BrandLogoProps {
  isPlaying?: boolean;
  size?: number;
}

export default function BrandLogo(props: BrandLogoProps) {
  const uid = createUniqueId();
  const size = () => props.size || 40;

  const badgeGrad = `ytx-badge-${uid}`;
  const ribbonGrad = `ytx-ribbon-${uid}`;
  const rimGrad = `ytx-rim-${uid}`;
  const glossGrad = `ytx-gloss-${uid}`;
  const glowGrad = `ytx-glow-${uid}`;

  return (
    <span
      class="ytx-logo-mark"
      classList={{ "is-playing": Boolean(props.isPlaying) }}
      style={{ width: `${size()}px`, height: `${size()}px` }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        width={size()}
        height={size()}
        class="ytx-logo-svg"
        fill="none"
      >
        <defs>
          {/* Deep obsidian-indigo studio badge gradient */}
          <linearGradient id={badgeGrad} x1="8" y1="4" x2="56" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#27223d" />
            <stop offset="52%" stop-color="#151324" />
            <stop offset="100%" stop-color="#0d0c16" />
          </linearGradient>

          {/* Signature YTSongX coral-rose to electric violet audio ribbon */}
          <linearGradient id={ribbonGrad} x1="12" y1="48" x2="52" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#ff3b5c" />
            <stop offset="52%" stop-color="#ff6e61" />
            <stop offset="100%" stop-color="#a855f7" />
          </linearGradient>

          {/* Subtle luminous bezel rim */}
          <linearGradient id={rimGrad} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="rgba(255,255,255,0.34)" />
            <stop offset="48%" stop-color="rgba(255,59,92,0.45)" />
            <stop offset="100%" stop-color="rgba(168,85,247,0.5)" />
          </linearGradient>

          {/* Soft glass sheen at top edge */}
          <linearGradient id={glossGrad} x1="32" y1="3" x2="32" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="rgba(255,255,255,0.18)" />
            <stop offset="100%" stop-color="rgba(255,255,255,0)" />
          </linearGradient>

          {/* Ambient inner coral bloom */}
          <radialGradient id={glowGrad} cx="32" cy="34" r="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="rgba(255,59,92,0.28)" />
            <stop offset="60%" stop-color="rgba(168,85,247,0.1)" />
            <stop offset="100%" stop-color="rgba(168,85,247,0)" />
          </radialGradient>
        </defs>

        {/* Subtle expanding sound halo (active when playing) */}
        <rect
          class="ytx-logo-halo"
          x="2"
          y="2"
          width="60"
          height="60"
          rx="18"
          stroke={`url(#${ribbonGrad})`}
          stroke-width="1.6"
        />

        {/* Rounded-squircle studio chassis */}
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="17"
          fill={`url(#${badgeGrad})`}
          stroke={`url(#${rimGrad})`}
          stroke-width="1.4"
        />

        {/* Soft internal color bloom */}
        <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${glowGrad})`} />

        {/* Subtle top glass reflection */}
        <path
          d="M 19 4.5 H 45 C 52.8 4.5 59 10.7 59 18.5 V 22 C 44 27 20 27 5 22 V 18.5 C 5 10.7 11.2 4.5 19 4.5 Z"
          fill={`url(#${glossGrad})`}
        />

        {/* Micro acoustic arcs framing the clef */}
        <path
          class="ytx-clef-wave wave-left"
          d="M 12.5 31.5 C 10.6 28.8 10.6 25.2 12.5 22.5"
          stroke="rgba(255,110,97,0.52)"
          stroke-width="1.8"
          stroke-linecap="round"
        />
        <path
          class="ytx-clef-wave wave-right"
          d="M 51.5 31.5 C 53.4 28.8 53.4 25.2 51.5 22.5"
          stroke="rgba(168,85,247,0.55)"
          stroke-width="1.8"
          stroke-linecap="round"
        />

        {/* Continuous flowing clef / note ribbon */}
        <path
          class="ytx-clef-stroke"
          pathLength="100"
          d="M 26 42.5 C 26 51.5, 13.5 52.5, 13.5 44.5 C 13.5 38, 21.5 37.5, 26 42.5 L 26 23 C 26 11, 44.5 11, 44.5 23.5 C 44.5 33, 34.8 34.5, 32.8 26.2"
          stroke={`url(#${ribbonGrad})`}
          stroke-width="4.9"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        {/* Animated white shimmer pulse flowing along the ribbon while playing */}
        <path
          class="ytx-clef-shimmer"
          pathLength="100"
          d="M 26 42.5 C 26 51.5, 13.5 52.5, 13.5 44.5 C 13.5 38, 21.5 37.5, 26 42.5 L 26 23 C 26 11, 44.5 11, 44.5 23.5 C 44.5 33, 34.8 34.5, 32.8 26.2"
          stroke="#ffffff"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        {/* Glowing inner note-head bulb */}
        <circle
          class="ytx-clef-bulb"
          cx="32.8"
          cy="25"
          r="4.2"
          fill="#ffffff"
        />

        {/* Flanking rhythmic equalizer dots */}
        <circle
          class="ytx-clef-dot dot-left"
          cx="17.5"
          cy="24.5"
          r="2.6"
          fill="#ff6e61"
        />
        <circle
          class="ytx-clef-dot dot-right"
          cx="49.2"
          cy="27"
          r="2.4"
          fill="#c084fc"
        />
      </svg>
    </span>
  );
}
