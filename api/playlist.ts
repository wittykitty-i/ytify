import getPlaylist from "../src/backend/getPlaylist.js";
import { withVercelHandler } from "./_utils.js";

const PLAYLIST_ID_RE = /^[a-zA-Z0-9_-]{10,80}$/;

export default withVercelHandler(async (request, corsHeaders) => {
  const url = new URL(request.url);
  const rawId = (url.searchParams.get("id") || "").trim().replace(/^VL/, "");
  const all = url.searchParams.get("all") === "true";

  if (!PLAYLIST_ID_RE.test(rawId)) {
    return new Response(JSON.stringify({ error: "Invalid playlist id" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const data = await getPlaylist(rawId, all);
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=180, s-maxage=600, stale-while-revalidate=600",
    },
  });
});
