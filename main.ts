// SHOREFALL DUEL hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ folders to the output
// directory and writes dossier.json with buildDossier from the vendored
// make.fun library. The grader runs this in a container with /output
// writable; locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program is deterministic: two runs over the same commit write the
// same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`shorefall-duel: dossier written (${dossier.length} bytes) to ${outputDir}`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`shorefall-duel: buildDossier refused this entry: ${err.message}`);
    console.error('Check game/ file caps, screenshot count/size, and that game/index.html exists.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
