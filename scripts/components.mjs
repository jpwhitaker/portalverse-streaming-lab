import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const action = process.argv[2];
if (!['install', 'build', 'test', 'start'].includes(action)) throw new Error('Use install, build, test, or start.');
const components = ['visage', 'abyss', 'player'];
const children = new Set();
let stopping = false;
function stop() {
  stopping = true;
  for (const child of children) child.kill('SIGTERM');
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

function run(component) {
  return new Promise((resolve, reject) => {
    console.log(`\n[${component}] ${action}`);
    const args = ['--dir', `${root}${component}`, ...(action === 'install' ? ['install', '--frozen-lockfile'] : ['run', action])];
    const child = spawn('pnpm', args, { stdio: 'inherit', shell: false });
    children.add(child);
    child.on('error', reject);
    child.on('exit', code => {
      children.delete(child);
      if (stopping || code === 0) resolve();
      else reject(new Error(`${component} ${action} exited with ${code}`));
    });
  });
}

try {
  if (action === 'start') await Promise.all(components.map(run));
  else for (const component of components) { if (stopping) break; await run(component); }
} catch (error) {
  console.error(error.message);
  stop();
  process.exitCode = 1;
}
