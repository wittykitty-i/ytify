import { Show } from "solid-js";
import { formatTime, type RepeatMode, type Song } from "../types";

interface PlayerBarProps {
  song: Song | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackRate: number;
  isFav: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolume: (v: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onCycleSpeed: () => void;
  onToggleFav: () => void;
  onAddToPlaylist: () => void;
}

export default function PlayerBar(props: PlayerBarProps) {
  const maxDuration = () => Math.max(0, props.duration || props.song?.duration || 0);
  const progress = () => {
    const d = maxDuration();
    if (d <= 0) return 0;
    return Math.max(0, Math.min(100, (props.currentTime / d) * 100));
  };

  function handleSeekInput(e: Event) {
    const val = parseFloat((e.currentTarget as HTMLInputElement).value);
    if (Number.isFinite(val)) props.onSeek(val);
  }

  return (
    <div class="ytx-dock" role="region" aria-label="Audio playback controls">
      <div class="ytx-dock-row">
        {/* Left mini action cluster */}
        <div class="ytx-dock-group ytx-dock-left">
          <div class="ytx-dock-pillbox">
            <button
              type="button"
              class="ytx-dock-icon"
              classList={{ "is-accent": props.isFav }}
              aria-label={props.isFav ? "Remove favorite" : "Save favorite"}
              title={props.isFav ? "Favorited" : "Favorite"}
              onClick={() => props.onToggleFav()}
            >
              <i class={props.isFav ? "ri-heart-fill" : "ri-heart-line"} />
            </button>
            <button
              type="button"
              class="ytx-dock-icon"
              aria-label="Add to playlist"
              title="Add to playlist"
              onClick={() => props.onAddToPlaylist()}
            >
              <i class="ri-play-list-add-fill" />
            </button>
            <button
              type="button"
              class="ytx-dock-icon"
              classList={{ "is-active": props.playbackRate !== 1 }}
              aria-label={`Speed ${props.playbackRate}x`}
              title={`Playback speed: ${props.playbackRate}x`}
              onClick={() => props.onCycleSpeed()}
            >
              <span class="ytx-speed-txt">{props.playbackRate}x</span>
            </button>
          </div>
        </div>

        {/* Center primary transport */}
        <div class="ytx-dock-group ytx-dock-center">
          <button
            type="button"
            class="ytx-dock-icon"
            classList={{ "is-accent": props.repeat !== "off" }}
            aria-label={`Repeat: ${props.repeat}`}
            title={`Repeat: ${props.repeat}`}
            onClick={() => props.onCycleRepeat()}
          >
            <i class="ri-repeat-fill" />
          </button>

          <button
            type="button"
            class="ytx-dock-icon ytx-dock-skip"
            aria-label="Previous track"
            title="Previous"
            onClick={() => props.onPrev()}
          >
            <i class="ri-skip-back-fill" />
          </button>

          <button
            type="button"
            class="ytx-dock-play"
            aria-label={props.isPlaying ? "Pause" : "Play"}
            onClick={() => props.onTogglePlay()}
          >
            <Show
              when={!props.isLoading}
              fallback={<i class="ri-loader-3-line ytx-spin" />}
            >
              <Show
                when={props.isPlaying}
                fallback={
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                    <polygon points="7,4 20,12 7,20" />
                  </svg>
                }
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <rect x="6" y="4" width="4.5" height="16" rx="1.2" />
                  <rect x="13.5" y="4" width="4.5" height="16" rx="1.2" />
                </svg>
              </Show>
            </Show>
          </button>

          <button
            type="button"
            class="ytx-dock-icon ytx-dock-skip"
            aria-label="Next track"
            title="Next"
            onClick={() => props.onNext()}
          >
            <i class="ri-skip-forward-fill" />
          </button>

          <button
            type="button"
            class="ytx-dock-icon"
            classList={{ "is-accent": props.shuffle }}
            aria-label="Toggle shuffle"
            title={props.shuffle ? "Shuffle on" : "Shuffle off"}
            onClick={() => props.onToggleShuffle()}
          >
            <i class="ri-shuffle-line" />
          </button>
        </div>

        {/* Right volume slider */}
        <div class="ytx-dock-group ytx-dock-right">
          <button
            type="button"
            class="ytx-dock-icon"
            aria-label={props.muted ? "Unmute" : "Mute"}
            title={props.muted ? "Unmute" : "Mute"}
            onClick={() => props.onToggleMute()}
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <Show
                when={!props.muted && props.volume > 0}
                fallback={
                  <>
                    <line x1="22" y1="9" x2="16" y2="15" />
                    <line x1="16" y1="9" x2="22" y2="15" />
                  </>
                }
              >
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </Show>
            </svg>
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={props.muted ? 0 : props.volume}
            class="ytx-range"
            style={{ "--p": `${Math.round((props.muted ? 0 : props.volume) * 100)}%` }}
            aria-label="Volume"
            onInput={(e) => props.onVolume(parseFloat(e.currentTarget.value))}
          />
        </div>
      </div>

      {/* Bottom full-width scrubber bar */}
      <div class="ytx-dock-scrub">
        <span class="ytx-dock-time">{formatTime(props.currentTime)}</span>
        <input
          type="range"
          min="0"
          max={maxDuration() || 1}
          step="0.5"
          value={Math.min(props.currentTime, maxDuration() || 1)}
          class="ytx-range ytx-seek-range"
          style={{ "--p": `${progress()}%` }}
          aria-label="Seek audio position"
          onInput={handleSeekInput}
        />
        <span class="ytx-dock-time">{formatTime(maxDuration())}</span>
      </div>
    </div>
  );
}
