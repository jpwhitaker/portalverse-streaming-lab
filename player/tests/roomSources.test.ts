import { describe, expect, it } from 'vitest';
import { isLocalHostname, resolveRoomSource } from '../app/roomSources';

const setting = 'VITE_VISAGE_MANIFEST';
const hosted = { protocol: 'https:', hostname: 'my-player.example' };
describe('portable room hosts', () => {
  it.each(['https:', 'http:'])('has no fallback on a public %s host', protocol => {
    const source = resolveRoomSource('', { ...hosted, protocol }, 5181, setting);
    expect(source.url).toBeUndefined();
    expect(source.error).toContain(setting);
  });
  it.each(['localhost', '127.0.0.1', '192.168.1.42', '10.1.2.3', '172.16.0.2', '[::1]'])('discovers local servers from %s', hostname => {
    expect(resolveRoomSource(undefined, { protocol: 'http:', hostname }, 5181, setting).url).toBe(`http://${hostname}:5181/room.json`);
  });
  it('uses the deployer-supplied host even during local development', () => {
    expect(resolveRoomSource('https://rooms.example.org/releases/v1/room.json', { protocol: 'http:', hostname: 'localhost' }, 5181, setting).url)
      .toBe('https://rooms.example.org/releases/v1/room.json');
  });
  it.each(['http://rooms.example.org/room.json', 'javascript:alert(1)', 'https://user:password@rooms.example.org/room.json', 'https://rooms.example.org/room.json?token=secret', 'https://rooms.example.org/room.json#secret', 'https://visage.example/room.json', '/room.json'])('rejects invalid or credential-bearing configuration', url => {
    const source = resolveRoomSource(url, hosted, 5181, setting);
    expect(source.url).toBeUndefined();
    expect(source.error).toContain(setting);
    expect(source.error).not.toContain(url);
  });
  it.each(['172.32.0.1', '192.169.0.1', 'localhost.attacker.com', '10.999.0.1', '8.8.8.8'])('does not classify %s as a local host', host => {
    expect(isLocalHostname(host)).toBe(false);
  });
});
