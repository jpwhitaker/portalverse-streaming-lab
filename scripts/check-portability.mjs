import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd, maxBuffer: 64 * 1024 * 1024 });
const rules = [
  ['personal deployment URL', /https?:\/\/[^\s"'`<>]+\.(?:vercel\.app|railway\.app|workers\.dev|r2\.dev)(?:[/:\s"'`<>]|$)/i],
  ['personal filesystem path', /\/(?:Users|home)\/[a-zA-Z0-9_.-]+\//],
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['credential token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[A-Z0-9]{16}|vercel_[A-Za-z0-9_]{25,})\b/],
  ['Vercel project/team binding', /["'](?:projectId|orgId)["']\s*:\s*["'](?:prj_|team_|org_)[A-Za-z0-9]+["']/],
];
const failures = [];
function check(name, content, label = name) {
  if (/(^|\/)\.vercel\//.test(name) || /(^|\/)\.env(?:\..+)?$/.test(name) && !/\.example$/.test(name)
      || /\.(?:pem|key|p12|pfx)$/.test(name)) failures.push(`${label}: private configuration filename`);
  const text = content.toString('utf8');
  for (const [rule, pattern] of rules) if (pattern.test(text)) failures.push(`${label}: ${rule}`);
}

const files = git('ls-files', '-z').toString().split('\0').filter(Boolean);
for (const file of files) check(file, readFileSync(new URL(`../${file}`, import.meta.url)));
if (process.argv.includes('--history')) {
  for (const line of git('rev-list', '--objects', '--all').toString().trim().split('\n').filter(Boolean)) {
    const space = line.indexOf(' ');
    if (space < 0) continue;
    const hash = line.slice(0, space);
    const name = line.slice(space + 1);
    if (git('cat-file', '-t', hash).toString().trim() === 'blob') check(name, git('cat-file', 'blob', hash), `history:${name}`);
  }
}
if (failures.length) {
  console.error([...new Set(failures)].join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Portability scan passed for ${files.length} tracked files${process.argv.includes('--history') ? ' and reachable history' : ''}.`);
  console.log('Checks common credential formats and personal hosting bindings; not a comprehensive secret scanner.');
}
