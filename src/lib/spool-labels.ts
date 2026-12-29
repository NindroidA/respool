// Printed labels carry this path in their QR code, so it has to keep working.
export function labelPath(shortId: string): string {
  return `/s/${shortId}`;
}

// The address inside a label's QR code
export function labelUrl(baseUrl: string, shortId: string): string {
  return baseUrl.replace(/\/+$/, "") + labelPath(shortId);
}

export function isShortId(value: string): boolean {
  return /^[a-z0-9]{1,32}$/.test(value);
}

export function shortIdFromPath(pathname: string): string | null {
  const shortId = pathname.match(/^\/s\/([^/]+)\/?$/)?.[1];
  return shortId && isShortId(shortId) ? shortId : null;
}
