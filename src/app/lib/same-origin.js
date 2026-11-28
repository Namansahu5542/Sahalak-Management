/** True when the browser says the request came from our own site (CSRF guard for state-changing routes). */
export function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  try {
    return Boolean(origin) && new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}