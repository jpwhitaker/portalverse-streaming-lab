import { describe, expect, it, vi } from 'vitest';
import { loadRoomPackage, validateRoomPackage, SDK, THREE_VERSION } from '../app/roomPackage';
import { WorldRegistry } from '../packages/core/src/portal/registry';
import type { WorldContext, WorldManifest } from '../packages/core/src/types';

const manifest: WorldManifest = { id: 'test-room', name: 'Test', author: 'JP', description: '', accentColor: '#000000', kind: 'local', spawns: { default: { position: [0,0,35.75], yaw: 0 } } };
const pack = () => ({ schema: 1, sdk: SDK, three: THREE_VERSION, version: 'a'.repeat(20), manifest, entry: 'assets/room-a.js', totalBytes: 30,
  files: [{ path: 'assets/room-a.js', bytes: 10, sha256: 'a'.repeat(64) }, { path: 'assets/head-b.glb', bytes: 20, sha256: 'b'.repeat(64) }],
  portals: { entrance: [0,0,36.25], exit: [0,0,-36.25] } });

describe('remote room admission', () => {
  it('accepts a complete compatible asset inventory', () => expect(validateRoomPackage(pack(), manifest.id).totalBytes).toBe(30));
  it.each(['sdk','three','schema','version'] as const)('rejects incompatible %s', key => {
    const p = { ...pack(), [key]: 'unsupported' };
    expect(() => validateRoomPackage(p, manifest.id)).toThrow();
  });
  it.each(['../room.js', 'https://other.example/room.js', 'assets/../room.js', '/assets/room.js'])('rejects escaping entry %s', entry => {
    expect(() => validateRoomPackage({ ...pack(), entry }, manifest.id)).toThrow();
  });
  it('rejects a mismatched ID and moved portals', () => {
    expect(() => validateRoomPackage(pack(), 'another-room')).toThrow(/identity/);
    const p = pack(); p.portals.exit[0] = 10;
    expect(() => validateRoomPackage(p, manifest.id)).toThrow(/portal/);
  });
  it('counts every declared asset and rejects oversized files', () => {
    const p = pack(); p.files[1].bytes = 5 * 1024 * 1024;
    expect(() => validateRoomPackage(p, manifest.id)).toThrow(/budget/);
    expect(() => validateRoomPackage({ ...pack(), totalBytes: 10 }, manifest.id)).toThrow(/total/);
  });
  it('requires a unique inventory containing the entry', () => {
    const p = pack(); p.files[1].path = p.files[0].path;
    expect(() => validateRoomPackage(p, manifest.id)).toThrow(/duplicated/);
    expect(() => validateRoomPackage({ ...pack(), entry: 'assets/missing.js' }, manifest.id)).toThrow(/inventory/);
  });
});

describe('independent room loader', () => {
  it('imports from the room host and preserves live context getters, while locking route gates', async () => {
    const statuses: string[] = [];
    const dispose: Array<() => void> = [];
    let player: unknown = null;
    let received: WorldContext;
    const importer = vi.fn(async () => ({ default: { manifest, mount(ctx: WorldContext) { received = ctx; } } }));
    const module = await loadRoomPackage('https://room.example/release/room.json', manifest, {
      fetch: vi.fn(async () => new Response(JSON.stringify(pack()))) as unknown as typeof fetch,
      importModule: importer, report: s => statuses.push(s.phase),
    });
    expect(importer).toHaveBeenCalledWith('https://room.example/release/assets/room-a.js');
    await module.mount({ get player() { return player; }, onDispose: (cb: () => void) => dispose.push(cb) } as unknown as WorldContext);
    expect(received!.player).toBeNull();
    player = { position: [1,2,3] };
    expect(received!.player).toBe(player);
    expect(() => received!.customizeRouteGate!('exit', vi.fn())).toThrow(/cannot move/);
    expect(module.manifest).toBe(manifest);
    expect(statuses).toEqual(['Fetching manifest','Importing room','Downloaded','Mounting','Ready']);
    dispose.forEach(fn => fn()); expect(statuses.at(-1)).toBe('Unloaded');
  });
  it('does not execute incompatible packages', async () => {
    const importer = vi.fn();
    await expect(loadRoomPackage('https://room.example/room.json', manifest, {
      fetch: vi.fn(async () => new Response(JSON.stringify({ ...pack(), sdk: 'v9000' }))) as unknown as typeof fetch,
      importModule: importer,
    })).rejects.toThrow(/Incompatible/);
    expect(importer).not.toHaveBeenCalled();
  });
  it('reports failures, shares concurrent requests, and retries after an unavailable host recovers', async () => {
    let attempts = 0;
    const importer = vi.fn(async () => ({ default: { manifest, mount() {} } }));
    const fetcher = vi.fn(async () => ++attempts === 1 ? new Response('', { status: 503 }) : new Response(JSON.stringify(pack())));
    const report = vi.fn();
    const registry = new WorldRegistry({ version: 1, defaultWorldId: manifest.id, worlds: [manifest] }, {
      [manifest.id]: () => loadRoomPackage('https://room.example/room.json', manifest, { fetch: fetcher as unknown as typeof fetch, importModule: importer, report }),
    });
    const first = registry.loadWorld(manifest.id);
    expect(registry.loadWorld(manifest.id)).toBe(first);
    await expect(first).rejects.toThrow(/503/);
    expect(report.mock.calls.at(-1)?.[0].phase).toBe('Failed');
    await expect(registry.loadWorld(manifest.id)).resolves.toMatchObject({ manifest });
    expect(importer).toHaveBeenCalledOnce(); expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
