import test from 'node:test';
import assert from 'node:assert/strict';
import { START_DATE_KEY, progressKey, resolveStartDate } from './storage.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, value); },
    getKeys() { return [...values.keys()]; }
  };
}

test('Ein angefangener Plan startet am Folgetag nicht von vorne', () => {
  const storage = memoryStorage();

  const startDate = resolveStartDate(storage, '2027-01-01');
  assert.equal(startDate, '2027-01-01');
  assert.equal(storage.getItem(START_DATE_KEY), '2027-01-01');

  const key = progressKey(startDate);
  storage.setItem(key, JSON.stringify({
    '2027-01-01': { nt: true, poetry: true, ot: false }
  }));

  const nextDayStart = resolveStartDate(storage, '2027-01-02');
  assert.equal(nextDayStart, '2027-01-01');
  assert.deepEqual(
    JSON.parse(storage.getItem(progressKey(nextDayStart))),
    { '2027-01-01': { nt: true, poetry: true, ot: false } }
  );
});

test('Altes Jahres-Startdatum wird in das neue Startdatum migriert', () => {
  const storage = memoryStorage({ 'bibelleseplan-start-year': '2027' });

  assert.equal(resolveStartDate(storage, '2027-07-14'), '2027-01-01');
  assert.equal(storage.getItem(START_DATE_KEY), '2027-01-01');
  assert.equal(progressKey('2027-01-01'), 'bibelleseplan-progress-2027');
});

test('Vorhandener Fortschritt aus einer älteren Version wird nach dem Folgetag wiedergefunden', () => {
  const storage = memoryStorage({
    'bibelleseplan-progress-2027': JSON.stringify({
      '2027-01-01': { nt: true, poetry: true, ot: false }
    })
  });

  assert.equal(resolveStartDate(storage, '2027-01-02'), '2027-01-01');
  assert.equal(storage.getItem(START_DATE_KEY), '2027-01-01');
});

test('Ein benutzerdefiniertes Startdatum behält den Fortschrittsschlüssel', () => {
  assert.equal(
    progressKey('2027-07-14'),
    'bibelleseplan-progress-2027-07-14'
  );
});
