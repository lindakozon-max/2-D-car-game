import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDesign, designCost } from '../src/vehicle/design.js';
import { starterDesign } from '../src/vehicle/parts.js';

test('starter can be built and has a predictable cost', () => {
  assert.equal(validateDesign(starterDesign), null);
  assert.equal(designCost(starterDesign), 120);
});
test('rejects disconnected frames and accepts wheels without a frame directly above', () => {
  assert.match(validateDesign([{ type: 'frame', x: 0, y: 0 }, { type: 'frame', x: 3, y: 0 }]), /Connect/);
  assert.equal(validateDesign([{ type: 'frame', x: 0, y: 0 }, { type: 'wheel', x: 2, y: 1 }]), null);
});
test('rejects overlaps, malformed data and features not implemented yet', () => {
  assert.ok(validateDesign(null));
  assert.ok(validateDesign([null]));
  assert.ok(validateDesign([...starterDesign, starterDesign[0]]));
  assert.ok(validateDesign([{ type: 'booster', x: 0, y: 0 }]));
});
test('rejects designs with more than 120 parts', () => {
  const design = Array.from({ length: 121 }, (_, index) => ({
    type: 'frame', x: (index % 13) - 6, y: Math.floor(index / 13),
  }));
  assert.match(validateDesign(design), /1 and 120/);
});
