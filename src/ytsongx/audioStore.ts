import { createStore } from "solid-js/store";
import type {
  AudioQuality,
  CoverStyle,
  RepeatMode,
  Song,
  StreamMode,
  UserPlaylist,
} from "./types";
import {
  loadCoverStyle,
  loadFavorites,
  loadHistory,
  loadPlaylists,
  loadQuality,
  loadStreamMode,
  loadVolume,
  saveCoverStyle,
  saveFavorites,
  saveHistory,
  savePlaylists,
  saveQuality,
  saveStreamMode,
  saveVolume,
} from "./storage";

interface PlayerState {
  current: Song | null;
  queue: Song[];
  history: Song[];
  favorites: Song[];
  playlists: UserPlaylist[];
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  shuffle: boolean;
  repeat: RepeatMode;
  quality: AudioQuality;
  coverStyle: CoverStyle;
  streamMode: StreamMode;
  error: string;
  toast: string;
}

export const [state, setState] = createStore<PlayerState>({
  current: null,
  queue: [],
  history: loadHistory(),
  favorites: loadFavorites(),
  playlists: loadPlaylists(),
  isPlaying: false,
  isLoading: false,
  currentTime: 0,
  duration: 0,
  volume: loadVolume(),
  muted: false,
  playbackRate: 1,
  shuffle: false,
  repeat: "off",
  quality: loadQuality(),
  coverStyle: loadCoverStyle(),
  streamMode: loadStreamMode(),
  error: "",
  toast: "",
});

const audio = new Audio();
audio.preload = "auto";
audio.volume = state.volume;

let toastTimer: number | null = null;
let currentAttemptMode: "direct" | "proxy" | "youtube" = "proxy";
let triedFallback = false;
let playSessionId = 0;

export function showToast(msg: string) {
  setState("toast", msg);
  if (toastTimer !== null) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => setState("toast", ""), 2600);
}

function syncMediaSession(song: Song) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: song.title,
      artist: song.artist,
      album: song.album || `YTSongX · ${song.language}`,
      artwork: [
        { src: song.image || "/ytsongx-logo.jpg", sizes: "512x512", type: "image/jpeg" },
      ],
    });
  } catch {
    // Ignore unsupported MediaMetadata errors.
  }
}

function updatePositionState() {
  if (
    !("mediaSession" in navigator) ||
    !("setPositionState" in navigator.mediaSession)
  )
    return;
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: Math.min(audio.currentTime || 0, audio.duration),
      });
    } catch {
      // Ignore transient range mismatches.
    }
  }
}

function addToHistory(song: Song) {
  const next = [song, ...state.history.filter((s) => s.id !== song.id)].slice(
    0,
    60,
  );
  setState("history", next);
  saveHistory(next);
}

function isSafeDirectAudioUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    return (
      u.protocol === "https:" &&
      (u.hostname === "saavncdn.com" || u.hostname.endsWith(".saavncdn.com"))
    );
  } catch {
    return false;
  }
}

function isSafePodcastAudioUrl(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

async function resolveDirectUrl(song: Song): Promise<string | null> {
  if (song.source === "youtube") return null;
  if (song.source === "podcast") {
    return isSafePodcastAudioUrl(song.streamUrl) ? song.streamUrl : null;
  }
  const q = state.quality;
  if (isSafeDirectAudioUrl(song.streamUrl)) {
    return song.streamUrl.replace(/_\d+\.mp4$/, `_${q}.mp4`);
  }
  try {
    const res = await fetch(
      `/api/stream?id=${encodeURIComponent(`saavn:${song.rawId}`)}&q=${q}&resolve=1`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { directUrl?: string };
    return isSafeDirectAudioUrl(data.directUrl) ? data.directUrl : null;
  } catch {
    return null;
  }
}

function buildStreamCandidates(song: Song): {
  proxyUrl: string;
  directUrl: string | null;
} {
  const q = state.quality;
  if (song.source === "podcast") {
    const url = isSafePodcastAudioUrl(song.streamUrl) ? song.streamUrl : "";
    return { proxyUrl: url, directUrl: url || null };
  }
  if (song.source === "youtube") {
    return {
      proxyUrl: `/api/stream?id=${encodeURIComponent(song.rawId)}&q=${q}`,
      directUrl: null,
    };
  }
  const proxyUrl = `/api/stream?id=${encodeURIComponent(`saavn:${song.rawId}`)}&q=${q}`;
  const directUrl = isSafeDirectAudioUrl(song.streamUrl)
    ? song.streamUrl.replace(/_\d+\.mp4$/, `_${q}.mp4`)
    : null;
  return { proxyUrl, directUrl };
}

const ytMatchCache = new Map<
  string,
  { saavnId?: string; directUrl?: string } | null
>();

async function resolveYouTubeCatalogMatch(
  song: Song,
): Promise<{ saavnId?: string; directUrl?: string } | null> {
  if (
    song.source !== "youtube" ||
    !song.title ||
    song.title === "YouTube Audio Stream"
  ) {
    return null;
  }
  const cacheKey = `${song.rawId}|${state.quality}`;
  if (ytMatchCache.has(cacheKey)) {
    return ytMatchCache.get(cacheKey)!;
  }

  const qualityParam =
    state.quality === "48" || state.quality === "96"
      ? "low"
      : state.quality === "320"
        ? "high"
        : "medium";
  const durStr =
    song.duration > 0
      ? `${Math.floor(song.duration / 60)}:${String(Math.floor(song.duration % 60)).padStart(2, "0")}`
      : "";
  const params = new URLSearchParams({
    title: song.title,
    artist: song.artist && song.artist !== "Audio Only" ? song.artist : "",
    duration: durStr,
    quality: qualityParam,
  });

  try {
    const res = await fetch(`/api/saavn?${params.toString()}`, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      ytMatchCache.set(cacheKey, null);
      return null;
    }
    const data = (await res.json()) as { id?: string; url?: string };
    const cleanId =
      typeof data.id === "string" && /^[a-zA-Z0-9_-]{4,24}$/.test(data.id)
        ? data.id
        : undefined;
    const directUrl = isSafeDirectAudioUrl(data.url) ? data.url : undefined;
    const match = cleanId || directUrl ? { saavnId: cleanId, directUrl } : null;
    ytMatchCache.set(cacheKey, match);
    return match;
  } catch {
    return null;
  }
}

async function startSongAudio(song: Song, sessionId: number) {
  let { proxyUrl, directUrl } = buildStreamCandidates(song);

  // For songs imported from shared YouTube / YouTube Music playlists, match the
  // exact track in the fast audio catalog first so playback works reliably
  // everywhere (including Vercel and restricted networks).
  if (song.source === "youtube" && song.title !== "YouTube Audio Stream") {
    const matched = await resolveYouTubeCatalogMatch(song);
    if (sessionId !== playSessionId) return;
    if (matched?.saavnId) {
      proxyUrl = `/api/stream?id=${encodeURIComponent(`saavn:${matched.saavnId}`)}&q=${state.quality}`;
    }
    if (matched?.directUrl) {
      directUrl = matched.directUrl;
    }
  }

  if (song.source === "podcast") {
    if (!directUrl) {
      setState({
        isLoading: false,
        isPlaying: false,
        error: "This podcast episode is currently unavailable.",
      });
      return;
    }
    currentAttemptMode = "direct";
    audio.src = directUrl;
  } else if (state.streamMode === "direct") {
    const resolvedDirect = directUrl || (await resolveDirectUrl(song));
    if (sessionId !== playSessionId) return;
    if (resolvedDirect) {
      currentAttemptMode = "direct";
      audio.src = resolvedDirect;
    } else {
      currentAttemptMode = "proxy";
      audio.src = proxyUrl;
    }
  } else {
    // Smart Auto & App Server: start with same-origin chunked /api/stream endpoint
    // so playback works cleanly on every network without external host dependencies.
    currentAttemptMode = "proxy";
    audio.src = proxyUrl;
  }

  audio.playbackRate = state.playbackRate;
  audio.volume = state.muted ? 0 : state.volume;

  try {
    await audio.play();
    if (sessionId !== playSessionId) return;
    setState({ isPlaying: true, isLoading: false, error: "" });
  } catch {
    if (sessionId !== playSessionId) return;
    // Try alternate source silently once when auto-playing.
    if (!triedFallback && currentAttemptMode === "direct" && state.streamMode === "auto") {
      triedFallback = true;
      currentAttemptMode = "proxy";
      audio.src = proxyUrl;
      audio.play().catch(() => {
        if (sessionId === playSessionId) {
          setState({ isLoading: false, isPlaying: false });
        }
      });
    } else if (
      !triedFallback &&
      currentAttemptMode === "proxy" &&
      song.source !== "youtube" &&
      state.streamMode === "auto"
    ) {
      triedFallback = true;
      const fallbackUrl = directUrl || (await resolveDirectUrl(song));
      if (sessionId !== playSessionId) return;
      if (fallbackUrl) {
        currentAttemptMode = "direct";
        audio.src = fallbackUrl;
        audio.play().catch(() => {
          if (sessionId === playSessionId) {
            setState({ isLoading: false, isPlaying: false });
          }
        });
      } else {
        setState({ isLoading: false, isPlaying: false });
      }
    } else {
      setState({ isLoading: false, isPlaying: false });
    }
  }
}

export function playSong(song: Song, queueList?: Song[]) {
  const sessionId = ++playSessionId;
  triedFallback = false;
  if (queueList && queueList.length > 0) {
    const idx = queueList.findIndex((s) => s.id === song.id);
    const ordered =
      idx >= 0
        ? [...queueList.slice(idx + 1), ...queueList.slice(0, idx)]
        : queueList.filter((s) => s.id !== song.id);
    setState("queue", ordered);
  }

  setState({
    current: song,
    isLoading: true,
    isPlaying: false,
    currentTime: 0,
    duration: song.duration || 0,
    error: "",
  });
  document.title = `${song.title} · YTSongX`;
  syncMediaSession(song);
  addToHistory(song);
  void startSongAudio(song, sessionId);
}

export function playAll(songs: Song[]) {
  if (songs.length === 0) return;
  playSong(songs[0], songs);
}

export function togglePlay() {
  if (!state.current) return;
  if (audio.paused) {
    if (!audio.src) {
      void startSongAudio(state.current, ++playSessionId);
      return;
    }
    audio.play().catch(() => showToast("Tap play again to start audio"));
  } else {
    audio.pause();
  }
}

export function playNext() {
  const q = state.queue;
  if (q.length === 0) {
    if (state.repeat === "all" && state.current) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } else {
      setState("isPlaying", false);
    }
    return;
  }

  let nextIdx = 0;
  if (state.shuffle && q.length > 1) {
    nextIdx = Math.floor(Math.random() * q.length);
  }
  const nextSong = q[nextIdx];
  const rest = q.filter((_, i) => i !== nextIdx);
  if (state.current && state.repeat === "all") {
    rest.push(state.current);
  }
  setState("queue", rest);
  playSong(nextSong);
}

export function playPrev() {
  if (audio.currentTime > 4) {
    seekTo(0);
    return;
  }
  const prev = state.history.find((s) => s.id !== state.current?.id);
  if (prev) {
    if (state.current) {
      setState("queue", [state.current, ...state.queue]);
    }
    playSong(prev);
  } else {
    seekTo(0);
  }
}

export function seekTo(seconds: number) {
  const max = state.duration || audio.duration || 0;
  const clamped = Math.max(0, max > 0 ? Math.min(seconds, max) : seconds);
  try {
    audio.currentTime = clamped;
  } catch {
    // Ignore before metadata loads.
  }
  setState("currentTime", clamped);
  updatePositionState();
}

export function setVolume(vol: number) {
  const clamped = Math.max(0, Math.min(1, vol));
  audio.volume = clamped;
  setState({ volume: clamped, muted: clamped === 0 });
  saveVolume(clamped);
}

export function toggleMute() {
  const nextMuted = !state.muted;
  audio.volume = nextMuted ? 0 : state.volume || 0.8;
  setState("muted", nextMuted);
}

export function setPlaybackRate(rate: number) {
  const safe = Math.max(0.5, Math.min(2, rate));
  audio.playbackRate = safe;
  setState("playbackRate", safe);
  updatePositionState();
}

export function toggleShuffle() {
  setState("shuffle", !state.shuffle);
}

export function cycleRepeat() {
  const next: RepeatMode =
    state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off";
  setState("repeat", next);
}

export function setQuality(q: AudioQuality) {
  setState("quality", q);
  saveQuality(q);
  if (state.current) {
    const song = state.current;
    const resumeAt = audio.currentTime || 0;
    const wasPlaying = !audio.paused;
    const sessionId = ++playSessionId;
    triedFallback = false;
    void (async () => {
      const { proxyUrl, directUrl } = buildStreamCandidates(song);
      let nextSrc = proxyUrl;
      if (state.streamMode === "direct") {
        nextSrc = directUrl || (await resolveDirectUrl(song)) || proxyUrl;
      }
      if (sessionId !== playSessionId) return;
      currentAttemptMode = nextSrc === proxyUrl ? "proxy" : "direct";
      audio.src = nextSrc;
      audio.addEventListener(
        "loadedmetadata",
        () => {
          audio.currentTime = Math.min(resumeAt, audio.duration || resumeAt);
          if (wasPlaying) audio.play().catch(() => {});
        },
        { once: true },
      );
    })();
  }
  showToast(`Audio quality set to ${q} kbps`);
}

export function setCoverStyle(style: CoverStyle) {
  setState("coverStyle", style);
  saveCoverStyle(style);
}

export function setStreamMode(mode: StreamMode) {
  setState("streamMode", mode);
  saveStreamMode(mode);
  showToast(
    mode === "proxy"
      ? "Using App Server Audio"
      : mode === "direct"
        ? "Using Direct Audio"
        : "Using Smart Auto Audio",
  );
}

export function addToQueue(song: Song) {
  if (state.queue.some((s) => s.id === song.id)) {
    showToast("Already in queue");
    return;
  }
  setState("queue", [...state.queue, song]);
  showToast(`Added "${song.title}" to queue`);
}

export function removeFromQueue(id: string) {
  setState(
    "queue",
    state.queue.filter((s) => s.id !== id),
  );
}

export function clearQueue() {
  setState("queue", []);
  showToast("Queue cleared");
}

export function isFavorite(id: string): boolean {
  return state.favorites.some((s) => s.id === id);
}

export function toggleFavorite(song: Song) {
  const exists = isFavorite(song.id);
  const next = exists
    ? state.favorites.filter((s) => s.id !== song.id)
    : [song, ...state.favorites];
  setState("favorites", next);
  saveFavorites(next);
  showToast(exists ? "Removed from Favorites" : "Saved to Favorites");
}

export function createPlaylist(name: string): UserPlaylist | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const pl: UserPlaylist = {
    id: `pl_${Date.now()}`,
    name: trimmed,
    songs: [],
    createdAt: Date.now(),
  };
  const next = [pl, ...state.playlists];
  setState("playlists", next);
  savePlaylists(next);
  showToast(`Created playlist "${trimmed}"`);
  return pl;
}

export function saveImportedPlaylist(name: string, songs: Song[]): UserPlaylist | null {
  const trimmed = name.trim() || "Imported Playlist";
  if (songs.length === 0) return null;
  const pl: UserPlaylist = {
    id: `pl_${Date.now()}`,
    name: trimmed,
    songs: songs.slice(0, 200),
    createdAt: Date.now(),
  };
  const next = [pl, ...state.playlists];
  setState("playlists", next);
  savePlaylists(next);
  showToast(`Saved "${trimmed}" (${pl.songs.length} songs)`);
  return pl;
}

export function deletePlaylist(id: string) {
  const next = state.playlists.filter((p) => p.id !== id);
  setState("playlists", next);
  savePlaylists(next);
  showToast("Playlist deleted");
}

export function addSongToPlaylist(playlistId: string, song: Song) {
  const next = state.playlists.map((p) => {
    if (p.id !== playlistId) return p;
    if (p.songs.some((s) => s.id === song.id)) return p;
    return { ...p, songs: [...p.songs, song] };
  });
  setState("playlists", next);
  savePlaylists(next);
  showToast("Added to playlist");
}

export function removeSongFromPlaylist(playlistId: string, songId: string) {
  const next = state.playlists.map((p) =>
    p.id === playlistId
      ? { ...p, songs: p.songs.filter((s) => s.id !== songId) }
      : p,
  );
  setState("playlists", next);
  savePlaylists(next);
}

export function clearHistory() {
  setState("history", []);
  saveHistory([]);
  showToast("History cleared");
}

// Wire HTMLAudioElement events once.
audio.addEventListener("playing", () => {
  setState({ isPlaying: true, isLoading: false, error: "" });
  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = "playing";
  }
  updatePositionState();
});

audio.addEventListener("pause", () => {
  setState("isPlaying", false);
  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = "paused";
  }
});

audio.addEventListener("waiting", () => {
  setState("isLoading", true);
});

audio.addEventListener("loadedmetadata", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    setState("duration", Math.floor(audio.duration));
  }
  updatePositionState();
});

audio.addEventListener("timeupdate", () => {
  setState("currentTime", audio.currentTime || 0);
});

audio.addEventListener("ended", () => {
  if (state.repeat === "one") {
    audio.currentTime = 0;
    audio.play().catch(() => {});
    return;
  }
  playNext();
});

audio.addEventListener("error", () => {
  const song = state.current;
  if (!song) return;
  const sessionId = playSessionId;
  const { proxyUrl, directUrl } = buildStreamCandidates(song);

  // Silent one-shot failover between server-origin stream and direct CDN.
  if (
    !triedFallback &&
    currentAttemptMode === "proxy" &&
    song.source !== "youtube" &&
    state.streamMode === "auto"
  ) {
    triedFallback = true;
    void (async () => {
      const fallbackUrl = directUrl || (await resolveDirectUrl(song));
      if (sessionId !== playSessionId) return;
      if (fallbackUrl) {
        currentAttemptMode = "direct";
        audio.src = fallbackUrl;
        audio.play().catch(() => {});
      } else {
        setState({
          isLoading: false,
          isPlaying: false,
          error: "This track is currently unavailable. Try another song.",
        });
      }
    })();
    return;
  }
  if (
    !triedFallback &&
    currentAttemptMode === "direct" &&
    state.streamMode === "auto"
  ) {
    triedFallback = true;
    currentAttemptMode = "proxy";
    audio.src = proxyUrl;
    audio.play().catch(() => {});
    return;
  }

  // If a pasted YouTube track cannot stream from the server directly, gently stop.
  if (sessionId === playSessionId) {
    setState({
      isLoading: false,
      isPlaying: false,
      error: "This track is currently unavailable. Try another song.",
    });
  }
});

if ("mediaSession" in navigator) {
  const msn = navigator.mediaSession;
  try {
    msn.setActionHandler("play", togglePlay);
    msn.setActionHandler("pause", togglePlay);
    msn.setActionHandler("nexttrack", playNext);
    msn.setActionHandler("previoustrack", playPrev);
    msn.setActionHandler("seekto", (d) => {
      if (d.seekTime !== undefined) seekTo(d.seekTime);
    });
    msn.setActionHandler("seekforward", (d) =>
      seekTo((audio.currentTime || 0) + (d.seekOffset || 15)),
    );
    msn.setActionHandler("seekbackward", (d) =>
      seekTo((audio.currentTime || 0) - (d.seekOffset || 15)),
    );
  } catch {
    // Ignore unsupported actions.
  }
}
