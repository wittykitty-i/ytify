import {
  MUSIC_CHANNELS,
  getMusicChannelSongs,
} from "../src/backend/youtubeHub.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();
  const refresh = url.searchParams.get("refresh") === "1";

  if (!id) {
    return new Response(JSON.stringify({ channels: MUSIC_CHANNELS }), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    });
  }

  const data = await getMusicChannelSongs(id, refresh);
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": refresh
        ? "no-store"
        : "public, max-age=300, s-maxage=900, stale-while-revalidate=1800",
    },
  });
});
