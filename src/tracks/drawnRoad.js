export function copyRoad(segments) {
  return segments.map(({ start, finish }) => ({ start: { ...start }, finish: { ...finish } }));
}

export function addRoadCollision(scene, { start, finish }) {
  const dx = finish.x - start.x, dy = finish.y - start.y;
  return scene.matter.add.rectangle((start.x + finish.x) / 2, (start.y + finish.y) / 2,
    Math.hypot(dx, dy) + 18, 28, { isStatic: true, angle: Math.atan2(dy, dx), friction: 0.9 });
}
