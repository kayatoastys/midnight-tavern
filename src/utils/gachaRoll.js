/**
 * Gacha roll utility.
 * Used by both shopController (on purchase) and questsController (on quest completion).
 *
 * @param {number} minStat - The item's minimum possible stat (from the items table)
 * @param {number} maxStat - The item's maximum possible stat (from the items table)
 * @returns {{ rolledStat: number, rarityTier: string }}
 */
export const gachaRoll = (minStat, maxStat) => {
  const rolledStat = Math.floor(Math.random() * (maxStat - minStat + 1)) + minStat;

  const range = maxStat - minStat;
  const threshold = (rolledStat - minStat) / range;

  let rarityTier;
  if (threshold >= 0.85) {
    rarityTier = 'legendary';
  } else if (threshold >= 0.5) {
    rarityTier = 'rare';
  } else {
    rarityTier = 'common';
  }

  return { rolledStat, rarityTier };
}
;
