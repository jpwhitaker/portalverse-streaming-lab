import { sessionCatalog } from '@portalverse/core/portal/sessionCatalog';
import { loadRoomPackage, type LoadStatus } from './roomPackage';
import lobby from './lobby';

const localOrigin = (port: number) => `${location.protocol}//${location.hostname}:${port}/room.json`;
const hosted = location.protocol === 'https:';
const sources: Record<string, string> = {
  'jp-visages-synthesis': import.meta.env.VITE_VISAGE_MANIFEST || (hosted ? 'https://visage.example/room.json' : localOrigin(5181)),
  'jp-abyss': import.meta.env.VITE_ABYSS_MANIFEST || (hosted ? 'https://abyss.example/room.json' : localOrigin(5182)),
};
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
for (const [id, url] of Object.entries(sources)) report({ id, url, phase: 'Not requested' });

export const streamLoaders = Object.fromEntries(sessionCatalog.worlds.map(manifest => [manifest.id,
  manifest.id === 'stream-lobby' ? async () => lobby : () => loadRoomPackage(sources[manifest.id], manifest, { report }),
]));
// Inspectable without changing player state. Never contains credentials.
Object.defineProperty(window, '__streamingLab', { value: { sources, statuses, sdk: 'portalverse-stream-v1' } });
