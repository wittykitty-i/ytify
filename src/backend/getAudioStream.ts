import { getClient } from "./utils.js";

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const CACHE_TTL_MS = 25 * 60 * 1000;
const MAX_CHUNK_BYTES = 1_572_864;

function clampRangeHeader(rangeHeader: string | null): string {
  if (!rangeHeader) return `bytes=0-${MAX_CHUNK_BYTES - 1}`;
  const m = rangeHeader.trim().match(/^bytes=(\d+)-(\d*)$/i);
  if (!m) return rangeHeader;
  const start = parseInt(m[1], 10);
  if (!Number.isFinite(start) || start < 0) return `bytes=0-${MAX_CHUNK_BYTES - 1}`;
  const endRaw = m[2] ? parseInt(m[2], 10) : NaN;
  const maxEnd = start + MAX_CHUNK_BYTES - 1;
  const end = Number.isFinite(endRaw) && endRaw >= start ? Math.min(endRaw, maxEnd) : maxEnd;
  return `bytes=${start}-${end}`;
}

interface CachedAudioInfo {
  url: string;
  mimeType: string;
  bitrate: number;
  title: string;
  author: string;
  authorId: string;
  duration: number;
  ts: number;
}

const audioUrlCache = new Map<string, CachedAudioInfo | { error: string; ts: number }>();
let botBlockedUntil = 0;

function isAllowedUpstreamAudioUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && u.hostname.endsWith(".googlevideo.com");
  } catch {
    return false;
  }
}

async function resolveAudioInfo(id: string): Promise<CachedAudioInfo | null> {
  if (Date.now() < botBlockedUntil) {
    return null;
  }

  const cached = audioUrlCache.get(id);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return "url" in cached ? cached : null;
  }

  const yt = await getClient();
  const clients: Array<"IOS" | "ANDROID"> = ["IOS", "ANDROID"];

  for (const client of clients) {
    try {
      const info = await yt.getBasicInfo(id, { client });
      const status = info.playability_status?.status;
      if (status === "LOGIN_REQUIRED") {
        // Cloud datacenter IP flagged by YouTube; skip server retries for 5 min
        // so clients switch straight to the browser YouTube audio engine in <1ms.
        botBlockedUntil = Date.now() + 5 * 60 * 1000;
        return null;
      }
      if (status !== "OK") continue;

      const audioFormats = (info.streaming_data?.adaptive_formats || [])
        .filter(
          (f: any) =>
            typeof f?.mime_type === "string" &&
            f.mime_type.startsWith("audio/") &&
            typeof f.url === "string" &&
            isAllowedUpstreamAudioUrl(f.url),
        )
        .sort((a: any, b: any) => (b.bitrate || 0) - (a.bitrate || 0));

      if (audioFormats.length === 0) continue;

      const best = audioFormats[0] as any;
      const entry: CachedAudioInfo = {
        url: best.url,
        mimeType: best.mime_type.split(";")[0] || "audio/mp4",
        bitrate: best.bitrate || 0,
        title: info.basic_info?.title || "",
        author: info.basic_info?.author || "",
        authorId: info.basic_info?.channel_id || "",
        duration: info.basic_info?.duration || 0,
        ts: Date.now(),
      };
      audioUrlCache.set(id, entry);
      return entry;
    } catch {
      // Try next client.
    }
  }

  // Negative-cache briefly so repeat requests fall back immediately.
  audioUrlCache.set(id, { error: "unavailable", ts: Date.now() - CACHE_TTL_MS + 60_000 });
  return null;
}

export default async function handleAudioStream(
  request: Request,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();
  const infoOnly = url.searchParams.get("info") === "1";

  if (!VIDEO_ID_RE.test(id)) {
    return new Response(JSON.stringify({ error: "Invalid video id" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const info = await resolveAudioInfo(id);
  if (!info) {
    return new Response(
      JSON.stringify({
        fallback: true,
        error: "Direct audio stream unavailable on server",
      }),
      {
        status: 422,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  if (infoOnly) {
    return new Response(
      JSON.stringify({
        ok: true,
        streamUrl: `/api/audio?id=${encodeURIComponent(id)}`,
        mimeType: info.mimeType,
        bitrate: info.bitrate,
        title: info.title,
        author: info.author,
        authorId: info.authorId,
        duration: info.duration,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  if (!isAllowedUpstreamAudioUrl(info.url)) {
    return new Response(JSON.stringify({ error: "Invalid upstream URL" }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const upstreamHeaders: Record<string, string> = {
    "User-Agent":
      "com.google.ios.youtube/19.45.4 (iPhone16,2; U; CPU iOS 18_1_0 like Mac OS X)",
    Range: clampRangeHeader(request.headers.get("Range")),
  };

  let upstream: Response;
  try {
    upstream = await fetch(info.url, {
      headers: upstreamHeaders,
      signal: request.signal,
    });
  } catch {
    audioUrlCache.delete(id);
    return new Response(JSON.stringify({ fallback: true, error: "Upstream fetch failed" }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (upstream.status === 403 || upstream.status === 404) {
    audioUrlCache.delete(id);
    return new Response(JSON.stringify({ fallback: true, error: "Audio URL expired" }), {
      status: 422,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const responseHeaders = new Headers(corsHeaders);
  responseHeaders.set(
    "Content-Type",
    upstream.headers.get("Content-Type") || info.mimeType,
  );
  responseHeaders.set("Accept-Ranges", "bytes");
  responseHeaders.set("Cache-Control", "private, max-age=300");

  const contentLength = upstream.headers.get("Content-Length");
  if (contentLength) responseHeaders.set("Content-Length", contentLength);

  const contentRange = upstream.headers.get("Content-Range");
  if (contentRange) responseHeaders.set("Content-Range", contentRange);

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
