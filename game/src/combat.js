// combat.js — the turn engine. Play a card now, or BANK it free in
// the Echo Ledger and release it next turn: release #2 is +50%,
// #3 is +100% (the Chain). Banked cards earn Interest while held.
// Enemy intents are telegraphed, so banking is a plan, not a delay.
import { G, defOf, hasRelic, bankCapacity, chainBonusPerStep, log, heal, makeCardInstance, nextUid } from "./state.js";
import { enemyById } from "./enemies.js";

export function startCombat(enemyIds, kind) {
  const hpMul = 1 + G.ascension * 0.08 + G.floor * 0.03;
  const enemies = enemyIds.map((id) => {
    const def = enemyById[id];
    const hp = Math.round(def.hp * hpMul);
    return {
      uid: nextUid(), id, name: def.name, shape: def.shape, hue: def.hue,
      hp, maxHp: hp, block: 0, poison: 0, weak: 0, vuln: 0, strength: 0,
      pattern: def.pattern, patternIdx: 0, intent: null, chargeNext: 0,
      elite: !!def.elite, boss: !!def.boss, phase2: false,
    };
  });
  const C = {
    kind, enemies, turn: 0, phase: "play",
    drawPile: G.rng.shuffle(G.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], bank: [],
    energy: 3, maxEnergy: 3, block: hasRelic("ironCover") ? 8 : 0,
    strength: hasRelic("warDrum") ? 1 : 0, thorns: 0,
    powers: {}, selected: null, banksThisTurn: 0, releasesThisTurn: 0,
    energyPenalty: 0, floaters: [], lastChain: 0,
  };
  G.combat = C;
  if (hasRelic("echoBell")) C.bank.push({ inst: makeCardInstance("shard"), interest: 0, held: 0 });
  for (const e of enemies) rollIntent(e);
  beginPlayerTurn(true);
  log(kind === "boss" ? "THE FIRST AUDITOR opens your book." : "Enemies show their intents. Plan around them.");
  return C;
}

function rollIntent(e) {
  if (e.chargeNext) {
    e.intent = { type: "attack", value: e.chargeNext, charged: true };
    e.chargeNext = 0;
    return;
  }
  const [type, value] = e.pattern[e.patternIdx % e.pattern.length];
  e.patternIdx++;
  const jitter = type === "attack" ? G.rng.int(-1, 2) : 0;
  e.intent = { type, value: Math.max(1, value + jitter + Math.floor(G.ascension / 2)) };
}

export function aliveEnemies() {
  return G.combat.enemies.filter((e) => e.hp > 0);
}
function floater(text, kind, target) {
  G.combat.floaters.push({ id: nextUid(), text, kind, target });
  G.combat.floaters = G.combat.floaters.slice(-14);
}

export function drawCards(n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = G.rng.shuffle(C.discard);
      C.discard = [];
    }
    if (C.hand.length < 9) C.hand.push(C.drawPile.pop());
  }
}

function beginPlayerTurn(first = false) {
  const C = G.combat;
  C.turn++;
  G.stats.turns++;
  if (!first) C.block = 0;
  C.energy = Math.max(0, C.maxEnergy - C.energyPenalty);
  C.energyPenalty = 0;
  C.banksThisTurn = 0;
  C.releasesThisTurn = 0;
  C.selected = null;
  const rate = 2 + (C.powers.interest || 0);
  for (const b of C.bank) { b.held++; b.interest += rate; }
  drawCards(5 + (C.powers.foresight || 0));
  C.phase = "play";
}

function chainMul(chainIndex) {
  return 1 + chainBonusPerStep() * chainIndex;
}
export function previewValue(base, chainIndex) {
  return Math.floor(base * chainMul(chainIndex));
}

function damageEnemy(e, raw, source) {
  if (e.hp <= 0) return;
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  dmg -= blocked;
  e.hp -= dmg;
  floater(dmg > 0 ? `-${dmg}` : "BLOCKED", dmg > 0 ? "dmg" : "block", e.uid);
  if (e.hp <= 0) { G.stats.kills++; log(`${e.name} is struck from the ledger.`); }
  if (e.boss && !e.phase2 && e.hp > 0 && e.hp < e.maxHp / 2) {
    e.phase2 = true; e.strength += 3;
    log("THE FIRST AUDITOR turns to the red pages. +3 Strength.");
    floater("PHASE 2", "buff", e.uid);
  }
}

function applyCard(inst, opts = {}) {
  const C = G.combat;
  const def = defOf(inst);
  const chain = opts.fromBank ? C.releasesThisTurn : 0;
  const mul = opts.fromBank ? chainMul(chain) : 1;
  const interest = opts.interest || 0;
  const scale = (v) => Math.floor(v * mul);
  const targets = def.aoe ? aliveEnemies()
    : [C.enemies[opts.targetIdx ?? firstAliveIdx()]].filter((e) => e && e.hp > 0);

  if (def.dmg) {
    const hits = def.hits || 1;
    for (let h = 0; h < hits; h++) {
      for (const e of targets) {
        let base = def.dmg + C.strength + (hasRelic("sharpQuill") ? 1 : 0);
        if (opts.fromBank) base += (def.echo || 0) + interest;
        if (def.special === "execute" && e.vuln > 0) base *= 2;
        damageEnemy(e, scale(base), def.name);
      }
    }
  }
  if (def.block) {
    const gain = scale(def.block + (opts.fromBank ? (def.echo || 0) + interest : 0));
    C.block += gain;
    floater(`+${gain} ⛨`, "block", "player");
  }
  if (def.heal) { const h = scale(def.heal); heal(h); floater(`+${h} ♥`, "heal", "player"); }
  if (def.poison) for (const e of targets) { e.poison += scale(def.poison); floater(`☠ ${scale(def.poison)}`, "poison", e.uid); }
  if (def.weak) for (const e of targets) e.weak += def.weak;
  if (def.vuln) for (const e of targets) e.vuln += def.vuln;
  if (def.strength) C.strength += def.strength;
  if (def.thorns) C.thorns += def.thorns;
  if (def.energy) C.energy += def.energy;
  if (def.draw) drawCards(def.draw);

  switch (def.special) {
    case "interest": C.powers.interest = (C.powers.interest || 0) + 2; break;
    case "interest2": C.powers.interest = (C.powers.interest || 0) + 4; break;
    case "foresight": C.powers.foresight = (C.powers.foresight || 0) + 1; break;
    case "foresight2": C.powers.foresight = (C.powers.foresight || 0) + 2; break;
    case "grandLedger": C.powers.grandLedger = true; break;
    case "phoenix": C.powers.phoenix = true; break;
    case "mirror": C.powers.mirror = true; break;
    case "recall": {
      const b = C.bank.pop();
      if (b) { C.hand.push(b.inst); log(`${defOf(b.inst).name} recalled to hand.`); }
      break;
    }
    case "copyBank": {
      const last = C.bank[C.bank.length - 1];
      if (last && C.bank.length < bankCapacity()) C.bank.push({ inst: { ...last.inst, uid: nextUid() }, interest: last.interest, held: 0 });
      break;
    }
    case "timeVault": case "timeVault3": {
      const n = def.special === "timeVault3" ? 3 : 2;
      for (let i = 0; i < n && C.bank.length < bankCapacity(); i++) {
        if (!C.drawPile.length && C.discard.length) { C.drawPile = G.rng.shuffle(C.discard); C.discard = []; }
        const top = C.drawPile.pop();
        if (top) C.bank.push({ inst: top, interest: 0, held: 0 });
      }
      break;
    }
    case "releaseAll": {
      const queued = C.bank.splice(0);
      for (const b of queued) releaseEntry(b, opts.targetIdx);
      break;
    }
  }
  if (opts.fromBank && hasRelic("bloodInk")) heal(1);
  checkCombatEnd();
}

function firstAliveIdx() {
  return G.combat.enemies.findIndex((e) => e.hp > 0);
}
export function needsTarget(inst) {
  const def = defOf(inst);
  return !def.aoe && (def.dmg || def.poison || def.weak || def.vuln);
}

export function playCard(uid, targetIdx) {
  const C = G.combat;
  const i = C.hand.findIndex((c) => c.uid === uid);
  if (i < 0) return false;
  const inst = C.hand[i];
  const def = defOf(inst);
  if (def.special === "unplayable" || C.energy < def.cost || C.phase !== "play") return false;
  C.energy -= def.cost;
  C.hand.splice(i, 1);
  C.selected = null;
  G.stats.played++;
  log(`Played ${def.name}.`);
  applyCard(inst, { targetIdx });
  if (def.type !== "power") C.discard.push(inst);
  return true;
}

export function canBank() {
  const C = G.combat;
  return C.phase === "play" && C.bank.length < bankCapacity() && C.banksThisTurn < 2;
}
export function bankCard(uid) {
  const C = G.combat;
  if (!canBank()) return false;
  const i = C.hand.findIndex((c) => c.uid === uid);
  if (i < 0) return false;
  const [inst] = C.hand.splice(i, 1);
  C.bank.push({ inst, interest: 0, held: 0 });
  C.banksThisTurn++;
  C.selected = null;
  G.stats.banked++;
  if (hasRelic("hourglass") && C.banksThisTurn === 1) drawCards(1);
  log(`Banked ${defOf(inst).name}. It releases stronger tomorrow.`);
  return true;
}

function releaseEntry(entry, targetIdx) {
  const C = G.combat;
  const chain = C.releasesThisTurn;
  G.stats.released++;
  G.stats.biggestChain = Math.max(G.stats.biggestChain, chain + 1);
  C.lastChain = chain + 1;
  log(`Released ${defOf(entry.inst).name} — Chain ×${chainMul(chain).toFixed(2)}.`);
  applyCard(entry.inst, { fromBank: true, interest: entry.interest, targetIdx });
  if (C.powers.mirror && chain === 0 && aliveEnemies().length) {
    log("Mirror Account fires it again.");
    applyCard(entry.inst, { fromBank: true, interest: entry.interest, targetIdx });
  }
  C.releasesThisTurn++;
  if (defOf(entry.inst).type !== "power") C.discard.push(entry.inst);
}

export function releaseBank(index, targetIdx) {
  const C = G.combat;
  if (C.phase !== "play" || !C.bank[index]) return false;
  const [entry] = C.bank.splice(index, 1);
  releaseEntry(entry, targetIdx);
  return true;
}

export function usePotion(index) {
  const C = G.combat;
  const id = G.potions[index];
  if (!id || C.phase !== "play") return false;
  G.potions.splice(index, 1);
  if (id === "fire") { const e = G.rng.pick(aliveEnemies()); if (e) damageEnemy(e, 12, "Fire Flask"); }
  if (id === "shield") C.block += 14;
  if (id === "energy") { C.energy += 2; drawCards(2); }
  if (id === "heal") heal(12);
  log("Potion used.");
  checkCombatEnd();
  return true;
}

function hurtPlayer(raw, attacker) {
  const C = G.combat;
  let dmg = raw;
  const blocked = Math.min(C.block, dmg);
  C.block -= blocked;
  dmg -= blocked;
  G.hp -= dmg;
  floater(dmg > 0 ? `-${dmg}` : "BLOCKED", dmg > 0 ? "hurt" : "block", "player");
  if (attacker && C.thorns > 0 && attacker.hp > 0) damageEnemy(attacker, C.thorns, "thorns");
  if (G.hp <= 0 && C.powers.phoenix) {
    C.powers.phoenix = false;
    G.hp = 15;
    log("Phoenix Clause! You survive at 15 HP.");
    floater("PHOENIX", "heal", "player");
  }
}

export function endTurn() {
  const C = G.combat;
  if (C.phase !== "play") return;
  C.discard.push(...C.hand);
  C.hand = [];
  C.selected = null;
  C.phase = "enemy";
  for (const e of aliveEnemies()) {
    if (e.poison > 0) { damageEnemy(e, e.poison, "decay"); e.poison = Math.max(0, e.poison - 1); }
    if (e.hp <= 0) continue;
    const it = e.intent;
    if (it.type === "attack") {
      let v = it.value + e.strength;
      if (e.weak > 0) v = Math.floor(v * 0.75);
      hurtPlayer(v, e);
      log(`${e.name} attacks for ${v}.`);
    } else if (it.type === "guard") {
      e.block += it.value;
      log(`${e.name} guards (+${it.value} Block).`);
    } else if (it.type === "charge") {
      e.block += 6;
      e.chargeNext = it.value;
      log(`${e.name} CHARGES — ${it.value} damage next turn. Bank a shield!`);
    } else if (it.type === "curse") {
      C.discard.push(makeCardInstance("debt"));
      log(`${e.name} slips an Unpaid Debt into your discard.`);
    } else if (it.type === "drain") {
      C.energyPenalty += 1;
      log(`${e.name} drains 1 Energy next turn.`);
    } else if (it.type === "rally") {
      e.strength += it.value;
      for (const o of aliveEnemies()) o.strength += 1;
      log(`${e.name} rallies the room.`);
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    if (G.hp <= 0) break;
  }
  if (checkCombatEnd()) return;
  for (const e of aliveEnemies()) rollIntent(e);
  beginPlayerTurn();
}

export function checkCombatEnd() {
  const C = G.combat;
  if (!C) return true;
  if (G.hp <= 0) { C.phase = "lost"; G.screen = "defeat"; return true; }
  if (!aliveEnemies().length) { C.phase = "won"; return true; }
  return false;
}
