// main.js — input, screen flow, rewards/shop/events, shot staging.
// All rules live in combat.js/state.js; this file only routes clicks.
import { G, newRun, startNode, nodeById, defOf, gainGold, heal, addRelic, makeCardInstance, log, hasRelic } from "./state.js";
import { CARDS, RELICS, POTIONS } from "./cards.js";
import { startCombat, playCard, bankCard, releaseBank, endTurn, usePotion, needsTarget, aliveEnemies } from "./combat.js";
import { render } from "./render.js";
import { sfx } from "./audio.js";

const $seed = () => document.getElementById("seed-input")?.value.trim() || G.seed;

function draftChoices(n) {
  const pool = CARDS.filter((c) => ["common", "uncommon", "rare"].includes(c.rarity));
  const weighted = [];
  for (const c of pool) {
    const w = c.rarity === "rare" ? 1 : c.rarity === "uncommon" ? 3 : 5;
    for (let i = 0; i < w; i++) weighted.push(c);
  }
  const picked = new Set();
  while (picked.size < n) picked.add(G.rng.pick(weighted).id);
  return [...picked].map(makeCardInstance);
}
function randomRelic() {
  const left = RELICS.filter((r) => !G.relics.includes(r.id));
  return left.length ? G.rng.pick(left).id : null;
}

function makeReward(kind) {
  const gold = gainGold(kind === "boss" ? 120 : kind === "elite" ? G.rng.int(45, 65) : G.rng.int(18, 32));
  const relic = kind === "elite" || kind === "boss" ? randomRelic() : null;
  if (relic) addRelic(relic);
  let potion = null;
  if (G.rng.chance(0.4) && G.potions.length < 3) {
    potion = G.rng.pick(POTIONS).id;
    G.potions.push(potion);
  }
  if (hasRelic("warmCoat")) heal(4);
  G.reward = { kind, gold, relic, potion, cards: draftChoices(hasRelic("luckyCoin") ? 4 : 3) };
  G.screen = "reward";
  sfx.win();
}
function afterReward() {
  if (G.reward?.kind === "boss") {
    G.screen = "victory";
    try {
      localStorage.setItem("echo-ledger-best",
        `Won with ${G.hero.name} · Seed ${G.seed} · Ascension ${G.ascension} · ${G.hp} HP left`);
    } catch { /* private mode */ }
  } else {
    G.screen = "map";
  }
  G.reward = null;
}
function checkWin() {
  if (G.combat?.phase === "won") { makeReward(G.combat.kind); return true; }
  return false;
}

function makeShop() {
  G.shop = {
    cards: draftChoices(3).map((inst) => ({
      inst, sold: false,
      price: defOf(inst).rarity === "rare" ? 150 : defOf(inst).rarity === "uncommon" ? 95 : 55,
    })),
    relic: randomRelic() || "coinPurse", relicPrice: 160, relicSold: false, removing: false,
  };
  G.screen = "shop";
}

const EVENTS = [
  {
    title: "The Forgotten Vault",
    text: "A vault door stands ajar. Inside: gold, and something breathing slowly in the dark.",
    choices: [
      { label: "Take 70 gold, take an Unpaid Debt", run: () => { gainGold(70); G.deck.push(makeCardInstance("debt")); return "Rich, and quietly cursed."; } },
      { label: "Leave it sealed (+10 Max HP)", run: () => { G.maxHp += 10; heal(10); return "Wisdom is also a kind of wealth."; } },
    ],
  },
  {
    title: "A Traveling Auditor",
    text: "\"Your books are… creative. I can fix one page, for a price.\"",
    choices: [
      { label: "Pay 50 gold: upgrade a random card", run: () => {
        if (G.gold < 50) return "You cannot afford her honesty.";
        G.gold -= 50;
        const c = G.rng.pick(G.deck.filter((x) => !x.upgraded));
        if (c) c.upgraded = true;
        return c ? `${defOf(c).name} gleams with fresh ink.` : "Nothing left to fix.";
      } },
      { label: "Refuse politely (heal 8)", run: () => { heal(8); return "She shrugs and shares her tea."; } },
    ],
  },
  {
    title: "Echoing Stairwell",
    text: "Your footsteps answer themselves a beat late. Something down there is keeping time with you.",
    choices: [
      { label: "Shout back (gain Echo Blade + Echo Aegis)", run: () => { G.deck.push(makeCardInstance("echoBlade"), makeCardInstance("echoAegis")); return "The echo returns your voice, sharpened."; } },
      { label: "Hurry past (gain 40 gold)", run: () => { gainGold(40); return "Coins someone dropped, fleeing."; } },
    ],
  },
  {
    title: "The Red Fountain",
    text: "The water is the color of sealing wax. It smells of iron and second chances.",
    choices: [
      { label: "Drink deep (heal 22, add Unpaid Debt)", run: () => { heal(22); G.deck.push(makeCardInstance("debt")); return "Warm. Ominous. Effective."; } },
      { label: "Fill a flask (gain Mendwater)", run: () => { if (G.potions.length < 3) G.potions.push("heal"); return "Bottled courage."; } },
    ],
  },
];

function enterNode(id) {
  const node = nodeById(id);
  if (!node) return;
  const result = startNode(node);
  if (result.combat) {
    startCombat(result.combat, result.kind);
    G.screen = "combat";
  } else if (result.screen === "shop") makeShop();
  else if (result.screen === "rest") { G.rest = { upgrading: false }; G.screen = "rest"; }
  else if (result.screen === "event") {
    const e = G.rng.pick(EVENTS);
    G.event = { ...e, done: null };
    G.screen = "event";
  }
  render();
}

function tryPlay(uid, targetIdx) {
  const inst = G.combat.hand.find((c) => c.uid === uid);
  if (!inst) return;
  if (needsTarget(inst) && targetIdx === undefined && aliveEnemies().length > 1) {
    G.combat.selected = uid;
    log("Choose a target enemy.");
    render();
    return;
  }
  if (playCard(uid, targetIdx)) { sfx.play(); if (!checkWin()) render(); else render(); }
  else render();
}
function tryRelease(index, targetIdx) {
  const entry = G.combat.bank[index];
  if (!entry) return;
  if (needsTarget(entry.inst) && targetIdx === undefined && aliveEnemies().length > 1) {
    G.combat.pendingRelease = index;
    log("Choose a target for the release.");
    render();
    return;
  }
  G.combat.pendingRelease = null;
  if (releaseBank(index, targetIdx)) sfx.release(G.combat.lastChain);
  checkWin();
  render();
}

const actions = {
  "set-asc": (el) => { G.seed = $seed(); G.ascension = +el.dataset.a; render(); },
  "start-run": (el) => { newRun(el.dataset.hero, $seed(), G.ascension); sfx.bank(); render(); },
  "enter-node": (el) => enterNode(el.dataset.id),
  "select-card": (el) => { G.combat.selected = +el.dataset.uid; render(); },
  "play-selected": () => tryPlay(G.combat.selected),
  "bank-selected": () => { if (bankCard(G.combat.selected)) sfx.bank(); render(); },
  "release-bank": (el) => tryRelease(+el.dataset.i),
  "target-enemy": (el) => {
    const i = +el.dataset.i;
    if (G.combat.pendingRelease !== null && G.combat.pendingRelease !== undefined) tryRelease(G.combat.pendingRelease, i);
    else if (G.combat.selected) tryPlay(G.combat.selected, i);
  },
  "end-turn": () => { endTurn(); sfx.hit(); checkWin(); render(); },
  "use-potion": (el) => { if (usePotion(+el.dataset.i)) sfx.coin(); checkWin(); render(); },
  "take-card": (el) => {
    const inst = G.reward.cards.find((c) => c.uid === +el.dataset.uid);
    if (inst) { G.deck.push(inst); log(`Drafted ${defOf(inst).name}.`); }
    afterReward(); render();
  },
  "skip-reward": () => { afterReward(); render(); },
  "buy-card": (el) => {
    const item = G.shop.cards[+el.dataset.i];
    if (item && !item.sold && G.gold >= item.price) {
      G.gold -= item.price; item.sold = true; G.deck.push(item.inst); sfx.coin();
    }
    render();
  },
  "buy-relic": () => {
    if (!G.shop.relicSold && G.gold >= G.shop.relicPrice) {
      G.gold -= G.shop.relicPrice; G.shop.relicSold = true; addRelic(G.shop.relic); sfx.coin();
    }
    render();
  },
  "buy-heal": () => { if (G.gold >= 45) { G.gold -= 45; heal(18); } render(); },
  "buy-remove": () => { G.shop.removing = true; render(); },
  "remove-card": (el) => {
    if (G.gold >= 60) {
      G.gold -= 60;
      G.deck = G.deck.filter((c) => c.uid !== +el.dataset.uid);
      G.shop.removing = false; sfx.coin();
    }
    render();
  },
  "leave-node": () => { G.screen = "map"; render(); },
  "rest-heal": () => { heal(Math.round(G.maxHp * 0.35)); G.screen = "map"; render(); },
  "rest-upgrade": () => { G.rest.upgrading = true; render(); },
  "upgrade-card": (el) => {
    const c = G.deck.find((x) => x.uid === +el.dataset.uid);
    if (c) c.upgraded = true;
    G.screen = "map"; render();
  },
  "event-choice": (el) => {
    const choice = G.event.choices[+el.dataset.i];
    G.event.done = choice.run();
    render();
  },
  "show-deck": () => { G.overlay = "deck"; render(); },
  "show-help": () => { G.overlay = "help"; render(); },
  "close-overlay": () => { G.overlay = null; render(); },
  "toggle-mute": () => { G.muted = !G.muted; render(); },
  "back-title": () => { G.screen = "title"; G.hero = null; render(); },
  "noop": () => {},
};

document.getElementById("app").addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el || el.disabled) return;
  actions[el.dataset.act]?.(el);
});
document.addEventListener("keydown", (ev) => {
  if (ev.target.tagName === "INPUT") return;
  const k = ev.key.toLowerCase();
  if (k === "escape") { G.overlay = null; if (G.combat) G.combat.selected = null; render(); }
  if (k === "m") { G.muted = !G.muted; render(); }
  if (G.screen !== "combat") return;
  if (k >= "1" && k <= "9") {
    const inst = G.combat.hand[+k - 1];
    if (inst) { G.combat.selected = inst.uid; render(); }
  }
  if (k === "b" && G.combat.selected) { if (bankCard(G.combat.selected)) sfx.bank(); render(); }
  if (k === "e") { endTurn(); checkWin(); render(); }
  if (k === "enter" && G.combat.selected) tryPlay(G.combat.selected);
});

// ---- deterministic screenshot staging (?shot=cover|map|reward|boss)
// Real renders of real states a run can reach; used for screenshots/.
function stageShot(name) {
  newRun("auditor", "echo-2026", 0);
  if (name === "map") {
    G.floor = 2;
    G.map[0][0].done = true; G.map[1][1].done = true; G.map[2][1].done = true;
    G.nodeId = G.map[2][1].id;
    G.deck.push(makeCardInstance("echoBlade"), makeCardInstance("detonate"));
    addRelic("goldSeal");
    G.screen = "map";
  } else if (name === "reward") {
    G.floor = 4; G.gold = 132;
    addRelic("goldSeal");
    G.reward = {
      kind: "elite", gold: 58, relic: "goldSeal", potion: "fire",
      cards: [makeCardInstance("grandLedger"), makeCardInstance("avalanche"), makeCardInstance("mirror")],
    };
    G.screen = "reward";
  } else {
    const boss = name === "boss";
    G.floor = boss ? 8 : 3;
    addRelic("goldSeal"); addRelic("ironCover");
    G.potions = ["fire", "energy"];
    startCombat(boss ? ["boss"] : ["knight", "moth"], boss ? "boss" : "battle");
    const C = G.combat;
    C.turn = boss ? 6 : 3;
    C.energy = 3; C.block = boss ? 14 : 9; C.strength = 2;
    G.hp = boss ? 41 : 58;
    if (boss) { C.enemies[0].hp = 74; C.enemies[0].phase2 = true; C.enemies[0].intent = { type: "charge", value: 28 }; }
    else { C.enemies[0].intent = { type: "charge", value: 20 }; C.enemies[1].intent = { type: "attack", value: 10 }; C.enemies[0].vuln = 2; }
    C.bank = [
      { inst: makeCardInstance("echoBlade"), interest: 4, held: 2 },
      { inst: makeCardInstance("echoAegis"), interest: 2, held: 1 },
      { inst: makeCardInstance("slam"), interest: 2, held: 1 },
    ];
    C.hand = ["cataclysm", "audit", "expose", "guard", "detonate"].map(makeCardInstance);
    C.releasesThisTurn = 0;
    G.log = boss
      ? ["THE FIRST AUDITOR charges 28 — your banked shield releases first.", "Chain ready: three releases, ×1.00 → ×1.75 → ×2.50."]
      : ["Redline Knight CHARGES 20 — banked Echo Aegis answers it.", "Release in order: the third card hits double."];
    G.screen = "combat";
  }
  render();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else render();
