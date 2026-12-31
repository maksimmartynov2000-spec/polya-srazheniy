// ===================== ПОХОД: ПРАВИЛА (версия 47) =====================
// Поход — обычная партия G с пометкой G.trek и двумя игроками: человек (pid 0) и противник (pid 1, P.foe) — чтобы таверна, бой,
// эффекты и сохранение были те же самые. Перед каждым боем — один ход таверны; между боями — фаза 'trek': карта, награды, события.
// G.trek = { lv — трудность, sq — отряд, ch — глава (0…3), t — земля главы, st — что на экране, map: [[узлы ряда]], at: [ряд, место],
//   coins — трофеи, seen — бывшие события, boss — побеждённые боссы, been — пройденные земли, n — счёт боёв { w, l }, … }.
// st: 'land' (opts — выбор земли), 'map' (выбор узла), 'gift' (gifts — награда, ev — событие), 'shop' (goods), после конца — G.phase 'over'.
// Узел: { k — вид (TREK_NODE), to: [места в следующем ряду], foe — вражеский отряд, done, won }.

// сила врагов по ходам — медиана столов сильного бота в самом Походе (atk + hp всех существ): наград тут больше, чем в обычной партии.
// Чуть-чуть враги подстраиваются под вас: сила = ход^0,65 × ваш стол^0,35 — иначе удачная сборка давила бы всех, а неудачная не имела бы шансов
const TREK_POW = [5, 6, 12, 24, 43, 74, 118, 178, 260, 350, 455, 570, 700, 840, 990, 1150, 1320, 1500, 1690];
const TREK_TIE = 0.35;
const trekPow = (r, mine) => {
  const x = r < TREK_POW.length ? TREK_POW[r] : TREK_POW[TREK_POW.length - 1] * Math.pow(1.09, r - TREK_POW.length + 1);
  return mine ? Math.pow(x, 1 - TREK_TIE) * Math.pow(Math.max(x / 3, Math.min(x * 6, mine)), TREK_TIE) : x;
};
const TREK_SIZE = [1, 1, 2, 3, 4, 5, 6, 6, 7]; // сколько существ во вражеском отряде по ходам
const TREK_TIER = [1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6]; // уровень таверны врага
const TREK_MUL = { fight: 1, elite: 1.25, boss: 1.3 };
// поправки боссов: у кого правило сильнее, тому меньше чисел (подобрано партиями, tools/trek.js)
const BOSS_MUL = { b_thief: 0.72, b_hag: 0.7, b_lady: 0.58, b_mountain: 0.88, b_twin: 0.75, b_cauldron: 0.86, b_jarl: 0.84, b_wolf: 0.92, b_tax: 0.92, b_lich: 0.88, b_count: 0.95, b_golem: 1.15, b_shadow: 1.24, b_archmage: 1.15, b_champ: 1.1, b_moon: 1.1, b_king: 1.1, b_queen: 1.06, b_echo: 1.1 };
const TREK_COIN = { fight: 3, elite: 6, boss: 8 };
const at = (l, i) => l[Math.min(i, l.length - 1)];

function trekNew(opts) {
  const seed = (opts.seed == null ? newSeed() : opts.seed) >>> 0, r0 = rngFrom({ s: seed ^ 0x5EED }, 's'), sq = opts.squad;
  const tribes = [sq].concat(r0.shuffle(TRIBE_IDS.filter((t) => t !== sq)).slice(0, 2)).sort((a, b) => TRIBE_IDS.indexOf(a) - TRIBE_IDS.indexOf(b));
  const G = newGame({ seed, tribes, players: [{ name: opts.name || 'Вы' }, { name: 'Враг', bot: 1 }] });
  const [P, F] = G.players, r = gameRng(G);
  Object.assign(F, { foe: 1, hero: null, pw: 0, tier: 1 });
  P.heroOpts = r.shuffle(HERO_LIST.filter((h) => h.tribe === sq).map((h) => h.id)).slice(0, 3);
  G.mods = { t: 1 };
  G.trek = { lv: Math.max(1, Math.min(TREK_LV.length - 1, opts.lv || 1)), sq, ch: 0, t: null, st: 'hero', map: null, at: null, coins: 0, seen: [], boss: [], been: [], n: { w: 0, l: 0 } };
  return G;
}
// герой выбран: стартовый отряд и Дар, первая карта
function trekBegin(G) {
  const T = G.trek, P = G.players[0], S = TREK_SQUADS[T.sq], L = TREK_LV[T.lv];
  G.phase = 'trek';
  P.hp = L.hp || RULES.hp;
  P.armor = (HERO[P.hero].armor || 0) + (S.armor || 0);
  for (const id of S.units) { G.pool[id] = (G.pool[id] || 0) - 1; P.board.push(mkMinion(G, id, 0)); }
  P.perks = (P.perks || []).concat(tribePerk(T.sq, 1).id);
  trekLands(G);
}
// выбор земли: две из тех, чьих фракций ещё нет в таверне; перед Престолом выбора нет
function trekLands(G) {
  const T = G.trek;
  if (T.ch >= TREK_CH - 1) { trekEnter(G, 'ne'); return; }
  T.st = 'land';
  T.opts = gameRng(G).shuffle(TRIBE_IDS.filter((t) => !G.tribes.includes(t))).slice(0, 2);
}
function trekEnter(G, t) {
  const T = G.trek, r = gameRng(G);
  T.t = t; T.opts = null; T.at = null; T.been.push(t);
  if (t !== 'ne' && !G.tribes.includes(t)) {
    // существа земли приходят в общий пул таверны (двойные могли быть там и раньше)
    G.tribes = G.tribes.concat(t).sort((a, b) => TRIBE_IDS.indexOf(a) - TRIBE_IDS.indexOf(b));
    for (const id of POOL_IDS) if (G.pool[id] == null && tribesOf(CARD[id]).includes(t)) G.pool[id] = RULES.copies[CARD[id].tier];
  }
  T.map = trekMap(r, t);
  T.st = 'map';
  trekScout(G);
}
// карта главы: пять рядов по 2–3 узла и босс. Виды узлов — по рядам, чтобы в каждом был выбор
function trekMap(r, t) {
  const rows = [
    ['fight', 'fight', 'fight'],
    r.shuffle(['event', 'fight', r.chance(0.5) ? 'shop' : 'event']),
    r.shuffle(['fight', 'elite', 'fight']),
    r.shuffle(['rest', 'shop', 'chest', 'event']).slice(0, 3),
    r.shuffle(['fight', 'elite', r.chance(0.5) ? 'event' : 'fight']),
  ].map((l) => (r.chance(0.35) ? l.slice(0, l[0] === l[1] ? 2 : 3) : l).map((k) => ({ k })));
  rows.push([{ k: 'boss', b: r.pick(TREK_LANDS[t].b) }]);
  // тропы: из каждого узла — в один или два соседних; в каждый следующий хоть откуда-то можно попасть
  for (let i = 0; i + 1 < rows.length; i++) {
    const a = rows[i], b = rows[i + 1], pos = (l, j) => (l.length < 2 ? 0.5 : j / (l.length - 1));
    a.forEach((n, j) => { n.to = b.map((_, k) => k).sort((x, y) => Math.abs(pos(b, x) - pos(a, j)) - Math.abs(pos(b, y) - pos(a, j))).slice(0, b.length > 1 && r.chance(0.72) ? 2 : 1).sort(); });
    b.forEach((_, k) => { if (!a.some((n) => n.to.includes(k))) { const j = a.map((_x, q) => q).sort((x, y) => Math.abs(pos(a, x) - pos(b, k)) - Math.abs(pos(a, y) - pos(b, k)))[0]; a[j].to.push(k); a[j].to.sort(); } });
  }
  return rows;
}
// куда можно пойти сейчас: [ряд, места]
function trekNext(G) {
  const T = G.trek;
  if (!T.map) return [0, []];
  if (!T.at) return [0, T.map[0].map((_, i) => i)];
  const [r, c] = T.at;
  return [r + 1, T.map[r + 1] ? T.map[r][c].to : []];
}
// разведка: у ближайших боёв отряд уже известен (его видно до выбора)
function trekScout(G) {
  const T = G.trek, [row, cs] = trekNext(G), used = [];
  for (const c of cs) { const n = T.map[row][c]; if (TREK_COIN[n.k] && !n.foe) { n.foe = trekFoe(G, n, used); used.push(...n.foe.tr); } }
}

// ---------- вражеский отряд ----------
// существа, от которых в бою больше толку, чем от одних чисел: со свойствами или с эффектом в бою
const TREK_FIT = ['soc', 'dr', 'friendDie', 'foeDie', 'hurt', 'sum', 'kill', 'fkill', 'att', 'afterAtt', 'struck', 'healed', 'raised', 'turned', 'shieldLost'];
const trekFit = (c) => c.kw.some((k) => k !== 'amb') || TREK_FIT.some((k) => c.fx[k]);
function trekFoe(G, n, used) {
  const T = G.trek, L = TREK_LV[T.lv], r = gameRng(G), rd = G.round + 1, boss = n.k === 'boss', elite = n.k === 'elite';
  const tier = at(TREK_TIER, rd), z = {
    some: (l, k, kw) => r.shuffle(l.filter((m) => !CARD[m.id].boss && (!kw || !m.kw[kw]))).slice(0, k),
    scroll: () => r.pick(SCROLL_LIST.filter((x) => x.tier <= tier)).id,
    arm(m) { const id = r.pick(ITEM_RAND), [a, h] = itemAH(id, tier); m.eq = [{ id, lv: 0, a, h }]; m.atk += a; m.hp += h; if (ITEM[id].kw) m.kw[ITEM[id].kw] = 1; },
  };
  // особенности: у трудных отрядов — две, у боссов — своя, у самых лёгких боёв в начале — ни одной
  const tn = (boss ? 0 : elite ? 2 : rd < 3 ? 0 : 1) + (L.trait && !boss ? 1 : 0);
  const tr = [], fit = (x) => !tr.includes(x.id) && !(used || []).includes(x.id) && !(x.size && (tr.some((y) => TRAIT[y].size) || rd < 4)) && (rd > 3 || !['scrolls', 'arms', 'split'].includes(x.id));
  while (tr.length < tn) { const l = TREK_TRAITS.filter(fit); if (!l.length) break; tr.push(r.pick(l).id); }
  let size = at(TREK_SIZE, rd) + sum(tr, (x) => TRAIT[x].size || 0);
  size = Math.max(1, Math.min(boss ? Math.min(6, Math.max(2, size - 1)) : RULES.maxBoard, size));
  // кто в отряде: в своей земле — её существа и немного Наёмников, у Престола — две случайные фракции
  const home = T.t === 'ne' ? r.shuffle(TRIBE_IDS.slice()).slice(0, 2) : [T.t];
  const ok = (c, lo) => c.tier <= tier && c.tier >= lo && !c.boss;
  const board = [];
  for (let i = 0; i < size; i++) {
    const own = r.chance(0.82), all = POOL_IDS.map((id) => CARD[id]).filter((c) => (own ? tribesOf(c).some((t) => home.includes(t)) : c.tribe === 'ne'));
    let l = all.filter((c) => ok(c, Math.max(1, tier - 2)));
    const best = l.filter((c) => trekFit(c) && !board.some((m) => m.id === c.id));
    if (best.length && r.chance(0.85)) l = best;
    if (!l.length) l = all.filter((c) => ok(c, 1));
    board.push(mkMinion(G, r.pick(l).id, rd >= 9 && r.chance(0.08 + 0.03 * (rd - 9)) ? 1 : 0));
  }
  // числа: общая сила — по ходу, трудности и виду боя; лишнее раздаётся неровно, чтобы были и сильные, и слабые
  let pow = trekPow(rd, rd > 2 ? sum(G.players[0].board, (m) => m.atk + m.hp) : 0) * TREK_MUL[n.k] * L.mul * (elite ? 1 : 0.95 + 0.1 * r.next());
  const raise = (l, total) => {
    const w = l.map(() => 0.5 + r.next()), base = sum(l, (m) => m.atk + m.hp), more = Math.max(0, total - base), sw = sum(w);
    l.forEach((m, i) => { const x = (more * w[i]) / sw, k = Math.min(0.62, Math.max(0.38, m.atk / Math.max(1, m.atk + m.hp))); m.atk += Math.round(x * k); m.hp += Math.round(x * (1 - k)); });
  };
  let big = null;
  if (boss) {
    pow *= BOSS_MUL[n.b] || 1;
    big = mkMinion(G, n.b, 0);
    const c = CARD[n.b], own = pow * 0.5, k = c.atk / (c.atk + c.hp);
    big.atk = Math.max(2, Math.round(own * k)); big.hp = Math.max(4, Math.round(own * (1 - k)));
    raise(board, pow * 0.5 * (L.guard ? 1.2 : 1));
    if (L.guard) big.kw.shield = 1;
  } else raise(board, pow);
  for (const x of tr) if (TRAIT[x].do) TRAIT[x].do(board, z);
  if (T.t === 'pe') for (const m of board.slice(0, 2)) if (isTribe(m, 'pe')) m.fed = 1; // драконы в своей земле сыты
  if (big) board.splice(Math.floor(board.length / 2), 0, big);
  board.sort((a, b) => (b.kw.taunt ? 1 : 0) - (a.kw.taunt ? 1 : 0));
  const foe = { tier, board, tr, hero: null, pw: 0 };
  if (elite) {
    const caps = TREK_CAPS.map((k) => ({ hero: k.replace(/2$/, ''), pw: /2$/.test(k) ? 1 : 0 })), mine = caps.filter((x) => home.includes(HERO[x.hero].tribe));
    Object.assign(foe, r.pick(mine.length && r.chance(0.8) ? mine : caps));
    foe.name = HERO[foe.hero].name;
  } else if (boss) { foe.name = CARD[n.b].name; foe.face = n.b; }
  else { foe.name = tr.length ? TRAIT[tr[0]].name : 'Дозорные'; foe.face = board.reduce((b, m) => (b.atk + b.hp >= m.atk + m.hp ? b : m)).id; }
  // Кладбище — чтобы вражеским некромантам было кого поднимать
  foe.grave = T.t === 'jp' ? r.shuffle(POOL_IDS.filter((id) => cardIs(CARD[id], 'jp') && CARD[id].tier <= tier)).slice(0, 4) : [];
  return foe;
}
function trekFight(G, n) {
  const F = G.players[1], f = n.foe;
  Object.assign(F, { name: f.name, hero: f.hero, pw: f.pw || 0, tier: f.tier, face: f.face || null, grave: (f.grave || []).slice(), board: clone(f.board).map((m) => Object.assign(m, { u: G.uid++ })), hand: [], shop: [], perks: [], hp: 1, armor: 0, alive: true, ready: true });
  G.boards[1] = { round: G.round + 1, tier: f.tier, board: F.board.map(snap) };
  G.fights = [];
  startRound(G);
}
// после боя (зовёт resolveRound): победа — награда, поражение — дальше без неё; босс не пропускает, пока не побеждён
function trekAfter(G) {
  const T = G.trek, P = G.players[0], n = T.map[T.at[0]][T.at[1]], won = !!P.won, r = gameRng(G);
  P.ready = false; P.shopOld = null;
  if (P.hp <= 0) {
    const i = P.perks.indexOf('l_life');
    if (i >= 0 && !T.life) { T.life = 1; P.hp = 15; G.fights.forEach((f) => { f.life = 1; }); } else {
      T.n.l++;
      P.alive = false; P.place = 2; G.phase = 'over'; T.win = 0;
      return;
    }
  }
  G.phase = 'trek';
  T.n[won ? 'w' : 'l']++;
  n.won = won ? 1 : 0;
  if (n.k === 'boss' && !won) { T.at = T.back || null; T.st = 'map'; T.again = 1; return; }
  n.done = 1; delete n.foe;
  if (!won) { T.st = 'map'; trekScout(G); return; }
  T.coins += TREK_COIN[n.k];
  if (n.k === 'boss') {
    T.boss.push(n.b); T.again = 0;
    if (T.ch >= TREK_CH - 1) { P.place = 1; G.phase = 'over'; T.win = 1; return; }
    trekHeal(P, 8);
    const own = P.perks, l = r.shuffle(LOOT_LIST.filter((x) => !own.includes(x.id))).slice(0, 3);
    T.gifts = l.map((x) => ({ g: [{ k: 'perk', id: x.id }] }));
  } else T.gifts = trekPrize(G, n.k);
  T.st = 'gift'; T.ev = null; T.from = n.k;
}
// лечение: лишнее становится бронёй
function trekHeal(P, n) { const k = Math.min(n, Math.max(0, RULES.hp - P.hp)); P.hp += k; P.armor = (P.armor || 0) + n - k; }

// ---------- награды ----------
// случайности для подарков: всё — уже готовые номера карт, чтобы игрок видел, что берёт
function trekZ(G) {
  const P = G.players[0], r = gameRng(G), used = [];
  const once = (l) => { const x = r.pick(l.filter((y) => !used.includes(y))) || r.pick(l); used.push(x); return x; };
  return {
    r, k: 1 + Math.floor(G.round / 3),
    item: () => once(ITEM_RAND), // свитки читают только Маги: нет ни одного — вместо свитка заклинание
    scroll: () => once(P.board.concat(P.hand).some((m) => !m.sp && isTribe(m, 'ce')) ? SCROLL_LIST.filter((x) => x.tier <= Math.max(2, P.tier)).map((x) => x.id) : spellPool(G, P).map((x) => x.id)),
    spell: () => once(spellPool(G, P).map((x) => x.id)),
    unit(dt, tribe) {
      const t = Math.max(1, Math.min(6, P.tier + (dt || 0))), f = (x) => (id) => G.pool[id] > 0 && CARD[id].tier === x && (!tribe || cardIs(CARD[id], tribe));
      for (let x = t; x > 0; x--) { const l = POOL_IDS.filter(f(x)); if (l.length) return once(l); }
      return once(POOL_IDS.filter((id) => CARD[id].tier === t && G.pool[id] > 0));
    },
    perk: (lv) => once(perkPool(G, P, lv).filter((p) => !TREK_NOPERK.includes(p.id)).map((p) => p.id)),
    relic: () => once(RELIC_LIST.filter((x) => relicOk(G, P, x) && (!x.tr || G.tribes.includes(x.tr))).map((x) => x.id)),
  };
}
// в Походе эти Дары не нужны: 7-й уровень там открывается и так — с 10-го хода
const TREK_NOPERK = ['g_t7'];
// обычная победа — три разных вида; победа над капитаном и сокровищница — Дары и реликвии
function trekPrize(G, kind) {
  const P = G.players[0], z = trekZ(G), r = z.r;
  if (kind !== 'fight') {
    const mt = mainTribe(P, 3), tp = mt && !P.perks.includes(tribePerk(mt, 2).id) ? tribePerk(mt, 2).id : null;
    const lv = G.round >= 10 ? 3 : 2, l = [[{ k: 'perk', id: z.perk(2) }], [{ k: 'relic', id: z.relic(), lv }], [{ k: 'perk', id: tp && r.chance(0.6) ? tp : z.perk(2) }]];
    return l.map((g) => ({ g }));
  }
  const l = [
    [[{ k: 'card', id: z.unit(1) }], 3], [[{ k: 'card', id: z.unit(0, mainTribe(P)) }, { k: 'card', id: z.unit(0) }], 2],
    [[{ k: 'card', id: z.item() }, { k: 'card', id: z.item() }], 2], [[{ k: 'card', id: z.scroll() }, { k: 'card', id: z.scroll() }], 1], [[{ k: 'card', id: z.spell() }, { k: 'card', id: z.spell() }], 2],
    [[{ k: 'gold', n: 5 }], 2], [[{ k: 'all', a: Math.ceil(z.k / 2) + 1, h: Math.ceil(z.k / 2) + 1 }], P.board.length > 2 ? 2 : 0], [[{ k: 'perk', id: z.perk(1) }], 1.4],
    [[{ k: 'hp', n: 6 }], P.hp < 22 ? 2.5 : 0.6], [[{ k: 'relic', id: z.relic(), lv: 1 }], 1],
  ];
  const out = [];
  while (out.length < 3) { let x = r.next() * sum(l, (y) => y[1]); const i = l.findIndex((y) => (x -= y[1]) < 0); out.push({ g: l[i][0] }); l.splice(i, 1); }
  return out;
}
function trekShop(G) {
  const z = trekZ(G), P = G.players[0], lv = G.round >= 9 ? 2 : 1;
  const l = [[[{ k: 'card', id: z.unit(1), g: 1 }], 9], [[{ k: 'perk', id: z.perk(2) }], 10], [[{ k: 'relic', id: z.relic(), lv }], 7], [[{ k: 'perk', id: z.perk(1) }], 5],
    z.r.chance(0.5) ? [[{ k: 'card', id: z.item() }, { k: 'card', id: z.item() }], 4] : [[{ k: 'card', id: z.spell() }, { k: 'card', id: z.scroll() }], 4],
    P.tier < 6 && z.r.chance(0.4) ? [[{ k: 'tier' }], 7] : [[{ k: 'hp', n: 10 }], 5]];
  return l.map(([g, cost]) => ({ g, cost }));
}
function trekGive(G, x) {
  const P = G.players[0], big = () => strongest(P.board) || strongest(P.hand);
  switch (x.k) {
    case 'card': (P.owe = P.owe || []).push({ c: SPELL[x.id] || CARD[x.id].item || CARD[x.id].scroll ? { id: x.id, sp: 1 } : { id: x.id, g: x.g || 0 }, full: x.g ? 1 : 0 }); payCards(G, P); break;
    case 'gold': P.bank = (P.bank || 0) + x.n; break;
    case 'coins': G.trek.coins += x.n; break;
    case 'hp': trekHeal(P, x.n); break;
    case 'armor': P.armor = (P.armor || 0) + x.n; break;
    case 'all': for (const m of P.board) { m.atk += x.a; m.hp += x.h; } break;
    case 'lead': if (P.board[0]) { P.board[0].atk += x.a; P.board[0].hp += x.h; } break;
    case 'perk': grantPerk(G, P, x.id, 'trek'); break;
    case 'relic': (P.relq = P.relq || []).push({ id: x.id, lv: x.lv || 1 }); break;
    case 'gild': { const m = strongest(P.board.filter((y) => !y.g && inPool(y.id))) || strongest(P.hand.filter((y) => !y.g && inPool(y.id))); if (m) gild(G, P, m); else G.trek.coins += 5; break; }
    case 'copy': { const m = big(); if (m) oweCard(G, P, snap(m), 1); else G.trek.coins += 5; break; }
    case 'kw': { const m = P.board.find((y) => !y.kw[x.kw] && kwOk(y, x.kw)); if (m) m.kw[x.kw] = 1; else G.trek.coins += 5; break; }
    case 'tier': if (P.tier < 6) { P.tier++; P.upDisc = 0; } else P.bank = (P.bank || 0) + 8; break;
    case 'disc': P.upDisc += x.n; break;
    default: break;
  }
}
// есть ли сейчас толк от подарка: бесполезное игрок видит серым с пояснением (что вместо него — в trekGive)
function giftWhy(P, x) {
  if (x.k === 'gild' && !P.board.concat(P.hand).some((m) => !m.sp && !m.g && inPool(m.id))) return 'обычных существ нет — вместо этого 5 трофеев';
  if (x.k === 'copy' && !P.board.concat(P.hand).some((m) => !m.sp)) return 'существ нет — вместо этого 5 трофеев';
  if (x.k === 'kw' && !P.board.some((m) => !m.kw[x.kw] && kwOk(m, x.kw))) return `дать некому${KW_TR[x.kw] ? ` — это умеют только существа ${TRIBES[KW_TR[x.kw]].of}` : ''}, вместо этого 5 трофеев`;
  if (x.k === 'tier' && P.tier >= 6) return 'таверна уже 6-го уровня — вместо этого 8 золотых';
  if ((x.k === 'all' || x.k === 'lead') && !P.board.length) return 'на столе никого нет';
  return '';
}

// ---------- действия на карте: { t: 'trek', a: 'land' | 'go' | 'take' | 'buy' | 'leave', i } ----------
function trekAct(G, P, a) {
  const T = G.trek;
  if (!T || G.phase !== 'trek') return 'Сейчас не карта';
  const r = gameRng(G);
  if (a.a === 'land') {
    if (T.st !== 'land' || !T.opts[a.i]) return 'Такой дороги нет';
    trekEnter(G, T.opts[a.i]);
    return '';
  }
  if (a.a === 'go') {
    const [row, cs] = trekNext(G);
    if (T.st !== 'map' || !cs.includes(a.i)) return 'Туда отсюда не попасть';
    const n = T.map[row][a.i];
    T.back = T.at; T.at = [row, a.i];
    if (n.foe) { trekFight(G, n); return ''; }
    n.done = 1;
    if (n.k === 'shop') { T.st = 'shop'; T.goods = trekShop(G); return ''; }
    T.st = 'gift'; T.from = n.k; T.ev = null;
    const z = trekZ(G);
    if (n.k === 'chest') T.gifts = trekPrize(G, 'chest');
    else if (n.k === 'rest') T.gifts = [{ nm: 'Выспаться', g: [{ k: 'hp', n: 12 }] }, { nm: 'Потренировать отряд', g: [{ k: 'all', a: z.k + 1, h: z.k + 1 }] }, { nm: 'Подготовиться к завтрашнему дню', g: [{ k: 'gold', n: 5 }, { k: 'disc', n: 3 }] }];
    else {
      // событие: в своей земле — вдвое чаще её собственное; бывшие не повторяются
      const l = TREK_EVENTS.filter((e) => !T.seen.includes(e.id) && (!e.tr || e.tr === T.t)), own = l.filter((e) => e.tr);
      const e = own.length && r.chance(0.45) ? own[0] : r.pick(l.filter((x) => !x.tr)) || r.pick(TREK_EVENTS.filter((x) => !x.tr));
      T.seen.push(e.id); T.ev = e.id;
      T.gifts = e.opts(z).map(([nm, ...g]) => ({ nm, g: g.map((x) => { const y = Object.assign({}, x); for (const k of Object.keys(y)) if (y[k] == null) delete y[k]; return y; }) }));
    }
    return '';
  }
  const next = () => {
    const n = T.map[T.at[0]][T.at[1]];
    T.gifts = null; T.goods = null; T.ev = null; T.from = null;
    if (n.k === 'boss') { T.ch++; trekLands(G); } else { T.st = 'map'; trekScout(G); }
  };
  if (a.a === 'take') {
    if (T.st !== 'gift' || !T.gifts[a.i]) return 'Такого варианта нет';
    for (const x of T.gifts[a.i].g) trekGive(G, x);
    next();
    return '';
  }
  if (a.a === 'buy') {
    const x = T.st === 'shop' && T.goods[a.i];
    if (!x || x.sold) return 'Этого товара уже нет';
    if (x.cost > T.coins) return 'Не хватает трофеев';
    T.coins -= x.cost; x.sold = 1;
    for (const y of x.g) trekGive(G, y);
    return '';
  }
  if (a.a === 'leave') { if (T.st !== 'shop') return 'Уйти нельзя'; next(); return ''; }
  return 'Неизвестное действие';
}
