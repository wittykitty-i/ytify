import handleAudioStream from "../src/backend/getAudioStream.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  return handleAudioStream(request, corsHeaders);
});
