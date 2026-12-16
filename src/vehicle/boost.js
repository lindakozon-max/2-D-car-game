import { config } from '../config.js';

export function applyBoost(chassis, count, direction) {
  const force = Math.min(config.maxBoosterForce, config.boosterForce * count) * direction;
  chassis.force.x += Math.cos(chassis.angle) * force;
  chassis.force.y += Math.sin(chassis.angle) * force;
}
