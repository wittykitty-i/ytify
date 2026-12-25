import { createEffect, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import "./ytsongx.css";
import {
  CATEGORIES,
  PODCAST_TOPICS,
  YT_PODCAST_NICHES,
  extractYouTubeId,
  extractYouTubePlaylistId,
  formatTime,
  parseDurationText,
  type AppView,
  type AudioQuality,
  type CategoryKey,
  type FeaturedCard,
  type MusicChannel,
  type PodcastTopicKey,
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
  preloadYtApi,
  reloadYtPlayback,
  removeFromQueue,
  removeSongFromPlaylist,
  saveImportedPlaylist,
  seekTo,
  setCoverStyle,
  setPlaybackRate,
  setQuality,
  setStreamMode,
  setVolume,
  showToast,
  state,
  stopYtPlayback,
  toggleFavorite,
  toggleMute,
  togglePlay,
  toggleShuffle,
} from "./audioStore";
import BrandLogo, { BrandWordmark } from "./components/BrandLogo";
import Footer from "./components/Footer";
import {
  MusicChannelsShelf,
  PopularPodcastsShelf,
} from "./components/HomeShowcases";
import LegalPages, { type LegalPageKey } from "./components/LegalPages";
import PlayerBar from "./components/PlayerBar";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const BASE_ORIGIN = "https://ytsongx.vercel.app";

const INDEX_ROBOTS =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
const NOINDEX_ROBOTS = "noindex, follow";

const VIEW_SEO: Record<
  AppView,
  { path: string; title: string; description: string; ogDesc: string; robots: string }
> = {
  home: {
    path: "/",
    title: "YTSongX — Pure Audio. Every Beat of India.",
    description:
      "Stream Trending, Hindi, Kannada, Telugu, Tamil, Punjabi & Malayalam songs, official music labels, and Indian podcasts on YTSongX. No account needed.",
    ogDesc: "Stream Indian music, 12 official labels & podcasts free. No account needed.",
    robots: INDEX_ROBOTS,
  },
  podcasts: {
    path: "/podcasts",
    title: "Indian Podcasts — YTSongX",
    description:
      "Listen to popular Indian YouTube Podcasts across 16 niches and Audio Shows in Hindi, Kannada, Telugu, Tamil, Finance, Tech, Comedy, and Stories.",
    ogDesc: "Listen to top Indian YouTube Podcasts & Audio Shows free. No account needed.",
    robots: INDEX_ROBOTS,
  },
  search: {
    path: "/search",
    title: "Search Music & Podcasts — YTSongX",
    description:
      "Search Indian songs, albums, artists, official music channels, and full-length podcasts instantly on YTSongX.",
    ogDesc: "Search Indian songs, official labels & podcasts instantly on YTSongX.",
    robots: NOINDEX_ROBOTS,
  },
  library: {
    path: "/library",
    title: "Your Library & Playlists — YTSongX",
    description:
      "Manage your local playlists and import YouTube or YouTube Music playlists directly inside your browser with zero accounts.",
    ogDesc: "Manage local playlists & import YouTube playlists inside your browser.",
    robots: NOINDEX_ROBOTS,
  },
  favorites: {
    path: "/favorites",
    title: "Favorites — YTSongX",
    description:
      "Your saved favorite Indian songs and podcast episodes stored privately in your browser on YTSongX.",
    ogDesc: "Your saved favorite songs & podcasts stored privately in your browser.",
    robots: NOINDEX_ROBOTS,
  },
  history: {
    path: "/history",
    title: "Listening History — YTSongX",
    description: "Recently played songs and podcast episodes stored locally on your device.",
    ogDesc: "Recently played songs & podcast episodes stored locally on your device.",
    robots: NOINDEX_ROBOTS,
  },
  settings: {
    path: "/settings",
    title: "Settings — YTSongX",
    description: "Customize audio quality, artwork color style, and playback settings on YTSongX.",
    ogDesc: "Customize audio quality, artwork style & playback settings on YTSongX.",
    robots: NOINDEX_ROBOTS,
  },
  queue: {
    path: "/queue",
    title: "Up Next Queue — YTSongX",
    description: "View and manage your current YTSongX playback queue.",
    ogDesc: "View and manage your current YTSongX playback queue.",
    robots: NOINDEX_ROBOTS,
  },
  about: {
    path: "/about",
    title: "About YTSongX — Pure Audio. Every Beat of India.",
    description:
      "Learn about YTSongX, an independent, privacy-first web audio player created by Kaushik Bangera for Indian music and podcasts.",
    ogDesc: "About YTSongX, a privacy-first Indian music & podcast web player.",
    robots: INDEX_ROBOTS,
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy — YTSongX",
    description:
      "Read YTSongX's privacy-first policy. No accounts, no tracking, and browser-only storage for your library and preferences.",
    ogDesc: "Zero accounts, zero tracking & browser-only storage on YTSongX.",
    robots: INDEX_ROBOTS,
  },
  terms: {
    path: "/terms",
    title: "Terms & Conditions — YTSongX",
    description: "Terms and conditions for using YTSongX, an independent web audio player.",
    ogDesc: "Terms and conditions for using the YTSongX web audio player.",
    robots: INDEX_ROBOTS,
  },
  disclaimer: {
    path: "/disclaimer",
    title: "Disclaimer — YTSongX",
    description:
      "YTSongX does not host or own copyrighted media. Streams are retrieved from publicly accessible sources.",
    ogDesc: "Legal & streaming disclaimer for the independent YTSongX web player.",
    robots: INDEX_ROBOTS,
  },
  contact: {
    path: "/contact",
    title: "Contact — YTSongX",
    description:
      "Get in touch with YTSongX creator Kaushik Bangera for feedback, bug reports, or rights-holder inquiries.",
    ogDesc: "Contact YTSongX creator Kaushik Bangera for support or inquiries.",
    robots: INDEX_ROBOTS,
  },
  sitemap: {
    path: "/sitemap",
    title: "Sitemap — YTSongX",
    description:
      "Browse the complete YTSongX HTML sitemap, regional Indian music feeds, podcast categories, and XML sitemap files.",
    ogDesc: "Complete directory of YTSongX pages, feeds, podcasts & XML sitemaps.",
    robots: INDEX_ROBOTS,
  },
};

function viewFromPathname(pathname: string): AppView {
  const clean = pathname.replace(/\/+$/, "") || "/";
  for (const [k, meta] of Object.entries(VIEW_SEO) as Array<
    [AppView, { path: string }]
  >) {
    if (meta.path === clean) return k;
  }
  return "home";
}

interface FeedResponse {
  category: string;
  title: string;
  featured: FeaturedCard[];
  songs: Song[];
}

export default function App() {
  const initialParams =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const initialQuery = initialParams?.get("q")?.trim() || "";
  const initialView: AppView = initialQuery
    ? "search"
    : typeof window !== "undefined"
      ? viewFromPathname(window.location.pathname)
      : "home";
  const [view, setView] = createSignal<AppView>(initialView);
  const [category, setCategory] = createSignal<CategoryKey>("trending");
  const [feedTitle, setFeedTitle] = createSignal("Trending Across India");
  const [featured, setFeatured] = createSignal<FeaturedCard[]>([]);
  const [songs, setSongs] = createSignal<Song[]>([]);
  const [feedLoading, setFeedLoading] = createSignal(true);
  const [feedError, setFeedError] = createSignal("");

  const [activeCollectionTitle, setActiveCollectionTitle] = createSignal("");
  const [activeCollectionIsYT, setActiveCollectionIsYT] = createSignal(false);
  const [collectionSongs, setCollectionSongs] = createSignal<Song[] | null>(null);

  const [searchInput, setSearchInput] = createSignal("");
  const [searchSongs, setSearchSongs] = createSignal<Song[]>([]);
  const [searchFeatured, setSearchFeatured] = createSignal<FeaturedCard[]>([]);
  const [searchLoading, setSearchLoading] = createSignal(false);
  const [lastQuery, setLastQuery] = createSignal("");

  const [newPlaylistName, setNewPlaylistName] = createSignal("");
  const [importUrl, setImportUrl] = createSignal("");
  const [importLoading, setImportLoading] = createSignal(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = createSignal<string | null>(null);
  const [playlistModalSong, setPlaylistModalSong] = createSignal<Song | null>(null);

  const [podcastTopic, setPodcastTopic] = createSignal<PodcastTopicKey>("trending");
  const [podcastTitle, setPodcastTitle] = createSignal("Top Indian Podcasts");
  const [podcastShows, setPodcastShows] = createSignal<
    Array<{
      id: string;
      title: string;
      subtitle: string;
      image: string;
      language: string;
      query: string;
    }>
  >([]);
  const [podcastEpisodes, setPodcastEpisodes] = createSignal<Song[]>([]);
  const [podcastQuery, setPodcastQuery] = createSignal("");
  const [podcastLoading, setPodcastLoading] = createSignal(false);
  const [podcastError, setPodcastError] = createSignal("");

  const [podcastSource, setPodcastSource] = createSignal<"youtube" | "audio">("youtube");
  const [ytPodNiche, setYtPodNiche] = createSignal("all");
  const [ytPodTitle, setYtPodTitle] = createSignal("Popular Indian Podcasts");
  const [ytPodEpisodes, setYtPodEpisodes] = createSignal<Song[]>([]);
  const [ytPodLoading, setYtPodLoading] = createSignal(false);
  const [ytPodError, setYtPodError] = createSignal("");

  const [musicChannels, setMusicChannels] = createSignal<MusicChannel[]>([]);
  const [channelsLoading, setChannelsLoading] = createSignal(false);
  const [activeChannel, setActiveChannel] = createSignal<MusicChannel | null>(null);
  const [ytMinimized, setYtMinimized] = createSignal(false);

  const feedCache = new Map<string, FeedResponse>();
  const podcastCache = new Map<
    string,
    { title: string; shows: typeof podcastShows extends () => infer T ? T : never; episodes: Song[] }
  >();
  const ytPodCache = new Map<string, { title: string; episodes: Song[] }>();
  const channelSongsCache = new Map<string, { channel: MusicChannel; songs: Song[] }>();

  const greetingPrefix = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const isLegalPage = (): LegalPageKey | null => {
    const v = view();
    if (
      v === "about" ||
      v === "privacy" ||
      v === "terms" ||
      v === "disclaimer" ||
      v === "contact" ||
      v === "sitemap"
    ) {
      return v;
    }
    return null;
  };

  async function loadPodcasts(
    topic: PodcastTopicKey,
    customQ = "",
    force = false,
  ) {
    const q = customQ.trim();
    setPodcastTopic(topic);
    setPodcastError("");
    const cacheKey = q ? `q:${q.toLowerCase()}` : `t:${topic}`;
    if (!force && podcastCache.has(cacheKey)) {
      const c = podcastCache.get(cacheKey)!;
      setPodcastTitle(c.title);
      setPodcastShows(c.shows);
      setPodcastEpisodes(c.episodes);
      setPodcastLoading(false);
      return;
    }

    setPodcastLoading(true);
    try {
      const params = new URLSearchParams({ topic });
      if (q) params.set("q", q);
      if (force) params.set("refresh", "1");
      const res = await fetch(`/api/podcasts?${params.toString()}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        title?: string;
        shows?: Array<{
          id: string;
          title: string;
          subtitle: string;
          image: string;
          language: string;
          query: string;
        }>;
        episodes?: Song[];
      };
      const shows = Array.isArray(data.shows) ? data.shows : [];
      const eps = Array.isArray(data.episodes) ? data.episodes : [];
      const title = data.title || "Top Indian Podcasts";
      setPodcastTitle(title);
      setPodcastShows(shows);
      setPodcastEpisodes(eps);
      if (eps.length > 0) {
        podcastCache.set(cacheKey, { title, shows, episodes: eps });
      } else {
        setPodcastError("No podcast episodes found. Try another topic or search term.");
      }
    } catch {
      setPodcastError("Could not load podcasts right now. Click refresh to retry.");
    } finally {
      setPodcastLoading(false);
    }
  }

  async function loadYouTubePodcasts(
    niche: string,
    customQ = "",
    force = false,
  ) {
    const q = customQ.trim();
    setYtPodNiche(niche);
    setYtPodError("");
    const cacheKey = q ? `q:${q.toLowerCase()}` : `n:${niche}`;
    if (!force && ytPodCache.has(cacheKey)) {
      const c = ytPodCache.get(cacheKey)!;
      setYtPodTitle(c.title);
      setYtPodEpisodes(c.episodes);
      setYtPodLoading(false);
      return;
    }

    setYtPodLoading(true);
    try {
      const params = new URLSearchParams({ niche });
      if (q) params.set("q", q);
      if (force) params.set("refresh", "1");
      const res = await fetch(`/api/yt-podcasts?${params.toString()}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        title?: string;
        episodes?: Song[];
      };
      const eps = Array.isArray(data.episodes) ? data.episodes : [];
      const title = data.title || "Popular Indian Podcasts";
      setYtPodTitle(title);
      setYtPodEpisodes(eps);
      if (eps.length > 0) {
        ytPodCache.set(cacheKey, { title, episodes: eps });
      } else {
        setYtPodError("No YouTube podcast episodes found for this filter.");
      }
    } catch {
      setYtPodError("Could not load YouTube podcasts right now. Click refresh to retry.");
    } finally {
      setYtPodLoading(false);
    }
  }

  async function loadMusicChannels() {
    if (musicChannels().length > 0) return;
    setChannelsLoading(true);
    try {
      const res = await fetch("/api/music-channels", {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { channels?: MusicChannel[] };
      if (Array.isArray(data.channels)) {
        setMusicChannels(data.channels);
      }
    } catch {
      // Keep carousel gracefully empty on transient failure
    } finally {
      setChannelsLoading(false);
    }
  }

  async function openMusicChannel(ch: MusicChannel, force = false) {
    setView("home");
    setActiveChannel(ch);
    setActiveCollectionTitle(ch.name);
    setActiveCollectionIsYT(true);
    setFeedError("");

    if (!force && channelSongsCache.has(ch.id)) {
      const c = channelSongsCache.get(ch.id)!;
      setCollectionSongs(c.songs);
      setFeedLoading(false);
      return;
    }

    setCollectionSongs([]);
    setFeedLoading(true);
    try {
      const params = new URLSearchParams({ id: ch.id });
      if (force) params.set("refresh", "1");
      const res = await fetch(`/api/music-channels?${params.toString()}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        channel?: MusicChannel;
        songs?: Song[];
      };
      const list = Array.isArray(data.songs) ? data.songs : [];
      const resolvedChannel = data.channel || ch;
      setActiveChannel(resolvedChannel);
      setActiveCollectionTitle(resolvedChannel.name);
      setCollectionSongs(list);
      if (list.length > 0) {
        channelSongsCache.set(ch.id, { channel: resolvedChannel, songs: list });
      } else {
        setFeedError(`No recent uploads found for ${ch.name}.`);
      }
    } catch {
      setFeedError(`Could not load songs from ${ch.name} right now.`);
      setCollectionSongs([]);
    } finally {
      setFeedLoading(false);
    }
  }

  async function loadCategory(cat: CategoryKey, force = false) {
    setCategory(cat);
    setCollectionSongs(null);
    setActiveCollectionTitle("");
    setActiveCollectionIsYT(false);
    setActiveChannel(null);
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
    setActiveCollectionIsYT(false);
    setActiveChannel(null);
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

  async function fetchYouTubePlaylist(rawInput: string) {
    const plId = extractYouTubePlaylistId(rawInput);
    if (!plId) {
      showToast("Paste a valid YouTube or YT Music playlist link");
      return;
    }

    setImportLoading(true);
    setFeedLoading(true);
    setFeedError("");
    setView("home");
    setCollectionSongs(null);
    setActiveCollectionIsYT(true);
    setActiveChannel(null);
    setActiveCollectionTitle("Loading YouTube Playlist...");

    try {
      const res = await fetch(
        `/api/playlist?id=${encodeURIComponent(plId)}&all=true`,
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        id?: string;
        name?: string;
        author?: string;
        items?: Array<{
          id?: string;
          title?: string;
          author?: string;
          duration?: string;
          subtext?: string;
        }>;
      };

      const rawItems = Array.isArray(data.items) ? data.items : [];
      const mapped: Song[] = rawItems
        .filter((it) => typeof it.id === "string" && /^[a-zA-Z0-9_-]{11}$/.test(it.id))
        .map((it) => {
          const vid = it.id!;
          const cleanArtist = (it.author || "YouTube Music")
            .replace(/\s*-\s*Topic$/i, "")
            .trim();
          return {
            id: `yt:${vid}`,
            rawId: vid,
            title: (it.title || "Untitled Track").trim(),
            artist: cleanArtist || "YouTube Music",
            album: data.name || "Shared Playlist",
            language: "YouTube",
            duration: parseDurationText(it.duration),
            image: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
            source: "youtube" as const,
            proxyUrl: `/api/stream?id=${encodeURIComponent(vid)}&q=${state.quality}`,
          };
        });

      const title =
        data.name && data.name !== "Unknown Playlist"
          ? data.name
          : "YouTube Playlist";
      setActiveCollectionTitle(title);
      setCollectionSongs(mapped);
      setImportUrl("");
      setSearchInput("");

      if (mapped.length === 0) {
        setFeedError(
          "No playable songs found. Make sure the playlist is Public or Unlisted in YouTube / YT Music.",
        );
      } else {
        showToast(`Loaded ${mapped.length} songs from "${title}"`);
      }
    } catch {
      setCollectionSongs([]);
      setFeedError(
        "Could not fetch this playlist. Ensure it is set to Public or Unlisted and try again.",
      );
      showToast("Failed to fetch YouTube playlist");
    } finally {
      setImportLoading(false);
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

    const plId = extractYouTubePlaylistId(raw);
    if (plId) {
      await fetchYouTubePlaylist(raw);
      return;
    }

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

  function goHome() {
    setView("home");
    setCollectionSongs(null);
    setActiveCollectionTitle("");
    setActiveCollectionIsYT(false);
    setActiveChannel(null);
  }

  const displayedSongs = () =>
    collectionSongs() !== null ? collectionSongs()! : songs();

  const heroSong = () => state.current || displayedSongs()[0] || null;
  const bannerSong = () => displayedSongs()[0] || state.current || null;

  const currentPlaylist = () =>
    state.playlists.find((p) => p.id === selectedPlaylistId()) || null;

  const railPlayedSongs = () =>
    state.history.length > 0 ? state.history.slice(0, 4) : songs().slice(0, 4);

  const activeCategoryLabel = () =>
    CATEGORIES.find((c) => c.key === category())?.label || "Trending";

  onMount(() => {
    if (initialQuery) {
      setSearchInput(initialQuery);
      void runSearch();
    } else if (initialView === "podcasts") {
      void loadPodcasts("trending");
    }

    const onPopState = () => {
      setView(viewFromPathname(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    onCleanup(() => window.removeEventListener("popstate", onPopState));

    void loadCategory("trending");
    void loadYouTubePodcasts("all");
    void loadMusicChannels();
    // Pre-warm YouTube IFrame API so clicking any podcast or YouTube song
    // starts immediately inside the user's click gesture.
    void preloadYtApi().catch(() => {});
  });

  createEffect(() => {
    const v = view();
    const meta = VIEW_SEO[v];
    if (!meta || typeof document === "undefined") return;

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute("content", content);
    };

    const canonicalUrl = `${BASE_ORIGIN}${meta.path}`;
    document.title = meta.title;
    setMeta('meta[name="description"]', meta.description);
    setMeta('meta[name="robots"]', meta.robots);
    setMeta('meta[name="googlebot"]', meta.robots);
    setMeta('meta[property="og:title"]', meta.title);
    setMeta('meta[property="og:description"]', meta.ogDesc);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[name="twitter:title"]', meta.title);
    setMeta('meta[name="twitter:description"]', meta.ogDesc);
    setMeta('meta[name="twitter:url"]', canonicalUrl);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute("href", canonicalUrl);

    const activeQ = lastQuery() || (v === "search" ? initialQuery : "");
    const nextUrl =
      v === "search" && activeQ
        ? `${meta.path}?q=${encodeURIComponent(activeQ)}`
        : meta.path;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState({}, "", nextUrl);
    }
  });

  function renderTrackTable(
    list: Song[],
    options?: { allowRemove?: (song: Song) => void; hideAdd?: boolean },
  ) {
    return (
      <div class="ytx-table-wrap">
        <div class="ytx-table-head" aria-hidden="true">
          <span>#</span>
          <span>Title</span>
          <span class="ytx-col-artist">Artist</span>
          <span class="ytx-col-time">Time</span>
          <span class="ytx-col-album">Album</span>
          <span />
        </div>
        <For each={list}>
          {(song, idx) => {
            const isCurrent = () => state.current?.id === song.id;
            const fav = () => isFavorite(song.id);
            return (
              <div
                class="ytx-track-row"
                classList={{ active: isCurrent() }}
                role="button"
                tabindex="0"
                onClick={() => handleSongRowPlay(song, list)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleSongRowPlay(song, list);
                  }
                }}
              >
                <span class="ytx-col-idx">
                  <Show
                    when={isCurrent() && state.isPlaying}
                    fallback={String(idx() + 1).padStart(2, "0")}
                  >
                    <span class="ytx-eq" aria-label="Playing">
                      <span />
                      <span />
                      <span />
                    </span>
                  </Show>
                </span>

                <div class="ytx-col-title">
                  <img
                    src={song.image || "/ytsongx-logo.jpg"}
                    alt=""
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    class="ytx-row-thumb"
                    classList={{ "is-mono": state.coverStyle === "mono" }}
                    onError={(e) => {
                      e.currentTarget.src = "/ytsongx-logo.jpg";
                    }}
                  />
                  <span class="ytx-cell-text ytx-title-main">{song.title}</span>
                </div>

                <span class="ytx-cell-text ytx-col-artist">{song.artist}</span>
                <span class="ytx-col-time">
                  {song.duration > 0 ? formatTime(song.duration) : "—"}
                </span>
                <span class="ytx-cell-text ytx-col-album">
                  {song.album || song.language}
                </span>

                <div
                  class="ytx-col-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    class="row-icon-btn"
                    classList={{ "is-active": fav() }}
                    aria-label={fav() ? "Remove favorite" : "Add favorite"}
                    onClick={() => toggleFavorite(song)}
                  >
                    <i class={fav() ? "ri-heart-fill" : "ri-heart-line"} />
                  </button>
                  <Show
                    when={options?.allowRemove}
                    fallback={
                      <Show when={!options?.hideAdd}>
                        <button
                          type="button"
                          class="row-icon-btn"
                          aria-label="Add to playlist"
                          title="Add to playlist"
                          onClick={() => setPlaylistModalSong(song)}
                        >
                          <i class="ri-play-list-add-fill" />
                        </button>
                      </Show>
                    }
                  >
                    {(removeFn) => (
                      <button
                        type="button"
                        class="row-icon-btn"
                        aria-label="Remove song"
                        title="Remove"
                        onClick={() => removeFn()(song)}
                      >
                        <i class="ri-delete-bin-2-line" />
                      </button>
                    )}
                  </Show>
                </div>
              </div>
            );
          }}
        </For>
      </div>
    );
  }

  return (
    <div class="ytx-app-frame">
      <div class="ytx-window">
        {/* ======================== LEFT SIDEBAR ======================== */}
        <aside class="ytx-sidebar" aria-label="Primary navigation">
          <button
            type="button"
            class="ytx-brand"
            onClick={goHome}
            aria-label="YTSongX Home"
          >
            <BrandLogo isPlaying={state.isPlaying} size={36} />
            <span class="ytx-brand-stack">
              <BrandWordmark isPlaying={state.isPlaying} size="md" />
              <span class="ytx-brand-sub">Pure Audio · India</span>
            </span>
          </button>

          <form class="ytx-search-form" onSubmit={runSearch} role="search">
            <i class="ri-search-2-line ytx-search-icon" aria-hidden="true" />
            <input
              type="search"
              class="ytx-search-input"
              placeholder="Search or YT link..."
              value={searchInput()}
              onInput={(e) => setSearchInput(e.currentTarget.value)}
              aria-label="Search songs or paste YouTube playlist link"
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

          <nav class="ytx-nav-section" aria-label="Menu">
            <span class="ytx-nav-label">
              <span>Menu</span>
              <span>5</span>
            </span>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "home" }}
              onClick={goHome}
            >
              <i class={view() === "home" ? "ri-compass-3-fill" : "ri-compass-3-line"} />
              <span>Home</span>
            </button>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "podcasts" }}
              onClick={() => {
                setView("podcasts");
                if (podcastEpisodes().length === 0 && !podcastLoading()) {
                  void loadPodcasts(podcastTopic());
                }
              }}
            >
              <i class="ri-radio-line" />
              <span>Podcasts</span>
              <span class="ytx-nav-badge">new</span>
            </button>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "search" }}
              onClick={() => setView("search")}
            >
              <i class="ri-search-2-line" />
              <span>Search</span>
            </button>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "favorites" }}
              onClick={() => setView("favorites")}
            >
              <i class={view() === "favorites" ? "ri-heart-fill" : "ri-heart-line"} />
              <span>Favorites</span>
              <Show when={state.favorites.length > 0}>
                <span class="ytx-nav-count">{state.favorites.length}</span>
              </Show>
            </button>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "queue" }}
              onClick={() => setView("queue")}
            >
              <i class="ri-play-list-2-fill" />
              <span>Queue</span>
              <Show when={state.queue.length > 0}>
                <span class="ytx-nav-badge">{state.queue.length}</span>
              </Show>
            </button>
          </nav>

          <nav class="ytx-nav-section" aria-label="Library">
            <span class="ytx-nav-label">
              <span>Library</span>
              <span>3</span>
            </span>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "library" }}
              onClick={() => {
                setView("library");
                setSelectedPlaylistId(null);
              }}
            >
              <i class="ri-album-fill" />
              <span>Playlists</span>
              <Show when={state.playlists.length > 0}>
                <span class="ytx-nav-dot" aria-hidden="true" />
              </Show>
            </button>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "history" }}
              onClick={() => setView("history")}
            >
              <i class="ri-memories-fill" />
              <span>History</span>
            </button>
            <button
              type="button"
              class="ytx-nav-item"
              classList={{ active: view() === "settings" }}
              onClick={() => setView("settings")}
            >
              <i class="ri-settings-line" />
              <span>Settings</span>
            </button>
          </nav>

          <div class="ytx-side-foot">
            <span class="ytx-side-avatar" aria-hidden="true">
              <i class="ri-radio-line" />
            </span>
            <div class="ytx-side-meta">
              <p class="ytx-side-title">Indian Audio</p>
              <p class="ytx-side-sub">{state.quality} kbps · Local library</p>
            </div>
          </div>
        </aside>

        {/* ======================== CENTER COLUMN ======================== */}
        <section class="ytx-main">
          {/* Mobile Header */}
          <div class="ytx-mobile-bar">
            <button
              type="button"
              class="ytx-brand"
              onClick={goHome}
              aria-label="YTSongX Home"
            >
              <BrandLogo isPlaying={state.isPlaying} size={32} />
              <span class="ytx-brand-stack">
                <BrandWordmark isPlaying={state.isPlaying} size="sm" />
              </span>
            </button>
            <form
              class="ytx-search-form"
              style={{ flex: "1 1 auto", "max-width": "260px", height: "34px" }}
              onSubmit={runSearch}
              role="search"
            >
              <i class="ri-search-2-line ytx-search-icon" aria-hidden="true" />
              <input
                type="search"
                class="ytx-search-input"
                placeholder="Search or YT link"
                value={searchInput()}
                onInput={(e) => setSearchInput(e.currentTarget.value)}
                aria-label="Search songs or paste YouTube playlist link"
              />
            </form>
          </div>

          {/* HOME VIEW */}
          <Show when={view() === "home"}>
            <Show
              when={collectionSongs() === null}
              fallback={
                <Show
                  when={activeChannel()}
                  fallback={
                    <div class="ytx-main-top">
                      <div>
                        <p class="ytx-eyebrow">Collection</p>
                        <h1 class="ytx-heading">{activeCollectionTitle()}</h1>
                      </div>
                      <button
                        type="button"
                        class="ytx-link-btn"
                        onClick={() => {
                          setCollectionSongs(null);
                          setActiveCollectionTitle("");
                          setActiveCollectionIsYT(false);
                          setActiveChannel(null);
                        }}
                      >
                        ← Back to charts
                      </button>
                    </div>
                  }
                >
                  {(ch) => (
                    <section
                      class="ytx-channel-banner"
                      style={{ "--ch-accent": ch().accent }}
                      aria-label={ch().name}
                    >
                      <img
                        src={ch().avatar || "/ytsongx-logo.jpg"}
                        alt={ch().name}
                        referrerPolicy="no-referrer"
                        class="ytx-channel-banner-avatar"
                        classList={{ "is-mono": state.coverStyle === "mono" }}
                        onError={(e) => {
                          e.currentTarget.src = "/ytsongx-logo.jpg";
                        }}
                      />
                      <div class="ytx-channel-banner-meta">
                        <p class="ytx-eyebrow">Official Music Channel</p>
                        <h1 class="ytx-channel-banner-title">
                          <span>{ch().name}</span>
                          <svg
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
                            fill="currentColor"
                            class="ytx-ch-verified"
                            aria-label="Verified official label"
                          >
                            <path d="M12 2l2.4 2.1 3.2-.2 1.1 3 2.8 1.6-.9 3.1.9 3.1-2.8 1.6-1.1 3-3.2-.2L12 22l-2.4-2.1-3.2.2-1.1-3L2.5 15.5l.9-3.1-.9-3.1L5.3 7.7l1.1-3 3.2.2L12 2zm-1.1 13.6l5-5-1.4-1.4-3.6 3.6-1.7-1.7-1.4 1.4 3.1 3.1z" />
                          </svg>
                        </h1>
                        <p class="ytx-channel-banner-sub">
                          {ch().subscribers} · {ch().language}
                        </p>
                      </div>
                      <div class="ytx-channel-banner-actions">
                        <Show when={displayedSongs().length > 0}>
                          <button
                            type="button"
                            class="ytx-solid-btn"
                            onClick={() => playAll(displayedSongs())}
                          >
                            Play All
                          </button>
                        </Show>
                        <button
                          type="button"
                          class="ytx-outline-btn"
                          onClick={() => void openMusicChannel(ch(), true)}
                        >
                          Refresh ↻
                        </button>
                        <button
                          type="button"
                          class="ytx-link-btn"
                          onClick={() => {
                            setCollectionSongs(null);
                            setActiveCollectionTitle("");
                            setActiveCollectionIsYT(false);
                            setActiveChannel(null);
                          }}
                        >
                          ← Back to charts
                        </button>
                      </div>
                    </section>
                  )}
                </Show>
              }
            >
              <div class="ytx-main-top ytx-greeting-row">
                <h1 class="ytx-greeting">
                  <span class="ytx-greeting-muted">{greetingPrefix()},</span>{" "}
                  <span class="ytx-greeting-brand">YTSongX</span>
                </h1>
                <button
                  type="button"
                  class="ytx-link-btn"
                  onClick={() => {
                    void loadCategory(category(), true);
                    void loadYouTubePodcasts(ytPodNiche(), "", true);
                  }}
                >
                  Refresh ↻
                </button>
              </div>
            </Show>

            {/* Mobile Language Chips */}
            <div class="ytx-mobile-tags" role="tablist" aria-label="Languages">
              <For each={CATEGORIES}>
                {(cat) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={category() === cat.key && collectionSongs() === null}
                    class="ytx-tag-btn"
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

            {/* Hero Banner */}
            <Show when={collectionSongs() === null && bannerSong()}>
              {(lead) => (
                <div class="ytx-hero-card">
                  <img
                    src={lead().image || "/ytsongx-logo.jpg"}
                    alt=""
                    referrerPolicy="no-referrer"
                    class="ytx-hero-bg"
                    classList={{ "is-mono": state.coverStyle === "mono" }}
                    onError={(e) => {
                      e.currentTarget.src = "/ytsongx-logo.jpg";
                    }}
                  />
                  <div class="ytx-hero-scrim" aria-hidden="true" />
                  <div class="ytx-hero-content">
                    <div>
                      <p class="ytx-hero-kicker">
                        {activeCategoryLabel()} Spotlight · {lead().language}
                      </p>
                      <h2 class="ytx-hero-title">{lead().title}</h2>
                      <p class="ytx-hero-artist">{lead().artist}</p>
                    </div>
                    <div class="ytx-hero-actions">
                      <button
                        type="button"
                        class="ytx-btn-play"
                        onClick={() => handleSongRowPlay(lead(), displayedSongs())}
                      >
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
                          <Show
                            when={state.current?.id === lead().id && state.isPlaying}
                            fallback={<polygon points="6,4 20,12 6,20" />}
                          >
                            <rect x="6" y="4" width="4.5" height="16" rx="1" />
                            <rect x="13.5" y="4" width="4.5" height="16" rx="1" />
                          </Show>
                        </svg>
                        <span>
                          {state.current?.id === lead().id && state.isPlaying
                            ? "Pause"
                            : "Play"}
                        </span>
                      </button>
                      <button
                        type="button"
                        class="ytx-btn-ghost"
                        onClick={() => playAll(displayedSongs())}
                      >
                        Play All
                      </button>
                    </div>
                  </div>
                  <div class="ytx-hero-stat">
                    <span>Indian Charts</span>
                    <strong class="tabular">{displayedSongs().length} tracks</strong>
                  </div>
                </div>
              )}
            </Show>

            {/* Featured Charts Strip */}
            <Show when={collectionSongs() === null && featured().length > 0}>
              <div class="ytx-cards-row">
                <For each={featured().slice(0, 8)}>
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

            {/* Popular Indian Podcasts & Official Music Channels Shelves */}
            <Show when={collectionSongs() === null}>
              <PopularPodcastsShelf
                title="Popular Indian Podcasts"
                niches={YT_PODCAST_NICHES.slice(0, 6)}
                activeNiche={ytPodNiche()}
                episodes={ytPodEpisodes()}
                loading={ytPodLoading()}
                currentId={state.current?.id}
                isPlaying={state.isPlaying}
                coverMono={state.coverStyle === "mono"}
                isFav={isFavorite}
                onSelectNiche={(n) => void loadYouTubePodcasts(n)}
                onPlay={(ep, list) => handleSongRowPlay(ep, list)}
                onToggleFav={(ep) => toggleFavorite(ep)}
                onSeeAll={() => {
                  setPodcastSource("youtube");
                  setView("podcasts");
                }}
              />

              <MusicChannelsShelf
                channels={musicChannels()}
                loading={channelsLoading()}
                coverMono={state.coverStyle === "mono"}
                activeChannelId={activeChannel()?.id || null}
                onSelectChannel={(ch) => void openMusicChannel(ch)}
              />
            </Show>

            {/* Tracklist Header */}
            <div class="ytx-list-header">
              <h2 class="ytx-list-title">
                {collectionSongs() !== null
                  ? "Tracks"
                  : feedTitle() || "Playlist"}{" "}
                ({displayedSongs().length})
              </h2>
              <Show when={displayedSongs().length > 0}>
                <div class="ytx-list-actions">
                  <Show when={activeCollectionIsYT()}>
                    <button
                      type="button"
                      class="ytx-outline-btn"
                      onClick={() => {
                        const saved = saveImportedPlaylist(
                          activeCollectionTitle(),
                          displayedSongs(),
                        );
                        if (saved) {
                          setSelectedPlaylistId(saved.id);
                          setView("library");
                        }
                      }}
                    >
                      Save to Library
                    </button>
                  </Show>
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
                {renderTrackTable(displayedSongs())}
              </Show>
            </Show>
          </Show>

          {/* SEARCH VIEW */}
          <Show when={view() === "search"}>
            <div class="ytx-main-top">
              <div>
                <p class="ytx-eyebrow">Discover</p>
                <h1 class="ytx-heading">
                  {lastQuery() ? `"${lastQuery()}"` : "Search India"}
                </h1>
              </div>
              <button
                type="button"
                class="ytx-link-btn"
                onClick={() => setView("home")}
              >
                Back to Trending
              </button>
            </div>

            <form class="ytx-inline-form" onSubmit={runSearch}>
              <input
                type="text"
                class="ytx-text-input"
                placeholder="Search songs, artists, or paste a YouTube / YT Music link..."
                value={searchInput()}
                onInput={(e) => setSearchInput(e.currentTarget.value)}
              />
              <button type="submit" class="ytx-solid-btn">
                Search
              </button>
            </form>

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
                        : "Type any song, singer, movie, or paste a shared YouTube playlist link."}
                    </span>
                  </div>
                }
              >
                {renderTrackTable(searchSongs())}
              </Show>
            </Show>
          </Show>

          {/* FAVORITES VIEW */}
          <Show when={view() === "favorites"}>
            <div class="ytx-main-top">
              <div>
                <p class="ytx-eyebrow">Saved locally</p>
                <h1 class="ytx-heading">Favorites ({state.favorites.length})</h1>
              </div>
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
              {renderTrackTable(state.favorites)}
            </Show>
          </Show>

          {/* PLAYLISTS VIEW */}
          <Show when={view() === "library"}>
            <Show
              when={currentPlaylist()}
              fallback={
                <>
                  <div class="ytx-main-top">
                    <div>
                      <p class="ytx-eyebrow">Your library</p>
                      <h1 class="ytx-heading">Playlists ({state.playlists.length})</h1>
                    </div>
                  </div>

                  <div class="ytx-settings-group">
                    <p class="ytx-settings-label">Import Shared YouTube / YT Music Playlist</p>
                    <p class="ytx-settings-desc">
                      Paste a playlist link shared from the YouTube or YouTube Music mobile app (Public or Unlisted).
                    </p>
                    <form
                      class="ytx-inline-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void fetchYouTubePlaylist(importUrl());
                      }}
                    >
                      <input
                        type="text"
                        class="ytx-text-input"
                        placeholder="https://music.youtube.com/playlist?list=PL... or playlist ID"
                        value={importUrl()}
                        onInput={(e) => setImportUrl(e.currentTarget.value)}
                      />
                      <button
                        type="submit"
                        class="ytx-solid-btn"
                        disabled={importLoading()}
                      >
                        {importLoading() ? "Loading..." : "Fetch Songs"}
                      </button>
                    </form>
                  </div>

                  <form class="ytx-inline-form" onSubmit={handleCreatePlaylist}>
                    <input
                      type="text"
                      class="ytx-text-input"
                      placeholder="New playlist name (e.g., Kannada Roadtrip)"
                      value={newPlaylistName()}
                      onInput={(e) => setNewPlaylistName(e.currentTarget.value)}
                    />
                    <button type="submit" class="ytx-outline-btn">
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
                    <div class="ytx-playlist-grid">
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
                  <div class="ytx-main-top">
                    <div>
                      <p class="ytx-eyebrow">Playlist</p>
                      <h1 class="ytx-heading">{pl().name}</h1>
                    </div>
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
                    {renderTrackTable(pl().songs, {
                      allowRemove: (song) => removeSongFromPlaylist(pl().id, song.id),
                    })}
                  </Show>
                </>
              )}
            </Show>
          </Show>

          {/* QUEUE VIEW */}
          <Show when={view() === "queue"}>
            <div class="ytx-main-top">
              <div>
                <p class="ytx-eyebrow">Playback</p>
                <h1 class="ytx-heading">Up Next ({state.queue.length})</h1>
              </div>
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
                  <span>Queue is empty. Play any chart to line up tracks.</span>
                </div>
              }
            >
              {renderTrackTable(state.queue, {
                allowRemove: (song) => removeFromQueue(song.id),
              })}
            </Show>
          </Show>

          {/* HISTORY VIEW */}
          <Show when={view() === "history"}>
            <div class="ytx-main-top">
              <div>
                <p class="ytx-eyebrow">Listening log</p>
                <h1 class="ytx-heading">Recently Played ({state.history.length})</h1>
              </div>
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
              {renderTrackTable(state.history)}
            </Show>
          </Show>

          {/* SETTINGS VIEW */}
          <Show when={view() === "settings"}>
            <div class="ytx-main-top">
              <div>
                <p class="ytx-eyebrow">Preferences</p>
                <h1 class="ytx-heading">Settings</h1>
              </div>
            </div>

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
                Switch between original vibrant album colors or monochrome editorial artwork.
              </p>
              <div class="ytx-seg-row">
                <button
                  type="button"
                  class="ytx-cat-btn"
                  classList={{ active: state.coverStyle === "color" }}
                  onClick={() => setCoverStyle("color")}
                >
                  Original Color
                </button>
                <button
                  type="button"
                  class="ytx-cat-btn"
                  classList={{ active: state.coverStyle === "mono" }}
                  onClick={() => setCoverStyle("mono")}
                >
                  Editorial Mono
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
                Pure Audio. Every Beat of India. Designed and developed by{" "}
                <strong>Kaushik Bangera</strong> — Email:{" "}
                <a href="mailto:Kaushik.bangera@myyahoo.com">
                  Kaushik.bangera@myyahoo.com
                </a>{" "}
                · Official site:{" "}
                <a href="https://ytsongx.vercel.app/" target="_blank" rel="noreferrer">
                  https://ytsongx.vercel.app/
                </a>
              </p>
              <div class="ytx-seg-row">
                <For
                  each={[
                    { key: "about", label: "About" },
                    { key: "privacy", label: "Privacy Policy" },
                    { key: "terms", label: "Terms" },
                    { key: "disclaimer", label: "Disclaimer" },
                    { key: "contact", label: "Contact" },
                  ] as Array<{ key: AppView; label: string }>}
                >
                  {(pg) => (
                    <button
                      type="button"
                      class="ytx-outline-btn"
                      onClick={() => {
                        setView(pg.key);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      {pg.label}
                    </button>
                  )}
                </For>
              </div>
            </div>
          </Show>

          {/* PODCASTS VIEW */}
          <Show when={view() === "podcasts"}>
            <div class="ytx-main-top">
              <div>
                <p class="ytx-eyebrow">Audio shows &amp; conversations</p>
                <h1 class="ytx-heading">
                  {podcastSource() === "youtube" ? ytPodTitle() : podcastTitle()}
                </h1>
              </div>
              <div class="ytx-pod-header-actions">
                <div class="ytx-source-toggle" role="tablist" aria-label="Podcast source">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={podcastSource() === "youtube"}
                    class="ytx-source-btn"
                    classList={{ active: podcastSource() === "youtube" }}
                    onClick={() => {
                      setPodcastSource("youtube");
                      if (ytPodEpisodes().length === 0) {
                        void loadYouTubePodcasts(ytPodNiche());
                      }
                    }}
                  >
                    YouTube Podcasts
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={podcastSource() === "audio"}
                    class="ytx-source-btn"
                    classList={{ active: podcastSource() === "audio" }}
                    onClick={() => {
                      setPodcastSource("audio");
                      if (podcastEpisodes().length === 0) {
                        void loadPodcasts(podcastTopic());
                      }
                    }}
                  >
                    Audio Shows
                  </button>
                </div>
                <button
                  type="button"
                  class="ytx-link-btn"
                  onClick={() => {
                    if (podcastSource() === "youtube") {
                      void loadYouTubePodcasts(ytPodNiche(), podcastQuery(), true);
                    } else {
                      void loadPodcasts(podcastTopic(), podcastQuery(), true);
                    }
                  }}
                >
                  Refresh ↻
                </button>
              </div>
            </div>

            <form
              class="ytx-inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (podcastSource() === "youtube") {
                  void loadYouTubePodcasts(ytPodNiche(), podcastQuery());
                } else {
                  void loadPodcasts(podcastTopic(), podcastQuery());
                }
              }}
            >
              <input
                type="text"
                class="ytx-text-input"
                placeholder={
                  podcastSource() === "youtube"
                    ? "Search YouTube podcasts (e.g. Raj Shamani, finance, Kannada)..."
                    : "Search Indian audio shows, hosts, or topics..."
                }
                value={podcastQuery()}
                onInput={(e) => setPodcastQuery(e.currentTarget.value)}
              />
              <button type="submit" class="ytx-solid-btn">
                Find Podcasts
              </button>
            </form>

            <Show
              when={podcastSource() === "youtube"}
              fallback={
                <>
                  <div class="ytx-tags-grid" role="tablist" aria-label="Podcast topics">
                    <For each={PODCAST_TOPICS}>
                      {(t) => (
                        <button
                          type="button"
                          role="tab"
                          aria-selected={podcastTopic() === t.key && !podcastQuery().trim()}
                          class="ytx-tag-btn"
                          classList={{
                            active: podcastTopic() === t.key && !podcastQuery().trim(),
                          }}
                          onClick={() => {
                            setPodcastQuery("");
                            void loadPodcasts(t.key);
                          }}
                        >
                          {t.label}
                        </button>
                      )}
                    </For>
                  </div>

                  <Show when={podcastShows().length > 0}>
                    <div class="ytx-cards-row">
                      <For each={podcastShows()}>
                        {(show) => (
                          <button
                            type="button"
                            class="ytx-card"
                            onClick={() => {
                              setPodcastQuery(show.query);
                              void loadPodcasts(podcastTopic(), show.query);
                            }}
                          >
                            <div class="ytx-card-img-wrap">
                              <img
                                src={show.image || "/ytsongx-logo.jpg"}
                                alt={show.title}
                                referrerPolicy="no-referrer"
                                loading="lazy"
                                class="ytx-card-img"
                                classList={{ "is-mono": state.coverStyle === "mono" }}
                                onError={(e) => {
                                  e.currentTarget.src = "/ytsongx-logo.jpg";
                                }}
                              />
                            </div>
                            <p class="ytx-card-title">{show.title}</p>
                            <p class="ytx-card-sub">{show.subtitle}</p>
                          </button>
                        )}
                      </For>
                    </div>
                  </Show>

                  <div class="ytx-list-header">
                    <h2 class="ytx-list-title">Episodes ({podcastEpisodes().length})</h2>
                    <Show when={podcastEpisodes().length > 0}>
                      <button
                        type="button"
                        class="ytx-solid-btn"
                        onClick={() => playAll(podcastEpisodes())}
                      >
                        Play All
                      </button>
                    </Show>
                  </div>

                  <Show
                    when={!podcastLoading()}
                    fallback={
                      <div class="ytx-state-box">
                        <i class="ri-loader-3-line ytx-spin" />
                        <span>Loading Indian podcasts...</span>
                      </div>
                    }
                  >
                    <Show
                      when={podcastEpisodes().length > 0}
                      fallback={
                        <div class="ytx-state-box">
                          <span>{podcastError() || "Select a topic to discover podcasts."}</span>
                        </div>
                      }
                    >
                      {renderTrackTable(podcastEpisodes())}
                    </Show>
                  </Show>
                </>
              }
            >
              <PopularPodcastsShelf
                title="Explore All Niches"
                niches={YT_PODCAST_NICHES}
                activeNiche={ytPodNiche()}
                episodes={ytPodEpisodes()}
                loading={ytPodLoading()}
                currentId={state.current?.id}
                isPlaying={state.isPlaying}
                coverMono={state.coverStyle === "mono"}
                isFav={isFavorite}
                onSelectNiche={(n) => {
                  setPodcastQuery("");
                  void loadYouTubePodcasts(n);
                }}
                onPlay={(ep, list) => handleSongRowPlay(ep, list)}
                onToggleFav={(ep) => toggleFavorite(ep)}
              />

              <div class="ytx-list-header">
                <h2 class="ytx-list-title">
                  Episodes ({ytPodEpisodes().length})
                </h2>
                <Show when={ytPodEpisodes().length > 0}>
                  <button
                    type="button"
                    class="ytx-solid-btn"
                    onClick={() => playAll(ytPodEpisodes())}
                  >
                    Play All
                  </button>
                </Show>
              </div>

              <Show
                when={!ytPodLoading()}
                fallback={
                  <div class="ytx-state-box">
                    <i class="ri-loader-3-line ytx-spin" />
                    <span>Loading YouTube podcasts...</span>
                  </div>
                }
              >
                <Show
                  when={ytPodEpisodes().length > 0}
                  fallback={
                    <div class="ytx-state-box">
                      <span>{ytPodError() || "Pick a niche above to browse podcasts."}</span>
                    </div>
                  }
                >
                  {renderTrackTable(ytPodEpisodes())}
                </Show>
              </Show>
            </Show>
          </Show>

          {/* DEDICATED DOCUMENTATION & LEGAL PAGES */}
          <Show when={isLegalPage()}>
            {(pg) => <LegalPages page={pg()} onNavigate={setView} />}
          </Show>

          {/* Sticky Floating Player Dock */}
          <div class="ytx-dock-slot">
            <Show when={state.error}>
              <p class="ytx-error-note">{state.error}</p>
            </Show>
            <PlayerBar
              song={heroSong()}
              isPlaying={state.isPlaying}
              isLoading={state.isLoading}
              currentTime={state.current ? state.currentTime : 0}
              duration={state.current ? state.duration : heroSong()?.duration || 0}
              volume={state.volume}
              muted={state.muted}
              shuffle={state.shuffle}
              repeat={state.repeat}
              playbackRate={state.playbackRate}
              isFav={heroSong() ? isFavorite(heroSong()!.id) : false}
              onTogglePlay={() => {
                if (!state.current && heroSong()) {
                  playSong(heroSong()!, displayedSongs());
                } else {
                  togglePlay();
                }
              }}
              onPrev={playPrev}
              onNext={playNext}
              onSeek={seekTo}
              onVolume={setVolume}
              onToggleMute={toggleMute}
              onToggleShuffle={toggleShuffle}
              onCycleRepeat={cycleRepeat}
              onCycleSpeed={handleCycleSpeed}
              onToggleFav={() => {
                const s = heroSong();
                if (s) toggleFavorite(s);
              }}
              onAddToPlaylist={() => {
                const s = heroSong();
                if (s) {
                  setPlaylistModalSong(s);
                } else if (displayedSongs()[0]) {
                  addToQueue(displayedSongs()[0]);
                }
              }}
            />
          </div>
        </section>

        {/* ======================== RIGHT RAIL ======================== */}
        <aside class="ytx-right" aria-label="Languages, history, and now playing">
          <div class="ytx-rail-block">
            <div class="ytx-rail-head">
              <h2 class="ytx-rail-title">Tags</h2>
              <span class="ytx-nav-count">India</span>
            </div>
            <div class="ytx-tags-grid" role="tablist" aria-label="Indian music languages">
              <For each={CATEGORIES}>
                {(cat) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={category() === cat.key && collectionSongs() === null && view() === "home"}
                    class="ytx-tag-btn"
                    classList={{
                      active:
                        category() === cat.key &&
                        collectionSongs() === null &&
                        view() === "home",
                    }}
                    onClick={() => {
                      setView("home");
                      void loadCategory(cat.key);
                    }}
                  >
                    {cat.label}
                  </button>
                )}
              </For>
            </div>
          </div>

          <div class="ytx-rail-block">
            <div class="ytx-rail-head">
              <h2 class="ytx-rail-title">
                {state.history.length > 0 ? "Played" : "Up Next"}
              </h2>
              <button
                type="button"
                class="ytx-link-btn"
                onClick={() => setView(state.history.length > 0 ? "history" : "home")}
              >
                See all
              </button>
            </div>
            <div class="ytx-recent-list">
              <For each={railPlayedSongs()}>
                {(item, i) => (
                  <button
                    type="button"
                    class="ytx-recent-row"
                    onClick={() =>
                      handleSongRowPlay(
                        item,
                        state.history.length > 0 ? state.history : songs(),
                      )
                    }
                  >
                    <img
                      src={item.image || "/ytsongx-logo.jpg"}
                      alt=""
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      class="ytx-recent-thumb"
                      classList={{ "is-mono": state.coverStyle === "mono" }}
                      onError={(e) => {
                        e.currentTarget.src = "/ytsongx-logo.jpg";
                      }}
                    />
                    <div class="ytx-recent-meta">
                      <p class="ytx-recent-name">{item.title}</p>
                      <p class="ytx-recent-sub">{item.artist}</p>
                    </div>
                    <span class="ytx-recent-time">
                      {item.duration > 0 ? formatTime(item.duration) : `#${i() + 1}`}
                    </span>
                  </button>
                )}
              </For>
            </div>
          </div>

          <Show when={heroSong()}>
            {(now) => (
              <div class="ytx-now-card">
                <div class="ytx-now-art-wrap">
                  <img
                    src={now().image || "/ytsongx-logo.jpg"}
                    alt={now().title}
                    referrerPolicy="no-referrer"
                    class="ytx-now-art"
                    classList={{ "is-mono": state.coverStyle === "mono" }}
                    onError={(e) => {
                      e.currentTarget.src = "/ytsongx-logo.jpg";
                    }}
                  />
                </div>
                <div class="ytx-now-foot">
                  <div class="ytx-now-meta">
                    <p class="ytx-now-title">{now().title}</p>
                    <p class="ytx-now-sub">{now().artist}</p>
                  </div>
                  <button
                    type="button"
                    class="ytx-now-plus"
                    classList={{ "is-fav": isFavorite(now().id) }}
                    aria-label={
                      isFavorite(now().id) ? "Remove from favorites" : "Add to favorites"
                    }
                    onClick={() => toggleFavorite(now())}
                  >
                    {isFavorite(now().id) ? "✓" : "+"}
                  </button>
                </div>
              </div>
            )}
          </Show>
        </aside>
      </div>

      {/* 4-Tier Structured Footer */}
      <Footer
        isPlaying={state.isPlaying}
        onNavigate={(nextView) => {
          setView(nextView);
          if (nextView === "home") {
            setCollectionSongs(null);
            setActiveCollectionTitle("");
          }
          if (nextView === "library") {
            setSelectedPlaylistId(null);
          }
        }}
      />

      {/* Mobile Bottom Navigation */}
      <nav class="ytx-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          class="ytx-bottom-btn"
          classList={{ active: view() === "home" }}
          onClick={goHome}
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
          classList={{ active: view() === "podcasts" }}
          onClick={() => {
            setView("podcasts");
            if (podcastEpisodes().length === 0 && !podcastLoading()) {
              void loadPodcasts(podcastTopic());
            }
          }}
        >
          <i class="ri-radio-line" />
          <span>Podcasts</span>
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

      {/* Sleek Collapsible YouTube & Podcast Player Dock (always mounted so iframe never resets) */}
      <aside
        class="ytx-yt-dock"
        classList={{
          "is-visible": state.ytVisible,
          "is-minimized": ytMinimized(),
        }}
        aria-label="YouTube audio player"
      >
        <div class="ytx-yt-dock-bar">
          <span class="ytx-yt-dock-label">
            <span
              class="ytx-yt-dot"
              classList={{
                "is-playing": state.isPlaying,
                "is-loading": state.isLoading && !state.isPlaying,
              }}
              aria-hidden="true"
            />
            <span class="truncate">
              {state.current?.title || "YouTube Audio"}
            </span>
          </span>
          <div class="ytx-yt-dock-btns">
            <button
              type="button"
              class="ytx-yt-ctrl"
              aria-label="Reload player"
              title="Reload player (use privacy-enhanced mode)"
              onClick={() => reloadYtPlayback()}
            >
              ↻
            </button>
            <Show when={state.current?.source === "youtube" && state.current?.rawId}>
              <a
                class="ytx-yt-ctrl"
                href={`https://www.youtube.com/watch?v=${encodeURIComponent(state.current!.rawId)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open on YouTube"
                title="Open on YouTube"
              >
                ↗
              </a>
            </Show>
            <button
              type="button"
              class="ytx-yt-ctrl"
              aria-label={ytMinimized() ? "Show player" : "Minimize player"}
              title={ytMinimized() ? "Show player" : "Minimize"}
              onClick={() => setYtMinimized((m) => !m)}
            >
              {ytMinimized() ? "▢" : "—"}
            </button>
            <button
              type="button"
              class="ytx-yt-ctrl"
              aria-label="Close YouTube player"
              title="Close"
              onClick={() => {
                setYtMinimized(false);
                stopYtPlayback();
              }}
            >
              ×
            </button>
          </div>
        </div>
        <div class="ytx-yt-player-wrap">
          <div id="ytx-yt-player-slot" class="ytx-yt-player-slot" />
        </div>
      </aside>

      {/* Toast */}
      <Show when={state.toast}>
        <div class="ytx-toast" role="status">
          {state.toast}
        </div>
      </Show>
    </div>
  );
}
