import { config } from '../config.js';

// Rendering stays separate from the important physics and design data.
export function loadVehicleArt(scene) {
  for (const [name, file] of [['frame', 'frame'], ['wheel', 'wheel'], ['desert-background', 'desert-background'], ['booster', 'rocket-booster']]) {
    if (!scene.textures.exists(name)) scene.load.image(name, `assets/${file}.png`);
  }
}

export function createVehicleArt(scene, vehicle) {
  const decorations = vehicle.design
    .map((part, index) => ({ part, index }))
    .filter(({ part }) => ['window', 'seat', 'light', 'booster'].includes(part.type))
    .map(({ part }) => ({
      sprite: scene.add.image(0, 0, part.type).setDisplaySize(config.gridSize * 0.9, config.gridSize * 0.9).setDepth(2),
      offset: { x: part.x * config.gridSize, y: part.y * config.gridSize },
    }));
  return {
    frames: vehicle.blockOffsets.map(() => scene.add.image(0, 0, 'frame').setDisplaySize(config.gridSize * 1.22, config.gridSize * 1.22).setDepth(2)),
    wheels: vehicle.wheels.map(() => scene.add.image(0, 0, 'wheel').setDisplaySize(config.wheelRadius * 2.04, config.wheelRadius * 2.04).setDepth(2)),
    decorations,
  };
}

export function updateVehicleArt(art, vehicle) {
  const { chassis, blockOffsets, wheels } = vehicle;
  const cos = Math.cos(chassis.angle), sin = Math.sin(chassis.angle);
  art.frames.forEach((sprite, index) => {
    const offset = blockOffsets[index];
    sprite.setPosition(chassis.position.x + offset.x * cos - offset.y * sin, chassis.position.y + offset.x * sin + offset.y * cos);
    sprite.setRotation(chassis.angle);
  });
  art.wheels.forEach((sprite, index) => sprite.setPosition(wheels[index].position.x, wheels[index].position.y).setRotation(wheels[index].angle));
  art.decorations.forEach(({ sprite, offset }) => {
    sprite.setPosition(chassis.position.x + offset.x * cos - offset.y * sin, chassis.position.y + offset.x * sin + offset.y * cos);
    sprite.setRotation(chassis.angle);
  });
}
