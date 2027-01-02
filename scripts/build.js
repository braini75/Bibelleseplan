import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';

const files = ['index.html', 'style.css', 'app.js', 'storage.js', 'plan.js', 'print.js', 'bibleserver.js', 'catch-up.js', 'bible-data.js', 'section-data.js', 'manifest.webmanifest', 'icon.svg'];
const output = new URL('../dist/', import.meta.url);
const root = new URL('../', import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const hash = createHash('sha256');
for (const file of files) {
  const contents = await readFile(new URL(file, root));
  hash.update(file).update(contents);
  await cp(new URL(file, root), new URL(file, output));
}
const svg = await readFile(new URL('icon.svg', root), 'utf8');
for (const size of [180, 192, 512]) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  hash.update(png);
  await writeFile(new URL(`icon-${size}.png`, output), png);
}
const worker = await readFile(new URL('sw.js', root), 'utf8');
hash.update(worker);
const version = hash.digest('hex').slice(0, 16);
await writeFile(new URL('sw.js', output), worker
  .replace('__BUILD_VERSION__', version)
  .replace('/* BUILD_ICONS */', ", './icon-180.png', './icon-192.png', './icon-512.png'"));
console.log(`Website erstellt (Cache-Version ${version}).`);