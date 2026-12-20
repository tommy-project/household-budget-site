// HomeLedger entry program (Node 22, standard library only).
//
// Copies app/ and screenshots/ from beside this file into the output
// directory, then writes dossier.json for the copied entry. The output
// directory itself is never modified beyond receiving those entries:
// no permission changes, no rename, no removal of anything outside app/,
// screenshots/ and dossier.json.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const SOURCE_DIR = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const from = join(SOURCE_DIR, name);
  const to = join(OUTPUT_DIR, name);
  if (!existsSync(from)) {
    throw new Error('missing source directory: ' + from);
  }
  // Start clean inside the output directory so a repeated run cannot
  // leave stale files behind. Only the entry's own subdirectories
  // are touched; the output directory itself is never removed.
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyTree('app');
copyTree('screenshots');

const dossier = buildDossier(OUTPUT_DIR, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
