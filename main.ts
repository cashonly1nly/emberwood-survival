// Emberwood Survival — hand-in program (Node 22, standard library only).
//
// Copies game/ and screenshots/ from beside this file into the output
// directory, then builds the make.fun dossier from them and writes it to
// dossier.json. Run from the repo root:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// When MAKEFUN_OUTPUT_DIR is unset, the output directory is /output.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(out, { recursive: true });
  // Copy the game and its screenshots into the output directory.
  cpSync(join(repoRoot, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(out, 'screenshots'), { recursive: true });

  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
} catch (error) {
  if (error instanceof DossierError) {
    // A dossier/caps violation (too many files, a screenshot too large, a
    // path too long, ...): report it plainly and fail the run so the
    // hand-in is never silently accepted with a bad dossier.
    console.error(error.message);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
