import { sessionCatalog } from '@portalverse/core/portal/sessionCatalog';
import { loadRoomPackage, type LoadStatus } from './roomPackage';
import lobby from './lobby';
import { resolveRoomSource, type RoomSource } from './roomSources';

const configuredSources: Record<string, RoomSource> = {
  'jp-visages-synthesis': resolveRoomSource(import.meta.env.VITE_VISAGE_MANIFEST, location, 5181, 'VITE_VISAGE_MANIFEST'),
  'jp-abyss': resolveRoomSource(import.meta.env.VITE_ABYSS_MANIFEST, location, 5182, 'VITE_ABYSS_MANIFEST'),
};
const sources = Object.fromEntries(Object.entries(configuredSources).map(([id, source]) => [id, source.url ?? '']));
const statuses = new Map<string, LoadStatus>();
const panel = document.createElement('details');
panel.style.cssText = 'position:fixed;left:14px;top:82px;z-index:40;max-width:min(430px,90vw);padding:9px 12px;border:1px solid #496275;border-radius:10px;background:#091521ed;color:#d7e9f5;font:12px system-ui;';
const title = document.createElement('summary'); title.textContent = 'Streaming lab · room hosts';
const body = document.createElement('div'); body.style.whiteSpace = 'pre-wrap';
panel.append(title, body); document.body.append(panel);
function draw() {
  body.textContent = [...statuses.values()].map(s => `${s.id}\n${s.phase}${s.bytes ? ` · ${(s.bytes/1024).toFixed(0)} KiB package` : ''}${s.elapsedMs != null ? ` · ${s.elapsedMs} ms` : ''}\n${s.url}\n${s.version ? `Version ${s.version}\n` : ''}${s.error || ''}`).join('\n\n')
    + '\n\nPackage sizes exclude the shared player runtime. Mount time includes cooperative yields; it is not GPU frame time. Trusted room code, not a sandbox.';
}
function report(status: LoadStatus) { statuses.set(status.id, status); draw(); }
for (const [id, source] of Object.entries(configuredSources)) {
  report({ id, url: source.url ?? '', phase: source.error ? 'Not configured' : 'Not requested', error: source.error });
}

export const streamLoaders = Object.fromEntries(sessionCatalog.worlds.map(manifest => [manifest.id,
  manifest.id === 'stream-lobby' ? async () => lobby : async () => {
    const source = configuredSources[manifest.id];
    if (!source?.url) throw new Error(source?.error ?? 'Room host is not configured.');
    return loadRoomPackage(source.url, manifest, { report });
  },
]));
// Inspectable without changing player state. Never contains credentials.
Object.defineProperty(window, '__streamingLab', { value: { sources, statuses, sdk: 'portalverse-stream-v1' } });
