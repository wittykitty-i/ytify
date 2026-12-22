import { Show } from "solid-js";
import type { CoverStyle, Song } from "../types";

interface TurntableProps {
  song: Song | null;
  isPlaying: boolean;
  isLoading: boolean;
  coverStyle: CoverStyle;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  playbackRate: number;
}

const STROBE_DOTS = Array.from({ length: 48 }, (_, i) => i * (360 / 48));

export default function Turntable(props: TurntableProps) {
  return (
    <div
      class="tt-deck"
      classList={{
        "is-playing": props.isPlaying,
        "is-loading": props.isLoading,
      }}
      role="region"
      aria-label="Vinyl Turntable Player"
    >
      {/* Brushed aluminum corner screws */}
      <span class="tt-screw tl" aria-hidden="true" />
      <span class="tt-screw tr" aria-hidden="true" />
      <span class="tt-screw bl" aria-hidden="true" />
      <span class="tt-screw br" aria-hidden="true" />

      {/* Platter well + strobe ring */}
      <div class="tt-platter-well">
        <div class="tt-strobe-ring" aria-hidden="true">
          {STROBE_DOTS.map((deg) => (
            <span
              class="tt-strobe-dot"
              style={{ transform: `rotate(${deg}deg) translateY(calc(-1 * var(--strobe-r, 47.5cqw)))` }}
            />
          ))}
        </div>

        {/* Spinning vinyl disc */}
        <button
          type="button"
          class="tt-vinyl"
          onClick={() => props.onTogglePlay()}
          aria-label={props.isPlaying ? "Pause playback" : "Start playback"}
          title={props.isPlaying ? "Pause" : "Play"}
        >
          <span class="tt-groove g1" aria-hidden="true" />
          <span class="tt-groove g2" aria-hidden="true" />
          <span class="tt-groove g3" aria-hidden="true" />
          <span class="tt-groove g4" aria-hidden="true" />
          <span class="tt-sheen" aria-hidden="true" />

          {/* Center label with current track artwork */}
          <span class="tt-label">
            <Show
              when={props.song?.image}
              fallback={
                <span class="tt-label-blank">
                  <span class="tt-rpm">33⅓ RPM</span>
                </span>
              }
            >
              <img
                src={props.song!.image}
                alt={props.song!.title}
                referrerPolicy="no-referrer"
                class="tt-label-img"
                classList={{ "is-mono": props.coverStyle === "mono" }}
              />
              <span class="tt-label-rpm">33⅓ RPM</span>
            </Show>
            <span class="tt-spindle" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Left start/stop tactile button */}
      <button
        type="button"
        class="tt-start-btn"
        onClick={() => props.onTogglePlay()}
        aria-label={props.isPlaying ? "Stop turntable" : "Start turntable"}
        title="Start / Stop"
      >
        <span class="tt-start-led" classList={{ on: props.isPlaying }} />
      </button>

      {/* Right side tonearm assembly */}
      <div class="tt-arm-base" aria-hidden="true">
        <div class="tt-gimbal">
          <div class="tt-gimbal-ring" />
          <div class="tt-gimbal-core" />
        </div>
        <div class="tt-tonearm">
          <div class="tt-arm-pipe" />
          <div class="tt-headshell">
            <span class="tt-cartridge-dot" />
          </div>
        </div>
      </div>

      {/* Pitch slider & rotary dial */}
      <div class="tt-pitch-slot" aria-hidden="true">
        <div
          class="tt-pitch-knob"
          style={{
            top: `${Math.max(10, Math.min(82, ((props.playbackRate - 0.5) / 1.5) * 72 + 10))}%`,
          }}
        />
      </div>

      <button
        type="button"
        class="tt-speed-dial"
        onClick={() => props.onCycleSpeed()}
        aria-label={`Playback speed ${props.playbackRate}x`}
        title={`Speed: ${props.playbackRate}x (click to change)`}
      >
        <span class="tt-dial-label">{props.playbackRate}x</span>
      </button>

      <div class="tt-power-switch" aria-hidden="true">
        <span class="tt-switch-mark" classList={{ on: props.isPlaying }} />
      </div>
    </div>
  );
}
