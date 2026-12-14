// ===================== ПАРТИЯ: таверна, ходы, бои, выбывание =====================
// Состояние партии G — обычный JSON (сохранение на устройстве, передача по сети). Всё меняется только через
// act(G, pid, действие) и resolveRound(G); любое действие проверяется здесь же, поэтому и экран, и боты,
// и гости по сети пользуются одним и тем же.

function gameRng(G) { return rngFrom(G, 'rs'); }

function newGame(opts) {
  const seed = (opts.seed == null ? newSeed() : opts.seed) >>> 0;
  const G = { v: 1, rs: seed, seed, round: 0, phase: 'heroes', players: [], pool: {}, uid: 1, ghost: null, pairs: [], fights: [], boards: {}, deadOrder: [] };
  for (const id of POOL_IDS) G.pool[id] = RULES.copies[CARD[id].tier];
  const r = gameRng(G);
  (opts.players || []).forEach((p, i) => {
    G.players.push({
      pid: p.pid != null ? p.pid : i, name: p.name || ('Игрок ' + (i + 1)), bot: p.bot || 0,
      hero: null, heroOpts: [], hp: RULES.hp, tier: 1, gold: 0, maxGold: 0, upDisc: 0,
      shop: [], frozen: false, board: [], hand: [], used: false, freeRef: 0, sold: 0,
      ready: false, alive: true, place: 0, disc: null, flash: [], fight: null, hist: [], wins: 0, losses: 0,
    });
  });
  // герои: живым игрокам — выбор, ботам — случайный из оставшихся
  const ids = r.shuffle(HERO_LIST.map((h) => h.id));
  const humans = G.players.filter((p) => !p.bot);
  const per = humans.length <= 3 ? 3 : 2;
  let k = 0;
  const nextHero = () => { const h = ids[k % ids.length]; k++; return h; };
  for (const p of humans) { p.heroOpts = []; while (p.heroOpts.length < per) { const h = nextHero(); if (!p.heroOpts.includes(h)) p.heroOpts.push(h); } }
  for (const p of G.players.filter((x) => x.bot)) p.hero = nextHero();
  if (!humans.length || opts.autoHeroes) for (const p of humans) p.hero = p.heroOpts[0];
  if (G.players.every((p) => p.hero)) startRound(G);
  return G;
}

const playerOf = (G, pid) => G.players.find((p) => p.pid === pid);
const aliveP = (G) => G.players.filter((p) => p.alive);

function mkMinion(G, id, g) {
  const c = CARD[id], k = g ? 2 : 1;
  const kw = {};
  for (const x of c.kw) kw[x] = 1;
  return { u: G.uid++, id, atk: c.atk * k, hp: c.hp * k, g: g ? 1 : 0, kw, dr: [] };
}

// ---------- общий пул существ ----------
function poolDraw(G, maxTier, count, exactTier) {
  const r = gameRng(G);
  const out = [];
  for (let i = 0; i < count; i++) {
    let total = 0;
    for (const id of POOL_IDS) {
      const t = CARD[id].tier;
      if ((exactTier ? t === exactTier : t <= maxTier) && G.pool[id] > 0) total += G.pool[id];
    }
    if (!total) break;
    let x = r.int(total);
    for (const id of POOL_IDS) {
      const t = CARD[id].tier;
      if (!((exactTier ? t === exactTier : t <= maxTier) && G.pool[id] > 0)) continue;
      x -= G.pool[id];
      if (x < 0) { G.pool[id]--; out.push(id); break; }
    }
  }
  return out;
}
function poolReturn(G, m) {
  if (!m || CARD[m.id].token) return;
  G.pool[m.id] = (G.pool[m.id] || 0) + (m.g ? 3 : 1);
}

// ---------- контекст эффектов во время найма ----------
// src — кто действует (номер существа или 'hero'): для показа лучей «кто кого усилил» (P.fxl)
function fxLog(P, o) { (P.fxl = P.fxl || []).push(o); }
function recruitCtx(G, P, src) {
  const r = gameRng(G);
  const L = (o) => fxLog(P, Object.assign({ s: src == null ? null : src }, o));
  const R = {
    G, P,
    rand: (arr) => r.pick(arr),
    others: (m, f) => P.board.filter((x) => x !== m && (!f || f(x))),
    neighbors(m) { const i = P.board.indexOf(m); return [P.board[i - 1], P.board[i + 1]].filter(Boolean); },
    buff(t, a, h) { t.atk += a; t.hp += h; if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'buff', a, h }); },
    give(t, k) { t.kw[k] = 1; if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'give', kw: k }); },
    addDr(t, x) { (t.dr = t.dr || []).push(x); if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'dr' }); },
    gold(n) { P.gold += n; L({ k: 'gold', n }); },
    refresh() { L({ k: 'roll' }); rollShop(G, P, true); },
  };
  return R;
}
function runFx(G, P, m, key, extra) {
  const f = CARD[m.id].fx[key];
  if (f) f(recruitCtx(G, P, m.u), m, m.g ? 2 : 1, extra);
}

function rollShop(G, P, full) {
  if (full) { for (const m of P.shop) poolReturn(G, m); P.shop = []; }
  const need = RULES.shopSize[P.tier] - P.shop.length;
  if (need > 0) for (const id of poolDraw(G, P.tier, need)) P.shop.push(mkMinion(G, id, 0));
  if (full && P.hero === 'veles' && P.shop.length) { const t = gameRng(G).pick(P.shop); t.atk++; t.hp++; P.flash.push(t.u); fxLog(P, { s: 'hero', t: t.u, k: 'buff', a: 1, h: 1 }); }
}

function upCost(P) {
  if (P.tier >= 6) return 0;
  return Math.max(0, RULES.upBase[P.tier + 1] - P.upDisc - (P.hero === 'athena' ? 1 : 0));
}
const rollCost = (P) => (P.freeRef > 0 ? 0 : RULES.refresh);

function powerState(G, P) {
  const h = HERO[P.hero];
  if (!h || h.power.cost == null) return { active: false };
  let why = '';
  if (P.used) why = 'Уже в этом ходу';
  else if (P.gold < h.power.cost) why = 'Не хватает золота';
  else if ((P.hero === 'hercules' || P.hero === 'hel') && !P.board.length) why = 'Нужно существо на столе';
  else if (P.hero === 'ra' && !P.board.some((m) => !m.kw.shield)) why = 'Нет существа без Эгиды';
  else if (P.hero === 'babayaga' && P.hand.length >= RULES.maxHand) why = 'Рука полна';
  return { active: true, cost: h.power.cost, can: !why, why };
}

// три одинаковых → золотое существо в руку
function checkTriple(G, P) {
  for (;;) {
    const cnt = {};
    for (const m of P.board.concat(P.hand)) if (!m.g && !CARD[m.id].token) cnt[m.id] = (cnt[m.id] || 0) + 1;
    const id = Object.keys(cnt).find((x) => cnt[x] >= 3);
    if (!id) return;
    const c = CARD[id];
    const parts = [];
    for (const list of [P.hand, P.board]) {
      for (let i = list.length - 1; i >= 0 && parts.length < 3; i--) if (list[i].id === id && !list[i].g) parts.push(list.splice(i, 1)[0]);
    }
    const g = mkMinion(G, id, 1);
    for (const p of parts) {
      g.atk += p.atk - c.atk; g.hp += p.hp - c.hp;
      for (const k of Object.keys(p.kw)) g.kw[k] = 1;
      g.dr = g.dr.concat(p.dr || []);
    }
    P.hand.push(g);
    P.flash.push(g.u);
    P.tripled = (P.tripled || 0) + 1;
  }
}

function startRound(G) {
  G.round++;
  G.phase = 'recruit';
  for (const P of aliveP(G)) {
    P.maxGold = RULES.goldAt(G.round);
    P.gold = P.maxGold;
    if (G.round > 1) P.upDisc++;
    P.used = false; P.sold = 0; P.ready = false; P.flash = []; P.fxl = [];
    P.freeRef = P.hero === 'odin' ? 1 : 0;
    if (P.frozen) rollShop(G, P, false); else rollShop(G, P, true);
    P.frozen = false;
    for (const m of P.board.slice()) runFx(G, P, m, 'sot');
  }
  G.pairs = makePairs(G);
  for (const P of aliveP(G)) if (P.bot) { botTurn(G, P); P.ready = true; }
}

// пары на бой: стараемся не сводить с тем же соперником, что в прошлый раз
function makePairs(G) {
  const r = gameRng(G);
  const ids = aliveP(G).map((p) => p.pid);
  let best = null, bestScore = Infinity;
  for (let tr = 0; tr < 80; tr++) {
    const o = r.shuffle(ids.slice());
    const pairs = [];
    let score = 0;
    for (let i = 0; i < o.length; i += 2) {
      const a = o[i], b = i + 1 < o.length ? o[i + 1] : -1;
      pairs.push([a, b]);
      const ha = playerOf(G, a).hist;
      if (b === -1) score += sum(ha.slice(-3), (x) => (x === -1 ? 4 : 0));
      else { const i1 = ha.lastIndexOf(b); if (i1 >= 0) score += Math.max(0, 10 - 3 * (ha.length - 1 - i1)); }
    }
    if (score < bestScore) { best = pairs; bestScore = score; if (!score) break; }
  }
  return best || [];
}

function nextOpp(G, pid) {
  for (const [a, b] of G.pairs) { if (a === pid) return b; if (b === pid) return a; }
  return null;
}

// ---------- действия игрока ----------
function act(G, pid, a) {
  const P = playerOf(G, pid);
  const no = (err) => ({ ok: false, err });
  if (!P) return no('Нет такого игрока');
  if (a.t === 'hero') {
    if (G.phase !== 'heroes' || P.hero) return no('Герой уже выбран');
    if (!P.heroOpts.includes(a.id)) return no('Такого героя не предлагали');
    P.hero = a.id;
    if (G.players.every((p) => p.hero)) startRound(G);
    return { ok: true };
  }
  if (G.phase !== 'recruit') return no('Сейчас не время найма');
  if (!P.alive) return no('Вы выбыли');
  if (a.t === 'unready') { P.ready = false; return { ok: true }; }
  if (P.ready) return no('Вы уже готовы к бою');
  if (P.disc && a.t !== 'pick') return no('Сначала выберите существо');
  P.flash = []; P.fxl = [];
  const find = (list, u) => list.findIndex((m) => m.u === u);

  switch (a.t) {
    case 'buy': {
      const i = find(P.shop, a.u);
      if (i < 0) return no('Этого существа уже нет в витрине');
      if (P.gold < RULES.buy) return no('Не хватает золота');
      if (P.hand.length >= RULES.maxHand) return no('Рука полна');
      const m = P.shop.splice(i, 1)[0];
      P.gold -= RULES.buy;
      P.hand.push(m);
      checkTriple(G, P);
      // купить и сразу выставить (перетащили из витрины на стол)
      if (a.at != null && P.hand.includes(m) && P.board.length < RULES.maxBoard) return act(G, pid, { t: 'play', u: m.u, at: a.at });
      return { ok: true };
    }
    case 'sell': {
      const i = find(P.board, a.u);
      if (i < 0) return no('Нет такого существа на столе');
      const m = P.board.splice(i, 1)[0];
      P.gold += RULES.sell;
      if (P.hero === 'anubis' && P.sold === 0) { P.gold += 1; fxLog(P, { s: 'hero', k: 'gold', n: 1 }); }
      P.sold++;
      runFx(G, P, m, 'sell');
      poolReturn(G, m);
      return { ok: true };
    }
    case 'play': {
      const i = find(P.hand, a.u);
      if (i < 0) return no('Нет такого существа в руке');
      if (P.board.length >= RULES.maxBoard) return no('На столе нет места');
      const m = P.hand.splice(i, 1)[0];
      const at = Math.max(0, Math.min(P.board.length, a.at == null ? P.board.length : a.at | 0));
      P.board.splice(at, 0, m);
      P.flash.push(m.u);
      if (CARD[m.id].fx.play) {
        let k = 1;
        for (const x of P.board) if (x !== m && x.id === 'gr_bard') k = Math.max(k, x.g ? 3 : 2);
        for (let j = 0; j < k; j++) runFx(G, P, m, 'play');
      }
      for (const x of P.board.slice()) if (x !== m && P.board.includes(x)) runFx(G, P, x, 'afterPlay', m);
      if (m.g) {
        const ids = [];
        const t = Math.min(6, P.tier + 1);
        for (const id of poolDraw(G, t, 3, t)) ids.push(id);
        if (ids.length < 3) for (const id of poolDraw(G, t, 3 - ids.length)) ids.push(id);
        if (ids.length) P.disc = ids.map((id) => mkMinion(G, id, 0));
      }
      return { ok: true };
    }
    case 'pick': {
      if (!P.disc) return no('Выбирать нечего');
      const i = find(P.disc, a.u);
      if (i < 0) return no('Нет такого варианта');
      const m = P.disc[i];
      for (const x of P.disc) if (x !== m) poolReturn(G, x);
      P.disc = null;
      if (P.hand.length < RULES.maxHand) { P.hand.push(m); P.flash.push(m.u); checkTriple(G, P); } else poolReturn(G, m);
      return { ok: true };
    }
    case 'move': {
      const i = find(P.board, a.u);
      if (i < 0) return no('Нет такого существа на столе');
      const m = P.board.splice(i, 1)[0];
      const at = Math.max(0, Math.min(P.board.length, a.at | 0));
      P.board.splice(at, 0, m);
      return { ok: true };
    }
    case 'roll': {
      const c = rollCost(P);
      if (P.gold < c) return no('Не хватает золота');
      P.gold -= c;
      if (P.freeRef > 0) { P.freeRef--; fxLog(P, { s: 'hero', k: 'free' }); }
      rollShop(G, P, true);
      P.frozen = false;
      return { ok: true };
    }
    case 'freeze': { P.frozen = !P.frozen; return { ok: true }; }
    case 'up': {
      if (P.tier >= 6) return no('Таверна уже на высшем уровне');
      const c = upCost(P);
      if (P.gold < c) return no('Не хватает золота');
      P.gold -= c; P.tier++; P.upDisc = 0;
      if (P.hero === 'athena') fxLog(P, { s: 'hero', k: 'disc' });
      return { ok: true };
    }
    case 'power': {
      const ps = powerState(G, P);
      if (!ps.active) return no('У этого героя сила действует сама');
      if (!ps.can) return no(ps.why);
      P.gold -= ps.cost; P.used = true;
      const R = recruitCtx(G, P, 'hero');
      if (P.hero === 'hercules') { const pool = P.board.slice(); for (let j = 0; j < 2 && pool.length; j++) { const t = R.rand(pool); pool.splice(pool.indexOf(t), 1); R.buff(t, 1, 1); } }
      else if (P.hero === 'hel') R.addDr(R.rand(P.board), 'shade');
      else if (P.hero === 'ra') R.give(R.rand(P.board.filter((m) => !m.kw.shield)), 'shield');
      else if (P.hero === 'babayaga') {
        let id = poolDraw(G, P.tier, 1, P.tier)[0];
        if (!id) id = poolDraw(G, P.tier, 1)[0];
        if (id) { const m = mkMinion(G, id, 0); P.hand.push(m); P.flash.push(m.u); fxLog(P, { s: 'hero', t: m.u, k: 'card' }); checkTriple(G, P); }
      }
      return { ok: true };
    }
    case 'ready': { P.ready = true; return { ok: true }; }
  }
  return no('Неизвестное действие');
}

const allReady = (G) => G.phase === 'recruit' && aliveP(G).every((p) => p.ready);

// ---------- конец хода: бои и выбывание ----------
function resolveRound(G) {
  if (G.phase !== 'recruit') return;
  const r = gameRng(G);
  for (const P of aliveP(G)) {
    if (P.disc) act(G, P.pid, { t: 'pick', u: P.disc[0].u });
    P.flash = []; P.fxl = [];
    // «В конце хода»: запоминаем стол до и что сделало каждое существо — экран покажет это перед боем
    const before = clone(P.board);
    for (const m of P.board.slice()) if (P.board.includes(m)) runFx(G, P, m, 'eot');
    P.eot = P.fxl.length ? { round: G.round, board: before, log: P.fxl } : null;
    P.fxl = [];
  }
  const side = (P) => ({ board: P.board, tier: P.tier, hero: P.hero });
  G.fights = [];
  for (const [a, b] of G.pairs) {
    const A = playerOf(G, a);
    let Bs, B = null;
    if (b === -1) {
      if (G.ghost) Bs = { board: G.ghost.board, tier: G.ghost.tier, hero: G.ghost.hero };
      else { const o = r.pick(aliveP(G).filter((p) => p.pid !== a)); Bs = o ? { board: clone(o.board), tier: o.tier, hero: o.hero } : { board: [], tier: 1, hero: null }; }
    } else B = playerOf(G, b);
    const res = runCombat(side(A), B ? side(B) : Bs, r.int(4294967296));
    const f = { round: G.round, a, b, w: res.w, dmg: res.dmg, log: res.log, ghost: b === -1 ? (G.ghost ? { name: G.ghost.name, hero: G.ghost.hero } : { name: 'Отражение', hero: null }) : null };
    G.fights.push(f);
    const fi = { round: G.round, i: G.fights.length - 1 };
    A.fight = fi; A.hist.push(b);
    if (B) { B.fight = fi; B.hist.push(a); }
    if (res.w === 0) { if (B) { B.hp -= res.dmg; B.losses++; } A.wins++; }
    else if (res.w === 1) { A.hp -= res.dmg; A.losses++; if (B) B.wins++; }
    G.boards[a] = { round: G.round, tier: A.tier, board: A.board.map(snap) };
    if (B) G.boards[b] = { round: G.round, tier: B.tier, board: B.board.map(snap) };
  }
  // выбывшие: место по оставшемуся здоровью (у кого больше — тот выше)
  const dying = aliveP(G).filter((p) => p.hp <= 0).sort((x, y) => y.hp - x.hp);
  let left = aliveP(G).length;
  const stay = left - dying.length;
  dying.forEach((p, i) => {
    p.alive = false; p.ready = true; p.place = stay + 1 + i;
    // последний бой выбывшего храним отдельно: дальше партию доигрывают без него, и G.fights перезапишется
    if (p.fight && G.fights[p.fight.i]) p.lastFight = G.fights[p.fight.i];
    for (const m of p.board.concat(p.hand, p.shop, p.disc || [])) poolReturn(G, m);
    G.ghost = { name: p.name, hero: p.hero, tier: p.tier, board: p.board.map(snap) };
    p.shop = []; p.hand = []; p.board = []; p.disc = null;
    G.deadOrder.push(p.pid);
  });
  left = aliveP(G).length;
  if (left <= 1) {
    for (const p of aliveP(G)) p.place = 1;
    G.phase = 'over';
    return;
  }
  startRound(G);
}

// человек выбыл (или все люди выбыли) — доиграть партию ботами
function finishGame(G) {
  let guard = 0;
  while (G.phase === 'recruit' && guard++ < 200) {
    for (const P of aliveP(G)) if (!P.ready) { if (!P.bot) P.bot = 2; botTurn(G, P); P.ready = true; }
    resolveRound(G);
  }
}

// что видит игрок pid (по сети уходит именно это: чужие витрины и руки не видны)
function viewFor(G, pid) {
  const P = playerOf(G, pid);
  const ps = P ? powerState(G, P) : { active: false };
  const me = P ? {
    pid: P.pid, name: P.name, hero: P.hero, heroOpts: P.heroOpts, hp: P.hp, tier: P.tier, gold: P.gold, maxGold: P.maxGold,
    upCost: upCost(P), rollCost: rollCost(P), shop: P.shop, board: P.board, hand: P.hand, frozen: P.frozen, ready: P.ready,
    alive: P.alive, place: P.place, disc: P.disc, flash: P.flash, fxl: P.fxl || [], eot: P.eot || null, power: ps, bot: P.bot,
  } : null;
  let f = P && P.fight && G.fights[P.fight.i] && G.fights[P.fight.i].round === P.fight.round ? G.fights[P.fight.i] : null;
  if (!f && P && P.lastFight && P.fight && P.lastFight.round === P.fight.round) f = P.lastFight;
  return {
    round: G.round, phase: G.phase, me,
    opp: P ? nextOpp(G, pid) : null,
    ghost: G.ghost ? { name: G.ghost.name, hero: G.ghost.hero } : null,
    players: G.players.map((p) => ({ pid: p.pid, name: p.name, hero: p.hero, hp: p.hp, tier: p.tier, alive: p.alive, place: p.place, ready: p.ready, bot: p.bot, wins: p.wins, losses: p.losses, last: p.hist.length ? p.hist[p.hist.length - 1] : null })),
    boards: G.boards,
    fight: f ? { round: f.round, a: f.a, b: f.b, w: f.w, dmg: f.dmg, log: f.log, ghost: f.ghost, side: f.a === pid ? 0 : 1 } : null,
  };
}
