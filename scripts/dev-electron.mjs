/* global process, fetch, console */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const binExt = isWindows ? '.cmd' : '';
const viteBin = path.join(root, 'node_modules', '.bin', `vite${binExt}`);
const electronBin = path.join(root, 'node_modules', '.bin', `electron${binExt}`);
const devServerUrl = 'http://127.0.0.1:5173';

const vite = spawn(viteBin, ['--host', '127.0.0.1'], {
  cwd: root,
  stdio: 'inherit',
  shell: isWindows
});

async function waitForVite() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(devServerUrl);
      if (response.ok) return;
    } catch {
      await delay(500);
    }
  }

  throw new Error('Timed out waiting for the Vite development server.');
}

try {
  await waitForVite();
  const electron = spawn(electronBin, ['.'], {
    cwd: root,
    stdio: 'inherit',
    shell: isWindows,
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: devServerUrl
    }
  });

  electron.on('exit', (code) => {
    vite.kill();
    process.exit(code ?? 0);
  });
} catch (error) {
  vite.kill();
  console.error(error);
  process.exit(1);
}
