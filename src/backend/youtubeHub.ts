import getPlaylist from "./getPlaylist.js";
import { getClient } from "./utils.js";

export interface YouTubePodcastItem {
  id: string;
  rawId: string;
  title: string;
  artist: string;
  album: string;
  language: string;
  duration: number;
  durationText: string;
  image: string;
  source: "youtube";
  proxyUrl: string;
}

export interface MusicChannelInfo {
  id: string;
  name: string;
  handle: string;
  subscribers: string;
  language: string;
  avatar: string;
  accent: string;
  uploadsPlaylistId: string;
}

export const YT_PODCAST_NICHES: Array<{
  key: string;
  label: string;
  query: string;
}> = [
  { key: "all", label: "All", query: "indian podcast full episode" },
  { key: "finance", label: "Finance", query: "indian finance money investing podcast full episode" },
  { key: "spiritual", label: "Spiritual", query: "bhagavad gita spirituality indian podcast" },
  { key: "generational", label: "Generational", query: "indian mindset career youth podcast Raj Shamani" },
  { key: "tech", label: "Tech", query: "india tech startup ai podcast full episode" },
  { key: "comedy", label: "Comedy", query: "indian comedy podcast full episode" },
  { key: "stories", label: "Stories", query: "indian horror mystery stories podcast hindi" },
  { key: "motivation", label: "Motivation", query: "indian self improvement motivation podcast" },
  { key: "health", label: "Health", query: "health fitness nutrition indian podcast" },
  { key: "history", label: "History", query: "indian history culture podcast full episode" },
  { key: "news", label: "News", query: "india geopolitics news podcast full episode" },
  { key: "sports", label: "Sports", query: "indian cricket sports podcast full episode" },
  { key: "hindi", label: "Hindi", query: "hindi podcast full episode" },
  { key: "kannada", label: "Kannada", query: "kannada podcast full episode" },
  { key: "telugu", label: "Telugu", query: "telugu podcast full episode" },
  { key: "tamil", label: "Tamil", query: "tamil podcast full episode" },
];

export const MUSIC_CHANNELS: MusicChannelInfo[] = [
  {
    id: "UCq-Fj5jknLsUf-MWSy4_brA",
    name: "T-Series",
    handle: "@tseries",
    subscribers: "317M subscribers",
    language: "Hindi · India",
    avatar:
      "https://yt3.ggpht.com/VunTf0NzCeboiPjbesBdnQuxaF3Lja7UGRbBGQAWRJgMSTj9TTLO3pS1X9qPOJGCNnmPrXeY=s240-c-k-c0x00ffffff-no-rj",
    accent: "#ef4444",
    uploadsPlaylistId: "UUq-Fj5jknLsUf-MWSy4_brA",
  },
  {
    id: "UC56gTxNs4f9xZ7Pa2i5xNzg",
    name: "Sony Music India",
    handle: "@SonyMusicIndia",
    subscribers: "74.2M subscribers",
    language: "Hindi · South",
    avatar:
      "https://yt3.ggpht.com/42o3XIW1j5zmzsFeZs3ND4QwaXXrnpK9vqftcEuEdbgNhPbltXRktcSmyJ12-gSRqKch93Ir=s240-c-k-c0x00ffffff-no-rj",
    accent: "#f97316",
    uploadsPlaylistId: "UU56gTxNs4f9xZ7Pa2i5xNzg",
  },
  {
    id: "UC_A7K2dXFsTMAciGmnNxy-Q",
    name: "Saregama Music",
    handle: "@SaregamaMusic",
    subscribers: "65.9M subscribers",
    language: "Classics · India",
    avatar:
      "https://yt3.ggpht.com/kzVDg0rujy7laR7qjVTsa7GaiJd6WkQrSlJxDNrhzakH7681kmv7tnoF7VaDmixuYs59QuED8A=s240-c-k-c0x00ffffff-no-rj",
    accent: "#0ea5e9",
    uploadsPlaylistId: "UU_A7K2dXFsTMAciGmnNxy-Q",
  },
  {
    id: "UCFFbwnve3yF62-tVXkTyHqg",
    name: "Zee Music Company",
    handle: "@zeemusiccompany",
    subscribers: "123M subscribers",
    language: "Bollywood · Pop",
    avatar:
      "https://yt3.ggpht.com/zGnrFUqmF6Xp2tM8ecG9sVXyHjJUrqa7GnNV_kATAdAvSwfgIg7693GURHASA7C6OPK3YmGZ=s240-c-k-c0x00ffffff-no-rj",
    accent: "#b91c1c",
    uploadsPlaylistId: "UUFFbwnve3yF62-tVXkTyHqg",
  },
  {
    id: "UCbTLwN10NoCU4WDzLf1JMOA",
    name: "YRF",
    handle: "@yrf",
    subscribers: "73.3M subscribers",
    language: "Bollywood Hits",
    avatar:
      "https://yt3.ggpht.com/ukiLOR2xcRjb4vEfv_DvcTU-5WgGyhwL3w1jQxvTBVdMbBlrtDopxKwg8Scs66C8nFgXu-cl=s240-c-k-c0x00ffffff-no-rj",
    accent: "#e11d48",
    uploadsPlaylistId: "UUbTLwN10NoCU4WDzLf1JMOA",
  },
  {
    id: "UCNApqoVYJbYSrni4YsbXzyQ",
    name: "Aditya Music",
    handle: "@adityamusic",
    subscribers: "37.1M subscribers",
    language: "Telugu",
    avatar:
      "https://yt3.ggpht.com/ln9XRahq7NmtKgdDM0sA1g210AOyUOTmwVHwjjX3c3fDahjY85LvWUplPfl1WrFaSR-SvG7V8Q=s240-c-k-c0x00ffffff-no-rj",
    accent: "#2563eb",
    uploadsPlaylistId: "UUNApqoVYJbYSrni4YsbXzyQ",
  },
  {
    id: "UCLtCejNl8eAg4PO_9lf2TIg",
    name: "Anand Audio",
    handle: "@AnandAudio",
    subscribers: "14.7M subscribers",
    language: "Kannada",
    avatar:
      "https://yt3.ggpht.com/bTJd47GU78J3dbJMKJu8yAJ-CEC2VVBsVibYqhmtWLEEW6KAHMnC9onaY7BH9O5yX5RHP7N4Osc=s240-c-k-c0x00ffffff-no-rj",
    accent: "#dc2626",
    uploadsPlaylistId: "UULtCejNl8eAg4PO_9lf2TIg",
  },
  {
    id: "UCnSqxrSfo1sK4WZ7nBpYW1Q",
    name: "Lahari Music",
    handle: "@LahariMusicIndia",
    subscribers: "30M subscribers",
    language: "Kannada · Telugu",
    avatar:
      "https://yt3.ggpht.com/SJ9gXoyTR63OH5xOswDPmlJonZb7BVaqLrKFadaQqgvtbTRI0WqjGjuc9qdKg8VxOvULpWVZ6g=s240-c-k-c0x00ffffff-no-rj",
    accent: "#f59e0b",
    uploadsPlaylistId: "UUnSqxrSfo1sK4WZ7nBpYW1Q",
  },
  {
    id: "UCJrDMFOdv1I2k8n9oK_V21w",
    name: "Tips Official",
    handle: "@tipsofficial",
    subscribers: "70M subscribers",
    language: "Hindi · 90s",
    avatar:
      "https://yt3.ggpht.com/zSQrmF-U4JwDv9QalTMOuEEWjGDjM9LvNgahKGGks6WKhe6XEOFf2C4ErQ-1-J9o2wFrHtIw5A=s240-c-k-c0x00ffffff-no-rj",
    accent: "#9333ea",
    uploadsPlaylistId: "UUJrDMFOdv1I2k8n9oK_V21w",
  },
  {
    id: "UCLbdVvreihwZRL6kwuEUYsA",
    name: "Think Music India",
    handle: "@thinkmusicofficial",
    subscribers: "19M subscribers",
    language: "Tamil · Malayalam",
    avatar:
      "https://yt3.ggpht.com/p4TyMutaPSAFZNzFWSGHM0rbT59hPYuAhvMFfpi6uyNJyRLeUG5og5x91rtE6vnb5Vq1TcWT=s240-c-k-c0x00ffffff-no-rj",
    accent: "#16a34a",
    uploadsPlaylistId: "UULbdVvreihwZRL6kwuEUYsA",
  },
  {
    id: "UCOsyDsO5tIt-VZ1iwjdQmew",
    name: "Speed Records",
    handle: "@speedrecords",
    subscribers: "44M subscribers",
    language: "Punjabi",
    avatar:
      "https://yt3.googleusercontent.com/ytc/AIdro_lTIClTxbIfXAJHtzwqInxzY5h7PnvI9thZffyXeoa6xsA=s240-c-k-c0x00ffffff-no-rj",
    accent: "#eab308",
    uploadsPlaylistId: "UUOsyDsO5tIt-VZ1iwjdQmew",
  },
  {
    id: "UCo07fumrTn1w4AxcU4j_uDw",
    name: "Times Music",
    handle: "@timesmusicindia",
    subscribers: "25M subscribers",
    language: "Pop · Devotional",
    avatar:
      "https://yt3.googleusercontent.com/ytc/AIdro_n1We8gVmJKcW3QZeRXExfx7_agawO6uINGhE_XRRcU6IY=s240-c-k-c0x00ffffff-no-rj",
    accent: "#0d9488",
    uploadsPlaylistId: "UUo07fumrTn1w4AxcU4j_uDw",
  },
];

const CACHE_TTL_MS = 15 * 60 * 1000;
const ytPodCache = new Map<string, { niche: string; title: string; items: YouTubePodcastItem[]; ts: number }>();
const channelSongsCache = new Map<string, { channel: MusicChannelInfo; songs: YouTubePodcastItem[]; ts: number }>();

function parseDurationSec(raw?: string): number {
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

function fmtDur(sec: number, fallback?: string): string {
  if (fallback && /^\d+:\d{2}(:\d{2})?$/.test(fallback.trim())) {
    return fallback.trim();
  }
  if (!sec || sec <= 0) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export async function getYouTubePodcasts(
  rawNiche = "all",
  customQuery = "",
  refresh = false,
): Promise<{
  niche: string;
  title: string;
  niches: Array<{ key: string; label: string }>;
  episodes: YouTubePodcastItem[];
}> {
  const niche = rawNiche.trim().toLowerCase() || "all";
  const found =
    YT_PODCAST_NICHES.find((n) => n.key === niche) || YT_PODCAST_NICHES[0];
  const q = customQuery.trim().slice(0, 100);
  const cacheKey = q ? `q:${q.toLowerCase()}` : `n:${found.key}`;

  if (!refresh) {
    const cached = ytPodCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return {
        niche: cached.niche,
        title: cached.title,
        niches: YT_PODCAST_NICHES.map((x) => ({ key: x.key, label: x.label })),
        episodes: cached.items,
      };
    }
  }

  const searchTerm = q ? `${q} podcast` : found.query;
  const items: YouTubePodcastItem[] = [];
  const seen = new Set<string>();

  const pushItem = (
    rawId: string,
    rawTitle: string,
    rawAuthor: string,
    rawDurText: string,
  ) => {
    const id = rawId.trim();
    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id) || seen.has(id)) return;
    const durText = rawDurText.trim();
    const duration = parseDurationSec(durText);
    // Filter out ultra-short Shorts so podcasts feel substantial
    if (duration > 0 && duration < 90) return;

    const title = rawTitle.trim();
    if (!title) return;
    seen.add(id);

    const author = rawAuthor
      .replace(/\s*-\s*Topic$/i, "")
      .trim();

    items.push({
      id: `yt:${id}`,
      rawId: id,
      title,
      artist: author || "YouTube Podcast",
      album: `${found.label} Podcast`,
      language: found.label,
      duration,
      durationText: fmtDur(duration, durText),
      image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      source: "youtube",
      proxyUrl: `/api/stream?id=${encodeURIComponent(id)}&q=160`,
    });
  };

  // Primary: YouTube web search HTML ytInitialData (avoids /youtubei/v1/search 403 blocks)
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}&hl=en&gl=IN`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });
    if (res.ok) {
      const html = await res.text();
      const match = html.match(/var ytInitialData = (\{.*?\});<\/script>/);
      if (match) {
        const data = JSON.parse(match[1]) as any;
        const sections: any[] =
          data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
            ?.sectionListRenderer?.contents || [];
        for (const section of sections) {
          const contents: any[] = section?.itemSectionRenderer?.contents || [];
          for (const entry of contents) {
            const vr = entry?.videoRenderer;
            if (!vr?.videoId) continue;
            const title =
              vr?.title?.runs?.map((r: any) => r?.text || "").join("") ||
              vr?.title?.simpleText ||
              "";
            const author =
              vr?.ownerText?.runs?.[0]?.text ||
              vr?.longBylineText?.runs?.[0]?.text ||
              vr?.shortBylineText?.runs?.[0]?.text ||
              "Indian Podcast";
            const durText =
              vr?.lengthText?.simpleText ||
              vr?.lengthText?.runs?.[0]?.text ||
              "";
            pushItem(String(vr.videoId), title, author, durText);
            if (items.length >= 20) break;
          }
          if (items.length >= 20) break;
        }
      }
    }
  } catch {
    // Fall through to InnerTube search fallback
  }

  // Fallback: InnerTube client search (for serverless runtimes where web HTML differs)
  if (items.length === 0) {
    try {
      const yt = await getClient();
      const sr = await yt.search(searchTerm, { type: "video" });
      const rawVideos = Array.isArray(sr.videos) ? sr.videos : [];
      for (const v of rawVideos as any[]) {
        pushItem(
          String(v?.id || ""),
          String(v?.title?.toString?.() || v?.title?.text || ""),
          String(v?.author?.name || "Indian Podcast"),
          String(v?.duration?.text || ""),
        );
        if (items.length >= 20) break;
      }
    } catch {
      // Return empty episodes cleanly without crashing UI
    }
  }

  const title = q ? `Podcasts: "${q}"` : `Popular ${found.label === "All" ? "Indian" : found.label} Podcasts`;
  if (items.length > 0) {
    ytPodCache.set(cacheKey, { niche: found.key, title, items, ts: Date.now() });
  }

  return {
    niche: found.key,
    title,
    niches: YT_PODCAST_NICHES.map((x) => ({ key: x.key, label: x.label })),
    episodes: items,
  };
}

export async function getMusicChannelSongs(
  channelId: string,
  refresh = false,
): Promise<{ channel: MusicChannelInfo; songs: YouTubePodcastItem[] }> {
  const channel =
    MUSIC_CHANNELS.find((c) => c.id === channelId.trim()) || null;
  if (!channel) {
    throw new Error("Unknown music channel");
  }

  if (!refresh) {
    const cached = channelSongsCache.get(channel.id);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return { channel: cached.channel, songs: cached.songs };
    }
  }

  const pl = await getPlaylist(channel.uploadsPlaylistId, false);
  const rawItems = Array.isArray(pl?.items) ? pl.items : [];
  const songs: YouTubePodcastItem[] = [];
  const seen = new Set<string>();

  for (const it of rawItems) {
    const id = String(it?.id || "").trim();
    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id) || seen.has(id)) continue;
    const duration = parseDurationSec(it?.duration);
    // Filter out short teasers/promos (< 75s)
    if (duration > 0 && duration < 75) continue;
    const title = String(it?.title || "").trim();
    if (!title) continue;
    seen.add(id);

    songs.push({
      id: `yt:${id}`,
      rawId: id,
      title,
      artist: (it?.author || channel.name).replace(/\s*-\s*Topic$/i, "").trim(),
      album: channel.name,
      language: channel.language,
      duration,
      durationText: fmtDur(duration, it?.duration),
      image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      source: "youtube",
      proxyUrl: `/api/stream?id=${encodeURIComponent(id)}&q=160`,
    });

    if (songs.length >= 35) break;
  }

  if (songs.length > 0) {
    channelSongsCache.set(channel.id, { channel, songs, ts: Date.now() });
  }

  return { channel, songs };
}
