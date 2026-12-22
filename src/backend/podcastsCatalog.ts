export interface PodcastEpisode {
  id: string;
  rawId: string;
  title: string;
  artist: string;
  album: string;
  language: string;
  duration: number;
  image: string;
  source: "podcast";
  streamUrl: string;
  proxyUrl?: string;
}

export interface PodcastShowCard {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  type: "podcast";
  language: string;
  query: string;
}

export interface PodcastFeedPayload {
  topic: string;
  title: string;
  shows: PodcastShowCard[];
  episodes: PodcastEpisode[];
  updatedAt: number;
}

const TOPIC_CONFIG: Record<string, { label: string; term: string; lang: string }> = {
  trending: { label: "Top Indian Podcasts", term: "india podcast", lang: "India" },
  hindi: { label: "Hindi Podcasts", term: "hindi podcast", lang: "Hindi" },
  kannada: { label: "Kannada Podcasts", term: "kannada podcast", lang: "Kannada" },
  telugu: { label: "Telugu Podcasts", term: "telugu podcast", lang: "Telugu" },
  tamil: { label: "Tamil Podcasts", term: "tamil podcast", lang: "Tamil" },
  finance: { label: "Finance & Business India", term: "indian finance investing podcast", lang: "Finance" },
  tech: { label: "Tech & Startups India", term: "india tech startup podcast", lang: "Tech" },
  stories: { label: "Stories & Mythology", term: "hindi stories mythology podcast", lang: "Stories" },
  comedy: { label: "Comedy & Culture India", term: "indian comedy podcast", lang: "Comedy" },
};

const CACHE_TTL_MS = 15 * 60 * 1000;
const feedCache = new Map<string, PodcastFeedPayload>();

function isSafeHttpsAudio(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

function upgradeArtwork(raw: unknown): string {
  const s = String(raw || "").trim();
  if (!s || !s.startsWith("https://")) return "/ytsongx-logo.jpg";
  return s.replace(/\/(100|160|200)x(100|160|200)bb\./, "/600x600bb.");
}

export async function getIndianPodcasts(
  rawTopic = "trending",
  customQuery = "",
  refresh = false,
): Promise<PodcastFeedPayload> {
  const trimmedQuery = customQuery.trim().slice(0, 100);
  const topic = rawTopic.trim().toLowerCase() || "trending";
  const cfg = TOPIC_CONFIG[topic] || TOPIC_CONFIG.trending;
  const cacheKey = trimmedQuery ? `q:${trimmedQuery.toLowerCase()}` : `t:${topic}`;

  if (!refresh) {
    const cached = feedCache.get(cacheKey);
    if (cached && Date.now() - cached.updatedAt < CACHE_TTL_MS) {
      return cached;
    }
  }

  const term = trimmedQuery || cfg.term;
  const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=IN&media=podcast&entity=podcastEpisode&limit=36`;

  const res = await fetch(apiUrl, {
    headers: {
      "User-Agent": "YTSongX/1.0 (+https://ytsongx.vercel.app)",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(7000),
  });

  if (!res.ok) {
    throw new Error(`Podcast directory HTTP ${res.status}`);
  }

  const data = (await res.json()) as { results?: any[] };
  const results = Array.isArray(data?.results) ? data.results : [];

  const episodes: PodcastEpisode[] = [];
  const shows: PodcastShowCard[] = [];
  const seenEp = new Set<string>();
  const seenShow = new Set<string>();

  for (const item of results) {
    const epUrl = item?.episodeUrl;
    if (!isSafeHttpsAudio(epUrl)) continue;
    const rawId = String(item?.trackId || item?.episodeGuid || "").trim();
    const title = String(item?.trackName || "").trim();
    if (!rawId || !title || seenEp.has(rawId)) continue;
    seenEp.add(rawId);

    const showName = String(item?.collectionName || "Indian Podcast").trim();
    const durMs = Number(item?.trackTimeMillis || 0);
    const duration = Number.isFinite(durMs) && durMs > 0 ? Math.floor(durMs / 1000) : 0;
    const artwork = upgradeArtwork(item?.artworkUrl600 || item?.artworkUrl160);
    const genre =
      Array.isArray(item?.genres) && item.genres[0]?.name
        ? String(item.genres[0].name)
        : cfg.lang;

    episodes.push({
      id: `pod:${rawId}`,
      rawId,
      title,
      artist: showName,
      album: genre,
      language: cfg.lang,
      duration,
      image: artwork,
      source: "podcast",
      streamUrl: epUrl,
    });

    const showId = String(item?.collectionId || showName);
    if (!seenShow.has(showId) && shows.length < 10) {
      seenShow.add(showId);
      shows.push({
        id: showId,
        title: showName,
        subtitle: genre,
        image: artwork,
        type: "podcast",
        language: cfg.lang,
        query: showName,
      });
    }
  }

  const payload: PodcastFeedPayload = {
    topic: trimmedQuery ? "search" : topic,
    title: trimmedQuery ? `Podcasts: "${trimmedQuery}"` : cfg.label,
    shows,
    episodes: episodes.slice(0, 30),
    updatedAt: Date.now(),
  };

  if (payload.episodes.length > 0) {
    feedCache.set(cacheKey, payload);
  }
  return payload;
}
