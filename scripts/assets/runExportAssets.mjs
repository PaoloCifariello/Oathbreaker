import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const rootDir = process.cwd();
const outFile = path.join(os.tmpdir(), `oath-vault-export-assets-${process.pid}.mjs`);

try {
  await build({
    entryPoints: [path.join(rootDir, 'scripts/assets/exportAssets.ts')],
    outfile: outFile,
    bundle: true,
    platform: 'node',
    format: 'esm',
    tsconfig: path.join(rootDir, 'tsconfig.json'),
    logLevel: 'silent',
  });

  await import(pathToFileURL(outFile).href);
} finally {
  if (fs.existsSync(outFile)) {
    fs.unlinkSync(outFile);
  }
}
