// ===================== ПАРТИЯ: таверна, ходы, бои, выбывание =====================
// Состояние партии G — обычный JSON (сохранение на устройстве, передача по сети). Всё меняется только через
// act(G, pid, действие) и resolveRound(G); любое действие проверяется здесь же, поэтому и экран, и боты,
// и гости по сети пользуются одним и тем же.

function gameRng(G) { return rngFrom(G, 'rs'); }

// версия правил: растёт, когда меняются карты или правила; партия прежней версии не продолжается (gameOk) и убирается.
// Правил версий 1–11 в коде больше нет (решение владельца от 22.12.2026)
const GAME_V = 17;
const gameOk = (G) => !!G && G.v === GAME_V;
// высший уровень таверны для игрока: 6 или 7
function maxTier(G, P) {
  if (!G || !P) return 6;
  return G.trek || omenOn(G, 'o_crown') || P.t7 || (HERO[P.hero] && HERO[P.hero].t7) ? 7 : 6;
}
// почему нельзя улучшить таверну (или null): высший уровень, 7-й ещё закрыт по ходу
function upLock(G, P) {
  if (P.tier >= maxTier(G, P)) return P.tier >= 7 || maxTier(G, P) < 7 ? 'Таверна уже на высшем уровне' : null;
  if (P.tier === 6 && G.round < RULES.t7Round && !P.t7) return '7-й уровень откроется с ' + RULES.t7Round + '-го хода';
  return null;
}
// уровень для Раскопок «на уровень выше» (не выше открытого)
const nextTier = (G, P) => Math.min(maxTier(G, P), P.tier + 1);
// какие заклинания бывают у игрока: уровня его таверны и ниже; заклинания фракций — только если её существо у него есть; rand — для случайного применения (без Белтайна, чтобы не зациклиться)
function spellPool(G, P, rand) {
  // механики теперь только у своих, поэтому заклинание фракции приходит, если её существо у вас есть (на столе или в руке)
  const mine = (t) => P.board.concat(P.hand).some((m) => !m.sp && isTribe(m, t));
  return SPELL_LIST.filter((x) => x.tier <= P.tier && !x.item && !x.hid && (!x.tr || (G.tribes.includes(x.tr) && mine(x.tr))) && !(rand && x.noRand));
}
// ключ силы героя: id героя или id + '2', если выбрана вторая сила
const pkey = (P) => (P && P.hero ? (P.pw ? P.hero + '2' : P.hero) : null);
const powerOf = (hero, pw) => { const h = HERO[hero]; return h ? (pw && h.power2 ? h.power2 : h.power) : null; };
// рост героя (P.grow): 'up' — сила действует вдвое, 'sec' — открыта и вторая сила. pwN — действует ли сила k: 0, 1 или 2 (усиленная)
const pkey2 = (P) => P.hero + (P.pw ? '' : '2');
function pwN(P, k) {
  if (!P || !P.hero) return 0;
  if (pkey(P) === k) return P.grow === 'up' ? 2 : 1;
  return P.grow === 'sec' && pkey2(P) === k ? 1 : 0;
}
const pwsOf = (P) => (P && P.hero ? Object.assign({ [pkey(P)]: P.grow === 'up' ? 2 : 1 }, P.grow === 'sec' ? { [pkey2(P)]: 1 } : {}) : {});
// сила, которую применяют кнопкой: { k — ключ, pw — номер силы } или null (все силы действуют сами)
function activePower(P) {
  for (const pw of P.grow === 'sec' ? [P.pw || 0, P.pw ? 0 : 1] : [P.pw || 0]) { const x = powerOf(P.hero, pw); if (x && x.cost != null) return { k: pw ? P.hero + '2' : P.hero, pw }; }
  return null;
}

// каких героев можно предложить: own — герои фракций партии, any — те, чья сила полезна в любой партии
function heroPools(tribes) {
  const ok = HERO_LIST.filter((h) => !h.needs || tribes.includes(h.needs));
  return { own: ok.filter((h) => tribes.includes(h.tribe)).map((h) => h.id), any: ok.filter((h) => !h.needs).map((h) => h.id) };
}
const G_TRIBES = (G) => G.tribes.concat('ne'); // фракции партии и Наёмники

function newGame(opts) {
  const seed = (opts.seed == null ? newSeed() : opts.seed) >>> 0;
  const G = { v: GAME_V, rs: seed, seed, round: 0, phase: 'heroes', players: [], pool: {}, uid: 1, ghost: null, pairs: [], fights: [], boards: {}, deadOrder: [] };
  const r = gameRng(G);
  // модуль «Подвиги, Дары, Знамения»: переключатели и знамение партии
  if (opts.rated) G.rated = 1;
  if (opts.daily) G.daily = opts.daily; // «Испытание дня»: дата
  if (opts.mods && MOD_KEYS.some((k) => opts.mods[k])) {
    G.mods = { q: !!opts.mods.q, b: !!opts.mods.b, o: !!opts.mods.o };
    for (const k of ['r', 'h', 'g']) if (opts.mods[k]) G.mods[k] = true;
  }
  // opts.pick — фракции, которые выбрал игрок (до пяти); недостающие — случайные
  const pick = [...new Set(opts.pick || [])].filter((t) => TRIBE_IDS.includes(t));
  G.tribes = opts.tribes || pick.concat(r.shuffle(TRIBE_IDS.slice()).filter((t) => !pick.includes(t))).slice(0, RULES.tribesPerGame).sort((a, b) => TRIBE_IDS.indexOf(a) - TRIBE_IDS.indexOf(b));
  if (G.mods && G.mods.o) G.omen = opts.omen || omenDraw(r, G.tribes);
  for (const id of POOL_IDS) if (tribesOf(CARD[id]).some((t) => t === 'ne' || G.tribes.includes(t))) G.pool[id] = RULES.copies[CARD[id].tier];
  (opts.players || []).forEach((p, i) => {
    G.players.push({
      pid: p.pid != null ? p.pid : i, name: p.name || ('Игрок ' + (i + 1)), bot: p.bot || 0,
      // рейтинговая партия: сила и стиль бота, номер в пуле, рейтинг на начало партии
      ...(p.botSk != null ? { botSk: p.botSk, botStyle: p.botStyle || 'bal', botFav: p.botFav || null } : {}), ...(p.rating != null ? { rating: p.rating, rid: p.rid != null ? p.rid : null } : {}),
      hero: null, heroOpts: [], hp: RULES.hp, armor: 0, tier: 1, gold: 0, maxGold: 0, upDisc: 0, casts: 0,
      shop: [], frozen: false, board: [], hand: [], used: false, freeRef: 0, sold: 0, bank: 0, cheap: 0, bought: 0, discQ: [], perks: [], quest: null, choice: null,
      ready: false, alive: true, place: 0, disc: null, flash: [], fight: null, hist: [], wins: 0, losses: 0,
    });
  });
  // герои: живым игрокам — выбор, ботам — случайный из оставшихся. Двое из трёх — из фракций партии, третий — с силой, полезной
  // в любой партии; герой, чья сила держится на механике своей фракции (needs), без неё не выпадает (решение от 26.12.2026)
  const pools = heroPools(G.tribes), own = r.shuffle(pools.own), any = r.shuffle(pools.any), taken = new Set();
  const nextHero = (l, not) => { const h = l.find((x) => !taken.has(x)) || l.find((x) => !(not || []).includes(x)); taken.add(h); return h; };
  const humans = G.players.filter((p) => !p.bot);
  const per = humans.length <= 3 ? 3 : 2;
  for (const p of humans) { const l = []; for (let i = 0; i < per; i++) l.push(nextHero(i < per - 1 ? own : any, l)); p.heroOpts = r.shuffle(l); }
  for (const p of G.players.filter((x) => x.bot)) { p.hero = nextHero(r.chance(2 / 3) ? own : any); p.pw = HERO[p.hero].power2 ? r.int(2) : 0; }
  for (const p of humans) p.pw = 0;
  if (!humans.length || opts.autoHeroes) for (const p of humans) p.hero = p.heroOpts[0];
  if (G.players.every((p) => p.hero)) startRound(G);
  return G;
}

const playerOf = (G, pid) => G.players.find((p) => p.pid === pid);
const aliveP = (G) => G.players.filter((p) => p.alive);

function mkMinion(G, id, g) {
  const c = CARD[id], k = g ? 2 : 1;
  const kw = {};
  for (const x of cardKw(id, g)) kw[x] = 1;
  const m = { u: G.uid++, id, atk: c.atk * k, hp: c.hp * k, g: g ? 1 : 0, kw, dr: [] };
  return m;
}
const inPool = (id) => !CARD[id].token;

// ---------- общий пул существ ----------
// ok(карта) — кто ещё подходит
function poolDraw(G, maxTier, count, exactTier, ok) {
  const r = gameRng(G);
  const out = [];
  for (let i = 0; i < count; i++) {
    let total = 0;
    for (const id of POOL_IDS) {
      const t = CARD[id].tier;
      if ((exactTier ? t === exactTier : t <= maxTier) && G.pool[id] > 0 && (!ok || ok(CARD[id]))) total += G.pool[id];
    }
    if (!total) break;
    let x = r.int(total);
    for (const id of POOL_IDS) {
      const t = CARD[id].tier;
      if (!((exactTier ? t === exactTier : t <= maxTier) && G.pool[id] > 0 && (!ok || ok(CARD[id])))) continue;
      x -= G.pool[id];
      if (x < 0) { G.pool[id]--; out.push(id); break; }
    }
  }
  return out;
}
function poolReturn(G, m) {
  if (!m || m.sp) return;
  if (inPool(m.id)) G.pool[m.id] = (G.pool[m.id] || 0) + (m.g ? 3 : 1);
  // слитые в него существа тоже возвращаются
  for (const x of m.mg || []) if (inPool(x.id)) G.pool[x.id] = (G.pool[x.id] || 0) + (x.g ? 3 : 1);
}
// ---------- полнолуние, Кладбище, Котёл, вещи ----------
// сегодня ли полнолуние для игрока (P.moon — для экрана и условий заклинаний)
function moonSet(G, P) { P.moon = isMoon(G, P) ? 1 : 0; }
// жертва m идёт в Котёл (Чёрный кот — за двоих)
function potAdd(G, P, m) {
  P.pot = P.pot || [];
  const d = potSlots(m);
  // числа карты, а не накопленные: иначе зелье из большого существа удваивало бы его снова и снова (решение владельца от 31.12.2026)
  const c = CARD[m.id], x = m.g ? 2 : 1;
  for (let k = d; k > 0; k--) P.pot.push({ id: m.id, a: c.atk * x, h: c.hp * x, ...(m.g ? { g: 1 } : {}) });
  fxLog(P, { s: m.u, k: 'pot', n: P.pot.length, need: potNeed(P), d });
}
// в Котле хватает жертв и в руке есть место — зелье готово: половина суммы чисел жертв, их свойства и фракции
// now — сварить из того, что есть
function brewAll(G, P, now) {
  let last = null;
  for (let guard = 0; guard < 6; guard++) {
    const need = now && P.pot && P.pot.length ? Math.min(P.pot.length, potNeed(P)) : potNeed(P);
    if (!P.pot || P.pot.length < need || P.hand.length >= RULES.maxHand) return last;
    const l = P.pot.splice(0, need), br = [], kx = [];
    for (const x of l) {
      const c = CARD[x.id];
      for (const f of tribesOf(c)) if (!br.includes(f)) br.push(f);
      for (const k of potKws(x)) if (!kx.includes(k)) kx.push(k);
    }
    const z = { a: Math.ceil(sum(l, (x) => x.a) / POT_PART), h: Math.ceil(sum(l, (x) => x.h) / POT_PART) };
    for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'brew', z);
    const x2 = 1 + perkN(P, 'f_az2');
    const twice = P.brewX || 0; P.brewX = 0; // заклинание «Двойная порция»
    for (let j = 1 + twice + moreFrom(G, P.board, 'az_mictlan'); j > 0; j--) {
      const it = { u: G.uid++, id: 'sp_potion', sp: 1, a: z.a * x2, h: z.h * x2, br: br.slice(), kx: kx.slice() };
      last = it;
      if (inHand(P, it)) fxLog(P, { s: null, t: it.u, k: 'brew' });
    }
    P.brews = (P.brews || 0) + 1;
    questEv(G, P, 'brew');
    if (now) return last;
  }
  return last;
}
// Слияние — только с существом своей фракции
const mergeFits = (m, host) => tribesOf(CARD[m.id]).some((t) => isTribe(host, t));
// дать зелье z существу t: числа, свойства от самих карт и от фракций (BREW); у Праматери ведьм пьют и соседи
function drinkPotion(G, P, z, t) {
  const near = P.board.some((m) => m.g && CARD[m.id].potNear) ? P.board.filter((x) => x !== t) : P.board.some((m) => CARD[m.id].potNear) ? recruitCtx(G, P).neighbors(t) : [];
  for (const x of [t].concat(near)) {
    if (!P.board.includes(x) || !isTribe(x, 'az')) continue; // пьёт только Ковен
    const R = recruitCtx(G, P, x === t ? z.u : t.u);
    fxLog(P, { s: x === t ? z.u : t.u, t: x.u, k: 'drink' });
    const ld = 6 * relLv(x, 'r_ladle'); // реликвия «Половник ведьмы»
    R.buff(x, z.a + ld, z.h + ld);
    for (const k of z.kx || []) R.give(x, k);
    for (const f of z.br || []) if (BREW[f]) { if (BREW[f].kw) R.give(x, BREW[f].kw); else BREW[f].run(R, x); }
  }
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'drink', t);
}
// одинаковые обычные вещи на существе сливаются в отличные (после тройки или Слияния)
function fuseItems(m) {
  if (!m.eq) return;
  for (const e of m.eq) eqOwn(e, 1);
  for (const e of m.eq.slice()) {
    if (e.lv || !m.eq.includes(e)) continue;
    const d = m.eq.find((x) => x !== e && x.id === e.id && !x.lv);
    if (!d) continue;
    m.eq.splice(m.eq.indexOf(d), 1);
    e.lv = 1; e.a += d.a + FINE; e.h += d.h + FINE; m.atk += FINE; m.hp += FINE;
  }
}
// силы героя в таверне (HFX в 06n): when — в какой момент, x — о ком речь
function heroHook(G, P, when, x) {
  const p = pwsOf(P);
  for (const k of Object.keys(p)) if (HFX[k] && HFX[k][when]) HFX[k][when](recruitCtx(G, P, 'hero'), p[k], x);
}
// существа для Раскопок: три разных, по условию spec ({tier} — ровно этот уровень, {max} — не выше,
// {tribe}, {dr} — с Посмертием, {gold} — золотые: забирают из пула по три копии). Не хватает — любые не выше уровня.
function discDraw(G, P, spec) {
  const r = gameRng(G);
  const need = spec.gold ? 3 : 1;
  const maxT = spec.tier || spec.max || P.tier;
  const has = (id) => (G.pool[id] || 0) >= need;
  const f1 = (id) => has(id) && (spec.tier ? CARD[id].tier === spec.tier : CARD[id].tier <= maxT)
    && (!spec.tribe || cardIs(CARD[id], spec.tribe)) && (!spec.dr || !!CARD[id].fx.dr);
  const f2 = (id) => has(id) && CARD[id].tier <= maxT;
  // одно из трёх — главной фракции игрока (два её существа и больше), пока такие есть
  const fav = spec.tribe ? null : mainTribe(P, 2), f0 = (id) => f1(id) && cardIs(CARD[id], fav);
  const ids = [];
  for (const [f, max] of [[f0, fav ? 1 : 0], [f1, 3], [f2, 3]]) {
    while (ids.length < max) {
      const cand = POOL_IDS.filter((id) => f(id) && !ids.includes(id));
      if (!cand.length) break;
      let x = r.int(sum(cand, (id) => G.pool[id]));
      for (const id of cand) { x -= G.pool[id]; if (x < 0) { ids.push(id); break; } }
    }
  }
  return r.shuffle(ids).map((id) => { G.pool[id] -= need; return mkMinion(G, id, spec.gold ? 1 : 0); });
}
// Раскопки не существ (spec.sp): вещи, боевые свитки, заклинания — три разных
const DISC_SP = {
  item: { name: 'вещь', ids: () => ITEM_RAND },
  scroll: { name: 'боевой свиток', ids: (G, P) => SCROLL_LIST.filter((x) => x.tier <= P.tier).map((x) => x.id) },
  spell: { name: 'заклинание', ids: (G, P) => spellPool(G, P).map((x) => x.id) },
};
// Раскопки: если уже идёт выбор — встанет в очередь
function discover(G, P, spec) {
  if (P.disc) { (P.discQ = P.discQ || []).push(spec); return; }
  if (spec.sp) {
    P.disc = gameRng(G).shuffle([...new Set(DISC_SP[spec.sp].ids(G, P))]).slice(0, 3).map((id) => ({ u: G.uid++, id, sp: 1 }));
    P.discT = DISC_SP[spec.sp].name;
    return;
  }
  // с Кладбища (Раскопанная могила): три разных; выбранное уйдёт с Кладбища в руку
  if (spec.grave) {
    const l = gameRng(G).shuffle((P.grave || []).slice()).slice(0, 3);
    if (!l.length) return;
    P.disc = l.map((id) => { if (inPool(id)) G.pool[id] = (G.pool[id] || 0) - 1; return Object.assign(mkMinion(G, id, 0), { gv: 1 }); });
    P.discT = 'существо с Кладбища';
    return;
  }
  const list = discDraw(G, P, spec);
  if (!list.length) return;
  P.disc = list;
  // подходящих в таверне могло не хватить (их раскупили) — тогда добавлены другие, и заголовок это говорит
  const own = spec.tribe ? list.filter((m) => isTribe(m, spec.tribe)).length : 0;
  P.discT = spec.why === 'gold' ? 'gold' : (spec.gold ? 'золотое существо' : spec.tribe ? (own ? 'существо ' + TRIBES[spec.tribe].of + (own < list.length ? ' или другое' : '') : 'существо')
    : spec.dr ? 'существо с Посмертием' : spec.tier ? 'существо уровня ' + spec.tier : 'существо');
}

// ---------- контекст эффектов во время найма ----------
// src — кто действует (номер существа или 'hero'): для показа лучей «кто кого усилил» (P.fxl).
// В журнал пишется только то, что действительно случилось: экран по нему же и меняет числа (fxHold в 57-anim),
// поэтому у записи должна быть вся прибавка (a, h, n), а записей «ничего не изменилось» быть не должно.
// Почему не сработало — отдельными записями: full (здоровье героя полное), lost (рука полна, карта ждёт места)
function fxLog(P, o) { (P.fxl = P.fxl || []).push(o); }
function recruitCtx(G, P, src) {
  const r = gameRng(G);
  const L = (o) => fxLog(P, Object.assign({ s: src == null ? null : src }, o));
  const R = {
    G, P,
    rand: (arr) => r.pick(arr), shuffle: (arr) => r.shuffle(arr),
    others: (m, f) => P.board.filter((x) => x !== m && (!f || f(x))),
    neighbors(m) { const i = P.board.indexOf(m); return [P.board[i - 1], P.board[i + 1]].filter(Boolean); },
    buff(t, a, h) {
      if (!t) return;
      { const n = perkN(P, 'l_stone'); if (n && (a > 0 || h > 0)) { a += n; h += n; } } // сокровище «Философский камень»
      a = Math.min(a, STAT_MAX - t.atk); h = Math.min(h, STAT_MAX - t.hp);
      if (!(a || h)) return;
      t.atk += a; t.hp += h;
      if (!P.flash.includes(t.u)) P.flash.push(t.u);
      L({ t: t.u, k: 'buff', a, h });
    },
    give(t, k) { if (!t || t.kw[k] || !kwOk(t, k)) return; t.kw[k] = 1; if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'give', kw: k }); },
    addDr(t, x) { if (x === 'raise' && !isTribe(t, 'jp')) return; (t.dr = t.dr || []).push(x); if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'dr' }); },
    // в конце хода золото уже не потратить — оно переходит на следующий ход
    gold(n) { if (P.late) { R.bank(n); return; } P.gold += n; L({ k: 'gold', n }); },
    refresh() { L({ k: 'roll' }); rollShop(G, P, true); },
    // полнолуние для этого игрока — сегодня
    moon() { P.moonR = G.round; moonSet(G, P); L({ k: 'moon' }); },
    // Кладбище: положить карту (не призванную; такая уже есть — ничего) / забрать самую сильную
    bury(id) { if (CARD[id].token) return; const g = P.grave = P.grave || [], n = g.length; if (g.includes(id)) return; buryIn(g, id); if (g.includes(id)) L({ k: 'bury', id, n: g.length, d: g.length - n }); },
    unbury() { return (P.grave || []).shift() || null; },
    // в Котёл, но со стола не уходит (Ритуальный нож, Собирательница трав)
    pot(t) { if (t) { potAdd(G, P, t); brewAll(G, P); } },
    // боевой свиток: случайный не выше уровня таверны — в руку / сразу существу t
    giveScroll() {
      const it = { u: G.uid++, id: r.pick(SCROLL_LIST.filter((x) => x.tier <= P.tier)).id, sp: 1 };
      if (inHand(P, it)) L({ t: it.u, k: 'card' });
      return it;
    },
    scroll(t) {
      if (!t || !isTribe(t, 'ce') || (t.sc || []).length >= SCROLL_MAX) return; // свитки читают только Маги
      const id = r.pick(SCROLL_LIST.filter((x) => x.tier <= P.tier)).id;
      (t.sc = t.sc || []).push(id);
      if (!P.flash.includes(t.u)) P.flash.push(t.u);
      L({ t: t.u, k: 'scroll', id });
    },
    // обычная вещь на существе становится отличной
    refine(t) {
      const e = t && (t.eq || []).find((x) => !x.lv);
      if (!e) return;
      eqOwn(e, P.tier).lv = 1; e.one = 1; e.a += FINE; e.h += FINE;
      L({ t: t.u, k: 'fine', id: e.id });
      R.buff(t, FINE, FINE);
    },
    // случайное заклинание уровня таверны (или max) и ниже — в руку
    giveSpell(max) {
      const sp = r.pick(spellPool(G, P).filter((x) => !max || x.tier <= max));
      if (!sp) return;
      const it = { u: G.uid++, id: sp.id, sp: 1 };
      if (inHand(P, it)) L({ t: it.u, k: 'card' });
    },
    // стать копией карты id, обычной или золотой (Сундук-мимик): прежняя карта — в пул, новая — из пула
    become(m, id, g) {
      poolReturn(G, { id: m.id, g: m.g });
      if (inPool(id)) G.pool[id] = (G.pool[id] || 0) - (g ? 3 : 1);
      const n = mkMinion(G, id, g), a = n.atk - m.atk, h = n.hp - m.hp;
      m.id = id; m.atk = n.atk; m.hp = n.hp; m.g = n.g; m.kw = n.kw;
      L({ t: m.u, k: 'turn', id, a, h });
    },
    // здоровье героя: заплатить n (останется хотя бы 1 — иначе ничего) / восстановить (не выше полного); возвращают, сколько вышло
    bleed(n) {
      if (P.hp <= n) return 0;
      P.hp -= n; P.bled = (P.bled || 0) + n;
      L({ k: 'bleed', n });
      questEv(G, P, 'bled', n);
      for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'bled', n);
      perkFx(G, P, 'bled', n);
      return n;
    },
    heal(n) {
      const k = Math.min(n, RULES.hp - P.hp);
      if (!(k > 0)) { if (!(P.fxl || []).some((x) => x.k === 'full')) L({ k: 'full' }); return 0; }
      P.hp += k; L({ k: 'hheal', n: k });
      return k;
    },
    // карта id (жетон) или случайное существо уровня tier — в руку; рука полна — ждёт места
    toHand(id) {
      const m = mkMinion(G, id, 0);
      if (inHand(P, m)) L({ t: m.u, k: 'card' });
      return m;
    },
    // именно карта id — в руку: копия берётся из общего пула таверны
    bring(id) {
      const m = R.toHand(id);
      if (m) G.pool[id] = (G.pool[id] || 0) - 1;
      return m;
    },
    drawTo(tier) {
      const id = poolDraw(G, tier, 1, tier)[0] || poolDraw(G, tier, 1)[0];
      return id ? R.toHand(id) : null;
    },
    // превратить в случайное существо уровнем выше: усиления, вещи и реликвии остаются
    morph(m) {
      const old = CARD[m.id], id = poolDraw(G, 7, 1, Math.min(maxTier(G, P), old.tier + 1), (c) => tribesOf(c).some((t) => cardIs(old, t)))[0];
      if (!id) return;
      const c = CARD[id], k = m.g ? 2 : 1;
      poolReturn(G, { id: m.id, g: m.g });
      if (m.g) G.pool[id] = Math.max(0, G.pool[id] - 2);
      const own = (x) => (m.eq || []).some((e) => ITEM[e.id].kw === x) || (m.rel || []).some((e) => RELIC[e.id].kw === x);
      for (const x of cardKw(m.id, m.g)) if (!own(x)) delete m.kw[x];
      for (const x of cardKw(id, m.g)) m.kw[x] = 1;
      const a0 = m.atk, h0 = m.hp;
      m.atk = Math.max(0, m.atk + (c.atk - old.atk) * k); m.hp = Math.max(1, m.hp + (c.hp - old.hp) * k);
      m.id = id;
      if (!P.flash.includes(m.u)) P.flash.push(m.u);
      L({ t: m.u, k: 'turn', id, a: m.atk - a0, h: m.hp - h0 });
    },
    // копии существ ids — в витрину (Лукан, Гретта): n случайных или по порядку
    offer(ids, n) {
      const l = ids.length > n ? r.shuffle(ids.slice()) : ids.slice();
      for (const id of l.slice(0, n)) {
        if (P.shop.length >= SHOP_MAX) return;
        const m = mkMinion(G, id, 0);
        G.pool[id] = (G.pool[id] || 0) - 1;
        P.shop.splice(P.shop.filter((x) => !x.sp).length, 0, m); P.flash.push(m.u); L({ t: m.u, k: 'card' });
      }
    },
    bank(n) { P.bank = (P.bank || 0) + n; L({ k: 'bank', n }); },
    cheap(n) { P.cheap = (P.cheap || 0) + n; L({ k: 'cheap', n }); },
    freeRoll(n) { P.freeRef += n; L({ k: 'free', n }); },
    upDisc(n) { P.upDisc += n; L({ k: 'disc', n }); },
    discover(spec) { L({ k: 'find' }); discover(G, P, spec); },
    left(m) { const i = P.board.indexOf(m); return i > 0 ? P.board[i - 1] : null; },
    // призвать на стол справа от after (или в конец); нет места — ничего
    summon(id, g, after) {
      if (P.board.length >= boardMax(P)) return null;
      // Мортимер: каждое третье (усиленная сила — второе) призванное — золотое
      { const n = pwN(P, 'amaterasu2'); if (n) { P.mirN = (P.mirN || 0) + 1; if (P.mirN % (4 - n) === 0) g = 1; } }
      const t = mkMinion(G, id, g);
      const i = after ? P.board.indexOf(after) : -1;
      P.board.splice(i < 0 ? P.board.length : i + 1, 0, t);
      if (!P.flash.includes(t.u)) P.flash.push(t.u);
      L({ t: t.u, k: 'sum' });
      perkFx(G, P, 'sum', t);
      for (const x of P.board.slice()) if (x !== t && P.board.includes(x)) runFx(G, P, x, 'sumR', t);
      return t;
    },
    // Снаряжение: выковать вещь в руку (рука полна — ждёт места) / надеть вещь на существо на столе
    forge(id) {
      const it = { u: G.uid++, id, sp: 1 };
      if (inHand(P, it)) L({ t: it.u, k: 'card' });
      return it;
    },
    forgeRand() { return R.forge(r.pick(ITEM_RAND)); },
    equip(t, id, copy) { equipItem(G, P, t, id, src, copy); },
    // снять вещи: числа и свойство вещи уходят с ней, отличная — это две обычные; копии (Великий мастер) не снимаются
    unequip(t) {
      const own = (k) => cardKw(t.id, t.g).includes(k) || t.eq.some((e) => ITEM[e.id].kw === k) || (t.rel || []).some((e) => RELIC[e.id].kw === k);
      for (const e of (t.eq || []).filter((x) => !x.c)) {
        t.eq.splice(t.eq.indexOf(eqOwn(e, P.tier)), 1);
        const a = Math.min(e.a, t.atk), h = Math.min(e.h, t.hp - 1), k = ITEM[e.id].kw;
        t.atk -= a; t.hp -= h;
        L({ s: t.u, t: t.u, k: 'off', id: e.id, a: -a, h: -h });
        if (k && t.kw[k] && !own(k)) delete t.kw[k];
        // снятая вещь помнит, что её уже носили (worn): второй раз даёт только своё — иначе за 1 золотой удваивался бы весь стол
        for (let j = eqParts(e); j > 0; j--) R.forge(e.id).worn = 1;
      }
      if (!P.flash.includes(t.u)) P.flash.push(t.u);
    },
    // со стола обратно в руку — со всем накопленным
    recall(t) {
      const i = P.board.indexOf(t);
      if (i < 0 || P.hand.length >= RULES.maxHand) return;
      P.board.splice(i, 1); P.hand.push(t);
      if (!P.flash.includes(t.u)) P.flash.push(t.u);
    },
    // «в этом бою»: действует один бой (NF_LIST в 05-data, в бою — nf(s, k))
    fight(k) { P.nf = P.nf || {}; P.nf[k] = (P.nf[k] || 0) + 1; L({ s: 'hero', k: 'nf', id: k }); },
    // поглотить существо из витрины: случайное, самое сильное ('best') или самое слабое ('weak'); умеют только Драконы
    consume(m, mode) {
      if (!m || !P.board.includes(m) || !isTribe(m, 'pe')) return null;
      const list = P.shop.filter((x) => !x.sp);
      if (!list.length) return null;
      const t = mode === 'best' ? list.reduce((b, x) => (x.atk + x.hp > b.atk + b.hp ? x : b)) : mode === 'weak' ? list.reduce((b, x) => (x.atk + x.hp < b.atk + b.hp ? x : b)) : r.pick(list);
      P.shop.splice(P.shop.indexOf(t), 1);
      // Дар «Драконья кровь»: целиком, а не половину
      const full = perkN(P, 'f_pe2') > 0 || P.board.some((x) => x.g && x.id === 'pe_whitediv'); // и золотой Белый дракон
      const ea = full ? t.atk : Math.ceil(t.atk / 2), eh = full ? t.hp : Math.ceil(t.hp / 2);
      m.atk += ea; m.hp += eh;
      if (P.board.some((x) => x.id === 'pe_whitediv')) for (const k of Object.keys(t.kw)) if (!KW_BODY.includes(k) && kwOk(m, k)) m.kw[k] = 1;
      if (!P.flash.includes(m.u)) P.flash.push(m.u);
      L({ t: m.u, k: 'eat', e: t.u, eid: t.id, ta: t.atk, th: t.hp, a: ea, h: eh });
      m.fed = 1; // сытый дракон в начале боя дышит пламенем
      poolReturn(G, t);
      questEv(G, P, 'eat');
      for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'ate', m);
      return t;
    },
    // заклинание в витрину (уровня таверны и ниже) и бесплатное случайное заклинание
    addSpell() {
      if (P.shop.length >= SHOP_MAX) return;
      const sp = r.pick(spellPool(G, P));
      if (!sp) return;
      const it = { u: G.uid++, id: sp.id, sp: 1 };
      P.shop.push(it); P.flash.push(it.u); L({ t: it.u, k: 'card' });
    },
    castRandom() {
      const sp = r.pick(spellPool(G, P, true).filter((x) => !(x.can && x.can(P))));
      if (sp) { L({ k: 'spell', id: sp.id }); castSpell(G, P, sp.id, src); }
    },
    // принести в жертву своё существо со стола
    sacrifice(t) {
      const i = P.board.indexOf(t);
      if (i < 0) return false;
      P.board.splice(i, 1);
      L({ t: t.u, k: 'sac' });
      afterGone(G, P, t);
      poolReturn(G, t);
      return true;
    },
  };
  return R;
}
// надеть вещь: прибавка и свойство вещи, «когда вы надеваете вещь» (Портной, Носильщик…), Конрад,
// Дар «Клеймо гильдии», Подвиг; Великий мастер — ещё и соседям (копией; копии дальше не копируются)
// copy — копия (Великий мастер, Мастер-подражатель): числа вещи — вполовину, дальше не копируется
function equipItem(G, P, t, id, src, copy, worn) {
  if (!t || !P.board.includes(t) || !ITEM[id]) return;
  const X = ITEM[id], [xa, xh] = itemAH(id, P.tier).map((v) => (copy ? Math.ceil(v / 2) : v)), R = recruitCtx(G, P, src), H = recruitCtx(G, P, 'hero');
  // вторая такая же — сливается с первой в отличную; собрался комплект — экран скажет (k: 'set')
  const was = setsMask(t), twin = (t.eq = t.eq || []).find((x) => x.id === id && !x.lv), x3 = twin ? FINE : 0;
  if (twin) { eqOwn(twin, P.tier).lv = 1; twin.a += xa + FINE; twin.h += xh + FINE; } else t.eq.push(copy ? { id, a: xa, h: xh, c: 1 } : { id, a: xa, h: xh });
  if (!P.flash.includes(t.u)) P.flash.push(t.u);
  fxLog(P, { s: src == null ? null : src, t: t.u, k: twin ? 'fine' : 'equip', id });
  if (X.kw) R.give(t, X.kw);
  R.buff(t, xa + x3, xh + x3);
  if (setsMask(t) !== was) fxLog(P, { s: t.u, t: t.u, k: 'set', id: SETS.findIndex((x, i) => (setsMask(t) & ~was) & (1 << i)) });
  if (worn) return;
  { const k = relLv(t, 'r_anvil'); if (k) R.buff(t, 2 * k, 2 * k); } // реликвия «Ремень оружейника»
  const pe = perkN(P, 'f2_me2');
  if (pe) H.buff(t, pe, 2 * pe);
  { const n = pwN(P, 'matias'); if (n) H.buff(t, 3 * n, 3 * n); }
  P.equips = (P.equips || 0) + 1;
  questEv(G, P, 'equip');
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'equip', t);
  if (!copy) { const k = moreFrom(G, P.board, 'mg_great'); if (k) for (const nb of R.neighbors(t)) for (let j = 0; j < k; j++) equipItem(G, P, nb, id, src, true); }
}
// применить заклинание: Верховный друид — ещё раз; потом «после того как вы применили заклинание» и Дагда
const SHOP_MAX = 8; // больше в витрину не кладут: Морриган, Шахерезада и карты Магов
// tg — выбранное существо: нет или не подходит — случайное подходящее; повтор — на то же существо
const selinaN = (P) => (pwN(P, 'selina') ? 4 - pwN(P, 'selina') : 0), tonatN = (P) => (pwN(P, 'tonatiuh') ? 5 - pwN(P, 'tonatiuh') : 0);
function castSpell(G, P, id, src, tg) {
  const sp = SPELL[id];
  // Селина: каждое третье заклинание — ещё раз (усиленная сила — каждое второе)
  const sl = selinaN(P), k = 1 + moreFrom(G, P.board, 'ce_archdruid') + perkN(P, 'f_ce2') + (sl && (P.casts || 0) % sl === sl - 1 ? 1 : 0);
  // на второе существо заклинание фракции действует и чужое: числа — всем, механику не даст kwOk
  const also = (x) => P.board.includes(x) && (sp.tg(P, x) || (sp.tr && !sp.scroll));
  let t = null;
  if (sp.tg) {
    const ok = P.board.filter((m) => sp.tg(P, m));
    t = (tg != null && ok.find((m) => m.u === tg)) || (ok.length ? gameRng(G).pick(ok) : null);
    // цель — в строку журнала «применено заклинание» (экран проведёт луч к существу)
    const fl = P.fxl || [];
    for (let i = fl.length - 1; t && i >= 0; i--) if (fl[i].k === 'spell' && fl[i].id === id && !fl[i].rep) { if (fl[i].t == null) fl[i].t = t.u; break; }
  }
  for (let j = 0; j < k; j++) {
    if (j && sp.can && sp.can(P)) break;
    if (j && sp.tg && !(t && P.board.includes(t) && sp.tg(P, t))) break;
    // повтор (Верховный друид) — отдельной строкой журнала: экран покажет каждое срабатывание
    if (j) fxLog(P, { s: src, k: 'spell', id, rep: j, ...(t ? { t: t.u } : {}) });
    sp.cast(recruitCtx(G, P, src), t);
    // Зеркальный маг: заклинание на другое своё существо действует и на него
    if (t && !sp.noMirror) {
      const M = P.board.filter((y) => y.id === 'rp_mirror' && y !== t);
      // золотой делится и со своими соседями
      const to = [...new Set([].concat(...M.map((x) => [x].concat(x.g ? recruitCtx(G, P).neighbors(x) : []))))].filter((x) => x !== t);
      for (const x of to) if (also(x)) { fxLog(P, { s: t.u, t: x.u, k: 'mirror', id }); sp.cast(recruitCtx(G, P, x.u), x); }
    }
    // Альдемар: и на соседа справа (усиленная сила — на обоих)
    const dg = pwN(P, 'dagda');
    if (t && dg && !sp.noMirror) { const i = P.board.indexOf(t); for (const x of i < 0 ? [] : [P.board[i + 1], dg > 1 ? P.board[i - 1] : null]) if (x && also(x)) { fxLog(P, { s: 'hero', t: x.u, k: 'mirror', id }); sp.cast(recruitCtx(G, P, 'hero'), x); } }
  }
  P.casts = (P.casts || 0) + 1; P.castN = (P.castN || 0) + 1;
  questEv(G, P, 'cast');
  for (const x of P.board) { const k = relLv(x, 'r_quill'); if (k) recruitCtx(G, P, x.u).buff(x, k, k); } // реликвия «Перо чародея»
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'cast', { id });
}
// существо ушло со стола в жертву (продали или принесли в жертву): его «Жертва» и «После вашей жертвы»
function afterGone(G, P, m) {
  if (potOn(P) || isTribe(m, 'az')) potAdd(G, P, m);
  runFx(G, P, m, 'gone');
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'sacr', m);
  perkFx(G, P, 'sacr', m);
  P.sacT = (P.sacT || 0) + 1;
  heroHook(G, P, 'sac', m);
  P.sacN = (P.sacN || 0) + 1;
  if (tonatN(P) && P.sacN % tonatN(P) === 0) recruitCtx(G, P, 'hero').discover({ tier: P.tier });
  brewAll(G, P);
}
// Карты «ещё раз» (Глашатай, Пряхи, Звонарь, Фонарщик, Архимаг).
// Складываются: каждая даёт +1 срабатывание, золотая — +2, Дар — +1, само золотое существо — ещё +1.
// Четыре Глашатая — клич 5 раз; золотой клич и два Глашатая — 1 + 1 + 2 = 4 раза.
// покупок за ход не больше RULES.buys(ход): существа и заклинания вместе
const buyMax = (G) => RULES.buys(G.round);
const buysLeft = (G, P) => buyMax(G) - (P.buys || 0);
function moreFrom(G, list, id, skip) {
  let k = 0;
  for (const x of list) if (x !== skip && x.id === id) k += x.g ? 2 : 1;
  return k;
}
// эффект существа с учётом «ещё раз»; alive — пока существо на столе (иначе дальше не срабатывает)
function runFxN(G, P, m, key, more, extra, alive) {
  const f = CARD[m.id].fx[key];
  if (f) for (let j = 0, k = 1 + (m.g ? 1 : 0) + more; j < k && (!alive || alive()); j++) f(recruitCtx(G, P, m.u), m, 1, extra);
}
const runFx = (G, P, m, key, extra) => runFxN(G, P, m, key, 0, extra); // золотое — ещё раз
// Витрина: full — новая целиком (новый ход или обновление), иначе — добрать недостающее после заморозки.
// С каждым обновлением меняются и существа, и заклинание (решение владельца от 26.12.2026)
const shopMins = (G, P) => RULES.shopSize[P.tier] + (pwN(P, 'hermes') ? 1 : 0) + (omenOn(G, 'o_wide') ? 1 : 0);
// сколько в витрине заклинаний: одно (знамение «Время чудес» — два), Вивиана — ещё одно или два
const shopSpells = (G, P) => Math.max(1, Math.min(SHOP_MAX - shopMins(G, P), (omenOn(G, 'o_miracle') ? 2 : 1) + pwN(P, 'morrigan')));
function rollShop(G, P, full) {
  if (full) { for (const m of P.shop) poolReturn(G, m); P.shop = []; }
  const need = shopMins(G, P) - P.shop.filter((m) => !m.sp).length;
  if (need > 0) for (const id of poolDraw(G, P.tier, need)) P.shop.push(mkMinion(G, id, 0));
  for (let j = shopSpells(G, P) - P.shop.filter((m) => m.sp).length; j > 0; j--) {
    const sp = gameRng(G).pick(spellPool(G, P).filter((x) => !P.shop.some((m) => m.id === x.id)));
    if (sp) P.shop.push({ u: G.uid++, id: sp.id, sp: 1 });
  }
  P.shop = P.shop.filter((m) => !m.sp).concat(P.shop.filter((m) => m.sp));
  // Тандор: в новой витрине есть существо той фракции, которой на столе больше всего
  const ve = pwN(P, 'veles'), tr = full && ve ? topTribe(P) : null;
  if (tr) for (let i = 0; i < ve; i++) {
    const mins = P.shop.filter((m) => !m.sp);
    if (mins.filter((m) => isTribe(m, tr)).length > i) continue;
    const old = gameRng(G).pick(mins.filter((m) => !isTribe(m, tr))), id = old && poolPick(G, (c) => c.tier <= P.tier && cardIs(c, tr));
    if (!id) break;
    const m = mkMinion(G, id, 0);
    P.shop.splice(P.shop.indexOf(old), 1, m); poolReturn(G, old); P.flash.push(m.u); fxLog(P, { s: 'hero', t: m.u, k: 'card' });
  }
  // Дар «Задняя дверь»: одно существо — уровнем выше таверны
  if (full && perkN(P, 'g_door')) {
    const nt = nextTier(G, P), l = P.shop.filter((m) => !m.sp && !(tr && isTribe(m, tr)));
    if (!P.shop.some((m) => !m.sp && CARD[m.id].tier >= nt)) {
      const old = gameRng(G).pick(l), id = old && poolPick(G, (c) => c.tier === nt);
      if (id) shopSwap(G, P, old, id);
    }
  }
}
// заменить в витрине случайное существо old на карту id из пула (она из него уже взята)
function shopSwap(G, P, old, id) {
  const m = mkMinion(G, id, 0);
  P.shop.splice(P.shop.indexOf(old), 1, m); poolReturn(G, old);
  return m;
}
// случайная карта из пула по условию f(карта): чем больше копий, тем чаще
function poolPick(G, f) {
  const l = POOL_IDS.filter((id) => G.pool[id] > 0 && f(CARD[id]));
  if (!l.length) return null;
  let x = gameRng(G).int(sum(l, (id) => G.pool[id]));
  for (const id of l) { x -= G.pool[id]; if (x < 0) { G.pool[id]--; return id; } }
  return null;
}
// цена существа в витрине (заклинание — своя цена)
function buyCost(P, m, G) {
  // барды: не дешевле 1 золотого (бесплатный «Клад» был бы золотом из ничего)
  if (m && m.sp) {
    if (P.spFree) return 0; // Дар «Ученик чародея»: первое за ход
    const c = SPELL[m.id].cost, d = moreFrom(G, P.board, 'ce_bard') + (omenOn(G, 'o_scrolls') ? 1 : 0);
    return d ? Math.max(Math.min(1, c), c - d) : c;
  }
  if (m && bloodOf(m, P)) return 0; // Кровь: платят здоровьем (bloodOf), а не золотом
  const h2 = pwN(P, 'hermes2');
  const own = m && G && ownOmen(G).some((t) => cardIs(CARD[m.id], t) && !(P.ownB || []).includes(t)) ? 1 : 0; // знамения фракций: первое её существо за ход
  return Math.max(0, RULES.buy - own - perkN(P, 'l_cheap') - (P.cheap || 0) - (h2 && !P.bought && (!P.odd || h2 > 1) ? 1 : 0));
}
// Кровь: цена существа здоровьем героя (0 — обычная цена золотом). Скидки на золото её не меняют
// P.bn — «Кровавая сделка» Казимира: следующее существо — за здоровье
const bloodOf = (m, P) => (m.sp ? 0 : CARD[m.id].blood || (P && P.bn) || 0);
// сколько даст продажа (без эффекта «когда продаёте» самого существа): Весы торговца и «Щедрый скупщик» — первые две за ход
const sellGold = (G, P) => RULES.sell + ((P.sold || 0) < 2 ? perkN(P, 'p_sell') : 0);

const KEY_OFF = 4; // «Ключ от сокровищницы»: на столько дешевле каждое улучшение (число есть и в тексте Дара)
function upCost(P, G) {
  if (P.tier >= (G ? maxTier(G, P) : 6)) return 0;
  return Math.max(0, RULES.upBase[P.tier + 1] - P.upDisc - pwN(P, 'athena') + (pwN(P, 'thoth') === 1 ? 2 : 0) - 2 * perkN(P, 'p_up') - KEY_OFF * perkN(P, 'g_t7'));
}
const rollCost = (P) => (P.freeRef > 0 ? 0 : RULES.refresh);

const NEED_BOARD = ['xochiquetzal', 'rostam', 'izanami2', 'jadwiga'];
const NEED_HAND = ['marika', 'odin2', 'selina2', 'frederika2', 'gretta2'];
const NEED_ROOM = ['rowena'];
function powerState(G, P) {
  const ap = P.hero ? activePower(P) : null;
  if (!ap) return { active: false };
  const pw = powerOf(P.hero, ap.pw), k = ap.k;
  const cost = Math.max(0, pw.cost - (omenOn(G, 'o_heroes') ? 1 : 0) - (P.grow === 'cheap' ? 1 : 0));
  const mins = P.shop.filter((m) => !m.sp);
  let why = '';
  if (P.used) why = P.grow === 'twice' ? 'Уже дважды за этот ход' : 'Уже в этом ходу';
  else if (P.gold < cost) why = 'Не хватает золота';
  else if (HERO_USE[k]) why = HERO_USE[k].why(G, P);
  else if (NEED_BOARD.includes(k) && !P.board.length) why = 'Нужно существо на столе';
  else if (NEED_HAND.includes(k) && P.hand.length >= RULES.maxHand) why = 'Рука полна';
  else if (NEED_ROOM.includes(k) && P.board.length >= boardMax(P)) why = 'На столе нет места';
  else if (k === 'tonatiuh2' && P.hp <= 1) why = 'Здоровья слишком мало';
  else if (k === 'gretta2' && !P.lastSold) why = 'Вы ещё никого не продали';
  else if (k === 'scheherazade' && P.shop.length >= SHOP_MAX) why = 'Витрина полна';
  else if (k === 'rostam' && !P.board.some((m) => isTribe(m, 'pe'))) why = 'Нужен Дракон на столе';
  else if (k === 'rostam' && !mins.length) why = 'В витрине нет существ';
  else if (k === 'maui' && !mins.length) why = 'В витрине нет существ';
  else if (k === 'maui' && P.hand.length >= RULES.maxHand) why = 'Рука полна';
  else if (k === 'dagda2' && !spellPool(G, P, true).some((x) => !(x.can && x.can(P)))) why = 'Сейчас нечего применить';
  else if (k === 'hilda' && !P.board.some((m) => isTribe(m, 'cn'))) why = 'Нужен Гном на столе';
  else if (k === 'konrad' && P.hand.length >= RULES.maxHand) why = 'Рука полна';
  return { active: true, cost, can: !why, why, pw: ap.pw, left: P.grow === 'twice' ? 2 - (P.usedN || 0) : 1 - (P.used ? 1 : 0) };
}

// три одинаковых → золотое существо в руку.
// Фредерика: раз за партию (усиленная сила — два) хватит пары карт 4-го уровня и выше
function checkTriple(G, P) {
  for (;;) {
    const cnt = {};
    for (const m of P.board.concat(P.hand)) if (!m.g && !m.sp) cnt[m.id] = (cnt[m.id] || 0) + 1;
    const two = (P.pairs2 || 0) < pwN(P, 'frederika');
    let id = Object.keys(cnt).find((x) => cnt[x] >= 3), need = 3;
    if (!id && two) { id = Object.keys(cnt).find((x) => cnt[x] >= 2 && CARD[x].tier >= PAIR_TIER && inPool(x)); need = 2; }
    // Дар «Кузница близнецов»: всегда хватает двух
    const forge2 = !id && perkN(P, 'g_two') > 0;
    if (forge2) { id = Object.keys(cnt).find((x) => cnt[x] >= 2 && inPool(x)); need = 2; }
    if (!id) return;
    const c = CARD[id];
    const parts = [];
    for (const list of [P.hand, P.board]) {
      for (let i = list.length - 1; i >= 0 && parts.length < need; i--) if (list[i].id === id && !list[i].g) parts.push(list.splice(i, 1)[0]);
    }
    if (forge2) { G.pool[id] = (G.pool[id] || 0) - 1; fxLog(P, { s: 'hero', k: 'find' }); } else if (need === 2) { P.pairs2 = (P.pairs2 || 0) + 1; G.pool[id] = (G.pool[id] || 0) - 1; fxLog(P, { s: 'hero', k: 'find' }); }
    const g = mkMinion(G, id, 1);
    for (const p of parts) {
      g.atk += p.atk - c.atk; g.hp += p.hp - c.hp;
      for (const k of Object.keys(p.kw)) g.kw[k] = 1;
      g.dr = g.dr.concat(p.dr || []);
      if (p.mg && p.mg.length) g.mg = (g.mg || []).concat(p.mg);
      if (p.rel && p.rel.length) g.rel = (g.rel || []).concat(p.rel);
      if (p.eq && p.eq.length) g.eq = (g.eq || []).concat(p.eq);
      if (p.sc && p.sc.length) g.sc = (g.sc || []).concat(p.sc).slice(0, SCROLL_MAX);
      if (p.fed) g.fed = 1;
    }
    fuseItems(g);
    // рука полна (тройка собралась на столе) — золотое встаёт на стол
    if (P.hand.length >= RULES.maxHand && hasRoom(P.board, boardMax(P))) P.board.push(g); else P.hand.push(g);
    P.flash.push(g.u);
    P.tripled = (P.tripled || 0) + 1;
    { const n = perkN(P, 'g_trip'); if (n) for (const x of P.board) recruitCtx(G, P, 'hero').buff(x, 4 * n, 4 * n); } // Дар «Праздник мастеров»
    questEv(G, P, 'triple');
  }
}

// ---------- модуль: Дары, Подвиги, Знамения ----------
// главная фракция стола и руки (для Родового герба)
// главная фракция игрока: чьих существ больше всего на столе и в руке (хотя бы min)
function mainTribe(P, min) {
  const cnt = {};
  for (const m of P.board.concat(P.hand)) { if (m.sp || CARD[m.id].token) continue; for (const t of tribesOf(CARD[m.id])) if (t !== 'ne') cnt[t] = (cnt[t] || 0) + 1; }
  let best = null, n = 0;
  for (const t of Object.keys(cnt)) if (cnt[t] > n) { best = t; n = cnt[t]; }
  return n >= (min || 1) ? best : null;
}
// таверна стала выше — за золото или Даром, всё равно: срабатывает всё, что написано про улучшение таверны
function tierUp(G, P, to) {
  P.tier = to; P.upDisc = 0;
  questEv(G, P, 'up');
  questEv(G, P, 'tier', P.tier);
  if (pwN(P, 'athena')) fxLog(P, { s: 'hero', k: 'disc' });
  if (pwN(P, 'torvald')) payGold(G, P, 2 * pwN(P, 'torvald'));
  for (const x of P.board.slice()) runFx(G, P, x, 'up');
  if (pwN(P, 'thoth')) { fxLog(P, { s: 'hero', k: 'find' }); discover(G, P, { tier: P.tier - 1 }); }
}
// получить Дар: в список, а «сразу» — выполнить
function grantPerk(G, P, id, why) {
  (P.perks = P.perks || []).push(id);
  if (typeof __bal !== 'undefined' && __bal.perk) __bal.perk(G, P, id, why);
  fxLog(P, { s: 'hero', k: 'perk', id, why: why || null });
  if (id === 'p_armor') P.armor = (P.armor || 0) + 5;
  else if (id === 'g_armor') P.armor = (P.armor || 0) + 8;
  else if (id === 'p_up') { if (P.tier >= maxTier(G, P)) payGold(G, P, 4); }
  else if (id === 'p_find') discover(G, P, { tier: P.tier });
  else if (id === 'p_tribe') { const t = mainTribe(P); discover(G, P, t ? { tribe: t } : {}); }
  else if (id === 'g_golden') discover(G, P, { tier: P.tier, gold: 1 });
  else if (id === 'g_tier') { if (P.tier < maxTier(G, P) && !upLock(G, P)) tierUp(G, P, P.tier + 1); else payGold(G, P, 8); }
  else if (id === 'p_twin') { const m = P.board[0] || P.hand.find((x) => !x.sp); if (m && inPool(m.id)) oweCard(G, P, { id: m.id }); else discover(G, P, { tier: P.tier }); }
  else if (id === 'g_copy') { const m = strongest(P.board.concat(P.hand)); if (m) { const x = snap(m), c = CARD[m.id], k = m.g ? 2 : 1; x.atk = Math.max(0, c.atk * k + Math.floor((m.atk - c.atk * k) / 2)); x.hp = Math.max(1, c.hp * k + Math.floor((m.hp - c.hp * k) / 2)); oweCard(G, P, x, 1); } else discover(G, P, { tier: P.tier }); }
  else if (id === 'g_touch') {
    const m = strongest(P.board.filter((x) => !x.g && inPool(x.id))) || strongest(P.hand.filter((x) => !x.g && inPool(x.id)));
    if (m) gild(G, P, m); else discover(G, P, { tier: P.tier, gold: 1 });
  } else if (id === 'g_relic') offerRelics(G, P, 3);
  else if (id === 'g_t7') { P.t7 = 1; P.tmax = maxTier(G, P); }
}
// золото за Подвиг: сразу, а если ход уже кончился (задача в бою) — в следующем ходу
function payGold(G, P, n) { if (G.phase === 'recruit' && !P.ready && !P.late) { P.gold += n; fxLog(P, { s: 'hero', k: 'gold', n }); } else P.bank = (P.bank || 0) + n; }
// самое сильное существо из списка (заклинания не в счёт)
const strongest = (l) => l.reduce((b, m) => (m.sp || (b && b.atk + b.hp >= m.atk + m.hp) ? b : m), null);
// карта «в руку, как только будет место»: копия берётся из общего пула. full — точная копия (c — снимок), иначе — обычная карта
function oweCard(G, P, c, full) { (P.owe = P.owe || []).push({ c, full: full ? 1 : 0 }); payCards(G, P); }
// карта (уже готовая) — в руку; рука полна — ждёт своей очереди, а не пропадает. Возвращает, в руке ли она
function inHand(P, m) {
  if (P.hand.length < RULES.maxHand) { P.hand.push(m); P.flash.push(m.u); return true; }
  (P.owe = P.owe || []).push({ m });
  fxLog(P, { s: null, k: 'lost' });
  return false;
}
function payCards(G, P) {
  while (P.owe && P.owe.length && P.hand.length < RULES.maxHand) {
    const o = P.owe.shift();
    if (o.m) { P.hand.push(o.m); P.flash.push(o.m.u); continue; }
    if (o.c.sp) { const it = { u: G.uid++, id: o.c.id, sp: 1 }; P.hand.push(it); P.flash.push(it.u); continue; } // вещь, свиток, заклинание — награда Похода
    const m = mkMinion(G, o.c.id, o.full ? o.c.g : 0);
    if (o.full) { const u = m.u; Object.assign(m, clone(o.c), { u }); delete m.mg; }
    if (inPool(m.id)) G.pool[m.id] = (G.pool[m.id] || 0) - (m.g ? 3 : 1);
    P.hand.push(m); P.flash.push(m.u);
    fxLog(P, { s: 'hero', t: m.u, k: 'card' });
  }
}
// обычное существо становится золотым: числа карты — вдвое, усиления остаются
function gild(G, P, m) {
  const c = CARD[m.id];
  m.g = 1;
  G.pool[m.id] = (G.pool[m.id] || 0) - 2;
  const R = recruitCtx(G, P, 'hero');
  R.buff(m, c.atk, c.hp);
  for (const k of c.gkw || []) R.give(m, k);
}
// событие для Подвига: buy, sell, roll, play, win, cast, triple, up; tribe — состояние стола в конце хода
// ещё full, big, power, stone, tier, streak (состояние) и raise, brew, turn, leech, eat, equip, last, amb, kill, lose, flaw
function questEv(G, P, ev, n) {
  const q = P.quest;
  if (!q || q.done || QUEST[q.id].ev !== ev) return;
  if (QUEST_MAX.includes(ev)) q.n = Math.max(q.n, n || 0); else q.n += n == null ? 1 : n;
  if (q.n >= q.need) {
    q.n = q.need; q.done = G.round;
    fxLog(P, { s: 'hero', k: 'quest', id: q.id });
    grantPerk(G, P, q.r, 'quest');
    // трудная задача: ещё и золото — сразу, а если ход уже кончился (задача в бою) — в следующем ходу
    if (q.g) payGold(G, P, q.g);
  }
}
// Дары с эффектами в таверне: key — sot, eot, sacr, sum
function perkFx(G, P, key, x) {
  if (!P.perks || !P.perks.length || !PERK_FX[key]) return;
  for (const p of PERK_FX[key]) { const n = perkN(P, p.id); if (n) p.fx[key](recruitCtx(G, P, 'hero'), n, x); }
}
// варианты выбора: Подвиги — три задачи с разными наградами; Дары — четыре, хотя бы один за 0–1
// Дары, которые можно предложить: «Ключ от сокровищницы» — только если 7-й уровень ещё закрыт
// Дары фракций (tr) сюда не входят: они предлагаются отдельным местом (offerBoons)
const perkPool = (G, P, lv, quest) => PERK_LIST.filter((p) => p.lv === lv && !p.tr && perkOk(G, P, p.id, quest));
// есть ли толк от Дара: второй раз одно и то же не даём, а «сейчас бесполезно» (p.ok) важно, когда Дар получают сразу, — награда за Подвиг придёт позже
function perkOk(G, P, id, quest) {
  const p = PERK[id];
  if (p.one && (perkN(P, id) || (P.quest && !P.quest.done && P.quest.r === id))) return false;
  if (id === 'g_t7' && maxTier(G, P) >= 7) return false;
  return quest || !p.ok || !!p.ok(G, P);
}
// сколько существ каждой фракции у игрока (без Наёмников и жетонов): на столе или на столе и в руке
function tribeCount(P, hand) {
  const cnt = {};
  for (const m of hand ? P.board.concat(P.hand) : P.board) { if (m.sp || CARD[m.id].token) continue; for (const t of tribesOf(CARD[m.id])) if (t !== 'ne') cnt[t] = (cnt[t] || 0) + 1; }
  return cnt;
}
// выборы идут по одному: следующий (P.choiceQ) откроется, когда сделан нынешний
function addChoice(P, c) { if (P.choice) (P.choiceQ = P.choiceQ || []).push(c); else P.choice = c; }
function nextChoice(P) { P.choice = (P.choiceQ && P.choiceQ.shift()) || null; }
// рост героя: два улучшения силы на выбор. Сила действует сама — «вдвое» или вторая сила; сила на кнопке — вторая сила
// (если та действует сама) и «дешевле», «дважды за ход» или «пример для всех»
function growOpts(G, P) {
  const r = gameRng(G), pw = powerOf(P.hero, P.pw), sec = powerOf(P.hero, P.pw ? 0 : 1);
  if (pw.cost == null) return ['up', 'sec'];
  const l = r.shuffle((pw.cost > 0 ? ['cheap'] : []).concat(['twice', 'gift']));
  return sec !== pw && sec.cost == null ? [l[0], 'sec'] : l.slice(0, 2);
}
function offerGrow(G, P) { addChoice(P, { k: 'grow', opts: growOpts(G, P).map((id) => ({ id })) }); }
// текст улучшения для этого героя
const growText = (hero, pw, id) => (id === 'up' ? POW_UP[hero + (pw ? '2' : '')] : id === 'sec' ? POW_SEC[hero + (pw ? '' : '2')] || powerOf(hero, pw ? 0 : 1).text : GROW_LIST[id].text);
// гость таверны: предложения одни на всех; почему нельзя принять предложение i (или '')
function offerGuest(G, P) { addChoice(P, { k: 'guest', id: G.guest, opts: GUEST[G.guest].deals.map((d) => ({ cost: d.cost, hp: d.hp || 0 })) }); }
function dealWhy(G, P, id, i) {
  const d = GUEST[id] && GUEST[id].deals[i];
  if (!d) return 'Нет такого варианта';
  if (P.gold < d.cost) return 'Не хватает золота';
  if (d.hp && P.hp <= d.hp) return 'Здоровья слишком мало';
  return d.why ? d.why(G, P) : '';
}
function offerQuests(G, P) {
  const r = gameRng(G);
  // лёгкая, средняя и трудная; средняя — чаще задача своей фракции (2 существа и больше)
  const cnt = tribeCount(P, true);
  const mine = QUEST_LIST.filter((q) => q.d === 2 && q.tr && (cnt[q.tr] || 0) >= 2 && G.tribes.includes(q.tr));
  const own = mine.length && r.chance(0.5) ? r.pick(mine) : null;
  const qs = [r.pick(QUEST_LIST.filter((q) => q.d === 1)), own || r.pick(QUEST_LIST.filter((q) => q.d === 2 && !q.tr)), r.pick(QUEST_LIST.filter((q) => q.d === 3))];
  // одна из трёх наград — Дар фракции игрока: за её же задачу, а нет такой — за случайную из трёх
  const tr = own ? own.tr : mainTribe(P, 1), at = own ? 1 : tr ? r.int(3) : -1, used = [];
  // награда, от которой при этой задаче есть толк (QUEST_NO), без повторов
  const rew = (q) => { const l = perkPool(G, P, q.d === 1 ? 1 : 2, true).map((p) => p.id).filter((id) => !used.includes(id) && !(QUEST_NO[q.ev] || []).includes(id)); const id = r.pick(l); used.push(id); return id; };
  addChoice(P, { k: 'quest', opts: qs.map((q, i) => Object.assign({ id: q.id, n: q.n, r: i === at ? tribePerk(tr, q.d === 1 ? 1 : 2).id : rew(q), d: q.d }, q.d === 3 ? { g: QUEST_GOLD } : {})) });
}
function offerBoons(G, P, lv) {
  const r = gameRng(G);
  const ids = r.shuffle(perkPool(G, P, lv).map((p) => p.id)).slice(0, 4);
  const low = perkPool(G, P, lv).filter((p) => p.cost <= 1);
  if (low.length && !ids.some((id) => PERK[id].cost <= 1)) ids[3] = r.pick(low).id;
  // Дары фракций, которых на столе 3 существа и больше (не больше двух, сначала главная) — вместо самых дорогих вариантов,
  // но так, чтобы вариант за 0–1 остался
  const cnt = tribeCount(P);
  for (const t of r.shuffle(Object.keys(cnt).filter((x) => cnt[x] >= 3)).sort((a, b) => cnt[b] - cnt[a]).slice(0, 2)) {
    const ch = ids.findIndex((id) => PERK[id].cost <= 1);
    let i = -1;
    ids.forEach((id, j) => { if (j !== ch && !PERK[id].tr && (i < 0 || PERK[id].cost > PERK[ids[i]].cost)) i = j; });
    if (i >= 0) ids[i] = tribePerk(t, lv).id;
  }
  const opts = ids.map((id) => ({ id, cost: PERK[id].cost }));
  // все дешёвые сейчас бесполезны — самый недорогой из четырёх отдают за 1
  if (!opts.some((o) => o.cost <= 1)) opts.reduce((b, o) => (o.cost < b.cost ? o : b)).cost = 1;
  addChoice(P, { k: 'boon', lv, opts });
}
// Реликвии: три на выбор, бесплатно; выбранная ждёт в P.relq, пока её не наденут на существо
function offerRelics(G, P, lv) {
  const r = gameRng(G);
  // реликвии фракций — только тех, что в партии; одна из трёх — главной фракции игрока
  const l = r.shuffle(RELIC_LIST.filter((x) => (!x.tr || G.tribes.includes(x.tr)) && relicOk(G, P, x))), t = mainTribe(P, 2), own = l.find((x) => x.tr === t);
  const opts = (own ? [own] : []).concat(l.filter((x) => x !== own)).slice(0, 3).map((x) => x.id);
  addChoice(P, { k: 'relic', lv, opts: r.shuffle(opts) });
}
function attachRelic(G, P, m, x) {
  const R = RELIC[x.id], ctx = recruitCtx(G, P, 'hero');
  (m.rel = m.rel || []).push({ id: x.id, lv: x.lv });
  fxLog(P, { s: 'hero', t: m.u, k: 'relic', id: x.id });
  if (R.kw) ctx.give(m, R.kw);
  if (R.a || R.h) ctx.buff(m, (R.a || 0) * x.lv, (R.h || 0) * x.lv);
  if (R.dr) for (let j = 0; j < (R.drN || 1); j++) ctx.addDr(m, R.dr);
  const b = relicBonus(x.id, x.lv);
  if (b) ctx.buff(m, b, b);
}
// куда надеть реликвию, если человек не успел: самое сильное существо без этого свойства
function relicHost(P, x) {
  const R = RELIC[x.id];
  const own = P.board.filter((m) => relicFits(x.id, m)), ok = own.filter((m) => !(R.kw && m.kw[R.kw]));
  const list = ok.length ? ok : own;
  return list.reduce((b, m) => (b && b.atk + b.hp >= m.atk + m.hp ? b : m), null);
}
function autoRelics(G, P) {
  if (!P.bot) return; // человек надевает реликвию сам: она ждёт в P.relq сколько угодно ходов (решение от 19.12.2026)
  for (const x of (P.relq || []).slice()) { const m = relicHost(P, x); if (m) { P.relq.splice(P.relq.indexOf(x), 1); attachRelic(G, P, m, x); } }
}
// выбор: i — номер варианта, −1 — пропустить (только Дар)
function takeChoice(G, P, i) {
  const c = P.choice;
  if (c.k === 'grow') {
    const o = c.opts[i];
    if (!o) return 'Нет такого варианта';
    P.grow = o.id;
    if (pwN(P, 'rostam2') && !P.egg) P.egg = { a: 0, h: 0, n: 0, at: G.round + EGG_NEXT };
    if (P.used && o.id === 'twice') P.used = false;
    if (typeof __bal !== 'undefined' && __bal.grow) __bal.grow(G, P, o.id);
    fxLog(P, { s: 'hero', k: 'grow2', id: o.id });
    nextChoice(P);
    return '';
  }
  if (c.k === 'guest') {
    if (i === -1) { nextChoice(P); return ''; }
    const why = dealWhy(G, P, c.id, i);
    if (why) return why;
    const d = GUEST[c.id].deals[i], R = recruitCtx(G, P, 'guest');
    P.gold -= d.cost;
    nextChoice(P);
    if (typeof __bal !== 'undefined' && __bal.guest) __bal.guest(G, P, c.id, i);
    if (d.hp) R.bleed(d.hp);
    d.run(R, P, G);
    checkTriple(G, P);
    return '';
  }
  if (c.k === 'relic') {
    const id = c.opts[i];
    if (!id) return 'Нет такого варианта';
    (P.relq = P.relq || []).push({ id, lv: c.lv });
    if (typeof __bal !== 'undefined' && __bal.relic) __bal.relic(G, P, id, c.lv);
    nextChoice(P);
    return '';
  }
  if (c.k === 'quest') {
    const o = c.opts[i];
    if (!o) return 'Нет такого варианта';
    P.quest = { id: o.id, n: 0, need: o.n, r: o.r, done: 0 };
    if (o.d) P.quest.d = o.d;
    if (o.g) P.quest.g = o.g;
    // задачи-состояния: может быть, уже сделано (уровень таверны)
    if (QUEST[o.id].ev === 'tier') questEv(G, P, 'tier', P.tier);
    nextChoice(P);
    return '';
  }
  if (i === -1) { nextChoice(P); return ''; }
  const o = c.opts[i];
  if (!o) return 'Нет такого варианта';
  if (P.gold < o.cost) return 'Не хватает золота';
  P.gold -= o.cost;
  nextChoice(P);
  grantPerk(G, P, o.id, 'boon');
  return '';
}
// выбор не сделан, а ход закончился: задача, реликвия и рост героя — первый вариант, Дар и гость — отказ
function autoChoice(G, P) { for (let g = 0; P.choice && g < 9; g++) takeChoice(G, P, P.choice.k === 'boon' || P.choice.k === 'guest' ? -1 : 0); }
// для боя: что дают Дары в начале боя и Посмертиям
// lastP — Клятва мести, lastX — Зал героев, sum, raise — Некрополь, beast — Лунная кровь, rec — Недра, amb — Тайная тропа,
// ambB — Лесное братство, leech — Вечная ночь, slay — Боевой клич, first — Право первого удара, res — Последний резерв, soc — Королевские трубы, mem — Память клинка
function perkSide(G, P) {
  const sh = perkN(P, 'p_shield') + 2 * perkN(P, 'g_shield') + 8 * perkN(P, 'l_shield');
  const dr = perkN(P, 'g_dr');
  const o = sh || dr ? { sh, a: 0, h: 0, dr } : null;
  const ex = { lastP: perkN(P, 'f_no1'), lastX: perkN(P, 'f_no2'), sum: perkN(P, 'f_jp2'), raise: perkN(P, 'f_jp2'), beast: perkN(P, 'f2_in2'), rec: perkN(P, 'f2_cn2'), amb: perkN(P, 'f4_rb1'), ambB: perkN(P, 'f4_rb2'), leech: perkN(P, 'f4_va2'),
    trek: LOOT_IDS.some((id) => perkN(P, id)) ? 1 : 0, twin: perkN(P, 'l_twin'), king: perkN(P, 'l_king'), blood: perkN(P, 'l_blood'), moonA: perkN(P, 'l_moon'), storm: perkN(P, 'l_storm'), phx: perkN(P, 'l_phoenix'), firstA: perkN(P, 'l_first'),
    slay: perkN(P, 'p_war'), first: perkN(P, 'p_first'), res: perkN(P, 'p_res'), soc: perkN(P, 'g_soc'), mem: perkN(P, 'g_mem') };
  if (!Object.values(ex).some(Boolean)) return o;
  const out = o || { sh: 0, a: 0, h: 0, dr: 0 };
  for (const k of Object.keys(ex)) if (ex[k]) out[k] = ex[k];
  return out;
}
// кто может выйти из Засады: с этим свойством; у Рейнара — все Разбойники в руке
function ambHand(G, P) {
  const all = pwN(P, 'reynar');
  return P.hand.filter((m) => !m.sp && (isAmb(m) || (all && isTribe(m, 'rb'))));
}
// сторона игрока для боя (она же — для пробных боёв ботов и для призрака)
const fightSide = (G, P) => ({ board: P.board, hand: ambHand(G, P), grave: P.grave || [], moon: isMoon(G, P), tier: P.tier, hero: P.hero, pws: pwsOf(P), perk: perkSide(G, P), casts: P.casts || 0, nf: P.nf,
  miss: Math.max(0, RULES.hp - P.hp), max: boardMax(P), res: perkN(P, 'p_res') ? strongest(P.hand.filter((m) => !ambHand(G, P).includes(m)).concat({ u: 900000 + P.pid, id: 'tk_militia', atk: 3 * P.tier, hp: 3 * P.tier, kw: {} })) : null });
// знамения, которые действуют в бою (у обеих сторон одинаковые)
const omenFight = (G) => (G && (G.omen || G.omen2) ? [G.omen, G.omen2].filter((id) => id && OMEN[id] && OMEN[id].fight ) : []);
// что случилось в бою по журналу: сколько погибло, сколько из них с Посмертием, сколько возродилось, сколько призвано — по сторонам
function fightStats(log) {
  const side = {}, st = { die: [0, 0], dr: [0, 0], reb: [0, 0], sum: [0, 0], last: [0, 0], amb: [0, 0], raise: [0, 0], turn: [0, 0], leech: [0, 0] };
  for (const e of log) {
    if (e.e === 'init') e.b.forEach((b, s) => { for (const m of b) side[m.u] = s; });
    else if (e.e === 'sum') { side[e.m.u] = e.s; if (e.reborn) st.reb[e.s]++; else if (e.amb) { if (!e.res) st.amb[e.s]++; } else { st.sum[e.s]++; if (e.m.und) st.raise[e.s]++; } }
    else if (e.e === 'die' && side[e.u] != null) st.die[side[e.u]]++;
    else if (e.e === 'dr') st.dr[e.s]++;
    else if (e.e === 'zap' && e.k === 'last') st.last[e.s]++;
    else if (e.e === 'beast') st.turn[side[e.u]]++;
    else if (e.e === 'heal' && e.lc) st.leech[side[e.u]] += e.n;
  }
  return st;
}

function startRound(G) {
  G.round++;
  G.phase = 'recruit';
  if (G.round === 1 && !G.trek) for (const P of G.players) P.armor = (HERO[P.hero] && HERO[P.hero].armor) || 0;
  if (G.round === 1 && G.omen) for (const P of G.players) {
    const o = OMEN[G.omen];
    if (o.perk) P.perks = (P.perks || []).concat([o.perk]);
    if (G.omen === 'o_head') P.tier = 2;
    if (G.omen === 'o_iron') P.armor = (P.armor || 0) + 10;
  }
  // второе знамение на 8-м ходу — тоже для всех до конца партии
  if (G.omen && !G.omen2 && G.round === OMEN2_ROUND) {
    // знамение с Даром, который у кого-то уже есть и вдвое не действует, не выпадает
    const dup = OMEN_LIST.filter((o) => o.perk && PERK[o.perk].one && aliveP(G).some((P) => !perkOk(G, P, o.perk, true))).map((o) => o.id);
    const o2 = OMEN[omenDraw(gameRng(G), G.tribes, [G.omen].concat(OMEN2_NO, dup))];
    if (o2) { G.omen2 = o2.id; if (o2.perk) for (const P of aliveP(G)) P.perks = (P.perks || []).concat([o2.perk]); }
  }
  // гость таверны — один на всех; прежние не повторяются, пока есть новые
  G.guest = null;
  if (guestTurn(G)) {
    const was = G.guests || [], all = GUEST_LIST.filter((x) => !x.tr || x.tr.some((t) => G.tribes.includes(t))), l = all.filter((x) => !was.includes(x.id));
    // у каждого хотя бы одно предложение должно быть выполнимо (золото не в счёт)
    const fits = (x) => aliveP(G).every((P) => !P.board.length || x.deals.some((d) => !d.why || !d.why(G, P))), l2 = l.filter(fits), a2 = all.filter(fits);
    G.guest = gameRng(G).pick(l2.length ? l2 : a2.length ? a2 : l.length ? l : all).id;
    G.guests = was.concat(G.guest);
  }
  for (const P of aliveP(G)) {
    if (P.foe) { P.ready = true; continue; } // противник в Походе: отряд уже готов, таверны у него нет
    P.tmax = maxTier(G, P);
    P.maxGold = RULES.goldAt(G.round) + perkN(P, 'p_gold') + 2 * perkN(P, 'g_gold') + 5 * perkN(P, 'l_mint');
    P.gold = P.maxGold;
    if (G.round > 1) P.upDisc += omenOn(G, 'o_builders') ? 2 : 1;
    P.nf = null; // заклинания «в этом бою» — только на один бой
    P.used = false; P.usedN = 0; P.sold = 0; P.ready = false; P.flash = [];
    P.fxl = (P.fxl || []).filter((x) => x.k === 'quest' || x.k === 'perk'); // Подвиг, выполненный в бою: покажем в начале хода
    P.pot2 = omenOn(G, 'o_cauldron') ? 1 : 0; P.ownB = [];
    P.cheap = omenOn(G, 'o_fair') ? 1 : 0; P.bought = 0; P.buys = 0; P.odd = G.round % 2;
    P.lastCry = null; P.late = false; P.cries = 0;
    P.spFree = perkN(P, 'p_spfree') ? 1 : 0;
    P.sacT = 0; P.castN = 0; P.mirN = 0; P.bn = 0; // счётчики сил героев за ход
    if (P.bank) { P.gold += P.bank; fxLog(P, { s: null, k: 'gold', n: P.bank }); P.bank = 0; }
    P.freeRef = pwN(P, 'odin') + (pwN(P, 'hermes') > 1 ? 1 : 0) + perkN(P, 'p_roll') + 3 * perkN(P, 'g_roll');
    for (const m of P.board) P.freeRef += relLv(m, 'r_lantern');
    moonSet(G, P);
    if (P.frozen) { rollShop(G, P, false); heroHook(G, P, 'cold'); } else rollShop(G, P, true);
    const ms = moreFrom(G, P.board, 'ne_dawn') + (omenOn(G, 'o_bells') ? 1 : 0);
    for (const m of P.board.slice()) runFxN(G, P, m, 'sot', ms, undefined, () => P.board.includes(m));
    purseGold(G, P); // вещь «Кошель»
    perkFx(G, P, 'sot');
    { const n = perkN(P, 'p_bless') * P.tier; if (n && P.board.length) recruitCtx(G, P, 'hero').buff(P.board[0], n, n); }
    // Дар «Знамя войны»: победили в прошлом бою — все растут, и тем больше, чем длиннее серия
    { const n = P.won ? perkN(P, 'g_war') * (P.streak || 1) : 0; if (n) for (const m of P.board) recruitCtx(G, P, 'hero').buff(m, n, n); }
    payCards(G, P);
    if (omenOn(G, 'o_mirror') && [6, 11].includes(G.round)) { const m = strongest(P.board.filter((x) => inPool(x.id))); if (m) oweCard(G, P, { id: m.id }); }
    if (omenOn(G, 'o_auction') && [5, 8, 11].includes(G.round)) { const m = gameRng(G).pick(P.shop.filter((x) => !x.sp && !x.g)); if (m) gild(G, P, m); }
    // знамения фракций
    if (omenOn(G, 'o_stars')) { const H = recruitCtx(G, P, 'hero'); H.scroll(H.rand(P.board.filter((m) => isTribe(m, 'ce') && (m.sc || []).length < SCROLL_MAX))); }
    if (omenOn(G, 'o_crafts') && [3, 6, 9, 12].includes(G.round)) recruitCtx(G, P, 'hero').discover({ sp: 'item' });
    if (omenOn(G, 'o_hunger')) recruitCtx(G, P, 'hero').consume(strongest(P.board.filter(isTr('pe'))));
    if (omenOn(G, 'o_gifts') && [5, 8, 11].includes(G.round)) recruitCtx(G, P, 'hero').discover({ tier: P.tier });
    // силы героев в начале хода, реликвия «Рог изобилия»
    {
      // n — сила действует (1) или усилена ростом героя (2)
      const H = recruitCtx(G, P, 'hero'), on = (k, f) => { const n = pwN(P, k); if (n) f(n); };
      on('thoth2', (n) => { if (G.round % (n > 1 ? 3 : 5) === 0) H.discover({ tier: P.tier }); });
      on('matias2', (n) => { if (G.round % 3 === 0) for (let j = 0; j < n; j++) H.forgeRand(); });
      on('konrad2', (n) => { if (G.round % (4 / n) === 0) { H.forgeRand(); H.forgeRand(); } });
      for (const m of P.board) for (let k = hasRel(m, 'r_mark').length; k > 0; k--) recruitCtx(G, P, m.u).scroll(m); // «Закладка чародея»
      for (const m of P.board) { const g = hasRel(m, 'r_horn').reduce((t, x) => t + x.lv, 0); if (g) recruitCtx(G, P, m.u).gold(g); }
    }
    heroHook(G, P, 'sot');
    P.frozen = false;
    checkTriple(G, P);
    brewAll(G, P);
    if (G.mods && G.mods.q && G.round === 3) offerQuests(G, P);
    if (G.mods && G.mods.h && G.round === GROW_ROUND) offerGrow(G, P);
    if (G.mods && G.mods.b && (G.round === 6 || G.round === 9)) offerBoons(G, P, G.round === 6 ? 1 : 2);
    if (G.guest) offerGuest(G, P);
    if (G.mods && G.mods.r && RELIC_ROUNDS.includes(G.round)) offerRelics(G, P, RELIC_ROUNDS.indexOf(G.round) + 1);
  }
  G.pairs = makePairs(G);
  for (const P of aliveP(G)) if (P.bot && !P.foe) { botTurn(G, P); P.ready = true; }
}

// пары на бой: стараемся не сводить с тем же соперником, что в прошлый раз
function makePairs(G) {
  if (G.trek) return [[0, 1]];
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

// выбор в Раскопках: выбранное — в руку (рука полна — ждёт места), остальные — в пул; дальше — очередь
function takeDisc(G, P, m) {
  for (const x of P.disc) if (x !== m) poolReturn(G, x);
  P.disc = null; P.discT = null;
  if (m.gv) { delete m.gv; const i = (P.grave || []).indexOf(m.id); if (i >= 0) P.grave.splice(i, 1); }
  if (typeof __bal !== 'undefined' && !m.sp) __bal.buy(G, P, m.id, 1);
  if (inHand(P, m)) checkTriple(G, P);
  while (!P.disc && P.discQ && P.discQ.length) discover(G, P, P.discQ.shift());
}

// существо выставили: Клич, «после того как вы выставили…»
function playedFx(G, P, m) {
  const c = m;
  const f = CARD[c.id].fx.play;
  if (f) {
    // Мастер на все руки не повторяет сам себя и мимика (иначе навсегда стал бы чужой копией)
    if (c.id !== 'ne_jack' && c.id !== 'rp_mimic') P.lastCry = c.id;
    P.cries = (P.cries || 0) + 1;
    questEv(G, P, 'cryT', P.cries);
    // «ещё раз»: Глашатай, Дар
    const more = moreFrom(G, P.board, 'gr_bard', m) + perkN(P, 'g_cry');
    for (let j = 0; j < 1 + (c.g ? 1 : 0) + more && P.board.includes(m); j++) f(recruitCtx(G, P, m.u), m, 1);
  }
  for (const y of P.board.slice()) if (y !== m && P.board.includes(y)) runFx(G, P, y, 'afterPlay', m);
  // реликвия «Тотем рода»: выставили существо той же фракции — растут оба
  for (const y of P.board.slice()) { const k = y !== m && P.board.includes(m) && relLv(y, 'r_totem'); if (k && tribesOf(CARD[y.id]).some((t) => isTribe(m, t))) { const R = recruitCtx(G, P, y.u); R.buff(y, k, k); R.buff(m, k, k); } }
}

// ---------- действия игрока ----------
function act(G, pid, a) {
  const r = act0(G, pid, a);
  // призванные в таверне жетоны тоже собираются в тройку
  if (r.ok && G.phase === 'recruit') { const P = playerOf(G, pid); if (P && P.alive) { payCards(G, P); checkTriple(G, P); brewAll(G, P); moonSet(G, P); } }
  return r;
}

function act0(G, pid, a) {
  const P = playerOf(G, pid);
  const no = (err) => ({ ok: false, err });
  if (!P) return no('Нет такого игрока');
  if (a.t === 'hero') {
    if (G.phase !== 'heroes' || P.hero) return no('Герой уже выбран');
    if (!P.heroOpts.includes(a.id)) return no('Такого героя не предлагали');
    P.hero = a.id;
    P.pw = a.pw && HERO[a.id].power2 ? 1 : 0;
    if (G.trek) trekBegin(G); else if (G.players.every((p) => p.hero)) startRound(G);
    return { ok: true };
  }
  if (a.t === 'trek') { const err = trekAct(G, P, a); return err ? no(err) : { ok: true }; } // карта Похода — 21-trek
  if (G.phase !== 'recruit') return no('Сейчас не время найма');
  if (!P.alive) return no('Вы выбыли');
  if (a.t === 'unready') { P.ready = false; return { ok: true }; }
  if (P.ready) return no('Вы уже готовы к бою');
  if (P.disc && a.t !== 'pick') return no('Сначала выберите существо');
  if (a.t === 'relic') {
    if (!P.relq || !P.relq.length) return no('Реликвии нет');
    const m = P.board.find((x) => x.u === a.u);
    if (!m) return no('Реликвию надевают на существо на столе');
    if (!relicFits(P.relq[0].id, m)) return no(`Эту реликвию носят только существа ${TRIBES[RELIC[P.relq[0].id].tr].of}`);
    P.flash = []; P.fxl = [];
    attachRelic(G, P, m, P.relq.shift());
    return { ok: true };
  }
  if (a.t === 'choose') {
    if (!P.choice) return no('Выбирать нечего');
    P.flash = []; P.fxl = [];
    const why = takeChoice(G, P, a.i | 0);
    return why ? no(why) : { ok: true };
  }
  P.flash = []; P.fxl = [];
  const find = (list, u) => list.findIndex((m) => m.u === u);

  switch (a.t) {
    case 'buy': {
      const i = find(P.shop, a.u);
      if (i < 0) return no('Этого существа уже нет в витрине');
      const cost = buyCost(P, P.shop[i], G);
      if (buysLeft(G, P) <= 0) return no(`Покупки на этот ход кончились (${buyMax(G)})`);
      if (P.gold < cost) return no('Не хватает золота');
      const blood = bloodOf(P.shop[i], P);
      if (blood && P.hp <= blood) return no('Здоровья слишком мало');
      if (P.shop[i].sp) {
        // заклинание — в руку; at/cast — купить и сразу применить (перетащили на стол)
        if (P.hand.length >= RULES.maxHand) return no('Рука полна');
        const m = P.shop.splice(i, 1)[0];
        P.gold -= cost; P.buys = (P.buys || 0) + 1; P.spFree = 0;
        P.hand.push(m);
        if (typeof __bal !== 'undefined') __bal.buy(G, P, m.id, 0);
        if (a.at != null || a.cast) { const r = act(G, pid, { t: 'play', u: m.u, tg: a.tg }); if (!r.ok) P.flash = [m.u]; return { ok: true, why: r.ok ? '' : r.why }; }
        P.flash.push(m.u);
        return { ok: true };
      }
      if (P.hand.length >= RULES.maxHand) return no('Рука полна');
      const m = P.shop.splice(i, 1)[0];
      P.gold -= cost; P.buys = (P.buys || 0) + 1;
      for (const t of ownOmen(G)) if (cardIs(CARD[m.id], t) && !P.ownB.includes(t)) P.ownB.push(t);
      if (!blood) { P.cheap = 0; P.bought = (P.bought || 0) + 1; } else if (!CARD[m.id].blood) P.bn = 0;
      P.hand.push(m);
      if (typeof __bal !== 'undefined') __bal.buy(G, P, m.id, 0);
      questEv(G, P, 'buy');
      if (blood) recruitCtx(G, P, m.u).bleed(blood);
      heroHook(G, P, 'buy', m);
      checkTriple(G, P);
      // купить и сразу выставить или слить (перетащили из витрины на стол)
      if (a.onto != null && P.hand.includes(m) && CARD[m.id].merge) return act(G, pid, { t: 'play', u: m.u, onto: a.onto });
      if (a.at != null && P.hand.includes(m) && hasRoom(P.board, boardMax(P))) return act(G, pid, { t: 'play', u: m.u, at: a.at });
      return { ok: true };
    }
    case 'sell': {
      const i = find(P.board, a.u);
      if (i < 0) return no('Нет такого существа на столе');
      const m = P.board.splice(i, 1)[0];
      // Весы торговца и «Щедрый скупщик»: +1 только у первых двух продаж за ход (19.12.2026: иначе «купил — продал» давало золото без конца)
      P.gold += sellGold(G, P);
      questEv(G, P, 'sell');
      P.sold++;
      questEv(G, P, 'sellT', P.sold);
      P.lastSold = CARD[m.id].token ? P.lastSold : m.id;
      runFx(G, P, m, 'sell');
      P.selling = {}; // продажа, а не жертва: Старьёвщик возвращает вещи (сами вещи — один раз, сколько бы Старьёвщиков ни было)
      afterGone(G, P, m);
      delete P.selling;
      // реликвия «Кошель мародёра»
      for (const x of P.board) { const k = relLv(x, 'r_loot'); if (k) { const R = recruitCtx(G, P, x.u); for (const w of Object.keys(m.kw)) if (m.kw[w] && !KW_BODY.includes(w)) R.give(x, w); R.buff(x, k, k); } }
      // Дар «Наследство»: всё, что сверх карты, — крайнему левому
      if (perkN(P, 'g_will') && P.board.length) {
        const c = CARD[m.id], k = m.g ? 2 : 1, a = Math.max(0, m.atk - k * c.atk), h = Math.max(0, m.hp - k * c.hp);
        if (a || h) recruitCtx(G, P, 'hero').buff(P.board[0], a, h);
      }
      heroHook(G, P, 'sold', m);
      poolReturn(G, m);
      return { ok: true };
    }
    case 'play': {
      const i = find(P.hand, a.u);
      if (i < 0) return no('Нет такого существа в руке');
      const m0 = P.hand[i];
      // заклинание из руки: условие проверяем без него самого в руке (Раскопкам нужно место)
      if (m0.sp && SPELL[m0.id].item) {
        // вещь: надевается на выбранное существо (без выбора — на самое сильное)
        if (!P.board.length) return no('Вещь надевают на существо на столе');
        let t = a.tg != null ? P.board.find((x) => x.u === a.tg) : null;
        if (a.tg != null && !t) return no('Нет такого существа на столе');
        if (!t) t = P.board.reduce((b, x) => (x.atk + x.hp > b.atk + b.hp ? x : b));
        P.hand.splice(i, 1);
        equipItem(G, P, t, m0.id, m0.u, false, m0.worn);
        return { ok: true };
      }
      if (m0.sp && SPELL[m0.id].potion) {
        // зелье: пьёт выбранное существо Ковена (без выбора — самое сильное)
        const own = P.board.filter((x) => isTribe(x, 'az'));
        if (!own.length) return no(SPELL[m0.id].tgWhy);
        const t = a.tg != null ? P.board.find((x) => x.u === a.tg) : strongest(own);
        if (!t) return no('Нет такого существа на столе');
        if (!own.includes(t)) return no(SPELL[m0.id].tgWhy);
        P.hand.splice(i, 1);
        drinkPotion(G, P, m0, t);
        return { ok: true };
      }
      if (m0.sp) {
        const sp = SPELL[m0.id];
        P.hand.splice(i, 1);
        const why = sp.can ? sp.can(P) : '';
        if (why) { P.hand.splice(i, 0, m0); return no(why); }
        // на выбранное существо: цель должна подходить; без цели — случайная подходящая
        let tg = null;
        if (sp.tg && a.tg != null) {
          const t = P.board.find((x) => x.u === a.tg);
          if (!t || !sp.tg(P, t)) { P.hand.splice(i, 0, m0); return no(t ? 'Это существо не подходит' : 'Нет такого существа на столе'); }
          tg = t.u;
        }
        fxLog(P, { s: m0.u, k: 'spell', id: m0.id });
        castSpell(G, P, m0.id, m0.u, tg);
        return { ok: true };
      }
      // Слияние: существо уходит в другое существо на столе — место не нужно
      if (a.onto != null) {
        if (!CARD[m0.id].merge) return no('Это существо не умеет сливаться');
        const host = P.board.find((x) => x.u === a.onto);
        if (!host) return no('Нет такого существа на столе');
        if (!mergeFits(m0, host)) return no('Слиться можно только с существом своей фракции');
        const m = P.hand.splice(i, 1)[0];
        host.atk += m.atk; host.hp += m.hp;
        for (const k of Object.keys(m.kw)) if (!KW_BODY.includes(k) && kwOk(host, k)) host.kw[k] = 1;
        const dr = (m.dr || []).slice();
        if (CARD[m.id].mdr) for (let j = 0; j < (m.g ? 2 : 1); j++) dr.push(CARD[m.id].mdr);
        host.dr = (host.dr || []).concat(dr);
        host.mg = (host.mg || []).concat([{ id: m.id, g: m.g }], m.mg || []);
        if (m.rel && m.rel.length) host.rel = (host.rel || []).concat(m.rel);
        if (m.eq && m.eq.length) { host.eq = (host.eq || []).concat(m.eq); fuseItems(host); }
        if (!P.flash.includes(host.u)) P.flash.push(host.u);
        fxLog(P, { s: m.u, t: host.u, k: 'merge', a: m.atk, h: m.hp, kw: Object.keys(m.kw)[0] || null });
        questEv(G, P, 'play');
        for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'afterPlay', m);
        if (m.g) discover(G, P, { tier: nextTier(G, P), why: 'gold' });
        return { ok: true };
      }
      if (!hasRoom(P.board, boardMax(P))) return no('На столе нет места');
      const m = P.hand.splice(i, 1)[0];
      const at = Math.max(0, Math.min(P.board.length, a.at == null ? P.board.length : a.at | 0));
      P.board.splice(at, 0, m);
      P.flash.push(m.u);
      const gold = m.g;
      questEv(G, P, 'play');
      playedFx(G, P, m);
      if (gold) discover(G, P, { tier: nextTier(G, P), why: 'gold' });
      return { ok: true };
    }
    case 'pick': {
      if (!P.disc) return no('Выбирать нечего');
      const m = P.disc.find((x) => x.u === a.u);
      if (!m) return no('Нет такого варианта');
      takeDisc(G, P, m);
      return { ok: true };
    }
    case 'move': {
      // переставить на столе или в руке: порядок в руке важен для Засады
      const row = find(P.board, a.u) >= 0 ? P.board : P.hand, i = find(row, a.u);
      if (i < 0) return no('Нет такого существа');
      const m = row.splice(i, 1)[0];
      const at = Math.max(0, Math.min(row.length, a.at | 0));
      row.splice(at, 0, m);
      return { ok: true };
    }
    case 'roll': {
      const c = rollCost(P);
      if (P.gold < c) return no('Не хватает золота');
      P.gold -= c;
      if (P.freeRef > 0) { P.freeRef--; fxLog(P, { s: 'hero', k: 'free' }); }
      rollShop(G, P, true);
      P.frozen = false;
      questEv(G, P, 'roll');
      for (const x of P.board.slice()) runFx(G, P, x, 'roll');
      return { ok: true };
    }
    case 'freeze': { P.frozen = !P.frozen; return { ok: true }; }
    case 'up': {
      const lock = upLock(G, P);
      if (lock) return no(lock);
      const c = upCost(P, G);
      if (P.gold < c) return no('Не хватает золота');
      P.gold -= c;
      tierUp(G, P, P.tier + 1);
      return { ok: true };
    }
    case 'power': {
      const ps = powerState(G, P);
      if (!ps.active) return no('У этого героя сила действует сама');
      if (!ps.can) return no(ps.why);
      P.gold -= ps.cost; P.usedN = (P.usedN || 0) + 1; P.used = P.usedN >= (P.grow === 'twice' ? 2 : 1);
      const R = recruitCtx(G, P, 'hero');
      const k = activePower(P).k;
      const best = (l, f) => l.reduce((b, x) => (b && f(b) >= f(x) ? b : x), null);
      if (HERO_USE[k]) HERO_USE[k].run(R, P, G);
      else if (k === 'xochiquetzal') { if (R.sacrifice(P.board[0])) R.gold(3); }
      else if (k === 'freya') R.bank(3);
      else if (k === 'rostam') R.consume(P.board.find((m) => isTribe(m, 'pe')), 'best');
      else if (k === 'scheherazade') {
        const id = P.shop.length >= SHOP_MAX ? null : poolDraw(G, P.tier, 1, P.tier)[0] || poolDraw(G, P.tier, 1)[0];
        if (id) { const m = mkMinion(G, id, 0); P.shop.splice(P.shop.filter((x) => !x.sp).length, 0, m); P.flash.push(m.u); fxLog(P, { s: 'hero', t: m.u, k: 'card' }); }
      }
      else if (k === 'odin2') R.discover({ tier: nextTier(G, P) });
      else if (k === 'izanami2') R.addDr(P.board[0], 'hito2');
      else if (k === 'tonatiuh2') { if (R.bleed(1)) R.gold(1); }
      else if (k === 'selina2') R.giveSpell();
      else if (k === 'frederika2') R.forge('it_amulet');
      else if (k === 'gretta2') {
        const m = mkMinion(G, P.lastSold, 0);
        G.pool[P.lastSold] = (G.pool[P.lastSold] || 0) - 1; P.lastSold = null;
        P.hand.push(m); P.flash.push(m.u); fxLog(P, { s: 'hero', t: m.u, k: 'card' });
        checkTriple(G, P);
      }
      else if (k === 'jadwiga') {
        const old = P.board[0], id = poolDraw(G, 7, 1, Math.min(maxTier(G, P), CARD[old.id].tier + 1))[0];
        if (id && R.sacrifice(old)) { const m = mkMinion(G, id, 0); if (hasRoom(P.board, boardMax(P))) P.board.unshift(m); else P.hand.push(m); P.flash.push(m.u); fxLog(P, { s: 'hero', t: m.u, k: 'sum', id }); checkTriple(G, P); }
      }
      else if (k === 'dagda2') R.castRandom();
      else if (k === 'maui') {
        const t = best(P.shop.filter((x) => !x.sp), (x) => x.atk);
        P.shop.splice(P.shop.indexOf(t), 1); P.hand.push(t); P.flash.push(t.u);
        fxLog(P, { s: 'hero', t: t.u, k: 'card' });
        checkTriple(G, P);
      }
      else if (k === 'hilda') giveOr(R, P.board.filter((m) => isTribe(m, 'cn')), 'stone', 2, 3);
      else if (k === 'rowena') { const t = R.summon('tk_wolfpet', 0); if (t && P.tier > 1) R.buff(t, P.tier - 1, P.tier - 1); }
      else if (k === 'konrad') R.forgeRand();
      else if (k === 'marika') { const t = R.toHand('tk_thug'); if (t && P.tier > 1) R.buff(t, P.tier - 1, P.tier - 1); }
      // рост героя «Пример для всех»
      if (P.grow === 'gift' && P.board.length) R.buff(R.rand(P.board), 2, 2);
      return { ok: true };
    }
    case 'ready': { autoChoice(G, P); autoRelics(G, P); P.ready = true; return { ok: true }; }
  }
  return no('Неизвестное действие');
}

const allReady = (G) => G.phase === 'recruit' && aliveP(G).every((p) => p.ready);

// ---------- конец хода: бои и выбывание ----------
function resolveRound(G) {
  if (G.phase !== 'recruit') return;
  const r = gameRng(G);
  for (const P of aliveP(G)) {
    if (P.foe) continue;
    for (let guard = 0; P.disc && guard < 20; guard++) takeDisc(G, P, P.disc[0]);
    autoChoice(G, P);
    P.flash = []; P.fxl = []; P.late = true;
    autoRelics(G, P);
    // «В конце хода»: запоминаем стол до и что сделало каждое существо — экран покажет это перед боем
    const before = clone(P.board);
    const me = moreFrom(G, P.board, 'ne_dusk') + (omenOn(G, 'o_bells') ? 1 : 0);
    for (const m of P.board.slice()) runFxN(G, P, m, 'eot', me, undefined, () => P.board.includes(m));
    perkFx(G, P, 'eot');
    for (const m of P.hand.slice()) if (!m.sp) runFx(G, P, m, 'hand');
    if (perkN(P, 'g_eot')) for (const m of P.board) recruitCtx(G, P, 'hero').buff(m, perkN(P, 'g_eot'), perkN(P, 'g_eot'));
    {
      heroHook(G, P, 'eot');
      // реликвии «Драконья чешуя» и «Кольцо роста»
      for (const m of P.board) for (let k = hasRel(m, 'r_scale').length; k > 0; k--) recruitCtx(G, P, m.u).consume(m);
      for (const m of P.board) { const g = hasRel(m, 'r_ring').reduce((t, x) => t + x.lv, 0); if (g) { const n = g * (P.won ? 2 : 1); recruitCtx(G, P, m.u).buff(m, n, n); } }
    }
    if (P.quest && QUEST[P.quest.id].ev === 'tribe') { const cnt = {}; for (const m of P.board) for (const t of tribesOf(CARD[m.id])) if (t !== 'ne') cnt[t] = (cnt[t] || 0) + 1; questEv(G, P, 'tribe', Math.max(0, ...Object.values(cnt))); }
    // задачи «закончите ход с…»
    if (P.quest && !P.quest.done) {
      const ev = QUEST[P.quest.id].ev;
      const st = { full: P.board.length, big: Math.max(0, ...P.board.map((m) => Math.min(m.atk, m.hp))), power: sum(P.board, (m) => m.atk), stone: P.board.filter((m) => m.kw.stone).length,
        hold: P.hand.length, titan: Math.max(0, ...P.board.map((m) => m.atk)), mix: Object.keys(tribeCount(P)).length, kws: new Set([].concat(...P.board.map(kwList))).size, zero: P.gold ? 0 : 1 };
      if (st[ev]) questEv(G, P, ev, st[ev]);
    }
    // Раскопки из «В конце хода» не ждут: берётся первое
    for (let guard = 0; P.disc && guard < 20; guard++) takeDisc(G, P, P.disc[0]);
    const rest = P.gold;
    // неистраченное золото — на следующий ход, один раз, сколько бы ни было причин: Хранитель казны, «Глиняная копилка», сундук Торвальда
    // (золотой Хранитель добавляет ещё 3, сундук — ещё 1, усиленный — ещё 3)
    { const tr = P.board.filter((m) => m.id === 'mg_treasurer').sort((x, y) => y.g - x.g)[0], chest = pwN(P, 'torvald2');
      const keep = (s, n) => { if (n > 0) { P.bank = (P.bank || 0) + n; fxLog(P, { s, k: 'bank', n }); } };
      if (tr) keep(tr.u, rest + (tr.g ? 3 : 0)); else if (chest || perkN(P, 'p_save')) keep('hero', rest);
      if (chest) keep('hero', chest > 1 ? 3 : 1); }
    P.eot = P.fxl.length ? { round: G.round, board: before, log: P.fxl } : null;
    P.fxl = [];
  }
  const om = omenFight(G);
  const side = (P) => { const S = fightSide(G, P); P.missF = S.miss; return Object.assign(S, { om, round: G.round }); };
  G.fights = [];
  // ограничение урона за бой: 5 / 10 / 15 по ходам, пока живых больше четырёх; броня принимает урон первой
  const cap = !omenOn(G, 'o_blood') && (G.trek || aliveP(G).length > RULES.capTop) ? RULES.cap(G.round) : Infinity;
  const hurt = (P, d) => {
    { const k = 2 * perkN(P, 'p_wall'); if (k && d > 0) d = Math.max(1, d - k); } // Дар «Подъёмный мост»
    const a = Math.min(P.armor || 0, d);
    P.armor = (P.armor || 0) - a; P.hp -= d - a;
    // Лукреция: погибающий герой остаётся с 5 здоровья
    if (P.hp <= 0 && (P.saves || 0) < pwN(P, 'lucrezia')) { P.hp = 5; P.saves = (P.saves || 0) + 1; return true; }
    return false;
  };
  for (const [a, b] of G.pairs) {
    const A = playerOf(G, a);
    let Bs, B = null;
    if (b === -1) {
      if (G.ghost) Bs = Object.assign({}, G.ghost, { om, round: G.round });
      else { const o = r.pick(aliveP(G).filter((p) => p.pid !== a)); Bs = o ? Object.assign(side(o), { board: clone(o.board) }) : { board: [], tier: 1, hero: null }; }
    } else B = playerOf(G, b);
    const res = runCombat(side(A), B ? side(B) : Bs, r.int(4294967296));
    // «Перемирие»: урон вдвое меньше, с округлением вверх
    const dmg0 = omenOn(G, 'o_truce') && res.dmg > 0 ? Math.max(1, res.dmg - 2) : res.dmg;
    const dmg1 = Math.min(dmg0, cap);
    // Страж Подгорья (7-й уровень): проигравший с ним на столе получает вдвое меньше
    const LP = res.w === 0 ? B : res.w === 1 ? A : null;
    const ward = LP ? LP.board.filter((m) => m.id === 'dw_warden') : [], dmg = ward.length ? Math.ceil(dmg1 / (ward.some((m) => m.g) ? 4 : 2)) : dmg1;
    const pre = { [a]: [A.hp, A.armor || 0] };
    if (B) pre[b] = [B.hp, B.armor || 0];
    const f = { round: G.round, a, b, w: res.w, dmg, full: dmg0 > dmg1 ? dmg0 : 0, pre, log: res.log, ghost: b === -1 ? (G.ghost ? { name: G.ghost.name, hero: G.ghost.hero, pw: G.ghost.pw } : { name: 'Отражение', hero: null }) : null };
    // здоровье, которое герой восстановил в бою, — до урона за бой
    [[A, 0], [B, 1]].forEach(([X, s]) => { if (X && res.heal[s]) { X.hp = Math.min(RULES.hp, X.hp + res.heal[s]); (f.heal = f.heal || [0, 0])[s] = res.heal[s]; } });
    G.fights.push(f);
    const fi = { round: G.round, i: G.fights.length - 1 };
    A.fight = fi; A.hist.push(b);
    if (B) { B.fight = fi; B.hist.push(a); }
    const saved = (P, s) => { if (hurt(P, dmg)) f.saved = s; };
    if (res.w === 0) { if (B) { saved(B, 1); B.losses++; } A.wins++; questEv(G, A, 'win'); }
    else if (res.w === 1) { saved(A, 0); A.losses++; if (B) { B.wins++; questEv(G, B, 'win'); } }
    // затянувшаяся партия: с RULES.drawFrom-го хода ничья бьёт по обоим героям — иначе две равные силы стояли бы вечно
    if (res.w === -1 && G.round >= RULES.drawFrom) { f.dmg = RULES.drawDmg; hurt(A, f.dmg); if (B) hurt(B, f.dmg); }
    A.won = res.w === 0 ? 1 : 0;
    if (B) B.won = res.w === 1 ? 1 : 0;
    // что бой изменил навсегда, Кладбище, Дракон-скопидом; свитки прочитаны, драконы снова голодны
    [[A, 0], [B, 1]].forEach(([X, s]) => {
      if (!X || !res.perm) return;
      for (const u of Object.keys(res.perm[s])) { const m = X.board.concat(X.hand).find((x) => x.u === +u), d = res.perm[s][u]; if (m) { m.atk = Math.min(STAT_MAX, m.atk + d.a); m.hp = Math.min(STAT_MAX, m.hp + d.h); } }
      X.grave = res.grave[s];
      { const keep = X.board.some((m) => CARD[m.id].keepScroll); for (const m of X.board) { delete m.fed; if (!keep) delete m.sc; } }
      if (X.won) { const hd = moreFrom(G, X.board, 'pe_hoarder'); if (hd) X.bank = (X.bank || 0) + 3 * hd; }
    });
    // задачи по бою, серия побед, «Военная добыча»
    {
      const fs = fightStats(res.log);
      [[A, 0], [B, 1]].forEach(([X, s]) => {
        if (!X) return;
        X.streak = X.won ? (X.streak || 0) + 1 : 0;
        questEv(G, X, 'streak', X.streak);
        if (res.w === 1 - s) questEv(G, X, 'lose');
        if (X.won && fs.die[s] <= 2) questEv(G, X, 'flaw');
        questEv(G, X, 'raise', fs.raise[s]);
        questEv(G, X, 'turn', fs.turn[s]);
        questEv(G, X, 'leech', fs.leech[s]);
        questEv(G, X, 'kill', fs.die[1 - s]);
        if (X.won) {
          questEv(G, X, 'dmg', dmg);
          const foe = s ? A : B;
          if (foe) {
            if (pre[foe.pid][0] > pre[X.pid][0]) questEv(G, X, 'proud');
            const Q = X.quest;
            if (Q && !Q.done && QUEST[Q.id].ev === 'foes') { Q.f = Q.f || []; if (!Q.f.includes(foe.pid)) Q.f.push(foe.pid); questEv(G, X, 'foes', Q.f.length); }
          }
        }
        // реликвия «Счастливая подкова»: носитель дожил до конца боя
        { const alive = (res.left && res.left[s]) || []; for (const m of X.board) { const k = relLv(m, 'r_shoe'); if (k && alive.some((x) => x.u === m.u)) X.bank = (X.bank || 0) + k; } }
        questEv(G, X, 'last', fs.last[s]);
        questEv(G, X, 'amb', fs.amb[s]);
        // грабёж Разбойников, Дар «Сытный ужин»
        if (res.loot[s]) X.bank = (X.bank || 0) + res.loot[s];
        if (X.won && perkN(X, 'f4_va1')) X.hp = Math.min(RULES.hp, X.hp + 3 * perkN(X, 'f4_va1'));
        if (X.won && omenOn(G, 'o_spoils')) X.bank = (X.bank || 0) + 1;
        X.bank = (X.bank || 0) + (X.won ? pwN(X, 'darina') : 0);
        // новые силы: золото после поражения, рост от урона герою, трофеи и память о павших — для витрины следующего хода
        if (res.w === 1 - s) {
          X.bank += 2 * pwN(X, 'lucrezia2');
          const sv = pwN(X, 'severin'), m = X.board[0];
          if (sv && m && dmg > 0) { m.hp += dmg; if (sv > 1) m.atk += dmg; }
        }
        const real = (id) => inPool(id), foe = s ? A.board : B ? B.board : (Bs && Bs.board) || [];
        X.fell = res.fell[s].filter(real).slice(0, 2);
        X.foeB = pwN(X, 'lukan2') ? foe.map((m) => m.id).filter(real) : [];
      });
    }
    G.boards[a] = { round: G.round, tier: A.tier, board: A.board.map(snap) };
    if (B) G.boards[b] = { round: G.round, tier: B.tier, board: B.board.map(snap) };
  }
  if (G.trek) { trekAfter(G); return; } // Поход: награда и карта вместо следующего хода
  // выбывшие: место по оставшемуся здоровью (у кого больше — тот выше)
  const dying = aliveP(G).filter((p) => p.hp <= 0).sort((x, y) => y.hp - x.hp);
  let left = aliveP(G).length;
  const stay = left - dying.length;
  dying.forEach((p, i) => {
    p.alive = false; p.ready = true; p.place = stay + 1 + i;
    // последний бой выбывшего храним отдельно: дальше партию доигрывают без него, и G.fights перезапишется
    if (p.fight && G.fights[p.fight.i]) p.lastFight = G.fights[p.fight.i];
    const waiting = (p.owe || []).filter((x) => x.m).map((x) => x.m);
    p.owe = null;
    for (const m of p.board.concat(p.hand, p.shop, p.disc || [], waiting)) poolReturn(G, m);
    // у призрака остаются его сила героя, Кладбище, счёт заклинаний и Дары (Знамения через Дары тоже)
    G.ghost = Object.assign(fightSide(G, p), { name: p.name, pw: p.pw || 0, board: p.board.map(snap), hand: fightSide(G, p).hand.map(snap), miss: p.missF || 0 });
    p.shop = []; p.hand = []; p.board = []; p.disc = null; p.discQ = [];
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

// счётчик на кнопке силы: сколько уже из скольких (или что внутри Драконьего яйца)
function powCount(G, P) {
  const n = (k) => pwN(P, k), of = (a, b) => `${a}/${b}`, R = Math.max(1, G.round);
  if (tonatN(P)) return of((P.sacN || 0) % tonatN(P), tonatN(P));
  if (selinaN(P)) return of((P.casts || 0) % selinaN(P), selinaN(P));
  if (n('lucrezia')) return of(P.saves || 0, n('lucrezia'));
  if (n('lukan') === 1) return of(R % 2 || 2, 2);
  if (n('hilda2')) return n('hilda2') > 1 ? null : of(P.hb || 0, 2);
  if (n('amaterasu2')) return of((P.mirN || 0) % (4 - n('amaterasu2')), 4 - n('amaterasu2'));
  if (n('frederika')) return of(P.pairs2 || 0, n('frederika'));
  if (P.egg) return P.egg.a + '·' + P.egg.h;
  return null;
}

// что видит игрок pid (по сети уходит именно это: чужие витрины и руки не видны)
function viewFor(G, pid) {
  const P = playerOf(G, pid);
  const ps = P ? powerState(G, P) : { active: false };
  const me = P ? {
    pid: P.pid, name: P.name, hero: P.hero, pw: P.pw || 0, heroOpts: P.heroOpts, hp: P.hp, armor: P.armor || 0, tier: P.tier, gold: P.gold, maxGold: P.maxGold,
    upCost: upCost(P, G), upMax: maxTier(G, P), upLock: upLock(G, P), rollCost: rollCost(P), shop: P.shop, board: P.board, hand: P.hand, frozen: P.frozen, ready: P.ready,
    max: boardMax(P), alive: P.alive, place: P.place, disc: P.disc, discT: P.discT || null, flash: P.flash, fxl: P.fxl || [], eot: P.eot || null, power: ps, bot: P.bot,
    buyCost: buyCost(P), moonEvery: moonEvery(G), casts: P.casts || 0, bank: P.bank || 0, cheap: P.cheap || 0, freeRef: P.freeRef || 0, bought: P.bought || 0,
    buys: P.buys || 0, buyMax: buyMax(G), sold: P.sold || 0,
    spCost: Object.fromEntries(P.shop.filter((m) => m.sp).map((m) => [m.u, buyCost(P, m, G)])),
    perks: P.perks || [], quest: P.quest || null,
    // гость таверны: у каждого предложения — почему его сейчас нельзя принять ('' — можно)
    choice: P.choice && P.choice.k === 'guest' ? Object.assign({}, P.choice, { why: P.choice.opts.map((o, i) => dealWhy(G, P, P.choice.id, i)) }) : P.choice || null, relq: P.relq || [],
    // Котёл (жертвы и сколько нужно), Кладбище, полнолуние
    pot: P.pot || [], potNeed: potOn(P) || (P.pot || []).length ? potNeed(P) : 0, grave: P.grave || [], brewX: P.brewX || 0, nf: P.nf || null, moon: P.moon || 0,
    grow: P.grow || null, bled: P.bled || 0, bn: P.bn || 0,
    minCost: Object.fromEntries(P.shop.filter((m) => !m.sp).map((m) => [m.u, buyCost(P, m, G)])), // цена каждого существа
    egg: P.egg || null, // Драконье яйцо
    owe: (P.owe || []).length, // карты, которые ждут места в руке
    pwc: powCount(G, P), // счёт силы героя: «каждое третье», «каждая четвёртая»
  } : null;
  let f = P && P.fight && G.fights[P.fight.i] && G.fights[P.fight.i].round === P.fight.round ? G.fights[P.fight.i] : null;
  if (!f && P && P.lastFight && P.fight && P.lastFight.round === P.fight.round) f = P.lastFight;
  return {
    v: G.v, round: G.round, phase: G.phase, me, mods: G.mods || null,
    rated: !!G.rated, omen: G.omen || null, omen2: G.omen2 || null, tribes: G.tribes,
    // номер арены боя (44f-arena), у всех игроков один
    ar: G.seed % 420,
    guest: G.guest || null, daily: G.daily || null, trek: G.trek || null,
    opp: P ? nextOpp(G, pid) : null,
    ghost: G.ghost ? { name: G.ghost.name, hero: G.ghost.hero, pw: G.ghost.pw } : null,
    players: G.players.map((p) => ({ pid: p.pid, name: p.name, hero: p.hero, pw: p.pw || 0, hp: p.hp, armor: p.armor || 0, tier: p.tier, alive: p.alive, place: p.place, ready: p.ready, bot: p.bot, rating: p.rating, foe: p.foe || 0, face: p.face || null, style: p.botStyle, wins: p.wins, losses: p.losses, last: p.hist.length ? p.hist[p.hist.length - 1] : null,
      // модуль (видно у соперников по нажатию на героя): Дары и Подвиг; реликвии — на столе в boards
      ...(G.mods ? { grow: p.grow || null, perks: p.perks || [], quest: p.quest ? { id: p.quest.id, n: p.quest.n, need: p.quest.need, r: p.quest.r, done: p.quest.done, d: p.quest.d || 0, g: p.quest.g || 0 } : null } : {}) })),
    boards: G.boards,
    fight: f ? { round: f.round, a: f.a, b: f.b, w: f.w, dmg: f.dmg, full: f.full || 0, pre: f.pre || null, log: f.log, ghost: f.ghost, life: f.life || 0, side: f.a === pid ? 0 : 1, heal: f.heal || null, saved: f.saved == null ? null : f.saved } : null,
  };
}
