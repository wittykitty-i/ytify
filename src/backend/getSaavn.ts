export interface SaavnResult {
  id?: string;
  url: string;
  bitrate: string;
  title: string;
  artist: string;
  duration: number;
  image?: string;
}

const SAAVN_API = "https://www.jiosaavn.com/api.php";
const ALLOWED_BITRATES = ["48", "96", "160", "320"] as const;

const CACHE_TTL_MS = 30 * 60 * 1000;
const streamCache = new Map<string, { value: SaavnResult | null; ts: number }>();

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/\s*-\s*topic$/i, "")
    .replace(/\(.*?(official|video|audio|lyric|lyrics|mv|hd|4k|visualizer|remaster|live|feat\.?|ft\.?).*?\)/gi, "")
    .replace(/\[.*?(official|video|audio|lyric|lyrics|mv|hd|4k|visualizer|remaster|live|feat\.?|ft\.?).*?\]/gi, "")
    .replace(/\b(official|music video|lyric video|audio|lyrics|hd|4k)\b/gi, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseDurationSec(raw?: string): number {
  if (!raw) return 0;
  const parts = raw.split(":").map((n) => parseInt(n, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

function tokenOverlap(a: string, b: string): number {
  if (!a || !b) return 0;
  const setA = new Set(a.split(" ").filter((t) => t.length > 1));
  const setB = new Set(b.split(" ").filter((t) => t.length > 1));
  if (setA.size === 0 || setB.size === 0) return 0;
  let hits = 0;
  for (const t of setA) {
    if (setB.has(t)) hits++;
  }
  return hits / Math.max(setA.size, setB.size);
}

function resolveBitrate(quality?: string): (typeof ALLOWED_BITRATES)[number] {
  switch (quality) {
    case "worst":
    case "low":
      return "48";
    case "high":
      return "320";
    case "medium":
    default:
      return "160";
  }
}

export default async function getSaavn(params: {
  title: string;
  artist?: string;
  duration?: string;
  quality?: string;
}): Promise<SaavnResult | null> {
  const cleanTitle = normalizeText(params.title || "");
  const cleanArtist = normalizeText(params.artist || "");
  if (!cleanTitle) return null;

  const targetSec = parseDurationSec(params.duration);
  // Never match podcasts or long conversations against music tracks.
  if (
    targetSec >= 600 ||
    /\b(podcast|full episode|unfiltered|interview|ep\s?\d+|episode\s?\d+)\b/i.test(
      params.title || "",
    )
  ) {
    return null;
  }

  const bitrate = resolveBitrate(params.quality);
  const cacheKey = `${cleanTitle}|${cleanArtist}|${targetSec}|${bitrate}`;
  const cached = streamCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.value;
  }

  const query = [cleanTitle, cleanArtist].filter(Boolean).join(" ").slice(0, 120);
  const searchUrl = `${SAAVN_API}?p=1&q=${encodeURIComponent(query)}&_format=json&_marker=0&api_version=4&ctx=web6dot0&n=6&__call=search.getResults`;

  const searchRes = await fetch(searchUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(5000),
  });
  if (!searchRes.ok) return null;

  const searchData = (await searchRes.json()) as { results?: any[] };
  const results = Array.isArray(searchData.results) ? searchData.results : [];
  if (results.length === 0) {
    streamCache.set(cacheKey, { value: null, ts: Date.now() });
    return null;
  }

  let best: any = null;
  let bestScore = -1;

  for (const item of results) {
    const enc: string = item?.more_info?.encrypted_media_url || "";
    if (!enc) continue;

    const itemTitle = normalizeText(String(item.title || ""));
    const itemSubtitle = normalizeText(String(item.subtitle || ""));
    const itemArtists = normalizeText(
      String(
        item?.more_info?.artistMap?.primary_artists
          ?.map((a: any) => a?.name)
          .filter(Boolean)
          .join(" ") || itemSubtitle,
      ),
    );
    const itemDur = parseInt(String(item?.more_info?.duration || "0"), 10) || 0;

    // Require strong title overlap to avoid playing unrelated tracks.
    const titleScore =
      itemTitle === cleanTitle
        ? 1.0
        : itemTitle.includes(cleanTitle) || cleanTitle.includes(itemTitle)
          ? 0.85
          : tokenOverlap(cleanTitle, itemTitle);
    if (titleScore < 0.55) continue;

    const artistScore = cleanArtist
      ? Math.max(
          tokenOverlap(cleanArtist, itemArtists),
          tokenOverlap(cleanArtist, itemSubtitle),
          itemArtists.includes(cleanArtist) || cleanArtist.includes(itemArtists)
            ? 0.9
            : 0,
        )
      : 0.4;

    if (cleanArtist && artistScore < 0.35) continue;

    let durScore = 0.5;
    if (targetSec > 0 && itemDur > 0) {
      const diff = Math.abs(targetSec - itemDur);
      if (diff <= 5) durScore = 1.0;
      else if (diff <= 15) durScore = 0.7;
      else if (diff <= 30) durScore = 0.4;
      else continue; // Reject wildly mismatched durations (remixes/shorts/covers).
    }

    const totalScore = titleScore * 0.55 + artistScore * 0.3 + durScore * 0.15;
    if (totalScore > bestScore) {
      bestScore = totalScore;
      best = item;
    }
  }

  if (!best || bestScore < 0.6) {
    streamCache.set(cacheKey, { value: null, ts: Date.now() });
    return null;
  }

  const enc: string = best.more_info.encrypted_media_url;
  const authRes = await fetch(
    `${SAAVN_API}?__call=song.generateAuthToken&url=${encodeURIComponent(enc)}&bitrate=${bitrate}&api_version=4&_format=json&ctx=web6dot0&_marker=0`,
    {
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!authRes.ok) return null;

  const authData = (await authRes.json()) as { auth_url?: string };
  if (!authData.auth_url) return null;

  let parsed: URL;
  try {
    parsed = new URL(authData.auth_url);
  } catch {
    return null;
  }
  if (
    parsed.protocol !== "https:" ||
    !(
      parsed.hostname === "saavncdn.com" ||
      parsed.hostname.endsWith(".saavncdn.com")
    )
  ) {
    return null;
  }

  const basePath = parsed.pathname.replace(/_\d+\.mp4$/, "");
  const streamUrl = `https://aac.saavncdn.com${basePath}_${bitrate}.mp4`;

  const resolved: SaavnResult = {
    id: typeof best.id === "string" ? best.id.trim() : undefined,
    url: streamUrl,
    bitrate,
    title: String(best.title || params.title),
    artist: String(
      best?.more_info?.artistMap?.primary_artists
        ?.map((a: any) => a?.name)
        .filter(Boolean)
        .join(", ") || params.artist || "",
    ),
    duration: parseInt(String(best?.more_info?.duration || "0"), 10) || targetSec,
    image:
      typeof best.image === "string"
        ? best.image.replace(/150x150/g, "500x500")
        : undefined,
  };

  streamCache.set(cacheKey, { value: resolved, ts: Date.now() });
  return resolved;
}
