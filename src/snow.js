const LAYER_SPEEDS = [9, 5, 2];

export function createSnow(rand, count, cols, rows) {
  const flakes = [];
  for (let i = 0; i < count; i++) {
    const layer = i % 3;
    flakes.push({
      x: rand() * cols,
      y: rand() * rows,
      speed: LAYER_SPEEDS[layer] * (0.8 + rand() * 0.4),
      layer,
      phase: rand() * Math.PI * 2,
    });
  }
  return flakes;
}

export function stepSnow(flakes, dt, cols, rows) {
  for (const flake of flakes) {
    flake.y += flake.speed * dt;
    flake.x += Math.sin(flake.phase + flake.y * 0.35) * dt * 1.2;
    flake.y = ((flake.y % rows) + rows) % rows;
    flake.x = ((flake.x % cols) + cols) % cols;
  }
}
