// render.js — every screen as DOM. Screenshot-first layout:
// huge intent banners, huge card numbers, the Echo Ledger always
// visible, map progress in the HUD. Readable shrunk to a thumbnail.
import { G, defOf, reachableNodes, bankCapacity, chainBonusPerStep } from "./state.js";
import { ARCH, HEROES, relicById, potionById } from "./cards.js";
import { INTENT } from "./enemies.js";
import { previewValue } from "./combat.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function bigValue(def) {
  if (def.dmg) return def.hits ? `${def.dmg}×${def.hits}` : `${def.dmg}`;
  if (def.block) return `${def.block}⛨`;
  if (def.heal) return `+${def.heal}♥`;
  if (def.poison) return `${def.poison}☠`;
  if (def.draw && def.energy) return `+${def.energy}⚡`;
  if (def.draw) return `↻${def.draw}`;
  return ARCH[def.arch].glyph;
}

export function cardHtml(inst, opts = {}) {
  const def = defOf(inst);
  const arch = ARCH[def.arch];
  const sel = opts.selected ? " selected" : "";
  const afford = opts.energy === undefined || def.cost <= opts.energy;
  return `<button class="card ${def.arch}${sel}${afford ? "" : " cant"}" data-act="${opts.act || "select-card"}" data-uid="${inst.uid}" ${opts.extra || ""}>
    <span class="cost">${def.cost}</span>
    <span class="card-name">${esc(def.name)}</span>
    <span class="card-art" style="color:${arch.color}">${arch.glyph}<b>${bigValue(def)}</b></span>
    <span class="card-text">${esc(def.text)}</span>
    <span class="card-tag" style="background:${arch.color}">${arch.label} · ${def.type.toUpperCase()}</span>
  </button>`;
}

function enemySvg(shape, hue) {
  const eye = `<circle cx="38" cy="42" r="5" fill="#141824"/><circle cx="62" cy="42" r="5" fill="#141824"/>`;
  const bodies = {
    imp: `<path d="M50 8 L78 34 L68 88 L32 88 L22 34 Z" fill="${hue}"/><path d="M28 20 L14 4 L36 12 ZM72 20 L86 4 L64 12 Z" fill="${hue}"/>`,
    hound: `<ellipse cx="50" cy="58" rx="34" ry="26" fill="${hue}"/><path d="M22 44 L8 20 L34 32 ZM78 44 L92 20 L66 32 Z" fill="${hue}"/><rect x="38" y="66" width="24" height="10" rx="5" fill="#141824"/>`,
    clerk: `<rect x="28" y="14" width="44" height="72" rx="8" fill="${hue}"/><rect x="36" y="58" width="28" height="4" fill="#141824"/><rect x="36" y="68" width="20" height="4" fill="#141824"/>`,
    golem: `<rect x="20" y="22" width="60" height="64" rx="6" fill="${hue}"/><rect x="12" y="34" width="14" height="40" fill="${hue}"/><rect x="74" y="34" width="14" height="40" fill="${hue}"/>`,
    widow: `<circle cx="50" cy="38" r="26" fill="${hue}"/><path d="M24 86 L50 52 L76 86 Z" fill="${hue}"/><path d="M20 30 Q4 50 16 74 M80 30 Q96 50 84 74" stroke="${hue}" stroke-width="6" fill="none"/>`,
    knight: `<path d="M50 6 L76 24 L72 86 L28 86 L24 24 Z" fill="${hue}"/><rect x="46" y="20" width="8" height="44" fill="#141824"/>`,
    moth: `<ellipse cx="26" cy="46" rx="22" ry="32" fill="${hue}" opacity=".75"/><ellipse cx="74" cy="46" rx="22" ry="32" fill="${hue}" opacity=".75"/><ellipse cx="50" cy="52" rx="13" ry="34" fill="${hue}"/>`,
    abacus: `<rect x="22" y="14" width="56" height="72" rx="6" fill="none" stroke="${hue}" stroke-width="7"/><circle cx="38" cy="34" r="8" fill="${hue}"/><circle cx="62" cy="34" r="8" fill="${hue}"/><circle cx="38" cy="62" r="8" fill="${hue}"/><circle cx="62" cy="62" r="8" fill="${hue}"/>`,
    saint: `<circle cx="50" cy="34" r="24" fill="${hue}"/><circle cx="50" cy="16" r="16" fill="none" stroke="${hue}" stroke-width="5"/><path d="M26 90 L50 54 L74 90 Z" fill="${hue}"/>`,
    maw: `<circle cx="50" cy="52" r="38" fill="${hue}"/><path d="M24 44 L34 62 L44 44 L54 62 L64 44 L74 60 L78 42 L22 42 Z" fill="#f2f0e6"/>`,
    bailiff: `<path d="M50 4 L82 30 L74 90 L26 90 L18 30 Z" fill="${hue}"/><rect x="30" y="60" width="40" height="8" fill="#141824"/>`,
    auditor: `<path d="M50 2 L86 28 L78 92 L22 92 L14 28 Z" fill="${hue}"/><circle cx="50" cy="30" r="13" fill="#141824"/><rect x="34" y="62" width="32" height="6" fill="#141824"/><rect x="40" y="74" width="20" height="6" fill="#141824"/>`,
  };
  return `<svg viewBox="0 0 100 100" class="enemy-art" aria-hidden="true">${bodies[shape] || bodies.imp}${shape === "auditor" || shape === "maw" ? "" : eye}</svg>`;
}

function hud() {
  if (!G.hero) return "";
  const floors = G.map.map((_, f) => `<span class="pip${f <= G.floor ? " on" : ""}${f === 8 ? " boss" : ""}">${f === 8 ? "♛" : f + 1}</span>`).join("");
  return `<header id="hud">
    <div class="hud-brand">§ ECHO LEDGER</div>
    <div class="hud-stat">♥ <b>${G.hp}/${G.maxHp}</b></div>
    <div class="hud-stat">● <b>${G.gold}</b> gold</div>
    <div class="hud-stat">${G.hero.glyph} ${esc(G.hero.name)}</div>
    <div class="hud-map" title="Floors">${floors}</div>
    <div class="hud-relics">${G.relics.map((id) => `<span class="relic" title="${esc(relicById[id].name)}: ${esc(relicById[id].text)}">${relicById[id].glyph}</span>`).join("")}</div>
    <button class="hud-btn" data-act="show-deck">Deck ${G.deck.length}</button>
    <button class="hud-btn" data-act="show-help">? Help</button>
    <button class="hud-btn" data-act="toggle-mute">${G.muted ? "🔇" : "♪"}</button>
  </header>`;
}

function titleScreen() {
  let best = "";
  try { best = localStorage.getItem("echo-ledger-best") || ""; } catch { /* private mode */ }
  return `<section class="title-screen">
    <div class="title-left">
      <div class="kicker">A ROGUELIKE DECKBUILDER · SEEDED · 9 FLOORS · 1 BOSS</div>
      <h1>ECHO<br>LEDGER</h1>
      <p class="hook">Bank a card. <em>Break their plan.</em></p>
      <p class="sub">Enemies telegraph every move. Bank cards free in the Ledger,
      release them next turn in any order — release #2 hits <b>+50%</b>,
      #3 hits <b>+100%</b>. Held cards earn Interest. Then climb the
      branching map and face <b>The First Auditor</b>.</p>
      <div class="title-controls">
        <label>Seed <input id="seed-input" value="${esc(G.seed)}" maxlength="24"></label>
        <div class="asc">Ascension ${[0, 1, 2, 3].map((a) => `<button class="asc-btn${G.ascension === a ? " on" : ""}" data-act="set-asc" data-a="${a}">${a}</button>`).join("")}</div>
      </div>
      ${best ? `<div class="best">★ ${esc(best)}</div>` : ""}
      <div class="howto">
        <span><b>1</b> Read the intent</span><span><b>2</b> Play or BANK (free)</span>
        <span><b>3</b> Release in chain order</span><span><b>4</b> Draft, shop, rest, boss</span>
      </div>
    </div>
    <div class="heroes">
      ${HEROES.map((h) => `<button class="hero" data-act="start-run" data-hero="${h.id}">
        <span class="hero-glyph">${h.glyph}</span>
        <span class="hero-name">${h.name}</span>
        <span class="hero-hp">♥ ${h.hp} · Relic: ${relicById[h.relic].name}</span>
        <span class="hero-tag">${h.tag}</span>
        <span class="hero-go">BEGIN RUN →</span>
      </button>`).join("")}
    </div>
  </section>`;
}

const NODE_ICON = { battle: "⚔", elite: "♞", boss: "♛", shop: "●", rest: "♥", event: "?" };
function mapScreen() {
  const reach = new Set(reachableNodes().map((n) => n.id));
  const W = 760, H = 520;
  const pos = (n) => ({ x: 90 + n.col * ((W - 180) / 2), y: H - 40 - n.floor * ((H - 80) / 8) });
  let lines = "", nodes = "";
  for (const floor of G.map) for (const n of floor) {
    const p = pos(n);
    for (const e of n.edges) {
      const t = G.map.flat().find((x) => x.id === e);
      const q = pos(t);
      lines += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" class="edge${n.done && t.done ? " walked" : ""}"/>`;
    }
  }
  for (const floor of G.map) for (const n of floor) {
    const p = pos(n);
    const cls = ["node", n.kind, n.done ? "done" : "", reach.has(n.id) ? "reach" : "", n.id === G.nodeId ? "here" : ""].join(" ");
    nodes += `<button class="${cls}" style="left:${p.x}px;top:${p.y}px" data-act="enter-node" data-id="${n.id}" ${reach.has(n.id) ? "" : "disabled"}>
      <span>${NODE_ICON[n.kind]}</span><small>${n.kind.toUpperCase()}</small></button>`;
  }
  return `${hud()}<section class="map-screen">
    <div class="map-board" style="width:${W}px;height:${H}px">
      <svg width="${W}" height="${H}">${lines}</svg>${nodes}
      <div class="map-title">THE ROAD TO THE FIRST AUDITOR ♛</div>
    </div>
    <aside class="side-panel">
      <h2>Choose your road</h2>
      <p>⚔ battle · ♞ elite (relic!) · ● shop · ♥ rest/upgrade · ? event · ♛ boss</p>
      <p>Your deck: <b>${G.deck.length} cards</b>. Banked chains beat raw numbers —
      draft Echo cards, remove the weak, upgrade the plan.</p>
      <div class="log">${G.log.map((l) => `<div>${esc(l)}</div>`).join("")}</div>
    </aside>
  </section>`;
}

function floatersFor(target) {
  return G.combat.floaters.filter((f) => f.target === target)
    .map((f) => `<span class="floater ${f.kind}">${esc(f.text)}</span>`).join("");
}

function combatScreen() {
  const C = G.combat;
  const cap = bankCapacity();
  const chainNext = C.releasesThisTurn;
  const coach = G.floor === 0 && C.turn <= 2
    ? `<div class="coach">${C.turn === 1
      ? "TUTORIAL: read the big INTENT. Click a card, then PLAY it — or BANK it free to release stronger next turn."
      : "TUTORIAL: click RELEASE on banked cards in order — #2 is +50%, #3 is +100%. Bank a shield before a CHARGE lands."}</div>`
    : "";
  const enemies = C.enemies.map((e, i) => {
    if (e.hp <= 0) return `<div class="enemy dead"><div class="tomb">✝</div><div>${esc(e.name)}</div></div>`;
    const it = INTENT[e.intent.type];
    const status = [
      e.block ? `⛨${e.block}` : "", e.poison ? `☠${e.poison}` : "",
      e.weak ? `Weak${e.weak}` : "", e.vuln ? `Vuln${e.vuln}` : "",
      e.strength ? `Str+${e.strength}` : "",
    ].filter(Boolean).join(" · ");
    return `<button class="enemy${e.boss ? " boss" : ""}${e.elite ? " elite" : ""}" data-act="target-enemy" data-i="${i}">
      <span class="intent" style="background:${it.color}">${it.glyph} ${it.label}${e.intent.type === "guard" || e.intent.type === "rally" ? " +" + e.intent.value : e.intent.type === "curse" || e.intent.type === "drain" ? "" : " " + (e.intent.value + (e.intent.type === "attack" ? e.strength : 0))}${e.intent.charged ? "!" : ""}</span>
      ${enemySvg(e.shape, e.hue)}
      <span class="enemy-name">${esc(e.name)}</span>
      <span class="hpbar"><i style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></i><b>${e.hp}/${e.maxHp}</b></span>
      <span class="status">${status || "&nbsp;"}</span>
      ${floatersFor(e.uid)}
    </button>`;
  }).join("");
  const bankSlots = Array.from({ length: cap }, (_, i) => {
    const b = C.bank[i];
    if (!b) return `<div class="bank-slot empty">empty slot</div>`;
    const def = defOf(b.inst);
    const val = def.dmg ? previewValue(def.dmg + (def.echo || 0) + b.interest, chainNext)
      : def.block ? previewValue(def.block + (def.echo || 0) + b.interest, chainNext) : null;
    return `<div class="bank-slot filled ${def.arch}">
      <div class="bank-name">${esc(def.name)}</div>
      <div class="bank-val">${val !== null ? val : bigValue(def)}<small> ${chainNext === 0 ? "1st" : chainNext === 1 ? "2nd" : "3rd+"}</small></div>
      <div class="bank-meta">Interest +${b.interest} · held ${b.held}t</div>
      <button class="release-btn" data-act="release-bank" data-i="${i}">RELEASE ×${(1 + chainBonusPerStep() * chainNext).toFixed(2)}</button>
    </div>`;
  }).join("");
  const selected = C.hand.find((c) => c.uid === C.selected);
  return `${hud()}<section class="combat">
    ${coach}
    <div class="arena">
      <div class="player-panel">
        <div class="player-glyph">${G.hero.glyph}</div>
        <div class="player-name">${esc(G.hero.name)}</div>
        <div class="hpbar big"><i style="width:${(G.hp / G.maxHp) * 100}%"></i><b>♥ ${G.hp}/${G.maxHp}</b></div>
        <div class="player-stats">
          <span>⛨ Block <b>${C.block}</b></span>
          <span>⚔ Strength <b>${C.strength}</b></span>
          ${C.thorns ? `<span>🌵 Thorns <b>${C.thorns}</b></span>` : ""}
          <span>Turn <b>${C.turn}</b></span>
        </div>
        <div class="potions">${G.potions.map((p, i) => `<button class="potion" data-act="use-potion" data-i="${i}" title="${esc(potionById[p].name)}: ${esc(potionById[p].text)}">${potionById[p].glyph} ${potionById[p].name}</button>`).join("") || "<span class='dim'>no potions</span>"}</div>
        <div class="piles">Draw pile <b>${C.drawPile.length}</b> · Discard <b>${C.discard.length}</b></div>
        ${floatersFor("player")}
      </div>
      <div class="enemies">${enemies}</div>
      <aside class="ledger-panel">
        <div class="ledger-title">§ ECHO LEDGER</div>
        <div class="ledger-sub">Bank free · release in order · chain +${Math.round(chainBonusPerStep() * 100)}%/step</div>
        ${bankSlots}
        <div class="ledger-foot">Banked this turn: ${C.banksThisTurn}/2 · Released: ${C.releasesThisTurn}</div>
      </aside>
    </div>
    <div class="hand-bar">
      <div class="energy" title="Energy"><b>${C.energy}</b><small>/${C.maxEnergy} ⚡</small></div>
      <div class="hand">${C.hand.map((inst) => cardHtml(inst, { selected: inst.uid === C.selected, energy: C.energy })).join("") || "<div class='dim'>hand empty</div>"}</div>
      <div class="turn-actions">
        ${selected ? `<button class="act-btn play" data-act="play-selected">▶ PLAY ${esc(defOf(selected).name)}</button>
        <button class="act-btn bank" data-act="bank-selected">§ BANK FREE</button>` : `<div class="hint">Click a card<br>1–5 select · B bank</div>`}
        <button class="act-btn end" data-act="end-turn">END TURN ⏭</button>
      </div>
    </div>
    <div class="combat-log">${G.log.slice(0, 2).map(esc).join(" &nbsp;·&nbsp; ")}</div>
  </section>`;
}

function rewardScreen() {
  const r = G.reward;
  return `${hud()}<section class="choice-screen">
    <h2>${r.kind === "boss" ? "♛ THE FIRST AUDITOR FALLS" : "Victory — draft a card"}</h2>
    <p class="choice-sub">+${r.gold} gold${r.relic ? ` · Relic: <b>${relicById[r.relic].glyph} ${relicById[r.relic].name}</b> (${relicById[r.relic].text})` : ""}${r.potion ? ` · Potion: <b>${potionById[r.potion].name}</b>` : ""}</p>
    <div class="choice-cards">${r.cards.map((inst) => cardHtml(inst, { act: "take-card" })).join("")}</div>
    <button class="act-btn end" data-act="skip-reward">Skip card → map</button>
  </section>`;
}

function shopScreen() {
  const s = G.shop;
  return `${hud()}<section class="choice-screen">
    <h2>● The Night Market</h2>
    <p class="choice-sub">Gold: <b>${G.gold}</b> · Buy the plan, remove the noise.</p>
    <div class="choice-cards">${s.cards.map((item, i) => `<div class="shop-item">${cardHtml(item.inst, { act: "buy-card", extra: `data-i="${i}"` })}<div class="price">${item.sold ? "SOLD" : "● " + item.price}</div></div>`).join("")}</div>
    <div class="shop-row">
      <button class="act-btn" data-act="buy-relic" ${s.relicSold ? "disabled" : ""}>${relicById[s.relic].glyph} ${relicById[s.relic].name} — ${relicById[s.relic].text} · ● ${s.relicPrice}</button>
      <button class="act-btn" data-act="buy-heal">♥ Heal 18 · ● 45</button>
      <button class="act-btn" data-act="buy-remove">✂ Remove a card · ● 60</button>
      <button class="act-btn end" data-act="leave-node">Leave → map</button>
    </div>
    ${s.removing ? `<h3>Click a card to remove it forever</h3><div class="deck-grid">${G.deck.map((inst) => cardHtml(inst, { act: "remove-card" })).join("")}</div>` : ""}
  </section>`;
}

function restScreen() {
  const r = G.rest;
  return `${hud()}<section class="choice-screen">
    <h2>♥ A Quiet Landing</h2>
    <p class="choice-sub">HP ${G.hp}/${G.maxHp}. Rest, or sharpen the plan?</p>
    ${r.upgrading
      ? `<h3>Click a card to upgrade it (+numbers, forever)</h3><div class="deck-grid">${G.deck.filter((c) => !c.upgraded).map((inst) => cardHtml(inst, { act: "upgrade-card" })).join("")}</div>`
      : `<div class="shop-row">
          <button class="act-btn play" data-act="rest-heal">♥ Heal ${Math.round(G.maxHp * 0.35)} HP</button>
          <button class="act-btn bank" data-act="rest-upgrade">▲ Upgrade a card</button>
        </div>`}
  </section>`;
}

function eventScreen() {
  const e = G.event;
  return `${hud()}<section class="choice-screen event">
    <h2>? ${esc(e.title)}</h2>
    <p class="event-text">${esc(e.text)}</p>
    ${e.done ? `<p class="choice-sub">${esc(e.done)}</p><button class="act-btn end" data-act="leave-node">Continue → map</button>`
      : `<div class="shop-row">${e.choices.map((c, i) => `<button class="act-btn" data-act="event-choice" data-i="${i}">${esc(c.label)}</button>`).join("")}</div>`}
  </section>`;
}

function endScreen(won) {
  const s = G.stats;
  return `${hud()}<section class="choice-screen end-screen">
    <div class="end-glyph">${won ? "♛" : "✝"}</div>
    <h2>${won ? "THE BOOKS BALANCE. YOU WIN." : "THE LEDGER CLOSES ON YOU."}</h2>
    <p class="choice-sub">${esc(G.hero.name)} · Seed ${esc(G.seed)} · Ascension ${G.ascension} · Floor ${G.floor + 1}/9</p>
    <div class="stats-grid">
      <span>Turns<b>${s.turns}</b></span><span>Cards played<b>${s.played}</b></span>
      <span>Banked<b>${s.banked}</b></span><span>Released<b>${s.released}</b></span>
      <span>Biggest chain<b>×${s.biggestChain}</b></span><span>Kills<b>${s.kills}</b></span>
      <span>Deck<b>${G.deck.length} cards</b></span><span>Relics<b>${G.relics.length}</b></span>
    </div>
    <div class="deck-grid small">${G.deck.map((inst) => cardHtml(inst, { act: "noop" })).join("")}</div>
    <button class="act-btn end" data-act="back-title">New run →</button>
  </section>`;
}

function overlay() {
  if (G.overlay === "deck") {
    return `<div class="overlay"><div class="overlay-box">
      <h2>Your deck (${G.deck.length})</h2>
      <div class="deck-grid">${G.deck.map((inst) => cardHtml(inst, { act: "noop" })).join("")}</div>
      <button class="act-btn end" data-act="close-overlay">Close</button></div></div>`;
  }
  if (G.overlay === "help") {
    return `<div class="overlay"><div class="overlay-box help">
      <h2>How Echo Ledger works</h2>
      <p><b>Intents:</b> every enemy shows its next move with a big number. CHARGE means a huge hit next turn — bank a shield now.</p>
      <p><b>Banking:</b> select a card, press BANK (free, max 2/turn). Next turn release banked cards in any order: #2 is +50%, #3 is +100%. Holding longer adds Interest (+2/turn) to damage/block.</p>
      <p><b>Deckbuilding:</b> draft after battles, buy/remove at shops, upgrade at rests, chase elites for relics. Curses clog your hand — bank them to clear space.</p>
      <p><b>Keys:</b> 1–5 select · B bank · E end turn · M mute · Esc close.</p>
      <button class="act-btn end" data-act="close-overlay">Close</button></div></div>`;
  }
  return "";
}

export function render() {
  const app = document.getElementById("app");
  const screens = {
    title: titleScreen, map: mapScreen, combat: combatScreen,
    reward: rewardScreen, shop: shopScreen, rest: restScreen,
    event: eventScreen, victory: () => endScreen(true), defeat: () => endScreen(false),
  };
  app.innerHTML = (screens[G.screen] || titleScreen)() + overlay();
}
