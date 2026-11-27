// Exercise the exact deployed ESM graph and import map without a GPU/browser.
// This verifies linkage and identity, not shader compilation or visual output.
import vm from 'node:vm';
import assert from 'node:assert/strict';
const [playerUrl = 'http://localhost:5180/', ...urls] = process.argv.slice(2);
if (!urls.length) urls.push('http://localhost:5181/room.json','http://localhost:5182/room.json');
const html = await (await fetch(playerUrl)).text();
const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1] || '{}').imports;
assert(map, 'Player must ship its shared runtime import map');
class ProgressEvent { constructor(type, values) { this.type = type; Object.assign(this, values); } }
const context = vm.createContext({ console, URL, URLSearchParams, TextDecoder, TextEncoder, performance, setTimeout, clearTimeout, fetch, Headers, Request, Response, AbortController, AbortSignal, ArrayBuffer, Blob, ProgressEvent });
const modules = new Map();
async function getModule(url) {
  if (!modules.has(url)) modules.set(url, (async () => {
    const response = await fetch(url);
    assert(response.ok, `${url}: HTTP ${response.status}`);
    return new vm.SourceTextModule(await response.text(), {
      context, identifier: url, initializeImportMeta(meta) { meta.url = url; },
    });
  })());
  return modules.get(url);
}
async function link(specifier, parent) {
  const url = map[specifier] ? new URL(map[specifier], playerUrl).href : new URL(specifier, parent.identifier).href;
  return getModule(url);
}
for (const url of urls) {
  const pkg = await (await fetch(url)).json();
  const module = await getModule(new URL(pkg.entry,url).href);
  await module.link(link); await module.evaluate();
  assert.equal(module.namespace.default.manifest.id, pkg.manifest.id);
  assert.equal(typeof module.namespace.default.mount, 'function');
  const three = (await getModule(new URL(map['three/webgpu'],playerUrl).href)).namespace;
  const scene = new three.Scene();
  const disposers = [], updates = [];
  const start = performance.now();
  await module.namespace.default.mount({
    scene, mode:'preview', player:null, gpu:null,
    breathe: () => new Promise(resolve => setTimeout(resolve,0)),
    onDispose: cb => disposers.push(cb), onUpdate: cb => updates.push(cb), onActivate() {},
    setTerrainHeight() {}, setWalkBounds() {}, setCollider() {}, allowFalling() {}, addPlatform() {},
  });
  assert(scene.children.length > 0, 'Room must populate the shared scene');
  for (const update of updates) update(1/60,1);
  disposers.reverse().forEach(dispose => dispose());
  assert.equal(scene.children.length,0,'Room must remove its scene objects on disposal');
  console.log(`${pkg.manifest.id}: shared ESM linkage, remote model loading, CPU mount/update/dispose OK (${Math.round(performance.now()-start)} ms)`);
}
const core = [...modules.keys()].filter(url => /\/chunks\/three.core-/.test(url));
assert.equal(core.length, 1, 'All room graphs must share one Three.js core');
console.log(`${modules.size} shared ESM modules; exactly one Three.js core. No WebGPU rendering performed.`);
