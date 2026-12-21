// A browser sends Origin on cross-site and same-site POSTs; a non-browser client
// sends none. Reject a request whose Origin names another host.
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) {
    const secFetchSite = request.headers.get('sec-fetch-site');
    return !secFetchSite || secFetchSite === 'same-origin' || secFetchSite === 'none';
  }
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}
