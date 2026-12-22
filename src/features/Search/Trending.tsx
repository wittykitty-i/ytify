import "./Trending.css";
import { createSignal, For, onMount, Show } from "solid-js";
import {
  playerStore,
  setPlayerStore,
  setQueueStore,
  store,
} from "@stores";
import { player } from "@modules/playback";
import StreamItem from "@components/StreamItem";
import Carousel from "@components/Carousel";

interface TrendingPayload {
  songs: YTItem[];
  charts: YTPlaylistItem[];
  updatedAt: number;
}

const CACHE_KEY = "ytify_trending_cache_v1";
const CACHE_TTL_MS = 15 * 60 * 1000;

export default function Trending() {
  const [songs, setSongs] = createSignal<YTItem[]>([]);
  const [charts, setCharts] = createSignal<YTPlaylistItem[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [error, setError] = createSignal("");

  async function loadTrending(force = false) {
    setError("");

    if (!force) {
      try {
        const raw = sessionStorage.getItem(CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw) as TrendingPayload;
          if (
            Array.isArray(cached.songs) &&
            cached.songs.length > 0 &&
            Date.now() - cached.updatedAt < CACHE_TTL_MS
          ) {
            setSongs(cached.songs);
            setCharts(Array.isArray(cached.charts) ? cached.charts : []);
            setLoading(false);
            return;
          }
        }
      } catch {
        // Ignore corrupt session cache.
      }
    }

    setLoading(true);
    try {
      const qs = force ? "?refresh=1" : "";
      const res = await fetch(`${store.api}/trending${qs}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as TrendingPayload;
      const list = Array.isArray(data.songs) ? data.songs : [];
      const chartList = Array.isArray(data.charts) ? data.charts : [];
      setSongs(list);
      setCharts(chartList);
      if (list.length > 0) {
        try {
          sessionStorage.setItem(
            CACHE_KEY,
            JSON.stringify({
              songs: list,
              charts: chartList,
              updatedAt: Date.now(),
            }),
          );
        } catch {
          // Ignore quota errors.
        }
      }
    } catch {
      setError("Could not load trending songs right now.");
    } finally {
      setLoading(false);
    }
  }

  function playAllTrending() {
    const list = songs();
    if (list.length === 0) return;

    const [first, ...rest] = list;
    if (playerStore.stream.id) {
      setQueueStore("history", (h) => [{ ...playerStore.stream }, ...h]);
    }
    setPlayerStore("stream", {
      id: first.id,
      title: first.title,
      author: first.author || "",
      duration: first.duration,
      authorId: first.authorId || "",
    });
    setPlayerStore("context", { src: "search", id: "Trending" });
    setQueueStore(
      "list",
      rest.map((item) => ({
        id: item.id,
        title: item.title,
        author: item.author || "",
        duration: item.duration,
        authorId: item.authorId || "",
        context: { src: "search" as Context, id: "Trending" },
      })),
    );
    player(first.id);
  }

  onMount(() => {
    loadTrending(false);
  });

  return (
    <section class="trending-section">
      <header class="trending-header">
        <h3>
          <i class="ri-music-2-line"></i>
          <span>Trending Songs</span>
        </h3>
        <div class="trending-actions">
          <Show when={songs().length > 0}>
            <button type="button" onclick={playAllTrending}>
              <i class="ri-play-large-line"></i>
              <span>Play All</span>
            </button>
          </Show>
          <button
            type="button"
            aria-label="Refresh trending songs"
            disabled={loading()}
            onclick={() => loadTrending(true)}
          >
            <i class="ri-refresh-line"></i>
          </button>
        </div>
      </header>

      <Show
        when={!loading() && songs().length > 0}
        fallback={
          <div class="trending-fallback">
            <Show
              when={!loading()}
              fallback={
                <>
                  <i class="ri-loader-3-line loading-spinner"></i>
                  <p>Loading YouTube trending songs...</p>
                </>
              }
            >
              <p>{error() || "No trending songs found."}</p>
            </Show>
          </div>
        }
      >
        <Show when={charts().length > 0}>
          <p class="trending-subtitle">YouTube Music Charts</p>
          <Carousel items={charts()} itemType="playlist" />
        </Show>

        <div class="trending-list">
          <For each={songs()}>
            {(item) => (
              <StreamItem
                {...item}
                context={{
                  src: "search",
                  id: "Trending",
                }}
              />
            )}
          </For>
        </div>
      </Show>
    </section>
  );
}
