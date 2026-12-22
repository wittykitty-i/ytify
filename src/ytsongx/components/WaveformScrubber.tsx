import { createMemo, For } from "solid-js";
import { formatTime } from "../types";

interface WaveformScrubberProps {
  songId: string;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onSeek: (seconds: number) => void;
}

const BAR_COUNT = 38;

function generateBars(seedStr: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i++) {
    hash = Math.imul(hash ^ (i + 17), 2654435761);
    const n = ((hash >>> 0) % 100) / 100;
    const envelope = Math.sin((i / (BAR_COUNT - 1)) * Math.PI);
    const height = Math.round(22 + (n * 0.65 + envelope * 0.35) * 76);
    bars.push(height);
  }
  return bars;
}

export default function WaveformScrubber(props: WaveformScrubberProps) {
  let trackRef!: HTMLDivElement;

  const bars = createMemo(() => generateBars(props.songId || "ytsongx-default"));
  const progress = createMemo(() => {
    if (!props.duration || props.duration <= 0) return 0;
    return Math.max(0, Math.min(1, props.currentTime / props.duration));
  });

  function seekFromPointer(clientX: number) {
    if (!trackRef || !props.duration || props.duration <= 0) return;
    const rect = trackRef.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    props.onSeek(ratio * props.duration);
  }

  function handlePointerDown(e: PointerEvent) {
    trackRef.setPointerCapture(e.pointerId);
    seekFromPointer(e.clientX);
  }

  function handlePointerMove(e: PointerEvent) {
    if (e.buttons !== 1) return;
    seekFromPointer(e.clientX);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (!props.duration) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      props.onSeek(Math.min(props.duration, props.currentTime + 5));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      props.onSeek(Math.max(0, props.currentTime - 5));
    }
  }

  return (
    <div class="wf-wrap">
      <span class="wf-time">{formatTime(props.currentTime)}</span>

      <div
        ref={trackRef}
        class="wf-track"
        classList={{ "is-playing": props.isPlaying }}
        role="slider"
        tabIndex={0}
        aria-label="Audio progress"
        aria-valuemin={0}
        aria-valuemax={Math.floor(props.duration || 0)}
        aria-valuenow={Math.floor(props.currentTime || 0)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
      >
        <For each={bars()}>
          {(h, idx) => {
            const filled = () => idx() / BAR_COUNT <= progress();
            return (
              <span
                class="wf-bar"
                classList={{ filled: filled() }}
                style={{
                  height: `${h}%`,
                  "animation-delay": `${(idx() % 7) * 90}ms`,
                }}
              />
            );
          }}
        </For>
      </div>

      <span class="wf-time">{formatTime(props.duration)}</span>
    </div>
  );
}
