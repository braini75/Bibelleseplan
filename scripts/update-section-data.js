import { readFile, writeFile } from 'node:fs/promises';
import { books } from '../bible-data.js';

const source = process.argv[2];
if (!source) throw new Error('Aufruf: node scripts/update-section-data.js PFAD_ZUR_DATENDATEI');

const ids = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
if (ids.length !== books.length) throw new Error('Buchzuordnung ist unvollständig');
const bookIndex = new Map(ids.map((id, index) => [id, index]));
const starts = books.map(() => new Map());
const lines = (await readFile(source, 'utf8')).trim().split(/\r?\n/);
if (!lines[0].startsWith('#Start verse of section\t')) throw new Error('Unbekanntes Format der Abschnittsdaten');

for (const [index, line] of lines.slice(1).entries()) {
  const [reference, , , countText, ...extra] = line.split('\t');
  const match = /^([^.]+)\.(\d+)\.(\d+)$/.exec(reference);
  const book = match && bookIndex.get(match[1]);
  const chapter = match && Number(match[2]);
  const verse = match && Number(match[3]);
  const count = Number(countText);
  if (book === undefined || !chapter || !verse || verse > (books[book][1][chapter - 1] || 0)
      || !Number.isInteger(count) || count < 1 || count > 20 || extra.length) {
    throw new Error(`Ungültiger Abschnittsanfang in Zeile ${index + 2}: ${reference}`);
  }
  const key = `${chapter}:${verse}`;
  starts[book].set(key, (starts[book].get(key) || 0) + count);
}

const data = starts.map((entries, index) => {
  if (!entries.size) throw new Error(`Keine Abschnittsdaten für ${books[index][0]}`);
  return [...entries].map(([key, count]) => {
    if (count > 20) throw new Error(`Mehr als 20 Übersetzungen für ${books[index][0]} ${key}`);
    return [...key.split(':').map(Number), count];
  })
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
});
const output = [
  '// Abschnittsanfänge und Häufigkeiten nach OpenBible.info, CC BY 4.0.',
  '// Quelle: https://a.openbible.info/data/bible-section-counts.txt',
  '// Lizenz: https://creativecommons.org/licenses/by/4.0/',
  '// Bearbeitet: Nur Anfangsstellen und aufsummierte Häufigkeiten, mit deutschen Buchnamen.',
  'export const sectionStarts = {',
  ...data.map((entries, index) => `  ${JSON.stringify(books[index][0])}: ${JSON.stringify(entries)},`),
  '};',
  ''
].join('\n');
await writeFile(new URL('../section-data.js', import.meta.url), output);
console.log(`${data.reduce((sum, entries) => sum + entries.length, 0)} Abschnittsanfänge für ${data.length} Bücher erzeugt.`);
