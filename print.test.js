import test from 'node:test';
import assert from 'node:assert/strict';
import { compactReference } from './print.js';

test('Wiederholte Buchnamen werden nur innerhalb derselben Lesung ausgelassen', () => {
  assert.equal(compactReference('Apostelgeschichte 5,32–42; Apostelgeschichte 6,1–11'), 'Apostelgeschichte 5,32–42; 6,1–11');
  assert.equal(compactReference('1. Mose 50,22–26; 2. Mose 1,1–10'), '1. Mose 50,22–26; 2. Mose 1,1–10');
  assert.equal(compactReference('Hiob 1; Hiob 2,1–4'), 'Hiob 1; 2,1–4');
  assert.equal(compactReference('Hiob 1; unklar; Hiob 2'), 'Hiob 1; unklar; Hiob 2');
});