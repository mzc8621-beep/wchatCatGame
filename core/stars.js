function defaultStarCuts(level) {
  const obstacles = Math.max(1, (level && level.obstacles) || 5);
  const star3 = Math.max(2, Math.round(obstacles * 0.28));
  const star2 = Math.max(1, Math.min(star3 - 1, Math.round(obstacles * 0.12)));
  return { star3, star2 };
}

function calcStars(engine, level) {
  if (!engine || engine.status !== 'won') return 0;
  const leftover = engine.obstaclesLeft || 0;
  const cuts = defaultStarCuts(level);
  const star3 = level && level.star3 != null ? level.star3 : cuts.star3;
  const star2 = level && level.star2 != null ? level.star2 : cuts.star2;
  if (leftover >= star3) return 3;
  if (leftover >= star2) return 2;
  return 1;
}

module.exports = {
  calcStars,
  defaultStarCuts,
};
