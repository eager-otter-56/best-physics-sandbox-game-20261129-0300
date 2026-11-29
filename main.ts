// Hand-in for "Topple & Torque — Crashworks Yard", the physics sandbox game
// built for the make.fun best-physics-sandbox-game-20261129-0300 bounty.
//
// What this program does, in three steps:
//   1. Takes the game (game/) and its four screenshots (screenshots/) from the
//      repository this file sits in and copies them into the output directory.
//   2. Asks the kit's vendor library (vendor/makefun-game.ts) to describe that
//      output directory as a dossier: a canonical JSON record of the game's
//      files and screenshots.
//   3. Writes that dossier as dossier.json next to the copied files.
//
// The output directory comes from MAKEFUN_OUTPUT_DIR, or /output when the
// variable is unset. The program finds the repository from its own location,
// never from the working directory, so it runs the same from anywhere. It
// only uses the Node standard library and the kit's vendor file, and it
// leaves no trace of itself in the output: the dossier is built purely from
// the copied game and screenshots, so two runs write byte-identical files.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The caps the bounty scores with: at most four screenshots of at most
// 256 KiB each, a dossier text of at most 160 KiB, and a game tree of at
// most 993 entries and 48 MiB. The game cap is 993, not 1000, because the
// grader counts the output directory's own entries alongside the game's:
// 993 game entries plus game/, screenshots/ and its four files, and
// dossier.json come to exactly 1000.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

/** The two trees every entry hands in, in the order they are copied. */
const HAND_IN_TREES = ['game', 'screenshots'];

function main(): void {
  // The repository root is the directory this file lives in.
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  // Start from a clean output directory so a stale file from an earlier run
  // can never leak into the hand-in.
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  for (const tree of HAND_IN_TREES) {
    const source = join(repoRoot, tree);
    if (!existsSync(source)) {
      throw new Error(`main.ts: the repository holds no ${tree}/ to hand in`);
    }
    cpSync(source, join(outDir, tree), { recursive: true });
  }

  // The dossier is computed from the output directory, so it describes
  // exactly what the grader will see.
  const dossier = buildDossier(outDir, DOSSIER_CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  console.log(
    `handed in ${HAND_IN_TREES.join(' + ')} and dossier.json (${dossier.length} bytes) to ${outDir}`,
  );
}

main();
