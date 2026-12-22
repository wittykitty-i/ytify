import { YTNodes } from "youtubei.js";
import {
  formatDuration,
  formatThumbnailId,
  formatTopicAuthor,
  getClient,
  getThumbnail,
  getVideoId,
} from "./utils.js";

export interface TrendingResult {
  songs: YTItem[];
  charts: YTPlaylistItem[];
  updatedAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
let cachedResult: TrendingResult | null = null;
let inflight: Promise<TrendingResult> | null = null;

function mapExploreSong(node: any): YTItem | null {
  if (!node?.is?.(YTNodes.MusicResponsiveListItem)) return null;
  const item = node.as(YTNodes.MusicResponsiveListItem);
  const id = getVideoId(item);
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;

  const title =
    item.title?.toString()?.trim() ||
    item.flex_columns?.[0]?.title?.toString()?.trim() ||
    "";
  if (!title) return null;

  // Explore's Trending shelf often puts "Artist • 7.6M views" in flex_columns[1]
  // without populating item.artists.
  let author = "";
  let authorId = "";
  let subtext = "";
  let duration = item.duration?.text || "";

  if (item.artists?.length && item.artists[0]?.name) {
    author = item.artists
      .map((a: any) => a.name)
      .filter(Boolean)
      .join(", ");
    authorId = item.artists[0]?.channel_id || "";
  }

  const flexRuns: any[] =
    item.flex_columns?.[1]?.title?.runs || item.subtitle?.runs || [];
  if (flexRuns.length > 0) {
    const rawLine = flexRuns
      .map((r) => r.text || "")
      .join("")
      .trim();
    const segments = rawLine
      .split("•")
      .map((s) => s.trim())
      .filter(Boolean);

    if (!author && segments[0]) {
      author = segments[0];
    }
    if (!authorId) {
      const artistRun = flexRuns.find((r) =>
        r.endpoint?.payload?.browseId?.startsWith("UC"),
      );
      if (artistRun) authorId = artistRun.endpoint.payload.browseId;
    }

    const extraParts: string[] = [];
    for (const seg of segments.slice(1)) {
      if (/^\d+:\d+(?::\d+)?$/.test(seg) && !duration) {
        duration = seg;
      } else {
        extraParts.push(seg);
      }
    }
    subtext = extraParts.join(" • ");
  }

  if (!subtext && item.views?.toString()) {
    subtext = item.views.toString();
  }

  const rawThumb = item.thumbnail?.contents?.[0]?.url || "";

  return {
    id,
    title,
    duration: formatDuration(duration),
    author: formatTopicAuthor(author || "YouTube Music"),
    authorId,
    img: formatThumbnailId(rawThumb) || id,
    subtext,
    type: "song",
  };
}

function mapChartPlaylists(data: any): YTPlaylistItem[] {
  const playlists: YTPlaylistItem[] = [];
  const seen = new Set<string>();
  const tabs =
    data?.contents?.singleColumnBrowseResultsRenderer?.tabs || [];
  const sections =
    tabs[0]?.tabRenderer?.content?.sectionListRenderer?.contents || [];

  for (const sec of sections) {
    const shelf = sec?.musicCarouselShelfRenderer || sec?.musicShelfRenderer;
    const contents = shelf?.contents || [];
    for (const entry of contents) {
      const item = entry?.musicTwoRowItemRenderer;
      if (!item) continue;
      const rawId: string =
        item.navigationEndpoint?.browseEndpoint?.browseId || "";
      if (!rawId) continue;
      const id = rawId.startsWith("VL") ? rawId.slice(2) : rawId;
      if (!id || (!id.startsWith("PL") && !id.startsWith("RDCLAK"))) continue;
      if (seen.has(id)) continue;
      seen.add(id);

      const title =
        item.title?.runs?.map((r: any) => r.text).join("").trim() || "";
      if (!title) continue;

      const subtitle =
        item.subtitle?.runs?.map((r: any) => r.text).join("").trim() || "";
      const thumbs =
        item.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail
          ?.thumbnails || [];

      playlists.push({
        id,
        name: title,
        author: subtitle || "YouTube Music Charts",
        img: formatThumbnailId(getThumbnail(thumbs)),
        type: "playlist",
      });
    }
  }

  return playlists.slice(0, 12);
}

async function fetchTrending(): Promise<TrendingResult> {
  const yt = await getClient();

  const [exploreRes, chartsRes] = await Promise.allSettled([
    yt.music.getExplore(),
    yt.actions.execute("/browse", {
      browseId: "FEmusic_charts",
      client: "YTMUSIC",
    }),
  ]);

  let songs: YTItem[] = [];
  if (exploreRes.status === "fulfilled") {
    const sections = exploreRes.value.sections || [];
    const trendingShelf = sections.find((s: any) =>
      /trending/i.test(s.header?.title?.toString?.() || ""),
    );
    songs = (trendingShelf?.contents || [])
      .map(mapExploreSong)
      .filter((item): item is YTItem => item !== null);
  }

  // Fallback to searching YTMusic trending songs if Explore returned nothing
  if (songs.length === 0) {
    try {
      const search = await yt.music.search("top trending songs", {
        type: "song",
      });
      songs = (search.songs?.contents || [])
        .map(mapExploreSong)
        .filter((item): item is YTItem => item !== null);
    } catch {
      songs = [];
    }
  }

  let charts: YTPlaylistItem[] = [];
  if (chartsRes.status === "fulfilled") {
    charts = mapChartPlaylists(chartsRes.value.data);
  }

  return {
    songs,
    charts,
    updatedAt: Date.now(),
  };
}

export default async function getTrending(forceRefresh = false): Promise<TrendingResult> {
  if (
    !forceRefresh &&
    cachedResult &&
    Date.now() - cachedResult.updatedAt < CACHE_TTL_MS &&
    cachedResult.songs.length > 0
  ) {
    return cachedResult;
  }

  if (!inflight || forceRefresh) {
    inflight = fetchTrending()
      .then((res) => {
        if (res.songs.length > 0 || res.charts.length > 0) {
          cachedResult = res;
        }
        return res;
      })
      .finally(() => {
        inflight = null;
      });
  }

  return inflight;
}
