import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBoost } from '../src/vehicle/boost.js';
import { copyRoad, addRoadCollision } from '../src/tracks/drawnRoad.js';
import { config } from '../src/config.js';

test('rocket thrust works without wheel contact and follows the chassis angle', () => {
  const chassis = { angle: -Math.PI / 2, force: { x: 0, y: 0 } };
  applyBoost(chassis, 1, 1);
  assert.ok(Math.abs(chassis.force.x) < 1e-10);
  assert.ok(chassis.force.y < 0);
  chassis.angle = 0;
  chassis.force = { x: 0, y: 0 };
  applyBoost(chassis, 2, -1);
  assert.ok(chassis.force.x < 0);
  assert.equal(chassis.force.y, 0);
  chassis.force = { x: 0, y: 0 };
  applyBoost(chassis, 100, 1);
  assert.equal(chassis.force.x, config.maxBoosterForce);
});

test('a saved road recreates the same collision geometry on each run', () => {
  const saved = [{ start: { x: 100, y: 500 }, finish: { x: 200, y: 450 } }];
  const build = road => {
    const bodies = [];
    const scene = { matter: { add: { rectangle: (...args) => bodies.push(args) } } };
    road.forEach(segment => addRoadCollision(scene, segment));
    return bodies;
  };
  const firstRun = copyRoad(saved);
  assert.deepEqual(build(firstRun), build(copyRoad(saved)));
  assert.equal(build(firstRun).length, 1);
  firstRun[0].start.x = -100;
  assert.equal(saved[0].start.x, 100);
});
