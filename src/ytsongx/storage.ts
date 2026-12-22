import type {
  AudioQuality,
  CoverStyle,
  Song,
  StreamMode,
  UserPlaylist,
} from "./types";

const KEYS = {
  favorites: "ytsongx_favorites",
  history: "ytsongx_history",
  playlists: "ytsongx_playlists",
  quality: "ytsongx_quality",
  coverStyle: "ytsongx_cover_style",
  streamMode: "ytsongx_stream_mode",
  volume: "ytsongx_volume",
} as const;

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors.
  }
}

export const loadFavorites = (): Song[] =>
  readJSON<Song[]>(KEYS.favorites, []);
export const saveFavorites = (songs: Song[]) =>
  writeJSON(KEYS.favorites, songs);

export const loadHistory = (): Song[] => readJSON<Song[]>(KEYS.history, []);
export const saveHistory = (songs: Song[]) =>
  writeJSON(KEYS.history, songs.slice(0, 60));

export const loadPlaylists = (): UserPlaylist[] =>
  readJSON<UserPlaylist[]>(KEYS.playlists, []);
export const savePlaylists = (lists: UserPlaylist[]) =>
  writeJSON(KEYS.playlists, lists);

export const loadQuality = (): AudioQuality => {
  const v = localStorage.getItem(KEYS.quality);
  return v === "48" || v === "96" || v === "160" || v === "320" ? v : "160";
};
export const saveQuality = (q: AudioQuality) =>
  localStorage.setItem(KEYS.quality, q);

export const loadCoverStyle = (): CoverStyle => {
  const v = localStorage.getItem(KEYS.coverStyle);
  return v === "color" ? "color" : "mono";
};
export const saveCoverStyle = (s: CoverStyle) =>
  localStorage.setItem(KEYS.coverStyle, s);

export const loadStreamMode = (): StreamMode => {
  const v = localStorage.getItem(KEYS.streamMode);
  return v === "proxy" || v === "direct" ? v : "auto";
};
export const saveStreamMode = (m: StreamMode) =>
  localStorage.setItem(KEYS.streamMode, m);

export const loadVolume = (): number => {
  const v = parseFloat(localStorage.getItem(KEYS.volume) || "0.9");
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.9;
};
export const saveVolume = (v: number) =>
  localStorage.setItem(KEYS.volume, String(v));
