import { For, Show } from "solid-js";
import {
  formatTime,
  type MusicChannel,
  type Song,
} from "../types";

interface PodcastsShelfProps {
  title?: string;
  niches: Array<{ key: string; label: string }>;
  activeNiche: string;
  episodes: Song[];
  loading: boolean;
  currentId?: string;
  isPlaying: boolean;
  coverMono: boolean;
  isFav: (id: string) => boolean;
  onSelectNiche: (niche: string) => void;
  onPlay: (ep: Song, list: Song[]) => void;
  onToggleFav: (ep: Song) => void;
  onSeeAll?: () => void;
}

export function PopularPodcastsShelf(props: PodcastsShelfProps) {
  let trackRef: HTMLDivElement | undefined;

  function scrollByDir(dir: -1 | 1) {
    if (!trackRef) return;
    trackRef.scrollBy({
      left: dir * Math.max(260, trackRef.clientWidth * 0.72),
      behavior: "smooth",
    });
  }

  return (
    <section class="ytx-shelf" aria-label={props.title || "Popular Indian Podcasts"}>
      <div class="ytx-shelf-head">
        <div class="ytx-shelf-title-row">
          <h2 class="ytx-shelf-title">
            {props.title || "Popular Indian Podcasts"}
          </h2>
          <Show when={props.onSeeAll}>
            <button
              type="button"
              class="ytx-link-btn"
              onClick={() => props.onSeeAll?.()}
            >
              See all
            </button>
          </Show>
        </div>

        <div class="ytx-shelf-pills" role="tablist" aria-label="Podcast niches">
          <For each={props.niches}>
            {(n) => (
              <button
                type="button"
                role="tab"
                aria-selected={props.activeNiche === n.key}
                class="ytx-niche-pill"
                classList={{ active: props.activeNiche === n.key }}
                onClick={() => props.onSelectNiche(n.key)}
              >
                {n.label}
              </button>
            )}
          </For>
        </div>
      </div>

      <div class="ytx-carousel-wrap">
        <button
          type="button"
          class="ytx-carousel-arrow is-left"
          aria-label="Scroll podcasts left"
          onClick={() => scrollByDir(-1)}
        >
          ‹
        </button>

        <div class="ytx-pod-track" ref={trackRef}>
          <Show
            when={!props.loading}
            fallback={
              <For each={[1, 2, 3, 4]}>
                {() => <div class="ytx-pod-skeleton" aria-hidden="true" />}
              </For>
            }
          >
            <Show
              when={props.episodes.length > 0}
              fallback={
                <div class="ytx-shelf-empty">
                  No podcast episodes found for this niche. Try another filter.
                </div>
              }
            >
              <For each={props.episodes}>
                {(ep) => {
                  const playing = () =>
                    props.currentId === ep.id && props.isPlaying;
                  const fav = () => props.isFav(ep.id);
                  return (
                    <article
                      class="ytx-pod-card"
                      classList={{ active: props.currentId === ep.id }}
                      onClick={() => props.onPlay(ep, props.episodes)}
                    >
                      <div class="ytx-pod-thumb-wrap">
                        <img
                          src={ep.image || "/ytsongx-logo.jpg"}
                          alt={ep.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          class="ytx-pod-thumb"
                          classList={{ "is-mono": props.coverMono }}
                          onError={(e) => {
                            e.currentTarget.src = "/ytsongx-logo.jpg";
                          }}
                        />
                        <div class="ytx-pod-shade" aria-hidden="true" />

                        <button
                          type="button"
                          class="ytx-pod-fav"
                          classList={{ "is-fav": fav() }}
                          aria-label={fav() ? "Remove favorite" : "Save podcast"}
                          onClick={(e) => {
                            e.stopPropagation();
                            props.onToggleFav(ep);
                          }}
                        >
                          <i class={fav() ? "ri-heart-fill" : "ri-heart-line"} />
                        </button>

                        <button
                          type="button"
                          class="ytx-pod-play"
                          aria-label={playing() ? "Pause episode" : "Play episode"}
                          onClick={(e) => {
                            e.stopPropagation();
                            props.onPlay(ep, props.episodes);
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                            <Show
                              when={playing()}
                              fallback={<polygon points="7,4 20,12 7,20" />}
                            >
                              <rect x="6" y="4" width="4.5" height="16" rx="1" />
                              <rect x="13.5" y="4" width="4.5" height="16" rx="1" />
                            </Show>
                          </svg>
                        </button>

                        <Show when={ep.duration > 0}>
                          <span class="ytx-pod-dur">{formatTime(ep.duration)}</span>
                        </Show>
                      </div>

                      <div class="ytx-pod-body">
                        <h3 class="ytx-pod-title">{ep.title}</h3>
                        <p class="ytx-pod-author">{ep.artist}</p>
                      </div>
                    </article>
                  );
                }}
              </For>
            </Show>
          </Show>
        </div>

        <button
          type="button"
          class="ytx-carousel-arrow is-right"
          aria-label="Scroll podcasts right"
          onClick={() => scrollByDir(1)}
        >
          ›
        </button>
      </div>
    </section>
  );
}

interface ChannelsShelfProps {
  channels: MusicChannel[];
  loading: boolean;
  coverMono?: boolean;
  activeChannelId?: string | null;
  onSelectChannel: (channel: MusicChannel) => void;
}

export function MusicChannelsShelf(props: ChannelsShelfProps) {
  let trackRef: HTMLDivElement | undefined;

  function scrollByDir(dir: -1 | 1) {
    if (!trackRef) return;
    trackRef.scrollBy({
      left: dir * Math.max(240, trackRef.clientWidth * 0.72),
      behavior: "smooth",
    });
  }

  return (
    <section class="ytx-shelf" aria-label="Popular Music Channels">
      <div class="ytx-shelf-head">
        <h2 class="ytx-shelf-title">Popular Music Channels</h2>
        <div class="ytx-shelf-arrows">
          <button
            type="button"
            class="ytx-mini-arrow"
            aria-label="Scroll channels left"
            onClick={() => scrollByDir(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            class="ytx-mini-arrow"
            aria-label="Scroll channels right"
            onClick={() => scrollByDir(1)}
          >
            ›
          </button>
        </div>
      </div>

      <div class="ytx-channel-track" ref={trackRef}>
        <Show
          when={!props.loading && props.channels.length > 0}
          fallback={
            <For each={[1, 2, 3, 4, 5, 6]}>
              {() => <div class="ytx-ch-skeleton" aria-hidden="true" />}
            </For>
          }
        >
          <For each={props.channels}>
            {(ch) => (
              <button
                type="button"
                class="ytx-ch-card"
                classList={{ active: props.activeChannelId === ch.id }}
                style={{ "--ch-accent": ch.accent }}
                onClick={() => props.onSelectChannel(ch)}
              >
                <span class="ytx-ch-avatar-wrap">
                  <img
                    src={ch.avatar || "/ytsongx-logo.jpg"}
                    alt={ch.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    class="ytx-ch-avatar"
                    classList={{ "is-mono": props.coverMono !== false }}
                    onError={(e) => {
                      e.currentTarget.src = "/ytsongx-logo.jpg";
                    }}
                  />
                </span>
                <span class="ytx-ch-name">
                  <span>{ch.name}</span>
                  <svg
                    viewBox="0 0 24 24"
                    width="13"
                    height="13"
                    fill="currentColor"
                    class="ytx-ch-verified"
                    aria-label="Official label"
                  >
                    <path d="M12 2l2.4 2.1 3.2-.2 1.1 3 2.8 1.6-.9 3.1.9 3.1-2.8 1.6-1.1 3-3.2-.2L12 22l-2.4-2.1-3.2.2-1.1-3L2.5 15.5l.9-3.1-.9-3.1L5.3 7.7l1.1-3 3.2.2L12 2zm-1.1 13.6l5-5-1.4-1.4-3.6 3.6-1.7-1.7-1.4 1.4 3.1 3.1z" />
                  </svg>
                </span>
                <span class="ytx-ch-subs">{ch.subscribers}</span>
              </button>
            )}
          </For>
        </Show>
      </div>
    </section>
  );
}
