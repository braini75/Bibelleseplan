import { books, orders } from './bible-data.js';
import { sectionStarts } from './section-data.js';

const DAY = 86400000;
const bookMap = new Map(books);

function makeStream(names) {
  let total = 0;
  const chapters = [];
  const boundaries = new Map();
  for (const name of names) {
    const counts = bookMap.get(name);
    if (!counts) throw new Error(`Unbekanntes Buch: ${name}`);
    const starts = sectionStarts[name];
    if (!starts) throw new Error(`Fehlende Abschnittsdaten: ${name}`);
    counts.forEach((verses, index) => {
      const chapter = index + 1;
      for (const [sectionChapter, verse, count] of starts) {
        if (sectionChapter === chapter) boundaries.set(total + verse - 1, count);
      }
      chapters.push({ name, chapter, start: total, end: total + verses, verses });
      total += verses;
    });
  }
  return { chapters, boundaries, total };
}

export const streams = Object.fromEntries(Object.entries(orders).map(([key, names]) => [key, makeStream(names)]));

function repeatedStream(stream, passes) {
  if (passes === 1) return stream;
  const chapters = [];
  const boundaries = new Map();
  for (let pass = 0; pass < passes; pass++) {
    const offset = pass * stream.total;
    for (const chapter of stream.chapters) {
      chapters.push({
        ...chapter,
        start: chapter.start + offset,
        end: chapter.end + offset
      });
    }
    for (const [position, count] of stream.boundaries) boundaries.set(position + offset, count);
  }
  return { chapters, boundaries, total: stream.total * passes };
}

const allocationCache = new WeakMap();

function allocate(stream, days, passes) {
  let cached = allocationCache.get(stream);
  if (!cached) {
    cached = new Map();
    allocationCache.set(stream, cached);
  }
  const cacheKey = `${days}:${passes}`;
  if (cached.has(cacheKey)) return cached.get(cacheKey);

  const repeated = repeatedStream(stream, passes);
  const average = repeated.total / days;
  const minLength = Math.max(1, Math.floor(average * 0.3));
  const maxLength = Math.ceil(average * 2.5);
  const window = Math.ceil(average * 2);
  // Ein globales Optimum vermeidet sehr kurze Folgetage nach einem Abschnittsende.
  let previous = [{ position: 0, cost: 0, parent: null }];
  for (let day = 1; day <= days; day++) {
    const ideal = day * average;
    const min = day === days ? repeated.total : Math.max(day * minLength, Math.floor(ideal - window));
    const max = day === days ? repeated.total : Math.min(repeated.total - (days - day) * minLength, Math.ceil(ideal + window));
    const current = [];
    for (let position = min; position <= max; position++) {
      let best = null;
      const votes = repeated.boundaries.get(position);
      const boundaryCost = day === days ? 0 : votes ? 1 / (votes + 1) : 2.5;
      for (const parent of previous) {
        const length = position - parent.position;
        if (length < minLength || length > maxLength) continue;
        const difference = (length - average) / average;
        const shortfall = Math.max(0, 0.6 - length / average);
        const cost = parent.cost + 4 * difference ** 2 + 8 * shortfall ** 2 + boundaryCost;
        if (!best || cost < best.cost) best = { position, cost, parent };
      }
      if (best) current.push(best);
    }
    if (!current.length) throw new Error(`Lesungen können für Tag ${day} nicht aufgeteilt werden`);
    previous = current;
  }
  const positions = Array(days + 1);
  let node = previous[0];
  for (let day = days; day >= 0; day--) {
    positions[day] = node.position;
    node = node.parent;
  }
  const result = { stream: repeated, positions };
  cached.set(cacheKey, result);
  return result;
}

export function readingRange(stream, index, days, passes = 1) {
  if (index < 0 || index >= days) throw new RangeError('Ungültiger Lesetag');
  const { stream: repeated, positions } = allocate(stream, days, passes);
  const start = positions[index];
  const end = positions[index + 1];
  const parts = [];
  for (const c of repeated.chapters) {
    if (c.end <= start) continue;
    if (c.start >= end) break;
    const first = Math.max(start, c.start) - c.start + 1;
    const last = Math.min(end, c.end) - c.start;
    const suffix = `,${first}${last === first ? '' : `–${last}`}`;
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
    const nt = readingRange(streams.nt, yearIndex, yearDays);
    const poetry = readingRange(streams.poetry, i, totalDays, 2);
    const ot = readingRange(streams.ot, i, totalDays);
    plan.push({
      date: date.toISOString().slice(0, 10),
      year,
      day: i + 1,
      readings: {
        nt,
        poetry,
        ot
      }
    });
  }
  return plan;
}