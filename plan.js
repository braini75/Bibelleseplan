import { books, orders } from './bible-data.js';

const DAY = 86400000;
const bookMap = new Map(books);

function makeStream(names) {
  let total = 0;
  const chapters = [];
  for (const name of names) {
    const counts = bookMap.get(name);
    if (!counts) throw new Error(`Unbekanntes Buch: ${name}`);
    counts.forEach((verses, index) => {
      chapters.push({ name, chapter: index + 1, start: total, end: total + verses, verses });
      total += verses;
    });
  }
  return { chapters, total };
}

export const streams = Object.fromEntries(Object.entries(orders).map(([key, names]) => [key, makeStream(names)]));

export function readingRange(stream, index, days) {
  if (index < 0 || index >= days) throw new RangeError('Ungültiger Lesetag');
  const start = Math.floor(index * stream.total / days);
  const end = Math.floor((index + 1) * stream.total / days);
  const parts = [];
  for (const c of stream.chapters) {
    if (c.end <= start) continue;
    if (c.start >= end) break;
    const first = Math.max(start, c.start) - c.start + 1;
    const last = Math.min(end, c.end) - c.start;
    const suffix = first === 1 && last === c.verses ? '' : `,${first}${last === first ? '' : `–${last}`}`;
    parts.push(`${c.name} ${c.chapter}${suffix}`);
  }
  return { start, end, text: parts.join('; ') };
}

export function makePlan(startDate) {
  // Die bisherige Jahreszahl bleibt für bestehende Aufrufer und gespeicherte Pläne gültig.
  const value = Number.isInteger(startDate) ? `${startDate}-01-01` : startDate;
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new RangeError('Ungültiges Startdatum');
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText), month = Number(monthText), day = Number(dayText);
  const first = Date.UTC(year, month - 1, day);
  if (year < 1900 || year > 9996 || new Date(first).toISOString().slice(0, 10) !== value) throw new RangeError('Ungültiges Startdatum');
  // Der 29. Februar wird in Nichtschaltjahren auf den 28. Februar gelegt.
  const anniversary = offset => Date.UTC(year + offset, month - 1, Math.min(day, new Date(Date.UTC(year + offset, month, 0)).getUTCDate()));
  const boundaries = [first, anniversary(1), anniversary(2), anniversary(3)];
  const end = boundaries[3];
  const totalDays = (end - first) / DAY;
  const plan = [];
  for (let i = 0; i < totalDays; i++) {
    const date = new Date(first + i * DAY);
    const year = date.getTime() < boundaries[1] ? 1 : date.getTime() < boundaries[2] ? 2 : 3;
    const yearStart = boundaries[year - 1];
    const yearDays = (boundaries[year] - yearStart) / DAY;
    const yearIndex = (date.getTime() - yearStart) / DAY;
    plan.push({
      date: date.toISOString().slice(0, 10),
      year,
      day: i + 1,
      readings: {
        nt: readingRange(streams.nt, yearIndex, yearDays),
        poetry: readingRange(streams.poetry, i, totalDays),
        ot: readingRange(streams.ot, i, totalDays)
      }
    });
  }
  return plan;
}