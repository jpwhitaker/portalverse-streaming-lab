import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
const root = resolve('dist');
const port = Number(process.env.PORT || 5181);
const types = {'.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png'};
createServer(async (req,res) => {
 res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Timing-Allow-Origin','*');
 if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
 if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
 try {
  const path = resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://local').pathname));
  if (!path.startsWith(root+sep) || !(await stat(path)).isFile()) throw new Error('not found');
  const body = await readFile(path);
  res.writeHead(200, {'Content-Type':types[extname(path)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':path.endsWith('room.json')?'no-cache':'public, max-age=31536000, immutable'});
  res.end(req.method === 'HEAD' ? undefined : body);
 } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port,'0.0.0.0',()=>console.log(`Room files: http://localhost:${port}/room.json`));
