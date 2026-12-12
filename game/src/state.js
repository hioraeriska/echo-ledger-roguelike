// state.js — one run object, map generation, derived rules.
// Screens: title → map → combat/reward/shop/rest/event → victory/defeat.
import { makeRng } from "./rng.js";
import { HEROES, cardById } from "./cards.js";
import { encounterFor } from "./enemies.js";

export const G = {
  screen: "title",
  seed: "echo-2026",
  ascension: 0,
  hero: null,
  hp: 70, maxHp: 70, gold: 60,
  deck: [], relics: [], potions: [],
  map: [], floor: -1, nodeId: null,
  combat: null, reward: null, shop: null, event: null,
  log: [], stats: null, coach: 0, muted: false,
  rng: makeRng("echo-2026"),
};

let uid = 1;
export const nextUid = () => uid++;

export function makeCardInstance(id) {
  return { uid: nextUid(), id, upgraded: false };
}
export function defOf(inst) {
  const base = cardById[inst.id];
  if (!inst.upgraded || !base.up) return base;
  return { ...base, ...base.up, name: base.name + "+" };
}

export const hasRelic = (id) => G.relics.includes(id);

export function bankCapacity() {
  let cap = 3;
  if (hasRelic("wideVault")) cap += 1;
  if (G.combat?.powers.grandLedger) cap += 1;
  return cap;
}
export function chainBonusPerStep() {
  let step = 0.5;
  if (hasRelic("goldSeal")) step += 0.25;
  if (G.combat?.powers.grandLedger) step *= 2;
  return step;
}

export function newRun(heroId, seed, ascension) {
  G.seed = seed || "echo-2026";
  G.ascension = ascension | 0;
  G.rng = makeRng(G.seed + ":" + heroId + ":" + G.ascension);
  G.hero = HEROES.find((h) => h.id === heroId) || HEROES[0];
  G.maxHp = G.hero.hp;
  G.hp = G.maxHp;
  G.gold = 60;
  G.deck = G.hero.deck.map(makeCardInstance);
  G.relics = [G.hero.relic];
  G.potions = ["shield"];
  G.floor = -1;
  G.nodeId = null;
  G.combat = null;
  G.coach = 0;
  G.stats = { turns: 0, played: 0, banked: 0, released: 0, biggestChain: 0, kills: 0, goldEarned: 0 };
  G.map = buildMap();
  G.screen = "map";
  log(`Run begins. Seed ${G.seed}, Ascension ${G.ascension}.`);
}

export function log(msg) {
  G.log.unshift(msg);
  G.log = G.log.slice(0, 6);
}

// 9 floors. Floor 0: one battle. Floors 1-7: three branching nodes.
// Floor 8: the boss. Edges connect each node to the two nearest above.
export function buildMap() {
  const rng = G.rng;
  const floors = [];
  const kindsFor = (f) => {
    if (f === 0) return ["battle"];
    if (f === 8) return ["boss"];
    if (f === 4) return rng.shuffle(["elite", "shop", "rest"]);
    if (f === 7) return rng.shuffle(["rest", "elite", "event"]);
    const bag = ["battle", "battle", "event", "shop", "rest", "elite", "battle"];
    const picks = [];
    while (picks.length < 3) {
      const k = rng.pick(bag);
      if (k === "elite" && f < 2) continue;
      if (picks.filter((p) => p === k).length >= 2) continue;
      picks.push(k);
    }
    return picks;
  };
  for (let f = 0; f <= 8; f++) {
    const kinds = kindsFor(f);
    floors.push(kinds.map((kind, i) => ({
      id: `f${f}n${i}`, floor: f, col: kinds.length === 1 ? 1 : i,
      kind, done: false, edges: [],
    })));
  }
  for (let f = 0; f < 8; f++) {
    for (const node of floors[f]) {
      const above = floors[f + 1];
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.edges = sorted.slice(0, above.length === 1 ? 1 : 2).map((n) => n.id);
    }
  }
  return floors;
}

export function nodeById(id) {
  for (const floor of G.map) for (const n of floor) if (n.id === id) return n;
  return null;
}
export function reachableNodes() {
  if (G.floor < 0) return G.map[0];
  const cur = nodeById(G.nodeId);
  if (!cur) return [];
  return cur.edges.map(nodeById).filter(Boolean);
}

export function startNode(node) {
  G.floor = node.floor;
  G.nodeId = node.id;
  node.done = true;
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    return { combat: encounterFor(node.floor, node.kind, G.rng), kind: node.kind };
  }
  return { screen: node.kind };
}

export function gainGold(n) {
  const total = hasRelic("coinPurse") && n > 0 ? Math.round(n * 1.25) : n;
  G.gold = Math.max(0, G.gold + total);
  if (total > 0) G.stats.goldEarned += total;
  return total;
}
export function heal(n) {
  G.hp = Math.min(G.maxHp, G.hp + n);
}
export function addRelic(id) {
  if (!G.relics.includes(id)) G.relics.push(id);
  if (id === "stoneHeart") { G.maxHp += 12; G.hp += 12; }
  if (id === "coinPurse") G.gold += 40;
}
