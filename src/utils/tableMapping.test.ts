import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TABLE_OPTIONS,
  isValidTableCode,
  getTableLabel,
  getTableCode,
  isTakeawayTable,
} from './tableMapping';

test('TABLE_OPTIONS contains exactly the expected table codes and labels', () => {
  const codes = TABLE_OPTIONS.map((t) => t.value);
  assert.deepEqual(codes, [
    'm1',
    'm2',
    'm3',
    'm4',
    'm5',
    'm6',
    'm8',
    'm9',
    'm10',
    'm12',
    'm13',
    'm14',
    'TW',
  ]);

  // Ensure Table 7 and Table 11 are NOT present
  assert.equal(codes.includes('m7'), false);
  assert.equal(codes.includes('m11'), false);
  assert.equal(TABLE_OPTIONS.some((t) => t.label === 'Table 7'), false);
  assert.equal(TABLE_OPTIONS.some((t) => t.label === 'Table 11'), false);
});

test('isValidTableCode validates canonical codes and rejects invalid strings', () => {
  assert.equal(isValidTableCode('m8'), true);
  assert.equal(isValidTableCode('TW'), true);
  assert.equal(isValidTableCode('m12'), true);

  // Exact case sensitivity for TW
  assert.equal(isValidTableCode('tw'), false);
  assert.equal(isValidTableCode('Tw'), false);

  // Rejects display labels or omitted tables
  assert.equal(isValidTableCode('Table 8'), false);
  assert.equal(isValidTableCode('m7'), false);
  assert.equal(isValidTableCode('m11'), false);
  assert.equal(isValidTableCode(''), false);
  assert.equal(isValidTableCode(null), false);
  assert.equal(isValidTableCode(undefined), false);
});

test('getTableLabel converts database codes to human-readable labels', () => {
  assert.equal(getTableLabel('m8'), 'Table 8');
  assert.equal(getTableLabel('TW'), 'Takeaway');
  assert.equal(getTableLabel('m12'), 'Table 12');
  assert.equal(getTableLabel('m1'), 'Table 1');
  assert.equal(getTableLabel('m14'), 'Table 14');
});

test('getTableCode returns database codes from display labels', () => {
  assert.equal(getTableCode('Table 8'), 'm8');
  assert.equal(getTableCode('Takeaway'), 'TW');
  assert.equal(getTableCode('Table 12'), 'm12');
  assert.equal(getTableCode('m8'), 'm8');
  assert.equal(getTableCode('TW'), 'TW');
  assert.equal(getTableCode('Table 7'), null);
  assert.equal(getTableCode('Table 11'), null);
});

test('isTakeawayTable identifies takeaway table correctly', () => {
  assert.equal(isTakeawayTable('TW'), true);
  assert.equal(isTakeawayTable('Takeaway'), true);
  assert.equal(isTakeawayTable('m8'), false);
  assert.equal(isTakeawayTable('m12'), false);
});
