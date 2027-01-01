import test from 'node:test';
import assert from 'node:assert/strict';
import { bibleServerUrl, bibleServerLinks } from './bibleserver.js';
import { books } from './bible-data.js';
import { makePlan } from './plan.js';

test('Kapitel und Versbereiche werden als BibleServer-Verweise kodiert', () => {
  assert.equal(decodeURIComponent(bibleServerUrl('Matthäus 1,1–21')), 'https://www.bibleserver.com/SLT/Matthäus 1,1-21');
  assert.equal(decodeURIComponent(bibleServerUrl('1. Mose 1')), 'https://www.bibleserver.com/SLT/1. Mose 1');
  assert.equal(decodeURIComponent(bibleServerUrl('Psalmen 119,176')), 'https://www.bibleserver.com/SLT/Psalmen 119,176');
  assert.throws(() => bibleServerUrl('keine Stelle'), TypeError);
});

test('Alle Buchnamen und alle Tagesabschnitte können verlinkt werden', () => {
  for (const [book] of books) assert.ok(bibleServerUrl(`${book} 1,1`).startsWith('https://www.bibleserver.com/SLT/'));
  for (const year of [2023, 2024, 2027, 2098]) {
    for (const day of makePlan(year)) for (const { text } of Object.values(day.readings)) {
      const links = bibleServerLinks(text);
      assert.equal((links.match(/<a /g) || []).length, text.split('; ').length);
    }
  }
});

test('Kompakte Druckverweise behalten für jeden Abschnitt das vollständige Linkziel', () => {
  const html = bibleServerLinks('Apostelgeschichte 5,32–42; Apostelgeschichte 6,1–11', { compact: true });
  assert.match(html, />Apostelgeschichte 5,32–42<\/a>; <a /);
  assert.match(html, />6,1–11<\/a>/);
  assert.match(decodeURIComponent(html), /Apostelgeschichte 6,1-11/);
  assert.match(html, /rel="noopener noreferrer"/);
});