import type { WorldManifest, WorldModule } from '@portalverse/core/types';

export const SDK = 'portalverse-stream-v1';
export const THREE_VERSION = '0.187.0';
const MAX_ROOM_BYTES = 12 * 1024 * 1024;
const MAX_FILE_BYTES = 4 * 1024 * 1024;

export interface RoomPackage {
  schema: 1;
  sdk: string;
  three: string;
  version: string;
  manifest: WorldManifest;
  entry: string;
  totalBytes: number;
  files: Array<{ path: string; bytes: number; sha256: string }>;
  portals: { entrance: number[]; exit: number[] };
}

function packagePath(value: unknown): value is string {
  return typeof value === 'string' && /^assets\/[a-zA-Z0-9._/-]+$/.test(value)
    && !value.split('/').some(part => part === '..' || part === '.' || !part);
}

/** Admission checks for trusted packages; this is not a JavaScript sandbox. */
export function validateRoomPackage(value: unknown, id: string): RoomPackage {
  const p = value as RoomPackage;
  if (!p || p.schema !== 1 || p.sdk !== SDK || p.three !== THREE_VERSION) throw new Error('Incompatible room SDK or Three.js version');
  if (p.manifest?.id !== id || p.manifest.kind !== 'local') throw new Error('Room identity does not match the catalog');
  if (!/^[a-f0-9]{20}$/.test(p.version)) throw new Error('Invalid room version');
  if (!packagePath(p.entry) || !p.entry.endsWith('.js')) throw new Error('Invalid room entry');
  if (!Array.isArray(p.files) || !p.files.length || p.files.length > 128) throw new Error('Missing or excessive asset inventory');
  const seen = new Set<string>();
  let total = 0;
  for (const file of p.files) {
    if (!packagePath(file.path) || seen.has(file.path)) throw new Error('Invalid or duplicated asset path');
    if (!Number.isSafeInteger(file.bytes) || file.bytes < 1 || file.bytes > MAX_FILE_BYTES) throw new Error('Asset exceeds file budget');
    if (!/^[a-f0-9]{64}$/.test(file.sha256)) throw new Error('Asset needs a SHA-256 hash');
    seen.add(file.path); total += file.bytes;
  }
  if (total !== p.totalBytes || total > MAX_ROOM_BYTES) throw new Error('Room exceeds package budget or declared total is incorrect');
  if (!seen.has(p.entry)) throw new Error('Entry is not declared in inventory');
  if (JSON.stringify(p.portals) !== JSON.stringify({ entrance: [0,0,36.25], exit: [0,0,-36.25] })) throw new Error('Main portal positions are fixed by the player');
  return p;
}

export type LoadStatus = { id: string; phase: string; url: string; elapsedMs?: number; bytes?: number; version?: string; error?: string };
type Dependencies = {
  fetch: typeof fetch;
  importModule: (url: string) => Promise<{ default: WorldModule }>;
  report: (status: LoadStatus) => void;
};

/** Load code from the creator origin; let its assets resolve relative to that module. */
export async function loadRoomPackage(
  url: string, expected: WorldManifest,
  dependencies: Partial<Dependencies> = {},
): Promise<WorldModule> {
  const fetcher = dependencies.fetch ?? fetch;
  const importer = dependencies.importModule ?? (url => import(/* @vite-ignore */ url));
  const report = dependencies.report ?? (() => {});
  const start = performance.now();
  const send = (phase: string, extra: Partial<LoadStatus> = {}) => report({ id: expected.id, url, phase, elapsedMs: Math.round(performance.now() - start), ...extra });
  try {
    send('Fetching manifest');
    const response = await fetcher(url, { credentials: 'omit', cache: 'no-cache', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Room host returned HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > 65536) throw new Error('Room manifest is too large');
    const pkg = validateRoomPackage(JSON.parse(text), expected.id);
    send('Importing room', { bytes: pkg.totalBytes, version: pkg.version });
    const entryUrl = new URL(pkg.entry, url);
    if (!['https:', 'http:'].includes(entryUrl.protocol)) throw new Error('Room host must use HTTPS (HTTP for local development)');
    // Dynamic import has no cancellation API. A timeout frees the loader for retry,
    // but cannot interrupt code already executing on the main thread.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const imported = await Promise.race([
      importer(entryUrl.href),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Room module timed out')), 15000); }),
    ]).finally(() => clearTimeout(timer));
    const mod = imported.default;
    if (mod?.manifest?.id !== expected.id || typeof mod.mount !== 'function') throw new Error('Room module does not implement mount(ctx)');
    send('Downloaded', { bytes: pkg.totalBytes, version: pkg.version });
    return {
      // Host metadata controls routing, even if room code changes its manifest.
      manifest: expected,
      async mount(ctx) {
        const mountStart = performance.now();
        send('Mounting', { bytes: pkg.totalBytes, version: pkg.version });
        const roomContext = Object.create(ctx);
        Object.defineProperty(roomContext, 'customizeRouteGate', { value: () => { throw new Error('Room packages cannot move main portals'); } });
        try {
          await mod.mount(roomContext);
          send('Ready', { elapsedMs: Math.round(performance.now() - mountStart), bytes: pkg.totalBytes, version: pkg.version });
          ctx.onDispose(() => send('Unloaded', { bytes: pkg.totalBytes, version: pkg.version }));
        } catch (error) {
          send('Failed', { error: String(error) });
          throw error;
        }
      },
    };
  } catch (error) {
    send('Failed', { error: String(error) });
    throw error;
  }
}
