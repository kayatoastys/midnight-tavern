export const gachaRoll = (baseStat, minStat, maxStat) => {
  const bonusRoll = Math.floor(Math.random() * (maxStat - minStat + 1)) + minStat;
  const rolledStat = baseStat + bonusRoll;

  const range = maxStat - minStat;
  const threshold = range === 0 ? 1 : (bonusRoll - minStat) / range;

  let rarityTier;
  if (threshold >= 0.85) {
    rarityTier = 'legendary';
  } else if (threshold >= 0.5) {
    rarityTier = 'rare';
  } else {
    rarityTier = 'common';
  }

  return { rolledStat, rarityTier };
};