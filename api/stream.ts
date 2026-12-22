import handleUnifiedStream from "../src/backend/streamProxy.js";
import { withVercelHandler } from "./_utils.js";

export default withVercelHandler(async (request, corsHeaders) => {
  return handleUnifiedStream(request, corsHeaders);
});
