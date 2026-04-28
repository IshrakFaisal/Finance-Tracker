import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = path.join(root, 'dist-electron');

await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, 'package.json'), '{"type":"commonjs"}\n');
