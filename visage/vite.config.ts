import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import manifest from './manifest.json';
import shared from './shared-imports.json';
const hash = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex');
export default defineConfig({
  base: './',
  resolve: { alias: { '@portalverse/core': resolve(__dirname, 'sdk') } },
  build: {
    target: 'es2022', assetsInlineLimit: 0,
    rollupOptions: {
      input: resolve(__dirname, 'src/index.ts'), external: shared, preserveEntrySignatures: 'strict',
      output: { format: 'es', entryFileNames: 'assets/room-[hash].js', inlineDynamicImports: true },
    },
  },
  plugins: [{ name: 'room-package', enforce: 'post', generateBundle(_, bundle) {
    const files = Object.values(bundle).map(file => {
      const data = file.type === 'chunk' ? file.code : file.source;
      return { path: file.fileName, bytes: Buffer.byteLength(data), sha256: hash(data) };
    }).sort((a,b) => a.path.localeCompare(b.path));
    const entry = Object.values(bundle).find(f => f.type === 'chunk' && f.isEntry)!;
    if (entry.type !== 'chunk' || !entry.exports.includes('default')) this.error('Room entry must export its WorldModule');
    for (const file of Object.values(bundle)) if (file.type === 'chunk') {
      for (const id of file.imports) if (!shared.includes(id) && !bundle[id]) this.error(`Undeclared dependency: ${id}`);
      if (Object.keys(file.modules).some(id => id.includes('/node_modules/three/'))) this.error('Room bundled its own Three.js');
    }
    const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    if (totalBytes > 12 * 1024 * 1024 || files.some(f => f.bytes > 4 * 1024 * 1024)) this.error('Room exceeds package size budget');
    const version = hash(JSON.stringify(files)).slice(0, 20);
    this.emitFile({ type: 'asset', fileName: 'room.json', source: JSON.stringify({
      schema: 1, sdk: 'portalverse-stream-v1', three: '0.187.0', version,
      manifest, entry: entry.fileName, totalBytes, files,
      portals: { entrance: [0,0,36.25], exit: [0,0,-36.25] },
      capabilities: { rendering: 'three-tsl', webgpuPreferred: true, trustedCode: true },
    }, null, 2) });
  } }],
});
