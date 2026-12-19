// Campaign save: cleared sorties, credits, perks and best times. Stored
// locally when the browser allows it, held in memory when it does not.
const SAVE_KEY = "aeris-post-save-v1";

export function freshSave() {
  return { credits: 180, cleared: [], unlocked: 1, perks: {}, bestTimes: {}, sortiesFlown: 0, deliveries: 0 };
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    return { ...freshSave(), ...parsed, perks: parsed.perks || {} };
  } catch {
    return freshSave();
  }
}

export function storeSave(save) {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* memory only */ }
}

export function recordSortie(save, sortie, seconds, score) {
  if (!save.cleared.includes(sortie.id)) save.cleared.push(sortie.id);
  save.unlocked = Math.max(save.unlocked, Math.min(12, sortie.id + 1));
  save.credits += sortie.reward + Math.max(0, Math.round(score / 25));
  save.sortiesFlown += 1;
  save.deliveries += 1;
  const previous = save.bestTimes[sortie.id];
  if (!previous || seconds < previous) save.bestTimes[sortie.id] = Math.round(seconds);
  storeSave(save);
}
