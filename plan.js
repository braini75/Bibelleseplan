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

export function makePlan(startYear) {
  if (!Number.isInteger(startYear) || startYear < 1900 || startYear > 9996) throw new RangeError('Ungültiges Startjahr');
  const first = Date.UTC(startYear, 0, 1);
  const end = Date.UTC(startYear + 3, 0, 1);
  const totalDays = (end - first) / DAY;
  const plan = [];
  for (let i = 0; i < totalDays; i++) {
    const date = new Date(first + i * DAY);
    const year = date.getUTCFullYear();
    const yearStart = Date.UTC(year, 0, 1);
    const yearDays = (Date.UTC(year + 1, 0, 1) - yearStart) / DAY;
    const yearIndex = (date.getTime() - yearStart) / DAY;
    plan.push({
      date: date.toISOString().slice(0, 10),
      year: year - startYear + 1,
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