// ===================== ПАРТИЯ: таверна, ходы, бои, выбывание =====================
// Состояние партии G — обычный JSON (сохранение на устройстве, передача по сети). Всё меняется только через
// act(G, pid, действие) и resolveRound(G); любое действие проверяется здесь же, поэтому и экран, и боты,
// и гости по сети пользуются одним и тем же.

function gameRng(G) { return rngFrom(G, 'rs'); }

// версия партии: 1 — до новых фракций (продолжается по старым правилам), 2 — сейчас
const GAME_V = 12; // 4 — карты «ещё раз» складываются; 5 — купленное заклинание идёт в руку (15.12.2026); 6 — лимит покупок за ход;
// 7 (17.12.2026) — Шипы, Расщепление, Скрытность, Регенерация, Оборотни и Пираты, вторая сила героя, Реликвии
const gameOk = (G) => !!G && G.v >= 1 && G.v <= GAME_V;
const v7 = (G) => !G || G.v >= 7;
// 8 (17.12.2026) — заклинания фракций (по два на фракцию, только с ней в партии), заклинания на выбранное существо,
// в витрине всегда место под одно заклинание
const v8 = (G) => !G || G.v >= 8;
// 9 (18.12.2026) — волшебное средневековье и 7-й уровень таверны: его открывает знамение «Седьмая таверна» (всем),
// Дар «Ключ от сокровищницы» (в том числе как награда Подвига) и герои с t7 (только себе); не раньше хода RULES.t7Round.
// Золотое на 6-м уровне — Раскопки 7-го, Оборотни 6-го уровня перевоплощаются в 7-й.
const v9 = (G) => !G || G.v >= 9;
// 10 (19.12.2026) — Яд одноразовый (первое существо, которому он нанёс урон, гибнет, и Яд пропадает до конца боя);
// Прилив у каждого свой, 0–5: поднимают и «тратят» (Отлив) карты Пиратов, сам по ходам не меняется
const v10 = (G) => !G || G.v >= 10;
// 11 (19.12.2026) — модуль: Дары фракций, Подвиги трёх сложностей, новые Знамения и второе на 8-м ходу, новые Реликвии
const v11 = (G) => !G || G.v >= 11;
// 12 (19.12.2026) — новые Оборотни (Охота, Добыча), Гильдия (вещи), Гномы (Каменная кожа), новые существа 7-го уровня
// и герои трёх фракций; прежние карты остаются в партиях версии 11 и раньше
const v12 = (G) => !G || G.v >= 12;
// есть ли карта (существо, заклинание, герой, Дар, Подвиг) в партии этой версии: v — с какой появилась, gone — с какой ушла
const inV = (G, x) => { const gv = G && G.v ? G.v : GAME_V; return !(x.v && gv < x.v) && !(x.gone && gv >= x.gone); };
// высший уровень таверны для игрока: 6 или 7
function maxTier(G, P) {
  if (!G || !v9(G) || !P) return 6;
  return omenOn(G, 'o_crown') || P.t7 || (HERO[P.hero] && HERO[P.hero].t7) ? 7 : 6;
}
// почему нельзя улучшить таверну (или null): высший уровень, 7-й ещё закрыт по ходу
function upLock(G, P) {
  if (P.tier >= maxTier(G, P)) return P.tier >= 7 || maxTier(G, P) < 7 ? 'Таверна уже на высшем уровне' : null;
  if (P.tier === 6 && G.round < RULES.t7Round) return '7-й уровень откроется с ' + RULES.t7Round + '-го хода';
  return null;
}
// уровень для Раскопок «на уровень выше» (не выше открытого)
const nextTier = (G, P) => Math.min(maxTier(G, P), P.tier + 1);
// какие заклинания бывают у игрока: уровня его таверны и ниже; заклинания фракций — с правил версии 8 и только
// с этой фракцией в партии; rand — для случайного применения (без Белтайна, чтобы не зациклиться)
function spellPool(G, P, rand) {
  return SPELL_LIST.filter((x) => x.tier <= P.tier && !x.item && inV(G, x) && (!x.tr || (v8(G) && (G.tribes || []).includes(x.tr))) && !(rand && x.noRand));
}
// ключ силы героя: id героя или id + '2', если выбрана вторая сила (правила версии 7)
const pkey = (P) => (P && P.hero ? (P.pw ? P.hero + '2' : P.hero) : null);
const powerOf = (hero, pw) => { const h = HERO[hero]; return h ? (pw && h.power2 ? h.power2 : h.power) : null; };

function newGame(opts) {
  const seed = (opts.seed == null ? newSeed() : opts.seed) >>> 0;
  // v2 (14.12.2026): пять фракций из шести + нейтральные, заклинания в витрине
  // opts.v — партия прежних правил (только для проверок)
  const G = { v: opts.v || GAME_V, rs: seed, seed, round: 0, phase: 'heroes', players: [], pool: {}, uid: 1, ghost: null, pairs: [], fights: [], boards: {}, deadOrder: [] };
  const r = gameRng(G);
  // модуль «Подвиги, Дары, Знамения»: переключатели и знамение партии
  if (opts.rated) G.rated = 1;
  if (opts.mods && (opts.mods.q || opts.mods.b || opts.mods.o || opts.mods.r)) {
    G.mods = { q: !!opts.mods.q, b: !!opts.mods.b, o: !!opts.mods.o };
    if (opts.mods.r) G.mods.r = true;
    if (G.mods.o) G.omen = opts.omen || r.pick(omenPool(G.v)).id;
  }
  G.tribes = opts.tribes || r.shuffle(TRIBE_IDS.slice()).slice(0, RULES.tribesPerGame).sort((a, b) => TRIBE_IDS.indexOf(a) - TRIBE_IDS.indexOf(b));
  for (const id of POOL_IDS) if (inV(G, CARD[id]) && (CARD[id].tribe === 'ne' || G.tribes.includes(CARD[id].tribe))) G.pool[id] = RULES.copies[CARD[id].tier];
  (opts.players || []).forEach((p, i) => {
    G.players.push({
      pid: p.pid != null ? p.pid : i, name: p.name || ('Игрок ' + (i + 1)), bot: p.bot || 0,
      // рейтинговая партия: сила и стиль бота, номер в пуле, рейтинг на начало партии
      ...(p.botSk != null ? { botSk: p.botSk, botStyle: p.botStyle || 'bal', botFav: p.botFav || null } : {}), ...(p.rating != null ? { rating: p.rating, rid: p.rid != null ? p.rid : null } : {}),
      hero: null, heroOpts: [], hp: RULES.hp, armor: 0, tier: 1, gold: 0, maxGold: 0, upDisc: 0, jade: { a: 1, h: 1 }, shopBuff: { a: 0, h: 0 }, casts: 0,
      shop: [], frozen: false, board: [], hand: [], used: false, freeRef: 0, sold: 0, bank: 0, cheap: 0, bought: 0, discQ: [], perks: [], quest: null, choice: null,
      ready: false, alive: true, place: 0, disc: null, flash: [], fight: null, hist: [], wins: 0, losses: 0,
    });
  });
  // герои: живым игрокам — выбор, ботам — случайный из оставшихся.
  // Герой, чья сила держится на фракции (needs: Самоцвет — Гномы, Перевоплощение — Оборотни, Прилив — Пираты), выпадает, только если она есть в партии.
  const ids = r.shuffle(HERO_LIST.filter((h) => inV(G, h) && (!h.needs || G.tribes.includes(h.needs))).map((h) => h.id));
  const humans = G.players.filter((p) => !p.bot);
  const per = humans.length <= 3 ? 3 : 2;
  let k = 0;
  const nextHero = () => { const h = ids[k % ids.length]; k++; return h; };
  for (const p of humans) { p.heroOpts = []; while (p.heroOpts.length < per) { const h = nextHero(); if (!p.heroOpts.includes(h)) p.heroOpts.push(h); } }
  for (const p of G.players.filter((x) => x.bot)) { p.hero = nextHero(); p.pw = HERO[p.hero].power2 ? r.int(2) : 0; }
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
  if (!m || m.sp) return;
  if (!CARD[m.id].token) G.pool[m.id] = (G.pool[m.id] || 0) + (m.g ? 3 : 1);
  // слитые в него существа тоже возвращаются
  for (const x of m.mg || []) if (!CARD[x.id].token) G.pool[x.id] = (G.pool[x.id] || 0) + (x.g ? 3 : 1);
}
// существа для Раскопок: три разных, по условию spec ({tier} — ровно этот уровень, {max} — не выше,
// {tribe}, {dr} — с Посмертием, {gold} — золотые: забирают из пула по три копии). Не хватает — любые не выше уровня.
function discDraw(G, P, spec) {
  const r = gameRng(G);
  const need = spec.gold ? 3 : 1;
  const maxT = spec.tier || spec.max || P.tier;
  const has = (id) => (G.pool[id] || 0) >= need;
  const f1 = (id) => has(id) && (spec.tier ? CARD[id].tier === spec.tier : CARD[id].tier <= maxT)
    && (!spec.tribe || CARD[id].tribe === spec.tribe) && (!spec.dr || !!CARD[id].fx.dr);
  const f2 = (id) => has(id) && CARD[id].tier <= maxT;
  const ids = [];
  for (const f of [f1, f2]) {
    while (ids.length < 3) {
      const cand = POOL_IDS.filter((id) => f(id) && !ids.includes(id));
      if (!cand.length) break;
      let x = r.int(sum(cand, (id) => G.pool[id]));
      for (const id of cand) { x -= G.pool[id]; if (x < 0) { ids.push(id); break; } }
    }
  }
  return ids.map((id) => { G.pool[id] -= need; return mkMinion(G, id, spec.gold ? 1 : 0); });
}
// Раскопки: если уже идёт выбор — встанет в очередь
function discover(G, P, spec) {
  if (P.disc) { (P.discQ = P.discQ || []).push(spec); return; }
  const list = discDraw(G, P, spec);
  if (!list.length) return;
  P.disc = list;
  // подходящих в таверне могло не хватить (их раскупили) — тогда добавлены другие, и заголовок это говорит
  const own = spec.tribe ? list.filter((m) => CARD[m.id].tribe === spec.tribe).length : 0;
  P.discT = spec.why === 'gold' ? 'gold' : (spec.gold ? 'золотое существо' : spec.tribe ? (own ? 'существо ' + TRIBES[spec.tribe].of + (own < list.length ? ' или другое' : '') : 'существо')
    : spec.dr ? 'существо с Посмертием' : spec.tier ? 'существо уровня ' + spec.tier : 'существо');
}

// ---------- контекст эффектов во время найма ----------
// src — кто действует (номер существа или 'hero'): для показа лучей «кто кого усилил» (P.fxl)
function fxLog(P, o) { (P.fxl = P.fxl || []).push(o); }
function recruitCtx(G, P, src) {
  const r = gameRng(G);
  const L = (o) => fxLog(P, Object.assign({ s: src == null ? null : src }, o));
  let spread = true; // Владычица рощи: соседям — один раз, без цепочки
  const R = {
    G, P,
    get tide() { return tideFor(G, P); }, tideDir: tideDir(G), v10: v10(G),
    // Прилив (правила версии 10): поднять на n (не выше TIDE_MAX) / Отлив — опустить на n (без n — до 0); возвращают, на сколько изменился
    tideUp(n) { return tideMove(G, P, n, src); },
    ebb(n) { return -tideMove(G, P, -(n == null ? tideMax(G, P) : n), src); },
    rand: (arr) => r.pick(arr),
    others: (m, f) => P.board.filter((x) => x !== m && (!f || f(x))),
    neighbors(m) { const i = P.board.indexOf(m); return [P.board[i - 1], P.board[i + 1]].filter(Boolean); },
    buff(t, a, h) {
      if (!t) return;
      t.atk += a; t.hp += h;
      if (!P.flash.includes(t.u)) P.flash.push(t.u);
      L({ t: t.u, k: 'buff', a, h });
      // Владычица рощи (7-й уровень, правила версии 12): усиление существа на столе — соседям +1/+1
      if (spread && (a > 0 || h > 0) && P.board.includes(t)) {
        const k = moreFrom(G, P.board, 'sl_grovelady');
        if (k) { spread = false; for (const x of R.neighbors(t)) R.buff(x, k, k); spread = true; }
      }
    },
    give(t, k) { if (!t) return; t.kw[k] = 1; if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'give', kw: k }); },
    addDr(t, x) { (t.dr = t.dr || []).push(x); if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'dr' }); },
    // в конце хода золото уже не потратить — оно переходит на следующий ход
    gold(n) { if (P.late) { R.bank(n); return; } P.gold += n; L({ k: 'gold', n }); },
    refresh() { L({ k: 'roll' }); rollShop(G, P, true); },
    bank(n) { P.bank = (P.bank || 0) + n; L({ k: 'bank', n }); },
    cheap(n) { P.cheap = (P.cheap || 0) + n; L({ k: 'cheap', n }); },
    freeRoll(n) { P.freeRef += n; L({ k: 'free', n }); },
    upDisc(n) { P.upDisc += n; L({ k: 'disc', n }); },
    discover(spec) { L({ k: 'find' }); discover(G, P, spec); },
    left(m) { const i = P.board.indexOf(m); return i > 0 ? P.board[i - 1] : null; },
    // призвать на стол справа от after (или в конец); нет места — ничего
    summon(id, g, after) {
      if (P.board.length >= RULES.maxBoard) return null;
      const t = mkMinion(G, id, g);
      const i = after ? P.board.indexOf(after) : -1;
      P.board.splice(i < 0 ? P.board.length : i + 1, 0, t);
      if (!P.flash.includes(t.u)) P.flash.push(t.u);
      L({ t: t.u, k: 'sum' });
      if (pkey(P) === 'amaterasu2') recruitCtx(G, P, 'hero').buff(t, 2, 2);
      perkFx(G, P, 'sum', t);
      questEv(G, P, 'sum');
      for (const x of P.board.slice()) if (x !== t && P.board.includes(x)) runFx(G, P, x, 'sumR', t);
      return t;
    },
    // Перевоплощение (Оборотни): существо Оборотней становится случайным существом Оборотней на уровень выше из пула;
    // усиления (сверх чисел карты), свойства от других карт, Посмертия, реликвии и золото остаются
    morph(m) {
      if (!m || !P.board.includes(m)) return null;
      const c0 = CARD[m.id];
      if (c0.tribe !== 'in' || c0.tier >= maxTier(G, P)) return null;
      const need = m.g ? 3 : 1, k = m.g ? 2 : 1;
      const cand = POOL_IDS.filter((id) => CARD[id].tribe === 'in' && CARD[id].tier === c0.tier + 1 && (G.pool[id] || 0) >= need);
      if (!cand.length) return null;
      const id = r.pick(cand), c1 = CARD[id];
      G.pool[id] -= need; G.pool[m.id] = (G.pool[m.id] || 0) + need;
      const da = Math.max(0, m.atk - c0.atk * k), dh = Math.max(0, m.hp - c0.hp * k);
      for (const x of c0.kw) delete m.kw[x];
      const from = m.id;
      m.id = id; m.atk = c1.atk * k + da; m.hp = c1.hp * k + dh;
      for (const x of c1.kw) m.kw[x] = 1;
      if (!P.flash.includes(m.u)) P.flash.push(m.u);
      L({ t: m.u, k: 'morph', from, id });
      P.morphs = (P.morphs || 0) + 1; P.morphAll = (P.morphAll || 0) + 1;
      if (pkey(P) === 'vishnu2') recruitCtx(G, P, 'hero').buff(m, 2, 2);
      questEv(G, P, 'morph');
      for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'morph', m);
      perkFx(G, P, 'morph', m);
      return m;
    },
    // Самоцвет: k раз по силе вашего Самоцвета
    jade(t, k) { if (!t) return; const j = jadeOf(P); R.buff(t, j.a * (k || 1), j.h * (k || 1)); },
    jadeUp(a, h) { const j = jadeOf(P); P.jade = { a: j.a + a, h: j.h + h }; L({ k: 'jade', a, h }); },
    // Снаряжение (правила версии 12): выковать вещь в руку (рука полна — вещь пропала) / надеть вещь на существо на столе
    forge(id) {
      if (P.hand.length >= RULES.maxHand) return null;
      const it = { u: G.uid++, id, sp: 1 };
      P.hand.push(it); P.flash.push(it.u); L({ t: it.u, k: 'card' });
      return it;
    },
    forgeRand() { return R.forge(r.pick(ITEM_RAND)); },
    equip(t, id) { equipItem(G, P, t, id, src); },
    // витрина: сейчас (shopNow) или навсегда (shopBuff — и будущие существа витрины)
    shopNow(a, h) { for (const t of P.shop) if (!t.sp) { t.atk += a; t.hp += h; if (!P.flash.includes(t.u)) P.flash.push(t.u); L({ t: t.u, k: 'buff', a, h }); } },
    shopBuff(a, h) { const b = P.shopBuff || { a: 0, h: 0 }; P.shopBuff = { a: b.a + a, h: b.h + h }; R.shopNow(a, h); },
    // поглотить существо из витрины: случайное или самое сильное ('best')
    consume(m, mode) {
      if (!m || !P.board.includes(m)) return null;
      const list = P.shop.filter((x) => !x.sp);
      if (!list.length) return null;
      const t = mode === 'best' ? list.reduce((b, x) => (x.atk + x.hp > b.atk + b.hp ? x : b)) : r.pick(list);
      P.shop.splice(P.shop.indexOf(t), 1);
      // Дар «Драконья кровь» (правила версии 11): целиком, а не половину
      const full = perkN(P, 'f_pe2') > 0;
      const ea = full ? t.atk : Math.ceil(t.atk / 2), eh = full ? t.hp : Math.ceil(t.hp / 2);
      m.atk += ea; m.hp += eh;
      if (P.board.some((x) => x.id === 'pe_whitediv')) for (const k of Object.keys(t.kw)) m.kw[k] = 1;
      if (!P.flash.includes(m.u)) P.flash.push(m.u);
      L({ t: m.u, k: 'eat', e: t.u, eid: t.id, ta: t.atk, th: t.hp, a: ea, h: eh });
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
      questEv(G, P, 'sac');
      afterGone(G, P, t);
      poolReturn(G, t);
      return true;
    },
  };
  return R;
}
// надеть вещь (правила версии 12): прибавка и свойство вещи, «когда вы надеваете вещь» (Портной, Носильщик…), Конрад,
// Дар «Клеймо гильдии», Подвиг; Великий мастер — ещё и соседям (копией; копии дальше не копируются)
function equipItem(G, P, t, id, src, copy) {
  if (!t || !P.board.includes(t) || !ITEM[id]) return;
  const X = ITEM[id], R = recruitCtx(G, P, src), H = recruitCtx(G, P, 'hero');
  (t.eq = t.eq || []).push(copy ? { id, a: X.a, h: X.h, c: 1 } : { id, a: X.a, h: X.h });
  if (!P.flash.includes(t.u)) P.flash.push(t.u);
  fxLog(P, { s: src == null ? null : src, t: t.u, k: 'equip', id });
  if (X.kw) R.give(t, X.kw);
  if (X.a || X.h) R.buff(t, X.a, X.h);
  const pe = perkN(P, 'f2_me2');
  if (pe) H.buff(t, 2 * pe, 2 * pe);
  P.equips = (P.equips || 0) + 1;
  questEv(G, P, 'equip');
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'equip', t);
  if (!copy) { const k = moreFrom(G, P.board, 'mg_great'); if (k) for (const nb of R.neighbors(t)) for (let j = 0; j < k; j++) equipItem(G, P, nb, id, src, true); }
}
// применить заклинание: Верховный друид — ещё раз; потом «после того как вы применили заклинание» и Дагда
const SHOP_MAX = 8; // больше в витрину не кладут: Морриган, Шахерезада и карты Магов
// tg — выбранное существо (правила версии 8): нет или не подходит — случайное подходящее; повтор — на то же существо
function castSpell(G, P, id, src, tg) {
  const sp = SPELL[id];
  const k = 1 + moreFrom(G, P.board, 'ce_archdruid') + perkN(P, 'f_ce2');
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
  }
  P.casts = (P.casts || 0) + 1;
  questEv(G, P, 'cast');
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'cast', { id });
  if (pkey(P) === 'dagda' && P.board.length) recruitCtx(G, P, 'hero').buff(gameRng(G).pick(P.board), 1, 1);
}
// существо ушло со стола в жертву (продали или принесли в жертву): его «Жертва» и «После вашей жертвы»
function afterGone(G, P, m) {
  runFxN(G, P, m, 'gone', moreFrom(G, P.board, 'az_mictlan') + perkN(P, 'f_az2'));
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'sacr', m);
  perkFx(G, P, 'sacr', m);
  if (pkey(P) === 'tlaloc' && P.board.length) recruitCtx(G, P, 'hero').buff(gameRng(G).pick(P.board), 2, 1);
}
// Карты «ещё раз» (Глашатай, Пряхи, Звонарь, Фонарщик, Повелитель мёртвых, Верховный друид).
// С правил версии 4 складываются: каждая даёт +1 срабатывание, золотая — +2, Дар — +1, само золотое существо — ещё +1.
// Четыре Глашатая — клич 5 раз; золотой клич и два Глашатая — 1 + 1 + 2 = 4 раза. Раньше бралась самая сильная карта.
const stackRep = (G) => !G || G.v >= 4;
// с версии 5 заклинание покупается в руку и применяется, когда захотите (раньше — сразу при покупке)
const spellHand = (G) => !G || G.v >= 5;
// с версии 6 покупок за ход не больше RULES.buys(ход): существа и заклинания вместе
const buyCap = (G) => !G || G.v >= 6;
const buyMax = (G) => (buyCap(G) ? RULES.buys(G.round) : Infinity);
const buysLeft = (G, P) => buyMax(G) - (P.buys || 0);
function moreFrom(G, list, id, skip) {
  let sum = 0, mx = 0;
  for (const x of list) if (x !== skip && x.id === id) { const v = x.g ? 2 : 1; sum += v; mx = Math.max(mx, v); }
  return stackRep(G) ? sum : mx;
}
// эффект существа с учётом «ещё раз»; alive — пока существо на столе (иначе дальше не срабатывает)
function runFxN(G, P, m, key, more, extra, alive) {
  const f = CARD[m.id].fx[key];
  if (!f) return;
  if (stackRep(G)) {
    const times = 1 + (m.g ? 1 : 0) + more;
    for (let j = 0; j < times && (!alive || alive()); j++) f(recruitCtx(G, P, m.u), m, 1, extra);
    return;
  }
  for (let j = 0; j < 1 + more && (!alive || alive()); j++) runFx(G, P, m, key, extra);
}
function runFx(G, P, m, key, extra) {
  const f = CARD[m.id].fx[key];
  if (!f) return;
  if (m.g && goldRep(G)) { for (let j = 0; j < 2; j++) f(recruitCtx(G, P, m.u), m, 1, extra); } // золотое — ещё раз
  else f(recruitCtx(G, P, m.u), m, m.g ? 2 : 1, extra);
}

// turn — новый ход (не обновление): с правил версии 8 заклинания в витрине меняются только в начале хода,
// обновление меняет одних существ (иначе каждое обновление приносило бы новое заклинание)
function rollShop(G, P, full, turn) {
  if (full) {
    // остаются заклинания (место под заклинание и добавленные картами), но витрина — не больше SHOP_MAX вместе с новыми существами
    const room = SHOP_MAX - (RULES.shopSize[P.tier] + (pkey(P) === 'hermes' ? 1 : 0) + (omenOn(G, 'o_wide') ? 1 : 0));
    const sk = !turn && v12(G) && P.board.some((x) => x.id === 'ce_scrollkeeper');
    var newSp = !!turn || sk;
    var hadSp = sk ? Math.min(P.shop.filter((m) => m.sp).length, Math.max(1, room)) : 0;
    const keep = v8(G) && !newSp ? P.shop.filter((m) => m.sp).slice(0, Math.max(1, room)) : [];
    for (const m of P.shop) poolReturn(G, m);
    P.shop = keep;
  }
  const need = RULES.shopSize[P.tier] + (pkey(P) === 'hermes' ? 1 : 0) + (omenOn(G, 'o_wide') ? 1 : 0) - P.shop.filter((m) => !m.sp).length;
  if (need > 0) for (const id of poolDraw(G, P.tier, need)) {
    const m = mkMinion(G, id, 0);
    if (P.shopBuff) { m.atk += P.shopBuff.a; m.hp += P.shopBuff.h; }
    P.shop.push(m);
  }
  // заклинание таверны — справа: с правил версии 8 всегда одно, новое каждый ход (знамение «Время чудес» — два), раньше — иногда
  if (full && v8(G)) {
    if (newSp) for (let j = Math.max(hadSp, omenOn(G, 'o_miracle') ? 2 : 1); j > 0; j--) {
      const sp = gameRng(G).pick(spellPool(G, P));
      if (sp) P.shop.push({ u: G.uid++, id: sp.id, sp: 1 });
    }
  } else if (full && G.v >= 2 && ((pkey(P) === 'hermes' && G.v < 4) || omenOn(G, 'o_miracle') || gameRng(G).chance(RULES.spellChance))) {
    const sp = gameRng(G).pick(SPELL_LIST.filter((x) => x.tier <= P.tier && !x.tr && !x.item && inV(G, x)));
    if (sp) P.shop.push({ u: G.uid++, id: sp.id, sp: 1 });
  }
  P.shop = P.shop.filter((m) => !m.sp).concat(P.shop.filter((m) => m.sp));
  const mins = P.shop.filter((m) => !m.sp);
  if (full && pkey(P) === 'veles' && mins.length) { const t = gameRng(G).pick(mins); t.atk++; t.hp++; P.flash.push(t.u); fxLog(P, { s: 'hero', t: t.u, k: 'buff', a: 1, h: 1 }); }
}
// цена существа в витрине (заклинание — своя цена)
function buyCost(P, m, G) {
  // барды: не дешевле 1 золотого (бесплатный «Клад» был бы золотом из ничего)
  if (m && m.sp) {
    const c = SPELL[m.id].cost, d = moreFrom(G, P.board, 'ce_bard') + (omenOn(G, 'o_scrolls') ? 1 : 0) + (P.board.some((x) => x.id === 'ce_scrollkeeper') ? 1 : 0);
    return d ? Math.max(Math.min(1, c), c - d) : c;
  }
  return Math.max(0, RULES.buy - (P.cheap || 0) - (pkey(P) === 'hermes2' && !P.bought && !P.odd ? 1 : 0));
}

// сколько даст продажа (без эффекта «когда продаёте» самого существа): Весы торговца и «Щедрый скупщик» — первые две за ход,
// Хозяйка шабаша (сама продаваемая не в счёт), сила «Десятина»
const sellBase = (G, P, m) => RULES.sell + ((P.sold || 0) < 2 ? perkN(P, 'p_sell') : 0) + moreFrom(G, P.board, 'az_mistress', m);
const sellGold = (G, P, m) => sellBase(G, P, m) + (pkey(P) === 'anubis' ? 1 : 0);

function upCost(P, G) {
  if (P.tier >= (G ? maxTier(G, P) : 6)) return 0;
  return Math.max(0, RULES.upBase[P.tier + 1] - P.upDisc - (pkey(P) === 'athena' ? 1 : 0) + (pkey(P) === 'thoth' ? 2 : 0) - 2 * perkN(P, 'p_up') - (P.tier === 6 ? 2 * perkN(P, 'g_t7') : 0));
}
const rollCost = (P) => (P.freeRef > 0 ? 0 : RULES.refresh);

const NEED_BOARD = ['hercules', 'hel', 'xochiquetzal', 'nuwa', 'rostam', 'hercules2', 'izanami2', 'susanoo2', 'tonatiuh2', 'xochiquetzal2', 'pele2'];
const NEED_HAND = ['babayaga', 'odin2', 'sadko2'];
function powerState(G, P) {
  const pw = powerOf(P.hero, P.pw), k = pkey(P);
  if (!pw || pw.cost == null) return { active: false };
  const cost = Math.max(0, pw.cost - (omenOn(G, 'o_heroes') ? 1 : 0));
  const mins = P.shop.filter((m) => !m.sp);
  let why = '';
  if (P.used) why = 'Уже в этом ходу';
  else if (P.gold < cost) why = 'Не хватает золота';
  else if (NEED_BOARD.includes(k) && !P.board.length) why = 'Нужно существо на столе';
  else if (NEED_HAND.includes(k) && P.hand.length >= RULES.maxHand) why = 'Рука полна';
  else if (k === 'ra' && !P.board.some((m) => !m.kw.shield)) why = 'Нет существа без Щита';
  else if (k === 'anubis2' && !P.board.some((m) => !m.kw.reborn)) why = 'Нет существа без Возрождения';
  else if (k === 'durga' && !P.board.some((m) => !m.kw.thorns)) why = 'Нет существа без Шипов';
  else if (k === 'amaterasu' && P.board.length >= RULES.maxBoard) why = 'На столе нет места';
  else if (k === 'tonatiuh' && P.board.length < 2) why = 'Нужно два существа на столе';
  else if ((k === 'scheherazade' || k === 'morrigan') && P.shop.length >= SHOP_MAX) why = 'Витрина полна';
  else if (k === 'rostam' && !mins.length) why = 'В витрине нет существ';
  else if ((k === 'gilgamesh2' || k === 'maui') && !mins.length) why = 'В витрине нет существ';
  else if (k === 'maui' && P.hand.length >= RULES.maxHand) why = 'Рука полна';
  else if (k === 'jadeemperor2' && !P.board.some((m) => CARD[m.id].tribe === 'cn')) why = 'Нет существ Гномов';
  else if (k === 'vishnu' && !P.board.some((m) => CARD[m.id].tribe === 'in' && CARD[m.id].tier < 6)) why = 'Нет существа Оборотней ниже 6-го уровня';
  else if (k === 'dagda2' && !spellPool(G, P, true).some((x) => !(x.can && x.can(P)))) why = 'Сейчас нечего применить';
  else if (k === 'hilda' && !P.board.some((m) => !m.kw.stone)) why = 'Нет существа без Каменной кожи';
  else if (k === 'grimbold2' && !P.board.some((m) => m.kw.stone)) why = 'Нет существ с Каменной кожей';
  else if ((k === 'ranulf' || k === 'matias') && !P.board.length) why = 'Нужно существо на столе';
  else if (k === 'rowena' && P.board.length >= RULES.maxBoard) why = 'На столе нет места';
  else if (k === 'konrad' && P.hand.length >= RULES.maxHand) why = 'Рука полна';
  return { active: true, cost, can: !why, why };
}

// три одинаковых → золотое существо в руку
function checkTriple(G, P) {
  for (;;) {
    const cnt = {};
    const tok = G.v < 2; // в старой партии (версия 1) жетоны в тройку не собирались
    for (const m of P.board.concat(P.hand)) if (!m.g && !m.sp && !(tok && CARD[m.id].token)) cnt[m.id] = (cnt[m.id] || 0) + 1;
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
      if (p.mg && p.mg.length) g.mg = (g.mg || []).concat(p.mg);
      if (p.rel && p.rel.length) g.rel = (g.rel || []).concat(p.rel);
      if (p.eq && p.eq.length) g.eq = (g.eq || []).concat(p.eq);
    }
    // рука полна (тройка собралась на столе) — золотое встаёт на стол
    if (P.hand.length >= RULES.maxHand && P.board.length < RULES.maxBoard) P.board.push(g); else P.hand.push(g);
    P.flash.push(g.u);
    P.tripled = (P.tripled || 0) + 1;
    questEv(G, P, 'triple');
  }
}

// ---------- модуль: Дары, Подвиги, Знамения ----------
// главная фракция стола и руки (для Родового герба)
function mainTribe(P) {
  const cnt = {};
  for (const m of P.board.concat(P.hand)) { if (m.sp) continue; const t = CARD[m.id].tribe; if (t !== 'ne' && !CARD[m.id].token) cnt[t] = (cnt[t] || 0) + 1; }
  let best = null, n = 0;
  for (const t of Object.keys(cnt)) if (cnt[t] > n) { best = t; n = cnt[t]; }
  return best;
}
// получить Дар: в список, а «сразу» — выполнить
function grantPerk(G, P, id, why) {
  (P.perks = P.perks || []).push(id);
  if (typeof __bal !== 'undefined' && __bal.perk) __bal.perk(G, P, id, why);
  fxLog(P, { s: 'hero', k: 'perk', id, why: why || null });
  if (id === 'p_armor') P.armor = (P.armor || 0) + 5;
  else if (id === 'g_armor') P.armor = (P.armor || 0) + 8;
  else if (id === 'f_cn2') recruitCtx(G, P, 'hero').jadeUp(2, 2);
  else if (id === 'p_find') discover(G, P, { tier: P.tier });
  else if (id === 'p_tribe') { const t = mainTribe(P); discover(G, P, t ? { tribe: t } : {}); }
  else if (id === 'g_golden') discover(G, P, { tier: P.tier, gold: 1 });
  else if (id === 'g_tier' && P.tier < Math.min(6, maxTier(G, P))) { P.tier++; P.upDisc = 0; questEv(G, P, 'tier', P.tier); }
  else if (id === 'g_t7') { P.t7 = 1; P.tmax = maxTier(G, P); }
}
// событие для Подвига: buy, sell, roll, play, win, cast, triple, up; tribe — состояние стола в конце хода
// с правил версии 11 ещё full, big, power, jade, shopb, tide, tier, streak (состояние) и sum, sac, eat, morph, cry, kill, drdie, reb, lose, flaw
function questEv(G, P, ev, n) {
  const q = P.quest;
  if (!q || q.done || QUEST[q.id].ev !== ev) return;
  if (QUEST_MAX.includes(ev)) q.n = Math.max(q.n, n || 0); else q.n += n == null ? 1 : n;
  if (q.n >= q.need) {
    q.n = q.need; q.done = G.round;
    fxLog(P, { s: 'hero', k: 'quest', id: q.id });
    grantPerk(G, P, q.r, 'quest');
    // трудная задача: ещё и золото — сразу, а если ход уже кончился (задача в бою) — в следующем ходу
    if (q.g) { if (G.phase === 'recruit' && !P.ready) { P.gold += q.g; fxLog(P, { s: 'hero', k: 'gold', n: q.g }); } else P.bank = (P.bank || 0) + q.g; }
  }
}
// Дары с эффектами в таверне (правила версии 11): key — sot, eot, play, bought, sacr, sum, morph, tide
function perkFx(G, P, key, x) {
  if (!P.perks || !P.perks.length || !PERK_FX[key]) return;
  for (const p of PERK_FX[key]) { const n = perkN(P, p.id); if (n) p.fx[key](recruitCtx(G, P, 'hero'), n, x); }
}
// варианты выбора: Подвиги — три задачи с разными наградами; Дары — четыре, хотя бы один за 0–1
// Дары, которые можно предложить: свои для версии правил; «Ключ от сокровищницы» — только если 7-й уровень ещё закрыт
// Дары фракций (tr) сюда не входят: они предлагаются отдельным местом (offerBoons)
const perkPool = (G, P, lv) => PERK_LIST.filter((p) => p.lv === lv && !p.tr && inV(G, p) && !(p.id === 'g_t7' && maxTier(G, P) >= 7));
// сколько существ каждой фракции у игрока (без Наёмников и жетонов): на столе или на столе и в руке
function tribeCount(P, hand) {
  const cnt = {};
  for (const m of hand ? P.board.concat(P.hand) : P.board) { if (m.sp || CARD[m.id].token) continue; const t = CARD[m.id].tribe; if (t !== 'ne') cnt[t] = (cnt[t] || 0) + 1; }
  return cnt;
}
function offerQuests(G, P) {
  const r = gameRng(G);
  if (!v11(G)) {
    // прежние правила: три задачи прежнего списка, награда — великий Дар
    const qs = r.shuffle(QUEST_LIST.filter((q) => q.old)).slice(0, 3);
    const rs = r.shuffle(perkPool(G, P, 2).map((p) => p.id)).slice(0, 3);
    P.choice = { k: 'quest', opts: qs.map((q, i) => ({ id: q.id, n: q.n0 != null ? q.n0 : q.n, r: rs[i] })) };
    return;
  }
  // правила версии 11: лёгкая, средняя и трудная; средняя — чаще задача своей фракции (2 существа и больше)
  const cnt = tribeCount(P, true);
  const QL = QUEST_LIST.filter((q) => inV(G, q));
  const mine = QL.filter((q) => q.d === 2 && q.tr && (cnt[q.tr] || 0) >= 2 && (G.tribes || []).includes(q.tr));
  const q1 = r.pick(QL.filter((q) => q.d === 1));
  const q2 = mine.length && r.chance(0.6) ? r.pick(mine) : r.pick(QL.filter((q) => q.d === 2 && !q.tr));
  const q3 = r.pick(QL.filter((q) => q.d === 3));
  const r1 = r.pick(perkPool(G, P, 1)).id, rs = r.shuffle(perkPool(G, P, 2).map((p) => p.id));
  P.choice = { k: 'quest', opts: [
    { id: q1.id, n: q1.n, r: r1, d: 1 },
    { id: q2.id, n: q2.n, r: rs[0], d: 2 },
    { id: q3.id, n: q3.n, r: rs[1], d: 3, g: QUEST_GOLD },
  ] };
}
function offerBoons(G, P, lv) {
  const r = gameRng(G);
  const ids = r.shuffle(perkPool(G, P, lv).map((p) => p.id)).slice(0, 4);
  if (!ids.some((id) => PERK[id].cost <= 1)) ids[3] = r.pick(perkPool(G, P, lv).filter((p) => p.cost <= 1)).id;
  // правила версии 11: Дар главной фракции стола (3 существа и больше) — вместо одного из дорогих вариантов
  if (v11(G)) {
    const cnt = tribeCount(P);
    const best = Math.max(0, ...Object.values(cnt));
    const tp = best >= 3 ? tribePerk(r.pick(Object.keys(cnt).filter((t) => cnt[t] === best)), lv, G) : null;
    if (tp) {
      // вместо самого дорогого варианта — так, чтобы вариант за 0–1 остался
      const ch = ids.findIndex((id) => PERK[id].cost <= 1);
      let i = -1;
      ids.forEach((id, j) => { if (j !== ch && (i < 0 || PERK[id].cost > PERK[ids[i]].cost)) i = j; });
      ids[i] = tp.id;
    }
  }
  P.choice = { k: 'boon', lv, opts: ids.map((id) => ({ id, cost: PERK[id].cost })) };
}
// Реликвии (правила версии 7): три на выбор, бесплатно; выбранная ждёт в P.relq, пока её не наденут на существо
function offerRelics(G, P, lv) {
  const r = gameRng(G);
  P.choice = { k: 'relic', lv, opts: r.shuffle(RELIC_LIST.filter((x) => !x.v || G.v >= x.v).map((x) => x.id)).slice(0, 3) };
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
  const ok = P.board.filter((m) => !(R.kw && m.kw[R.kw]));
  const list = ok.length ? ok : P.board;
  return list.reduce((b, m) => (b && b.atk + b.hp >= m.atk + m.hp ? b : m), null);
}
function autoRelics(G, P) {
  if (!P.bot) return; // человек надевает реликвию сам: она ждёт в P.relq сколько угодно ходов (решение от 19.12.2026)
  while (P.relq && P.relq.length && P.board.length) attachRelic(G, P, relicHost(P, P.relq[0]), P.relq.shift());
}
// выбор: i — номер варианта, −1 — пропустить (только Дар)
function takeChoice(G, P, i) {
  const c = P.choice;
  if (c.k === 'relic') {
    const id = c.opts[i];
    if (!id) return 'Нет такого варианта';
    (P.relq = P.relq || []).push({ id, lv: c.lv });
    if (typeof __bal !== 'undefined' && __bal.relic) __bal.relic(G, P, id, c.lv);
    P.choice = null;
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
    P.choice = null;
    return '';
  }
  if (i === -1) { P.choice = null; return ''; }
  const o = c.opts[i];
  if (!o) return 'Нет такого варианта';
  if (P.gold < o.cost) return 'Не хватает золота';
  P.gold -= o.cost;
  P.choice = null;
  grantPerk(G, P, o.id, 'boon');
  return '';
}
// выбор не сделан, а ход закончился: задача — первая, Дар — пропущен
function autoChoice(G, P) { if (P.choice) takeChoice(G, P, P.choice.k === 'boon' ? -1 : 0); }
// для боя: что дают Дары в начале боя и Посмертиям
// правила версии 11: skel — Руны предков, rebL — Обет, rebSh — Святая вера, tdie — Тризна, sum — Некрополь
function perkSide(G, P) {
  const sh = perkN(P, 'p_shield') + 2 * perkN(P, 'g_shield');
  const a = perkN(P, 'p_war') + 2 * perkN(P, 'g_war'), h = perkN(P, 'g_war');
  const dr = perkN(P, 'g_dr');
  const o = sh || a || h || dr ? { sh, a, h, dr } : null;
  const ex = { skel: perkN(P, 'f_no1'), rebL: perkN(P, 'f_eg1'), rebSh: perkN(P, 'f_eg2'), tdie: perkN(P, 'f_no2'), sum: perkN(P, 'f_jp2'), hunt: perkN(P, 'f2_in2'), stone: perkN(P, 'f2_cn2') };
  if (!Object.values(ex).some(Boolean)) return o;
  const out = o || { sh: 0, a: 0, h: 0, dr: 0 };
  for (const k of Object.keys(ex)) if (ex[k]) out[k] = ex[k];
  return out;
}
// знамения, которые действуют в бою (у обеих сторон одинаковые)
const omenFight = (G) => (G && (G.omen || G.omen2) ? [G.omen, G.omen2].filter((id) => id && OMEN[id] && OMEN[id].fight) : []);
// что случилось в бою по журналу: сколько погибло, сколько из них с Посмертием, сколько возродилось, сколько призвано — по сторонам
function fightStats(log) {
  const side = {}, st = { die: [0, 0], dr: [0, 0], reb: [0, 0], sum: [0, 0] };
  for (const e of log) {
    if (e.e === 'init') e.b.forEach((b, s) => { for (const m of b) side[m.u] = s; });
    else if (e.e === 'sum') { side[e.m.u] = e.s; if (e.reborn) st.reb[e.s]++; else st.sum[e.s]++; }
    else if (e.e === 'die' && side[e.u] != null) st.die[side[e.u]]++;
    else if (e.e === 'dr') st.dr[e.s]++;
  }
  return st;
}

function startRound(G) {
  G.round++;
  G.phase = 'recruit';
  if (G.round === 1 && rules3(G)) for (const P of G.players) P.armor = (HERO[P.hero] && HERO[P.hero].armor) || 0;
  if (G.round === 1 && v10(G)) for (const P of G.players) P.tide = TIDE_START;
  if (G.round === 1 && G.omen) for (const P of G.players) {
    const o = OMEN[G.omen];
    if (o.perk) P.perks = (P.perks || []).concat([o.perk]);
    if (G.omen === 'o_head') P.tier = 2;
    if (G.omen === 'o_iron') P.armor = (P.armor || 0) + 10;
  }
  // правила версии 11: второе знамение на 8-м ходу — тоже для всех до конца партии
  if (v11(G) && G.omen && !G.omen2 && G.round === OMEN2_ROUND) {
    const o2 = gameRng(G).pick(omenPool(G.v).filter((o) => o.id !== G.omen && !OMEN2_NO.includes(o.id)));
    if (o2) { G.omen2 = o2.id; if (o2.perk) for (const P of aliveP(G)) P.perks = (P.perks || []).concat([o2.perk]); }
  }
  for (const P of aliveP(G)) {
    if (v9(G)) P.tmax = maxTier(G, P);
    P.maxGold = RULES.goldAt(G.round) + perkN(P, 'p_gold') + 2 * perkN(P, 'g_gold');
    P.gold = P.maxGold;
    if (G.round > 1) P.upDisc += omenOn(G, 'o_builders') ? 2 : 1;
    P.used = false; P.sold = 0; P.ready = false; P.flash = []; P.fxl = [];
    P.cheap = omenOn(G, 'o_fair') ? 1 : 0; P.bought = 0; P.buys = 0; P.odd = G.round % 2; P.morphs = 0; P.nbb = 0; P.nbp = 0;
    P.lastCry = null; P.late = false;
    if (P.bank) { P.gold += P.bank; fxLog(P, { s: null, k: 'gold', n: P.bank }); P.bank = 0; }
    P.freeRef = (pkey(P) === 'odin' ? 1 : 0) + perkN(P, 'p_roll') + 3 * perkN(P, 'g_roll');
    for (const m of P.board) P.freeRef += relLv(m, 'r_lantern');
    if (P.frozen) rollShop(G, P, false); else rollShop(G, P, true, true);
    P.frozen = false;
    const ms = moreFrom(G, P.board, 'ne_dawn') + (omenOn(G, 'o_bells') ? 1 : 0);
    for (const m of P.board.slice()) runFxN(G, P, m, 'sot', ms, undefined, () => P.board.includes(m));
    perkFx(G, P, 'sot');
    for (let j = perkN(P, 'p_bless'); j > 0; j--) for (const m of gameRng(G).shuffle(P.board.slice()).slice(0, 2)) recruitCtx(G, P, 'hero').buff(m, 1, 1);
    if (omenOn(G, 'o_gifts') && [5, 8, 11].includes(G.round)) recruitCtx(G, P, 'hero').discover({ tier: P.tier });
    // правила версии 7: силы героев в начале хода, реликвия «Рог изобилия»
    if (v7(G)) {
      const k = pkey(P), H = recruitCtx(G, P, 'hero');
      if (k === 'tlaloc2' && P.board.length) H.buff(gameRng(G).pick(P.board), 0, 2);
      if (k === 'thoth2' && G.round % 5 === 0) H.discover({ tier: P.tier });
      if (k === 'nuwa2' && G.round % 3 === 0) H.jadeUp(1, 1);
      if (k === 'maui2') { if (!v10(G)) { if (P.won) H.gold(1); } else if (!H.tideUp(1)) H.gold(1); }
      if (k === 'matias2' && G.round % 3 === 0) H.forgeRand();
      if (k === 'konrad2' && G.round % 4 === 0) { H.forgeRand(); H.forgeRand(); }
      for (const m of P.board) { const g = hasRel(m, 'r_horn').reduce((t, x) => t + x.lv, 0); if (g) recruitCtx(G, P, m.u).gold(g); }
    }
    checkTriple(G, P);
    if (G.mods && G.mods.q && G.round === 3) offerQuests(G, P);
    if (G.mods && G.mods.b && (G.round === 6 || G.round === 9) && !P.choice) offerBoons(G, P, G.round === 6 ? 1 : 2);
    if (G.mods && G.mods.r && RELIC_ROUNDS.includes(G.round) && !P.choice) offerRelics(G, P, RELIC_ROUNDS.indexOf(G.round) + 1);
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

// выбор в Раскопках: выбранное — в руку (рука полна — обратно в пул), остальные — в пул; дальше — очередь
function takeDisc(G, P, m) {
  for (const x of P.disc) if (x !== m) poolReturn(G, x);
  P.disc = null; P.discT = null;
  if (typeof __bal !== 'undefined') __bal.buy(G, P, m.id, 1);
  if (P.hand.length < RULES.maxHand) { P.hand.push(m); P.flash.push(m.u); checkTriple(G, P); } else poolReturn(G, m);
  while (!P.disc && P.discQ && P.discQ.length) discover(G, P, P.discQ.shift());
}

// ---------- действия игрока ----------
function act(G, pid, a) {
  const r = act0(G, pid, a);
  // призванные в таверне жетоны тоже собираются в тройку
  if (r.ok && G.phase === 'recruit') { const P = playerOf(G, pid); if (P && P.alive) checkTriple(G, P); }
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
    if (v7(G)) P.pw = a.pw && HERO[a.id].power2 ? 1 : 0;
    if (G.players.every((p) => p.hero)) startRound(G);
    return { ok: true };
  }
  if (G.phase !== 'recruit') return no('Сейчас не время найма');
  if (!P.alive) return no('Вы выбыли');
  if (a.t === 'unready') { P.ready = false; return { ok: true }; }
  if (P.ready) return no('Вы уже готовы к бою');
  if (P.disc && a.t !== 'pick') return no('Сначала выберите существо');
  if (a.t === 'relic') {
    if (!P.relq || !P.relq.length) return no('Реликвии нет');
    const m = P.board.find((x) => x.u === a.u);
    if (!m) return no('Реликвию надевают на существо на столе');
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
      if (P.shop[i].sp && spellHand(G)) {
        // заклинание — в руку; at/cast — купить и сразу применить (перетащили на стол)
        if (P.hand.length >= RULES.maxHand) return no('Рука полна');
        const m = P.shop.splice(i, 1)[0];
        P.gold -= cost; P.buys = (P.buys || 0) + 1;
        P.hand.push(m);
        if (typeof __bal !== 'undefined') __bal.buy(G, P, m.id, 0);
        if (a.at != null || a.cast) { const r = act(G, pid, { t: 'play', u: m.u, tg: a.tg }); if (!r.ok) P.flash = [m.u]; return { ok: true, why: r.ok ? '' : r.why }; }
        P.flash.push(m.u);
        return { ok: true };
      }
      if (P.shop[i].sp) {
        // версия 4 и раньше: заклинание действует сразу
        const sp = SPELL[P.shop[i].id];
        const why = sp.can ? sp.can(P) : '';
        if (why) return no(why);
        const m = P.shop.splice(i, 1)[0];
        P.gold -= cost; P.buys = (P.buys || 0) + 1;
        fxLog(P, { s: m.u, k: 'spell', id: m.id });
        castSpell(G, P, m.id, m.u);
        return { ok: true };
      }
      if (P.hand.length >= RULES.maxHand) return no('Рука полна');
      const m = P.shop.splice(i, 1)[0];
      P.gold -= cost; P.buys = (P.buys || 0) + 1;
      P.cheap = 0; P.bought = (P.bought || 0) + 1;
      P.hand.push(m);
      if (typeof __bal !== 'undefined') __bal.buy(G, P, m.id, 0);
      // «Ворота Иштар»: следующее купленное существо получает +2/+2
      if (P.nbb) { recruitCtx(G, P, 'hero').buff(m, P.nbb, P.nbb); P.nbb = 0; }
      // «Торговец ядами»: следующее купленное существо получает Яд
      if (P.nbp > 0) { P.nbp--; if (!m.kw.poison) recruitCtx(G, P, 'hero').give(m, 'poison'); }
      questEv(G, P, 'buy');
      if (pkey(P) === 'enki' && P.bought === 1) recruitCtx(G, P, 'hero').buff(m, 0, 2);
      for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'bought', m);
      perkFx(G, P, 'bought', m);
      checkTriple(G, P);
      // купить и сразу выставить или слить (перетащили из витрины на стол)
      if (a.onto != null && P.hand.includes(m) && CARD[m.id].merge) return act(G, pid, { t: 'play', u: m.u, onto: a.onto });
      if (a.at != null && P.hand.includes(m) && P.board.length < RULES.maxBoard) return act(G, pid, { t: 'play', u: m.u, at: a.at });
      return { ok: true };
    }
    case 'sell': {
      const i = find(P.board, a.u);
      if (i < 0) return no('Нет такого существа на столе');
      const m = P.board.splice(i, 1)[0];
      // Весы торговца и «Щедрый скупщик»: +1 только у первых двух продаж за ход (19.12.2026: иначе «купил — продал» давало золото без конца)
      P.gold += sellBase(G, P);
      questEv(G, P, 'sell');
      if (pkey(P) === 'anubis') { P.gold += 1; fxLog(P, { s: 'hero', k: 'gold', n: 1 }); }
      P.sold++;
      runFx(G, P, m, 'sell');
      afterGone(G, P, m);
      // реликвия «Кошель мародёра»
      for (const x of P.board) { const k = relLv(x, 'r_loot'); if (k) recruitCtx(G, P, x.u).buff(x, k, k); }
      poolReturn(G, m);
      return { ok: true };
    }
    case 'play': {
      const i = find(P.hand, a.u);
      if (i < 0) return no('Нет такого существа в руке');
      const m0 = P.hand[i];
      // заклинание из руки: условие проверяем без него самого в руке (Раскопкам нужно место)
      if (m0.sp && SPELL[m0.id].item) {
        // вещь (правила версии 12): надевается на выбранное существо (без выбора — на самое сильное)
        if (!P.board.length) return no('Вещь надевают на существо на столе');
        let t = a.tg != null ? P.board.find((x) => x.u === a.tg) : null;
        if (a.tg != null && !t) return no('Нет такого существа на столе');
        if (!t) t = P.board.reduce((b, x) => (x.atk + x.hp > b.atk + b.hp ? x : b));
        P.hand.splice(i, 1);
        equipItem(G, P, t, m0.id, m0.u);
        return { ok: true };
      }
      if (m0.sp) {
        const sp = SPELL[m0.id];
        P.hand.splice(i, 1);
        const why = sp.can ? sp.can(P) : '';
        if (why) { P.hand.splice(i, 0, m0); return no(why); }
        // на выбранное существо (правила версии 8): цель должна подходить; без цели — случайная подходящая
        let tg = null;
        if (sp.tg && v8(G) && a.tg != null) {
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
        const m = P.hand.splice(i, 1)[0];
        host.atk += m.atk; host.hp += m.hp;
        for (const k of Object.keys(m.kw)) host.kw[k] = 1;
        const dr = (m.dr || []).slice();
        if (CARD[m.id].mdr) for (let j = 0; j < (m.g ? 2 : 1); j++) dr.push(CARD[m.id].mdr);
        host.dr = (host.dr || []).concat(dr);
        host.mg = (host.mg || []).concat([{ id: m.id, g: m.g }], m.mg || []);
        if (m.rel && m.rel.length) host.rel = (host.rel || []).concat(m.rel);
        if (m.eq && m.eq.length) host.eq = (host.eq || []).concat(m.eq);
        if (!P.flash.includes(host.u)) P.flash.push(host.u);
        fxLog(P, { s: m.u, t: host.u, k: 'merge', a: m.atk, h: m.hp, kw: Object.keys(m.kw)[0] || null });
        questEv(G, P, 'play');
        for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'afterPlay', m);
        if (m.g) discover(G, P, { tier: nextTier(G, P), why: 'gold' });
        return { ok: true };
      }
      if (P.board.length >= RULES.maxBoard) return no('На столе нет места');
      const m = P.hand.splice(i, 1)[0];
      const at = Math.max(0, Math.min(P.board.length, a.at == null ? P.board.length : a.at | 0));
      P.board.splice(at, 0, m);
      P.flash.push(m.u);
      questEv(G, P, 'play');
      if (CARD[m.id].fx.play) {
        if (m.id !== 'ne_jack') P.lastCry = m.id;
        questEv(G, P, 'cry');
        const mb = moreFrom(G, P.board, 'gr_bard', m), pc = perkN(P, 'g_cry') + (CARD[m.id].tribe === 'gr' ? perkN(P, 'f_gr2') : 0);
        runFxN(G, P, m, 'play', stackRep(G) ? mb + pc : Math.max(mb, pc ? 1 : 0), undefined, () => P.board.includes(m));
      }
      for (const x of P.board.slice()) if (x !== m && P.board.includes(x)) runFx(G, P, x, 'afterPlay', m);
      if (P.board.includes(m)) perkFx(G, P, 'play', m);
      if (m.g) discover(G, P, { tier: nextTier(G, P), why: 'gold' });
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
      questEv(G, P, 'roll');
      for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'roll');
      return { ok: true };
    }
    case 'freeze': { P.frozen = !P.frozen; return { ok: true }; }
    case 'up': {
      const lock = upLock(G, P);
      if (lock) return no(lock);
      const c = upCost(P, G);
      if (P.gold < c) return no('Не хватает золота');
      P.gold -= c; P.tier++; P.upDisc = 0;
      questEv(G, P, 'up');
      questEv(G, P, 'tier', P.tier);
      if (pkey(P) === 'athena') fxLog(P, { s: 'hero', k: 'disc' });
      if (pkey(P) === 'thoth') { fxLog(P, { s: 'hero', k: 'find' }); discover(G, P, { tier: P.tier - 1 }); }
      return { ok: true };
    }
    case 'power': {
      const ps = powerState(G, P);
      if (!ps.active) return no('У этого героя сила действует сама');
      if (!ps.can) return no(ps.why);
      P.gold -= ps.cost; P.used = true;
      const R = recruitCtx(G, P, 'hero');
      const k = pkey(P);
      const best = (l, f) => l.reduce((b, x) => (b && f(b) >= f(x) ? b : x), null);
      if (k === 'hercules') { const pool = P.board.slice(); for (let j = 0; j < 2 && pool.length; j++) { const t = R.rand(pool); pool.splice(pool.indexOf(t), 1); R.buff(t, 1, 1); } }
      else if (k === 'hel') R.addDr(R.rand(P.board), 'shade');
      else if (k === 'ra') R.give(R.rand(P.board.filter((m) => !m.kw.shield)), 'shield');
      else if (k === 'babayaga') {
        const bt = Math.max(1, P.tier - 1);
        let id = poolDraw(G, bt, 1, bt)[0];
        if (!id) id = poolDraw(G, bt, 1)[0];
        if (id) { const m = mkMinion(G, id, 0); P.hand.push(m); P.flash.push(m.u); fxLog(P, { s: 'hero', t: m.u, k: 'card' }); checkTriple(G, P); }
      }
      else if (k === 'amaterasu') { const t = R.summon('tk_hito', 0); if (t && P.tier > 1) R.buff(t, P.tier - 1, P.tier - 1); }
      else if (k === 'tonatiuh') {
        const l = P.board[0], rt = P.board[P.board.length - 1];
        const a2 = l.atk, h2 = l.hp;
        if (R.sacrifice(l) && P.board.includes(rt)) R.buff(rt, a2, h2);
      }
      else if (k === 'xochiquetzal') { if (R.sacrifice(P.board[0])) R.gold(4); }
      else if (k === 'freya') R.bank(3);
      else if (k === 'morrigan') R.addSpell();
      else if (k === 'nuwa') R.jade(R.rand(P.board), 1);
      else if (k === 'jadeemperor') R.jadeUp(1, 1);
      else if (k === 'gilgamesh') R.shopNow(2, 2);
      else if (k === 'rostam') R.consume(R.rand(P.board));
      else if (k === 'scheherazade') {
        const id = P.shop.length >= SHOP_MAX ? null : poolDraw(G, P.tier, 1, P.tier)[0] || poolDraw(G, P.tier, 1)[0];
        if (id) { const m = mkMinion(G, id, 0); if (P.shopBuff) { m.atk += P.shopBuff.a; m.hp += P.shopBuff.h; } P.shop.splice(P.shop.filter((x) => !x.sp).length, 0, m); P.flash.push(m.u); fxLog(P, { s: 'hero', t: m.u, k: 'card' }); }
      }
      // правила версии 7: вторые силы и новые герои
      else if (k === 'hercules2') R.buff(best(P.board, (x) => x.atk), 2, 1);
      else if (k === 'odin2') R.discover({ tier: nextTier(G, P) });
      else if (k === 'anubis2') R.give(best(P.board.filter((m) => !m.kw.reborn), (x) => x.atk), 'reborn');
      else if (k === 'izanami2') R.addDr(R.rand(P.board), 'hito2');
      else if (k === 'susanoo2') R.buff(P.board[0], 3, 2);
      else if (k === 'tonatiuh2') R.buff(P.board[P.board.length - 1], 2, 2);
      else if (k === 'xochiquetzal2') R.buff(R.rand(P.board), 1, 1);
      else if (k === 'sadko2') R.discover({ tier: Math.max(1, P.tier - 1) });
      else if (k === 'dagda2') R.castRandom();
      else if (k === 'jadeemperor2') for (const m of P.board.filter((x) => CARD[x.id].tribe === 'cn')) R.jade(m, 1);
      else if (k === 'gilgamesh2') { const t = best(P.shop.filter((x) => !x.sp), (x) => x.atk); if (t) { t.atk += 4; t.hp += 4; P.flash.push(t.u); fxLog(P, { s: 'hero', t: t.u, k: 'buff', a: 4, h: 4 }); } }
      else if (k === 'enki2') R.shopBuff(0, 1);
      else if (k === 'pele2') R.buff(best(P.board, (x) => -x.atk), 2, 2);
      else if (k === 'durga') R.give(R.rand(P.board.filter((m) => !m.kw.thorns)), 'thorns');
      else if (k === 'vishnu') R.morph(R.rand(P.board.filter((m) => CARD[m.id].tribe === 'in' && CARD[m.id].tier < 6)));
      else if (k === 'maui') {
        const t = best(P.shop.filter((x) => !x.sp), (x) => x.atk);
        P.shop.splice(P.shop.indexOf(t), 1); P.hand.push(t); P.flash.push(t.u);
        fxLog(P, { s: 'hero', t: t.u, k: 'card' });
        checkTriple(G, P);
      }
      // правила версии 12: герои Гномов, Оборотней и Гильдии
      else if (k === 'hilda') R.give(R.rand(P.board.filter((m) => !m.kw.stone)), 'stone');
      else if (k === 'grimbold2') { for (const m of P.board) if (m.kw.stone) R.buff(m, 1, 1); }
      else if (k === 'ranulf') { const t = best(P.board, (x) => x.atk); if (t.kw.hunt) R.buff(t, 1, 1); else R.give(t, 'hunt'); }
      else if (k === 'rowena') { const t = R.summon('tk_wolfpet', 0); if (t && P.tier > 1) R.buff(t, P.tier - 1, P.tier - 1); }
      else if (k === 'konrad') R.forgeRand();
      else if (k === 'matias') { const t = P.board.reduce((b, x) => (eqN(x) > eqN(b) ? x : b), P.board[0]); const n = Math.max(1, eqN(t)); R.buff(t, n, n); }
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
    for (let guard = 0; P.disc && guard < 20; guard++) takeDisc(G, P, P.disc[0]);
    autoChoice(G, P);
    P.flash = []; P.fxl = []; P.late = true;
    autoRelics(G, P);
    // «В конце хода»: запоминаем стол до и что сделало каждое существо — экран покажет это перед боем
    const before = clone(P.board);
    const me = moreFrom(G, P.board, 'ne_dusk') + (omenOn(G, 'o_bells') ? 1 : 0), sl2 = perkN(P, 'f_sl2');
    for (const m of P.board.slice()) runFxN(G, P, m, 'eot', me + (sl2 && CARD[m.id].tribe === 'sl' ? sl2 : 0), undefined, () => P.board.includes(m));
    perkFx(G, P, 'eot');
    for (const m of P.hand.slice()) if (!m.sp) runFx(G, P, m, 'hand');
    if (perkN(P, 'g_eot')) for (const m of P.board) recruitCtx(G, P, 'hero').buff(m, perkN(P, 'g_eot'), perkN(P, 'g_eot'));
    if (v7(G)) {
      const k = pkey(P), H = recruitCtx(G, P, 'hero');
      if (k === 'veles2' && P.odd && P.board.length) H.buff(P.board.reduce((b, x) => (b.atk <= x.atk ? b : x)), 1, 1);
      if (k === 'scheherazade2') { const t = H.rand(P.hand.filter((x) => !x.sp)); if (t) H.buff(t, 3, 3); }
      if (k === 'hilda2') { const l = P.board.filter((m) => m.kw.stone); if (l.length) H.buff(l.reduce((b, x) => (b.atk <= x.atk ? b : x)), 1, 1); }
      // реликвия «Кольцо роста»
      for (const m of P.board) { const g = hasRel(m, 'r_ring').reduce((t, x) => t + x.lv, 0); if (g) recruitCtx(G, P, m.u).buff(m, g, g); }
    }
    if (P.quest && QUEST[P.quest.id].ev === 'tribe') { const cnt = {}; for (const m of P.board) { const t = CARD[m.id].tribe; if (t !== 'ne') cnt[t] = (cnt[t] || 0) + 1; } questEv(G, P, 'tribe', Math.max(0, ...Object.values(cnt))); }
    // задачи «закончите ход с…» (правила версии 11)
    if (P.quest && !P.quest.done) {
      const ev = QUEST[P.quest.id].ev, j = jadeOf(P), sb = P.shopBuff || { a: 0, h: 0 };
      const st = { full: P.board.length, big: Math.max(0, ...P.board.map((m) => Math.min(m.atk, m.hp))), power: sum(P.board, (m) => m.atk), jade: Math.min(j.a, j.h), shopb: sb.a, tide: P.tide || 0, stone: P.board.filter((m) => m.kw.stone).length };
      if (st[ev] != null) questEv(G, P, ev, st[ev]);
    }
    // Раскопки из «В конце хода» не ждут: берётся первое
    for (let guard = 0; P.disc && guard < 20; guard++) takeDisc(G, P, P.disc[0]);
    let rest = P.gold; // неистраченное: одно и то же золото дважды не переносится
    if (pkey(P) === 'sadko' && rest > 0) { const n = Math.min(RULES.bankMax, rest); rest -= n; P.bank = (P.bank || 0) + n; fxLog(P, { s: 'hero', k: 'bank', n }); }
    // Хранитель казны (7-й уровень): неистраченное золото — на следующий ход
    { const tr = P.board.find((m) => m.id === 'mg_treasurer'), kg = moreFrom(G, P.board, 'mg_treasurer'); if (tr && rest > 0) { const n = Math.min(rest, 5 * kg); P.bank = (P.bank || 0) + n; fxLog(P, { s: tr.u, k: 'bank', n }); } }
    P.eot = P.fxl.length ? { round: G.round, board: before, log: P.fxl } : null;
    P.fxl = [];
  }
  const om = omenFight(G);
  const side = (P) => ({ board: P.board, tier: P.tier, hero: P.hero, pw: pkey(P), tide: tideFor(G, P), ven: v10(G), rep: goldRep(G), stack: stackRep(G), jade: jadeOf(P), perk: perkSide(G, P), om, casts: P.casts || 0 });
  G.fights = [];
  // ограничение урона за бой: 5 / 10 / 15 по ходам, пока живых больше четырёх; броня принимает урон первой
  const cap = rules3(G) && !omenOn(G, 'o_blood') && aliveP(G).length > RULES.capTop ? RULES.cap(G.round) : Infinity;
  const hurt = (P, d) => { const a = Math.min(P.armor || 0, d); P.armor = (P.armor || 0) - a; P.hp -= d - a; };
  for (const [a, b] of G.pairs) {
    const A = playerOf(G, a);
    let Bs, B = null;
    if (b === -1) {
      if (G.ghost) Bs = { board: G.ghost.board, tier: G.ghost.tier, hero: G.ghost.hero, pw: G.ghost.pw, tide: v10(G) ? G.ghost.tide || 0 : tideOf(G), ven: v10(G), rep: goldRep(G), stack: stackRep(G), jade: G.ghost.jade, perk: G.ghost.perk, om, casts: G.ghost.casts || 0 };
      else { const o = r.pick(aliveP(G).filter((p) => p.pid !== a)); Bs = o ? { board: clone(o.board), tier: o.tier, hero: o.hero, pw: pkey(o), tide: tideFor(G, o), ven: v10(G), rep: goldRep(G), stack: stackRep(G), jade: stackRep(G) ? jadeOf(o) : undefined, perk: stackRep(G) ? perkSide(G, o) : undefined, om, casts: o.casts || 0 } : { board: [], tier: 1, hero: null }; }
    } else B = playerOf(G, b);
    const res = runCombat(side(A), B ? side(B) : Bs, r.int(4294967296));
    // «Перемирие» (правила версии 11): урон вдвое меньше, с округлением вверх
    const dmg0 = omenOn(G, 'o_truce') && res.dmg > 0 ? Math.max(1, res.dmg - 2) : res.dmg;
    const dmg1 = Math.min(dmg0, cap);
    // Страж Подгорья (7-й уровень, правила версии 12): проигравший с ним на столе получает вдвое меньше
    const LP = res.w === 0 ? B : res.w === 1 ? A : null;
    const dmg = LP && LP.board.some((m) => m.id === 'dw_warden') ? Math.ceil(dmg1 / 2) : dmg1;
    const pre = { [a]: [A.hp, A.armor || 0] };
    if (B) pre[b] = [B.hp, B.armor || 0];
    const f = { round: G.round, a, b, w: res.w, dmg, full: dmg0 > dmg1 ? dmg0 : 0, pre, log: res.log, ghost: b === -1 ? (G.ghost ? { name: G.ghost.name, hero: G.ghost.hero, pw: G.ghost.pw && G.ghost.pw !== G.ghost.hero ? 1 : 0 } : { name: 'Отражение', hero: null }) : null };
    G.fights.push(f);
    const fi = { round: G.round, i: G.fights.length - 1 };
    A.fight = fi; A.hist.push(b);
    if (B) { B.fight = fi; B.hist.push(a); }
    if (res.w === 0) { if (B) { hurt(B, dmg); B.losses++; } A.wins++; questEv(G, A, 'win'); }
    else if (res.w === 1) { hurt(A, dmg); A.losses++; if (B) { B.wins++; questEv(G, B, 'win'); } }
    A.won = res.w === 0 ? 1 : 0;
    if (B) B.won = res.w === 1 ? 1 : 0;
    // правила версии 12: что бой изменил навсегда (Охота, закалка, Вождь павших), Добыча, Дракон-скопидом
    [[A, 0], [B, 1]].forEach(([X, s]) => {
      if (!X || !res.perm) return;
      for (const u of Object.keys(res.perm[s])) { const m = X.board.find((x) => x.u === +u), d = res.perm[s][u]; if (m) { m.atk += d.a; m.hp += d.h; } }
      if (res.prey[s]) { X.prey = (X.prey || 0) + res.prey[s]; questEv(G, X, 'hunt', res.prey[s]); }
      if (X.won) { const hd = moreFrom(G, X.board, 'pe_hoarder'); if (hd) X.bank = (X.bank || 0) + 3 * hd; }
    });
    // правила версии 11: задачи по бою, серия побед, «Военная добыча»
    if (v11(G)) {
      const fs = fightStats(res.log);
      [[A, 0], [B, 1]].forEach(([X, s]) => {
        if (!X) return;
        X.streak = X.won ? (X.streak || 0) + 1 : 0;
        questEv(G, X, 'streak', X.streak);
        if (res.w === 1 - s) questEv(G, X, 'lose');
        if (X.won && fs.die[s] <= 1) questEv(G, X, 'flaw');
        questEv(G, X, 'sum', fs.sum[s]);
        questEv(G, X, 'kill', fs.die[1 - s]);
        questEv(G, X, 'drdie', fs.dr[s]);
        questEv(G, X, 'reb', fs.reb[s]);
        if (X.won && omenOn(G, 'o_spoils')) X.bank = (X.bank || 0) + 1;
      });
    }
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
    if (v7(G)) G.ghost.pw = pkey(p);
    if (v10(G)) G.ghost.tide = p.tide || 0;
    if (v12(G)) G.ghost.casts = p.casts || 0;
    // v4: у призрака остаются его Самоцвет и Дары (Знамения через Дары тоже)
    if (stackRep(G)) { G.ghost.jade = jadeOf(p); G.ghost.perk = perkSide(G, p); }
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

// что видит игрок pid (по сети уходит именно это: чужие витрины и руки не видны)
function viewFor(G, pid) {
  const P = playerOf(G, pid);
  const ps = P ? powerState(G, P) : { active: false };
  const me = P ? {
    pid: P.pid, name: P.name, hero: P.hero, pw: P.pw || 0, heroOpts: P.heroOpts, hp: P.hp, armor: P.armor || 0, tier: P.tier, gold: P.gold, maxGold: P.maxGold,
    upCost: upCost(P, G), upMax: maxTier(G, P), upLock: upLock(G, P), rollCost: rollCost(P), shop: P.shop, board: P.board, hand: P.hand, frozen: P.frozen, ready: P.ready,
    alive: P.alive, place: P.place, disc: P.disc, discT: P.discT || null, flash: P.flash, fxl: P.fxl || [], eot: P.eot || null, power: ps, bot: P.bot,
    buyCost: buyCost(P), jade: jadeOf(P), shopBuff: P.shopBuff || { a: 0, h: 0 }, casts: P.casts || 0, bank: P.bank || 0, cheap: P.cheap || 0, freeRef: P.freeRef || 0, bought: P.bought || 0,
    buys: P.buys || 0, buyMax: buyCap(G) ? buyMax(G) : null, sold: P.sold || 0,
    spCost: Object.fromEntries(P.shop.filter((m) => m.sp).map((m) => [m.u, buyCost(P, m, G)])),
    perks: P.perks || [], quest: P.quest || null, choice: P.choice || null, relq: P.relq || [], morphs: P.morphs || 0, morphAll: P.morphAll || 0,
    prey: P.prey || 0, tideMax: tideMax(G, P),
  } : null;
  let f = P && P.fight && G.fights[P.fight.i] && G.fights[P.fight.i].round === P.fight.round ? G.fights[P.fight.i] : null;
  if (!f && P && P.lastFight && P.fight && P.lastFight.round === P.fight.round) f = P.lastFight;
  return {
    v: G.v, round: G.round, phase: G.phase, me, mods: G.mods || null,
    tide: v10(G) ? (P ? P.tide || 0 : 0) : v7(G) ? tideOf(G) : null, tideDir: v10(G) ? 0 : v7(G) ? tideDir(G) : 0, tide10: v10(G), rated: !!G.rated, omen: G.omen || null, omen2: G.omen2 || null, tribes: G.tribes || ['gr', 'no', 'eg', 'sl'],
    opp: P ? nextOpp(G, pid) : null,
    ghost: G.ghost ? { name: G.ghost.name, hero: G.ghost.hero, pw: G.ghost.pw && G.ghost.pw !== G.ghost.hero ? 1 : 0 } : null,
    players: G.players.map((p) => ({ pid: p.pid, name: p.name, hero: p.hero, pw: p.pw || 0, hp: p.hp, armor: p.armor || 0, tier: p.tier, alive: p.alive, place: p.place, ready: p.ready, bot: p.bot, rating: p.rating, style: p.botStyle, wins: p.wins, losses: p.losses, last: p.hist.length ? p.hist[p.hist.length - 1] : null,
      // модуль (правила версии 11 — видно у соперников по нажатию на героя): Дары и Подвиг; реликвии — на столе в boards
      ...(G.mods ? { perks: p.perks || [], quest: p.quest ? { id: p.quest.id, n: p.quest.n, need: p.quest.need, r: p.quest.r, done: p.quest.done, d: p.quest.d || 0, g: p.quest.g || 0 } : null } : {}) })),
    boards: G.boards,
    fight: f ? { round: f.round, a: f.a, b: f.b, w: f.w, dmg: f.dmg, full: f.full || 0, pre: f.pre || null, log: f.log, ghost: f.ghost, side: f.a === pid ? 0 : 1 } : null,
  };
}
