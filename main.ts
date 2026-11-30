// Emberwood — make.fun entry program (Node standard library only).
// Copies game/ and screenshots/ from this repository into the output dir and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
import { buildDossier } from './vendor/makefun-game.ts';
import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src).sort()) {
    const s = join(src, name);
    const d = join(dst, name);
    const st = statSync(s);
    if (st.isDirectory()) {
      copyTree(s, d);
    } else if (st.isFile()) {
      copyFileSync(s, d);
    }
  }
}

const repoRoot = new URL('.', import.meta.url).pathname;
copyTree(join(repoRoot, 'game'), join(outDir, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
}));
console.log('wrote ' + join(outDir, 'dossier.json'));
