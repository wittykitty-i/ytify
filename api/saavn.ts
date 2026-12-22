import getSaavn from "../src/backend/getSaavn.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  const url = new URL(request.url);
  const title = (url.searchParams.get("title") || "").trim();
  if (!title) {
    return new Response(JSON.stringify({ error: "Missing title parameter" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const artist = (url.searchParams.get("artist") || "").trim();
  const duration = (url.searchParams.get("duration") || "").trim();
  const quality = (url.searchParams.get("quality") || "medium").trim();

  const result = await getSaavn({ title, artist, duration, quality });
  if (!result) {
    return new Response(JSON.stringify({ found: false }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify(result), {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
    },
  });
});
