import { searchIndia } from "../src/backend/indiaCatalog.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim();
  const limit = parseInt(url.searchParams.get("limit") || "25", 10) || 25;

  const data = q ? await searchIndia(q, limit) : { songs: [], featured: [] };
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=1800",
    },
  });
});
