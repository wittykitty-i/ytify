import { resolveSaavnSongUrl } from "./indiaCatalog.js";
import handleAudioStream from "./getAudioStream.js";

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const SAAVN_ID_RE = /^(?:saavn:)?([a-zA-Z0-9_-]{4,24})$/;
const ALLOWED_QUALITIES = new Set(["48", "96", "160", "320"]);
// Cap each streamed HTTP 206 slice at 1.5 MB so responses stay comfortably under
// serverless platform payload limits while supporting instant start and seeking.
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

function isAllowedSaavnUrl(raw: string): boolean {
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

export default async function handleUnifiedStream(
  request: Request,
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const url = new URL(request.url);
  const rawId = (url.searchParams.get("id") || "").trim();
  const qRaw = (url.searchParams.get("q") || "160").trim();
  const quality = ALLOWED_QUALITIES.has(qRaw) ? qRaw : "160";
  const resolveOnly = url.searchParams.get("resolve") === "1";

  // 1. Handle YouTube video IDs via our audio-only YouTube stream proxy.
  if (YT_ID_RE.test(rawId) && !rawId.startsWith("saavn:")) {
    return handleAudioStream(request, corsHeaders);
  }

  // 2. Handle Indian catalog IDs exclusively through server-side resolution.
  const match = rawId.match(SAAVN_ID_RE);
  if (!match) {
    return new Response(JSON.stringify({ error: "Invalid track id" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const songId = match[1];
  let resolved: { directUrl: string; basePath: string } | null = null;
  try {
    resolved = await resolveSaavnSongUrl(songId, quality);
  } catch {
    return new Response(JSON.stringify({ error: "Audio lookup failed" }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!resolved || !isAllowedSaavnUrl(resolved.directUrl)) {
    return new Response(JSON.stringify({ error: "Track stream unavailable" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (resolveOnly) {
    return new Response(
      JSON.stringify({
        ok: true,
        directUrl: resolved.directUrl,
        proxyUrl: `/api/stream?id=${encodeURIComponent(songId)}&q=${quality}`,
        bitrate: quality,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }

  // Stream audio bytes straight from our own app origin in 1.5 MB Range slices.
  const upstreamHeaders: Record<string, string> = {
    "User-Agent": "Mozilla/5.0",
    Range: clampRangeHeader(request.headers.get("Range")),
  };

  let upstream: Response;
  try {
    upstream = await fetch(resolved.directUrl, {
      headers: upstreamHeaders,
      signal: request.signal,
    });
  } catch {
    return new Response(JSON.stringify({ error: "Audio stream interrupted" }), {
      status: 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const responseHeaders = new Headers(corsHeaders);
  responseHeaders.set(
    "Content-Type",
    upstream.headers.get("Content-Type") || "audio/mp4",
  );
  responseHeaders.set("Accept-Ranges", "bytes");
  responseHeaders.set("Cache-Control", "public, max-age=3600");

  const len = upstream.headers.get("Content-Length");
  if (len) responseHeaders.set("Content-Length", len);
  const contentRange = upstream.headers.get("Content-Range");
  if (contentRange) responseHeaders.set("Content-Range", contentRange);

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
