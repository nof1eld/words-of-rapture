const KEY = "rapture_best";

/** Saves the score if it beats the stored best, and returns the best score. */
export function updateBest(score: number): number {
  let best = 0;
  try {
    best = Number(localStorage.getItem(KEY) ?? 0) || 0;
    if (score > best) {
      best = score;
      localStorage.setItem(KEY, String(best));
    }
  } catch {
    // storage unavailable: ignore
  }
  return Math.max(best, score);
}
