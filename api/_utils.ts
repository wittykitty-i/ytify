import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";

const ALLOWED_EXACT_ORIGINS = new Set([
  "https://ytsongx.vercel.app",
  "https://ytify.pp.ua",
  "https://ytify.netlify.app",
  "https://ytify-zeta.vercel.app",
  "http://localhost:3000",
  "http://localhost:5173",
]);

function isAllowedOrigin(origin: string | null): string | null {
  if (!origin) return null;
  if (ALLOWED_EXACT_ORIGINS.has(origin)) return origin;
  try {
    const u = new URL(origin);
    if (u.protocol === "https:" && u.hostname.endsWith(".vercel.app")) {
      return origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function buildCorsHeaders(
  request: Request,
): Record<string, string> {
  const origin = request.headers.get("Origin");
  const allowed = isAllowedOrigin(origin);
  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Range",
    "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
    Vary: "Origin",
  };
  if (allowed) {
    headers["Access-Control-Allow-Origin"] = allowed;
  }
  return headers;
}

export function toWebRequest(req: IncomingMessage): Request {
  const protoHeader = req.headers["x-forwarded-proto"];
  const protocol =
    typeof protoHeader === "string"
      ? protoHeader.split(",")[0].trim()
      : "https";
  const hostHeader = req.headers["x-forwarded-host"] || req.headers.host;
  const host =
    typeof hostHeader === "string"
      ? hostHeader.split(",")[0].trim()
      : "ytsongx.vercel.app";
  const rawUrl = req.url || "/";
  const url = `${protocol}://${host}${rawUrl}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    if (Array.isArray(value)) {
      for (const v of value) headers.append(key, v);
    } else {
      headers.set(key, value);
    }
  }

  return new Request(url, {
    method: req.method || "GET",
    headers,
  });
}

export async function sendWebResponse(
  res: ServerResponse,
  response: Response,
  isHead = false,
): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    // Avoid setting transfer-encoding manually in Node http.
    if (key.toLowerCase() === "transfer-encoding") return;
    res.setHeader(key, value);
  });

  if (isHead || !response.body) {
    res.end();
    return;
  }

  const nodeStream = Readable.fromWeb(response.body as any);
  let closed = false;
  res.on("close", () => {
    closed = true;
    nodeStream.destroy();
  });

  nodeStream.on("error", () => {
    if (!closed && !res.headersSent) {
      res.statusCode = 502;
    }
    if (!res.writableEnded) res.end();
  });

  nodeStream.pipe(res);
}

export function withVercelHandler(
  fn: (
    request: Request,
    corsHeaders: Record<string, string>,
  ) => Promise<Response>,
) {
  return async function handler(req: IncomingMessage, res: ServerResponse) {
    const request = toWebRequest(req);
    const corsHeaders = buildCorsHeaders(request);

    if (request.method === "OPTIONS") {
      res.statusCode = 204;
      for (const [k, v] of Object.entries(corsHeaders)) {
        res.setHeader(k, v);
      }
      res.end();
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      await sendWebResponse(
        res,
        new Response(JSON.stringify({ error: "Method Not Allowed" }), {
          status: 405,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }),
      );
      return;
    }

    try {
      const response = await fn(request, corsHeaders);
      await sendWebResponse(res, response, request.method === "HEAD");
    } catch {
      await sendWebResponse(
        res,
        new Response(JSON.stringify({ error: "Internal Server Error" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }),
      );
    }
  };
}
