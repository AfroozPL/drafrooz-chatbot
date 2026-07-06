/**
 * The widget's actual chat traffic is same-origin (it runs inside an iframe
 * served by this app), so CORS isn't strictly required today. This is kept
 * minimal and applied to /api/chat anyway so a future cross-origin widget
 * architecture (e.g. a shadow-DOM web component) doesn't need route changes.
 */
export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function corsOptionsResponse(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
