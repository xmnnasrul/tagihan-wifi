// Server-side mobile detection for the routing middleware and the app shell.
// Low-entropy client hints cover Chromium; the UA fallback covers Safari and friends.
// Android tablets omit "Mobi", so Android counts as mobile; iPad reports "iPad".
const MOBILE_UA = /Mobi|Android|iPhone|iPad|iPod/i;

export function isMobileRequestHeaders(headers: Headers): boolean {
  return headers.get('sec-ch-ua-mobile') === '?1' || MOBILE_UA.test(headers.get('user-agent') ?? '');
}
