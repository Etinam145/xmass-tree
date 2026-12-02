export function solveFraming({ width, height, fov = 42 }) {
  const portrait = height > width;
  let treeHeightFraction = portrait ? 0.44 : 0.56;
  if (height < 500) treeHeightFraction *= 0.88;
  const visibleHeight = 1 / treeHeightFraction;
  const distance = visibleHeight / (2 * Math.tan((fov * Math.PI) / 360));
  const treeCenterScreenY = portrait ? 0.46 : 0.47;
  const lookY = 0.5 + (treeCenterScreenY - 0.5) * visibleHeight;
  const baseScreenY = 0.5 + lookY / visibleHeight;
  const starScreenY = 0.5 - (1 - lookY) / visibleHeight;
  return {
    fov,
    distance,
    lookY,
    visibleHeight,
    treeHeightFraction,
    baseScreenY,
    starScreenY,
  };
}
