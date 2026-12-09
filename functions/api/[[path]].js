/**
 * Catch-all JSON error handler for unknown `/api/*` routes.
 * Ensures agents and API clients always receive structured JSON errors
 * (with code, message, and resolution hint) rather than an HTML 404 page.
 */
import { apiJson } from "../_request-guards.js";

export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);
  return apiJson(
    {
      ok: false,
      error: "not_found",
      code: "not_found",
      message: `API endpoint "${pathname}" does not exist.`,
      hint: "See the OpenAPI specification at https://meguruto.app/openapi.json or developer docs at https://meguruto.app/docs for available endpoints.",
      docs: "https://meguruto.app/docs",
      openapi: "https://meguruto.app/openapi.json",
    },
    404,
  );
}
