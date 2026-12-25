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
  source: "india" | "youtube" | "podcast";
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
  | "podcasts"
  | "favorites"
  | "search"
  | "library"
  | "history"
  | "settings"
  | "queue"
  | "about"
  | "privacy"
  | "terms"
  | "disclaimer"
  | "contact"
  | "sitemap";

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

export type PodcastTopicKey =
  | "trending"
  | "hindi"
  | "kannada"
  | "telugu"
  | "tamil"
  | "finance"
  | "tech"
  | "stories"
  | "comedy";

export const PODCAST_TOPICS: Array<{ key: PodcastTopicKey; label: string }> = [
  { key: "trending", label: "Top India" },
  { key: "hindi", label: "Hindi" },
  { key: "kannada", label: "Kannada" },
  { key: "telugu", label: "Telugu" },
  { key: "tamil", label: "Tamil" },
  { key: "finance", label: "Finance" },
  { key: "tech", label: "Tech" },
  { key: "stories", label: "Stories" },
  { key: "comedy", label: "Comedy" },
];

export interface MusicChannel {
  id: string;
  name: string;
  handle: string;
  subscribers: string;
  language: string;
  avatar: string;
  accent: string;
  uploadsPlaylistId: string;
}

export const YT_PODCAST_NICHES: Array<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "finance", label: "Finance" },
  { key: "spiritual", label: "Spiritual" },
  { key: "generational", label: "Generational" },
  { key: "tech", label: "Tech" },
  { key: "comedy", label: "Comedy" },
  { key: "stories", label: "Stories" },
  { key: "motivation", label: "Motivation" },
  { key: "health", label: "Health" },
  { key: "history", label: "History" },
  { key: "news", label: "News" },
  { key: "sports", label: "Sports" },
  { key: "hindi", label: "Hindi" },
  { key: "kannada", label: "Kannada" },
  { key: "telugu", label: "Telugu" },
  { key: "tamil", label: "Tamil" },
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

export function extractYouTubePlaylistId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  // Match shared links from YouTube / YouTube Music mobile apps & desktop browsers.
  const listParam = raw.match(/[?&]list=([a-zA-Z0-9_-]{10,80})/);
  if (listParam) {
    return listParam[1].replace(/^VL/, "");
  }

  // Also allow pasting a bare playlist ID directly.
  if (/^(?:VL)?(?:PL|OLAK5uy_|RDCLAK5uy_|UU|FL|LL)[a-zA-Z0-9_-]{8,70}$/.test(raw)) {
    return raw.replace(/^VL/, "");
  }

  return null;
}

export function parseDurationText(raw?: string): number {
  if (!raw) return 0;
  const parts = raw
    .trim()
    .split(":")
    .map((n) => parseInt(n, 10));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

