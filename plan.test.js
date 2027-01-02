import test from 'node:test';
import assert from 'node:assert/strict';
import { books, orders } from './bible-data.js';
import { makePlan, streams } from './plan.js';

test('Alle 66 Bücher gehören genau einem Lesestrang an', () => {
  const all = Object.values(orders).flat();
  assert.equal(books.length, 66);
  assert.equal(all.length, 66);
  assert.equal(new Set(all).size, 66);
  assert.deepEqual(new Set(all), new Set(books.map(([name]) => name)));
  assert.equal(books.reduce((n, [, chapters]) => n + chapters.length, 0), 1189);
});

for (const startYear of [2023, 2024, 2027, 2098, 2100]) {
  test(`Vollständiger und lückenloser Plan ab ${startYear}`, () => {
    const plan = makePlan(startYear);
    assert.equal(plan[0].date, `${startYear}-01-01`);
    assert.equal(plan.at(-1).date, `${startYear + 2}-12-31`);
    assert.equal(plan.length, (Date.UTC(startYear + 3, 0, 1) - Date.UTC(startYear, 0, 1)) / 86400000);
    for (const day of plan) {
      assert.equal(Object.keys(day.readings).length, 3);
      for (const reading of Object.values(day.readings)) {
        assert.ok(reading.text);
        assert.ok(reading.end > reading.start);
      }
    }
    for (const key of ['ot']) {
      assert.equal(plan[0].readings[key].start, 0);
      assert.equal(plan.at(-1).readings[key].end, streams[key].total);
      for (let i = 1; i < plan.length; i++) assert.equal(plan[i - 1].readings[key].end, plan[i].readings[key].start);
    }
    assert.equal(plan[0].readings.poetry.start, 0);
    assert.equal(plan.at(-1).readings.poetry.end, streams.poetry.total * 2);
    for (let i = 1; i < plan.length; i++) {
      assert.equal(plan[i - 1].readings.poetry.end, plan[i].readings.poetry.start);
    }
    for (const year of [1, 2, 3]) {
      const days = plan.filter(day => day.year === year);
      assert.equal(days[0].readings.nt.start, 0);
      assert.equal(days.at(-1).readings.nt.end, streams.nt.total);
      for (let i = 1; i < days.length; i++) assert.equal(days[i - 1].readings.nt.end, days[i].readings.nt.start);
    }
  });
}

test('Schaltjahre werden korrekt berücksichtigt', () => {
  assert.ok(makePlan(2023).some(day => day.date === '2024-02-29'));
  assert.ok(!makePlan(2098).some(day => day.date === '2100-02-29'));
});

for (const [start, boundaries] of [
  ['2027-07-14', ['2027-07-14', '2028-07-14', '2029-07-14', '2030-07-14']],
  ['2024-02-29', ['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28']],
  ['2023-02-28', ['2023-02-28', '2024-02-28', '2025-02-28', '2026-02-28']],
  ['2099-12-31', ['2099-12-31', '2100-12-31', '2101-12-31', '2102-12-31']]
]) {
  test(`Drei lückenlose Planjahre ab ${start}`, () => {
    const plan = makePlan(start);
    assert.equal(plan[0].date, start);
    assert.equal(new Date(Date.parse(`${plan.at(-1).date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10), boundaries[3]);
    for (let year = 1; year <= 3; year++) {
      const days = plan.filter(day => day.year === year);
      assert.equal(days[0].date, boundaries[year - 1]);
      assert.equal(days.at(-1).readings.nt.end, streams.nt.total);
      assert.equal(days[0].readings.nt.start, 0);
      for (let i = 1; i < days.length; i++) assert.equal(days[i - 1].readings.nt.end, days[i].readings.nt.start);
    }
    for (const key of ['ot']) {
      assert.equal(plan[0].readings[key].start, 0);
      assert.equal(plan.at(-1).readings[key].end, streams[key].total);
      for (let i = 1; i < plan.length; i++) assert.equal(plan[i - 1].readings[key].end, plan[i].readings[key].start);
    }
    assert.equal(plan[0].readings.poetry.start, 0);
    assert.equal(plan.at(-1).readings.poetry.end, streams.poetry.total * 2);
    for (let i = 1; i < plan.length; i++) {
      assert.equal(plan[i - 1].readings.poetry.end, plan[i].readings.poetry.start);
    }
    assert.ok(plan.every(day => Object.values(day.readings).length === 3 && Object.values(day.readings).every(reading => reading.end > reading.start)));
  });
}

test('Ungültige Startdaten werden abgewiesen', () => {
  for (const date of ['', '2023-02-29', '2024-13-01', '1899-12-31', '9997-01-01', null]) assert.throws(() => makePlan(date), RangeError);
  assert.deepEqual(makePlan(2027), makePlan('2027-01-01'));
});

test('Erste Tagesportionen schließen bei bekannten Absatzgrenzen ab', () => {
  const plan = makePlan(2027);
  const first = plan[0];

  assert.match(first.readings.nt.text, /^Matthäus 1,1–25$/);
  assert.match(first.readings.poetry.text, /^Hiob 1,1–[0-9]+$/);
  assert.match(first.readings.ot.text, /^1\. Mose 1,1–19$/);
});

test('Poetische Bücher werden genau zweimal über drei Jahre gelesen', () => {
  for (const start of [2023, '2024-02-29', '2027-07-14']) {
    const plan = makePlan(start);
    assert.equal(plan.at(-1).readings.poetry.end, streams.poetry.total * 2);
    assert.equal(plan[0].readings.poetry.start, 0);
  }
});

test('Hiob 2 wird nicht mit einer einzelnen Dreivers-Lesung beendet', () => {
  const plan = makePlan(2027);
  assert.match(plan[3].readings.poetry.text, /Hiob 2,1–6/);
  assert.equal(plan[4].readings.poetry.text, 'Hiob 2,7–13');
  assert.ok(!plan.some(day => day.readings.poetry.text === 'Hiob 2,11–13'));
});

for (const start of [2027, '2024-02-29']) {
  test(`Abschnittsgrenzen werden im Plan ab ${start} bevorzugt`, () => {
    const plan = makePlan(start);
    for (const [key, minimum] of [['nt', 0.9], ['poetry', 0.75], ['ot', 0.9]]) {
      const stream = streams[key];
      const aligned = plan.filter(day => {
        const end = day.readings[key].end;
        return end === stream.total || (key === 'poetry' && end === stream.total * 2)
          || stream.boundaries.has(key === 'poetry' ? end % stream.total : end);
      }).length;
      assert.ok(aligned / plan.length >= minimum, `${key}: ${aligned}/${plan.length}`);
    }
  });
}