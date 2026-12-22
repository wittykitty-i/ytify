export interface Song {
  id: string;
  rawId: string;
  title: string;
  artist: string;
  album: string;
  language: string;
  duration: number;
  image: string;
  playCount?: string;
  source: "india" | "youtube";
  streamUrl?: string;
  proxyUrl?: string;
}

export interface FeaturedCard {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  type: "playlist" | "album";
  language: string;
  songCount?: number;
}

export interface UserPlaylist {
  id: string;
  name: string;
  songs: Song[];
  createdAt: number;
}

export type CategoryKey =
  | "trending"
  | "hindi"
  | "kannada"
  | "telugu"
  | "tamil"
  | "punjabi"
  | "malayalam"
  | "top50";

export type AppView =
  | "home"
  | "favorites"
  | "search"
  | "library"
  | "history"
  | "settings"
  | "queue";

export type AudioQuality = "48" | "96" | "160" | "320";
export type CoverStyle = "mono" | "color";
export type StreamMode = "auto" | "proxy" | "direct";
export type RepeatMode = "off" | "all" | "one";

export interface CategoryOption {
  key: CategoryKey;
  label: string;
}

export const CATEGORIES: CategoryOption[] = [
  { key: "trending", label: "Trending" },
  { key: "hindi", label: "Hindi" },
  { key: "kannada", label: "Kannada" },
  { key: "telugu", label: "Telugu" },
  { key: "tamil", label: "Tamil" },
  { key: "punjabi", label: "Punjabi" },
  { key: "malayalam", label: "Malayalam" },
  { key: "top50", label: "Top 50" },
];

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export function extractYouTubeId(input: string): string | null {
  const m = input
    .trim()
    .match(
      /(?:https?:\/\/)?(?:www\.|music\.|m\.)?(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    );
  return m ? m[1] : null;
}
