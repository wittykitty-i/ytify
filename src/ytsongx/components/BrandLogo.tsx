interface BrandLogoProps {
  isPlaying?: boolean;
  size?: number;
}

export default function BrandLogo(props: BrandLogoProps) {
  const size = () => props.size || 42;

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
        {/* Continuous flowing clef / note ribbon */}
        <path
          class="ytx-clef-stroke"
          pathLength="100"
          d="M 23.5 44 C 23.5 54, 9.5 55.5, 9.5 46.5 C 9.5 39, 18.5 38.5, 23.5 44 L 23.5 22.5 C 23.5 9, 44.5 9, 44.5 23 C 44.5 33.5, 33.5 35.5, 31.2 26"
          stroke="currentColor"
          stroke-width="5.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        {/* Animated shimmer pulse traveling along the clef path while playing */}
        <path
          class="ytx-clef-shimmer"
          pathLength="100"
          d="M 23.5 44 C 23.5 54, 9.5 55.5, 9.5 46.5 C 9.5 39, 18.5 38.5, 23.5 44 L 23.5 22.5 C 23.5 9, 44.5 9, 44.5 23 C 44.5 33.5, 33.5 35.5, 31.2 26"
          stroke="#e6e6e6"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        {/* Inner note-head bulb */}
        <circle
          class="ytx-clef-bulb"
          cx="31.2"
          cy="24.5"
          r="4.5"
          fill="currentColor"
        />

        {/* Left & right floating rhythmic dots */}
        <circle
          class="ytx-clef-dot dot-left"
          cx="11.2"
          cy="23.5"
          r="3.2"
          fill="currentColor"
        />
        <circle
          class="ytx-clef-dot dot-right"
          cx="53.6"
          cy="23.5"
          r="3.2"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}
