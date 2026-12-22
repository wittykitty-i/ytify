import { Show } from "solid-js";
import type { CoverStyle, Song } from "../types";
import { formatTime } from "../types";

interface SongRowProps {
  song: Song;
  index?: number;
  active: boolean;
  isPlaying: boolean;
  isFav: boolean;
  coverStyle: CoverStyle;
  onPlay: () => void;
  onToggleFav: () => void;
  onQueue: () => void;
  onAddToPlaylist?: () => void;
  onRemove?: () => void;
}

export default function SongRow(props: SongRowProps) {
  return (
    <div
      class="song-row"
      classList={{ active: props.active }}
      onClick={() => props.onPlay()}
    >
      <div class="song-thumb-wrap">
        <img
          src={props.song.image || "/ytsongx-logo.jpg"}
          alt={props.song.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          class="song-thumb"
          classList={{ "is-mono": props.coverStyle === "mono" }}
          onError={(e) => {
            e.currentTarget.src = "/ytsongx-logo.jpg";
          }}
        />
      </div>

      <div class="song-meta">
        <p class="song-title">{props.song.title}</p>
        <p class="song-sub">
          <span>{props.song.artist}</span>
          <span aria-hidden="true"> · </span>
          <span>{props.song.language}</span>
          <Show when={props.song.duration > 0}>
            <span aria-hidden="true"> · </span>
            <span class="tabular">{formatTime(props.song.duration)}</span>
          </Show>
        </p>
      </div>

      <div class="song-actions" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          class="row-icon-btn"
          classList={{ "is-active": props.isFav }}
          aria-label={
            props.isFav ? "Remove from favorites" : "Add to favorites"
          }
          title={props.isFav ? "Liked" : "Like"}
          onClick={() => props.onToggleFav()}
        >
          <i class={props.isFav ? "ri-heart-fill" : "ri-heart-line"} />
        </button>

        <button
          type="button"
          class="row-icon-btn"
          aria-label="Add to queue"
          title="Add to queue"
          onClick={() => props.onQueue()}
        >
          <i class="ri-play-list-add-fill" />
        </button>

        <Show when={props.onAddToPlaylist}>
          <button
            type="button"
            class="row-icon-btn"
            aria-label="Add to playlist"
            title="Save to playlist"
            onClick={() => props.onAddToPlaylist?.()}
          >
            <i class="ri-play-list-2-fill" />
          </button>
        </Show>

        <Show when={props.onRemove}>
          <button
            type="button"
            class="row-icon-btn"
            aria-label="Remove song"
            title="Remove"
            onClick={() => props.onRemove?.()}
          >
            <i class="ri-close-line" />
          </button>
        </Show>

        <button
          type="button"
          class="row-play-circle"
          classList={{ playing: props.active && props.isPlaying }}
          aria-label={
            props.active && props.isPlaying
              ? `Pause ${props.song.title}`
              : `Play ${props.song.title}`
          }
          onClick={() => props.onPlay()}
        >
          <Show
            when={props.active && props.isPlaying}
            fallback={
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linejoin="round"
              >
                <polygon points="8,5 19,12 8,19" />
              </svg>
            }
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="currentColor"
            >
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </Show>
        </button>
      </div>
    </div>
  );
}
