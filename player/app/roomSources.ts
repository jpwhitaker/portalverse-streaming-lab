/** Local discovery is limited to loopback/private hosts; hosted builds need explicit URLs. */
export function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host === '[::1]' || host === '::1') return true;
  const parts = host.split('.').map(Number);
  if (parts.length !== 4 || parts.some(p => !Number.isInteger(p) || p < 0 || p > 255)) return false;
  return parts[0] === 127 || parts[0] === 10 || (parts[0] === 192 && parts[1] === 168)
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31);
}

export type RoomSource = { url: string; error?: never } | { url?: never; error: string };

export function resolveRoomSource(
  configured: string | undefined,
  location: { protocol: string; hostname: string },
  port: number,
  setting: string,
): RoomSource {
  const value = configured?.trim();
  if (value) {
    try {
      const url = new URL(value);
      if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalHostname(url.hostname))) throw new Error();
      if (url.username || url.password || url.search || url.hash) throw new Error();
      if (/\.(example|invalid|test)$/.test(url.hostname) || url.hostname === 'example.com') throw new Error();
      return { url: url.href };
    } catch {
      return { error: `${setting} must be a public HTTPS manifest URL without credentials, query, or fragment (local HTTP is allowed).` };
    }
  }
  if (isLocalHostname(location.hostname) && ['http:', 'https:'].includes(location.protocol)) {
    const hostname = location.hostname.includes(':') && !location.hostname.startsWith('[') ? `[${location.hostname}]` : location.hostname;
    return { url: `${location.protocol}//${hostname}:${port}/room.json` };
  }
  return { error: `Set ${setting} to your room's public HTTPS /room.json URL and rebuild the player.` };
}
