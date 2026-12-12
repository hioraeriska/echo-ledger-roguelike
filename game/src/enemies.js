// enemies.js — 12 original foes. Every intent is shown before it
// happens, with a big number: Attack 9, Guard, CHARGE 22, Curse,
// Drain, Rally. Planning against the telegraph is the whole game.
export const INTENT = {
  attack: { label: "ATTACK", glyph: "⚔", color: "#ff6b57" },
  guard: { label: "GUARD", glyph: "⛨", color: "#7fb2e8" },
  charge: { label: "CHARGE", glyph: "⚡", color: "#e8b34b" },
  curse: { label: "CURSE", glyph: "☾", color: "#b49ae0" },
  drain: { label: "DRAIN", glyph: "◐", color: "#3ec6a7" },
  rally: { label: "RALLY", glyph: "▲", color: "#f2f0e6" },
};

// pattern: list of [intent, value]; cycled with seeded jitter.
// shape drives the SVG portrait in render.js.
export const ENEMIES = [
  { id: "imp", name: "Ink Imp", hp: 26, shape: "imp", hue: "#b49ae0", pattern: [["attack", 6], ["attack", 8], ["guard", 8]] },
  { id: "hound", name: "Margin Hound", hp: 32, shape: "hound", hue: "#ff9d57", pattern: [["attack", 8], ["attack", 8], ["attack", 11]] },
  { id: "clerk", name: "Pale Clerk", hp: 38, shape: "clerk", hue: "#7fb2e8", pattern: [["curse", 1], ["attack", 7], ["guard", 10]] },
  { id: "golem", name: "Filing Golem", hp: 52, shape: "golem", hue: "#9aa5b1", pattern: [["guard", 12], ["attack", 10], ["charge", 18]] },
  { id: "widow", name: "Widow of Stamps", hp: 44, shape: "widow", hue: "#ff6b9d", pattern: [["drain", 1], ["attack", 9], ["attack", 12]] },
  { id: "knight", name: "Redline Knight", hp: 58, shape: "knight", hue: "#ff6b57", pattern: [["attack", 11], ["guard", 14], ["charge", 20]] },
  { id: "moth", name: "Ledger Moth", hp: 34, shape: "moth", hue: "#e8b34b", pattern: [["attack", 7], ["rally", 2], ["attack", 10]] },
  { id: "twin", name: "Twin Abacus", hp: 48, shape: "abacus", hue: "#3ec6a7", pattern: [["attack", 6], ["attack", 6], ["curse", 1], ["charge", 16]] },
  { id: "saint", name: "Saint of Receipts", hp: 62, shape: "saint", hue: "#f2e6b8", pattern: [["guard", 16], ["attack", 12], ["drain", 1]] },
  { id: "maw", name: "The Shredder Maw", hp: 70, shape: "maw", hue: "#c94f4f", pattern: [["attack", 13], ["charge", 24], ["attack", 13]] },
  { id: "elite1", name: "ELITE · Bailiff of Echoes", hp: 96, shape: "bailiff", hue: "#e8b34b", elite: true, pattern: [["attack", 12], ["curse", 1], ["charge", 26], ["guard", 18]] },
  { id: "boss", name: "THE FIRST AUDITOR", hp: 165, shape: "auditor", hue: "#ffd97a", boss: true, pattern: [["attack", 13], ["guard", 20], ["charge", 28], ["curse", 1], ["attack", 16], ["rally", 3]] },
];
export const enemyById = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export function encounterFor(floor, kind, rng) {
  const pool = ENEMIES.filter((e) => !e.elite && !e.boss);
  const early = pool.slice(0, 5);
  const late = pool.slice(3);
  if (kind === "boss") return ["boss"];
  if (kind === "elite") return rng.chance(0.5) ? ["elite1"] : ["elite1", rng.pick(early).id];
  if (floor <= 1) return [rng.pick(early).id];
  if (floor <= 3) return rng.chance(0.55) ? [rng.pick(pool).id, rng.pick(early).id] : [rng.pick(pool).id];
  return rng.chance(0.7) ? [rng.pick(late).id, rng.pick(pool).id] : [rng.pick(late).id, rng.pick(early).id, rng.pick(early).id];
}
