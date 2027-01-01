import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const rootDir = process.cwd();
const outFile = path.join(os.tmpdir(), `oath-vault-validate-world-${process.pid}.mjs`);
process.env.OATH_VALIDATE_WORLD_STANDALONE = '1';

try {
  await build({
    entryPoints: [path.join(rootDir, 'scripts/validateWorld.ts')],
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
