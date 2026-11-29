// Hand-in program for "Topple & Torque — Crashworks Yard" (make.fun physics
// sandbox bounty). It stages this repository's game/ and screenshots/ into
// the output directory and writes the dossier the scorer compares against.
//
// Two properties matter here:
//   * The output directory itself is never deleted. The grader mounts it,
//     and removing a mount point fails; only its contents are cleared.
//   * Clearing is repeat-safe. cpSync preserves the read-only modes of the
//     source checkout, so a tree staged by an earlier run may contain
//     directories nobody may write to. Before anything is removed — and
//     again right after copying — every staged path is made writable, so
//     this program can run any number of times against the same output.

import { chmodSync, cpSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// This file sits at the repository root, so its own location names the root
// no matter which directory the program is launched from.
const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Give a staged path owner-writable modes, directories first so their
// children can be reached: directories 0o755, plain files 0o644. Anything
// else (a link, a socket) is left alone; removal does not need its mode.
function makeWritable(path: string): void {
  const info = lstatSync(path);
  if (info.isDirectory()) {
    chmodSync(path, 0o755);
    for (const name of readdirSync(path)) makeWritable(join(path, name));
  } else if (info.isFile()) {
    chmodSync(path, 0o644);
  }
}

// Empty the output directory without touching the directory itself: each
// entry is made writable (an earlier run may have staged read-only copies)
// and then removed.
function clearContents(dir: string): void {
  for (const name of readdirSync(dir)) {
    const entry = join(dir, name);
    makeWritable(entry);
    rmSync(entry, { recursive: true, force: true });
  }
}

mkdirSync(outDir, { recursive: true });
clearContents(outDir);

for (const part of ['game', 'screenshots']) {
  const staged = join(outDir, part);
  cpSync(join(root, part), staged, { recursive: true });
  // The copies inherit the checkout's read-only modes; loosen them now so a
  // later run's clear step can always take them away again.
  makeWritable(staged);
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`topple-and-torque: staged game/ and screenshots/ in ${outDir}; dossier.json ${dossier.length} bytes`);
