import { spawn } from 'node:child_process';
import { mkdtemp, readFile, stat, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Run on a host that permits local server sockets and Chrome subprocess IPC.
const base = dirname(fileURLToPath(import.meta.url));
const scenes = JSON.parse(await readFile(join(base, 'shots.json'), 'utf8'));
const scratch = await mkdtemp(join(tmpdir(), 'kestrel-capture-'));
const server = spawn(process.execPath, ['serve.ts'], { cwd: base, stdio: ['ignore', 'pipe', 'pipe'] });
function run(executable, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { cwd: base, stdio: ['ignore', 'ignore', 'pipe'] });
    let errors = '';
    child.stderr.on('data', data => { errors += data; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(undefined) : reject(new Error(executable + ' failed: ' + errors)));
  });
}
try {
  await new Promise((resolve, reject) => {
    let errors = '';
    server.stdout.once('data', () => resolve(undefined));
    server.stderr.on('data', data => { errors += data; });
    server.on('error', reject);
    server.on('close', (code, signal) => reject(new Error('Static server could not start (exit ' + code + ', signal ' + signal + '): ' + errors))); 
  });
  // Capture all PNGs before replacing any of the delivered scene images.
  for (const scene of scenes) {
    const png = join(scratch, scene.name + '.png');
    await run('google-chrome', [
      '--headless=new', '--no-sandbox', '--disable-crashpad-for-testing',
      '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars',
      '--user-data-dir=' + join(scratch, 'profile'), '--window-size=1280,800',
      '--virtual-time-budget=6000', '--screenshot=' + png,
      'http://localhost:8080' + scene.url,
    ]);
    await run('convert', [png, '-strip', '-quality', '82', join(scratch, scene.name + '.jpg')]);
    const jpg = await readFile(join(scratch, scene.name + '.jpg'));
    if (jpg[0] !== 255 || jpg[1] !== 216 || jpg.at(-2) !== 255 || jpg.at(-1) !== 217) throw new Error('Incomplete JPEG');
    if ((await stat(join(scratch, scene.name + '.jpg'))).size > 262144) throw new Error('Screenshot over limit');
    await run('identify', [join(scratch, scene.name + '.jpg')]);
  }
  const { copyFile } = await import('node:fs/promises');
  for (const scene of scenes) await copyFile(join(scratch, scene.name + '.jpg'), join(base, scene.file));
  console.log('Captured four Chrome scenes and converted them to quality-82 JPEGs.');
} catch (error) {
  console.error(String(error));
  process.exitCode = 1;
} finally {
  server.kill();
  // Chrome may keep profile caches: leave the scratch directory for inspection.
  for (const scene of scenes) for (const ext of ['png', 'jpg']) {
    try { await unlink(join(scratch, scene.name + '.' + ext)); } catch {}
  }
  try { await rmdir(scratch); } catch {}
}
