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
    for (const key of ['poetry', 'ot']) {
      assert.equal(plan[0].readings[key].start, 0);
      assert.equal(plan.at(-1).readings[key].end, streams[key].total);
      for (let i = 1; i < plan.length; i++) assert.equal(plan[i - 1].readings[key].end, plan[i].readings[key].start);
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