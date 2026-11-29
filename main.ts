// TOPPLE & TORQUE — hand-in entrypoint.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with the kit's buildDossier.
//
// The output directory itself is never removed: the grader mounts it, so
// deleting it fails with EPERM. Only its contents are cleared, and every
// copied tree is made writable first, so a second run against the same
// output (or a read-only copy) still succeeds.
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the gate would refuse, so they are checked here first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function makeWritableTree(path: string): void {
  const stats = statSync(path);
  if (stats.isDirectory()) {
    for (const entry of readdirSync(path)) {
      makeWritableTree(join(path, entry));
    }
    chmodSync(path, 0o755);
  } else {
    chmodSync(path, 0o644);
  }
}

// Clear the output's contents, never the output directory itself.
function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    makeWritableTree(path);
    rmSync(path, { recursive: true, force: true });
  }
}

function countEntries(dir: string): number {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    count++;
    if (entry.isDirectory()) count += countEntries(join(dir, entry.name));
  }
  return count;
}

function totalBytes(dir: string): number {
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) bytes += totalBytes(path);
    else bytes += statSync(path).size;
  }
  return bytes;
}

function main(): void {
  clearOutputContents(outDir);
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  cpSync(gameSrc, join(outDir, 'game'), { recursive: true, dereference: true });
  cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true, dereference: true });
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, caps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message} (limit: ${err.limit ?? 'n/a'})`);
      console.error(`game entries: ${countEntries(join(outDir, 'game'))}, game bytes: ${totalBytes(join(outDir, 'game'))}`);
      console.error(`screenshots: ${readdirSync(join(outDir, 'screenshots')).join(', ')}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
