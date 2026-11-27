import { createHash } from 'node:crypto';
const urls = process.argv.slice(2);
if (!urls.length) urls.push('http://localhost:5181/room.json', 'http://localhost:5182/room.json');
for (const url of urls) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  if (response.headers.get('access-control-allow-origin') !== '*') throw new Error(`${url}: missing public CORS`);
  const pkg = await response.json();
  let bytes = 0;
  for (const file of pkg.files) {
    const asset = await fetch(new URL(file.path, url), { signal: AbortSignal.timeout(15000) });
    if (!asset.ok) throw new Error(`${file.path}: ${asset.status}`);
    if (asset.headers.get('access-control-allow-origin') !== '*') throw new Error(`${file.path}: missing CORS`);
    const data = Buffer.from(await asset.arrayBuffer());
    if (data.length !== file.bytes || createHash('sha256').update(data).digest('hex') !== file.sha256) throw new Error(`${file.path}: inventory mismatch`);
    if (file.path.endsWith('.js') && !asset.headers.get('content-type')?.includes('javascript')) throw new Error('Wrong JavaScript MIME type');
    bytes += data.length;
  }
  if (bytes !== pkg.totalBytes) throw new Error('Package total mismatch');
  console.log(`${pkg.manifest.id}: ${pkg.files.length} files, ${bytes} bytes, version ${pkg.version}, CORS + hashes OK`);
}
