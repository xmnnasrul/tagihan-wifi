const MOBILE_UA = /Mobi|Android|iPhone|iPad|iPod/i;

export function isMobileRequestHeaders(headers: Headers): boolean {
  return headers.get('sec-ch-ua-mobile') === '?1' || MOBILE_UA.test(headers.get('user-agent') ?? '');
}
