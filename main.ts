// Lullock's hand-in (Node 22, standard library only): this program copies
// game/ and screenshots/ from beside itself to /output and writes
// /output/dossier.json with the vendored make.fun library, so the gate and
// the judge see exactly the files in this repository. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally first with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps, as the kit's reference gate.json states them: the
// dossier text is capped at 160 KiB, at most 4 screenshots of at most 256 KiB
// each, and game/ stays under 993 files and 48 MiB with no path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every one so a local run
  // shows the whole picture before the entry goes in.
  for (const line of listRefusals(out, caps, err.message)) console.error(line);
  process.exitCode = 1;
}

// Walk /output and name every file that breaks a cap, one line each.
function listRefusals(dir: string, caps: DossierCaps, firstRefusal: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotDir = join(dir, 'screenshots');
  let gameFiles = 0;
  let gameBytes = 0;
  const walk = (path: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else {
        gameFiles++;
        gameBytes += statSync(full).size;
        const rel = full.slice(gameDir.length + 1);
        if (Buffer.byteLength(rel, 'utf8') > caps.game_path_max_bytes) {
          found.push(`dossier cap: game/${rel} path over ${caps.game_path_max_bytes} bytes`);
        }
      }
    }
  };
  if (existsSync(gameDir)) walk(gameDir);
  if (gameFiles > caps.game_max_files) {
    found.push(`dossier cap: game/ holds ${gameFiles} files, over ${caps.game_max_files}`);
  }
  if (gameBytes > caps.game_max_bytes) {
    found.push(`dossier cap: game/ is ${gameBytes} bytes, over ${caps.game_max_bytes}`);
  }
  const indexHtml = join(gameDir, 'index.html');
  if (existsSync(indexHtml) && statSync(indexHtml).size > 1048576) {
    found.push('dossier cap: game/index.html over 1 MiB');
  }
  if (existsSync(shotDir)) {
    const shots = readdirSync(shotDir).filter((n) => !n.startsWith('.'));
    if (shots.length > caps.screenshots.max) {
      found.push(`dossier cap: ${shots.length} screenshots, over ${caps.screenshots.max}`);
    }
    for (const name of shots) {
      const size = statSync(join(shotDir, name)).size;
      if (size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${name} is ${size} bytes, over ${caps.screenshots.max_bytes}`);
      }
    }
  }
  const dossier = join(dir, 'dossier.json');
  // The gate caps the dossier at 1.5 MiB, tighter than the library's own cap.
  if (existsSync(dossier) && statSync(dossier).size > 1572864) {
    found.push('dossier cap: dossier.json over 1572864 bytes');
  }
  if (found.length === 0) found.push(`dossier: ${firstRefusal}`);
  return found;
}
