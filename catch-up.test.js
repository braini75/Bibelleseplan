import test from 'node:test';
import assert from 'node:assert/strict';
import { overdueDays } from './catch-up.js';
import { makePlan } from './plan.js';

test('Nur offene Lesungen vergangener Tage zählen zum Aufholen', () => {
  const plan = makePlan('2024-02-28');
  const progress = {
    '2024-02-28': { nt: true, poetry: false, ot: true },
    '2024-02-29': { nt: true, poetry: true, ot: true },
    '2024-03-01': { nt: true }
  };
  assert.deepEqual(overdueDays(plan, progress, '2024-03-01'), [{ date: '2024-02-28', missing: ['poetry'] }]);
  assert.deepEqual(overdueDays(plan, progress, '2024-02-28'), []);
  progress['2024-02-28'].poetry = true;
  assert.deepEqual(overdueDays(plan, progress, '2024-03-01'), []);
  assert.deepEqual(overdueDays(plan, progress, '2024-03-02'), [{ date: '2024-03-01', missing: ['poetry', 'ot'] }]);
});

test('Auch nach dem Planende bleiben offene Lesungen sichtbar', () => {
  const plan = makePlan('2024-07-15');
  const overdue = overdueDays(plan, {}, '2028-01-01');
  assert.equal(overdue.length, plan.length);
  assert.equal(overdue.at(-1).date, plan.at(-1).date);
  assert.equal(overdue.at(-1).missing.length, 3);
});