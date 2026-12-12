// cards.js — the 36-card pool, 12 relics and 4 potions.
// Archetypes: ledger (bank/interest), shatter (release burst),
// mend (block/heal). Numbers are big on purpose: the card face
// shows one huge value, one short line, nothing else to squint at.
export const ARCH = {
  ledger: { label: "LEDGER", color: "#e8b34b", glyph: "§" },
  shatter: { label: "SHATTER", color: "#ff6b57", glyph: "✦" },
  mend: { label: "MEND", color: "#3ec6a7", glyph: "♥" },
  curse: { label: "CURSE", color: "#8d7fb8", glyph: "☾" },
};

// fields: dmg block heal draw energy poison weak vuln strength thorns
// hits aoe echo (bonus when released from the bank) special (engine hook)
export const CARDS = [
  // ---- starters & commons ----
  { id: "strike", name: "Ledger Strike", cost: 1, type: "attack", arch: "shatter", rarity: "starter", dmg: 7, text: "Deal 7.", up: { dmg: 10 } },
  { id: "guard", name: "Paper Guard", cost: 1, type: "skill", arch: "mend", rarity: "starter", block: 8, text: "Gain 8 Block.", up: { block: 12 } },
  { id: "deposit", name: "Deposit", cost: 0, type: "skill", arch: "ledger", rarity: "starter", draw: 1, text: "Draw 1. Banking is free — try it.", up: { draw: 2 } },
  { id: "shard", name: "Glass Shard", cost: 0, type: "attack", arch: "shatter", rarity: "common", dmg: 4, text: "Deal 4.", up: { dmg: 7 } },
  { id: "brace", name: "Brace", cost: 0, type: "skill", arch: "mend", rarity: "common", block: 5, text: "Gain 5 Block.", up: { block: 8 } },
  { id: "audit", name: "Quick Audit", cost: 1, type: "attack", arch: "ledger", rarity: "common", dmg: 5, draw: 1, text: "Deal 5. Draw 1.", up: { dmg: 8 } },
  { id: "inkwell", name: "Inkwell", cost: 1, type: "skill", arch: "ledger", rarity: "common", energy: 1, draw: 1, text: "Gain 1 Energy. Draw 1.", up: { energy: 2 } },
  { id: "venom", name: "Red Ink", cost: 1, type: "skill", arch: "shatter", rarity: "common", poison: 5, text: "Apply 5 Decay.", up: { poison: 8 } },
  { id: "trip", name: "Tripwire", cost: 1, type: "skill", arch: "shatter", rarity: "common", weak: 2, block: 4, text: "Enemy Weak 2. Gain 4 Block.", up: { weak: 3, block: 7 } },
  { id: "expose", name: "Expose", cost: 1, type: "skill", arch: "ledger", rarity: "common", vuln: 2, text: "Enemy Vulnerable 2.", up: { vuln: 3 } },
  { id: "bandage", name: "Field Stitch", cost: 1, type: "skill", arch: "mend", rarity: "common", heal: 6, text: "Heal 6.", up: { heal: 10 } },
  { id: "twin", name: "Twin Entry", cost: 1, type: "attack", arch: "ledger", rarity: "common", dmg: 4, hits: 2, text: "Deal 4 twice.", up: { dmg: 6 } },
  { id: "wall", name: "Vault Door", cost: 2, type: "skill", arch: "mend", rarity: "common", block: 16, text: "Gain 16 Block.", up: { block: 22 } },
  { id: "slam", name: "Stamp Slam", cost: 2, type: "attack", arch: "shatter", rarity: "common", dmg: 15, text: "Deal 15.", up: { dmg: 21 } },
  // ---- uncommons: the bank starts to sing ----
  { id: "interest", name: "Compound Interest", cost: 1, type: "power", arch: "ledger", rarity: "uncommon", special: "interest", text: "Banked cards earn +2 Interest each turn held.", up: { special: "interest2" } },
  { id: "recall", name: "Recall Notice", cost: 0, type: "skill", arch: "ledger", rarity: "uncommon", special: "recall", draw: 1, text: "Return a banked card to hand. Draw 1.", up: { draw: 2 } },
  { id: "detonate", name: "Call the Loan", cost: 1, type: "skill", arch: "shatter", rarity: "uncommon", special: "releaseAll", text: "Release ALL banked cards now, in order.", up: { cost: 0 } },
  { id: "echoBlade", name: "Echo Blade", cost: 1, type: "attack", arch: "shatter", rarity: "uncommon", dmg: 6, echo: 8, text: "Deal 6. Released from bank: +8.", up: { dmg: 8, echo: 12 } },
  { id: "echoAegis", name: "Echo Aegis", cost: 1, type: "skill", arch: "mend", rarity: "uncommon", block: 7, echo: 9, text: "Gain 7 Block. From bank: +9.", up: { block: 10, echo: 13 } },
  { id: "sweep", name: "Ledger Sweep", cost: 1, type: "attack", arch: "shatter", rarity: "uncommon", dmg: 8, aoe: true, text: "Deal 8 to ALL enemies.", up: { dmg: 11 } },
  { id: "thorns", name: "Briar Binding", cost: 1, type: "power", arch: "mend", rarity: "uncommon", thorns: 4, text: "Attackers take 4 back.", up: { thorns: 7 } },
  { id: "flex", name: "Overdraft", cost: 0, type: "skill", arch: "shatter", rarity: "uncommon", strength: 2, text: "Gain 2 Strength this combat.", up: { strength: 3 } },
  { id: "transfuse", name: "Transfuse", cost: 1, type: "skill", arch: "mend", rarity: "uncommon", heal: 4, draw: 2, text: "Heal 4. Draw 2.", up: { heal: 7 } },
  { id: "doubleBook", name: "Double Bookkeeping", cost: 2, type: "skill", arch: "ledger", rarity: "uncommon", special: "copyBank", text: "Copy your newest banked card into the bank.", up: { cost: 1 } },
  { id: "foresight", name: "Foresight", cost: 1, type: "power", arch: "ledger", rarity: "uncommon", special: "foresight", text: "Draw +1 card every turn.", up: { special: "foresight2" } },
  { id: "rupture", name: "Rupture", cost: 2, type: "attack", arch: "shatter", rarity: "uncommon", dmg: 10, poison: 6, text: "Deal 10. Apply 6 Decay.", up: { dmg: 14, poison: 9 } },
  { id: "sanctuary", name: "Sanctuary", cost: 2, type: "skill", arch: "mend", rarity: "uncommon", block: 10, heal: 6, text: "Gain 10 Block. Heal 6.", up: { block: 14, heal: 9 } },
  // ---- rares: run-defining ----
  { id: "grandLedger", name: "The Grand Ledger", cost: 2, type: "power", arch: "ledger", rarity: "rare", special: "grandLedger", text: "Bank holds +1. Chain bonus doubles.", up: { cost: 1 } },
  { id: "avalanche", name: "Avalanche of Debt", cost: 3, type: "attack", arch: "shatter", rarity: "rare", dmg: 14, aoe: true, echo: 10, text: "Deal 14 to ALL. From bank: +10.", up: { dmg: 19 } },
  { id: "secondSun", name: "Second Sunrise", cost: 2, type: "skill", arch: "mend", rarity: "rare", heal: 14, block: 10, text: "Heal 14. Gain 10 Block.", up: { heal: 20, block: 14 } },
  { id: "timeVault", name: "Time Vault", cost: 1, type: "skill", arch: "ledger", rarity: "rare", special: "timeVault", text: "Bank the top 2 cards of your deck, free.", up: { special: "timeVault3" } },
  { id: "execution", name: "Final Audit", cost: 2, type: "attack", arch: "shatter", rarity: "rare", dmg: 12, special: "execute", text: "Deal 12. Double vs Vulnerable.", up: { dmg: 17 } },
  { id: "phoenix", name: "Phoenix Clause", cost: 1, type: "power", arch: "mend", rarity: "rare", special: "phoenix", text: "Once: survive death at 15 HP.", up: { cost: 0 } },
  { id: "mirror", name: "Mirror Account", cost: 2, type: "power", arch: "ledger", rarity: "rare", special: "mirror", text: "Your first release each turn fires twice.", up: { cost: 1 } },
  { id: "cataclysm", name: "Cataclysm Entry", cost: 3, type: "attack", arch: "shatter", rarity: "rare", dmg: 30, text: "Deal 30. Simple. Final.", up: { dmg: 42 } },
  // ---- curse (enemies add these) ----
  { id: "debt", name: "Unpaid Debt", cost: 1, type: "curse", arch: "curse", rarity: "curse", text: "Unplayable. Bank it to be rid of it… it still counts.", special: "unplayable" },
];

export const cardById = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function upgraded(card) {
  if (!card.up) return { ...card };
  const out = { ...card, ...card.up, upgraded: true, name: card.name + "+" };
  return out;
}

export const RELICS = [
  { id: "wideVault", name: "Wide Vault", glyph: "▦", text: "Bank holds +1 card." },
  { id: "goldSeal", name: "Gold Seal", glyph: "◉", text: "Chain bonus +25%." },
  { id: "warmCoat", name: "Warm Coat", glyph: "♥", text: "Heal 4 after every battle." },
  { id: "sharpQuill", name: "Sharp Quill", glyph: "✒", text: "Attacks deal +1." },
  { id: "ironCover", name: "Iron Cover", glyph: "⛨", text: "Start each battle with 8 Block." },
  { id: "coinPurse", name: "Coin Purse", glyph: "●", text: "+40 gold now, +25% gold from battles." },
  { id: "hourglass", name: "Hourglass", glyph: "⌛", text: "First bank each turn also draws 1." },
  { id: "bloodInk", name: "Blood Ink", glyph: "✚", text: "Releasing a card heals 1." },
  { id: "echoBell", name: "Echo Bell", glyph: "♪", text: "Start battle with a Glass Shard banked." },
  { id: "stoneHeart", name: "Stone Heart", glyph: "◆", text: "+12 Max HP." },
  { id: "luckyCoin", name: "Lucky Coin", glyph: "◎", text: "Card rewards offer 4 choices." },
  { id: "warDrum", name: "War Drum", glyph: "▲", text: "Start each battle with 1 Strength." },
];
export const relicById = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: "fire", name: "Fire Flask", glyph: "✦", text: "Deal 12 to a random enemy." },
  { id: "shield", name: "Shield Tonic", glyph: "⛨", text: "Gain 14 Block." },
  { id: "energy", name: "Spark Draught", glyph: "⚡", text: "Gain 2 Energy, draw 2." },
  { id: "heal", name: "Mendwater", glyph: "♥", text: "Heal 12." },
];
export const potionById = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

export const HEROES = [
  {
    id: "auditor", name: "The Auditor", glyph: "§", hp: 72,
    tag: "Bank holds 4. Balanced books, brutal releases.",
    deck: ["strike", "strike", "strike", "strike", "guard", "guard", "guard", "deposit", "audit", "echoBlade"],
    relic: "wideVault",
  },
  {
    id: "shatterer", name: "The Shatterer", glyph: "✦", hp: 64,
    tag: "Chain bonus +25%. Fragile, explosive, glorious.",
    deck: ["strike", "strike", "strike", "shard", "shard", "guard", "guard", "venom", "echoBlade", "detonate"],
    relic: "goldSeal",
  },
  {
    id: "mender", name: "The Mender", glyph: "♥", hp: 80,
    tag: "Releases heal. Outlast anything the ledger throws.",
    deck: ["strike", "strike", "strike", "guard", "guard", "guard", "guard", "bandage", "echoAegis", "deposit"],
    relic: "bloodInk",
  },
];
