export interface IndiaSong {
  id: string;
  rawId: string;
  title: string;
  artist: string;
  album: string;
  language: string;
  duration: number;
  image: string;
  playCount?: string;
  source: "india";
  streamUrl: string;
  proxyUrl: string;
}

export interface IndiaCard {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  type: "playlist" | "album";
  language: string;
  songCount?: number;
}

export interface IndiaFeedPayload {
  category: string;
  title: string;
  featured: IndiaCard[];
  songs: IndiaSong[];
  updatedAt: number;
}

const SAAVN_API = "https://www.jiosaavn.com/api.php";
const ALLOWED_LANGS = [
  "hindi",
  "kannada",
  "telugu",
  "tamil",
  "punjabi",
  "malayalam",
] as const;
const INDIAN_LANGS = new Set([
  "hindi",
  "kannada",
  "telugu",
  "tamil",
  "punjabi",
  "malayalam",
  "marathi",
  "bengali",
  "gujarati",
  "bhojpuri",
  "rajasthani",
  "odia",
  "oriya",
  "assamese",
  "haryanvi",
  "urdu",
  "sanskrit",
  "konkani",
  "tulu",
  "indian",
  "india",
]);
const ALLOWED_BITRATES = new Set(["48", "96", "160", "320"]);
const BASE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "application/json",
};

const CACHE_TTL_MS = 15 * 60 * 1000;
const feedCache = new Map<string, IndiaFeedPayload>();
const collectionCache = new Map<
  string,
  { title: string; subtitle: string; image: string; songs: IndiaSong[]; ts: number }
>();
const songEncCache = new Map<string, { enc: string; ts: number }>();
const resolvedUrlCache = new Map<string, { basePath: string; ts: number }>();

function decodeEntities(raw: unknown): string {
  const s = String(raw || "");
  return s
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function capLang(raw: string): string {
  if (!raw) return "India";
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

function highResImg(raw: unknown): string {
  const url = String(raw || "");
  if (!url) return "/ytsongx-logo.jpg";
  return url
    .replace(/^http:\/\//i, "https://")
    .replace(/50x50|150x150/g, "500x500");
}

function extractArtists(item: any): string {
  const primary = item?.more_info?.artistMap?.primary_artists;
  if (Array.isArray(primary) && primary.length > 0) {
    const names = primary
      .map((a: any) => decodeEntities(a?.name))
      .filter(Boolean)
      .slice(0, 3);
    if (names.length > 0) return names.join(", ");
  }
  const sing = decodeEntities(item?.more_info?.singers || item?.subtitle || "");
  if (sing) {
    return sing.split(" - ")[0].trim();
  }
  return "Indian Artist";
}

function formatPlayCount(raw: unknown): string | undefined {
  const n = parseInt(String(raw || ""), 10);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M plays`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K plays`;
  return `${n} plays`;
}

function mapSong(item: any, fallbackLang: string): IndiaSong | null {
  const rawId = String(item?.id || "").trim();
  if (!rawId || !/^[a-zA-Z0-9_-]{4,24}$/.test(rawId)) return null;

  const enc: string = item?.more_info?.encrypted_media_url || "";
  if (enc) {
    songEncCache.set(rawId, { enc, ts: Date.now() });
  } else if (!songEncCache.has(rawId)) {
    return null;
  }

  const title = decodeEntities(item?.title || item?.song);
  if (!title) return null;

  const lang = capLang(String(item?.language || fallbackLang || "Hindi"));
  const duration =
    parseInt(String(item?.more_info?.duration || item?.duration || "0"), 10) ||
    0;
  const cachedBase = resolvedUrlCache.get(rawId)?.basePath;
  const directUrl = cachedBase
    ? `https://aac.saavncdn.com${cachedBase}_160.mp4`
    : `/api/stream?id=${encodeURIComponent(`saavn:${rawId}`)}&q=160`;

  return {
    id: `saavn:${rawId}`,
    rawId,
    title,
    artist: extractArtists(item),
    album: decodeEntities(item?.more_info?.album || item?.album || ""),
    language: lang,
    duration,
    image: highResImg(item?.image),
    playCount: formatPlayCount(item?.play_count),
    source: "india",
    streamUrl: directUrl,
    proxyUrl: `/api/stream?id=${encodeURIComponent(`saavn:${rawId}`)}&q=160`,
  };
}

function mapCard(item: any, fallbackLang: string): IndiaCard | null {
  const type = String(item?.type || "").toLowerCase();
  if (type !== "playlist" && type !== "album") return null;
  const id = String(item?.id || "").trim();
  if (!id || !/^[a-zA-Z0-9_-]{4,24}$/.test(id)) return null;

  const title = decodeEntities(item?.title);
  if (!title) return null;

  const count =
    parseInt(
      String(item?.more_info?.song_count || item?.list_count || "0"),
      10,
    ) || undefined;
  const rawSub = decodeEntities(
    item?.subtitle ||
      (type === "playlist"
        ? count
          ? `${count} songs`
          : "Curated Chart"
        : item?.more_info?.artistMap?.primary_artists?.[0]?.name ||
          capLang(fallbackLang)),
  );

  return {
    id,
    title,
    subtitle: rawSub || capLang(fallbackLang),
    image: highResImg(item?.image),
    type,
    language: capLang(String(item?.language || fallbackLang)),
    songCount: count,
  };
}

async function fetchSaavnJson(
  url: string,
  langCookie?: string,
  timeoutMs = 6000,
): Promise<any> {
  const headers: Record<string, string> = { ...BASE_HEADERS };
  if (langCookie) headers["Cookie"] = `L=${langCookie}`;
  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Catalog HTTP ${res.status}`);
  return res.json();
}

export async function resolveSaavnSongUrl(
  rawId: string,
  quality = "160",
): Promise<{ directUrl: string; basePath: string } | null> {
  const cleanId = rawId.replace(/^saavn:/, "").trim();
  if (!/^[a-zA-Z0-9_-]{4,24}$/.test(cleanId)) return null;
  const bitrate = ALLOWED_BITRATES.has(quality) ? quality : "160";

  const cachedBase = resolvedUrlCache.get(cleanId);
  if (cachedBase && Date.now() - cachedBase.ts < 6 * 60 * 60 * 1000) {
    return {
      directUrl: `https://aac.saavncdn.com${cachedBase.basePath}_${bitrate}.mp4`,
      basePath: cachedBase.basePath,
    };
  }

  let enc = songEncCache.get(cleanId)?.enc || "";
  if (!enc) {
    const details = await fetchSaavnJson(
      `${SAAVN_API}?__call=song.getDetails&pids=${encodeURIComponent(cleanId)}&_format=json&_marker=0&api_version=4&ctx=web6dot0`,
    );
    const entry =
      details?.songs?.[0] || details?.[cleanId] || Object.values(details || {})[0];
    enc = String((entry as any)?.more_info?.encrypted_media_url || "");
    if (enc) songEncCache.set(cleanId, { enc, ts: Date.now() });
  }
  if (!enc) return null;

  const auth = await fetchSaavnJson(
    `${SAAVN_API}?__call=song.generateAuthToken&url=${encodeURIComponent(enc)}&bitrate=${bitrate}&api_version=4&_format=json&ctx=web6dot0&_marker=0`,
  );
  if (!auth?.auth_url) return null;

  let parsed: URL;
  try {
    parsed = new URL(String(auth.auth_url));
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
  resolvedUrlCache.set(cleanId, { basePath, ts: Date.now() });

  return {
    directUrl: `https://aac.saavncdn.com${basePath}_${bitrate}.mp4`,
    basePath,
  };
}

async function fetchPlaylistSongs(
  listId: string,
  fallbackLang: string,
): Promise<{ title: string; subtitle: string; image: string; songs: IndiaSong[] }> {
  const data = await fetchSaavnJson(
    `${SAAVN_API}?__call=playlist.getDetails&listid=${encodeURIComponent(listId)}&_format=json&_marker=0&api_version=4&ctx=web6dot0`,
  );
  const rawList = Array.isArray(data?.list) ? data.list : [];
  const songs = rawList
    .map((item: any) => mapSong(item, fallbackLang))
    .filter((s: IndiaSong | null): s is IndiaSong => s !== null);

  return {
    title: decodeEntities(data?.title || "Playlist"),
    subtitle: decodeEntities(data?.subtitle || `${songs.length} songs`),
    image: highResImg(data?.image),
    songs,
  };
}

async function fetchAlbumSongs(
  albumId: string,
  fallbackLang: string,
): Promise<{ title: string; subtitle: string; image: string; songs: IndiaSong[] }> {
  const data = await fetchSaavnJson(
    `${SAAVN_API}?__call=content.getAlbumDetails&albumid=${encodeURIComponent(albumId)}&_format=json&_marker=0&api_version=4&ctx=web6dot0`,
  );
  const rawList = Array.isArray(data?.list) ? data.list : [];
  const songs = rawList
    .map((item: any) => mapSong(item, fallbackLang))
    .filter((s: IndiaSong | null): s is IndiaSong => s !== null);

  return {
    title: decodeEntities(data?.title || "Album"),
    subtitle: decodeEntities(data?.subtitle || `${songs.length} songs`),
    image: highResImg(data?.image),
    songs,
  };
}

export async function getIndiaCollection(
  type: "playlist" | "album",
  id: string,
): Promise<{ title: string; subtitle: string; image: string; songs: IndiaSong[] }> {
  const cleanId = id.trim();
  if (!/^[a-zA-Z0-9_-]{4,24}$/.test(cleanId)) {
    throw new Error("Invalid collection id");
  }
  const cacheKey = `${type}:${cleanId}`;
  const cached = collectionCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached;
  }

  const res =
    type === "album"
      ? await fetchAlbumSongs(cleanId, "India")
      : await fetchPlaylistSongs(cleanId, "India");

  collectionCache.set(cacheKey, { ...res, ts: Date.now() });
  return res;
}

export async function getIndiaFeed(
  rawCategory = "trending",
  refresh = false,
): Promise<IndiaFeedPayload> {
  const category = rawCategory.trim().toLowerCase() || "trending";
  if (!refresh) {
    const cached = feedCache.get(category);
    if (cached && Date.now() - cached.updatedAt < CACHE_TTL_MS) {
      return cached;
    }
  }

  // Pan-India Trending & Top 50
  if (category === "trending" || category === "top50") {
    const [hindiLaunch, kannadaLaunch, teluguLaunch, tamilLaunch] =
      await Promise.allSettled([
        fetchSaavnJson(
          `${SAAVN_API}?__call=webapi.getLaunchData&api_version=4&_format=json&_marker=0&ctx=web6dot0`,
          "hindi",
        ),
        fetchSaavnJson(
          `${SAAVN_API}?__call=webapi.getLaunchData&api_version=4&_format=json&_marker=0&ctx=web6dot0`,
          "kannada",
        ),
        fetchSaavnJson(
          `${SAAVN_API}?__call=webapi.getLaunchData&api_version=4&_format=json&_marker=0&ctx=web6dot0`,
          "telugu",
        ),
        fetchSaavnJson(
          `${SAAVN_API}?__call=webapi.getLaunchData&api_version=4&_format=json&_marker=0&ctx=web6dot0`,
          "tamil",
        ),
      ]);

    const hiData = hindiLaunch.status === "fulfilled" ? hindiLaunch.value : {};
    const knData =
      kannadaLaunch.status === "fulfilled" ? kannadaLaunch.value : {};
    const teData = teluguLaunch.status === "fulfilled" ? teluguLaunch.value : {};
    const taData = tamilLaunch.status === "fulfilled" ? tamilLaunch.value : {};

    const indiaSuperhitsChart = (hiData.charts || []).find((c: any) =>
      /india superhits|top 50|trending today/i.test(String(c?.title || "")),
    );

    const songs: IndiaSong[] = [];
    const seen = new Set<string>();
    const addUnique = (items: IndiaSong[]) => {
      for (const s of items) {
        if (
          !seen.has(s.rawId) &&
          INDIAN_LANGS.has(s.language.trim().toLowerCase())
        ) {
          seen.add(s.rawId);
          songs.push(s);
        }
      }
    };

    if (indiaSuperhitsChart?.id) {
      try {
        const pl = await fetchPlaylistSongs(
          String(indiaSuperhitsChart.id),
          "India",
        );
        addUnique(pl.songs);
      } catch {
        // Fallback to launch trending songs below.
      }
    }

    // Mix direct trending hits from Hindi, Kannada, Telugu, Tamil when on Trending.
    if (category === "trending") {
      const hiSongs = (hiData.new_trending || [])
        .map((x: any) => mapSong(x, "Hindi"))
        .filter((s: IndiaSong | null): s is IndiaSong => s !== null);
      const knSongs = (knData.new_trending || [])
        .map((x: any) => mapSong(x, "Kannada"))
        .filter((s: IndiaSong | null): s is IndiaSong => s !== null);
      const teSongs = (teData.new_trending || [])
        .map((x: any) => mapSong(x, "Telugu"))
        .filter((s: IndiaSong | null): s is IndiaSong => s !== null);
      const taSongs = (taData.new_trending || [])
        .map((x: any) => mapSong(x, "Tamil"))
        .filter((s: IndiaSong | null): s is IndiaSong => s !== null);

      // Interleave top regional hits right near the top so users immediately hear India's best.
      const blended: IndiaSong[] = [];
      for (let i = 0; i < 6; i++) {
        if (hiSongs[i]) blended.push(hiSongs[i]);
        if (knSongs[i]) blended.push(knSongs[i]);
        if (teSongs[i]) blended.push(teSongs[i]);
        if (taSongs[i]) blended.push(taSongs[i]);
      }
      const topPool = [...blended, ...songs];
      songs.length = 0;
      seen.clear();
      addUnique(topPool);
    }

    // Featured charts showcase across India (Hindi, Kannada, Telugu, Tamil).
    const featured: IndiaCard[] = [];
    const seenCard = new Set<string>();
    const pushCard = (raw: any, lang: string) => {
      const c = mapCard(raw, lang);
      if (c && !seenCard.has(c.id)) {
        seenCard.add(c.id);
        featured.push(c);
      }
    };

    if (hiData.charts?.[0]) pushCard(hiData.charts[0], "Hindi");
    if (knData.charts?.[0]) pushCard(knData.charts[0], "Kannada");
    if (teData.charts?.[0]) pushCard(teData.charts[0], "Telugu");
    if (taData.charts?.[0]) pushCard(taData.charts[0], "Tamil");
    for (const c of (hiData.charts || []).slice(1, 5)) pushCard(c, "Hindi");
    for (const c of (knData.charts || []).slice(1, 3)) pushCard(c, "Kannada");

    const payload: IndiaFeedPayload = {
      category,
      title:
        category === "top50"
          ? "India Superhits Top 50"
          : "Trending Across India",
      featured: featured.slice(0, 8),
      songs: songs.slice(0, 50),
      updatedAt: Date.now(),
    };
    if (payload.songs.length > 0) feedCache.set(category, payload);
    return payload;
  }

  // Regional Indian language feeds (Hindi, Kannada, Telugu, Tamil, Punjabi, Malayalam)
  const lang = ALLOWED_LANGS.includes(category as (typeof ALLOWED_LANGS)[number])
    ? category
    : "hindi";

  const launch = await fetchSaavnJson(
    `${SAAVN_API}?__call=webapi.getLaunchData&api_version=4&_format=json&_marker=0&ctx=web6dot0`,
    lang,
  );

  const charts: any[] = Array.isArray(launch?.charts) ? launch.charts : [];
  const featured: IndiaCard[] = [];
  const seenCard = new Set<string>();
  for (const c of charts) {
    const card = mapCard(c, lang);
    if (card && !seenCard.has(card.id)) {
      seenCard.add(card.id);
      featured.push(card);
    }
  }
  for (const x of launch?.new_trending || []) {
    if (featured.length >= 10) break;
    const card = mapCard(x, lang);
    if (card && !seenCard.has(card.id)) {
      seenCard.add(card.id);
      featured.push(card);
    }
  }

  const songs: IndiaSong[] = [];
  const seenSong = new Set<string>();
  const addSongs = (arr: IndiaSong[]) => {
    for (const s of arr) {
      if (!seenSong.has(s.rawId)) {
        seenSong.add(s.rawId);
        songs.push(s);
      }
    }
  };

  // Load the language's primary Superhits / Top 50 chart playlist for instant full tracklist.
  const primaryChart =
    charts.find((c) => new RegExp(lang, "i").test(String(c?.title || ""))) ||
    charts[0];
  if (primaryChart?.id) {
    try {
      const pl = await fetchPlaylistSongs(String(primaryChart.id), lang);
      addSongs(pl.songs);
    } catch {
      // Fallback to new_trending songs below.
    }
  }

  const directTrending = (launch?.new_trending || [])
    .map((x: any) => mapSong(x, lang))
    .filter((s: IndiaSong | null): s is IndiaSong => s !== null);
  addSongs(directTrending);

  // If still thin, enrich with language search.
  if (songs.length < 15) {
    try {
      const searchRes = await fetchSaavnJson(
        `${SAAVN_API}?p=1&q=${encodeURIComponent(`top ${lang} songs`)}&_format=json&_marker=0&api_version=4&ctx=web6dot0&n=25&__call=search.getResults`,
        lang,
      );
      const searched = (searchRes?.results || [])
        .map((x: any) => mapSong(x, lang))
        .filter((s: IndiaSong | null): s is IndiaSong => s !== null);
      addSongs(searched);
    } catch {
      // Keep what we already collected.
    }
  }

  const payload: IndiaFeedPayload = {
    category: lang,
    title: `${capLang(lang)} Top Trending`,
    featured: featured.slice(0, 8),
    songs: songs.slice(0, 50),
    updatedAt: Date.now(),
  };
  if (payload.songs.length > 0) feedCache.set(lang, payload);
  return payload;
}

export async function searchIndia(
  query: string,
  limit = 25,
): Promise<{ songs: IndiaSong[]; featured: IndiaCard[] }> {
  const q = query.trim().slice(0, 120);
  if (!q) return { songs: [], featured: [] };

  const safeLimit = Math.max(5, Math.min(40, limit));
  const [songRes, autoRes] = await Promise.allSettled([
    fetchSaavnJson(
      `${SAAVN_API}?p=1&q=${encodeURIComponent(q)}&_format=json&_marker=0&api_version=4&ctx=web6dot0&n=${safeLimit}&__call=search.getResults`,
    ),
    fetchSaavnJson(
      `${SAAVN_API}?query=${encodeURIComponent(q)}&_format=json&_marker=0&ctx=web6dot0&__call=autocomplete.get`,
    ),
  ]);

  const songs: IndiaSong[] = [];
  const seen = new Set<string>();
  if (songRes.status === "fulfilled") {
    for (const raw of songRes.value?.results || []) {
      const s = mapSong(raw, "India");
      if (s && !seen.has(s.rawId)) {
        seen.add(s.rawId);
        songs.push(s);
      }
    }
  }

  const featured: IndiaCard[] = [];
  const seenCard = new Set<string>();
  if (autoRes.status === "fulfilled") {
    for (const raw of autoRes.value?.albums?.data || []) {
      const c = mapCard({ ...raw, type: "album" }, "India");
      if (c && !seenCard.has(c.id)) {
        seenCard.add(c.id);
        featured.push(c);
      }
    }
    for (const raw of autoRes.value?.playlists?.data || []) {
      const c = mapCard({ ...raw, type: "playlist" }, "India");
      if (c && !seenCard.has(c.id)) {
        seenCard.add(c.id);
        featured.push(c);
      }
    }
  }

  return { songs, featured: featured.slice(0, 8) };
}
