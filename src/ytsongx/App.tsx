import { createSignal, For, onMount, Show } from "solid-js";
import "./ytsongx.css";
import {
  CATEGORIES,
  extractYouTubeId,
  type AppView,
  type AudioQuality,
  type CategoryKey,
  type FeaturedCard,
  type Song,
  type StreamMode,
} from "./types";
import {
  addSongToPlaylist,
  addToQueue,
  clearHistory,
  clearQueue,
  createPlaylist,
  cycleRepeat,
  deletePlaylist,
  isFavorite,
  playAll,
  playNext,
  playPrev,
  playSong,
  removeFromQueue,
  removeSongFromPlaylist,
  setCoverStyle,
  setPlaybackRate,
  setQuality,
  setStreamMode,
  setVolume,
  showToast,
  state,
  toggleFavorite,
  toggleMute,
  togglePlay,
  toggleShuffle,
  seekTo,
} from "./audioStore";
import Turntable from "./components/Turntable";
import WaveformScrubber from "./components/WaveformScrubber";
import SongRow from "./components/SongRow";
import BrandLogo from "./components/BrandLogo";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

interface FeedResponse {
  category: string;
  title: string;
  featured: FeaturedCard[];
  songs: Song[];
}

export default function App() {
  const [view, setView] = createSignal<AppView>("home");
  const [category, setCategory] = createSignal<CategoryKey>("trending");
  const [feedTitle, setFeedTitle] = createSignal("Trending Across India");
  const [featured, setFeatured] = createSignal<FeaturedCard[]>([]);
  const [songs, setSongs] = createSignal<Song[]>([]);
  const [feedLoading, setFeedLoading] = createSignal(true);
  const [feedError, setFeedError] = createSignal("");

  const [activeCollectionTitle, setActiveCollectionTitle] = createSignal("");
  const [collectionSongs, setCollectionSongs] = createSignal<Song[] | null>(null);

  const [searchInput, setSearchInput] = createSignal("");
  const [searchSongs, setSearchSongs] = createSignal<Song[]>([]);
  const [searchFeatured, setSearchFeatured] = createSignal<FeaturedCard[]>([]);
  const [searchLoading, setSearchLoading] = createSignal(false);
  const [lastQuery, setLastQuery] = createSignal("");

  const [newPlaylistName, setNewPlaylistName] = createSignal("");
  const [selectedPlaylistId, setSelectedPlaylistId] = createSignal<string | null>(null);
  const [playlistModalSong, setPlaylistModalSong] = createSignal<Song | null>(null);

  const feedCache = new Map<string, FeedResponse>();

  async function loadCategory(cat: CategoryKey, force = false) {
    setCategory(cat);
    setCollectionSongs(null);
    setActiveCollectionTitle("");
    setFeedError("");

    if (!force && feedCache.has(cat)) {
      const cached = feedCache.get(cat)!;
      setFeedTitle(cached.title);
      setFeatured(cached.featured);
      setSongs(cached.songs);
      setFeedLoading(false);
      return;
    }

    setFeedLoading(true);
    try {
      const res = await fetch(
        `/api/india?category=${encodeURIComponent(cat)}${force ? "&refresh=1" : ""}`,
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as FeedResponse;
      const cleanSongs = Array.isArray(data.songs) ? data.songs : [];
      const cleanFeat = Array.isArray(data.featured) ? data.featured : [];
      setFeedTitle(data.title || "Trending Across India");
      setFeatured(cleanFeat);
      setSongs(cleanSongs);
      if (cleanSongs.length > 0) {
        feedCache.set(cat, data);
      }
    } catch {
      setFeedError("Could not load Indian music charts. Click refresh to retry.");
    } finally {
      setFeedLoading(false);
    }
  }

  async function openCard(card: FeaturedCard) {
    setView("home");
    setCollectionSongs(null);
    setActiveCollectionTitle(card.title);
    setFeedLoading(true);
    setFeedError("");
    try {
      const res = await fetch(
        `/api/india-collection?type=${encodeURIComponent(card.type)}&id=${encodeURIComponent(card.id)}`,
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { title: string; songs: Song[] };
      const list = Array.isArray(data.songs) ? data.songs : [];
      setActiveCollectionTitle(data.title || card.title);
      setCollectionSongs(list);
      if (list.length === 0) {
        setFeedError("No playable tracks found in this collection.");
      }
    } catch {
      setFeedError("Could not open this playlist right now.");
      setCollectionSongs([]);
    } finally {
      setFeedLoading(false);
    }
  }

  async function runSearch(e?: Event) {
    e?.preventDefault();
    const raw = searchInput().trim();
    if (!raw) {
      setView("home");
      return;
    }

    // If user pasted a YouTube link, extract audio-only directly onto turntable.
    const ytId = extractYouTubeId(raw);
    if (ytId) {
      const ytSong: Song = {
        id: ytId,
        rawId: ytId,
        title: "YouTube Audio Stream",
        artist: "Audio Only",
        album: "Direct Stream",
        language: "Audio",
        duration: 0,
        image: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        source: "youtube",
        proxyUrl: `/api/stream?id=${encodeURIComponent(ytId)}&q=${state.quality}`,
      };
      playSong(ytSong);
      setSearchInput("");
      showToast("Loading audio-only stream...");
      return;
    }

    setLastQuery(raw);
    setView("search");
    setSearchLoading(true);
    try {
      const res = await fetch(
        `/api/india-search?q=${encodeURIComponent(raw)}&limit=30`,
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        songs: Song[];
        featured: FeaturedCard[];
      };
      setSearchSongs(Array.isArray(data.songs) ? data.songs : []);
      setSearchFeatured(Array.isArray(data.featured) ? data.featured : []);
    } catch {
      setSearchSongs([]);
      setSearchFeatured([]);
      showToast("Search failed. Please try again.");
    } finally {
      setSearchLoading(false);
    }
  }

  function handleCycleSpeed() {
    const idx = SPEEDS.indexOf(state.playbackRate);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setPlaybackRate(next);
    showToast(`Speed: ${next}x`);
  }

  function handleSongRowPlay(song: Song, contextList: Song[]) {
    if (state.current?.id === song.id) {
      togglePlay();
    } else {
      playSong(song, contextList);
    }
  }

  function handleCreatePlaylist(e: Event) {
    e.preventDefault();
    const created = createPlaylist(newPlaylistName());
    if (created) {
      setNewPlaylistName("");
      setSelectedPlaylistId(created.id);
    }
  }

  const displayedSongs = () =>
    collectionSongs() !== null ? collectionSongs()! : songs();

  const heroSong = () => state.current || displayedSongs()[0] || null;

  const currentPlaylist = () =>
    state.playlists.find((p) => p.id === selectedPlaylistId()) || null;

  onMount(() => {
    void loadCategory("trending");
  });

  return (
    <div class="ytx-shell">
      {/* Top Bar */}
      <header class="ytx-topbar">
        <button
          type="button"
          class="ytx-brand"
          onClick={() => {
            setView("home");
            setCollectionSongs(null);
            setActiveCollectionTitle("");
          }}
          aria-label="YTSongX Home"
        >
          <BrandLogo isPlaying={state.isPlaying} size={42} />
          <span class="ytx-brand-stack">
            <span class="ytx-brand-wordmark">YTSongX</span>
            <span class="ytx-brand-sub">Pure Audio · India</span>
          </span>
        </button>

        <form class="ytx-search-form" onSubmit={runSearch} role="search">
          <i class="ri-search-2-line ytx-search-icon" aria-hidden="true" />
          <input
            type="search"
            class="ytx-search-input"
            placeholder="Search Hindi, Kannada, Telugu songs, artists..."
            value={searchInput()}
            onInput={(e) => setSearchInput(e.currentTarget.value)}
            aria-label="Search songs and artists"
          />
          <Show when={searchInput()}>
            <button
              type="button"
              class="ytx-search-clear"
              aria-label="Clear search"
              onClick={() => setSearchInput("")}
            >
              <i class="ri-close-line" />
            </button>
          </Show>
        </form>

        <div class="ytx-top-actions">
          <button
            type="button"
            class="ytx-top-btn"
            classList={{ active: view() === "queue" }}
            aria-label="Playback Queue"
            title="Queue"
            onClick={() => setView("queue")}
          >
            <i class="ri-play-list-2-fill" />
            <Show when={state.queue.length > 0}>
              <span class="ytx-queue-count">{state.queue.length}</span>
            </Show>
          </button>
          <button
            type="button"
            class="ytx-top-btn"
            classList={{ active: view() === "favorites" }}
            aria-label="Favorites"
            title="Favorites"
            onClick={() => setView("favorites")}
          >
            <i class={view() === "favorites" ? "ri-heart-fill" : "ri-heart-line"} />
          </button>
          <button
            type="button"
            class="ytx-top-btn"
            classList={{ active: view() === "settings" }}
            aria-label="Audio Settings"
            title="Settings"
            onClick={() => setView("settings")}
          >
            <i class="ri-settings-line" />
          </button>
        </div>
      </header>

      {/* Main 3-Zone Studio Body */}
      <main class="ytx-body">
        {/* Left Vertical Icon Rail (Desktop) */}
        <nav class="ytx-rail" aria-label="Main navigation">
          <button
            type="button"
            class="ytx-rail-btn"
            classList={{ active: view() === "home" }}
            aria-label="Home"
            title="Home"
            onClick={() => {
              setView("home");
              setCollectionSongs(null);
            }}
          >
            <i class="ri-compass-3-fill" />
          </button>
          <button
            type="button"
            class="ytx-rail-btn"
            classList={{ active: view() === "favorites" }}
            aria-label="Favorites"
            title="Favorites"
            onClick={() => setView("favorites")}
          >
            <i class={view() === "favorites" ? "ri-heart-fill" : "ri-heart-line"} />
          </button>
          <button
            type="button"
            class="ytx-rail-btn"
            classList={{ active: view() === "search" }}
            aria-label="Search"
            title="Search"
            onClick={() => setView("search")}
          >
            <i class="ri-music-2-line" />
          </button>
          <button
            type="button"
            class="ytx-rail-btn"
            classList={{ active: view() === "library" }}
            aria-label="Playlists"
            title="Playlists"
            onClick={() => {
              setView("library");
              setSelectedPlaylistId(null);
            }}
          >
            <i class="ri-album-fill" />
          </button>
          <button
            type="button"
            class="ytx-rail-btn"
            classList={{ active: view() === "history" }}
            aria-label="Recently Played"
            title="History"
            onClick={() => setView("history")}
          >
            <i class="ri-memories-fill" />
          </button>
          <button
            type="button"
            class="ytx-rail-btn"
            classList={{ active: view() === "settings" }}
            aria-label="Settings"
            title="Settings"
            onClick={() => setView("settings")}
          >
            <i class="ri-settings-line" />
          </button>
        </nav>

        {/* Left Hero Column — Turntable Player */}
        <section class="ytx-player-col" aria-label="Now Playing">
          <Turntable
            song={heroSong()}
            isPlaying={state.isPlaying}
            isLoading={state.isLoading}
            coverStyle={state.coverStyle}
            playbackRate={state.playbackRate}
            onTogglePlay={() => {
              if (!state.current && heroSong()) {
                playSong(heroSong()!, displayedSongs());
              } else {
                togglePlay();
              }
            }}
            onCycleSpeed={handleCycleSpeed}
          />

          <div class="ytx-now-info">
            <div class="ytx-now-row">
              <div class="ytx-now-text">
                <h2 class="ytx-now-title">
                  {heroSong()?.title || "YTSongX Studio"}
                </h2>
                <p class="ytx-now-meta">
                  <Show
                    when={heroSong()}
                    fallback={<span>Pure Audio. Every Beat of India.</span>}
                  >
                    {(s) => (
                      <>
                        <span>{s().artist}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{s().language}</span>
                      </>
                    )}
                  </Show>
                </p>
              </div>

              <button
                type="button"
                class="ytx-like-pill"
                aria-label="Toggle favorite"
                onClick={() => {
                  const s = heroSong();
                  if (s) toggleFavorite(s);
                }}
              >
                <span class="ytx-like-box">
                  <Show
                    when={heroSong() && isFavorite(heroSong()!.id)}
                    fallback={"+"}
                  >
                    ✓
                  </Show>
                </span>
                <span class="tabular">{state.favorites.length}</span>
              </button>
            </div>
            <p class="ytx-tagline">Pure Audio. Every Beat of India.</p>
          </div>

          <WaveformScrubber
            songId={heroSong()?.id || "ytsongx"}
            currentTime={state.current ? state.currentTime : 0}
            duration={state.current ? state.duration : heroSong()?.duration || 0}
            isPlaying={state.isPlaying}
            onSeek={seekTo}
          />

          <div class="ytx-transport">
            <button
              type="button"
              class="ytx-ctrl-btn"
              classList={{ dim: state.repeat === "off", active: state.repeat !== "off" }}
              aria-label={`Repeat: ${state.repeat}`}
              title={`Repeat: ${state.repeat}`}
              onClick={cycleRepeat}
            >
              <i class="ri-repeat-fill" />
            </button>

            <button
              type="button"
              class="ytx-ctrl-btn"
              aria-label="Previous song"
              title="Previous"
              onClick={playPrev}
            >
              <i class="ri-skip-back-fill" />
            </button>

            <button
              type="button"
              class="ytx-play-main"
              aria-label={state.isPlaying ? "Pause" : "Play"}
              onClick={() => {
                if (!state.current && heroSong()) {
                  playSong(heroSong()!, displayedSongs());
                } else {
                  togglePlay();
                }
              }}
            >
              <Show
                when={!state.isLoading}
                fallback={
                  <i class="ri-loader-3-line ytx-spin" style={{ "font-size": "1.6rem" }} />
                }
              >
                <Show
                  when={state.isPlaying}
                  fallback={
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
                      <polygon points="7,4 20,12 7,20" />
                    </svg>
                  }
                >
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
                    <rect x="6" y="4" width="4.5" height="16" rx="1" />
                    <rect x="13.5" y="4" width="4.5" height="16" rx="1" />
                  </svg>
                </Show>
              </Show>
            </button>

            <button
              type="button"
              class="ytx-ctrl-btn"
              aria-label="Next song"
              title="Next"
              onClick={playNext}
            >
              <i class="ri-skip-forward-fill" />
            </button>

            <button
              type="button"
              class="ytx-ctrl-btn"
              classList={{ dim: !state.shuffle, active: state.shuffle }}
              aria-label="Toggle shuffle"
              title={state.shuffle ? "Shuffle on" : "Shuffle off"}
              onClick={toggleShuffle}
            >
              <i class="ri-shuffle-line" />
            </button>
          </div>

          <div class="ytx-volume-row">
            <button
              type="button"
              class="ytx-volume-btn"
              aria-label={state.muted ? "Unmute" : "Mute"}
              onClick={toggleMute}
            >
              <i class={state.muted || state.volume === 0 ? "ri-close-line" : "ri-music-2-line"} />
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={state.muted ? 0 : state.volume}
              class="ytx-volume-slider"
              aria-label="Volume"
              onInput={(e) => setVolume(parseFloat(e.currentTarget.value))}
            />
            <span class="wf-time" style={{ "min-width": "38px" }}>
              {Math.round((state.muted ? 0 : state.volume) * 100)}%
            </span>
          </div>

          <Show when={state.error}>
            <p class="ytx-error-note">{state.error}</p>
          </Show>
        </section>

        {/* Right Column — 100% Indian Music Discovery & Views */}
        <section class="ytx-content-col">
          {/* HOME VIEW */}
          <Show when={view() === "home"}>
            <div class="ytx-heading-row">
              <h1 class="ytx-heading">Indian Music</h1>
              <button
                type="button"
                class="ytx-link-btn"
                onClick={() => {
                  if (collectionSongs() !== null) {
                    setCollectionSongs(null);
                    setActiveCollectionTitle("");
                  } else {
                    void loadCategory(category(), true);
                  }
                }}
              >
                {collectionSongs() !== null ? "Back to charts" : "Refresh"}
              </button>
            </div>

            <div class="ytx-cats" role="tablist" aria-label="Indian music languages">
              <For each={CATEGORIES}>
                {(cat) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={category() === cat.key && collectionSongs() === null}
                    class="ytx-cat-btn"
                    classList={{
                      active: category() === cat.key && collectionSongs() === null,
                    }}
                    onClick={() => void loadCategory(cat.key)}
                  >
                    {cat.label}
                  </button>
                )}
              </For>
            </div>

            <Show when={collectionSongs() === null && featured().length > 0}>
              <div class="ytx-cards-row">
                <For each={featured()}>
                  {(card) => (
                    <button
                      type="button"
                      class="ytx-card"
                      onClick={() => void openCard(card)}
                    >
                      <div class="ytx-card-img-wrap">
                        <img
                          src={card.image || "/ytsongx-logo.jpg"}
                          alt={card.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          class="ytx-card-img"
                          classList={{ "is-mono": state.coverStyle === "mono" }}
                          onError={(e) => {
                            e.currentTarget.src = "/ytsongx-logo.jpg";
                          }}
                        />
                      </div>
                      <p class="ytx-card-title">{card.title}</p>
                      <p class="ytx-card-sub">{card.subtitle}</p>
                    </button>
                  )}
                </For>
              </div>
            </Show>

            <div class="ytx-list-header">
              <h2 class="ytx-list-title">
                {activeCollectionTitle() || feedTitle()} ({displayedSongs().length})
              </h2>
              <Show when={displayedSongs().length > 0}>
                <div class="ytx-list-actions">
                  <button
                    type="button"
                    class="ytx-solid-btn"
                    onClick={() => playAll(displayedSongs())}
                  >
                    Play All
                  </button>
                </div>
              </Show>
            </div>

            <Show
              when={!feedLoading()}
              fallback={
                <div class="ytx-state-box">
                  <i class="ri-loader-3-line ytx-spin" />
                  <span>Loading Indian trending songs...</span>
                </div>
              }
            >
              <Show
                when={displayedSongs().length > 0}
                fallback={
                  <div class="ytx-state-box">
                    <span>{feedError() || "No songs available in this section."}</span>
                  </div>
                }
              >
                <div class="ytx-song-list">
                  <For each={displayedSongs()}>
                    {(song, idx) => (
                      <SongRow
                        song={song}
                        index={idx()}
                        active={state.current?.id === song.id}
                        isPlaying={state.isPlaying}
                        isFav={isFavorite(song.id)}
                        coverStyle={state.coverStyle}
                        onPlay={() => handleSongRowPlay(song, displayedSongs())}
                        onToggleFav={() => toggleFavorite(song)}
                        onQueue={() => addToQueue(song)}
                        onAddToPlaylist={() => setPlaylistModalSong(song)}
                      />
                    )}
                  </For>
                </div>
              </Show>
            </Show>
          </Show>

          {/* SEARCH VIEW */}
          <Show when={view() === "search"}>
            <div class="ytx-heading-row">
              <h1 class="ytx-heading">
                {lastQuery() ? `Results for "${lastQuery()}"` : "Search India"}
              </h1>
              <button
                type="button"
                class="ytx-link-btn"
                onClick={() => setView("home")}
              >
                Back to Trending
              </button>
            </div>

            <Show when={searchFeatured().length > 0}>
              <div class="ytx-cards-row">
                <For each={searchFeatured()}>
                  {(card) => (
                    <button
                      type="button"
                      class="ytx-card"
                      onClick={() => void openCard(card)}
                    >
                      <div class="ytx-card-img-wrap">
                        <img
                          src={card.image || "/ytsongx-logo.jpg"}
                          alt={card.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          class="ytx-card-img"
                          classList={{ "is-mono": state.coverStyle === "mono" }}
                        />
                      </div>
                      <p class="ytx-card-title">{card.title}</p>
                      <p class="ytx-card-sub">{card.subtitle}</p>
                    </button>
                  )}
                </For>
              </div>
            </Show>

            <Show
              when={!searchLoading()}
              fallback={
                <div class="ytx-state-box">
                  <i class="ri-loader-3-line ytx-spin" />
                  <span>Searching Indian music catalog...</span>
                </div>
              }
            >
              <Show
                when={searchSongs().length > 0}
                fallback={
                  <div class="ytx-state-box">
                    <span>
                      {lastQuery()
                        ? "No matches found. Try a Hindi, Kannada, Telugu, or Tamil song name."
                        : "Type any song, singer, movie, or paste a YouTube link in the top search bar."}
                    </span>
                  </div>
                }
              >
                <div class="ytx-song-list">
                  <For each={searchSongs()}>
                    {(song) => (
                      <SongRow
                        song={song}
                        active={state.current?.id === song.id}
                        isPlaying={state.isPlaying}
                        isFav={isFavorite(song.id)}
                        coverStyle={state.coverStyle}
                        onPlay={() => handleSongRowPlay(song, searchSongs())}
                        onToggleFav={() => toggleFavorite(song)}
                        onQueue={() => addToQueue(song)}
                        onAddToPlaylist={() => setPlaylistModalSong(song)}
                      />
                    )}
                  </For>
                </div>
              </Show>
            </Show>
          </Show>

          {/* FAVORITES VIEW */}
          <Show when={view() === "favorites"}>
            <div class="ytx-heading-row">
              <h1 class="ytx-heading">Favorites ({state.favorites.length})</h1>
              <Show when={state.favorites.length > 0}>
                <button
                  type="button"
                  class="ytx-solid-btn"
                  onClick={() => playAll(state.favorites)}
                >
                  Play All
                </button>
              </Show>
            </div>
            <Show
              when={state.favorites.length > 0}
              fallback={
                <div class="ytx-state-box">
                  <span>Tap the heart on any song to save it here.</span>
                </div>
              }
            >
              <div class="ytx-song-list">
                <For each={state.favorites}>
                  {(song) => (
                    <SongRow
                      song={song}
                      active={state.current?.id === song.id}
                      isPlaying={state.isPlaying}
                      isFav={true}
                      coverStyle={state.coverStyle}
                      onPlay={() => handleSongRowPlay(song, state.favorites)}
                      onToggleFav={() => toggleFavorite(song)}
                      onQueue={() => addToQueue(song)}
                      onAddToPlaylist={() => setPlaylistModalSong(song)}
                    />
                  )}
                </For>
              </div>
            </Show>
          </Show>

          {/* PLAYLISTS VIEW */}
          <Show when={view() === "library"}>
            <Show
              when={currentPlaylist()}
              fallback={
                <>
                  <div class="ytx-heading-row">
                    <h1 class="ytx-heading">Your Playlists ({state.playlists.length})</h1>
                  </div>
                  <form class="ytx-inline-form" onSubmit={handleCreatePlaylist}>
                    <input
                      type="text"
                      class="ytx-text-input"
                      placeholder="New playlist name (e.g., Kannada Roadtrip)"
                      value={newPlaylistName()}
                      onInput={(e) => setNewPlaylistName(e.currentTarget.value)}
                    />
                    <button type="submit" class="ytx-solid-btn">
                      Create
                    </button>
                  </form>
                  <Show
                    when={state.playlists.length > 0}
                    fallback={
                      <div class="ytx-state-box">
                        <span>Create a playlist and save your favorite Indian hits.</span>
                      </div>
                    }
                  >
                    <div>
                      <For each={state.playlists}>
                        {(pl) => (
                          <div
                            class="ytx-playlist-card"
                            onClick={() => setSelectedPlaylistId(pl.id)}
                          >
                            <div style={{ "min-width": 0 }}>
                              <p class="song-title">{pl.name}</p>
                              <p class="song-sub">{pl.songs.length} songs</p>
                            </div>
                            <button
                              type="button"
                              class="row-icon-btn"
                              aria-label={`Delete ${pl.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                deletePlaylist(pl.id);
                              }}
                            >
                              <i class="ri-delete-bin-2-line" />
                            </button>
                          </div>
                        )}
                      </For>
                    </div>
                  </Show>
                </>
              }
            >
              {(pl) => (
                <>
                  <div class="ytx-heading-row">
                    <h1 class="ytx-heading">{pl().name}</h1>
                    <button
                      type="button"
                      class="ytx-link-btn"
                      onClick={() => setSelectedPlaylistId(null)}
                    >
                      All playlists
                    </button>
                  </div>
                  <Show when={pl().songs.length > 0}>
                    <div class="ytx-list-actions">
                      <button
                        type="button"
                        class="ytx-solid-btn"
                        onClick={() => playAll(pl().songs)}
                      >
                        Play All ({pl().songs.length})
                      </button>
                    </div>
                  </Show>
                  <Show
                    when={pl().songs.length > 0}
                    fallback={
                      <div class="ytx-state-box">
                        <span>This playlist is empty. Add songs from Trending or Search.</span>
                      </div>
                    }
                  >
                    <div class="ytx-song-list">
                      <For each={pl().songs}>
                        {(song) => (
                          <SongRow
                            song={song}
                            active={state.current?.id === song.id}
                            isPlaying={state.isPlaying}
                            isFav={isFavorite(song.id)}
                            coverStyle={state.coverStyle}
                            onPlay={() => handleSongRowPlay(song, pl().songs)}
                            onToggleFav={() => toggleFavorite(song)}
                            onQueue={() => addToQueue(song)}
                            onRemove={() => removeSongFromPlaylist(pl().id, song.id)}
                          />
                        )}
                      </For>
                    </div>
                  </Show>
                </>
              )}
            </Show>
          </Show>

          {/* QUEUE VIEW */}
          <Show when={view() === "queue"}>
            <div class="ytx-heading-row">
              <h1 class="ytx-heading">Up Next ({state.queue.length})</h1>
              <Show when={state.queue.length > 0}>
                <button
                  type="button"
                  class="ytx-outline-btn"
                  onClick={clearQueue}
                >
                  Clear Queue
                </button>
              </Show>
            </div>
            <Show
              when={state.queue.length > 0}
              fallback={
                <div class="ytx-state-box">
                  <span>Queue is empty. Play any chart or tap + on a song.</span>
                </div>
              }
            >
              <div class="ytx-song-list">
                <For each={state.queue}>
                  {(song) => (
                    <SongRow
                      song={song}
                      active={false}
                      isPlaying={false}
                      isFav={isFavorite(song.id)}
                      coverStyle={state.coverStyle}
                      onPlay={() => playSong(song)}
                      onToggleFav={() => toggleFavorite(song)}
                      onQueue={() => {}}
                      onRemove={() => removeFromQueue(song.id)}
                    />
                  )}
                </For>
              </div>
            </Show>
          </Show>

          {/* HISTORY VIEW */}
          <Show when={view() === "history"}>
            <div class="ytx-heading-row">
              <h1 class="ytx-heading">Recently Played ({state.history.length})</h1>
              <Show when={state.history.length > 0}>
                <button
                  type="button"
                  class="ytx-outline-btn"
                  onClick={clearHistory}
                >
                  Clear
                </button>
              </Show>
            </div>
            <Show
              when={state.history.length > 0}
              fallback={
                <div class="ytx-state-box">
                  <span>Songs you play will appear here.</span>
                </div>
              }
            >
              <div class="ytx-song-list">
                <For each={state.history}>
                  {(song) => (
                    <SongRow
                      song={song}
                      active={state.current?.id === song.id}
                      isPlaying={state.isPlaying}
                      isFav={isFavorite(song.id)}
                      coverStyle={state.coverStyle}
                      onPlay={() => handleSongRowPlay(song, state.history)}
                      onToggleFav={() => toggleFavorite(song)}
                      onQueue={() => addToQueue(song)}
                      onAddToPlaylist={() => setPlaylistModalSong(song)}
                    />
                  )}
                </For>
              </div>
            </Show>
          </Show>

          {/* SETTINGS VIEW */}
          <Show when={view() === "settings"}>
            <h1 class="ytx-heading">Settings</h1>

            <div class="ytx-settings-group">
              <p class="ytx-settings-label">Audio Quality</p>
              <p class="ytx-settings-desc">
                Choose pure audio-only streaming bitrate. Higher kbps gives richer sound.
              </p>
              <div class="ytx-seg-row">
                <For each={["48", "96", "160", "320"] as AudioQuality[]}>
                  {(q) => (
                    <button
                      type="button"
                      class="ytx-cat-btn"
                      classList={{ active: state.quality === q }}
                      onClick={() => setQuality(q)}
                    >
                      {q} kbps
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div class="ytx-settings-group">
              <p class="ytx-settings-label">Cover Art Style</p>
              <p class="ytx-settings-desc">
                Switch between monochrome studio editorial covers or original album color.
              </p>
              <div class="ytx-seg-row">
                <button
                  type="button"
                  class="ytx-cat-btn"
                  classList={{ active: state.coverStyle === "mono" }}
                  onClick={() => setCoverStyle("mono")}
                >
                  Editorial Mono
                </button>
                <button
                  type="button"
                  class="ytx-cat-btn"
                  classList={{ active: state.coverStyle === "color" }}
                  onClick={() => setCoverStyle("color")}
                >
                  Original Color
                </button>
              </div>
            </div>

            <div class="ytx-settings-group">
              <p class="ytx-settings-label">Audio Delivery</p>
              <p class="ytx-settings-desc">
                Smart Auto streams through this app's server with automatic fallback for smooth playback on every network.
              </p>
              <div class="ytx-seg-row">
                <For
                  each={[
                    { key: "auto", label: "Smart Auto" },
                    { key: "proxy", label: "App Server" },
                    { key: "direct", label: "Direct Audio" },
                  ] as Array<{ key: StreamMode; label: string }>}
                >
                  {(opt) => (
                    <button
                      type="button"
                      class="ytx-cat-btn"
                      classList={{ active: state.streamMode === opt.key }}
                      onClick={() => setStreamMode(opt.key)}
                    >
                      {opt.label}
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div class="ytx-settings-group">
              <p class="ytx-settings-label">About YTSongX</p>
              <p class="ytx-settings-desc">
                Pure Audio. Every Beat of India. Official site:{" "}
                <a href="https://ytsongx.vercel.app/" target="_blank" rel="noreferrer">
                  https://ytsongx.vercel.app/
                </a>
              </p>
            </div>
          </Show>
        </section>
      </main>

      {/* Footer */}
      <footer class="ytx-footer">
        <span>YTSongX — Pure Audio. Every Beat of India.</span>
        <a href="https://ytsongx.vercel.app/" target="_blank" rel="noreferrer">
          ytsongx.vercel.app
        </a>
      </footer>

      {/* Mobile Bottom Nav */}
      <nav class="ytx-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          class="ytx-bottom-btn"
          classList={{ active: view() === "home" }}
          onClick={() => {
            setView("home");
            setCollectionSongs(null);
          }}
        >
          <i class="ri-compass-3-fill" />
          <span>India</span>
        </button>
        <button
          type="button"
          class="ytx-bottom-btn"
          classList={{ active: view() === "search" }}
          onClick={() => setView("search")}
        >
          <i class="ri-search-2-line" />
          <span>Search</span>
        </button>
        <button
          type="button"
          class="ytx-bottom-btn"
          classList={{ active: view() === "favorites" }}
          onClick={() => setView("favorites")}
        >
          <i class="ri-heart-fill" />
          <span>Liked</span>
        </button>
        <button
          type="button"
          class="ytx-bottom-btn"
          classList={{ active: view() === "library" }}
          onClick={() => setView("library")}
        >
          <i class="ri-album-fill" />
          <span>Library</span>
        </button>
        <button
          type="button"
          class="ytx-bottom-btn"
          classList={{ active: view() === "settings" }}
          onClick={() => setView("settings")}
        >
          <i class="ri-settings-line" />
          <span>Audio</span>
        </button>
      </nav>

      {/* Save to Playlist Modal */}
      <Show when={playlistModalSong()}>
        {(target) => (
          <div
            class="ytx-modal-backdrop"
            onClick={() => setPlaylistModalSong(null)}
          >
            <div class="ytx-modal" onClick={(e) => e.stopPropagation()}>
              <h4>Save to Playlist</h4>
              <p class="song-sub">{target().title}</p>

              <Show when={state.playlists.length > 0}>
                <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}>
                  <For each={state.playlists}>
                    {(pl) => (
                      <button
                        type="button"
                        class="ytx-outline-btn"
                        style={{ "text-align": "left" }}
                        onClick={() => {
                          addSongToPlaylist(pl.id, target());
                          setPlaylistModalSong(null);
                        }}
                      >
                        {pl.name} ({pl.songs.length})
                      </button>
                    )}
                  </For>
                </div>
              </Show>

              <form
                class="ytx-inline-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const pl = createPlaylist(newPlaylistName());
                  if (pl) {
                    addSongToPlaylist(pl.id, target());
                    setNewPlaylistName("");
                    setPlaylistModalSong(null);
                  }
                }}
              >
                <input
                  type="text"
                  class="ytx-text-input"
                  placeholder="New playlist name"
                  value={newPlaylistName()}
                  onInput={(e) => setNewPlaylistName(e.currentTarget.value)}
                />
                <button type="submit" class="ytx-solid-btn">
                  Add
                </button>
              </form>

              <button
                type="button"
                class="ytx-link-btn"
                onClick={() => setPlaylistModalSong(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Show>

      {/* Toast */}
      <Show when={state.toast}>
        <div class="ytx-toast" role="status">
          {state.toast}
        </div>
      </Show>
    </div>
  );
}
