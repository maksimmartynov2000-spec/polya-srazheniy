// Проверка движка: правила боя, каждое свойство существ и героев, таверна (золото, пул, тройки, улучшение),
// и прогон целых партий ботами с проверкой, что ничего не теряется и не ломается.
// Запуск: node tests/engine.js          node tests/engine.js 50 — меньше партий (быстро)
const { load } = require('./load');
const { Worker } = require('worker_threads');
const E = load();
// партии ботов (tests/bots.js) идут в рабочих потоках, пока здесь проверяются правила; итоги — в конце файла
const N = +(process.argv[2] || 300);
const BOTS = (() => {
  const M = Math.max(24, Math.min(60, N)), jobs = [];
  const add = (kind, n, step) => { for (let i = 0; i < n; i += step) jobs.push({ kind, from: i, to: Math.min(n, i + step) }); };
  add('smart', M, 4); add('mods', M, 5); add('same', 2, 1); add('plain', N, 10);
  const sum = (a, b) => (Array.isArray(a) ? (typeof a[0] === 'number' || typeof b[0] === 'number' ? a.map((x, i) => x + b[i]) : a.concat(b)) : typeof a === 'number' ? a + b : typeof a === 'object' ? Object.keys(Object.assign({}, a, b)).reduce((o, k) => { o[k] = a[k] == null ? b[k] : b[k] == null ? a[k] : sum(a[k], b[k]); return o; }, {}) : a);
  const res = {}, n = Math.min(4, Math.max(2, require('os').cpus().length));
  return Promise.all(Array.from({ length: n }, () => new Promise((done, fail) => {
    const w = new Worker(require('path').join(__dirname, 'bots.js'));
    const next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); done(); } };
    w.on('message', (S) => { const mr = Math.max(S.maxR || 0, (res[S.kind] || {}).maxR || 0); res[S.kind] = res[S.kind] ? sum(res[S.kind], S) : S; if (mr) res[S.kind].maxR = mr; next(); });
    w.on('error', fail); next();
  }))).then(() => res);
})();
const { CARD, HERO, HERO_LIST, RULES, runCombat, newGame, act, resolveRound, viewFor, POOL_IDS, cardText } = E;

// i-е число {…} из текста карты: проверки сверяют поведение с тем, что карта обещает
const TX = (id, i) => +[...CARD[id].text.matchAll(/\{(\d+)\}/g)][i || 0][1];

// Учебные карты: простые существа только для тестов (в игре их нет), чтобы проверки правил не зависели от списка карт
const FIX = [
  { id: 't_guard', name: 'Учебный страж', tribe: 'no', tier: 1, atk: 2, hp: 3, kw: ['taunt'], text: '' },
  { id: 't_cry', name: 'Учебный клич', tribe: 'no', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> другое случайное ваше существо получает +{1}/+{1}.',
    fx: { play(R, m, n) { const t = R.rand(R.others(m)); if (t) R.buff(t, n, n); } } },
  { id: 't_undead', name: 'Учебный мертвец', tribe: 'jp', tier: 1, atk: 2, hp: 3, text: '<b>Посмертие:</b> призывает Призрачного воина {2}/{2}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_skel', n > 1); } } },
  { id: 't_bun', name: 'Учебный росток', tribe: 'az', tier: 1, atk: 1, hp: 1, text: '<b>В конце хода:</b> получает +{1}/+{1}.', fx: { eot(R, m, n) { R.buff(m, n, n); } } },
  { id: 't_dawn', name: 'Учебный казначей', tribe: 'no', tier: 1, atk: 1, hp: 2, text: '<b>В начале хода:</b> вы получаете {1} золотой.', fx: { sot(R, m, n) { R.gold(n); } } },
  // по одной на фракцию: механики фракций действуют только на своих (t_guard — Северянин)
  ...['jp', 'az', 'ce', 'cn', 'me', 'pe', 'in', 'rb', 'va', 'ne'].map((t) => ({ id: 't_' + t, name: 'Учебный ' + t, tribe: t, tier: 1, atk: 2, hp: 3, text: '' })),
];
for (const c of FIX) { c.kw = c.kw || []; c.fx = c.fx || {}; CARD[c.id] = c; POOL_IDS.push(c.id); }
const unfix = () => { for (const c of FIX) { delete CARD[c.id]; POOL_IDS.splice(POOL_IDS.indexOf(c.id), 1); } }; // перед партиями ботов

let fails = 0, passed = 0;
function ok(cond, what) { if (cond) passed++; else { fails++; console.log('  ✗ ' + what); } }
const eq = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ждали ${JSON.stringify(b)}, получили ${JSON.stringify(a)}`);

let U = 1;
function m(id, o) {
  const c = CARD[id];
  if (!c) { ok(false, 'нет карты ' + id); return m('t_guard', o); }
  const g = o && o.g ? 1 : 0;
  const kw = {};
  for (const k of c.kw) kw[k] = 1;
  const x = { u: U++, id, atk: c.atk * (g ? 2 : 1), hp: c.hp * (g ? 2 : 1), g, kw, dr: [] };
  // kw в o заменяет свойства карты целиком (kw: {} — без свойств)
  return Object.assign(x, o || {}, { kw: o && o.kw ? Object.assign({}, o.kw) : kw });
}
const side = (board, tier, hero) => ({ board, tier: tier || 1, hero: hero || null });
const dummy = (atk, hp, o) => m('t_guard', Object.assign({ atk, hp, kw: {} }, o || {})); // существо без свойств с нужными числами
const dt = (t, atk, hp, o) => m('t_' + t, Object.assign({ atk, hp, kw: {} }, o || {})); // то же, но нужной фракции
const fight = (a, b, seed, ta, tb, ha, hb) => runCombat(side(a, ta, ha), side(b, tb, hb), seed == null ? 1 : seed);
const ev = (res, e) => res.log.filter((x) => x.e === e);
console.log('Бой:');
{
  const r = fight([m('t_guard', { atk: 3, hp: 3 })], [m('t_guard', { atk: 1, hp: 1 })]);
  eq([r.w, r.dmg], [0, 2], 'простой бой: победа, урон = уровень таверны + уровень выжившего');
}
{
  const r = fight([m('t_guard', { atk: 1, hp: 1 })], [m('t_guard', { atk: 1, hp: 1 })]);
  eq([r.w, r.dmg], [-1, 0], 'оба погибли — ничья без урона');
}
{
  const r = fight([m('t_guard', { atk: 0, hp: 5, kw: {} })], [m('t_guard', { atk: 0, hp: 5, kw: {} })]);
  eq(r.w, -1, 'никто не может атаковать — ничья');
}
for (let s = 1; s <= 30; s++) {
  const t = m('t_guard', { atk: 1, hp: 10 });
  const r = fight([m('t_bun', { atk: 1, hp: 50 })], [m('t_bun', { atk: 0, hp: 50 }), t, m('t_bun', { atk: 0, hp: 50 })], s);
  const died = r.log.findIndex((e) => e.e === 'die' && e.u === t.u);
  const before = died < 0 ? r.log : r.log.slice(0, died);
  ok(before.filter((a) => a.e === 'att' && r.log[0].b[0].some((x) => x.u === a.u)).every((a) => a.t === t.u), 'Провокация: пока жив, атакуют только существо с Провокацией (зерно ' + s + ')');
  if (s > 3) break;
}
{
  const a = dummy(1, 1, { kw: { shield: 1 } });
  const r = fight([a], [m('t_guard', { atk: 5, hp: 1, kw: {} })], 2);
  eq(r.w, 0, 'Щит поглощает удар 5, существо с 1 здоровьем побеждает');
  ok(ev(r, 'kw').some((e) => e.u === a.u && e.k === 'shield' && e.v === 0), 'Щит исчезает после удара');
}
{
  const r = fight([dummy(1, 30, { kw: { poison: 1 } })], [dummy(1, 100)]);
  eq(r.w, 0, 'Яд убивает существо со 100 здоровьем');
}
{
  const a = dummy(1, 3, { kw: { shield: 1 } });
  const r = fight([dummy(1, 30, { kw: { poison: 1 } })], [a]);
  eq(r.w, 0, 'Яд против Щита: Щит снимается, второй удар добивает');
  ok(ev(r, 'att').length >= 2, 'Яд против Щита: понадобилось две атаки');
}
{
  const r = fight([m('va_ancient', { atk: 2, hp: 3, kw: { reborn: 1 } })], [dummy(3, 3)], 5);
  const s = ev(r, 'sum')[0];
  ok(s && s.reborn && s.m.hp === 1 && s.m.atk === CARD.va_ancient.atk && !s.m.kw.reborn, 'Возрождение: возвращается с 1 здоровьем, базовой атакой и без Возрождения');
}
{
  const d = m('t_undead');
  const r = fight([d, m('t_guard', { atk: 0, hp: 50, kw: {} })], [m('t_guard', { atk: 9, hp: 99, kw: {} })], 3);
  const s = ev(r, 'sum')[0];
  ok(s && s.m.id === 'tk_skel' && s.i === 0, 'Посмертие: Призрачный воин встаёт на место погибшего (слева)');
}
{
  const r = fight([m('t_guard', { atk: 1, hp: 50, kw: { wind: 1 } })], [m('t_guard', { atk: 0, hp: 50, kw: {} })], 1);
  const first = ev(r, 'att').slice(0, 2).map((a) => a.u);
  ok(first[0] === first[1], 'Ярость: атакует дважды подряд');
}
{
  const r = fight([m('jp_kappa', { atk: 1, hp: 1 }), m('no_norns', { atk: 0, hp: 99 })], [dummy(9, 99)], 1);
  eq(ev(r, 'sum').filter((s) => s.m.id === 'tk_hito').length, 4, 'Пряхи судьбы: Посмертие Костяного барабанщика сработало дважды (4 Скелета)');
}
{
  const many = [m('jp_kappa', { atk: 1, hp: 1, g: 1 })];
  for (let i = 0; i < 6; i++) many.push(dummy(0, 99));
  const r = fight(many, [dummy(99, 999, { kw: { taunt: 1 } })], 1);
  ok(ev(r, 'sum').length <= 1, 'Призыв не выходит за 7 существ на столе');
}
{
  const r = fight([m('t_guard', { atk: 0, hp: 10, kw: {} })], [m('t_guard', { atk: 0, hp: 3, kw: {} })], 1, 1, 1, 'thor');
  ok(ev(r, 'hit').some((h) => h.d === 3), 'Тор: в начале боя 3 урона');
}
{
  const a = [m('nv_ship'), m('va_count'), m('jp_umibozu')], b = [m('iw_packlead'), m('nv_giant'), m('dw_brawler')];
  eq(fight(a, b, 77).log, fight(a, b, 77).log, 'Тот же бой с тем же зерном идёт одинаково');
}
{
  const a = [m('t_guard', { atk: 2, hp: 2 }), m('t_bun')], b = [];
  const r = fight(a, b, 1, 3);
  eq([r.w, r.dmg], [0, 3 + 1 + 1], 'Пустой стол соперника: урон = таверна 3 + уровни двух существ');
}
// все существа: бой каждого с каждым без ошибок, журнал согласован (события ссылаются на существ на столе)
{
  let bad = 0;
  const ids = E.CARD_LIST.map((c) => c.id);
  for (let i = 0; i < ids.length; i++) {
    for (let g = 0; g < 2; g++) {
      const a = ids.slice(i, i + 7).map((id) => m(id, { g }));
      const b = ids.slice((i * 7) % ids.length, (i * 7) % ids.length + 7).map((id) => m(id));
      try {
        const r = fight(a, b, i * 31 + g);
        const on = new Set(r.log[0].b[0].concat(r.log[0].b[1]).map((x) => x.u));
        for (const e of r.log) {
          if (e.e === 'sum') on.add(e.m.u);
          if (['att', 'hit', 'buf', 'kw', 'heal', 'rec', 'beast', 'steal', 'read', 'breath'].includes(e.e) && !on.has(e.u)) bad++;
          if (e.e === 'att' && !on.has(e.t)) bad++;
          if (e.e === 'die') on.delete(e.u);
        }
        const end = r.log[r.log.length - 1];
        if (end.e !== 'end') bad++;
      } catch (err) { bad++; console.log(err); }
    }
  }
  eq(bad, 0, 'Все существа в бою: без ошибок, события только о существах на столе');
}

console.log('Таверна:');
const NAMES8 = (bots) => Array.from({ length: 8 }, (_, i) => ({ name: 'И' + i, bot: i === 0 ? 0 : (bots || 2) }));
function solo(seed) {
  const G = newGame({ seed, players: NAMES8(), tribes: E.TRIBE_IDS.slice() });
  const P = G.players[0];
  P.heroOpts[0] = 'freya'; // сила Фрейи — на кнопке и сама ничего не меняет: проверки не зависят от случайного героя
  act(G, 0, { t: 'hero', id: 'freya' });
  return { G, P };
}
// всё, что взято из пула, — на руках, на столах, в витринах и Раскопках (золотое — три копии, слитые — внутри)
const poolTotal = (G) => {
  let n = 0;
  for (const id of POOL_IDS) n += G.pool[id] || 0;
  const cnt = (x) => (CARD[x.id].token ? 0 : x.g ? 3 : 1);
  for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop, p.disc || [], (p.owe || []).filter((o) => o.m).map((o) => o.m))) {
    if (x.sp) continue;
    n += cnt(x);
    for (const y of x.mg || []) n += cnt(y);
  }
  return n;
};
// в пуле партии — только пять её фракций и нейтральные
const pool0 = (G) => POOL_IDS.filter((id) => E.tribesOf(CARD[id]).some((t) => t === 'ne' || G.tribes.includes(t))).reduce((s, id) => s + RULES.copies[CARD[id].tier], 0);
{
  const { G, P } = solo(11);
  eq([G.round, P.gold, P.shop.filter((m) => !m.sp).length, P.tier, P.hp], [1, 3, 3, 1, 30], 'Первый ход: 3 золотых, витрина из 3 существ, таверна 1, здоровье 30');
  const u = P.shop[0].u;
  ok(act(G, 0, { t: 'buy', u }).ok && P.gold === 0 && P.hand.length === 1, 'Покупка: −3 золотых, существо в руку');
  ok(!act(G, 0, { t: 'roll' }).ok, 'Без золота обновить витрину нельзя');
  ok(act(G, 0, { t: 'play', u, at: 0 }).ok && P.board.length === 1, 'Выставить существо на стол');
  ok(act(G, 0, { t: 'sell', u }).ok && P.gold === 1, 'Продажа: +1 золотой');
  eq(poolTotal(G), pool0(G), 'Пул: ни одно существо не потерялось');
}
{
  const { G, P } = solo(12);
  eq(E.upCost(P), 5, 'Улучшение до 2-го уровня в первый ход — 5');
  act(G, 0, { t: 'ready' }); resolveRound(G);
  eq([E.upCost(P), P.gold], [4, 4], 'Во второй ход улучшение дешевле на 1, золота 4');
  ok(act(G, 0, { t: 'up' }).ok && P.tier === 2 && P.gold === 0, 'Улучшение таверны');
  eq(E.upCost(P), 7, 'Следующее улучшение — 7');
  act(G, 0, { t: 'ready' }); resolveRound(G);
  eq(P.shop.filter((x) => !x.sp).length, 4, 'Витрина 2-го уровня — 4 существа');
}
{
  const { G, P } = solo(13);
  const ids = P.shop.map((x) => x.u);
  act(G, 0, { t: 'freeze' });
  act(G, 0, { t: 'ready' }); resolveRound(G);
  eq(P.shop.map((x) => x.u), ids, 'Заморозка: витрина остаётся на следующий ход');
  act(G, 0, { t: 'ready' }); resolveRound(G);
  ok(P.shop.map((x) => x.u).join() !== ids.join(), 'Заморозка действует один ход');
}
{
  const { G, P } = solo(14);
  P.gold = 100;
  P.hand = []; P.board = [];
  for (let i = 0; i < 3; i++) { for (const x of P.shop) G.pool[x.id]++; P.shop = [E.mkMinion(G, 't_guard', 0)]; G.pool.t_guard--; act(G, 0, { t: 'buy', u: P.shop[0].u }); }
  ok(P.hand.length === 1 && P.hand[0].g === 1 && P.hand[0].atk === 4, 'Три одинаковых → одно золотое существо 4/4 в руке');
  eq(poolTotal(G), pool0(G), 'Пул после тройки сходится');
  const gu = P.hand[0].u;
  act(G, 0, { t: 'play', u: gu });
  ok(P.disc && P.disc.length === 3 && P.disc.every((x) => CARD[x.id].tier === Math.min(6, P.tier + 1)), 'Золотое существо на столе → выбор из 3 существ следующего уровня');
  ok(!act(G, 0, { t: 'buy', u: P.shop[0] && P.shop[0].u }).ok, 'Пока не выбрал — другие действия нельзя');
  act(G, 0, { t: 'pick', u: P.disc[1].u });
  ok(!P.disc && P.hand.length === 1, 'Выбранное существо — в руку');
  eq(poolTotal(G), pool0(G), 'Пул после выбора сходится');
}
{
  const { G, P } = solo(15);
  P.gold = 100; P.board = []; P.hand = [];
  const put = (id, o) => { const x = E.mkMinion(G, id, o && o.g); G.pool[id]--; P.hand.push(x); act(G, 0, { t: 'play', u: x.u }); return x; };
  const b = put('gr_bard'), h1 = put('t_guard'), s = put('t_cry');
  eq(b.atk + h1.atk - CARD.gr_bard.atk - CARD.t_guard.atk, 2, 'Глашатай: Клич срабатывает дважды (+2 атаки суммарно)');
  P.board = []; P.hand = [];
  const x1 = put('t_bun'), x2 = put('t_bun');
  const jarl = E.mkMinion(G, 'nv_jarl', 0); G.pool.nv_jarl--; P.hand.push(jarl);
  act(G, 0, { t: 'play', u: jarl.u, at: 1 });
  ok(!x1.kw.last && !x2.kw.last && s, 'Северный ярл: чужим Последнего удара не даёт');
}
// журнал «В конце хода»: стол до + кто кого усилил; если проиграть журнал на старом столе, выйдет стол перед боем
{
  const { G, P } = solo(16);
  P.board = [E.mkMinion(G, 't_bun', 0), E.mkMinion(G, 'nv_smith', 0), E.mkMinion(G, 't_bun', 0), E.mkMinion(G, 'nv_viking', 0), E.mkMinion(G, 'nv_chief', 0)];
  for (const x of P.board) G.pool[x.id]--;
  const r0 = G.round;
  act(G, 0, { t: 'ready' }); resolveRound(G);
  const e = viewFor(G, 0).me.eot;
  ok(e && e.round === r0 && e.board.length === 5 && e.log.length >= 4, 'В конце хода: журнал и стол до эффектов попали в вид игрока');
  const b = JSON.parse(JSON.stringify(e.board));
  for (const x of e.log) { if (x.k === 'sum') { const n = P.board.find((m) => m.u === x.t); b.splice(P.board.indexOf(n), 0, { u: n.u, atk: CARD[n.id].atk, hp: CARD[n.id].hp }); } if (x.k === 'buff') { const t = b.find((m) => m.u === x.t); t.atk += x.a; t.hp += x.h; } }
  eq(b.map((m) => [m.u, m.atk, m.hp]), P.board.map((m) => [m.u, m.atk, m.hp]), 'В конце хода: журнал на старом столе даёт стол перед боем');
  ok(e.log.every((x) => P.board.some((m) => m.u === x.s)), 'В конце хода: у каждой записи есть существо-источник');
}
{
  const { G, P } = solo(18);
  P.gold = 100; P.board = [E.mkMinion(G, 't_guard', 0), E.mkMinion(G, 't_guard', 0)]; G.pool.t_guard -= 2;
  P.board[0].kw.last = 0; const pg = E.mkMinion(G, 'nv_jarl', 0); G.pool.nv_jarl--; P.hand = [pg];
  act(G, 0, { t: 'play', u: pg.u, at: 1 });
  const L = viewFor(G, 0).me.fxl;
  ok(L.length === 4 && L.every((x) => x.s === pg.u) && L.filter((x) => x.k === 'give').length === 2 && L[0].t !== L[2].t, 'Боевой клич: в журнале лучи от выставленного существа к каждому усиленному');
  act(G, 0, { t: 'move', u: pg.u, at: 0 });
  eq(viewFor(G, 0).me.fxl, [], 'Журнал эффектов очищается следующим действием');
}
{
  const { G, P } = solo(22);
  P.hand = []; for (let i = 0; i < 10; i++) { const x = E.mkMinion(G, 't_guard', 1); P.hand.push(x); }
  P.gold = 10;
  ok(!act(G, 0, { t: 'buy', u: P.shop[0].u }).ok, 'Полная рука — купить нельзя');
  P.board = []; for (let i = 0; i < 7; i++) P.board.push(E.mkMinion(G, 't_guard', 1));
  ok(!act(G, 0, { t: 'play', u: P.hand[0].u }).ok, 'Полный стол — выставить нельзя');
}

// выбывший видит свой последний бой, даже если партию доиграли без него
{
  let checked = 0, good = 0;
  for (let g = 0; g < 20; g++) {
    const G = newGame({ seed: 7000 + g, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: 2 })) });
    const died = {};
    let guard = 0;
    while (G.phase === 'recruit' && guard++ < 80) {
      const r = G.round;
      resolveRound(G);
      for (const p of G.players) if (!p.alive && !(p.pid in died)) died[p.pid] = r;
    }
    for (const pid in died) {
      if (G.players.find((p) => p.pid === +pid).place === 1) continue;
      checked++;
      const f = viewFor(G, +pid).fight;
      if (f && f.round === died[pid] && f.log && f.log.length) good++;
    }
  }
  ok(checked > 50 && good === checked, `выбывший видит свой последний бой (${good} из ${checked})`);
}

// ===================== ДЕСЯТЬ ФРАКЦИЙ: механики и карты (правила версии 16) =====================
function put(G, P, id, g, where) { const x = E.mkMinion(G, id, g); if (!CARD[id].token) G.pool[id] -= g ? 3 : 1; (where || P.board).push(x); return x; }
// партия со всеми десятью фракциями
function soloT(seed, hero) {
  const G = newGame({ seed, players: NAMES8(), tribes: E.TRIBE_IDS.slice() });
  const P = G.players[0];
  P.heroOpts[0] = 'freya'; act(G, 0, { t: 'hero', id: 'freya' });
  if (hero) P.hero = hero;
  P.gold = 30; P.shop = P.shop.filter((x) => !x.sp);
  return { G, P };
}
const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
const kwm = (...k) => Object.fromEntries(k.map((x) => [x, 1]));
const T = (id) => [...CARD[id].text.matchAll(/\{(\d+)\}/g)].map((x) => +x[1]); // числа из текста карты
const last = (l) => l[l.length - 1];
const hpOf = (r, u) => { const e = r.log.filter((x) => x.u === u && x.hp != null); return e.length ? last(e).hp : null; }; // здоровье после последнего события
const atkOf = (r, u) => { const e = r.log.filter((x) => (x.e === 'buf' && x.u === u) || (x.e === 'beast' && x.u === u)); return e.length ? (last(e).atk != null ? last(e).atk : last(e).m.atk) : null; };
console.log('Десять фракций:');
{
  const G = newGame({ seed: 31, players: NAMES8() });
  ok(G.v === E.GAME_V && E.GAME_V === 17 && E.TRIBE_IDS.length === 10 && G.tribes.length === 5 && new Set(G.tribes).size === 5, 'Новая партия: пять фракций из десяти');
  ok(POOL_IDS.filter((id) => !id.startsWith('t_')).every((id) => (E.tribesOf(CARD[id]).some((t) => t === 'ne' || G.tribes.includes(t)) ? G.pool[id] > 0 : !(id in G.pool))), 'Пул: только пять фракций партии (двойное — если есть хоть одна из двух) и Наёмники');
  ok(new Set(Array.from({ length: 60 }, (_, s) => newGame({ seed: 100 + s, players: NAMES8() }).tribes.join())).size >= 30, 'Состав фракций меняется от партии к партии');
  const dual = E.CARD_LIST.filter((c) => c.tribe2);
  ok(dual.length === 21 && dual.every((c) => E.TRIBE_IDS.includes(c.tribe) && E.TRIBE_IDS.includes(c.tribe2) && c.tribe !== c.tribe2) && E.TRIBE_IDS.every((t) => dual.filter((c) => E.cardIs(c, t)).length >= 4), 'Двойные: 21, у каждой фракции не меньше четырёх');
  for (const t of E.TRIBE_IDS) { const l = E.CARD_LIST.filter((c) => c.tribe === t && !c.tribe2 && !c.token); ok(l.length >= 18 && [1, 2, 3, 4, 5, 6, 7].every((k) => l.filter((c) => c.tier === k).length >= 2), `${E.TRIBES[t].name}: не меньше 18 карт, на каждом уровне хотя бы две`); }
}
console.log('Каменная кожа и Отдача:');
{
  const a = dummy(1, 50, { kw: kwm('stone') }), r = runCombat(sd([a]), sd([dummy(5, 60)]), 1);
  const h = ev(r, 'hit').find((e) => e.u === a.u), i = r.log.indexOf(h), rec = ev(r, 'rec').find((e) => e.u === a.u);
  ok(h.d === 3 && h.st === 1 && rec.n === 2, 'Каменная кожа: из 5 урона проходит 3, 2 копятся как Отдача');
  const z = r.log.findIndex((e, k) => k > i && e.e === 'att'), nx = r.log.slice(z).find((e) => e.e === 'hit' && e.u !== a.u);
  eq(nx.d, 3, 'Следующий удар: атака 1 и накопленные 2');
  ok(ev(r, 'rec').some((e) => e.hit && e.n === 0), 'Отдача тратится ударом');
  const two = (id, o) => { const x = m(id, Object.assign({ atk: 0, hp: 90 }, o || {})); return { x, r: runCombat(sd([x]), sd([dummy(9, 300)]), 1) }; };
  { const { x, r } = two('dw_miner'), { x: y, r: q } = two('dw_hammer'); eq([ev(r, 'rec').find((e) => e.u === x.u).n, ev(q, 'rec').find((e) => e.u === y.u).n], [4, 8], 'Гном-молотобоец копит вдвое больше'); }
  { const w = m('dw_wall', { atk: 0, hp: 90 }), n1 = dummy(0, 90), r = runCombat(sd([n1, w]), sd([dummy(9, 300)]), 1); ok(ev(r, 'rec').some((e) => e.u === n1.u && e.n === 4), 'Живая стена: соседи копят столько же'); }
  { const s = dummy(20, 90, { kw: kwm('stone') }), o = dummy(0, 90), r = runCombat(sd([m('dw_mountain', { atk: 0 }), s, o]), sd([dummy(0, 9)]), 1), n = 10; ok(ev(r, 'rec').some((e) => e.u === s.u && e.n === n) && !ev(r, 'rec').some((e) => e.u === o.u), 'Король под горой: Отдача всем с Каменной кожей — половина атаки, остальным — нет'); }
  { const b = m('dw_brawler', { atk: 5, hp: 200 }), r = runCombat(sd([b]), sd([dummy(4, 90), dummy(4, 90, { kw: kwm('taunt') }), dummy(4, 90)]), 1); const first = r.log.findIndex((e) => e.e === 'att' && e.u === b.u), second = r.log.findIndex((e, i) => i > first && e.e === 'att' && e.u === b.u), end = r.log.findIndex((e, i) => i > second && e.e === 'att'); eq(r.log.slice(second, end).filter((e) => e.e === 'hit' && e.u !== b.u).length, 3, 'Гном-рубака: атака с Отдачей достаётся и соседям цели'); }
  { const l = m('dw_lord', { atk: 1, hp: 200 }), r = runCombat(sd([l]), sd([dummy(5, 90)]), 1); ok(!ev(r, 'rec').some((e) => e.hit) && last(ev(r, 'rec')).n > 6, 'Хозяин горы: Отдача не тратится, а растёт'); }
  { const r = runCombat(sd([dummy(0, 90, { kw: kwm('stone') })], { perk: { sh: 0, a: 0, h: 0, dr: 0, rec: 1 } }), sd([dummy(9, 90)]), 1); eq(ev(r, 'rec')[0].n, 8, 'Дар «Недра»: Отдачи вдвое больше'); }
  for (const id of ['dw_hardened', 'dw_deep']) for (const g of [0, 1]) { const x = m(id, { g, atk: 0, hp: 200 }), r = runCombat(sd([x]), sd([dummy(2, 40), dummy(2, 40), dummy(2, 40)]), 1); const k = ev(r, 'hit').filter((e) => e.u === x.u && e.d > 0).length; ok(k > 2, 'ударов больше двух'); eq(r.perm[0][x.u], { a: k * T(id)[0] * (g + 1), h: k * T(id)[1] * (g + 1) }, `${CARD[id].name}${g ? ', золотой' : ''}: растёт навсегда от каждой раны, без предела`); }
  { const w = m('rp_wallgnome', { atk: 0 }), s = () => dummy(0, 5, { kw: kwm('stone') }), r = runCombat(sd([w, s(), s(), dummy(0, 5)]), sd([dummy(0, 5)]), 1); eq(hpOf(r, w.u), CARD.rp_wallgnome.hp + 2, 'Гном-щитоносец: +1/+1 за каждое другое с Каменной кожей'); }
  { const a = m('dw_ancestor', { atk: 0, hp: 1 }), s = dt('cn', 0, 90, { kw: kwm('stone') }), o = dt('cn', 0, 90), z = dummy(0, 90), r = runCombat(sd([a, s, o, z]), sd([dummy(9, 90)]), 1); ok(ev(r, 'buf').some((e) => e.u === s.u && e.atk === 8) && ev(r, 'kw').some((e) => e.u === o.u && e.k === 'stone' && e.v === 1) && !ev(r, 'buf').some((e) => e.u === z.u) && !ev(r, 'kw').some((e) => e.u === z.u && e.k === 'stone'), 'Каменный пращур: Гномам +8/+8 и Каменная кожа, чужим — ничего'); }
  { const a = m('dw_runeguard', { atk: 0, hp: 1 }), s = dt('cn', 0, 90, { kw: kwm('stone') }), r = runCombat(sd([a, s]), sd([dummy(9, 90)]), 1); ok(ev(r, 'rec').some((e) => e.u === s.u && e.n >= 8), 'Хранитель рун: Гномам по 8 Отдачи'); }
  { const a = m('dw_thrower', { atk: 0, hp: 50 }), r = runCombat(sd([a]), sd([dummy(9, 90)]), 1), z = ev(r, 'zap').find((e) => e.f === a.u), h = r.log[r.log.indexOf(z) + 1]; ok(z && h.d === ev(r, 'rec').find((e) => e.u === a.u).n, 'Гном-камнемёт: камень — на всю накопленную Отдачу'); }
}
console.log('Последний удар и Вальгалла:');
{
  const a = dummy(5, 1, { kw: kwm('last') }), foe = dummy(3, 6), r = runCombat(sd([a, dummy(0, 1)]), sd([foe]), 3);
  ok(ev(r, 'zap').some((e) => e.k === 'last' && e.f === a.u && e.t === foe.u), 'Последний удар: погибая, бьёт убийцу');
  // один воин с Последним ударом убивает врага, возвращается с 1 здоровьем и сразу атакует
  const w = m('nv_viking', { atk: 9, hp: 1 }), f1 = dummy(5, 12), f2 = dummy(0, 5), v = runCombat(sd([w]), sd([f1, f2]), 1);
  const vh = ev(v, 'valh')[0], i = v.log.indexOf(vh), back = v.log.slice(i).find((e) => e.e === 'sum');
  ok(vh && back && back.m.id === 'nv_viking' && back.m.atk === 9 && back.m.hp === 1, 'Вальгалла: убил врага Последним ударом — возвращается со своей атакой и 1 здоровьем');
  ok(v.log.slice(i).find((e) => e.e === 'att').u === back.m.u, 'Вальгалла: вернувшийся сразу атакует');
  eq(v.w, 0, 'Вальгалла выиграла бой');
  ok(!ev(runCombat(sd([m('nv_viking', { atk: 1, hp: 1 })]), sd([dummy(5, 50)]), 1), 'valh').length, 'Никого не убил Последним ударом — Вальгалла закрыта');
  let many = 0; for (let s = 1; s < 40; s++) many = Math.max(many, ev(runCombat(sd(Array.from({ length: 5 }, () => m('nv_viking', { atk: 9, hp: 1 }))), sd([dummy(3, 9), dummy(3, 9), dummy(3, 9), dummy(3, 200), dummy(3, 200)]), s), 'valh').length); eq(many, 1, 'Вальгалла открывается один раз за бой');
  let b2 = null; for (let s = 1; s < 30 && !b2; s++) { const sk = runCombat(sd([m('nv_viking', { atk: 9, hp: 1 }), m('nv_skald', { atk: 0, hp: 1 })]), sd([dummy(5, 18), dummy(5, 90)]), s), i = sk.log.findIndex((e) => e.e === 'valh'); if (i >= 0) b2 = sk.log.slice(i).find((e) => e.e === 'sum' && e.m.id === 'nv_viking'); }
  ok(b2 && b2.m.atk === 9 + T('nv_skald')[0] && b2.m.hp === 1 + T('nv_skald')[1], 'Скальд: из Вальгаллы возвращаются с +5/+5, даже если сам погиб');
  const lasts = (l, seed) => ev(runCombat(sd(l), sd([dummy(9, 500)]), seed || 1), 'zap').filter((e) => e.k === 'last').length;
  eq([lasts([m('nv_viking', { hp: 1 })]), lasts([m('nv_bear', { hp: 1 })]), lasts([m('nv_bear', { hp: 1, g: 1 })])], [1, 2, 3], 'Белый медведь: Последний удар дважды (золотой — трижды)');
  { const v = m('nv_viking', { hp: 1, kw: kwm('last', 'taunt') }), r = runCombat(sd([v, m('nv_oath', { atk: 0, hp: 900 })]), sd([dummy(9, 500)]), 1); eq(ev(r, 'zap').filter((e) => e.k === 'last' && e.f === v.u).length, 2, 'Хранительница клятв: Последний удар ещё раз'); }
  { const g = m('nv_giant', { hp: 1, atk: 4 }), r = runCombat(sd([g]), sd([dummy(9, 50), dummy(9, 50), dummy(9, 50)]), 1); eq(ev(r, 'zap').filter((e) => e.f === g.u && (e.k === 'last' || e.k === 'lasts')).length, 3, 'Исполин вьюги: Последний удар — всем врагам'); }
  { const r = runCombat(sd([m('nv_chief', { atk: 1, hp: 1 }), m('nv_viking', { atk: 1, hp: 1 })]), sd([dummy(9, 90)]), 1); eq(ev(r, 'valh')[0].n, 2, 'Вождь клана: в Вальгаллу — все, кто нанёс Последний удар'); }
  { const d = m('nv_dog', { atk: 0, hp: 200 }), mo = m('nv_mourner', { atk: 0, hp: 200 }), r = runCombat(sd([m('nv_viking', { hp: 1, kw: kwm('last', 'taunt') }), d, mo]), sd([dummy(9, 500)]), 1); ok(r.perm[0][d.u].h === 1 && !r.perm[0][d.u].a && ev(r, 'buf').some((e) => e.u === mo.u && e.atk === 2), 'Ездовой пёс: +1 к здоровью навсегда, Плакальщица даёт +2 к атаке'); }
  { const n = T('nv_archer')[0], r = runCombat(sd([m('nv_archer', { atk: 0 }), dummy(0, 9, { kw: kwm('last') }), dummy(0, 9, { kw: kwm('last') })]), sd([dummy(0, 90)]), 1); eq(ev(r, 'hit').map((e) => e.d), [2 * n], 'Северный лучник: урон за каждое существо с Последним ударом'); }
  { const q = m('nv_queen', { atk: 0 }), a = dummy(0, 9), b = dummy(1, 9, { kw: kwm('last') }), z = dt('va', 0, 9), r = runCombat(sd([q, a, b, z]), sd([dummy(0, 1)]), 1); ok(ev(r, 'kw').some((e) => e.u === a.u && e.k === 'last') && ev(r, 'buf').some((e) => e.u === b.u && e.atk === 5) && !ev(r, 'kw').some((e) => e.u === z.u), 'Королева севера: Последний удар своим, у кого есть — +4 к атаке, чужим — ничего'); }
  { const v = m('nv_viking', { atk: 1, hp: 1, kw: kwm('last') }), r = runCombat(sd([v, m('nv_valkyrie', { atk: 0, hp: 1, kw: {} })]), sd(Array.from({ length: 7 }, () => dummy(9, 1))), 1); ok(ev(r, 'valh').length === 2 && ev(r, 'zap').filter((e) => e.k === 'last').length >= 2, 'Валькирия: Вальгалла — ещё раз, и вернувшиеся бьют напоследок'); }
  { const r = runCombat(sd([m('nv_ship', { atk: 0, hp: 1 })]), sd([dummy(9, 90)]), 1), l = ev(r, 'sum').filter((e) => e.m.id === 'tk_rower'); ok(l.length === 2 && l.every((e) => e.m.atk === 3 && e.m.kw.last), 'Боевая ладья: два Гребца с Последним ударом'); }
  { const f = m('no_fallenchief', { atk: 0, hp: 200 }), v = dummy(0, 1, { kw: kwm('taunt') }), r = runCombat(sd([v, f]), sd([dummy(9, 90)]), 1); ok(r.perm[0][v.u] && r.perm[0][v.u].a === 2, 'Вождь павших: погибшее навсегда получает +2/+2'); }
  { const ls = m('no_last'), r4 = runCombat(sd([ls]), sd([dummy(1, 99), dummy(1, 99)]), 1), iB = r4.log.findIndex((e) => e.e === 'buf' && e.u === ls.u && e.atk === CARD.no_last.atk + 8), iA = r4.log.findIndex((e) => e.e === 'att'); ok(iB >= 0 && iB < iA, 'Последний берсерк: вышел на бой один — усиление до первой атаки'); }
  { const r5 = runCombat(sd([m('no_last', { kw: { reborn: 1 } })]), sd([dummy(30, 200)]), 1); ok(ev(r5, 'kw').filter((e) => e.k === 'wind' && e.v === 1).length === 1, 'Последний берсерк: после Возрождения усиление не повторяется'); }
}
console.log('Обращение и полнолуние:');
{
  const w = m('iw_pup', { atk: 3, hp: 30 }), r = runCombat(sd([w]), sd([dummy(4, 200)]), 1), b = ev(r, 'beast');
  ok(b.length === 1 && b[0].m.atk === 6 && b[0].m.hp === 30, 'Обращение: ранено и выжило — здоровье полное, атака вдвое, один раз за бой');
  ok(r.log.indexOf(b[0]) > r.log.findIndex((e) => e.e === 'hit' && e.u === w.u), 'Обращение — после первой раны');
  eq(ev(runCombat(sd([m('iw_pup', { atk: 3, hp: 3 })]), sd([dummy(4, 200)]), 1), 'beast').length, 0, 'Погиб сразу — не обратился');
  const q = runCombat(sd([m('iw_pup', { atk: 3, hp: 30 })], { moon: true }), sd([dummy(4, 200)]), 1); ok(ev(q, 'moon').length === 1 && q.log.findIndex((e) => e.e === 'beast') < q.log.findIndex((e) => e.e === 'att'), 'Полнолуние: бой начинает уже зверем');
  eq([1, 2, 3, 4, 5, 6].map((x) => E.moonIn(x)), [2, 1, 0, 2, 1, 0], 'Полнолуние — каждый третий ход');
  { const h = m('iw_hound', { atk: 0, hp: 90 }), r = runCombat(sd([h, m('iw_pup', { hp: 50 }), m('iw_pup', { hp: 50 }), m('iw_pup', { hp: 50 })], { moon: true }), sd([dummy(0, 1)]), 1); eq(r.perm[0][h.u].a, 3, 'Лунная борзая: +1/+2 навсегда за каждого обратившегося'); }
  { const o = dummy(0, 90), ho = m('iw_howler', { atk: 0, hp: 90 }), r = runCombat(sd([ho, m('iw_pup', { hp: 50 }), o], { moon: true }), sd([dummy(0, 1)]), 1); ok(atkOf(r, ho.u) === 2 && atkOf(r, o.u) == null, 'Волк-ревун: Оборотни +2 к атаке, остальные — нет'); }
  { const l = m('iw_packlead', { atk: 1, hp: 50 }), n = m('iw_pup', { atk: 1, hp: 50 }), far = m('iw_pup', { atk: 1, hp: 50 }); let good = 0; for (let s = 1; s < 30; s++) { const r = runCombat(sd([l, n, dummy(0, 50), far]), sd([dummy(1, 500)]), s), bs = ev(r, 'beast').map((e) => e.u); if (bs[0] === l.u && bs[1] === n.u) good++; } ok(good > 0, 'Вожак своры: обратился — обращаются и соседи'); }
  { const l = [m('iw_pup', { hp: 9 }), m('iw_pup', { hp: 9 }), m('iw_pup', { hp: 9 })], r = runCombat(sd(l.concat(m('iw_grey', { atk: 0 }))), sd([dummy(0, 90)]), 1), bi = r.log.findIndex((e) => e.e === 'att'); eq(r.log.slice(0, bi).filter((e) => e.e === 'beast').map((e) => e.u), [l[0].u, l[1].u], 'Седой вожак: два крайних левых с Обращением — сразу звери'); }
  { const n = m('iw_nightmare', { atk: 2, hp: 90 }), r = runCombat(sd([n]), sd([dummy(1, 300)]), 1), i = r.log.findIndex((e) => e.e === 'beast'), a = r.log.slice(i).find((e) => e.e === 'att'); ok(a && a.u === n.u, 'Ночной сторож: обратившись, сразу атакует'); }
  { const p = m('iw_pup', { atk: 1, hp: 50 }), r = runCombat(sd([p, m('iw_prince', { atk: 0 })], { moon: true }), sd([dummy(0, 90)]), 1); ok(ev(r, 'kw').some((e) => e.u === p.u && e.k === 'shield' && e.v === 1), 'Волчий князь: обратившееся получает Щит'); }
  { const k = m('iw_bloodbeast', { atk: 3, hp: 90 }), foes = [dummy(1, 90), dummy(1, 90, { kw: kwm('taunt') }), dummy(1, 90)], r = runCombat(sd([k], { moon: true }), sd(foes), 1), i = r.log.findIndex((e) => e.e === 'att' && e.u === k.u), j = r.log.findIndex((e, z) => z > i && e.e === 'att'); eq(new Set(r.log.slice(i, j).filter((e) => e.e === 'hit' && e.u !== k.u).map((e) => e.u)).size, 3, 'Проклятый рыцарь: зверем бьёт и соседей цели'); }
  { const t = m('iw_pup', { atk: 1, hp: 50 }), r = runCombat(sd([t, m('iw_trophy', { atk: 0 })], { moon: true }), sd([dummy(0, 90)]), 1); eq(r.perm[0][t.u], { a: T('iw_trophy')[0], h: T('iw_trophy')[1] }, 'Хранитель трофеев: обратившееся растёт навсегда'); }
  { const r = runCombat(sd([m('rp_shewolf', { atk: 0, hp: 1 })]), sd([dummy(9, 90)]), 1), l = ev(r, 'sum').filter((e) => e.m.id === 'tk_cub'); ok(l.length === 2 && l.every((e) => e.m.kw.were), 'Волчица-мать: два Волчонка с Обращением'); }
  { const e1 = m('iw_eternal', { atk: 50, hp: 500 }), r = runCombat(sd([e1]), sd(Array.from({ length: 7 }, () => dummy(1, 1))), 1); let run = 0, bestRun = 0; for (const e of ev(r, 'att')) { if (e.u === e1.u) { run++; bestRun = Math.max(bestRun, run); } else run = 0; } ok(bestRun >= 6, `Неутомимый охотник: убив, атакует снова (${bestRun} подряд)`); }
  const { G, P } = soloT(4301); P.board = [];
  ok(!E.isMoon(G, P), '1-й ход — не полнолуние'); put(G, P, 'iw_wolfking', 0); ok(E.isMoon(G, P), 'Король волков: каждый ход — полнолуние'); P.board = [];
  const w1 = put(G, P, 'iw_dire', 0), s1 = put(G, P, 'iw_bloodpriest', 0, P.hand); act(G, 0, { t: 'play', u: s1.u }); ok(P.moon && E.fightSide(G, P).moon, 'Жрец кровавой луны: сегодня полнолуние');
  const s2 = put(G, P, 'iw_bloodpriest', 0, P.hand); act(G, 0, { t: 'play', u: s2.u }); eq(w1.atk, CARD.iw_dire.atk + 4, 'Второй Жрец в полнолуние: Оборотни +4/+4');
}
console.log('Вампиризм:');
{
  // усталость: 40 атак подряд никто не погиб — лечит вдвое слабее, ещё через 20 — не лечит; бой решает сила, а не предел в 400 атак
  { const v = () => m('va_fencer', { atk: 4, hp: 60, kw: kwm('leech') }), a = v(), b = v(), r = runCombat(sd([a]), sd([b]), 1), l = r.log, n = (x) => l.slice(0, x).filter((e) => e.e === 'att').length, t1 = l.findIndex((e) => e.e === 'tired' && e.n === 1), t2 = l.findIndex((e) => e.e === 'tired' && e.n === 2);
    const hs = (x, y) => l.slice(x, y).filter((e) => e.e === 'heal' && e.lc).map((e) => e.n);
    eq([n(t1), n(t2)], [40, 60], 'Усталость: первая ступень — после 40 атак без гибели, вторая — ещё через 20');
    ok(hs(0, t1).some((x) => x === 4) && hs(t1, t2).length && hs(t1, t2).every((x) => x <= 2) && !hs(t2).length, 'Усталость: Вампиризм сначала вдвое слабее, потом не лечит');
    ok(n(l.length) < 100 && l.some((e) => e.e === 'die'), `Усталость: дуэль двух Вампиров кончается гибелью (атак: ${n(l.length)})`);
    eq([runCombat(sd([v()]), sd([v()]), 5).w, runCombat(sd([v()]), sd([v()]), 5, true).w].every((x, _, z) => x === z[0]), true, 'Усталость: без журнала бой идёт так же'); }
  // гибель сбрасывает счёт, но начавшаяся усталость не проходит
  { const r = runCombat(sd([dummy(1, 900)]), sd([dummy(1, 30), dummy(0, 900)]), 1); ok(!ev(r, 'tired').length, 'Усталость без Вампиров на поле не объявляется'); }
  const v = m('va_fledgling', { atk: 6, hp: 20 }), r = runCombat(sd([v]), sd([dummy(1, 300)]), 1), h = ev(r, 'heal').filter((e) => e.u === v.u);
  ok(h.length > 1 && h[0].n === 6 && h[0].lc === 1 && h[0].hp === 25 && h[0].ov === 5, 'Вампиризм: нанёс 6 — восстановил 6, лишнее сверх полного до конца боя');
  ok(!r.perm[0][v.u], 'Излишек после боя не остаётся');
  const heal1 = (l, foe, o) => { const r = runCombat(sd(l, o), sd([foe || dummy(1, 300)]), 1); return ev(r, 'heal').find((e) => e.u === l[0].u); };
  eq([heal1([m('va_fledgling', { atk: 6, hp: 20 }), m('va_queen', { atk: 0, hp: 500 })], dummy(0, 300)).n, heal1([m('va_fledgling', { atk: 6, hp: 20 })], dummy(0, 300), { perk: { sh: 0, a: 0, h: 0, dr: 0, leech: 1 } }).n], [12, 12], 'Королева ночи и Дар «Вечная ночь»: вдвое больше здоровья');
  { const x = dummy(40, 20, { kw: kwm('leech') }), r = runCombat(sd([x]), sd([dummy(0, 900)]), 1); eq(Math.max(...ev(r, 'heal').map((e) => e.hp)), 40, 'Вампиризм: сверх полного — не больше ещё одного такого же запаса (20 → 40)'); }
  { const x = dt('va', 40, 20, { kw: kwm('leech') }), r = runCombat(sd([x, m('va_first', { atk: 0, hp: 500, kw: {} })]), sd([dummy(0, 300)]), 1); ok(ev(r, 'zap').some((e) => e.k === 'spill' && e.f === x.u) && ev(r, 'hit').some((e) => e.d === 10), 'Прародитель: половина того, чему некуда деться, — уроном врагу'); }
  { const a = m('va_fledgling', { atk: 40, hp: 20 }), r = runCombat(sd([a, m('va_ball', { atk: 0, hp: 500 })]), sd([dummy(0, 300)]), 1), g = T('va_fledgling'); void g; ok(r.perm[0][a.u] && r.perm[0][a.u].a >= 4 && r.perm[0][a.u].h >= 6 && ev(r, 'perm').filter((e) => e.u === a.u && e.a === 4 && e.h === 6).length === 1, 'Хозяйка бала: кто впервые за бой лечится сверх полного — навсегда +4/+6, один раз'); }
  { const b = m('va_bat', { atk: 0, hp: 50 }), c = m('va_count', { atk: 0, hp: 50 }), a = m('va_fledgling', { atk: 6, hp: 20 }), r = runCombat(sd([a, b, c]), sd([dummy(0, 9)]), 1); eq([hpOf(r, b.u), hpOf(r, c.u)], [52, 62], 'Летучая мышь +2/+1, Ночной граф — столько же здоровья (два лечения по 6)'); }
  { const c = m('va_countess', { atk: 5, hp: 20 }), r = runCombat(sd([c]), sd([dummy(0, 300)]), 1); eq(r.perm[0][c.u], { a: T('va_countess')[0], h: T('va_countess')[1] }, 'Юная графиня: навсегда — один раз за бой'); }
  { const r = runCombat(sd([m('va_cup', { atk: 0, hp: 90 }), m('va_fledgling', { atk: 9, hp: 9 })], { miss: 9 }), sd([dummy(0, 90)]), 1); eq(r.heal[0], 1, 'Виночерпий: герой +1 здоровье за каждое существо — один раз за бой'); const r2 = runCombat(sd([m('va_cup', { atk: 0, hp: 90, g: 1 }), m('va_fledgling', { atk: 9, hp: 9 }), m('va_fledgling', { atk: 9, hp: 9 })], { miss: 9 }), sd([dummy(0, 90)]), 1); eq(r2.heal[0], 4, 'Золотой Виночерпий: по 2 здоровья за каждого'); }
  { const s = m('va_servant', { hp: 1 }), v2 = m('va_fledgling', { atk: 0, hp: 90 }), r = runCombat(sd([s, v2]), sd([dummy(9, 90)]), 1); eq(r.perm[0][v2.u], { a: 2, h: 1 }, 'Слуга в чёрном: Посмертие — Вампир навсегда +2/+1'); }
  { const r = runCombat(sd([m('va_coffin', { atk: 0, hp: 1 })]), sd([dummy(9, 90)]), 1), t = ev(r, 'sum')[0]; ok(t.m.id === 'tk_vamp' && t.m.atk === 6 && t.m.kw.leech, 'Бархатный гроб: Разбуженный вампир 6/6 с Вампиризмом'); }
  { const a = m('va_singer', { atk: 0, hp: 90 }), r = runCombat(sd([a, m('va_fledgling', { atk: 3, hp: 9 })]), sd([dummy(0, 3)]), 1); eq(atkOf(r, a.u), 2, 'Ночная певица: Вампиры +2 к атаке за каждое лечение'); }
  const { G, P } = soloT(4302); P.board = []; P.hand = []; P.hp = 20; P.tier = 6; const k = E.mkMinion(G, 'va_knight', 0); G.pool.va_knight--; P.shop = [k]; const g0 = P.gold;
  act(G, 0, { t: 'buy', u: k.u }); eq([P.hp, P.gold - g0], [16, 0], 'Рыцарь крови: 4 здоровья вместо золота');
  P.hp = 5; const b = E.mkMinion(G, 'va_baron', 0); G.pool.va_baron--; P.shop = [b]; ok(!act(G, 0, { t: 'buy', u: b.u }).ok, 'Последнее здоровье отдать нельзя'); eq(E.CARD_LIST.filter((c) => c.blood).map((c) => c.id), ['va_knight', 'va_baron', 'va_ancient'], 'За здоровье покупают только трёх сильнейших');
  const n = put(G, P, 'va_nurse', 0); P.hp = 10; CARD.va_nurse.fx.sot(E.recruitCtx(G, P, n.u), n, 1); eq(P.hp, 12, 'Ночная сиделка: +2 здоровья в начале хода');
}
console.log('Кладбище:');
{
  const a = m('jp_kappa', { atk: 0, hp: 1 }), r = runCombat(sd([a], { grave: ['jp_umibozu'] }), sd([dummy(9, 90)]), 1);
  eq(r.grave[0], ['jp_umibozu', 'jp_kappa'], 'Кладбище: погибший добавлен, Скелеты — нет, список по силе');
  eq(runCombat(sd([m('jp_kappa', { atk: 0, hp: 1 }), m('jp_kappa', { atk: 0, hp: 1 })]), sd([dummy(9, 90)]), 1).grave[0], ['jp_kappa'], 'Одинаковые — один раз');
  let l = []; for (const id of E.CARD_LIST.filter((c) => !c.token).slice(0, 30).map((c) => c.id)) l = E.buryIn(l, id); ok(l.length === E.GRAVE_MAX && l.every((id, i) => !i || E.cardPow(l[i - 1]) >= E.cardPow(id)), 'Помнит десять самых сильных');
  const up = (l, grave, o) => runCombat(sd(l, Object.assign({ grave }, o || {})), sd([dummy(9, 900, { kw: kwm('taunt') })]), 1), sums = (r, id) => ev(r, 'sum').filter((e) => e.s === 0 && (!id || e.m.id === id));
  { const r = up([m('jp_zashiki', { atk: 0, hp: 1 })], ['nv_giant', 'nv_viking']); ok(sums(r)[0].m.id === 'nv_giant' && sums(r)[0].m.und && sums(r)[0].m.atk === CARD.nv_giant.atk, 'Свежая могила: поднимает самого сильного с числами карты'); ok(!r.grave[0].includes('nv_giant') && r.grave[0].includes('nv_viking') && ev(r, 'die').some((e) => e.dust), 'Поднятый с Кладбища ушёл и, погибнув, туда не вернулся'); }
  eq(sums(up([m('jp_zashiki', { atk: 0, hp: 1 })], []))[0].m.id, 'tk_hito', 'Кладбище пусто — Скелет');
  eq(sums(up([m('jp_umibozu', { atk: 0, hp: 1 })], ['nv_giant', 'nv_viking'])).length, 2, 'Повелитель нежити: двое с Кладбища');
  { const r = up([m('jp_nekomata', { atk: 0, hp: 1 })], ['dw_miner']); const t = sums(r)[0]; ok(ev(r, 'buf').some((e) => e.u === t.m.u && e.atk === CARD.dw_miner.atk + 4) && ev(r, 'kw').some((e) => e.u === t.m.u && e.k === 'taunt'), 'Раздутый мертвец: поднятый +4/+4 и Провокация'); }
  { const r = up([m('jp_zashiki', { atk: 0, hp: 1 }), m('jp_ryujin', { atk: 0, hp: 900 })], ['dw_miner']), t = sums(r)[0]; ok(ev(r, 'buf').some((e) => e.u === t.m.u && e.atk === CARD.dw_miner.atk + 5), 'Лич: поднятые +5/+5'); }
  { const f = m('rp_ferry', { atk: 0, hp: 900 }), r = up([m('jp_zashiki', { atk: 0, hp: 1 }), f], ['dw_miner']); eq(r.perm[0][f.u], { a: 3, h: 3 }, 'Гробовщик: навсегда +3/+3 за поднятого'); }
  { const r = up([dummy(0, 1), m('jp_tengu', { atk: 0, hp: 900 }), dummy(0, 1)], ['nv_giant', 'nv_queen']); eq(sums(r).length, 1, 'Некромант: поднимает один раз за бой'); }
  { const c = m('jp_nue', { atk: 0, hp: 900 }), r = up([c], ['nv_giant', 'nv_queen', 'dw_miner']); eq(atkOf(r, c.u), 3, 'Костяной колосс: +1/+1 за каждого на Кладбище'); }
  { const c = m('jp_orochi', { atk: 0, hp: 900 }), r = up([c], ['nv_giant', 'nv_queen', 'dw_miner', 't_in']); eq(atkOf(r, c.u), CARD.nv_giant.atk + CARD.nv_queen.atk + CARD.dw_miner.atk, 'Костяной дракон: атака и здоровье трёх сильнейших'); }
  // «Версия 53»: постоянный рост Нежити, Вампиров и Гильдии, «Зал героев» вполсилы
  { const a = m('jp_zashiki', { atk: 0, hp: 1 }), b = dummy(0, 900), r = up([a, b, m('jp_kirin', { atk: 0, hp: 900 })], ['dw_miner']); eq(r.perm[0][b.u], { a: 4, h: 4 }, 'Верховный лич: призыв в бою — всем +4/+4 навсегда'); }
  { const f = (lastX) => ev(runCombat(sd([dummy(7, 1, { kw: kwm('last', 'taunt') })], { perk: { lastX } }), sd([dummy(9, 900)]), 1), 'hit').map((e) => e.d).filter((d) => d !== 9).sort(); const a = f(0), b = f(1); ok(b.length === a.length + 1 && b.includes(4) && !a.includes(4), 'Зал героев: Последний удар ещё раз, вдвое слабее ' + JSON.stringify([a, b])); }
  { const n = T('jp_raiju')[0], c = m('jp_raiju', { atk: 0, hp: 99 }), r = runCombat(sd([m('jp_kappa', { atk: 0, hp: 1 }), c]), sd([dummy(1, 300)]), 1); ok(ev(r, 'hit').filter((e) => e.d === n).length >= 2, 'Банши: урон за каждого призванного'); const gg = runCombat(sd([m('jp_kappa', { atk: 0, hp: 1 }), m('jp_raiju', { g: 1, atk: 0, hp: 99 })]), sd([dummy(1, 300)]), 1); ok(ev(gg, 'hit').filter((e) => e.d === n).length >= 4 && !ev(gg, 'hit').some((e) => e.d === 2 * n), 'Золотая Банши: тот же урон, но ещё раз'); }
  { const bk = m('jp_boneking', { atk: 0, hp: 500 }), r2 = runCombat(sd([bk].concat(Array.from({ length: 6 }, () => dummy(5, 90)))), sd(Array.from({ length: 5 }, () => dummy(0, 1))), 1); ok(!ev(r2, 'sum').length, 'Костяной царь: стол полон — никого не поднял'); const r3 = runCombat(sd([m('jp_boneking', { atk: 40, hp: 500 })]), sd(Array.from({ length: 7 }, () => m('dw_miner', { atk: 0, hp: 1, kw: {} }))), 1), n3 = ev(r3, 'sum').filter((x) => x.m.id === 'dw_miner').length; eq(n3, 2, 'Костяной царь: поднимает врагов, не больше двух за бой'); }
  { const r = runCombat(sd([m('jp_kappa', { atk: 0, hp: 1 }), m('jp_cryptlord', { atk: 0, hp: 900 })]), sd([dummy(3, 900)]), 1), t = ev(r, 'sum')[0].m.u, i = r.log.findIndex((e) => e.e === 'sum'), a = r.log.slice(i).find((e) => e.e === 'att'); eq(a.u, t, 'Хозяин склепа: призванные сразу атакуют'); }
  const { G, P } = soloT(4303); P.board = []; P.hand = []; P.shop = [E.mkMinion(G, 'jp_umibozu', 0), E.mkMinion(G, 'dw_miner', 0)]; G.pool.jp_umibozu--; G.pool.dw_miner--;
  const k = put(G, P, 'jp_kodama', 0, P.hand); act(G, 0, { t: 'play', u: k.u }); eq(P.grave, ['jp_umibozu'], 'Могильщик: копия сильнейшего из витрины — на Кладбище'); ok(P.shop.length === 2, '…а само существо осталось в витрине');
  ok(E.fightSide(G, P).grave[0] === 'jp_umibozu', 'Кладбище помнится между боями');
}
console.log('Котёл:');
{
  const { G, P } = soloT(4304); const reset = () => { P.board = []; P.hand = []; P.pot = []; P.perks = []; P.gold = 30; };
  const sell = (id, o) => { const x = put(G, P, id, 0); Object.assign(x, o || {}); act(G, 0, { t: 'sell', u: x.u }); return x; };
  reset(); sell('dw_miner'); eq(P.pot.length, 0, 'Без Ковена Котёл не кипит');
  put(G, P, 'az_eagle', 0); sell('dw_miner', { atk: 6, hp: 8 }); sell('nv_viking', { atk: 3, hp: 1 }); eq([P.pot.length, P.hand.length], [2, 0], 'Две жертвы — зелья ещё нет');
  sell('va_hound', { atk: 4, hp: 4 }); const z = P.hand[0];
  ok(P.pot.length === 0 && z && z.id === 'sp_potion' && z.a === Math.ceil((CARD.dw_miner.atk + CARD.nv_viking.atk + CARD.va_hound.atk) / 2) && z.h === Math.ceil((CARD.dw_miner.hp + CARD.nv_viking.hp + CARD.va_hound.hp) / 2) && z.br.slice().sort().join() === 'cn,no,va', 'Три жертвы — зелье: половина суммы чисел карт (рост жертв не в счёт) и фракции');
  ok(/уровень таверны/.test(E.potText(z)) && /Регенерация/.test(E.potText(z)) && !/Каменная кожа|Последний удар|Вампиризм/.test(E.potText(z)), 'На карточке зелья — что в нём, и чужих механик там нет');
  const no = put(G, P, 't_guard', 0); ok(!act(G, 0, { t: 'play', u: z.u, tg: no.u }).ok, 'Зелье пьёт только Ковен');
  const t = put(G, P, 't_az', 0), k = P.tier; act(G, 0, { t: 'play', u: z.u, tg: t.u }); eq([t.atk, t.hp, t.kw.regen || 0, t.kw.stone || 0, t.kw.last || 0, t.kw.leech || 0], [CARD.t_az.atk + z.a + k, CARD.t_az.hp + z.h + 2 * k, 1, 0, 0, 0], 'Зелье: числа и подарок от каждой фракции, механик чужих фракций нет');
  const brew = (extra) => { reset(); put(G, P, 'az_eagle', 0); for (const id of extra) put(G, P, id, 0); for (let i = 0; i < 3; i++) sell('t_ne', { atk: 20, hp: 20 }); return P.hand.filter((x) => x.id === 'sp_potion'); };
  eq(brew([])[0].a, 3, 'Обычное зелье из трёх 2/2 — +3/+3'); eq(brew(['az_tzitzimitl'])[0].a, 7, 'Бес-кочегар: ещё +4/+4'); eq(brew(['az_mictlan']).length, 2, 'Чернокнижник: два одинаковых зелья');
  { reset(); put(G, P, 'az_pochteca', 0); const g0 = P.gold; for (let i = 0; i < 3; i++) sell('ne_merchant'); eq(P.gold - g0, 3 * RULES.sell + 2, 'Торговка зельями: +2 золотых за зелье'); }
  { reset(); put(G, P, 'az_mistress', 0); sell('ne_merchant'); sell('ne_merchant'); eq(P.hand.length, 1, 'Хозяйка шабаша: хватает двух жертв'); }
  { reset(); put(G, P, 'az_eagle', 0); sell('az_ahuizotl'); eq(P.pot.length, 2, 'Чёрный кот идёт за двоих'); }
  { reset(); put(G, P, 'az_eagle', 0); sell('az_quetzal'); sell('az_obsidian'); sell('ne_merchant'); eq(P.hand[0].kx.slice().sort(), ['poison', 'shield'], 'Горгулья и Гадюка: Щит и Яд в зелье'); }
  { reset(); P.perks = ['f_az2']; put(G, P, 'az_eagle', 0); for (let i = 0; i < 3; i++) sell('t_ne'); eq([P.hand[0].a, P.hand[0].h], [6, 10], 'Дар «Шабаш»: зелье вдвое сильнее'); }
  { reset(); const z = put(G, P, 't_guard', 0), a = put(G, P, 't_az', 0), b = put(G, P, 't_az', 0); put(G, P, 'az_coatlicue', 0); P.hand = [{ u: G.uid++, id: 'sp_potion', sp: 1, a: 5, h: 5, br: [], kx: [] }]; act(G, 0, { t: 'play', u: P.hand[0].u, tg: a.u }); eq([a.atk, b.atk, z.atk], [CARD.t_az.atk + 5, CARD.t_az.atk + 5, CARD.t_guard.atk], 'Праматерь ведьм: пьют и соседи из Ковена, чужие — нет'); }
  { reset(); const h = put(G, P, 'az_huitzil', 0); P.hand = [{ u: G.uid++, id: 'sp_potion', sp: 1, a: 1, h: 1, br: [], kx: [] }]; act(G, 0, { t: 'play', u: P.hand[0].u, tg: h.u }); eq([h.atk, h.hp], [CARD.az_huitzil.atk + 1 + 2, CARD.az_huitzil.hp + 1 + 3], 'Ведьма шабаша: после зелья Ковен +2/+3'); }
  { reset(); put(G, P, 'az_eagle', 0); const x = put(G, P, 't_guard', 0); P.gold = 9; P.shop.push({ u: G.uid++, id: 'sp_knife', sp: 1 }); act(G, 0, { t: 'buy', u: last(P.shop).u, cast: true, tg: x.u }); ok(P.pot.length === 1 && P.board.includes(x), 'Ритуальный нож: в Котёл, но остаётся на столе'); }
  { reset(); const w = put(G, P, 't_guard', 0); Object.assign(w, { atk: 7, hp: 9 }); const n = put(G, P, 'az_novice', 0, P.hand); act(G, 0, { t: 'play', u: n.u, at: 1 }); eq([n.atk, n.hp, P.board.length], [CARD.az_novice.atk + 7, CARD.az_novice.hp + 9, 1], 'Ученица ведьмы: забирает атаку и здоровье жертвы'); }
  {
    const eqd = (id) => { const x = put(G, P, 't_ne', 0); x.eq = [{ id: 'it_sword', a: 3, h: 0, lv: 1 }, { id: 'it_mail', a: 0, h: 3 }]; act(G, 0, { t: 'sell', u: x.u }); return P.hand.filter((h) => CARD[h.id].item).map((h) => h.id); };
    reset(); put(G, P, 'mg_ragman', 0); eq(eqd().sort(), ['it_mail', 'it_sword', 'it_sword'], 'Старьёвщик: вещи проданного вернулись в руку (отличная — двумя)');
    reset(); put(G, P, 'mg_ragman', 0); put(G, P, 'mg_ragman', 0); eq(eqd().length, 3, 'Два Старьёвщика: вещи возвращаются один раз');
    reset(); put(G, P, 'mg_ragman', 1); eq(eqd().length, 4, 'Золотой Старьёвщик: и ещё одна случайная');
    reset(); eq([eqd().length, P.selling], [0, undefined], 'Без Старьёвщика вещи пропадают');
  }
  { reset(); const o = put(G, P, 'az_highpriest', 0), c = put(G, P, 'az_xipe', 0), e = put(G, P, 'az_eagle', 0); sell('ne_merchant'); eq([o, c, e].map((x) => [x.atk - CARD[x.id].atk, x.hp - CARD[x.id].hp]), [[0, 0], [1, 4], [1, 3]], 'Старшая ведьма (другим +2 к здоровью), Болотная карга (+1/+2), Ведьмин ворон (+1/+1)'); }
  { reset(); put(G, P, 'rp_soulmaw', 0); P.brews = 4; for (let i = 0; i < 3; i++) sell('t_ne'); eq(P.hand[0].a, 3 + 4, 'Пожирательница душ: зелье сильнее на 1 за каждое сваренное раньше'); P.brews = 0; }
  { reset(); const w = put(G, P, 't_az', 0); Object.assign(w, { atk: 500, hp: 500 }); put(G, P, 'az_mictlan', 0); for (let i = 0; i < 8; i++) { P.pot = []; P.hand = [1, 2, 3].map(() => ({ u: G.uid++, id: 'sp_knife', sp: 1 })); for (const x of P.hand.slice()) act(G, 0, { t: 'play', u: x.u, tg: w.u }); for (const x of P.hand.slice()) act(G, 0, { t: 'play', u: x.u, tg: w.u }); } ok(w.atk < 620, 'Ковен: Нож и Чернокнижник больше не удваивают большое существо'); }
  { reset(); const h = put(G, P, 'az_herbs', 0); P.shop = [put(G, P, 'dw_miner', 0, []), put(G, P, 'nv_giant', 0, [])]; E.runFx(G, P, h, 'sot'); eq([P.pot.map((x) => x.id), P.shop.length], [['nv_giant'], 2], 'Собирательница трав: в Котле — сильнейшее из витрины, само оно остаётся'); P.shop = []; }
  { const a = m('az_tezcat', { atk: 0, hp: 50 }), o = dummy(0, 50), x = dummy(0, 5), r = runCombat(sd([x, a, o]), sd([dummy(0, 1)]), 1); ok(ev(r, 'die').some((e) => e.u === x.u) && atkOf(r, a.u) === 4 && atkOf(r, o.u) === 4, 'Чёрное зеркало: сосед слева погиб — всем +4/+4'); }
}
console.log('Боевые свитки:');
{
  const rd = (id, foes, o) => { const x = dummy(o && o.atk || 0, 50, { sc: [id] }); return { x, r: runCombat(sd([x].concat((o && o.with) || []), { tier: (o && o.tier) || 1 }), sd(foes), 1) }; };
  { const { r } = rd('sc_fire', [dummy(0, 90)], { tier: 4 }); eq([ev(r, 'read').length, ev(r, 'hit')[0].d], [1, 12], 'Свиток огня: 3 урона за уровень таверны'); }
  { const y = dummy(0, 40), z = dummy(0, 40), { x, r } = rd('sc_ward', [dummy(0, 90)], { with: [y, z] }); eq(ev(r, 'kw').filter((e) => e.k === 'shield' && e.v).map((e) => e.u), [x.u, y.u], 'Свиток щита: себе и соседу справа'); }
  { const { r } = rd('sc_fire', [dummy(0, 4), dummy(0, 5), dummy(0, 90)], { tier: 4 }); eq([ev(r, 'die').length >= 1, ev(r, 'hit').slice(0, 3).reduce((n, e) => n + e.d + Math.min(0, e.hp), 0)], [true, 12], 'Свиток огня: лишний урон достаётся следующему врагу'); }
  { const { r } = rd('sc_fire', [dummy(0, 4, { kw: kwm('shield') }), dummy(0, 4, { kw: kwm('shield') })], { tier: 4 }); eq(ev(r, 'hit').length, 0, 'Свиток огня: Щит гасит весь удар'); }
  { const { r } = rd('sc_storm', [dummy(0, 90), dummy(0, 90), dummy(0, 90)], { tier: 3 }); eq(ev(r, 'hit').map((e) => e.d), [3, 3, 3], 'Свиток бури: каждому врагу — уровень таверны'); }
  { const { x, r } = rd('sc_life', [dummy(60, 90)]); ok(ev(r, 'kw')[0].u === x.u && ev(r, 'kw')[0].k === 'reborn' && ev(r, 'sum').some((e) => e.reborn), 'Свиток второй жизни: Возрождение'); const y = dummy(0, 50, { sc: ['sc_life'], kw: kwm('reborn') }), q = runCombat(sd([y]), sd([dummy(0, 9)]), 1); eq(ev(q, 'kw')[0].k, 'shield', 'Свиток второй жизни: Возрождение уже есть — Щит'); }
  { const { x, r } = rd('sc_dash', [dummy(7, 90)], { atk: 5 }); const a = r.log.findIndex((e) => e.e === 'att'), b = r.log.findIndex((e, i) => i > a && e.e === 'att'); ok(r.log[a].u === x.u && !r.log.slice(a, b).some((e) => e.e === 'hit' && e.u === x.u) && r.log.slice(b).some((e) => e.e === 'hit' && e.u === x.u), 'Свиток натиска: атакует сразу и без ответа — один раз'); }
  { const { x, r } = rd('sc_dash', [dummy(7, 90)], { atk: 5, with: [m('ce_crow', { atk: 0 })] }); const at = r.log.map((e, i) => (e.e === 'att' ? i : -1)).filter((i) => i >= 0); ok(r.log[at[0]].u === x.u && r.log[at[1]].u === x.u && !r.log.slice(0, at[2]).some((e) => e.e === 'hit' && e.u === x.u), 'Свиток натиска и Боевой маг: две атаки подряд, обе без ответа'); }
  { const { x, r } = rd('sc_rage', [dummy(0, 90)], { atk: 6 }); ok(ev(r, 'buf')[0].u === x.u && ev(r, 'buf')[0].atk === 12, 'Свиток гнева: ещё столько же атаки'); }
  { const { r } = rd('sc_rage', [dummy(0, 9000)], { atk: 6, with: [m('ce_crow', { atk: 0, g: 1 })] }); eq(Math.max(...ev(r, 'buf').map((e) => e.atk)), 24, 'Свиток гнева и золотой Боевой маг: три чтения — вчетверо, а не в восемь раз'); }
  { const l = [dummy(0, 40), dummy(0, 40), dummy(0, 40)], { r } = rd('sc_star', [dummy(0, 90)], { with: l }); eq(ev(r, 'kw').filter((e) => e.k === 'shield' && e.v).length, 4, 'Свиток звёздных щитов: Щит всем своим'); }
  { const big = dummy(9, 90), mid = dummy(5, 90), { r } = rd('sc_ice', [dummy(2, 90), big, mid]); const st = ev(r, 'stun'); eq(st.filter((e) => e.v).map((e) => e.u), [big.u, mid.u], 'Свиток стужи: два самых сильных пропускают первую атаку'); }
  { const t = dummy(0, 90, { kw: kwm('shield', 'poison', 'taunt') }), { x, r } = rd('sc_void', [dummy(0, 90, { kw: kwm('wind') }), t]); ok(ev(r, 'kw').filter((e) => e.u === t.u && !e.v).length >= 3 && ['shield', 'poison', 'taunt'].every((k) => ev(r, 'kw').some((e) => e.u === x.u && e.k === k && e.v)), 'Свиток похищения: все свойства врага — себе'); const q = rd('sc_void', [dummy(0, 90)]); ok(ev(q.r, 'kw').some((e) => e.u === q.x.u && e.k === 'shield' && e.v), 'Свиток похищения: красть нечего — Щит'); }
  { const t = dummy(2, 90), { x, r } = rd('sc_flip', [t, dummy(0, 9)]); eq(ev(r, 'buf').slice(0, 2).map((e) => [e.u, e.hp]), [[t.u, 45], [x.u, 95]], 'Свиток иссушения: половина здоровья врага — себе'); }
  { const t = dummy(7, 90), { x, r } = rd('sc_mirror', [t], { atk: 0 }), hs = ev(r, 'hit').slice(0, 2); ok(hs[0].u === t.u && hs[0].d === 7 && !ev(r, 'hit').slice(0, 1).some((e) => e.u === x.u), 'Свиток отражения: первый урон получает сам враг'); }
  { const p = dummy(7, 90, { kw: kwm('poison') }), { r } = rd('sc_mirror', [p], { atk: 0 }); ok(ev(r, 'hit')[0].hp === 83 && !ev(r, 'hit')[0].poison, 'Свиток отражения: Яд не отражается'); }
  { const { r } = rd('sc_mirror', [dummy(7, 900)], { atk: 0, with: [m('ce_crow', { atk: 0, hp: 900, g: 1, kw: {} })] }); eq(ev(r, 'note').filter((e) => e.t === 'Отражено').length, 2, 'Свиток отражения: не больше двух раз за бой'); }
  { const a = dummy(5, 90, { sc: ['sc_mirror'] }), b = dummy(7, 90, { sc: ['sc_mirror'] }), r = runCombat(sd([a]), sd([b]), 1); eq(ev(r, 'note').length, 2, 'Свиток отражения: отражённое второй раз не отражается'); }
  { const e = m('ce_echo', { atk: 0, hp: 900 }), { r } = rd('sc_ward', [dummy(0, 90)], { with: [e] }); eq(ev(r, 'read').map((z) => z.u).includes(e.u), true, 'Чтица-эхо: читает и то, что прочёл сосед'); }
  { const { r } = rd('sc_fire', [dummy(0, 90)], { with: [m('ce_crow', { atk: 0 })] }); eq(ev(r, 'read').length, 2, 'Боевой маг: свиток читается ещё раз'); }
  { const b = m('ce_bramble', { atk: 0 }), { r } = rd('sc_fire', [dummy(0, 90)], { with: [b] }); eq(r.perm[0][b.u], { a: 1, h: 1 }, 'Терновый дух: навсегда +1/+1 за прочитанный свиток'); }
  { const f = m('ce_firemage', { atk: 0 }), t = dummy(0, 90), r = runCombat(sd([f], { casts: 33 }), sd([dummy(0, 9), t]), 1); ok(ev(r, 'hit')[0].u === t.u && ev(r, 'hit')[0].d === 33, 'Огненный маг: урон — число заклинаний'); }
  const { G, P } = soloT(4305); const reset = () => { P.board = []; P.hand = []; P.shop = []; P.perks = []; P.casts = 0; P.castN = 0; };
  const give = (id) => { const it = { u: G.uid++, id, sp: 1 }; P.hand.push(it); return it; };
  { reset(); const x = put(G, P, 't_ce', 0), a = give('sc_fire'), b = give('sc_ward'), c = give('sc_ward'); act(G, 0, { t: 'play', u: a.u, tg: x.u }); act(G, 0, { t: 'play', u: b.u, tg: x.u }); const no = act(G, 0, { t: 'play', u: c.u, tg: x.u }); ok(x.sc.join() === 'sc_fire,sc_ward' && !no.ok, 'Свитков на существе — не больше двух'); for (const p of G.players) p.ready = true; resolveRound(G); ok(!x.sc || !x.sc.length, 'Прочитанные свитки сгорают'); }
  { reset(); const x = put(G, P, 't_ce', 0); put(G, P, 'ce_scrollkeeper', 0); x.sc = ['sc_fire']; for (const p of G.players) p.ready = true; resolveRound(G); eq(x.sc, ['sc_fire'], 'Хранитель свитков: свитки не сгорают'); }
  { reset(); const s = put(G, P, 'ce_sprite', 0), k = put(G, P, 'ce_kelpie', 0), h = put(G, P, 'ce_horned', 0), z = put(G, P, 'ne_merchant', 0); const it = give('sp_coin'); act(G, 0, { t: 'play', u: it.u }); eq([s, k, h, z].map((x) => [x.atk - CARD[x.id].atk, x.hp - CARD[x.id].hp]), [[1, 2], [1, 2], [0, 1], [0, 0]], 'После заклинания: Искорка и Элементаль +1/+1, Волшебник — Магам +1 к здоровью, чужим ничего'); }
  { reset(); const c = put(G, P, 'ce_archdruid', 0), t = put(G, P, 't_in', 0); void c; const it = give('sp_battue'); act(G, 0, { t: 'play', u: it.u, tg: t.u }); ok(t.kw.were && t.atk === CARD.t_in.atk + 4, 'Архимаг: заклинание ещё раз — на то же существо, если оно подходит'); }
  { reset(); const a = put(G, P, 't_guard', 0), r = put(G, P, 'rp_mirror', 0), h = r.atk, it = give('sp_rune'); act(G, 0, { t: 'play', u: it.u, tg: a.u }); ok(a.kw.last && !r.kw.last && r.atk === h + 2, 'Зеркальный маг: заклинание действует и на него, но чужая механика не передаётся'); }
  { reset(); P.casts = 7; const h = put(G, P, 'ce_hillgiant', 0, P.hand); act(G, 0, { t: 'play', u: h.u }); eq(h.atk, CARD.ce_hillgiant.atk + 3, 'Голем чародея: +1/+1 за каждые два заклинания'); }
  // Странствующие барды складываются
  reset(); put(G, P, 'ce_bard', 0); put(G, P, 'ce_bard', 0); eq(E.buyCost(P, { id: 'sp_relic', sp: 1 }, G), CARD.sp_relic.cost - 2, 'Два барда: заклинания на 2 дешевле');
}
console.log('Вещи и комплекты:');
{
  const { G, P } = soloT(4306); const reset = () => { P.board = []; P.hand = []; P.shop = []; P.perks = []; };
  const wear = (x, id) => { const it = E.recruitCtx(G, P, null).forge(id); return act(G, 0, { t: 'play', u: it.u, tg: x.u }); };
  reset(); const x = put(G, P, 't_guard', 0), a0 = x.atk, h0 = x.hp; wear(x, 'it_sword'); eq([x.atk - a0, E.eqN(x)], [3, 1], 'Меч: +2 и ещё +1 за уровень таверны');
  wear(x, 'it_sword'); ok(x.atk - a0 === 6 + E.FINE && x.hp - h0 === E.FINE && x.eq.length === 1 && x.eq[0].lv === 1 && E.eqN(x) === 2, 'Две одинаковые вещи сливаются в отличную: ещё +2/+2');
  wear(x, 'it_mail'); eq(E.setsOf(x).length, 0, 'Два из трёх — ещё не комплект'); wear(x, 'it_banner'); eq(E.setsOf(x).length, 0, 'Чужому комплект не засчитывается'); x.id = 't_me'; eq(E.setsOf(x).map((s) => s.id), ['knight'], 'Меч, Кольчуга и Знамя — Рыцарский комплект');
  { const k = dt('me', 5, 90, { eq: ['it_sword', 'it_mail', 'it_banner'].map((id) => ({ id })) }), r = runCombat(sd([k]), sd([dummy(0, 9), dummy(0, 9, { kw: kwm('taunt') }), dummy(0, 9)]), 1), i = r.log.findIndex((e) => e.e === 'att'), j = r.log.findIndex((e, z) => z > i && e.e === 'att'); eq(r.log.slice(i, j).filter((e) => e.e === 'hit').map((e) => e.d).filter((d) => d).sort().join(), '2,5', 'Рыцарский комплект: одному соседу цели — треть урона'); }
  { const k = dt('me', 50, 90, { eq: [{ id: 'it_dagger' }, { id: 'it_cloak' }] }), r = runCombat(sd([k]), sd([dummy(0, 9), dummy(0, 9)]), 1); ok(ev(r, 'kw').some((e) => e.u === k.u && e.k === 'stealth' && e.v === 1), 'Комплект тени: убил — снова Скрытность'); }
  { const k = dt('me', 0, 90, { kw: kwm('shield'), eq: [{ id: 'it_amulet' }, { id: 'it_spiked' }] }), r = runCombat(sd([k]), sd([dummy(5, 90)]), 1); eq(ev(r, 'kw').filter((e) => e.u === k.u && e.k === 'shield').map((e) => e.v), [0, 1, 0], 'Комплект стража: Щит возвращается один раз за бой'); }
  { reset(); const y = put(G, P, 't_guard', 0), z = put(G, P, 'mg_tailor', 0), f = put(G, P, 'mg_fighter', 0), g0 = P.gold; put(G, P, 'mg_dealer', 0); wear(y, 'it_mail'); eq([y.atk - 2, P.gold - g0], [1, 1], 'Портной: ещё +1/+2; Продавец доспехов: 1 золотой'); void z; const fa = f.atk; wear(f, 'it_mail'); eq(f.atk - fa, 4, 'Гильдейский боец: на него — ещё +3/+3 (и +1/+2 Портного)'); wear(f, 'it_mail'); eq(P.gold - g0, 3, 'Продавец доспехов: золотой за каждую вещь'); }
  { reset(); const y = put(G, P, 't_guard', 0), g = put(G, P, 'mg_great', 0); wear(y, 'it_sword'); ok(E.eqN(g) === 1 && g.atk === CARD.mg_great.atk + 2, 'Великий мастер: копия вещи — соседям, числа вполовину'); }
  { reset(); const y = put(G, P, 't_guard', 0); wear(y, 'it_sword'); wear(y, 'it_cloak'); const c = put(G, P, 'rp_copyist', 0, P.hand); act(G, 0, { t: 'play', u: c.u }); eq(E.eqN(c), 2, 'Мастер-подражатель: копии вещей'); const e = put(G, P, 'mg_elder', 0, P.hand), b0 = y.atk; act(G, 0, { t: 'play', u: e.u }); ok(y.eq.filter((q) => q.lv).length === 1 && y.atk === b0 + E.FINE, 'Старшина гильдии: одна вещь на каждом — отличная'); }
  { reset(); const s = put(G, P, 'mg_bladesmith', 0, P.hand); act(G, 0, { t: 'play', u: s.u }); ok(P.disc && P.disc.length === 3 && P.disc.every((q) => q.sp && E.ITEM[q.id]) && P.discT === 'вещь', 'Оружейница: Раскопки — три вещи на выбор'); const id = P.disc[1].id; act(G, 0, { t: 'pick', u: P.disc[1].u }); ok(P.hand[0].id === id && P.disc, 'Выбранная вещь — в руку, и вторые Раскопки'); act(G, 0, { t: 'pick', u: P.disc[0].u }); ok(!P.disc && P.hand.length === 2, 'Две вещи'); }
  { const q = m('mg_quarter', { atk: 0 }), y = dummy(0, 50, { eq: [{ id: 'it_sword' }, { id: 'it_mail', lv: 1 }] }), c = m('mg_champion', { atk: 0 }), r = runCombat(sd([q, y, c]), sd([dummy(0, 1)]), 1); eq([atkOf(r, y.u), atkOf(r, c.u)], [3, 1], 'Интендант: +1 к атаке за вещь (отличная — за две); Чемпион: +1/+1 за каждые две'); }
  { reset(); const three = [0, 1, 2].map(() => put(G, P, 't_guard', 0, P.hand)); void three; E.checkTriple(G, P); ok(P.hand.some((q) => q.g), 'Тройка собралась'); }
  { // тройка сохраняет вещи и сливает одинаковые
    reset(); const a = put(G, P, 't_bun', 0), b = put(G, P, 't_bun', 0); wear(a, 'it_sword'); wear(b, 'it_sword'); put(G, P, 't_bun', 0, P.hand); E.checkTriple(G, P); const g = P.hand.concat(P.board).find((q) => q.g); ok(g && g.eq.length === 1 && g.eq[0].lv === 1, 'Тройка: вещи переходят, одинаковые сливаются в отличную'); }
}
{ // «Версия 45»: простые вещи растут с таверной, у новых — свои приёмы
  const { G, P } = soloT(4545); const reset = () => { P.board = []; P.hand = []; P.shop = []; P.perks = []; }, wear = (x, id) => { E.equipItem(G, P, x, id, null); return x; };
  reset(); P.tier = 5; { const x = put(G, P, 't_guard', 0), a = x.atk, h = x.hp; wear(x, 'it_sword'); wear(x, 'it_mail'); wear(x, 'it_banner'); eq([x.atk - a, x.hp - h], [8, 14], 'Меч, Кольчуга и Знамя на 5-й таверне: +7, +8, +1/+6'); }
  { reset(); const g0 = P.gold, l = [0, 1, 2].map(() => wear(put(G, P, 't_guard', 0), 'it_purse')); void l; P.fxl = []; E.purseGold(G, P); eq([P.gold - g0, P.fxl.filter((x) => x.k === 'gold').length], [3, 3], 'Кошель: 1 золотой в начале хода с каждого'); }
  const it = (...l) => ({ eq: l.map((id) => ({ id })) });
  { const x = dummy(6, 90, Object.assign(it('it_cloak'), { kw: kwm('stealth') })), r = runCombat(sd([x]), sd([dummy(0, 90)]), 1); eq(ev(r, 'hit').slice(0, 2).map((e) => e.d), [9, 6], 'Плащ: удар из Скрытности в полтора раза сильнее, дальше — обычный'); }
  { const x = dummy(6, 90, it('it_hammer')), t = dummy(0, 90, { kw: kwm('shield') }), r = runCombat(sd([x]), sd([t]), 1); eq([ev(r, 'kw')[0].v, ev(r, 'hit')[0].d], [0, 6], 'Осадный молот: Щит снят, и урон нанесён'); const p = runCombat(sd([dummy(0, 90)]), sd([dummy(6, 90, it('it_hammer'))]), 1); ok(ev(p, 'hit')[0].d === 6, 'Осадный молот: без Щита бьёт один раз'); }
  { const x = dummy(1, 1, { eq: [{ id: 'it_ring', a: 1, h: 2 }, { id: 'it_sword', a: 7, h: 0 }, { id: 'it_amulet', a: 0, h: 1 }], kw: kwm('taunt') }), y = dummy(3, 90), r = runCombat(sd([x, y]), sd([dummy(5, 200)]), 3), h = ev(r, 'heir'); ok(h.length === 1 && h[0].t === y.u && h[0].l.map((e) => e.id).join() === 'it_sword,it_amulet' && ev(r, 'buf').some((e) => e.u === y.u && e.atk === 3 + 3) && ev(r, 'kw').some((e) => e.u === y.u && e.k === 'shield' && e.v), 'Перстень: вещи погибшего — случайному из своих, чисел — треть, сам перстень пропадает'); }
  { const x = dt('me', 50, 900, it('it_hammer', 'it_purse')), r = runCombat(sd([x]), sd([1, 2, 3, 4, 5].map(() => dummy(1, 5))), 1); eq([r.loot[0], E.setsOf(x).map((s) => s.id)], [5, ['toll']], 'Комплект сборщика: золото за каждого убитого'); }
  { const t = dummy(20, 90, { eq: [{ id: 'it_sword', a: 9, h: 0, lv: 0 }] }), a = m('rb_lookout'), r = runCombat(sd([dummy(0, 1)], { hand: [a] }), sd([t]), 1); ok(ev(r, 'steal').length === 1 && ev(r, 'buf').some((e) => e.u === t.u && e.atk === 11), 'Кража: у вещи забирают столько, сколько она дала'); }
}
{ // журнал таверны — только то, что случилось: по нему экран меняет числа (fxHold)
  const { G, P } = soloT(4546); P.board = []; P.hand = []; P.shop = []; P.perks = []; P.fxl = []; const x = put(G, P, 't_guard', 0), R = E.recruitCtx(G, P, 'hero');
  R.buff(x, 0, 0); x.kw.shield = 1; R.give(x, 'shield'); eq(P.fxl.length, 0, 'Пустое усиление и свойство, которое уже есть, в журнал не пишутся');
  P.hp = 30; R.heal(2); R.heal(2); eq(P.fxl.map((e) => e.k), ['full'], 'Здоровье полное — одна запись «full»');
  P.hp = 20; P.fxl = []; const w = put(G, P, 'dd_bloodwitch', 0); for (let i = 0; i < 4; i++) { const v = put(G, P, 't_guard', 0); R.sacrifice(v); } eq([P.hp, P.fxl.filter((e) => e.k === 'hheal').length], [24, 4], 'Кровавая ведьма: +1 за каждую жертву'); void w; void (0);
}
console.log('Поглощение и дыхание:');
{
  const { G, P } = soloT(4307); const reset = (shop) => { P.board = []; P.hand = []; P.perks = []; P.shop = (shop || ['ne_kraken', 'ne_merchant']).map((id) => { G.pool[id]--; return E.mkMinion(G, id, 0); }); };
  reset(); const d = put(G, P, 'pe_glutton', 0, P.hand); act(G, 0, { t: 'play', u: d.u }); ok(d.atk === CARD.pe_glutton.atk + 4 && d.hp === CARD.pe_glutton.hp + 5 && d.fed === 1 && P.shop.length === 1, 'Прожорливый змей: съел сильнейшего — половина атаки и здоровья, и он сыт');
  { const r = runCombat(sd([m('pe_lion', { atk: 0, fed: 1 })], { tier: 5 }), sd([dummy(0, 90), dummy(0, 90), dummy(0, 90), dummy(0, 90)]), 1); ok(ev(r, 'breath')[0].t.length === 2 && ev(r, 'hit').length === 2 && ev(r, 'hit').every((e) => e.d === E.breathOf(5)), 'Дыхание сытого дракона: три случайных врага'); }
  eq(ev(runCombat(sd([dummy(0, 9, { fed: 1 })]), sd([dummy(0, 90)]), 1), 'breath').length, 0, 'Дышат только Драконы'); eq(ev(runCombat(sd([m('pe_manydiv', { atk: 0, fed: 1 })]), sd([dummy(0, 900)]), 1), 'breath').length, 2, 'Двуглавый дракон дышит дважды');
  for (const p of G.players) p.ready = true; resolveRound(G); ok(!d.fed, 'После боя дракон снова голоден');
  { reset(); const l = put(G, P, 'pe_light', 0), n = put(G, P, 'pe_chick', 0), g = put(G, P, 'pe_ghoul', 0), hd = put(G, P, 'rp_hoard', 0), g0 = P.gold; const R = E.recruitCtx(G, P, g.u), a0 = g.atk; void hd; const e = R.consume(g); eq([l.atk - CARD.pe_light.atk, g.atk - a0 - Math.ceil(e.atk / 2), P.gold - g0], [1, 2, 1], 'Кобольд +1/+1, Драконья нянька — поглотившему +2/+2, Хранитель клада — 1 золотой'); void n; }
  { reset(['va_bat']); const g = put(G, P, 'pe_ghoul', 0), v = P.shop[0]; v.kw = { leech: 1, stone: 1, last: 1, were: 1, taunt: 1 }; put(G, P, 'pe_whitediv', 0); E.recruitCtx(G, P, g.u).consume(g); eq(['leech', 'stone', 'last', 'were', 'taunt'].filter((k) => g.kw[k]), ['taunt'], 'Белый дракон: механики чужих фракций не достаются'); }
  { reset(['rb_poison']); const g = put(G, P, 'pe_ghoul', 0); put(G, P, 'pe_whitediv', 0); E.recruitCtx(G, P, g.u).consume(g); ok(g.kw.poison && !g.kw.amb, 'Белый дракон: свойства поглощённого (кроме Засады)'); }
  { reset(['ne_kraken']); P.perks = ['f_pe2']; const g = put(G, P, 'pe_ghoul', 0); E.recruitCtx(G, P, g.u).consume(g); eq(g.atk, CARD.pe_ghoul.atk + CARD.ne_kraken.atk, 'Дар «Драконья кровь»: целиком'); }
  { reset(['ne_kraken', 'ne_merchant', 'ne_seeker', 'ne_bog']); const g = put(G, P, 'pe_mountain', 0, P.hand); act(G, 0, { t: 'play', u: g.u }); eq(P.shop.length, 1, 'Древний дракон: съел трёх'); }
  { const l = [1, 2, 3, 4].map(() => dummy(0, 90)), d = dt('pe', 0, 9, { fed: 1 }), f = (g) => runCombat(sd([d, m('pe_ash', { atk: 0, hp: 500, g })], { tier: 4 }), sd(l), 1); eq([ev(f(0), 'hit').length >= 4, ev(f(0), 'hit')[0].d, ev(f(1), 'hit')[0].d], [true, 2, 4], 'Пепельный дракон: дыхание — всем врагам, у золотого вдвое сильнее'); }
  { const d = dt('pe', 0, 9, { fed: 1 }), e = m('pe_ember', { atk: 0, hp: 500 }), r = runCombat(sd([d, e]), sd([dummy(0, 90)]), 1); eq(r.perm[0][d.u], { a: 1, h: 1 }, 'Огнегривый змей: дохнувшему — навсегда +1/+1'); }
}
console.log('Засада и кража:');
{
  const amb = (hand, board, foes, o) => runCombat(sd(board, Object.assign({ hand }, o || {})), sd(foes), 1), out = (r) => ev(r, 'sum').filter((e) => e.amb).map((e) => e.m.id);
  { const r = amb([m('rb_lookout'), m('rb_lookout'), m('rb_lookout')], [dummy(0, 1), dummy(0, 1), dummy(0, 1)], [dummy(9, 900)]); eq(out(r).length, 2, 'Засада: за бой выходит не больше двух'); }
  { const r = amb([m('rb_lookout'), m('rb_lookout'), m('rb_lookout')], [m('rb_ataman', { atk: 0, hp: 900 }), dummy(0, 1, { kw: kwm('taunt') })], [dummy(9, 900)]); eq(out(r).length, 3, 'Атаман: на одно больше'); }
  { const t = dummy(9, 900, { eq: [{ id: 'it_sword' }] }), r = amb([m('rb_lookout')], [dummy(0, 1)], [t]), s = ev(r, 'steal')[0]; ok(s.w === 'it_sword' && s.t === t.u && ev(r, 'buf').some((e) => e.u === t.u && e.atk === 6), 'Кража: сначала вещь'); }
  { const t = dummy(9, 900, { kw: kwm('wind') }), r = amb([m('rb_lookout')], [dummy(0, 1)], [t]), s = ev(r, 'steal')[0]; ok(s.w === 'wind' && ev(r, 'kw').some((e) => e.u === s.u && e.k === 'wind' && e.v === 1), 'Кража: нет вещи — свойство'); }
  { const t = dummy(9, 900), r = amb([m('rb_lookout')], [dummy(0, 1)], [t], { tier: 4 }), s = ev(r, 'steal')[0]; ok(s.w === 'atk' && ev(r, 'buf').some((e) => e.u === t.u && e.atk === 5) && ev(r, 'buf').some((e) => e.u === s.u && e.atk === CARD.rb_lookout.atk + 4), 'Кража: ни вещи, ни свойства — атака за уровень таверны'); }
  { const f = m('rb_fence', { atk: 0, hp: 900 }), a = m('rb_lookout'), r = amb([a], [dummy(0, 1, { kw: kwm('taunt') }), f], [dummy(9, 900)]); eq([r.perm[0][f.u], r.perm[0][a.u]], [{ a: 4, h: 4 }, { a: 4, h: 4 }], 'Скупщик краденого: оба навсегда +4/+4'); }
  { const k = m('rb_king', { atk: 0, hp: 900 }), a = m('rb_lookout'), r = amb([a], [dummy(0, 1, { kw: kwm('taunt') }), k], [dummy(9, 900)]); eq(r.perm[0][a.u], { a: 7, h: 7 }, 'Король разбойников: вышедший навсегда +7/+7'); }
  { const a = m('rb_cutthroat'), r = amb([a], [dummy(0, 1)], [dummy(9, 900)]), i = r.log.findIndex((e) => e.e === 'sum'); eq(r.log.slice(i).find((e) => e.e === 'att').u, a.u, 'Душегуб: выйдя, сразу атакует'); }
  { const a = m('rb_avenger'), r = amb([a], [dummy(7, 1)], [dummy(9, 900)]); ok(ev(r, 'buf').some((e) => e.u === a.u && e.atk >= CARD.rb_avenger.atk + 7), 'Лесной мститель: атака погибшего'); }
  { const r = amb([m('rb_brothers')], [dummy(0, 1)], [dummy(9, 900)]); ok(ev(r, 'sum').some((e) => e.m.id === 'tk_thug'), 'Братья с большой дороги: рядом Головорез'); }
  { const r = amb([m('dd_graverob')], [dummy(0, 1)], [dummy(9, 900)], { grave: ['nv_giant'] }); ok(ev(r, 'sum').some((e) => e.m.id === 'nv_giant' && e.m.und), 'Расхититель могил: поднимает с Кладбища'); }
  { const r = amb([], [m('rb_purse', { atk: 0, hp: 1 }), m('rb_robber', { atk: 50, hp: 900 })], [dummy(9, 9), dummy(9, 9)]); eq(r.loot[0], 2, 'Срезатель кошельков и Дорожный грабитель: по 1 золотому'); }
}
console.log('Двойные и Наёмники:');
{
  { const { G, P } = soloT(4390); P.board = []; const v = put(G, P, 't_va', 0), z = put(G, P, 't_guard', 0); put(G, P, 'dd_silver', 0); E.equipItem(G, P, v, 'it_mail', 'hero'); E.equipItem(G, P, z, 'it_mail', 'hero'); ok(v.kw.leech && v.atk === CARD.t_va.atk + 3 && !z.kw.leech && z.atk === CARD.t_guard.atk, 'Кровавый ювелир: вещь на Вампира — Вампиризм и +3/+3, чужому — только вещь'); }
  { const a = m('dd_ambwolf'), r = runCombat(sd([dummy(0, 1)], { hand: [a] }), sd([dummy(9, 900)]), 1); eq(ev(r, 'beast')[0].u, a.u, 'Волк из чащи: выходя из Засады, обращается'); }
  { const { G, P } = soloT(4308); P.board = []; P.hand = []; P.shop = [E.mkMinion(G, 'ne_kraken', 0)]; G.pool.ne_kraken--; const w = put(G, P, 'dd_bonewyrm', 0, P.hand); act(G, 0, { t: 'play', u: w.u }); ok(P.grave.includes('ne_kraken') && w.fed, 'Костяной змей: съеденное — на Кладбище'); const h = P.hp; const s = put(G, P, 'dd_scarlet', 0, P.hand); act(G, 0, { t: 'play', u: s.u }); ok(P.hp === h - 2 && P.hand.some((x) => x.sp), 'Алый чародей: −2 здоровья и заклинание'); }
  { const { G, P } = soloT(4309); P.board = []; P.hand = []; const f = put(G, P, 'dd_forgedrake', 0), g = put(G, P, 'pe_ghoul', 0); void f; P.shop = ['ne_kraken', 'ne_merchant'].map((id) => { G.pool[id]--; return E.mkMinion(G, id, 0); }); P.lateN = 0; E.recruitCtx(G, P, g.u).consume(g); E.recruitCtx(G, P, g.u).consume(g); eq(P.hand.filter((x) => x.sp).length, 2, 'Дракон-кузнец: вещь за каждое поглощение'); }
  const db = m('ne_double', { g: 1, atk: 14, hp: 14 }), r1 = runCombat(sd([db]), sd([dummy(20, 20)]), 1); ok(ev(r1, 'xf').length === 1 && ev(r1, 'buf').some((e) => e.u === db.u && e.atk === 27 && e.hp === 27), 'Золотой Двойник: копия один раз и ещё +7/+7');
}
// каждое существо: выставить, продать, сыграть бой — без ошибок, пул сходится
{
  let bad = 0; const ALLC = E.CARD_LIST.filter((c) => !c.token && !c.id.startsWith('t_')); ok(ALLC.length === 238, `Существ в игре: ${ALLC.length}`);
  for (const [i, c] of ALLC.entries()) for (const g of [0, 1]) {
    try {
      const { G, P } = soloT(500 + i * 2 + g); P.board = []; P.hand = []; P.tier = 4; P.grave = ['nv_giant'];
      for (const id of ['t_guard', 'tk_hito', 'dw_miner']) put(G, P, id, 0);
      const x = put(G, P, c.id, g, P.hand), r = c.merge ? act(G, 0, { t: 'play', u: x.u, onto: P.board.find((y) => E.isTribe(y, c.tribe)).u }) : act(G, 0, { t: 'play', u: x.u, at: 1 });
      if (!r.ok) { bad++; console.log('  не выставить', c.id, r.err); }
      while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u });
      if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после', c.id, g); }
      for (const p of G.players) p.ready = true;
      resolveRound(G);
      if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после боя', c.id, g); }
      const y = P.board.find((z) => z.id === c.id); if (y) { act(G, 0, { t: 'sell', u: y.u }); while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u }); }
      if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после продажи', c.id, g); }
    } catch (err) { bad++; console.log(c.id, err); }
  }
  eq(bad, 0, 'Каждое существо (и золотое): Клич, Слияние, бой, продажа — без ошибок, пул сходится');
  bad = 0;
  const rich = (G, P) => { for (const x of P.board) { x.kw.last = 1; x.kw.stone = 1; x.kw.were = 1; x.eq = [{ id: 'it_mail', a: 0, h: 4 }]; } P.hp = 20; put(G, P, 't_rb', 0); for (const x of P.board) if (E.isTribe(x, 'va')) x.kw.leech = 1; put(G, P, 'jp_tanuki', 0); put(G, P, 'dw_miner', 0); put(G, P, 't_rb', 0, P.hand); P.tier = 5; P.grave = ['nv_giant', 'nv_queen', 'dw_miner']; }; // стол, на котором есть всё, что нужно заклинанию
  for (const s of E.SPELL_LIST) { try { const { G, P } = soloT(2600); P.board = []; P.hand = []; P.tier = 6; P.grave = ['nv_giant']; for (const id of ['az_eagle', 't_guard', 'va_fledgling', 'pe_lion', 't_ce', 't_in']) put(G, P, id, 0); put(G, P, 't_bun', 0, P.hand); const it = { u: G.uid++, id: s.id, sp: 1 }; if (s.potion) Object.assign(it, { a: 2, h: 2, br: E.TRIBE_IDS.slice(), kx: ['shield'] }); P.hand.push(it); const go = () => act(G, 0, { t: 'play', u: it.u, tg: s.tg ? (P.board.find((x) => s.tg(P, x)) || P.board[1]).u : undefined }); let r = go(); if (!r.ok) { rich(G, P); r = go(); } if (!r.ok) { bad++; console.log('  не применить', s.id, r.err); } while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u }); if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после', s.id); } resolveRound(G); } catch (err) { bad++; console.log(s.id, err); } }
  eq(bad, 0, 'Каждое заклинание, вещь, свиток и зелье из десяти фракций: применяется без ошибок');
}
console.log('Раскопки, знамения, реликвии, гости под фракции:');
{
  // Раскопки: одно из трёх — главной фракции
  let own = 0, spread = new Set(); const N1 = 60;
  for (let s = 0; s < N1; s++) { const { G, P } = soloT(5000 + s); P.board = []; P.hand = []; P.tier = 3; put(G, P, 'dw_miner', 0); put(G, P, 'dw_brewer', 0); E.discover(G, P, { tier: 3 }); const i = P.disc.findIndex((x) => E.isTribe(x, 'cn')); if (i >= 0) own++; spread.add(i); if (new Set(P.disc.map((x) => x.id)).size !== 3 || !P.disc.every((x) => CARD[x.id].tier === 3)) own = -999; }
  ok(own === N1 && spread.size === 3, `Раскопки: среди трёх всегда есть существо главной фракции, на любом месте (${own} из ${N1})`);
  { let c = 0; for (let s = 0; s < 40; s++) { const { G, P } = soloT(5100 + s); P.board = []; P.hand = []; P.tier = 3; put(G, P, 'dw_miner', 0); E.discover(G, P, { tier: 3 }); if (P.disc.some((x) => E.isTribe(x, 'cn'))) c++; } ok(c < 35, 'Одно существо — ещё не главная фракция'); }
  { const { G, P } = soloT(5200); P.board = []; P.hand = []; P.tier = 1; const h = put(G, P, 'ce_hound', 0, P.hand); act(G, 0, { t: 'play', u: h.u }); ok(P.disc.every((x) => E.SCROLL[x.id] && E.SCROLL[x.id].tier === 1) && P.discT === 'боевой свиток', 'Гончая мага: Раскопки свитков по уровню таверны'); act(G, 0, { t: 'pick', u: P.disc[0].u }); P.tier = 3; const b = put(G, P, 'rp_book', 0, P.hand); act(G, 0, { t: 'play', u: b.u }); ok(P.disc.length === 3 && P.disc.every((x) => E.SPELL[x.id] && !E.SPELL[x.id].hid), 'Живая книга: Раскопки заклинаний'); }
  const om = (id, round) => { const G = newGame({ seed: 5300, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), mods: { o: 1 }, omen: id }), P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); P.hero = 'freya'; P.pw = 0; if (round) G.round = round; return { G, P }; };
  const go = (G) => { for (const p of G.players) p.ready = true; resolveRound(G); };
  eq(E.OMEN_LIST.filter((o) => o.tr).map((o) => o.tr).sort(), E.TRIBE_IDS.slice().sort(), 'У каждой фракции — своё знамение');
  { let bad = 0, own = 0; for (let s = 0; s < 300; s++) { const G = newGame({ seed: 6000 + s, players: NAMES8(), mods: { o: 1 } }), tr = E.OMEN[G.omen].tr; if (tr) own++; if (tr && !G.tribes.includes(tr)) bad++; } ok(!bad && own > 100 && own < 200, `Знамение фракции — только если она в партии (${own} из 300)`); }
  { const { G, P } = om('o_cauldron'); go(G); P.gold = 9; P.board = [E.mkMinion(G, 't_az', 0)]; for (let i = 0; i < 2; i++) { const x = put(G, P, 'dw_miner', 0); act(G, 0, { t: 'sell', u: x.u }); } ok(P.hand.some((x) => x.id === 'sp_potion') && viewFor(G, 0).me.potNeed === 2, 'Ведьмин час: Котлу хватает двух жертв'); }
  { const { G, P } = om('o_stone'); go(G); P.gold = 20; P.board = []; P.hand = []; const a = E.mkMinion(G, 'dw_miner', 0), b = E.mkMinion(G, 'dw_miner', 0), c = E.mkMinion(G, 'nv_dog', 0); P.shop = [a, b, c]; eq([a, b, c].map((x) => E.buyCost(P, x, G)), [2, 2, 3], 'Знамение фракции: первое её существо на 1 дешевле'); act(G, 0, { t: 'buy', u: a.u }); eq([b, c].map((x) => E.buyCost(P, x, G)), [3, 3], '…а второе — по обычной цене'); }
  { const { G, P } = om('o_stars'); P.board = [E.mkMinion(G, 't_guard', 0), E.mkMinion(G, 't_ce', 0)]; go(G); ok((P.board[1].sc || []).length === 1 && !P.board[0].sc, 'Ночь падающих звёзд: свиток в начале хода'); }
  { const { G, P } = om('o_hunger'); const x = E.mkMinion(G, 't_pe', 0); P.board = [x]; x.hp = 50; go(G); ok(x.atk + x.hp > 52 && P.fxl.some((f) => f.k === 'eat'), 'Год дракона: сильнейшее поглощает существо из витрины'); }
  { const { G, P } = om('o_crafts', 2); go(G); ok(P.disc && P.disc.every((x) => E.ITEM[x.id]), 'Ярмарка мастеров: на 3-м ходу Раскопки вещей'); }
  { const { G, P } = om('o_ambush'); P.hand = [E.mkMinion(G, 't_guard', 0), E.mkMinion(G, 'rb_lookout', 0)]; eq([E.fightSide(G, P).hand.map((x) => x.id), E.perkN(P, 'f4_rb1')], [['rb_lookout'], 1], 'Смутное время: из Засады выходит на одного больше, но только свои'); }
  const bo = (om, a, b) => runCombat(sd(a, { om: [om], grave: ['nv_giant'] }), sd(b, { om: [om] }), 1);
  for (const [id, pk] of [['o_stone', 'f2_cn2'], ['o_thirst', 'f4_va2'], ['o_risen', 'f_jp2']]) { const G = om(id).G; ok(G.players.every((p) => E.perkN(p, pk) === 1), `Знамение ${id}: механика сильнее у каждого`); }
  { const { G, P } = om('o_beasts', 1); go(G); eq([G.round, E.isMoon(G, P), viewFor(G, 0).me.moonEvery], [2, true, 2], 'Ночь зверей: полнолуние — каждый второй ход'); }
  { const G = om('o_valkyr').G; ok(G.players.every((p) => E.perkN(p, 'f_no1') === 1), 'Зов валькирий: Последний удар сильнее у каждого'); }
  // реликвии фракций
  eq(E.RELIC_LIST.filter((o) => o.tr).map((o) => o.tr).sort(), E.TRIBE_IDS.slice().sort(), 'У каждой фракции — своя реликвия');
  { let bad = 0, own = 0; for (let s = 0; s < 120; s++) { const G = newGame({ seed: 6400 + s, players: NAMES8(), mods: { r: 1 } }), P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); const t = G.tribes[s % 5], id = POOL_IDS.find((x) => CARD[x].tribe === t && !CARD[x].tribe2 && G.pool[x] && !x.startsWith('t_')); P.board = []; P.hand = []; put(G, P, id, 0); put(G, P, id, 0); P.choice = null; E.offerRelics(G, P, 1); if (P.choice.opts.some((x) => E.RELIC[x].tr && !G.tribes.includes(E.RELIC[x].tr))) bad++; if (P.choice.opts.some((x) => E.RELIC[x].tr === t) && new Set(P.choice.opts).size === 3) own++; } eq([bad, own], [0, 120], 'Реликвии: только фракций партии, одна из трёх — главной фракции'); }
  { const { G, P } = soloT(5400); P.board = []; const x = put(G, P, 't_az', 0), c = put(G, P, 't_ce', 0), d = put(G, P, 't_pe', 0); E.attachRelic(G, P, x, { id: 'r_ladle', lv: 2 }); E.attachRelic(G, P, x, { id: 'r_anvil', lv: 1 }); E.attachRelic(G, P, c, { id: 'r_mark', lv: 1 }); E.attachRelic(G, P, d, { id: 'r_scale', lv: 1 }); const h1 = x.hp; P.hand = [{ u: G.uid++, id: 'sp_potion', sp: 1, a: 1, h: 1, br: [], kx: [] }]; act(G, 0, { t: 'play', u: P.hand[0].u, tg: x.u }); eq(x.hp - h1, 13, 'Половник ведьмы 2-й ступени: зелье даёт ещё +12/+12'); const h2 = x.hp; E.equipItem(G, P, x, 'it_mail', null); eq(x.hp - h2, 4 + 2, 'Ремень оружейника: вещь даёт ещё +2/+2'); go(G); ok((c.sc || []).length === 1, 'Закладка чародея: свиток в начале хода'); ok(viewFor(G, 0).me.eot && viewFor(G, 0).me.eot.log.some((f) => f.k === 'eat' && f.t === d.u), 'Драконья чешуя: ужин в конце хода'); }
  { const { G, P } = soloT(5401); P.board = []; const a = put(G, P, 't_guard', 0), g = put(G, P, 't_cn', 0); P.relq = [{ id: 'r_heart', lv: 1 }]; const no = act(G, 0, { t: 'relic', u: a.u }); ok(!no.ok && P.relq.length === 1 && act(G, 0, { t: 'relic', u: g.u }).ok && g.kw.stone && !P.relq.length, 'Каменное сердце носят только Гномы'); }
  { let bad = 0; for (let s = 0; s < 80; s++) { const { G, P } = soloT(5410 + s); P.board = []; P.hand = []; put(G, P, 't_ce', 0); P.choice = null; E.offerRelics(G, P, 1); if (P.choice.opts.some((id) => E.RELIC[id].own && E.RELIC[id].tr !== 'ce')) bad++; } eq(bad, 0, 'Реликвию фракции не предлагают, если надеть её некому'); }
  { const r = runCombat(sd([dummy(0, 1, { rel: [{ id: 'r_bell', lv: 1 }], dr: ['raise'] })], { grave: ['nv_giant'] }), sd([dummy(9, 90)]), 1); ok(ev(r, 'sum')[0].m.id === 'nv_giant', 'Погребальный колокол: поднимает с Кладбища'); const q = runCombat(sd([dummy(0, 9, { rel: [{ id: 'r_hook', lv: 3 }] })]), sd([dummy(9, 90, { kw: kwm('wind', 'shield', 'taunt') })]), 1); eq(ev(q, 'steal').length, 3, 'Воровской крюк 3-й ступени: крадёт трижды'); }
  // гости фракций
  { let bad = 0; const seen = new Set(); for (let s = 0; s < 60; s++) { const G = newGame({ seed: 6600 + s, players: NAMES8(), mods: { g: 1 } }), P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); G.round = 4; go(G); const g = E.GUEST[G.guest]; seen.add(g.id); if (g.tr && !g.tr.some((t) => G.tribes.includes(t))) bad++; } ok(!bad && seen.size > 9, `Гости фракций — только если хотя бы одна из двух есть в партии (${seen.size} разных)`); ok(E.GUEST_LIST.filter((g) => g.tr).flatMap((g) => g.tr).sort().join() === E.TRIBE_IDS.slice().sort().join(), 'Гости: каждая фракция — у одного из пяти'); }
  { const deal = (id, i, f) => { const { G, P } = soloT(5500); P.board = []; P.hand = []; P.grave = []; G.guest = id; P.gold = 20; put(G, P, 't_guard', 0); put(G, P, 't_bun', 0); put(G, P, 't_cry', 0); if (f) f(G, P); P.choice = null; E.offerGuest(G, P); const r = act(G, 0, { t: 'choose', i }); if (!r.ok) console.log('  гость', id, i, r.err); return { G, P, r }; }, with1 = (t) => (G, P) => { P.board = [put(G, P, 't_' + t, 0, []), put(G, P, 't_bun', 0, [])]; };
    { const { P } = deal('carver', 0, with1('cn')); ok(P.board[0].kw.stone && P.board[0].hp > 3, 'Сказитель рун: Гному — Каменная кожа и числа'); const q = deal('carver', 0).P; ok(!q.board[0].kw.stone && q.board[0].hp > 3, '…чужому — только числа'); } { const { P } = deal('carver', 1); eq([P.board.filter((x) => x.kw.last).length, P.board[1].atk], [1, 4], 'Клятва у очага: двум +3/+2, Северянину — ещё и Последний удар'); }
    { const { P } = deal('herbalist', 0, (G, P) => { P.pot = [{ id: 'dw_miner', a: 2, h: 4 }]; }); const z = P.hand.find((x) => x.id === 'sp_potion'); eq(z && [z.a, z.h, P.board.length], [1 + 2 * P.tier, 2 + 2 * P.tier, 3], 'Наспех сваренное: зелье из того, что есть, и сверху ещё'); } { const { G, P } = deal('herbalist', 1, with1('in')); ok(E.isMoon(G, P) && P.board[0].kw.were, 'Волчья ягода: Оборотню — полнолуние и Обращение'); }
    { const { G, P } = deal('digger', 0, (G, P) => { P.grave = ['nv_giant']; }); ok(P.hand[0].id === 'nv_giant' && !P.grave.length && poolTotal(G) === pool0(G), 'Вскрыть могилу: копия в руку, пул сходится'); } { const { P } = deal('digger', 1, (G, P) => { put(G, P, 't_rb', 0, P.hand); }); ok(P.hand[0].kw.amb && P.hand[0].atk === CARD.t_rb.atk + 5, 'Спрятать в кустах: Разбойнику — Засада и +5/+5'); }
    { const { P } = deal('stranger', 0, with1('va')); ok(P.hp === 27 && P.board[0].kw.leech && !P.board[1].kw.leech && P.board[1].atk === 5, 'Поцелуй в шею: −3 здоровья, двум +4/+4, Вампиру — Вампиризм'); } { const { P } = deal('stranger', 1, with1('pe')); ok(P.board[0].atk > 2 && P.board[0].fed, 'Ужин при свечах: Дракон поглотил'); const q = deal('stranger', 1).P; eq(q.board[0].atk, 5, '…нет Драконов — +3/+3'); }
    { const { P } = deal('scribe', 0, with1('ce')); ok(P.disc && E.SCROLL[P.disc[0].id] && P.discQ.length === 1, 'Свитки на вес: двое Раскопок'); } { const { P } = deal('scribe', 1); ok(P.disc && E.ITEM[P.disc[0].id], 'Вещь на заказ'); } }
  // Дары: у стола из двух фракций — Дары обеих; Подвиг фракции — её великий Дар
  { const { G, P } = soloT(5600); let two = 0; for (let i = 0; i < 40; i++) { P.board = []; for (const id of ['dw_miner', 'dw_brewer', 'dw_hammer', 'va_bat', 'va_hound', 'va_cup']) put(G, P, id, 0); P.choice = null; P.choiceQ = []; E.offerBoons(G, P, 2); const tr = P.choice.opts.map((o) => E.PERK[o.id].tr).filter(Boolean); if (tr.slice().sort().join() === 'cn,va' && P.choice.opts.some((o) => o.cost <= 1) && new Set(P.choice.opts.map((o) => o.id)).size === 4) two++; } eq(two, 40, 'Дары: по три существа двух фракций — по Дару обеих, и дешёвый вариант остался'); }
  { let n = 0, bad = 0; for (let s = 0; s < 80; s++) { const { G, P } = soloT(5700 + s); P.board = []; P.hand = []; put(G, P, 'va_bat', 0); put(G, P, 'va_hound', 0); P.choice = null; E.offerQuests(G, P); const o = P.choice.opts[1]; if (E.QUEST[o.id].tr) { n++; if (E.QUEST[o.id].tr !== 'va' || o.r !== 'f4_va2') bad++; } } ok(n > 25 && !bad, `Подвиг фракции — её великий Дар (${n})`); }
}
console.log('Силы сорока героев:');
{
  const seen = new Set(), H = (id, pw, seed) => { const x = soloT(seed || 7001); x.P.hero = id; x.P.pw = pw || 0; x.P.board = []; x.P.hand = []; x.P.perks = []; x.P.shop = []; x.P.used = false; x.P.usedN = 0; x.P.pot = []; seen.add(id + (pw ? 2 : '')); return x; };
  const use = (x) => act(x.G, 0, { t: 'power' }), next = (x) => { for (const p of x.G.players) p.ready = true; resolveRound(x.G); };
  const lay = (x, ...ids) => ids.map((id) => put(x.G, x.P, id, 0)), sell = (x, m) => act(x.G, 0, { t: 'sell', u: m.u });
  const hs = (id, pw, board, o) => { seen.add(id + (pw ? 2 : '')); return sd(board, Object.assign({ hero: id, pws: { [id + (pw ? 2 : '')]: 1 }, tier: 3 }, o || {})); };
  const D = (...a) => dummy(...a), P0 = kwm('taunt');
  // --- Северяне
  { const x = H('odin'); x.P.freeRef = 1; x.P.gold = 5; x.P.shop = []; next(x); eq(x.P.freeRef, 1, 'Хальвдан: первое обновление бесплатно'); const g = x.P.gold; act(x.G, 0, { t: 'roll' }); eq(x.P.gold, g, '…золото не потрачено'); }
  { const x = H('odin', 1); x.P.tier = 3; use(x); ok(x.P.disc.every((m) => CARD[m.id].tier === 4), 'Хальвдан 2: Раскопки уровнем выше'); }
  { const r = runCombat(hs('thor', 0, [D(0, 9)]), sd([D(0, 50)]), 1); eq(ev(r, 'hit').map((e) => e.d), [3], 'Бьёрн: 3 урона в начале боя'); }
  { const a = D(5, 9), r = runCombat(hs('thor', 1, [D(1, 9), a]), sd([D(0, 5)]), 1); ok(ev(r, 'kw').some((e) => e.u === a.u && e.k === 'wind') && atkOf(r, a.u) === 7, 'Бьёрн 2: Ярость и +2/+2 самому сильному'); }
  { const x = H('hel'); const [a] = lay(x, 't_guard'); next(x); ok(E.hasDr(a) && a.dr.includes('shade'), 'Сигрун: Посмертие «Тень»'); }
  { const r = runCombat(hs('hel', 1, [0, 1, 2].map(() => D(3, 1, { kw: kwm('last') }))), sd([D(9, 900)]), 1); eq(ev(r, 'zap').filter((e) => e.k === 'last').length, 5, 'Сигрун 2: первые два Последних удара — ещё раз'); }
  { const x = H('freya'); use(x); eq(x.P.bank, 3, 'Астрид: 3 золотых в следующем ходу'); }
  { const r = runCombat(hs('freya', 1, [D(0, 1, { kw: P0 }), D(0, 1, { kw: P0 }), D(0, 900), D(0, 900)]), sd([D(9, 900)]), 1); eq(ev(r, 'kw').filter((e) => e.k === 'shield' && e.v === 1).length, 2, 'Астрид 2: Щит после гибели двух первых'); }
  // --- Нежить
  { const x = H('amaterasu'); x.P.grave = ['nv_giant', 'dw_miner']; const was = poolTotal(x.G); use(x); ok(x.P.hand[0].id === 'nv_giant' && x.P.grave.join() === 'dw_miner' && poolTotal(x.G) === was, 'Мортимер: сильнейший с Кладбища — в руку'); }
  { const r = runCombat(hs('amaterasu', 1, [m('jp_kappa', { atk: 0, hp: 1 }), m('jp_kappa', { atk: 0, hp: 1 })]), sd([D(9, 900)]), 1); eq(ev(r, 'sum').filter((e) => e.s === 0).map((e) => !!e.m.g), [false, false, true, false], 'Мортимер 2: каждое третье призванное — золотое'); }
  { const r = runCombat(hs('susanoo', 0, [D(9, 900)]), sd([m('dw_miner', { atk: 0, hp: 1 }), m('dw_miner', { atk: 0, hp: 1 })]), 1); eq(ev(r, 'sum').filter((e) => e.s === 0).length, 1, 'Вальдрик: первый убитый враг — на вашей стороне'); }
  { const k = D(8, 80), r = runCombat(hs('susanoo', 1, [D(0, 1), D(0, 1)]), sd([k]), 1); eq(ev(r, 'buf').filter((e) => e.u === k.u).map((e) => e.atk), [4], 'Вальдрик 2: убийца крайнего левого слабеет вдвое, один раз'); }
  { const r = runCombat(hs('izanami', 0, [D(0, 1), D(0, 1)], { grave: ['nv_giant'] }), sd([D(9, 900)]), 1); eq(ev(r, 'sum').map((e) => e.m.id), ['nv_giant'], 'Изабо: на место первого погибшего — с Кладбища'); }
  { const x = H('izanami', 1); const [a] = lay(x, 't_guard'); use(x); ok(a.dr.includes('hito2'), 'Изабо 2: Посмертие «два Скелета»'); }
  { const x = H('gretta'); const [a] = lay(x, 'dw_miner'); a.hp = 1; const foe = x.G.players[E.nextOpp(x.G, 0)]; if (foe) { foe.board = [E.mkMinion(x.G, 'ne_kraken', 0)]; x.G.pool.ne_kraken--; foe.board[0].atk = 50; foe.board[0].hp = 500; } next(x); ok(x.P.shop.some((m) => m.id === 'dw_miner'), 'Гретта: копия погибшего первым — в витрине'); }
  { const x = H('gretta', 1); const [a] = lay(x, 'dw_miner'); a.atk += 5; sell(x, a); use(x); ok(x.P.hand[0].id === 'dw_miner' && x.P.hand[0].atk === CARD.dw_miner.atk, 'Гретта 2: проданное возвращается'); }
  // --- Ковен
  { const x = H('tonatiuh'); for (const a of lay(x, 'dw_miner', 'dw_miner', 'nv_dog', 'ne_merchant')) { ok(!x.P.disc, 'Гризельда: раньше четвёртой жертвы Раскопок нет'); sell(x, a); } ok(x.P.disc && x.P.disc.length === 3, 'Гризельда: четвёртая жертва — Раскопки'); }
  { const x = H('tonatiuh', 1), h = x.P.hp, g = x.P.gold; x.P.armor = 5; use(x); eq([x.P.hp - h, x.P.gold - g, x.P.armor], [-1, 1, 5], 'Гризельда 2: здоровье за золото, броня не тратится'); }
  { const x = H('tlaloc'); const l = lay(x, 'dw_miner', 'dw_miner'); for (const a of l) sell(x, a); eq(x.P.shop.filter((m) => m.sp).length, 1, 'Агата: заклинание — после первой жертвы за ход'); }
  { const t = D(0, 90, { kw: kwm('taunt', 'shield', 'wind') }), r = runCombat(hs('tlaloc', 1, [D(0, 9)]), sd([D(0, 90, { kw: {} }), t]), 1); eq(ev(r, 'kw').filter((e) => e.u === t.u && e.v === 0).length, 3, 'Агата 2: смывает все свойства со случайного врага, у которого они есть'); }
  { const x = H('xochiquetzal'); lay(x, 'dw_miner'); const g = x.P.gold; use(x); eq([x.P.gold - g, x.P.board.length], [3, 0], 'Розамунда: 3 золотых за жертву'); }
  { const x = H('xochiquetzal', 1); const [a, b] = lay(x, 't_guard', 'dw_miner'); b.atk = 9; b.hp = 7; const a0 = a.atk, h0 = a.hp; sell(x, b); eq([a.atk - a0, a.hp - h0], [Math.floor(CARD.dw_miner.atk / 2), Math.floor(CARD.dw_miner.hp / 2)], 'Розамунда 2: половина атаки и здоровья карты жертвы'); }
  { const x = H('jadwiga'); const [a, b] = lay(x, 'dw_miner', 't_guard'); use(x); const c = x.P.board[0]; eq([CARD[c.id].tier, x.P.board.length, x.P.board[1] === b, x.P.board.includes(a)], [CARD.dw_miner.tier + 1, 2, true, false], 'Ядвига: жертва, а на её месте — существо уровнем выше'); }
  { const t = D(5, 90), r = runCombat(hs('jadwiga', 1, [D(0, 9)]), sd([D(1, 9), t]), 1); ok(ev(r, 'buf').some((e) => e.u === t.u && e.atk === 2 && e.hp === 87), 'Ядвига 2: Порча — по 1 за уровень таверны'); }
  // --- Маги
  { const x = H('morrigan'); E.rollShop(x.G, x.P, true); eq(x.P.shop.filter((m) => m.sp).length, 2, 'Вивиана: в витрине два заклинания'); }
  { const r = runCombat(hs('morrigan', 1, [D(0, 1), D(0, 1)]), sd([D(9, 900)]), 1); eq(ev(r, 'hit').filter((e) => e.d === 1).length, 2, 'Вивиана 2: 1 урон за каждого погибшего'); }
  { const x = H('dagda'); const [a, b, c] = lay(x, 't_guard', 't_guard', 't_guard'); x.P.hand = [{ u: x.G.uid++, id: 'sp_rune', sp: 1 }]; act(x.G, 0, { t: 'play', u: x.P.hand[0].u, tg: a.u }); eq([a, b, c].map((m) => !!m.kw.last), [true, true, false], 'Альдемар: заклинание — и на соседа справа'); }
  { const x = H('dagda', 1); lay(x, 't_guard'); use(x); eq(x.P.casts, 1, 'Альдемар 2: применяет случайное заклинание'); }
  { const x = H('selina'); x.P.bank = 0; for (let i = 0; i < 3; i++) { x.P.hand = [{ u: x.G.uid++, id: 'sp_coin', sp: 1 }]; act(x.G, 0, { t: 'play', u: x.P.hand[0].u }); } eq(x.P.bank, 8, 'Селина: третье заклинание — дважды'); }
  { const x = H('selina', 1); use(x); ok(x.P.hand.length === 1 && x.P.hand[0].sp && CARD[x.P.hand[0].id].tier <= x.P.tier, 'Селина 2: заклинание в руку'); }
  { const x = H('thoth'); x.P.tier = 2; x.P.upDisc = 0; const c = E.upCost(x.P, x.G); x.P.hero = 'freya'; eq(c - E.upCost(x.P, x.G), 2, 'Бенедикт: улучшение дороже на 2'); x.P.hero = 'thoth'; act(x.G, 0, { t: 'up' }); ok(x.P.disc.every((m) => CARD[m.id].tier === 2), 'Бенедикт: Раскопки прежнего уровня'); }
  { const x = H('thoth', 1); x.G.round = 4; next(x); ok(x.P.disc && x.P.disc.every((m) => CARD[m.id].tier === x.P.tier), 'Бенедикт 2: на 5-м ходу Раскопки'); }
  // --- Гномы
  { const x = H('hilda'); const [a, b] = lay(x, 't_guard', 't_cn'); use(x); ok(b.kw.stone && !a.kw.stone, 'Хильда: Каменная кожа Гному, а не чужому'); }
  { const x = H('hilda', 1); x.G.round = 9; x.P.buys = 0; x.P.gold = 40; const got = []; for (const id of ['dw_miner', 'nv_dog', 'dw_hammer', 'dw_miner']) { const m = E.mkMinion(x.G, id, 0); x.G.pool[id]--; x.P.shop = [m]; act(x.G, 0, { t: 'buy', u: m.u }); got.push(m.atk - CARD[id].atk); } eq(got, [0, 0, 3, 0], 'Хильда 2: каждый второй Гном — +3/+3, чужие не в счёт'); }
  { const z = D(0, 9), a = dt('cn', 0, 9), r = runCombat(hs('grimbold', 0, [z, a, dt('cn', 0, 9)]), sd([D(0, 9)]), 1); eq([ev(r, 'kw').filter((e) => e.k === 'stone').map((e) => e.u), ev(r, 'rec')[0].u, ev(r, 'rec')[0].n], [[a.u], a.u, 9], 'Гримбольд: крайнему левому Гному — Каменная кожа и 3 Отдачи за уровень таверны'); }
  { const r = runCombat(hs('grimbold', 1, [D(0, 9, { kw: kwm('stone') }), D(0, 9)]), sd([D(0, 9)]), 1); eq(ev(r, 'rec')[0].n, 6, 'Гримбольд 2: Отдача — по 2 за уровень таверны'); }
  { const x = H('torvald'); x.P.gold = 20; const c = E.upCost(x.P, x.G); act(x.G, 0, { t: 'up' }); eq(x.P.gold, 20 - c + 2, 'Торвальд: +2 золотых за улучшение'); }
  { const x = H('torvald', 1); x.P.gold = 9; next(x); eq(x.P.gold - x.P.maxGold, 10, 'Торвальд 2: всё неистраченное золото — на следующий ход, и ещё 1'); }
  { const r = runCombat(hs('brigitta', 0, [D(0, 9)]), sd([D(3, 90)]), 1), w = ev(r, 'sum')[0]; ok(w.m.id === 'tk_wall' && w.m.hp === 15 && w.m.kw.taunt && w.i === 0, 'Бригитта: стена слева, 5 здоровья за уровень'); }
  { const r = runCombat(hs('brigitta', 1, [D(0, 90)]), sd([D(3, 90)]), 1); eq(ev(r, 'miss').length, 2, 'Бригитта 2: первые две атаки противника — мимо'); }
  // --- Гильдия
  { const x = H('konrad'); use(x); ok(E.ITEM[x.P.hand[0].id], 'Конрад: случайная вещь'); }
  { const x = H('konrad', 1); x.G.round = 3; next(x); eq(x.P.hand.filter((m) => E.ITEM[m.id]).length, 2, 'Конрад 2: на 4-м ходу две вещи'); }
  { const x = H('matias'); const [a] = lay(x, 't_guard'), h0 = a.hp; E.equipItem(x.G, x.P, a, 'it_sword', null); eq(a.hp - h0, 3, 'Матиас: каждая вещь даёт ещё +3/+3'); E.equipItem(x.G, x.P, a, 'it_sword', null); ok(a.hp - h0 >= 6, 'Матиас: и вторая тоже'); }
  { const x = H('matias', 1); x.G.round = 2; next(x); eq(x.P.hand.filter((m) => E.ITEM[m.id]).length, 1, 'Матиас 2: на 3-м ходу вещь'); }
  { const x = H('frederika'); const id = POOL_IDS.find((i) => CARD[i].tier === 4 && x.G.pool[i]); put(x.G, x.P, id, 0); put(x.G, x.P, id, 0, x.P.hand); const was = poolTotal(x.G); E.checkTriple(x.G, x.P); ok(x.P.hand.some((m) => m.g && m.id === id) && poolTotal(x.G) === was, 'Фредерика: золотое из двух, пул сходится'); }
  { const x = H('frederika', 1); use(x); eq(x.P.hand[0].id, 'it_amulet', 'Фредерика 2: Талисман'); }
  { const x = H('hermes'); E.rollShop(x.G, x.P, true); eq(x.P.shop.filter((m) => !m.sp).length, RULES.shopSize[1] + 1, 'Бертран: в витрине на одно существо больше'); }
  { const x = H('hermes', 1); const a = E.mkMinion(x.G, 'nv_dog', 0); next(x); const c2 = E.buyCost(x.P, a, x.G); next(x); eq(E.buyCost(x.P, a, x.G) - c2, 1, 'Бертран 2: в чётный ход первое существо дешевле'); }
  // --- Драконы
  { const x = H('rostam'); const [a] = lay(x, 't_pe'), h0 = a.hp; x.P.shop = [E.mkMinion(x.G, 'ne_kraken', 0)]; x.G.pool.ne_kraken--; use(x); ok(a.hp > h0 && !x.P.shop.length, 'Арвид: существо поглощает из витрины'); }
  { const G = newGame({ seed: 7100, players: NAMES8(), tribes: E.TRIBE_IDS.slice() }), P = G.players[0]; P.heroOpts[0] = 'rostam'; act(G, 0, { t: 'hero', id: 'rostam', pw: 1 }); seen.add('rostam2'); while (G.round < 6) { P.hp = 99; for (const p of G.players) p.ready = true; resolveRound(G); } ok(P.hand.some((m) => m.id === 'tk_eggdrake' && m.atk > 5) && poolTotal(G) === pool0(G), 'Арвид 2: на 6-м ходу вылупился дракон, пул сходится'); }
  { const x = H('scheherazade'); x.P.tier = 3; use(x); ok(x.P.shop.length === 1 && CARD[x.P.shop[0].id].tier === 3, 'Мирабель: существо уровня таверны в витрину'); }
  { const x = H('scheherazade', 1); const a = E.mkMinion(x.G, 'nv_dog', 0); x.G.pool.nv_dog--; x.P.shop = [a]; const t0 = a.atk; act(x.G, 0, { t: 'freeze' }); next(x); eq(a.atk - t0, 2, 'Мирабель 2: замороженное +2/+2'); }
  { const go = (pw, win, id) => { const x = H(id, pw, 7200); const [a] = lay(x, 't_guard'); a.atk = win ? 90 : 0; a.hp = win ? 900 : 1; for (const p of x.G.players.slice(1)) { p.board = [E.mkMinion(x.G, 't_guard', 0)]; x.G.pool.t_guard--; p.board[0].atk = win ? 0 : 50; p.board[0].hp = win ? 1 : 90; } x.P.bank = 0; next(x); return x; };
    { const x = go(0, true, 'darina'); eq(x.P.gold - x.P.maxGold, 1, 'Дарина: 1 золотой после победы'); } { const x = go(1, false, 'lucrezia'); eq(x.P.gold - x.P.maxGold, 2, 'Лукреция 2: 2 золотых после поражения'); }
    { const x = go(0, false, 'severin'); ok(x.P.board[0].hp > 1, 'Северин: урон героя — здоровьем крайнему левому'); } { const x = go(1, true, 'zhil'); ok(x.P.hand.some((m) => m.sp && CARD[m.id].tier === 1), 'Жиль 2: после победы заклинание 1-го уровня'); }
    { const x = go(1, true, 'lukan'); ok(x.P.shop.some((m) => m.id === 't_guard'), 'Лукан 2: копия существа противника — в витрине'); }
    { const x = H('lucrezia', 0, 7200); x.P.hp = 1; x.P.armor = 0; lay(x, 't_guard'); x.P.board[0].atk = 0; for (const p of x.G.players.slice(1)) { p.board = [E.mkMinion(x.G, 't_guard', 0)]; x.G.pool.t_guard--; p.board[0].atk = 50; p.board[0].hp = 90; } next(x); ok(x.P.alive && x.P.hp === 5, 'Лукреция: один раз остаётся с 5 здоровья'); } }
  { const t = D(0, 90), r = runCombat(hs('darina', 1, [D(0, 9)]), sd([t, D(0, 90)]), 1); eq(ev(r, 'hit').map((e) => [e.u === t.u, e.d]), [[true, 6]], 'Дарина 2: удвоенный уровень таверны — крайнему левому врагу'); }
  { const x = H('athena'); const c = E.upCost(x.P, x.G); x.P.hero = 'freya'; eq(E.upCost(x.P, x.G) - c, 1, 'Изольда: улучшение дешевле на 1'); }
  { const a = D(0, 9), r = runCombat(hs('athena', 1, [a, D(0, 9)]), sd([D(0, 9)]), 1); eq(ev(r, 'kw').filter((e) => e.k === 'shield').map((e) => e.u), [a.u], 'Изольда 2: Щит крайнему левому'); }
  // --- Оборотни
  { const z = D(20, 9), a = dt('in', 9, 9), r = runCombat(hs('ranulf', 0, [z, dt('in', 1, 9), a]), sd([D(0, 9)]), 1); eq(ev(r, 'beast')[0].u, a.u, 'Ранульф: самый сильный Оборотень начинает бой зверем'); }
  { const a = dt('in', 50, 900), b = D(1, 900), r = runCombat(hs('ranulf', 1, [a, b]), sd(Array.from({ length: 7 }, () => D(1, 9))), 1); let n = 0; const l = ev(r, 'att'); l.forEach((e, i) => { if (e.u === b.u && i && l[i - 1].u === a.u) n++; }); ok(n >= 1 && n <= 4, `Ранульф 2: сосед справа сразу атакует (${n})`); }
  { const x = H('rowena'); x.P.tier = 3; use(x); const w = x.P.board[0]; ok(w.kw.were && w.atk === 4 && w.hp === 4, 'Ровена: Волк-спутник 2/2 и +1/+1 за уровень выше 1-го'); }
  { const l = [D(0, 5), D(0, 90), D(0, 6)], r = runCombat(hs('rowena', 1, l), sd([D(0, 9)]), 1); eq(ev(r, 'kw').filter((e) => e.k === 'stealth').map((e) => e.u).sort(), [l[0].u, l[2].u].sort(), 'Ровена 2: Скрытность двум слабым здоровьем'); }
  { const x = H('lukan'); const [w, d] = lay(x, 't_guard', 'dw_miner'); w.kw.were = 1; const a0 = [w.atk, w.hp, d.atk]; x.G.round = 1; next(x); eq([w.atk - a0[0], w.hp - a0[1], d.atk - a0[2]], [3, 2, 0], 'Лукан: в полнолуние оборотни получают +3/+2'); }
  { const x = H('lukan'); eq([1, 2, 3, 4, 5].map((n) => { x.G.round = n; return E.isMoon(x.G, x.P); }), [false, true, true, true, false], 'Лукан: полнолуние и на чётных ходах'); }
  { const x = H('veles'); lay(x, 'dw_miner', 'dw_miner'); let n = 0; for (let i = 0; i < 12; i++) { E.rollShop(x.G, x.P, true); if (x.P.shop.some((m) => !m.sp && E.isTribe(m, 'cn'))) n++; } eq(n, 12, 'Тандор: в каждой витрине — существо главной фракции'); }
  { const r = runCombat(hs('veles', 1, [D(0, 9)]), sd([D(0, 90)]), 1), w = ev(r, 'sum')[0]; ok(w.m.id === 'tk_beast' && w.m.atk === 6 && w.m.hp === 6, 'Тандор 2: Лесной зверь, 2/2 за уровень'); }
  // --- Разбойники
  { const x = H('reynar'); put(x.G, x.P, 't_guard', 0, x.P.hand); put(x.G, x.P, 't_rb', 0, x.P.hand); eq(E.fightSide(x.G, x.P).hand.map((y) => y.id), ['t_rb'], 'Рейнар: Разбойники в руке — в Засаде, остальные нет'); }
  { const r = runCombat(hs('reynar', 0, [D(0, 1)], { hand: [m('rb_lookout')] }), sd([D(9, 900)]), 1), a = ev(r, 'sum').find((e) => e.amb); ok(a && ev(r, 'buf').some((e) => e.u === a.m.u && e.atk === a.m.atk + 3 && e.hp === a.m.hp + 3), 'Рейнар: выйдя из Засады, существо получает +3/+3'); }
  { const l = () => [m('rb_lookout'), m('rb_lookout'), m('rb_lookout'), m('rb_lookout')], r = runCombat(hs('reynar', 1, [D(0, 1), D(0, 1), D(0, 1)], { hand: l() }), sd([D(9, 900)]), 1); eq(ev(r, 'sum').filter((e) => e.amb).length, 3, 'Рейнар 2: из Засады выходят трое'); }
  { const x = H('marika'); x.P.tier = 3; use(x); const w = x.P.hand[0]; ok(w.id === 'tk_thug' && w.kw.amb && w.atk === 7 && w.hp === 6, 'Марика: Головорез с Засадой'); }
  { const r = runCombat(hs('marika', 1, [D(50, 900)]), sd([D(0, 1), D(0, 1)]), 1); eq(r.loot[0], 1, 'Марика 2: 1 золотой за первое убийство'); }
  { const r = runCombat(hs('zhil', 0, [D(0, 1), D(0, 1)]), sd([D(9, 900)]), 1); eq(ev(r, 'hit').filter((e) => e.d === 9 && e.hp > 800).length, 1, 'Жиль: 3 урона за уровень убийце первого'); }
  { const x = H('maui'); x.P.shop = ['ne_kraken', 'nv_dog'].map((id) => { x.G.pool[id]--; return E.mkMinion(x.G, id, 0); }); use(x); eq(x.P.hand[0].id, CARD.ne_kraken.atk >= CARD.nv_dog.atk ? 'ne_kraken' : 'nv_dog', 'Рыжебород: самое сильное из витрины — в руку'); }
  { const t = D(9, 90), a = D(1, 9), r = runCombat(hs('maui', 1, [a, D(0, 9)]), sd([D(2, 90), t]), 1); eq([atkOf(r, a.u), ev(r, 'buf').find((e) => e.u === t.u).atk], [4, 6], 'Рыжебород 2: крадёт атаку'); }
  // --- Вампиры
  { const x = H('kazimir'); use(x); const a = E.mkMinion(x.G, 'nv_dog', 0); x.G.pool.nv_dog--; x.P.shop = [a]; const h = x.P.hp, g = x.P.gold; act(x.G, 0, { t: 'buy', u: a.u }); eq([x.P.hp - h, x.P.gold - g], [-3, 0], 'Казимир: следующее существо — за 3 здоровья'); }
  { const a = dt('va', 0, 9), r = runCombat(hs('kazimir', 1, [D(0, 9), a, dt('va', 0, 9)]), sd([D(0, 9)]), 1); eq(ev(r, 'kw').filter((e) => (e.k === 'leech' || e.k === 'shield') && e.v).map((e) => [e.u, e.k]), [[a.u, 'leech'], [a.u, 'shield']], 'Казимир 2: крайнему левому Вампиру — Вампиризм и Щит'); }
  { const t = D(0, 90), w = D(0, 5), r = runCombat(hs('severin', 1, [D(0, 9), w]), sd([D(0, 9), t]), 1); eq([hpOf(r, t.u), hpOf(r, w.u)], [87, 8], 'Северин 2: здоровье самого здорового врага — самому слабому'); }
  { const x = H('hercules'); const l = lay(x, 'dw_miner', 'dw_miner', 'va_bat', 'nv_dog'), a0 = l.map((m) => m.atk); act(x.G, 0, { t: 'ready' }); resolveRound(x.G); const d = l.filter((m, i) => m.atk > a0[i]); ok(d.length === 2 && !d.every((m) => m.id === 'dw_miner'), 'Эдгар: двое разных фракций +1/+1 в конце хода'); }
  { const x = H('hercules', 1); lay(x, 'dw_miner', 'ne_kraken'); x.P.board[0].atk += 5; x.G.round = 1; next(x); const c = x.P.board.find((m) => m.id !== 'ne_kraken'); ok(c && CARD[c.id].tier === CARD.dw_miner.tier + 1 && E.cardIs(CARD[c.id], 'cn') && c.atk === CARD[c.id].atk + 5, 'Эдгар 2: на 2-м ходу слабейшее — уровнем выше, той же фракции, усиления остались'); }
  const all = E.HERO_LIST.flatMap((h) => [h.id, h.id + '2']); eq(all.filter((k) => !seen.has(k)), [], `Проверены все силы (${seen.size})`);
  const passive = E.HERO_LIST.flatMap((h) => [h.power, h.power2]).filter((p) => p.cost == null).length; ok(passive >= 56, `Сил, которые действуют сами: ${passive} из 80 (не меньше 70 %)`);
}
// ===== золотые, броня, ограничение урона =====
{
  ok(cardText('jp_raiju', true).includes(TX('jp_raiju') + ' урона') && cardText('jp_raiju', true).includes('ещё раз'), 'Текст золотого: те же числа и «срабатывает ещё раз»');
  eq(cardText('gr_bard', true), CARD.gr_bard.gtext, 'Глашатай золотой: «ещё 2 раза»');
}
{
  // броня и ограничение урона
  const G = newGame({ seed: 42, players: NAMES8(), autoHeroes: true });
  ok(G.players.every((p) => p.hp === 30 - (p.bled || 0) && p.armor === (HERO[p.hero].armor || 0)), 'У всех 30 здоровья и броня своего героя');
  ok(HERO_LIST.every((h) => h.armor >= 0 && h.armor <= 15), 'Броня героев от 0 до 15');
  eq([RULES.cap(1), RULES.cap(3), RULES.cap(4), RULES.cap(7), RULES.cap(8), RULES.cap(20)], [5, 5, 10, 10, 15, 15], 'Ограничение урона: 5 / 10 / 15 по ходам');
  // большой стол против пустого на 2-м ходу: урон не больше 5, сначала броня
  const P = G.players[0], Q = G.players[1];
  for (const p of G.players) p.ready = true;
  G.pairs = [[P.pid, Q.pid]].concat(G.pairs.filter(([a, b]) => a !== P.pid && b !== P.pid && a !== Q.pid && b !== Q.pid));
  P.board = [0, 1, 2, 3, 4, 5].map(() => E.mkMinion(G, 'dw_deep', 0)); Q.board = []; Q.armor = 3;
  E.resolveRound(G);
  const f = G.fights.find((x) => x.a === P.pid || x.b === P.pid);
  ok(f && f.dmg === 5 && f.full > 5 && Q.armor === 0 && Q.hp === 28, `Урон ограничен 5, броня 3 ушла первой (здоровье ${Q.hp}, броня ${Q.armor})`);
}
{
  // ограничение снимается, когда живых четверо
  const G = newGame({ seed: 43, players: NAMES8(), autoHeroes: true });
  for (const p of G.players.slice(4)) { p.alive = false; p.place = 8; }
  const P = G.players[0], Q = G.players[1];
  G.pairs = [[P.pid, Q.pid], [G.players[2].pid, G.players[3].pid]];
  P.board = [0, 1, 2, 3, 4, 5].map(() => E.mkMinion(G, 'dw_deep', 0)); Q.board = []; Q.armor = 0;
  E.resolveRound(G);
  ok(Q.hp < 30 - 5, 'Живых четверо — урон не ограничен');
}
{
  // карты «ещё раз»: утренний звонарь и вечерний фонарщик
  const { G, P } = soloT(44);
  P.board = []; P.hand = [];
  const kol = put(G, P, 't_bun', 0); put(G, P, 'ne_dusk', 0);
  const a0 = kol.atk;
  act(G, 0, { t: 'ready' }); E.resolveRound(G);
  eq(kol.atk - a0, 2, 'Вечерний фонарщик: «В конце хода» Колобка срабатывает ещё раз (+2)');
  ok(CARD.gr_bard.tribe === 'ne' && CARD.no_norns.tribe === 'ne', 'Глашатай и Пряхи судьбы — нейтральные');
}
console.log('Герои, чья сила держится на своей фракции, — только с ней:');
{
  // сила говорит о механике фракции — у героя должна быть пометка needs этой фракции
  const MECH = [[/Каменн/, 'cn'], [/Засад/, 'rb'], [/Обращени|олнолуни/, 'in'], [/вещь|вещи на/, 'me']];
  const miss = [];
  for (const h of E.HERO_LIST) {
    const txt = [h.power, h.power2].filter(Boolean).map((p) => p.text).join(' ');
    for (const [re, tr] of MECH) if (re.test(txt) && h.needs !== tr) miss.push(`${h.name} (${tr})`);
  }
  ok(!miss.length, `У героев, чья сила говорит о механике фракции, есть пометка needs ${miss.join(', ')}`);
  for (const tr of ['cn', 'rb', 'in', 'me']) {
    let without = 0, bad = 0, withT = 0, seen = 0;
    for (let sd = 1; sd <= 300; sd++) {
      const G = newGame({ seed: sd, players: NAMES8() });
      const got = G.players.flatMap((p) => (p.hero ? [p.hero] : []).concat(p.heroOpts || []));
      const k = got.filter((id) => HERO[id].needs === tr).length;
      if (G.tribes.includes(tr)) { withT++; seen += k; } else { without++; bad += k; }
    }
    ok(without > 50 && bad === 0, `Партии без фракции «${E.TRIBES[tr].name}» (${without}): её герои не выпадают`);
    ok(withT > 50 && seen > 0, `Партии с фракцией «${E.TRIBES[tr].name}» (${withT}): её герои выпадают (${seen})`);
  }
}
console.log('Рейтинг:');
{
  eq([0, 899, 900, 1100, 1299, 1300, 1500, 1700, 2400].map((r) => E.leagueOf(r).name), ['Бронза', 'Бронза', 'Серебро', 'Золото', 'Золото', 'Платина', 'Алмаз', 'Корона', 'Корона'], 'Лиги по рейтингу');
  const pool = E.makeBotPool();
  eq(pool.length, 100, 'Пул: сто ботов');
  eq(new Set(pool.map((b) => b.name)).size, 100, 'Пул: имена не повторяются');
  eq(E.POOL_R.length, 100, 'Пул: у каждого рейтинг из турнира');
  eq(JSON.stringify(E.makeBotPool()) === JSON.stringify(pool), true, 'Пул одинаковый на всех устройствах');
  ok(pool.every((b) => E.BOT_STYLES[b.st] && b.sk > 0 && b.sk <= 1), 'Пул: у каждого стиль и сила');
  { const rs = pool.map((b) => b.r); ok(Math.min(...rs) < 800 && Math.max(...rs) > 1700, `Пул: от Бронзы до Короны (${Math.min(...rs)}…${Math.max(...rs)})`); }
  // сдвиг подбора: +70, каждые 10 партий ±40 по среднему месту, в пределах 0…+200; рейтинг от него не меняется
  {
    const st = { r: 1000, n: 0, hist: [] }, go = (place, n) => { for (let i = 0; i < n; i++) st.hist.push({ t: st.hist.length, place, ...E.matchShift(st) }); return E.matchShift(st).sh; };
    eq([E.matchShift(st).sh, E.matchShift({ r: 1500, n: 40, hist: [{ place: 1 }, { place: 2 }] }).sh], [70, 70], 'Сдвиг подбора начинается с +70 — и у тех, у кого есть история прежних версий');
    eq([go(1, 9), go(1, 1), go(4, 10), go(2, 10), go(1, 40), go(7, 10), go(8, 60)], [70, 110, 110, 150, 200, 160, 0], 'Сдвиг: лучше 3,5 — +40, хуже 5 — −40, между ними — прежний, границы 0 и 200');
  }
  const flat = [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000];
  const pl = [1, 2, 3, 4, 5, 6, 7, 8];
  eq(pl.map((_, i) => E.eloDelta(flat, pl, i, 80)), [40, 29, 17, 6, -6, -17, -29, -40], 'Равные рейтинги: 1-е +40 … 8-е −40');
  const strong = [1000, 1600, 1600, 1600, 1600, 1600, 1600, 1600];
  ok(E.eloDelta(strong, [5, 1, 2, 3, 4, 6, 7, 8], 0, 80) <= -1, '5-е место — всегда минус, даже против сильных');
  ok(E.eloDelta([1600, 1000, 1000, 1000, 1000, 1000, 1000, 1000], [4, 1, 2, 3, 5, 6, 7, 8], 0, 80) >= 1, '4-е место — всегда плюс, даже против слабых');
  ok(E.eloDelta(strong, [1, 2, 3, 4, 5, 6, 7, 8], 0, 80) > 40, 'Победа над сильными даёт больше');
  for (const R of [500, 1000, 1400, 1900]) {
    const opps = E.pickOpponents(pool, R, E.rngFrom({ s: R }, 's'));
    eq(opps.length, 7, `Подбор при ${R}: 7 соперников`);
    eq(new Set(opps).size, 7, `Подбор при ${R}: без повторов`);
    if (R === 1000) {
      ok(opps.filter((b) => Math.abs(b.r - R) <= 150).length >= 5, 'Подбор при 1000: не меньше 5 в пределах ±150');
      ok(opps.some((b) => b.r > R + 150) && opps.some((b) => b.r < R - 150), 'Подбор при 1000: один сильнее, один слабее');
    }
  }
  // рейтинговая партия целиком
  const r = E.rngFrom({ s: 3 }, 's');
  const opps = E.pickOpponents(pool, 1000, r);
  const players = [{ name: 'Вы', bot: 0, rating: 1000 }].concat(opps.map((b) => ({ name: b.name, bot: E.skLevel(b.sk), botSk: E.formSk(b, r), botStyle: b.st, botFav: b.fav, rid: b.id, rating: b.r })));
  const G = newGame({ seed: 77, players, rated: true });
  eq(!!G.rated && G.players[1].rid === opps[0].id && G.players[1].botStyle === opps[0].st, true, 'Рейтинговая партия: боты из пула со стилем');
  eq(viewFor(G, 0).players[1].rating, opps[0].r, 'Вид: рейтинг бота виден');
  act(G, 0, { t: 'hero', id: G.players[0].heroOpts[0] });
  G.players[0].bot = 2; E.finishGame(G);
  eq(G.phase, 'over', 'Рейтинговая партия доиграна');
  const st = { r: 1000, n: 0, hist: [] };
  const pool2 = JSON.parse(JSON.stringify(pool));
  G.players[0].bot = 0;
  const h = E.rateGame(G, st, pool2, 1);
  eq(st.n, 1, 'Счётчик партий');
  eq(h.d, E.eloDelta(G.players.map((p) => p.rating), G.players.map((p) => p.place), 0, 160), 'Калибровка: изменение вдвое');
  ok(h.place <= 4 ? h.d > 0 : h.d < 0, 'Знак изменения по месту');
  eq(pool2.filter((b, i) => b.r !== pool[i].r).length, 7, 'Рейтинги семи ботов изменились');
  eq(st.hist.length, 1, 'История пополнилась');
  // брошенная партия: худшее из возможных мест
  const G2 = newGame({ seed: 78, players, rated: true });
  act(G2, 0, { t: 'hero', id: G2.players[0].heroOpts[0] });
  E.abandonPlace(G2);
  eq(G2.players[0].place, 8, 'Бросил на первом ходу — 8-е место');
}
console.log('Текст карты = поведение (аудит):');
{
  // Маг-книжник: свиток — в руку в начале хода
  const { G, P } = soloT(71);
  P.board = []; P.hand = []; put(G, P, 'ce_runes', 0); put(G, P, 'ce_runes', 1);
  act(G, 0, { t: 'ready' }); E.resolveRound(G);
  eq(P.hand.filter((x) => E.SCROLL[x.id]).length, 3, 'Маг-книжник и золотой: 1 + 2 свитка в начале хода');
}
{
  // Золотая реликвия: ровно уровнем ниже таверны
  const { G, P } = soloT(73);
  P.tier = 4; P.hand = []; P.board = [];
  P.shop.push({ u: G.uid++, id: 'sp_relic', sp: 1 });
  act(G, 0, { t: 'buy', u: P.shop[P.shop.length - 1].u, cast: true });
  ok(P.disc && P.disc.length && P.disc.every((x) => CARD[x.id || x].tier === 3), 'Золотая реликвия при таверне 4: все варианты 3-го уровня');
}
console.log('«Ещё раз» складываются:');
{
  // клич: сколько раз сработал Клич (+1/+1 другому) — по сумме атаки остальных
  const cry = (setup, opts) => {
    const { G, P } = soloT(61);
    P.board = []; P.hand = []; P.perks = (opts && opts.perks) || [];
    const others = setup.map(([id, g]) => put(G, P, id, g));
    const a0 = others.reduce((t, x) => t + x.atk, 0);
    const sat = put(G, P, 't_cry', (opts && opts.g) || 0, P.hand);
    act(G, 0, { t: 'play', u: sat.u });
    return others.reduce((t, x) => t + x.atk, 0) - a0;
  };
  eq(cry([['gr_bard', 0]]), 2, 'Глашатай: Клич срабатывает ещё раз (2)');
  eq(cry([['gr_bard', 0], ['gr_bard', 0]]), 3, 'Два Глашатая: Клич 1 + 2 = 3 раза');
  eq(cry([['gr_bard', 1], ['gr_bard', 1], ['gr_bard', 0], ['gr_bard', 0]]), 7, 'Два золотых и два обычных Глашатая: 1 + 2 + 2 + 1 + 1 = 7 раз');
  eq(cry([['gr_bard', 1]]), 3, 'Золотой Глашатай: «ещё 2 раза» — 3 раза');
  eq(cry([['gr_bard', 1], ['gr_bard', 0]]), 4, 'Золотой и обычный Глашатай: 1 + 2 + 1 = 4 раза');
  eq(cry([['gr_bard', 0], ['gr_bard', 0]], { g: 1 }), 4, 'Золотой Плясун и два Глашатая: 1 + 1 (золотое) + 2 = 4 раза');
  eq(cry([['t_guard', 0]], { g: 1 }), 2, 'Золотой Плясун без Глашатаев: 2 раза');
  eq(cry([['gr_bard', 0]], { perks: ['g_cry'] }), 3, 'Дар «Лютня героев» и Глашатай: 1 + 1 + 1 = 3 раза');
}
{
  // «В конце хода»: Колобок +1/+1 за каждое срабатывание
  const eot = (dusks) => {
    const { G, P } = soloT(62);
    P.board = []; P.hand = [];
    const kol = put(G, P, 't_bun', 0);
    for (const g of dusks) put(G, P, 'ne_dusk', g);
    const a0 = kol.atk;
    act(G, 0, { t: 'ready' }); E.resolveRound(G);
    return kol.atk - a0;
  };
  eq(eot([0, 0]), 3, 'Два Вечерних фонарщика: «В конце хода» 1 + 2 = 3 раза');
  eq(eot([1, 0]), 4, 'Золотой и обычный Фонарщик: 1 + 2 + 1 = 4 раза');
}
{
  // «В начале хода»: Домовой даёт +1 золотой за срабатывание
  const sot = (dawns) => {
    const { G, P } = soloT(63);
    P.board = []; P.hand = []; P.perks = [];
    put(G, P, 't_dawn', 0);
    for (const g of dawns) put(G, P, 'ne_dawn', g);
    act(G, 0, { t: 'ready' }); E.resolveRound(G);
    return P.gold - P.maxGold;
  };
  eq(sot([]), 1, 'Домовой: +1 золотой в начале хода');
  eq(sot([0, 0]), 3, 'Два Утренних звонаря: 1 + 2 = 3 золотых');
  eq(sot([1, 0]), 4, 'Золотой и обычный Звонарь: 1 + 2 + 1 = 4');
}
{
  // заклинания: Архимаги
  const { G, P } = soloT(65);
  P.board = []; P.bank = 0;
  put(G, P, 'ce_archdruid', 0); put(G, P, 'ce_archdruid', 0);
  P.shop.push({ u: G.uid++, id: 'sp_coin', sp: 1 });
  act(G, 0, { t: 'buy', u: P.shop[P.shop.length - 1].u, cast: true });
  eq(P.bank, 6, 'Два Архимага: «Клад» 1 + 2 = 3 раза (+6 золотых)');
}
{
  // бой: Пряхи судьбы и Дар «Нить судьбы» складываются (Посмертие Зомби — призыв)
  const st = (board, perk) => ({ board, tier: 1, hero: null, perk });
  const skels = (a, perk) => ev(runCombat(st(a, perk), st([m('t_guard', { atk: 9, hp: 999, kw: { taunt: 1 } })], null), 1), 'sum').filter((x) => x.m.id === 'tk_skel').length;
  const nn = () => m('no_norns', { atk: 0, hp: 999 });
  eq(skels([m('t_undead'), nn(), nn(), nn()], null), 4, 'Трое Прях: Посмертие Мертвеца-воина 1 + 3 = 4 раза');
  eq(skels([m('t_undead', { g: 1 }), nn()], null), 3, 'Золотой Мертвец-воин и Пряхи: 1 + 1 + 1 = 3 раза');
  eq(skels([m('t_undead'), m('no_norns', { atk: 0, hp: 999, g: 1 })], { sh: 0, a: 0, h: 0, dr: 1 }), 4, 'Золотые Пряхи и «Нить судьбы»: 1 + 2 + 1 = 4 раза');
}

// ---------- модуль «Подвиги, Дары, Знамения» ----------
console.log('Подвиги, Дары, Знамения:');
const { perkN, grantPerk, upCost, nextOpp } = E;
{
  const mg = (seed, mods, omen) => {
    const G = newGame({ seed, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), mods, omen });
    const P = G.players[0];
    act(G, 0, { t: 'hero', id: P.heroOpts[0] });
    return { G, P };
  };
  const toRound = (G, n) => { while (G.round < n && G.phase === 'recruit') { G.players[0].hp = 99; act(G, 0, { t: 'ready' }); resolveRound(G); } };
  let { G, P } = mg(701, null);
  ok(!G.mods && !G.omen && !P.choice, 'Без модуля: ни знамения, ни выбора');
  toRound(G, 3);
  ok(!P.choice, 'Без модуля: на 3-м ходу Подвига нет');
  ({ G, P } = mg(702, { q: 1, b: 0, o: 0 }));
  ok(G.mods.q && !G.omen, 'Только Подвиги: знамения нет');
  toRound(G, 3);
  ok(P.choice && P.choice.k === 'quest' && P.choice.opts.length === 3 && new Set(P.choice.opts.map((o) => o.id)).size === 3 && new Set(P.choice.opts.map((o) => o.r)).size === 3, '3-й ход: три разных задачи с разными наградами');
  ok(G.players.slice(1).filter((p) => p.alive).every((p) => p.quest && !p.choice), 'Боты выбрали Подвиг');
  const o = P.choice.opts[0];
  act(G, 0, { t: 'choose', i: 0 });
  ok(P.quest && P.quest.id === o.id && P.quest.n === 0 && !P.choice, 'Подвиг выбран');
  // выполнить вручную: «Купите N существ» — подменим задачу
  P.quest = { id: 'q_buy', n: 0, need: 2, r: 'g_armor', done: 0 };
  const ar = P.armor; P.gold = 20;
  act(G, 0, { t: 'buy', u: P.shop.find((x) => !x.sp).u });
  eq(P.quest.n, 1, 'Подвиг: покупка засчитана');
  act(G, 0, { t: 'buy', u: P.shop.find((x) => !x.sp).u });
  ok(P.quest.done && P.armor === ar + 8 && perkN(P, 'g_armor') === 1, 'Подвиг выполнен: награда — Доспех исполина, +8 брони');
  act(G, 0, { t: 'buy', u: P.shop.find((x) => !x.sp).u });
  eq(P.quest.n, 2, 'Выполненный Подвиг больше не считается');
  P.quest = { id: 'q_win', n: 0, need: 1, r: 'g_gold', done: 0 };
  P.board = [E.mkMinion(G, 'dw_deep', 1)]; P.board[0].atk = 99; P.board[0].hp = 99;
  for (let g = 0; g < 4 && !P.quest.done; g++) { act(G, 0, { t: 'ready' }); resolveRound(G); }
  ok(P.quest.done && perkN(P, 'g_gold') === 1, 'Подвиг «Выиграйте бой» — засчитан по итогам боя');
  const r0 = G.round;
  act(G, 0, { t: 'ready' }); resolveRound(G);
  eq(P.maxGold, RULES.goldAt(G.round) + 2, 'Сундук короля: каждый ход +2 золотых');
}
{
  const { G, P } = (() => { const G = newGame({ seed: 703, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), mods: { b: 1 } }); const P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); return { G, P }; })();
  while (G.round < 6) { P.hp = 99; act(G, 0, { t: 'ready' }); resolveRound(G); }
  ok(P.choice && P.choice.k === 'boon' && P.choice.lv === 1 && P.choice.opts.length === 4 && P.choice.opts.some((o) => o.cost <= 1), '6-й ход: четыре малых Дара, хотя бы один за 0–1');
  const i = P.choice.opts.findIndex((o) => o.cost <= P.gold);
  const o = P.choice.opts[i], g0 = P.gold;
  act(G, 0, { t: 'choose', i });
  ok(!P.choice && P.gold === g0 - o.cost && perkN(P, o.id) === 1, 'Дар куплен за свою цену');
  act(G, 0, { t: 'ready' }); resolveRound(G);
  while (G.round < 9) { P.hp = 99; act(G, 0, { t: 'ready' }); resolveRound(G); }
  ok(P.choice && P.choice.lv === 2, '9-й ход: великие Дары');
  act(G, 0, { t: 'choose', i: -1 });
  ok(!P.choice, 'Дар можно пропустить');
  P.choice = { k: 'boon', lv: 2, opts: [{ id: 'g_gold', cost: 99 }] };
  ok(!act(G, 0, { t: 'choose', i: 0 }).ok, 'Дорогой Дар не купить');
  act(G, 0, { t: 'ready' });
  ok(!P.choice, 'Ход закончился — Дар пропущен');
}
{
  // Дары по отдельности
  const { G, P } = soloT(704);
  P.board = []; P.hand = [];
  const g0 = P.gold;
  P.perks = ['p_sell'];
  const x = put(G, P, 't_guard', 0);
  act(G, 0, { t: 'sell', u: x.u });
  eq(P.gold, g0 + RULES.sell + 1, 'Весы торговца: продажа +1');
  P.perks = ['p_up']; P.upDisc = 0; P.tier = 1;
  eq(upCost(P), RULES.upBase[2] - 2, 'Ключ от таверны: улучшение на 2 дешевле');
  P.perks = ['g_cry'];
  const h = put(G, P, 't_guard', 0);
  const sat = put(G, P, 't_cry', 0, P.hand);
  const h0 = h.atk;
  act(G, 0, { t: 'play', u: sat.u });
  ok(h.atk > h0 && P.fxl.filter((f) => f.k === 'buff' && f.s === sat.u).length === 2, 'Лютня героев: Клич дважды');
  P.perks = [];
  const t0 = P.tier; grantPerk(G, P, 'g_tier');
  eq(P.tier, Math.min(6, t0 + 1), 'Лестница в небо: таверна на уровень выше');
  grantPerk(G, P, 'g_golden');
  ok(P.disc && P.disc.every((m) => m.g), 'Золотой кубок: Раскопки золотого');
  while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u });
  eq(poolTotal(G), pool0(G), 'Дары с Раскопками: пул сходится');
  // в бою
  const sideP = (b, pk) => ({ board: b, tier: 1, hero: null, perk: pk });
  const r = runCombat(sideP([m('t_guard', { kw: {} }), m('t_guard', { kw: {} }), m('t_guard', { kw: {} })], { sh: 2, a: 2, h: 1 }), sideP([m('t_guard', { kw: {} })], null), 5);
  const init = ev(r, 'init')[0];
  const kws = ev(r, 'kw').filter((k) => k.k === 'shield' && k.v === 1);
  ok(ev(r, 'perk').length === 1 && kws.length === 2 && kws[0].u === init.b[0][0].u && kws[1].u === init.b[0][1].u, 'Небесный щит: Щит двум крайним левым');
  ok(ev(r, 'buf').filter((b) => b.atk === CARD.t_guard.atk + 2).length === 3, 'Знамя войны: всем +2/+1 в начале боя');
  const rd = runCombat(sideP([m('t_undead', { atk: 1, hp: 1 })], { dr: true }), sideP([m('t_guard', { atk: 5, hp: 99, kw: {} })], null), 2);
  const rd0 = runCombat(sideP([m('t_undead', { atk: 1, hp: 1 })], null), sideP([m('t_guard', { atk: 5, hp: 99, kw: {} })], null), 2);
  ok(ev(rd, 'sum').length === 2 * ev(rd0, 'sum').length && ev(rd0, 'sum').length > 0, 'Нить судьбы: Посмертие ещё раз');
  ok(E.perkSide(G, { perks: ['p_shield', 'g_shield', 'p_war'] }).sh === 3, 'Щиты складываются');
}
{
  // Знамения
  const omen = (id) => { const G = newGame({ seed: 705, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), mods: { o: 1 }, omen: id }); act(G, 0, { t: 'hero', id: G.players[0].heroOpts[0] }); return G; };
  let G = omen('o_head');
  ok(G.players.every((p) => p.tier === 2), 'Добрый старт: все с таверной 2');
  G = omen('o_wide');
  eq(G.players[0].shop.filter((x) => !x.sp).length, RULES.shopSize[1] + (G.players[0].hero === 'hermes' ? 1 : 0) + 1, 'Изобилие: в витрине на одно больше');
  G = omen('o_miracle');
  ok(G.players[0].shop.some((x) => x.sp), 'Время чудес: заклинание в витрине');
  G = omen('o_iron');
  ok(G.players.every((p) => p.armor === HERO[p.hero].armor + 10), 'Железный век: +10 брони');
  G = omen('o_wealth');
  ok(G.players.every((p) => perkN(p, 'p_gold') === 1 && p.maxGold === RULES.goldAt(1) + 1), 'Щедрые боги: всем Кошель, +1 золотой');
  G = omen('o_blood');
  const P = G.players[0]; P.board = []; P.hp = 30; P.armor = 0;
  const o2 = G.players.find((p) => p.pid === nextOpp(G, 0));
  if (o2) { o2.board = Array.from({ length: 7 }, () => { const x = E.mkMinion(G, 'dw_deep', 1); x.atk = 50; x.hp = 50; return x; }); o2.tier = 6; }
  act(G, 0, { t: 'ready' }); resolveRound(G);
  ok(!o2 || P.hp < 30 - 5, 'Кровавая луна: урон не ограничен');
  ok(E.OMEN_LIST.every((o) => !o.perk || E.PERK[o.perk]), 'У знамений — существующие Дары');
  // знамения, которые дают всем великий Дар
  for (const [id, pk] of [['o_tourney', 'g_war'], ['o_siege', 'g_shield'], ['o_ballad', 'g_cry'], ['o_souls', 'g_dr'], ['o_harvest', 'g_eot']]) {
    G = omen(id);
    ok(G.players.every((p) => perkN(p, pk) === 1), `${E.OMEN[id].name}: у всех Дар «${E.PERK[pk].name}»`);
  }
  G = omen('o_harvest');
  { const Q = G.players[0]; Q.board = [E.mkMinion(G, 't_guard', 0)]; const a0 = Q.board[0].atk, h0 = Q.board[0].hp; act(G, 0, { t: 'ready' }); resolveRound(G); const x = Q.board.find((y) => y.id === 't_guard'); ok(!x || (x.atk >= a0 + 1 && x.hp >= h0 + 1), 'Праздник урожая: +1/+1 в конце хода'); }
}
{
  const txt = E.CARD_LIST.concat(E.SPELL_LIST).filter((c) => /\{\d+\}/.test(c.text || '') && !c.token);
  ok(E.CARD_LIST.every((c) => c.token || c.text !== undefined), 'У каждого существа есть текст (хотя бы пустой)');
  ok(E.CARD_LIST.concat(E.SPELL_LIST).every((c) => [0, 1].every((g) => !/\{\d+\}|undefined|NaN/.test(E.cardText(c.id, g)))) && txt.every((c) => !/\{\d+\}/.test(E.cardText(c.id, 1)) && !/\{\d+\}/.test(E.cardText(c.id, 0))), 'Числа в текстах подставляются');
  ok(E.HERO_LIST.length === 40 && new Set(E.HERO_LIST.map((h) => h.id)).size === 40 && E.TRIBE_IDS.every((x) => E.HERO_LIST.filter((h) => h.tribe === x).length === 4), '40 героев, без повторов, по четыре на фракцию');
}

console.log('Исходники:');
{
  // файлы склеиваются в одну область: одинаковые имена на верхнем уровне молча перекрывают друг друга
  const fs = require('fs'), dir = require('path').join(__dirname, '../src/js'), seen = {}, dup = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) for (const l of fs.readFileSync(dir + '/' + f, 'utf8').split('\n')) {
    const g = /^(?:async )?(?:function|const|let|var|class)\*? +([\w$]+)/.exec(l);
    if (g) { if (seen[g[1]]) dup.push(`${g[1]} (${seen[g[1]]}, ${f})`); seen[g[1]] = f; }
  }
  eq(dup, [], 'Имена функций в разных файлах не совпадают');
}

console.log('Аудит карт (22.12.2026):');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  // тексты золотых: «ещё раз» — только там, где это что-то даёт
  void sd;
  for (const id of ['ne_briar', 'nv_jarl', 'iw_wolfking', 'az_mistress']) ok(!/ещё раз/.test(E.cardText(id, 1)), `${CARD[id].name}, золотой: без «срабатывает ещё раз»`);
  ok(/ещё 3 золотых/.test(E.cardText('mg_treasurer', 1)) && /сразу три/.test(E.cardText('az_mictlan', 1)), 'Золотые Хранитель казны и Чернокнижник — верные числа');
  // таверна
  const { G, P } = soloT(12700, 'hercules');
  const R = E.recruitCtx(G, P, null);
  const clean = () => { P.board = []; P.hand = []; P.perks = []; };
  clean();
  put(G, P, 'mg_dealer', 0); put(G, P, 'mg_dealer', 0);
  const g0 = P.gold;
  for (let i = 0; i < 3; i++) { const it = R.forge('it_mail'); act(G, 0, { t: 'play', u: it.u, tg: P.board[0].u }); }
  eq(P.gold - g0, 6, 'Два Продавца доспехов: каждый по золотому за каждую вещь');
  // «Продать · +N» — столько, сколько даст движок
  clean();
  P.perks = ['p_sell']; P.sold = 0;
  const am = put(G, P, 'az_mistress', 0), h1 = put(G, P, 't_guard', 0), h2 = put(G, P, 't_guard', 0);
  for (const x of [h1, h2, am]) {
    const v = E.viewFor(G, 0), want = E.sellGold(v, v.me, x), was = P.gold;
    act(G, 0, { t: 'sell', u: x.u });
    eq(P.gold - was, want, `Кнопка «Продать» показывает верное число (${want})`);
  }
  // цена заклинания на карточке и при покупке — одна
  clean();
  put(G, P, 'ce_bard', 0); E.rollShop(G, P, true);
  { const sp = P.shop.find((x) => x.sp); eq(E.viewFor(G, 0).me.spCost[sp.u], E.buyCost(P, sp, G), 'Цена заклинания в витрине — со скидкой'); }
  // золото, полученное в «В конце хода», не пропадает; одно и то же золото не переносится дважды
  {
    const { G: H, P: Q } = soloT(12710, 'odin');
    Q.board = []; Q.hand = []; Q.pw = 0; put(H, Q, 'mg_treasurer', 0); Q.gold = 1;
    for (const p of H.players) p.ready = true;
    resolveRound(H);
    eq(Q.gold - Q.maxGold, 1, 'Хранитель казны и Лиор: 1 золотой переносится один раз');
    Q.late = true; const b0 = Q.bank || 0, gg = Q.gold; E.recruitCtx(H, Q, null).gold(2);
    ok(Q.bank === b0 + 2 && Q.gold === gg, 'Золото из «В конце хода» — в запас на следующий ход');
  }
  // имена не повторяются: карты, силы героев, Дары, Подвиги, знамения, реликвии (кроме ушедших)
  {
    const all = [];
    const add = (what, x) => { if (x && x.name) all.push([x.name.toLowerCase(), what]); };
    E.CARD_LIST.concat(E.SPELL_LIST).forEach((x) => add('карта', x));
    E.HERO_LIST.forEach((h) => { add('герой', h); add('сила', h.power); add('сила', h.power2); });
    E.PERK_LIST.forEach((x) => add('Дар', x)); E.QUEST_LIST.forEach((x) => add('Подвиг', x)); E.OMEN_LIST.forEach((x) => add('знамение', x)); E.RELIC_LIST.forEach((x) => add('реликвия', x));
    const seen = new Map(), dup = [];
    for (const [n, w] of all) { if (seen.has(n)) dup.push(`«${n}» — ${seen.get(n)} и ${w}`); else seen.set(n, w); }
    ok(all.length > 400 && !dup.length, `Имена не повторяются (${all.length}) ${dup.join('; ')}`);
  }
  // Раскопки по фракции: не хватило её существ — заголовок не обещает лишнего
  {
    const { G: H, P: Q } = soloT(12720, 'hercules');
    for (const id of E.POOL_IDS) if (E.isTribe({ id }, 'cn')) H.pool[id] = 0;
    Q.disc = null; Q.discQ = []; E.discover(H, Q, { tribe: 'cn' });
    eq(Q.discT, 'существо', 'Раскопки: существ фракции не осталось — в заголовке просто «существо»');
    E.poolReturn && Q.disc.forEach((x) => E.poolReturn(H, x)); H.pool.dw_miner = 3; Q.disc = null; E.discover(H, Q, { tribe: 'cn' });
    ok(/ или другое$/.test(Q.discT), `Раскопки: осталось одно — «${Q.discT}»`);
  }
}

console.log('Золотые карты: у каждой — своя польза, а не только числа:');
{
  // в тексте каждой золотой карты сказано, что изменилось; свойства из gkw — настоящие
  const same = E.CARD_LIST.filter((c) => !c.token && E.cardText(c.id, 0) === E.cardText(c.id, 1)).map((c) => c.id);
  eq(same, [], 'Нет карт, у которых золотая отличается только числами');
  const G0 = newGame({ seed: 5, players: NAMES8() });
  eq(E.CARD_LIST.filter((c) => c.gkw && !(c.gkw.every((k) => E.KW[k] && !c.kw.includes(k) && E.mkMinion(G0, c.id, 1).kw[k] && !E.mkMinion(G0, c.id, 0).kw[k]))).map((c) => c.id), [], 'Золотые свойства: есть у золотой, нет у обычной');
  const T = (seed, f) => { const { G, P } = soloT(seed, 'odin'); P.board = []; P.hand = []; P.perks = []; P.pw = 0; P.disc = null; P.discQ = []; P.choice = null; P.choiceQ = []; P.pot = []; P.grave = []; f(G, P, (id, g) => { const x = put(G, P, id, g || 0, P.hand); act(G, 0, { t: 'play', u: x.u }); return x; }); };
  T(31001, (G, P, play) => { for (let i = 0; i < 3; i++) put(G, P, 'va_bat', 0, P.hand); E.checkTriple(G, P); ok(P.hand[0].g === 1, 'Тройка: золотое'); P.hand = []; P.disc = null; for (let i = 0; i < 3; i++) put(G, P, 'nv_viking', 0, P.hand); E.checkTriple(G, P); ok(P.hand[0].g && P.hand[0].kw.shield && P.hand[0].kw.last, 'Тройка: золотой налётчик — ещё и Щит'); void play; });
  T(31002, (G, P, play) => { const a = [put(G, P, 't_guard', 0), put(G, P, 'nv_dog', 0), put(G, P, 'va_bat', 0)]; play('nv_jarl', 1); eq(a.map((x) => x.kw.last || 0), [1, 1, 0], 'Золотой ярл: Последний удар всем своим'); });
  T(31003, (G, P, play) => { P.tier = 3; P.shop = ['va_bat', 'dw_wall', 'nv_giant'].map((id) => put(G, P, id, 0, [])); play('jp_kodama', 1); eq(P.grave.slice().sort(), ['dw_wall', 'nv_giant'], 'Золотой Могильщик: двое сильнейших'); });
  T(31004, (G, P) => { put(G, P, 'az_xipe', 0); const c = put(G, P, 'az_ahuizotl', 1); act(G, 0, { t: 'sell', u: c.u }); ok(P.hand.some((x) => x.id === 'sp_potion') && !P.pot.length, 'Золотой Чёрный кот: зелье сразу'); });
  T(31005, (G, P) => { put(G, P, 'az_mistress', 1); for (const [id, k] of [['az_quetzal', ['shield', 'reborn']], ['az_obsidian', ['poison', 'shield']]]) { P.hand = []; act(G, 0, { t: 'sell', u: put(G, P, id, 1).u }); const z = P.hand.find((x) => x.id === 'sp_potion'); eq(z && z.kx, k, `Золотая ${CARD[id].name}: свойства в зелье, Котлу хватило одной жертвы`); } });
  T(31006, (G, P) => { const a = ['az_eagle', 't_az', 't_bun', 'az_pochteca'].map((id) => put(G, P, id, 0)); put(G, P, 'az_coatlicue', 1); const h = a.map((x) => x.atk), z = { u: G.uid++, id: 'sp_potion', sp: 1, a: 5, h: 5, br: [], kx: [] }; P.hand.push(z); act(G, 0, { t: 'play', u: z.u, tg: a[0].u }); ok(a.every((x, i) => x.atk === h[i] + 5), 'Золотая Праматерь: зелье всем'); });
  T(31007, (G, P) => { const l = ['t_guard', 'va_bat', 'dw_wall'].map((id) => put(G, P, id, 0)); put(G, P, 'rp_mirror', 1); put(G, P, 'pe_light', 0); const it = { u: G.uid++, id: 'sp_rune', sp: 1 }; P.hand.push(it); act(G, 0, { t: 'play', u: it.u, tg: l[0].u }); eq(P.board.map((x) => x.atk - CARD[x.id].atk * (x.g ? 2 : 1)), [2, 0, 2, 2, 2], 'Золотой Зеркальный маг: заклинание и на него, и на соседей'); });
  T(31008, (G, P, play) => { const a = put(G, P, 'ne_kraken', 0), b = put(G, P, 'va_bat', 0); for (const id of ['it_sword', 'it_mail', 'it_banner']) E.equipItem(G, P, a, id, 'hero'); E.equipItem(G, P, b, 'it_sword', 'hero'); play('mg_elder', 1); ok(a.eq.concat(b.eq).every((e) => e.lv === 1), 'Золотой Старшина: все вещи — отличные'); });
  T(31009, (G, P, play) => { put(G, P, 'va_bat', 0); const p0 = poolTotal(G), x = put(G, P, 'rp_mimic', 1, P.hand); act(G, 0, { t: 'play', u: x.u }); ok(x.id === 'va_bat' && x.g === 1 && x.atk === 2 * CARD.va_bat.atk && poolTotal(G) === p0, 'Золотой мимик: золотая копия, пул сходится'); void play; });
  T(31010, (G, P) => { const a = put(G, P, 't_pe', 0), d = put(G, P, 'pe_whitediv', 1), s = put(G, P, 'dw_wall', 0, []); P.shop = [s]; const n = a.atk; E.recruitCtx(G, P, a.u).consume(a); ok(a.atk === n + CARD.dw_wall.atk && !a.kw.stone, 'Золотой Белый дракон: числа целиком'); void d; });
  T(31011, (G, P) => { for (const [g, k] of [[0, 2], [1, 4]]) { P.board = []; P.armor = 0; P.hp = 30; const w = put(G, P, 'dw_warden', g); w.hp = 1; w.atk = 0; for (const o of G.players.slice(1)) { o.board = ['nv_giant', 'ne_kraken', 'ne_kraken'].map((id) => { const m = E.mkMinion(G, id, 0); m.atk = 90; m.hp = 90; return m; }); o.tier = 6; o.hp = 30; o.bot = 0; } G.round = 9; for (const p of G.players) p.ready = true; resolveRound(G); const f = G.fights.find((x) => x.a === 0 || x.b === 0); eq(30 - P.hp, Math.ceil(Math.min(15, f.log[f.log.length - 1].dmg) / k), `${g ? 'Золотой ' : ''}Страж Подгорья: урон меньше в ${k} раза (${f.log[f.log.length - 1].dmg} → ${30 - P.hp})`); } });
  // бой
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {}), run = (a, b, o, s) => runCombat(sd(a, o), sd(b), s || 3), kwN = (r, k, u) => ev(r, 'kw').filter((e) => e.k === k && e.v && (!u || u.includes(e.u))).length;
  const wall = (h, a) => dummy(a || 0, h || 9999);
  { const r = run([dummy(5, 1, { kw: { last: 1 } }), m('nv_chief', { hp: 1, g: 1 })], [dummy(9, 500), dummy(9, 500)]), v = r.log.findIndex((e) => e.e === 'valh'), back = r.log.slice(v).filter((e) => e.e === 'sum'); ok(v > 0 && back.length === 2 && back.every((e) => e.m.kw.shield), 'Золотой Вождь: из Вальгаллы — со Щитом'); }
  { const a = [dummy(1, 99), dummy(1, 99), m('dw_wall', { atk: 0, hp: 99, g: 1 }), dummy(1, 99), dummy(1, 99)], r = run(a, [dummy(8, 99)]); ok(a.every((x) => ev(r, 'rec').some((e) => e.u === x.u && e.n > 0)), 'Золотая Живая стена: Отдача — всем'); }
  { const h = m('dw_brawler', { hp: 900, g: 1, kw: { stone: 1 } }), f = [dummy(9, 900, { kw: { taunt: 1 } }), wall(), wall(), wall(), wall()], r = run([h], f); ok(f.slice(1).every((x) => ev(r, 'zap').some((e) => e.f === h.u && e.t === x.u)), 'Золотой рубака: удар с Отдачей — всем врагам'); }
  { const it = (n) => ({ eq: Array.from({ length: n }, () => ({ id: 'it_sword', lv: 0 })) }), a = dummy(1, 9, it(1)), b = dummy(1, 9, it(3)), c = dummy(1, 9, it(2)), r = run([m('rp_polish', { g: 1 }), a, b, c], [dummy(1, 9)]); ok(kwN(r, 'shield', [b.u]) && kwN(r, 'shield', [c.u]) && !kwN(r, 'shield', [a.u]), 'Золотой Полировщик: Щит двоим'); }
  { const w = () => dummy(1, 300, { kw: { were: 1 } }), p = m('iw_packlead', { g: 1, hp: 300, kw: { were: 1, taunt: 1 } }), l = [w(), w(), wall(99), w(), p], r = run(l, [dummy(5, 9)]); eq(ev(r, 'beast').length, 4, 'Золотой Вожак: обращаются все'); }
  { const d = dummy(7, 5, { kw: { taunt: 1 } }), x = m('rb_avenger', { g: 1 }), r = run([d], [dummy(9, 200)], { hand: [x] }), b = ev(r, 'buf').find((e) => e.u === x.u && e.hp > x.hp); ok(b && b.atk === x.atk + 1 + 7 && b.hp === x.hp + 5, 'Золотой мститель: атака и здоровье погибшего'); }
  { const a = dummy(1, 9), r = run([a, m('ne_briar', { g: 1 })], [dummy(1, 9)]); ok(kwN(r, 'thorns', [a.u]) === 1, 'Золотой Терновый исполин: Шипы всем'); }
  const am = (id, o) => { const x = m(id, Object.assign({ g: 1 }, o || {})); return [x, run([dummy(1, 1, { kw: { taunt: 1 } })], [wall(900, 9)], { hand: [x] })]; };
  { const [x, r] = am('dd_ambwolf'); ok(ev(r, 'beast').some((e) => e.u === x.u) && kwN(r, 'shield', [x.u]) === 1, 'Золотой Волк из чащи: зверь и Щит'); }
  { const [x, r] = am('rb_cutthroat', { hp: 90 }), i = r.log.findIndex((e) => e.e === 'sum'), at = r.log.slice(i).filter((e) => e.e === 'att').slice(0, 2); ok(at.length === 2 && at.every((e) => e.u === x.u), 'Золотой Душегуб: две атаки подряд'); }
  { const x = m('rb_lookout'), g = m('rb_storm', { g: 1, hp: 200 }), h = m('rb_shadow', { g: 1, hp: 200 }), r = run([dummy(1, 1, { kw: { taunt: 1 } }), g, h], [wall(900, 9)], { hand: [x] }), b = ev(r, 'buf').find((e) => e.u === x.u); ok(kwN(r, 'shield', [x.u]) === 1 && b && b.atk === x.atk + 5, 'Золотые Гроза дорог и Тень леса: Щит и +5/+5 вышедшему'); }
  { const g = m('nv_giant', { g: 1, atk: 3, hp: 1 }), f = [wall(99, 5), wall(99, 5), wall(99, 5)], r = run([g], f), i = r.log.findIndex((e) => e.e === 'die'); eq(f.map((x) => r.log.slice(i).filter((e) => e.e === 'hit' && e.u === x.u).length), [2, 2, 2], 'Золотой Исполин вьюги: Последний удар всем дважды'); }
  { const r = run([m('jp_kappa', { atk: 1, hp: 1, kw: { taunt: 1 } }), m('jp_cryptlord', { g: 1, hp: 300 })], [dummy(9, 900)]), t = ev(r, 'sum').map((e) => e.m.u); ok(t.length >= 2 && t.every((u) => kwN(r, 'shield', [u]) === 1), 'Золотой Хозяин склепа: призванным — Щит'); }
  { const o = (g) => { const x = dummy(1, 900, { kw: { stone: 1, taunt: 1 } }), r = run([x, m('dw_lord', { g, hp: 900 })], [dummy(8, 900)]); return ev(r, 'rec').find((e) => e.u === x.u).n; }; eq([o(0), o(1)], [4, 8], 'Золотой Хозяин горы: Отдача вдвое быстрее'); }
  { const n = m('iw_nightmare', { g: 1, hp: 200, kw: { were: 1, taunt: 1 } }), r = run([n], [dummy(5, 900)]), i = r.log.findIndex((e) => e.e === 'beast'), at = r.log.slice(i).filter((e) => e.e === 'att').slice(0, 2); ok(at.length === 2 && at.every((e) => e.u === n.u), 'Золотой Ночной сторож: атакует дважды'); }
  { const n = m('iw_bloodbeast', { g: 1, hp: 200, kw: { were: 1, taunt: 1 } }), r = run([n], [dummy(5, 900)]); ok(kwN(r, 'shield', [n.u]) >= 1, 'Золотой Проклятый рыцарь: зверем — со Щитом'); }
  { const x = dummy(1, 90, { kw: { were: 1 } }), r = run([x, m('iw_wolfking', { g: 1, hp: 200 })], [dummy(5, 900)], { moon: 1 }); ok(kwN(r, 'shield', [x.u]) === 1, 'Золотой Король волков: обратившимся — Щит'); }
  { const n = m('iw_eternal', { g: 1, atk: 9, hp: 900, kw: {} }), r = run([n], [dummy(1, 5), dummy(1, 5), dummy(1, 5), dummy(1, 5)]), b = ev(r, 'buf').filter((e) => e.u === n.u); eq(b.map((e) => e.atk), [14, 19], 'Золотой охотник: +5/+5 за убийство'); }
  { const o = (g) => { const x = dt('va', 60, 20, { kw: kwm('leech') }), r = run([x, m('va_first', { g, atk: 0, hp: 900, kw: {} })], [dummy(0, 900)]), i = r.log.findIndex((e) => e.k === 'spill'); return r.log.slice(i).find((e) => e.e === 'hit').d; }; eq(o(1), 2 * o(0), 'Золотой Прародитель: всё лишнее, а не половина'); }
}
console.log('Версия 44: Дары, Подвиги, реликвии, знамения, «В начале боя» ещё раз, память о бое:');
{
  const clean = (P) => { P.board = []; P.hand = []; P.perks = []; P.quest = null; P.choice = null; P.choiceQ = []; P.disc = null; P.discQ = []; P.relq = []; P.bank = 0; P.owe = null; P.won = 0; P.streak = 0; };
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  const next = (G) => { for (const p of G.players) p.ready = true; resolveRound(G); };
  // пустых наград не бывает: все пары «задача + награда», много партий и ходов
  {
    let bad = [], own = 0, none = 0, n = 0; const rs = new Set(), qs = new Set();
    for (let s = 0; s < 400; s++) {
      const { G, P } = soloT(20000 + s, 'odin'); clean(P);
      const id = POOL_IDS.find((x) => CARD[x].tribe === G.tribes[s % 5] && !CARD[x].tribe2 && !x.startsWith('t_'));
      if (s % 4) put(G, P, id, 0); else put(G, P, 'ne_kraken', 0);
      E.offerQuests(G, P);
      const o = P.choice.opts, tr = o.filter((x) => E.PERK[x.r].tr);
      for (const x of o) { n++; rs.add(x.r); qs.add(x.id); if (E.QUEST[x.id].ev === 'tier' && ['g_tier', 'p_up'].includes(x.r)) bad.push(x.id + '+' + x.r); if (E.PERK[x.r].lv !== (x.d === 1 ? 1 : 2)) bad.push('ступень ' + x.r); }
      if (new Set(o.map((x) => x.r)).size !== 3) bad.push('повтор награды');
      if (s % 4) { if (tr.length === 1 && E.PERK[tr[0].r].tr === G.tribes[s % 5]) own++; } else if (!tr.length) none++;
    }
    eq(bad, [], 'Подвиги: награда не бесполезна при своей задаче, без повторов');
    ok(own === 300 && none === 100, `Подвиги: ровно одна из трёх наград — своей фракции (${own} из 300), без фракции — все общие (${none} из 100)`);
    ok(E.QUEST_LIST.filter((q) => !q.tr).every((q) => qs.has(q.id)) && E.PERK_LIST.filter((p) => !p.tr).every((p) => rs.has(p.id)), `Подвиги: выпадают все общие задачи и награды (${qs.size}, ${rs.size})`);
  }
  // Дары: бесполезное сейчас не предлагается
  {
    const bad = []; const seen = new Set();
    for (let s = 0; s < 300; s++) {
      const { G, P } = soloT(21000 + s, 'odin'); clean(P);
      P.tier = s % 2 ? 6 : 4; P.perks = ['g_board', 'g_two', 'p_first', 'p_save'];
      P.quest = { id: 'q_win', n: 0, need: 4, r: 'g_door', done: 0 };
      if (s % 3) put(G, P, 't_guard', 0);
      E.offerBoons(G, P, 1 + (s % 2 ? 1 : 0));
      for (const o of P.choice.opts) {
        seen.add(o.id);
        if (['g_board', 'g_two', 'p_first', 'p_save', 'g_door', 'g_soc', 'g_dr'].includes(o.id) || (P.tier === 6 && ['g_tier', 'p_up'].includes(o.id)) || (!P.board.length && ['p_twin', 'g_copy', 'g_touch'].includes(o.id))) bad.push(o.id);
      }
      if (!P.choice.opts.some((o) => o.cost <= 1) || new Set(P.choice.opts.map((o) => o.id)).size !== 4) bad.push('цена или повтор');
    }
    eq([...new Set(bad)], [], 'Дары: ни повторов, ни бесполезных, один — за 0–1');
  }
  // Дары по одному
  const T = (seed, perks, f) => { const { G, P } = soloT(seed, 'odin'); clean(P); P.pw = 0; P.perks = perks; f(G, P); };
  T(22001, ['g_tier'], (G, P) => { P.perks = []; P.tier = 6; const g = P.gold; E.grantPerk(G, P, 'g_tier'); ok(P.tier === 6 && P.gold === g + 8, 'Лестница в небо на высшем уровне: 8 золотых'); });
  // «Ключ от сокровищницы»: таверна растёт по одному уровню и за золото, зато дешевле и без ожидания 10-го хода
  T(22010, [], (G, P) => {
    P.tier = 4; G.round = 8; P.gold = 60; P.upDisc = 0; const c0 = E.upCost(P, G);
    E.grantPerk(G, P, 'g_t7'); ok(P.tier === 4 && E.upCost(P, G) === c0 - 4, 'Ключ: сам таверну не поднимает, улучшение дешевле на 4');
    const cost = [], t = [];
    for (let i = 0; i < 3; i++) { const g = P.gold, r = act(G, 0, { t: 'up' }); ok(r.ok, `Ключ: улучшение ${i + 1} проходит до 10-го хода ${r.err || ''}`); cost.push(g - P.gold); t.push(P.tier); }
    eq([t, cost], [[5, 6, 7], [5, 6, 8]], 'Ключ: 4 → 5 → 6 → 7, за 5, 6 и 8 золотых');
    ok(!act(G, 0, { t: 'up' }).ok && P.tier === 7, 'Ключ: выше 7-го не бывает'); let n7 = 0;
    for (let i = 0; i < 40; i++) { P.gold = 9; act(G, 0, { t: 'roll' }); n7 += P.shop.filter((m) => !m.sp && CARD[m.id].tier === 7).length; }
    ok(n7 > 0, `Ключ: существа 7-го уровня в витрине (${n7})`); ok(/на 4 меньше/.test(E.PERK.g_t7.text), 'Ключ: число в тексте — то же');
  });
  T(22011, [], (G, P) => { P.tier = 6; G.round = 9; P.gold = 30; ok(/высшем/.test(E.upLock(G, P)), 'без Ключа 7-го уровня нет'); G.omen = 'o_crown'; ok(/10-го хода/.test(act(G, 0, { t: 'up' }).err), 'знамение: 7-й — с 10-го хода'); G.omen = null; });
  // «Лестница в небо» там, где открыт 7-й: 6-й — ещё не высший
  T(22012, [], (G, P) => { P.tier = 6; G.round = 11; G.omen = 'o_crown'; E.grantPerk(G, P, 'g_tier'); eq(P.tier, 7, 'Лестница в небо: с 6-го на 7-й, если он открыт'); G.omen = null; });
  // рука полна — ничего из полученного не пропадает, а ждёт места (Раскопки, вещи, свитки, зелья, существа)
  T(22030, [], (G, P) => {
    P.tier = 4; P.gold = 50; const fill = () => { P.hand = []; for (let i = 0; i < 10; i++) P.hand.push({ u: G.uid++, id: E.SPELL_LIST[0].id, sp: 1 }); }, p0 = poolTotal(G);
    const R = E.recruitCtx(G, P, 'hero'); fill();
    E.discover(G, P, { tier: 4 }); const want = P.disc[1].id; act(G, 0, { t: 'pick', u: P.disc[1].u });
    ok(P.hand.length === 10 && P.owe.length === 1 && P.owe[0].m.id === want && viewFor(G, 0).me.owe === 1 && P.fxl.some((x) => x.k === 'lost'), 'Раскопки при полной руке: выбранное ждёт, экран это знает');
    R.forge('it_sword'); R.giveScroll(); R.giveSpell(); R.drawTo(2); R.toHand('tk_thug'); eq(P.owe.length, 6, 'Вещь, свиток, заклинание и существа тоже ждут');
    const cp = JSON.parse(JSON.stringify(G)); ok(cp.players[0].owe.length === 6, 'Ожидающие карты сохраняются вместе с партией');
    P.hand.splice(0, 3); E.payCards(G, P); ok(P.hand.length === 10 && P.owe.length === 3 && P.hand[7].id === want && P.hand[8].id === 'it_sword', 'Место появилось — карты приходят по порядку');
    P.hand.splice(0, 3); E.payCards(G, P); eq([P.hand.length, P.owe.length, poolTotal(G)], [10, 0, p0], 'Пришли все, пул сходится');
  });
  T(22031, [], (G, P) => { P.tier = 6; const g = P.gold; E.grantPerk(G, P, 'p_up'); eq(P.gold, g + 4, 'Ключ от таверны на высшем уровне: 4 золотых'); P.tier = 4; E.grantPerk(G, P, 'p_up'); eq(P.gold, g + 4, 'Ключ от таверны: до высшего — только скидка'); });
  T(22032, ['p_res'], (G, P) => {
    P.tier = 4; let r = E.fightSide(G, P).res; eq([r.id, r.atk, r.hp], ['tk_militia', 12, 12], 'Последний резерв: рука пуста — Ополченец 3/3 за уровень');
    const b = put(G, P, 'ne_kraken', 0, P.hand); b.atk = b.hp = 3; eq(E.fightSide(G, P).res.id, 'tk_militia', 'Последний резерв: слабый из руки не мешает'); b.atk = b.hp = 30; eq(E.fightSide(G, P).res.u, b.u, 'Последний резерв: сильный из руки выходит сам');
    P.hand = []; const s = E.fightSide(G, P); s.board = [dummy(0, 1)]; const k = ev(runCombat(s, sd([dummy(5, 30)]), 1), 'sum'); ok(k.length === 1 && k[0].m.id === 'tk_militia' && k[0].res, 'Последний резерв: Ополченец выходит в бою');
  });
  T(22033, [], (G, P) => { put(G, P, 'ne_kraken', 0); P.gold = 9; ok(/Наёмники/.test(E.dealWhy(G, P, 'minstrel', 0)), 'Менестрель: одни Наёмники — песню не продаёт'); put(G, P, 'va_bat', 0); eq(E.dealWhy(G, P, 'minstrel', 0), '', 'Менестрель: есть чья-то фракция — поёт'); });
  T(22034, [], (G, P) => { put(G, P, E.CARD_LIST.find((c) => c.fx && c.fx.play && !c.token).id, 0); P.shop = []; ok(!E.perkOk(G, P, 'g_cry'), 'Лютня героев: уже выставленный Клич не повторится — Дар не предлагается'); });
  // таверну поднял Дар — срабатывает то же, что и при улучшении за золото
  for (const id of ['g_tier']) T(22022, [], (G, P) => {
    P.hero = 'torvald'; P.tier = 3; G.round = 11; P.quest = { id: 'q_up', n: 0, need: 2, r: 'p_gold', done: 0 }; const x = put(G, P, E.CARD_LIST.find((c) => c.fx && c.fx.up).id, 0), a = x.atk, g = P.gold;
    E.grantPerk(G, P, id); ok(P.gold === g + 2 && x.atk === a + 2 && P.quest.n === 1, `${E.PERK[id].name}: сила Торвальда, карта и Подвиг «за улучшение таверны» срабатывают`);
  });
  T(22002, ['g_board'], (G, P) => {
    for (let i = 0; i < 7; i++) put(G, P, 't_guard', 1);
    const x = put(G, P, 'ne_kraken', 0, P.hand), r = act(G, 0, { t: 'play', u: x.u }), y = put(G, P, 'ne_briar', 0, P.hand);
    ok(r.ok && P.board.length === 8 && !act(G, 0, { t: 'play', u: y.u }).ok && viewFor(G, 0).me.max === 8 && E.fightSide(G, P).max === 8, 'Длинный стол: восьмое существо встаёт, девятое — нет');
    const b = (max) => ev(runCombat(sd([dummy(0, 1, { dr: ['skel'], kw: { taunt: 1 } })].concat(Array.from({ length: 7 }, () => dummy(1, 90))), { max }), sd([dummy(5, 99)]), 3), 'sum').length;
    ok(b(8) >= 1, 'Длинный стол в бою: на место погибшего призыв встаёт');
  });
  T(22003, ['g_two'], (G, P) => {
    const p0 = poolTotal(G);
    put(G, P, 'ne_kraken', 0, P.hand); put(G, P, 'ne_kraken', 0, P.hand); E.checkTriple(G, P);
    ok(P.hand.length === 1 && P.hand[0].g && poolTotal(G) === p0, 'Кузница близнецов: золотое из двух, пул сходится');
    P.hand = []; put(G, P, 'tk_hito', 0); put(G, P, 'tk_hito', 0); E.checkTriple(G, P);
    ok(P.board.length === 2, 'Кузница близнецов: призванные — по-прежнему из трёх');
  });
  T(22004, [], (G, P) => {
    const a = put(G, P, 't_guard', 0), b = put(G, P, 'ne_kraken', 0); b.atk = 40; b.hp = 41; b.kw.wind = 1; const p0 = poolTotal(G);
    E.grantPerk(G, P, 'g_copy');
    const c = P.hand[0];
    ok(c && c.id === 'ne_kraken' && c.atk === CARD.ne_kraken.atk + Math.floor((40 - CARD.ne_kraken.atk) / 2) && c.hp === CARD.ne_kraken.hp + Math.floor((41 - CARD.ne_kraken.hp) / 2) && c.kw.wind && c.u !== b.u && poolTotal(G) === p0, 'Зеркало короля: копия лучшего с половиной усилений, пул сходится');
    c.kw.poison = 1; ok(!b.kw.poison, 'Зеркало короля: копия — отдельное существо');
    P.hand = Array.from({ length: 10 }, () => E.mkMinion(G, 'ne_briar', 1)); E.grantPerk(G, P, 'g_copy');
    ok(P.hand.length === 10 && P.owe.length === 1, 'Зеркало короля: рука полна — копия ждёт'); P.hand.pop(); E.payCards(G, P);
    ok(P.hand.length === 10 && P.hand[9].id === 'ne_kraken' && !P.owe.length, 'Зеркало короля: место появилось — копия в руке');
    void a;
  });
  T(22005, [], (G, P) => { const a = put(G, P, 'ne_kraken', 0); a.atk += 3; E.grantPerk(G, P, 'g_touch'); ok(a.g === 1 && a.atk === 2 * CARD.ne_kraken.atk + 3 && a.hp === 2 * CARD.ne_kraken.hp, 'Золотое касание: карта вдвое, усиления остались'); });
  T(22006, [], (G, P) => { const a = put(G, P, 'ne_kraken', 0); E.grantPerk(G, P, 'p_twin'); ok(P.hand.length === 1 && P.hand[0].id === 'ne_kraken' && !P.hand[0].g, 'Брат-близнец: обычная копия крайнего левого'); void a; });
  T(22007, [], (G, P) => { put(G, P, 't_guard', 0); E.grantPerk(G, P, 'g_relic'); ok(P.choice && P.choice.k === 'relic' && P.choice.lv === 3 && P.choice.opts.length === 3 && act(G, 0, { t: 'choose', i: 0 }).ok && P.relq.length === 1 && act(G, 0, { t: 'relic', u: P.board[0].u }).ok && P.board[0].rel[0].lv === 3, 'Сокровище предков: выбрали и надели великую реликвию'); });
  T(22008, ['p_spfree'], (G, P) => { P.spFree = 1; P.gold = 0; const u = G.uid++; P.shop.push({ u, id: 'sp_coin' in E.SPELL ? 'sp_coin' : E.SPELL_LIST.find((x) => x.cost > 0 && !x.item && !x.hid).id, sp: 1 }); const v = viewFor(G, 0).me.spCost[u]; ok(v === 0 && act(G, 0, { t: 'buy', u }).ok && P.gold === 0 && !P.spFree, 'Ученик чародея: первое заклинание бесплатно, дальше — за деньги'); });
  T(22009, ['p_save'], (G, P) => { put(G, P, 't_guard', 0); P.gold = 5; P.board[0].hp = 500; next(G); eq(P.gold - P.maxGold, 5, 'Глиняная копилка: всё неистраченное перешло'); });
  T(22010, ['g_door'], (G, P) => { let k = 0; P.tier = 3; for (let i = 0; i < 20; i++) { E.rollShop(G, P, true); if (P.shop.some((x) => !x.sp && CARD[x.id].tier === 4)) k++; } eq(k, 20, 'Задняя дверь: в каждой витрине существо уровнем выше'); });
  T(22011, ['g_will'], (G, P) => { const a = put(G, P, 't_guard', 0), b = put(G, P, 'ne_kraken', 0); b.atk += 7; b.hp += 5; const a0 = a.atk, h0 = a.hp; act(G, 0, { t: 'sell', u: b.u }); eq([a.atk - a0, a.hp - h0], [7, 5], 'Наследство: усиления проданного — крайнему левому'); });
  T(22012, ['g_trip'], (G, P) => { const a = put(G, P, 't_guard', 0), a0 = a.atk; for (let i = 0; i < 3; i++) put(G, P, 'ne_kraken', 0, P.hand); E.checkTriple(G, P); eq(a.atk - a0, 4, 'Праздник мастеров: собрали золотое — всем +4/+4'); });
  T(22013, ['p_bless', 'g_war'], (G, P) => {
    const a = put(G, P, 't_guard', 0), b = put(G, P, 't_guard', 0); a.hp = b.hp = 900; a.atk = b.atk = 900; P.tier = 4; P.hp = 30;
    next(G); // победа: молитва +4/+4 крайнему левому, Знамя войны +1/+1 всем
    const w = P.won, x = P.board.map((m) => m.atk - 900);
    if (w) eq(x, [5, 1], 'Утренняя молитва (+уровень) и Знамя войны (+1 за победу)');
    next(G); next(G); if (P.won && P.streak === 3) eq(P.board[1].atk - 900, 1 + 2 + 3, 'Знамя войны: за серию — +1, +2, +3');
  });
  T(22014, ['p_mix'], (G, P) => { P.board = []; const a = put(G, P, 'nv_giant', 0), b = put(G, P, 'dw_wall', 0), c = put(G, P, 'ne_kraken', 0), s0 = [a.atk, b.atk, c.atk]; E.perkFx(G, P, 'sot'); eq([a.atk - s0[0], b.atk - s0[1], c.atk - s0[2]], [2, 2, 0], 'Круглый стол: по одному существу каждой фракции'); });
  T(22015, ['p_wall'], (G, P) => {
    P.armor = 0; P.hp = 30; P.board = []; const id = E.nextOpp(G, 0), o = G.players.find((p) => p.pid === id); o.board = [E.mkMinion(G, 'ne_kraken', 0)]; o.board[0].hp = 99; o.tier = 4; o.bot = 0; next(G);
    const f = G.fights.find((x) => x.a === 0 || x.b === 0); ok(!f || f.dmg < 1 || 30 - P.hp === Math.max(1, f.dmg - 2), `Подъёмный мост: урон на 2 меньше (${f && f.dmg} → ${30 - P.hp})`);
  });
  // бой
  {
    const cry = dummy(0, 90), big = () => m('ne_kraken', { atk: 1, hp: 500 }), zaps = (r) => ev(r, 'zap').filter((e) => e.s === 0 && e.f).length;
    const foe = () => [dummy(0, 9999)];
    const n = (b, perk) => zaps(runCombat(sd(b, perk ? { perk } : {}), sd(foe()), 4));
    eq(n([big()]), 2, 'Кракен: два удара в начале боя');
    eq(n([big(), m('ne_trumpet', { atk: 0 })]), 4, 'Полковой трубач: «В начале боя» ещё раз');
    eq(n([big(), m('ne_trumpet', { atk: 0, g: 1 })]), 6, 'Золотой трубач: ещё 2 раза');
    eq(n([big(), m('ne_trumpet', { atk: 0 }), m('ne_trumpet', { atk: 0 })], { soc: 1 }), 8, 'Два трубача и «Королевские трубы»: 1 + 2 + 1');
    eq(n([m('ne_kraken', { atk: 1, hp: 500, g: 1 }), m('ne_trumpet', { atk: 0 })]), 6, 'Золотой Кракен и трубач: 1 + 1 + 1');
    const dbl = runCombat(sd([m('ne_double'), m('ne_trumpet', { atk: 0 })]), sd([m('ne_kraken', { atk: 50, hp: 50 })]), 4); eq(ev(dbl, 'xf').length, 1, 'Двойник и трубач: превращается один раз'); void cry;
    // свитки и дыхание трубач не повторяет
    const scr = runCombat(sd([dummy(1, 500, { sc: ['sc_fire'] }), m('ne_trumpet', { atk: 0 })]), sd(foe()), 4); eq(ev(scr, 'read').length, 1, 'Свитки трубач не повторяет');
  }
  {
    // усиления, полученные в бою
    const v = m('ne_veteran', { hp: 500 }), r = runCombat(sd([v]), sd([dummy(1, 60)]), 2), p = r.perm[0][v.u];
    const at = (x, u) => ev(x, 'att').filter((e) => e.u === u).length, k1 = at(r, v.u); ok(k1 > 5, 'атак больше пяти'); eq(p, { a: k1, h: k1 }, 'Закалённый ветеран: сохраняет всё, что набрал в бою');
    const vg = m('ne_veteran', { hp: 500, g: 1 }), rg = runCombat(sd([vg]), sd([dummy(1, 160)]), 2); eq(rg.perm[0][vg.u].a, 2 * at(rg, vg.u), 'Золотой ветеран: вдвое быстрее');
    const x = dummy(1, 99), c = m('ne_chron', { atk: 0 }), ar = m('ne_veteran', { hp: 300 }), r2 = runCombat(sd([ar, c, x]), sd([dummy(0, 900)]), 2);
    eq(r2.perm[0][ar.u].a, at(r2, ar.u), 'Ветеран и Летописец: больше, чем набрал, не остаётся'); ok(!r2.perm[0][x.u], 'Летописец: кто не усилился — без прибавки');
    for (const [g, k] of [[0, 0.5], [1, 1]]) { const f = dummy(1, 300, { rel: [{ id: 'r_fang', lv: 1 }] }), q = runCombat(sd([f, m('ne_chron', { atk: 0, hp: 900, g })]), sd([dummy(1, 90)]), 2); eq(q.perm[0][f.u].a, Math.ceil(k * 2 * at(q, f.u)), g ? 'Золотой Летописец: остаётся всё' : 'Летописец: остаётся половина усилений'); }
    const y = dummy(5, 99), r3 = runCombat(sd([y], { perk: { mem: 4, slay: 1 } }), sd([dummy(0, 1), dummy(0, 1), dummy(0, 1)]), 2);
    eq(r3.perm[0][y.u], { a: 3, h: 3 }, 'Боевой клич: +1/+1 навсегда за убийство, с «Памятью клинка» дважды не считается');
    const z = m('ne_veteran', { atk: 1, hp: 1 }), r4 = runCombat(sd([z]), sd([dummy(9, 90)]), 1); ok(!r4.perm[0][z.u] || r4.perm[0][z.u].a <= 1, 'Ветеран погиб — без ошибок');
  }
  {
    const first = (pa, pb, s) => runCombat(sd([dummy(3, 9)], { perk: pa }), sd([dummy(3, 9), dummy(3, 9)], { perk: pb }), s);
    const r = first({ first: 1 }, null, 1), a1 = ev(r, 'att')[0], me = r.log[0].b[0][0].u, i = r.log.indexOf(a1), hits = r.log.slice(i, r.log.indexOf(ev(r, 'att')[1])).filter((e) => e.e === 'hit');
    ok(a1.u === me && hits.length === 1 && hits[0].u !== me, 'Право первого удара: ходит первым и без ответного урона');
    ok(ev(first({ first: 1 }, { first: 1 }, 1), 'att')[0].u !== me, 'Право первого удара у обоих: первым — у кого больше существ');
    const R = m('ne_briar', { atk: 7, hp: 70 }), q = runCombat(sd([dummy(0, 1)], { perk: { res: 1 }, res: R }), sd([dummy(9, 30)]), 1), k = ev(q, 'sum');
    ok(k.length === 1 && k[0].m.u === R.u && ev(q, 'att').some((e) => e.u === R.u) && q.w === 0, 'Последний резерв: вышел из руки и сразу атаковал'); eq(E.fightStats(q.log).amb, [0, 0], 'Последний резерв — не Засада');
  }
  {
    // реликвии
    const at6 = (x, u) => ev(x, 'att').filter((e) => e.u === u).length;
    const w = (id, lv) => ({ rel: [{ id, lv }] });
    const b = dummy(9, 99, w('r_banner', 2)), n = dummy(0, 99), r = runCombat(sd([b, n]), sd([dummy(0, 1)]), 1); eq([r.perm[0][b.u], r.perm[0][n.u]], [{ a: 2, h: 2 }, { a: 2, h: 2 }], 'Боевое знамя: за убийство ему и соседу навсегда');
    const t = dummy(1, 99, w('r_thief', 1)), r1 = runCombat(sd([t]), sd([dummy(3, 9), dummy(30, 9)]), 1); eq(ev(r1, 'buf')[0].atk, 15, 'Перчатка вора: половина наибольшей атаки');
    const s = dummy(1, 99, w('r_skull', 1)), r2 = runCombat(sd([dummy(0, 1), dummy(0, 1), dummy(0, 1), dummy(0, 1), s]), sd([dummy(9, 200)]), 1); eq((r2.perm[0][s.u] || {}).a, 4, 'Череп предка: навсегда, за каждого погибшего');
    const c = dummy(1, 9, w('r_crownw', 2)), r3 = runCombat(sd([c, dummy(0, 5), dummy(0, 5)]), sd([dummy(0, 5)]), 1); eq(ev(r3, 'buf')[0].atk, 5, 'Корона полководца: +2/+2 за каждое другое');
    const o = dummy(1, 9, w('r_boots', 1)), r4 = runCombat(sd([dummy(1, 9), o]), sd([dummy(1, 9), dummy(1, 9), dummy(1, 9)]), 1); eq(ev(r4, 'att')[0].u, o.u, 'Сапоги гонца: атакует раньше всех');
    const h = dummy(1, 9, Object.assign(w('r_chain', 1), { kw: { shield: 1, wind: 1 } })), g = dummy(1, 9), r5 = runCombat(sd([h, g]), sd([dummy(1, 9)]), 1); ok(['shield', 'wind'].every((k) => ev(r5, 'kw').some((e) => e.u === g.u && e.k === k && e.v)), 'Цепь побратимов: соседу — те же свойства');
    const bk = m('ne_veteran', Object.assign({ hp: 500 }, w('r_book', 2))), r6 = runCombat(sd([bk]), sd([dummy(1, 900)]), 2); eq(r6.perm[0][bk.u].a, at6(r6, bk.u), 'Летопись битв и Ветеран: дважды не считается'); const bq = dummy(1, 500, { rel: [{ id: 'r_book', lv: 1 }, { id: 'r_fang', lv: 1 }] }), r7 = runCombat(sd([bq]), sd([dummy(1, 60)]), 2); eq(r7.perm[0][bq.u].a, 2 * at6(r7, bq.u), 'Летопись битв: остаётся всё набранное');
  }
  T(22020, [], (G, P) => {
    const a = put(G, P, 't_guard', 0), b = put(G, P, 't_guard', 0); a.rel = [{ id: 'r_totem', lv: 2 }, { id: 'r_quill', lv: 1 }]; b.rel = [{ id: 'r_loot', lv: 1 }];
    const x = put(G, P, 't_cry', 0, P.hand), a0 = a.atk, b0 = b.atk; act(G, 0, { t: 'play', u: x.u }); ok(a.atk + b.atk - a0 - b0 === 3 && x.atk === CARD.t_cry.atk + 2, 'Тотем рода: носителю и выставленному +2/+2');
    x.kw.poison = 1; act(G, 0, { t: 'sell', u: x.u }); ok(b.kw.poison === 1, 'Кошель мародёра: свойства проданного');
    const a1 = a.atk; E.castSpell(G, P, E.SPELL_LIST.find((s) => !s.tg && !s.can && !s.item && !s.hid).id, null); ok(a.atk > a1, 'Перо чародея: после заклинания');
    a.rel = [{ id: 'r_shoe', lv: 2 }]; b.rel = []; a.hp = 900; a.atk = 900; P.bank = 0; next(G); if (P.won) eq(P.gold - P.maxGold, 2, 'Счастливая подкова: 2 золотых');
  });
  // задачи Подвигов
  const Q = (seed, id, f) => T(seed, [], (G, P) => { const q = E.QUEST[id]; P.quest = { id, n: 0, need: q.n, r: 'p_armor', done: 0 }; put(G, P, 't_guard', 0); f(G, P); ok(P.quest.done, `Подвиг «${q.name}» выполняется (${P.quest.n} из ${P.quest.need})`); ok(perkN(P, 'p_armor') === 1, `Подвиг «${q.name}»: награда`); });
  Q(23001, 'q_zero', (G, P) => { for (let i = 0; i < 4; i++) { P.gold = 0; P.hp = 30; next(G); } });
  Q(23002, 'q_sell4', (G, P) => { for (let i = 0; i < 3; i++) act(G, 0, { t: 'sell', u: put(G, P, 'ne_kraken', 0).u }); });
  Q(23003, 'q_mix', (G, P) => { for (const id of ['nv_giant', 'dw_wall', 'va_bat', 'rb_robber']) put(G, P, id, 0); next(G); });
  Q(23004, 'q_hold', (G, P) => { for (const id of ['nv_giant', 'dw_wall', 'va_bat', 'rb_robber']) put(G, P, id, 0, P.hand); next(G); });
  Q(23005, 'q_cryT', (G, P) => { for (let i = 0; i < 3; i++) act(G, 0, { t: 'play', u: put(G, P, 't_cry', 0, P.hand).u }); });
  Q(23006, 'q_kws', (G, P) => { P.board[0].kw = { taunt: 1, shield: 1, wind: 1, poison: 1, thorns: 1, regen: 1 }; next(G); });
  Q(23007, 'q_titan', (G, P) => { P.board[0].atk = 25; next(G); });
  const wins = (G, P, k) => { for (let i = 0; i < k && !P.quest.done && G.phase === 'recruit'; i++) { for (const p of G.players) if (p.pid && p.alive) { p.hp = 30; p.armor = 0; } P.hp = 10; P.tier = 6; P.board.forEach((m) => { m.atk = 900; m.hp = 900; }); next(G); } };
  Q(23008, 'q_dmg', (G, P) => wins(G, P, 12)); Q(23009, 'q_proud', (G, P) => wins(G, P, 6)); Q(23010, 'q_foes', (G, P) => wins(G, P, 14));
  // знамения
  const om = (id) => { const G = newGame({ seed: 705, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), mods: { o: 1 }, omen: id }); act(G, 0, { t: 'hero', id: G.players[0].heroOpts[0] }); return G; };
  for (const [id, pk] of [['o_feast', 'g_board'], ['o_twins', 'g_two'], ['o_trumpet', 'g_soc'], ['o_scars', 'g_mem']]) ok(om(id).players.every((p) => perkN(p, pk) === 1), `${E.OMEN[id].name}: у всех «${E.PERK[pk].name}»`);
  { const G = om('o_auction'), P = G.players[0]; G.round = 4; P.hp = 30; next(G); ok(P.shop.filter((x) => x.g).length === 1, 'Королевский аукцион: одно золотое в витрине'); }
  { const G = om('o_mirror'), P = G.players[0]; G.round = 5; P.hp = 30; P.board = []; P.hand = []; put(G, P, 'ne_kraken', 0); next(G); ok(P.hand.some((x) => x.id === 'ne_kraken'), 'Зеркальный бал: копия лучшего в руке'); }
  // гости: каждое предложение выполняется
  for (const id of ['puppeteer', 'gilder', 'antiquary']) for (const i of [0, 1]) T(24000, [], (G, P) => {
    G.guest = id; P.gold = 10; put(G, P, 'ne_kraken', 0); const p0 = poolTotal(G); E.offerGuest(G, P);
    const r = act(G, 0, { t: 'choose', i }), d = E.GUEST[id].deals[i];
    ok(r.ok && P.gold === 10 - d.cost, `Гость: «${d.name}» — ${r.err || 'выполнено'}`); if (!P.disc) eq(poolTotal(G), p0, `Гость: «${d.name}» — пул сходится`);
  });
}

console.log('Версия 53: рост фракций в конце хода:');
{
  const eot = (id, l, f) => { const { G, P } = soloT(22100, 'odin'); P.board = []; P.hand = []; P.perks = []; P.pw = 0; P.pot = []; const a = put(G, P, id, 0), b = l.map((x) => put(G, P, x, 0)); f && f(a, b); CARD[id].fx.eot(E.recruitCtx(G, P, a.u), a, 1); return [a, ...b].map((x) => [x.atk - CARD[x.id].atk, x.hp - CARD[x.id].hp]); };
  eq(eot('va_queen', ['va_bat', 'ne_merchant']), [[3, 4], [3, 4], [0, 0]], 'Королева ночи: в конце хода Вампирам +3/+4');
  eq(eot('mg_appraiser', ['ne_merchant', 'va_bat'], (a, b) => { b[0].eq = [{ id: 'it_sword', a: 0, h: 0 }, { id: 'it_mail', a: 0, h: 0 }]; }), [[0, 0], [1, 2], [0, 0]], 'Оценщик: каждому с вещами +1/+2, сколько бы вещей ни было');
}

console.log('Версия 54: концовка без гигантов — копии, закалка, Перстень, поглощение:');
{
  const st = () => { const { G, P } = soloT(22400, 'odin'); P.board = []; P.hand = []; P.perks = []; P.pw = 0; P.gold = 10; P.tier = 6; return { G, P, R: E.recruitCtx(G, P, null) }; };
  { const { G, P } = st(), y = put(G, P, 'ne_merchant', 0); E.equipItem(G, P, y, 'it_mail', null); E.equipItem(G, P, y, 'it_sword', null);
    const full = y.eq.map((e) => [e.a, e.h]), c = put(G, P, 'rp_copyist', 0), a0 = c.atk, h0 = c.hp; CARD.rp_copyist.fx.play(E.recruitCtx(G, P, c.u), c, 1);
    const half = full.map((l) => l.map((v) => Math.ceil(v / 2))); eq(c.eq.map((e) => [e.a, e.h]), half, 'Мастер-подражатель: числа копий — вполовину');
    eq([c.atk - a0, c.hp - h0], [half[0][0] + half[1][0], half[0][1] + half[1][1]], 'Мастер-подражатель: прибавка — ровно числа копий'); }
  for (const [n, k] of [[1, 1], [2, 2], [5, 3]]) { const { G, P, R } = st(), y = put(G, P, 'ne_merchant', 0), z = put(G, P, 'ne_merchant', 0); ['it_mail', 'it_sword', 'it_cloak', 'it_ring', 'it_hammer'].slice(0, n).forEach((id) => E.equipItem(G, P, y, id, null));
    const a = y.atk, b = z.atk; E.SPELL.sp_temper.cast(R); eq([y.atk - a, z.atk - b], [k, 0], `Закалка клинков: вещей ${n} — +${k}/+${k}, без вещей — ничего`); }
  { const { G, P, R } = st(), d = put(G, P, 'dd_spelldrake', 0); void R; P.shop = ['va_ancient', 'ne_merchant', 'iw_grey'].map((id) => E.mkMinion(G, id, 0)); const w = P.shop.reduce((x, y) => (y.atk + y.hp < x.atk + x.hp ? y : x)).id; CARD.dd_spelldrake.fx.cast(E.recruitCtx(G, P, d.u), d, 1);
    ok(P.shop.length === 2 && !P.shop.some((x) => x.id === w), 'Чародейский дракон: поглощает самое слабое существо витрины'); }
  { const { G, P } = st(), a = put(G, P, 'rb_chiefess', 0); CARD.rb_chiefess.fx.sot(E.recruitCtx(G, P, a.u), a, 1); const t = P.hand[0]; eq([t.id, t.atk, t.hp], ['tk_thug', CARD.tk_thug.atk + 12, CARD.tk_thug.hp + 12], 'Атаманша: Головорез сильнее на +2/+2 за уровень таверны'); }
}

console.log('Версия 49: заклинания «в этом бою» и новые заклинания фракций:');
{
  const T = (seed, ids, f) => { const { G, P } = soloT(seed, 'odin'); P.board = []; P.hand = []; P.perks = []; P.pw = 0; P.disc = null; P.discQ = []; P.pot = []; P.grave = []; P.tier = 5; P.gold = 20;
    const l = ids.map((id) => put(G, P, id, 0)), cast = (id, tg) => { const it = { u: G.uid++, id, sp: 1 }; P.hand.push(it); return act(G, 0, { t: 'play', u: it.u, tg }); };
    f(G, P, l, cast); };
  const M = (id, o) => { const x = E.mkMinion({ uid: 1, seed: 1 }, id, (o && o.g) || 0); return Object.assign(x, o, { u: 0 }); };
  const side = (l, o) => Object.assign({ board: l.map((x, i) => Object.assign(x, { u: (o && o.b ? 200 : 100) + i })), tier: 3, hero: null }, o);
  const zaps = (r, k) => r.log.filter((e) => e.e === 'zap' && e.k === k);
  // Тризна: из Вальгаллы — со здоровьем, равным атаке
  { const f = (nf) => runCombat(side([M('nv_viking', { atk: 30, hp: 1, kw: { last: 1 } })], { nf }), side([M('t_guard', { atk: 5, hp: 50, kw: {} }), M('t_guard', { atk: 0, hp: 90, kw: { stealth: 1 } })], { b: 1 }), 5).log.find((e) => e.e === 'sum');
    const a = f(null), b = f({ valh: 1 }), c = f({ valh: 2 }); eq([a.m.hp, b.m.hp, c.m.hp, b.m.atk], [1, 30, 60, 30], 'Тризна: вернулся из Вальгаллы со здоровьем, равным атаке; дважды — вдвое больше'); }
  // Обвал: задержанное Каменной кожей погибшего Гнома — случайному врагу; чужому — нет
  { const f = (nf, id) => zaps(runCombat(side([M(id, { atk: 0, hp: 9, kw: { stone: 1, taunt: 1 } }), M('t_guard', { atk: 0, hp: 1, kw: { stealth: 1 } })], { nf }), side([M('t_guard', { atk: 5, hp: 90, kw: {} })], { b: 1 }), 3), 'fall').length;
    eq([f(null, 'dw_wall'), f({ fall: 1 }, 'dw_wall'), f({ fall: 2 }, 'dw_wall'), f({ fall: 1 }, 't_guard')], [0, 1, 2, 0], 'Обвал: погибший Гном возвращает врагу задержанный урон'); }
  // Запах крови: обращённый раной сразу атакует
  { const f = (nf, moon) => { const l = runCombat(side([M('t_guard', { atk: 0, hp: 60, kw: { stealth: 1 } }), M('iw_nightmare', { id: 'iw_pup' in E.CARD ? 'iw_pup' : 'iw_nightmare', atk: 3, hp: 40, kw: { were: 1, taunt: 1 } })], { nf, moon }), side([M('t_guard', { atk: 2, hp: 200, kw: {} }), M('t_guard', { atk: 0, hp: 200, kw: {} }), M('t_guard', { atk: 0, hp: 200, kw: {} })], { b: 1 }), 4).log; const i = l.findIndex((e) => e.e === 'beast'); return l.slice(i).filter((e) => e.e === 'att').slice(0, 3).map((e) => (e.u < 200 ? 'm' : 'o')).join(''); };
    const a = f(null), b = f({ scent: 2 }); ok(b.startsWith('mm') && !a.startsWith('mm'), `Запах крови: обращённый раной сразу атакует (${a} → ${b})`); }
  // Ночная трапеза: герой лечится, но не выше полного
  { const f = (nf, miss, id) => runCombat(side([M(id, { atk: 5, hp: 40, kw: { leech: 1 } })], { nf, miss }), side([M('t_guard', { atk: 3, hp: 30, kw: {} })], { b: 1 }), 6).heal[0];
    ok(!f(null, 20, 'va_bat') && f({ thirst: 1 }, 20, 'va_bat') > 1 && f({ thirst: 1 }, 1, 'va_bat') === 1, 'Ночная трапеза: каждое лечение Вампиризмом — герою 1 здоровье, не выше полного'); }
  // «в этом бою» — один бой; видно в журнале и в виде игрока
  T(4901, ['nv_viking'], (G, P, [a], cast) => { a.kw.last = 1; ok(cast('sp_wake').ok && E.viewFor(G, 0).me.nf.valh === 1, 'Заклинание «в этом бою» видно игроку'); for (const p of G.players) p.ready = true; resolveRound(G); const f = G.fights.find((x) => x.a === 0 || x.b === 0); ok(!P.nf && f.log.some((e) => e.e === 'nf' && e.l[0] === 'valh'), 'Действует один бой, соперник его видит'); });
  // Раскопанная могила: выбранное уходит с Кладбища, остальные остаются, пул сходится
  T(4902, ['jp_kodama'], (G, P, l, cast) => { P.grave = ['nv_giant', 'dw_miner', 'va_bat', 'nv_dog']; cast('sp_exhume'); const d = P.disc.map((x) => x.id); act(G, 0, { t: 'pick', u: P.disc[0].u });
    ok(d.length === 3 && new Set(d).size === 3 && P.grave.length === 3 && !P.grave.includes(d[0]) && P.hand[0].id === d[0] && !P.hand[0].gv && poolTotal(G) === pool0(G), 'Раскопанная могила: одно из трёх с Кладбища — в руку, остальные остаются'); });
  // Двойная порция
  T(4903, ['az_eagle'], (G, P, l, cast) => { cast('sp_double'); P.pot = [0, 1, 2].map(() => ({ id: 't_guard', a: 4, h: 4 })); E.brewAll(G, P); const z = P.hand.filter((x) => x.id === 'sp_potion'); ok(z.length === 2 && z[0].a === z[1].a && !P.brewX, 'Двойная порция: два одинаковых зелья, один раз'); });
  // Раздача свитков
  T(4904, ['t_ce', 't_ce', 't_guard'], (G, P, [a, b, c], cast) => { a.sc = ['sc_fire']; cast('sp_library'); eq([a.sc.length, b.sc.length, (c.sc || []).length], [1, 1, 0], 'Раздача свитков: только Магам без свитка'); });
  // Переоснащение: числа и свойство уходят с вещью, отличная — две обычные, копия остаётся
  T(4905, ['t_guard'], (G, P, [a], cast) => { const h = [a.atk, a.hp]; for (const id of ['it_sword', 'it_sword', 'it_amulet']) E.equipItem(G, P, a, id, null); a.eq.push({ id: 'it_mail', a: 0, h: 2, c: 1 }); a.hp += 2; ok(cast('sp_melt', a.u).ok, 'Переоснащение применяется'); ok(a.atk === h[0] && a.hp === h[1] + 2 && !a.kw.shield && a.eq.length === 1 && P.hand.filter((x) => x.id === 'it_sword').length === 2 && P.hand.some((x) => x.id === 'it_amulet'), `Переоснащение: вещи в руке, числа прежние (${[a.atk, a.hp, a.eq.length, P.hand.map((x) => x.id)]})`); });
  T(4906, ['t_guard'], (G, P, [a], cast) => { E.equipItem(G, P, a, 'it_sword', null); E.equipItem(G, P, a, 'it_sword', null); while (P.hand.length < RULES.maxHand - 1) put(G, P, 't_guard', 0, P.hand); ok(!cast('sp_melt', a.u).ok && a.eq.length === 1, 'Переоснащение: двум вещам нет места в руке — заклинание не тратится'); });
  // копия существа (Зеркало короля, Кукла-двойник) носит вещи с числами; у копий из прежних партий чисел не было — вещь снимается как новая
  T(4915, ['t_guard'], (G, P, [a], cast) => { const h = [a.atk, a.hp]; E.equipItem(G, P, a, 'it_sword', null); const x = E.snap(a); eq([x.eq[0].a, x.eq[0].h], [a.eq[0].a, a.eq[0].h], 'Копия существа: у вещи те же числа');
    a.eq = [{ id: 'it_sword', lv: 0 }]; ok(cast('sp_melt', a.u).ok && a.atk === h[0] && a.hp === h[1], `Переоснащение: вещь без записанных чисел (${[a.atk, a.hp]})`); });
  // снятая вещь: надетая снова не копируется соседям, Портной и Дар на неё не действуют; закалённая (Перековщица) — одна, а не две
  T(4916, ['mg_tailor', 't_guard', 'mg_great'], (G, P, [tl, a, gr], cast) => { const S = () => P.board.reduce((x, m) => x + m.atk + m.hp, 0); P.perks.push('f2_me2'); E.equipItem(G, P, a, 'it_sword', null); E.equipItem(G, P, a, 'it_mail', null); const s0 = S(), seen = [];
    for (let k = 0; k < 4; k++) { cast('sp_melt', a.u); for (const it of P.hand.filter((x) => E.ITEM[x.id])) E.act(G, 0, { t: 'play', u: it.u, tg: a.u }); seen.push(S()); }
    ok(seen.every((x) => x === s0) && a.eq.length === 2, `Переоснащение по кругу: стол не растёт (${s0} → ${seen})`); });
  T(4917, ['t_guard'], (G, P, [a], cast) => { const h = [a.atk, a.hp]; E.equipItem(G, P, a, 'it_sword', null); E.recruitCtx(G, P, null).refine(a); cast('sp_melt', a.u); eq([a.atk, a.hp, P.hand.filter((x) => x.id === 'it_sword').length], [h[0], h[1], 1], 'Переоснащение: закалённая вещь — одна, а не две'); });
  // Драконий жар
  T(4907, ['pe_lion', 't_guard'], (G, P, [a, b], cast) => { cast('sp_stoke'); ok(a.fed && !b.fed && !cast('sp_stoke').ok, 'Драконий жар: сыты только Драконы; второй раз незачем'); });
  // Отход в тень: в руку со всем накопленным
  T(4908, ['t_rb', 't_guard'], (G, P, [a, b], cast) => { a.atk += 20; ok(cast('sp_retreat', a.u).ok && P.hand.includes(a) && P.board.length === 1 && a.kw.amb && a.atk >= 20 && !cast('sp_retreat', b.u).ok, 'Отход в тень: Разбойник в руке, с Засадой и усилениями'); });
}

unfix();
// прогресс с двух устройств (32-progress): рейтинг — цепочка партий, партия с ботами — цельная
{
  const { mergeRating, mergeProgress, soloStrip, soloNamed } = E;
  let T = 1000, S = 1;
  const play = (st, d, g, t) => { const x = JSON.parse(JSON.stringify(st)); const h = { g: g || S++, t: t || (T += 10), d, before: x.r, r: x.r + d, place: d > 0 ? 2 : 6 }; x.r += d; x.n++; x.best = Math.max(x.best, x.r); x.hist = x.hist.concat([h]).slice(-100); return x; };
  const zero = { r: 1000, n: 0, best: 1000, hist: [] };
  const M = (a, b) => mergeRating(a, b).st, J = JSON.stringify;
  const base = play(play(zero, 80), -30);
  const a = play(base, 60), b = play(base, -45);
  const ab = M(a, b);
  eq([ab.r, ab.n, ab.hist.length], [1065, 4, 4], 'Рейтинг: по партии на двух устройствах без связи — засчитаны обе');
  eq(J(ab), J(M(b, a)), 'Рейтинг: порядок объединения не важен');
  eq(J(M(ab, a)), J(ab), 'Рейтинг: повторное объединение ничего не прибавляет');
  ok(ab.hist.every((h, i) => h.r === h.before + h.d && (!i || h.before === ab.hist[i - 1].r)), 'Рейтинг: история — одна непрерывная цепочка');
  const one = play(base, 50, 777, 5000), two = play(base, -70, 777, 6000);
  eq([M(one, two).r, M(two, one).r, M(one, two).n], [1100, 1100, 3], 'Рейтинг: одна партия, доигранная на двух устройствах, — один раз');
  let long = zero; for (let i = 0; i < 130; i++) long = play(long, i % 2 ? 7 : -5);
  const l1 = play(long, 20), l2 = play(long, 30), l = M(l1, l2);
  eq([l.r, l.n, l.hist.length], [long.r + 50, 132, 100], 'Рейтинг: длинная история обрезана — прежние партии не считаются заново');
  eq(M(long, l).r, l.r, 'Рейтинг: отставшее устройство ничего не портит');
  const reset = { z: T + 5 }; T += 10;
  eq([M(reset, ab).r, M(ab, reset).n], [1000, 0], 'Рейтинг: сброс — и на другом устройстве');
  eq(M(reset, play(ab, 40)).r, 1040, 'Рейтинг: партия, сыгранная после сброса, засчитана');
  let bad = 0; const R = E.rngFrom({ s: 5 }, 's');
  for (let k = 0; k < 200; k++) {
    const dev = [base, base, base]; let sum = base.r, n = base.n;
    for (let i = 0; i < 9; i++) { const j = R.int(3), d = R.int(121) - 60; dev[j] = play(dev[j], d); sum += d; n++; if (R.int(3) === 0) { const q = R.int(3); dev[j] = M(dev[j], dev[q]); } }
    const x = M(M(dev[0], dev[1]), dev[2]), y = M(dev[2], M(dev[1], dev[0]));
    if (x.r !== sum || x.n !== n || J(x) !== J(y)) bad++;
  }
  eq(bad, 0, 'Рейтинг: три устройства, связь пропадает как попало — ни одна партия не потеряна (200 случаев)');

  const NAME = 'Ягуар-77', mk = (seed, mt, name) => { const G = newGame({ seed, players: [{ name: name || NAME, bot: 0 }].concat(Array.from({ length: 7 }, (_, i) => ({ name: 'Б' + i, bot: 2 }))) }); act(G, 0, { t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); G.mt = mt; return G; };
  const g1 = mk(1, 100), g2 = mk(2, 200);
  for (let i = 0; i < 3; i++) resolveRound(g1);
  ok(J(g1).includes(NAME) && !J(soloStrip(g1)).includes(NAME), 'Партия для отправки — без имени игрока');
  eq(soloNamed(soloStrip(g1), 'Гость').players.map((p) => p.name), ['Гость'].concat(g1.players.slice(1).map((p) => p.name)), 'На другом устройстве — тамошнее имя, боты прежние');
  eq(J(soloNamed(soloStrip(g1), NAME)), J(g1), 'Туда и обратно партия не изменилась');
  const P = (solo, done, rating) => ({ solo, done, rating });
  eq(mergeProgress(P(g1), P(g2)).solo.seed, 2, 'Остаётся партия, в которой ходили последней');
  eq(mergeProgress(P(g2), P(g1)).solo.seed, 2, 'И в другом порядке');
  eq(mergeProgress(P(null, [[2, 150]]), P(g2)).solo, null, 'Доигранная партия с другого устройства не возвращается');
  eq(mergeProgress(P(g1, [[2, 150]]), P(g2)).solo.seed, 1, 'Начали новую — брошенная не вытесняет её');
  eq(mergeProgress(P(g2), P(null, [], play(zero, 30, 2))).solo, null, 'Засчитанная в рейтинге партия не продолжается');
  eq(mergeProgress(null, P(g1)).solo.seed, 1, 'Пустое устройство получает партию');
  { // испытание дня: начатое важнее открытого заново, даже если то открыли позже; другая партия — по времени, как обычно
    const d = (phase, mt, round) => ({ seed: 9, daily: '2026-12-26', phase, mt, round, players: [] }), old = d('shop', 100, 5), fresh = d('heroes', 900, 1);
    ok([[old, fresh], [fresh, old]].every(([x, y]) => mergeProgress(P(x), P(y)).solo === old), 'Начатое испытание не вытесняется таким же с начала');
    ok(mergeProgress(P(fresh), P({ seed: 1, phase: 'shop', mt: 950, round: 2 })).solo.seed === 1 && mergeProgress(P({ seed: 1, phase: 'shop', mt: 800, round: 2 }), P(fresh)).solo.seed === 9, 'Испытание и обычная партия — остаётся та, что позже');
  }
  const pool = (r) => [{ id: 0, r, n: 1 }];
  eq(mergeProgress({ rating: a, rbots: pool(1) }, { rating: play(b, 10), rbots: pool(2) }).rbots[0].r, 2, 'Пул ботов — от рейтинга, где больше партий');
}
console.log('Испытание дня:');
{
  const J = JSON.stringify, D = '2026-12-26', a = E.dailyGame(D, 'Аня'), b = E.dailyGame(D, 'Боря');
  const nameless = (G) => { const c = E.clone(G); c.players[0].name = ''; return J(c); };
  eq(nameless(a), nameless(b), 'Один день — одна и та же партия, кто бы ни играл');
  ok(a.daily === D && !a.rated && a.players[0].heroOpts.length === 3 && a.players.slice(1).every((p) => p.bot), 'Дата, три героя на выбор, семь ботов, без рейтинга');
  const days = Array.from({ length: 60 }, (_, i) => E.dayKey(new Date(2026, 11, 1 + i, 12).getTime())), gs = days.map((d) => E.dailyGame(d, 'x'));
  ok(new Set(days).size === 60 && new Set(gs.map((G) => G.seed)).size === 60 && new Set(gs.map((G) => G.tribes.join())).size > 50, 'Разные дни — разные партии');
  ok(gs.every((G) => E.MOD_KEYS.filter((k) => G.mods[k]).length === 3) && E.MOD_KEYS.every((k) => gs.some((G) => G.mods[k])), 'Каждый день включены три дополнительных правила, за два месяца — все');
  ok(gs.every((G) => new Set(G.players.map((p) => p.name)).size === 8 && new Set(G.players.slice(1).map((p) => p.botSk)).size === 7), 'Имена не повторяются, сила ботов каждый день одна и та же');
  eq([E.dayKey(new Date(2027, 0, 5, 0, 1).getTime()), E.dayKey(new Date(2027, 0, 5, 23, 59).getTime())], ['2027-01-05', '2027-01-05'], 'День — по часам устройства');
  const x = (d, p, t, o, ot) => Object.assign({ d, p, h: 'athena', n: 12, t }, o ? { o, ot } : {});
  const l = [x('2026-12-24', 3, 10), x('2026-12-25', 5, 30, 6, 31)], m = [x('2026-12-25', 2, 40, 1, 50), x('2026-12-26', 1, 60)];
  const u = E.mergeDaily(l, m); eq(u.map((z) => [z.d, z.p, z.o || 0]), [['2026-12-24', 3, 0], ['2026-12-25', 5, 1], ['2026-12-26', 1, 0]], 'Итоги двух устройств: по одному на день, считается законченный раньше, место второго — отмеченное позже');
  eq(J(E.mergeDaily(m, l)), J(u), 'Порядок устройств не важен'); eq(J(E.mergeDaily(u, u)), J(u), 'Повторное объединение ничего не меняет');
  eq(E.mergeDaily([Object.assign(x('2026-12-25', 5, 30, 6, 31), { o: 0, ot: 90 })], m)[0].o, 0, 'Убранное место второго игрока не возвращается');
  eq(E.dailyScore([x('a', 1, 1, 2, 1), x('b', 4, 1, 4, 1), x('c', 8, 1, 3, 1), x('d', 2, 1)]), [1, 1, 1], 'Счёт: победы, ничьи, поражения');
  ok(E.mergeDaily(days.concat(['2027-03-01', '2027-03-02']).map((d) => x(d, 1, 1)), []).length === E.DAILY_MAX, 'Хранятся последние ' + E.DAILY_MAX + ' дней');
  ok(!E.dailyOk({ d: 'x', p: 1, t: 1 }) && !E.dailyOk(null) && !E.dailyOk({ d: D, p: 9, t: 1 }) && E.dailyOk(x(D, 8, 1)), 'Чужие и испорченные записи отсеиваются');
}
// ---------- свой выбор фракций (версия 41) ----------
{
  const J = JSON.stringify, N5 = E.RULES.tribesPerGame, T = E.TRIBE_IDS, mk = (o) => newGame(Object.assign({ players: NAMES8() }, o)), r = E.rngFrom({ s: 4101 }, 's');
  let exact = 0, part = 0, pool = 0, own = 0, n = 0;
  for (let i = 0; i < 120; i++) {
    const want = r.shuffle(T.slice()).slice(0, i % (N5 + 1)), G = mk({ seed: 4100 + i, pick: want }); n++;
    if (G.tribes.length === N5 && new Set(G.tribes).size === N5 && want.every((t) => G.tribes.includes(t))) part++;
    if (want.length === N5 ? J(want.slice().sort()) === J(G.tribes.slice().sort()) : 1) exact++;
    if (Object.keys(G.pool).every((id) => E.tribesOf(CARD[id]).some((t) => t === 'ne' || G.tribes.includes(t))) && G.tribes.every((t) => Object.keys(G.pool).some((id) => CARD[id].tribe === t))) pool++;
    const o = G.players[0].heroOpts; if (new Set(o).size === 3 && o.filter((h) => G.tribes.includes(HERO[h].tribe)).length >= 2 && o.every((h) => !HERO[h].needs || G.tribes.includes(HERO[h].needs))) own++;
  }
  eq([exact, part, pool, own], [n, n, n, n], 'Свой выбор фракций: выбранные есть в партии, недостающие добраны, таверна и герои — под них');
  eq(J(mk({ seed: 77 })), J(mk({ seed: 77, pick: [] })), 'Ничего не выбрано — партия та же, что и раньше');
  eq(mk({ seed: 78, pick: ['va', 'va', 'xx', 'no', 'ne', 'gr'] }).tribes.filter((t) => t === 'va' || t === 'no' || !T.includes(t)).sort(), ['no', 'va'], 'Повторы, чужие имена и Наёмники в выборе не считаются');
  eq(mk({ seed: 79, pick: T.slice(0, 9) }).tribes, T.slice(0, N5), 'Больше пяти фракций не бывает');
  // партия с выбранными фракциями доигрывается
  let done = 0; for (const pick of [['no', 'jp', 'az', 'ce', 'va'], ['cn', 'in', 'pe', 'me', 'rb'], ['va']]) { const G = newGame({ seed: 4300 + done, players: NAMES8(2).map((p) => Object.assign(p, { bot: 2 })), pick }); for (let k = 0; k < 80 && G.phase !== 'over'; k++) { for (const P of G.players) if (P.alive) { E.botTurn(G, P); P.ready = true; } E.resolveRound(G); } if (G.phase === 'over') done++; }
  eq(done, 3, 'Партии с выбранными фракциями доигрываются');
}
// ---------- Поход (версия 47) ----------
console.log('Поход:');
{
  const J = JSON.stringify, V = (id, atk, hp, kw) => m(id, { atk, hp, kw });
  // бой с боссом (e): наши — a, стража — g; журнал событий
  const bf = (id, a, g, o, seed, sideMore) => { const B = m(id, Object.assign({ atk: 10, hp: 40 }, o || {})); const r = runCombat(Object.assign(side(a, 3), sideMore || {}), side([B].concat(g || []), 3), seed || 5); r.B = B; return r; };
  const two = () => [V('nv_dog', 3, 20, {}), V('nv_dog', 5, 30, {})], dog = () => V('nv_dog', 4, 9, {});
  const seen = {}, T = (id, f, what) => { seen[id] = 1; ok(f(), `Босс «${CARD[id].name}»: ${what}`); };
  const some = (r, f) => r.log.some(f), xs = (r, e) => r.log.filter((x) => x.e === e);
  T('b_frost', () => { const a = two(), r = bf('b_frost', a); return a.every((x) => some(r, (e) => e.e === 'stun' && e.u === x.u && e.v)); }, 'замораживает всех врагов');
  T('b_jarl', () => { const g = V('nv_dog', 4, 1, {}), r = bf('b_jarl', two(), [g]); return some(r, (e) => e.e === 'kw' && e.k === 'last' && e.u === g.u) && some(r, (e) => e.e === 'buf' && e.u === r.B.u && e.atk === 14); }, 'Последний удар всем и атака павших');
  T('b_lich', () => { const r = bf('b_lich', [V('nv_dog', 6, 5, {}), V('nv_dog', 1, 60, {})]); return some(r, (e) => e.e === 'sum' && e.s === 1 && e.m.atk === 3 && e.m.hp === 3); }, 'поднимает павшего врага с половиной чисел');
  T('b_reaper', () => { const a = [V('nv_dog', 0, 30, { taunt: 1 }), V('nv_dog', 0, 12, {})], r = bf('b_reaper', a); return some(r, (e) => e.e === 'die' && e.u === a[1].u) && !some(r, (e) => e.e === 'att' && e.t === a[1].u && r.log.indexOf(e) < r.log.findIndex((x) => x.e === 'die')); }, 'после атаки уничтожает самого слабого здоровьем');
  T('b_hag', () => { const r = bf('b_hag', [V('nv_dog', 9, 90, {}), V('nv_dog', 25, 50, {})]); return xs(r, 'xf').length === 2; }, 'превращает в Жабу дважды: в начале и ниже половины здоровья');
  T('b_cauldron', () => { const g = V('nv_dog', 4, 1, {}), r = bf('b_cauldron', [V('nv_dog', 1, 60, {})], [g]); return some(r, (e) => e.e === 'buf' && e.u === r.B.u && e.atk === 12); }, 'получает половину чисел павшего');
  T('b_archmage', () => { const r = bf('b_archmage', two()); return some(r, (e) => e.e === 'sum' && e.s === 1 && e.m.atk === 5 && e.m.hp === 30); }, 'копия самого сильного врага');
  T('b_golem', () => { const r = bf('b_golem', two()); return xs(r, 'kw').filter((e) => e.u === r.B.u && e.k === 'shield' && e.v).length >= 1; }, 'после атаки снова со Щитом');
  T('b_mountain', () => { const r = bf('b_mountain', two()); return some(r, (e) => e.e === 'zap' && e.f === r.B.u) && some(r, (e) => e.e === 'hit' && e.d === 5); }, 'в ответ на урон бросает камень — половина атаки');
  T('b_forge', () => { const g = V('nv_dog', 4, 1, {}), r = bf('b_forge', two(), [g]); return some(r, (e) => e.e === 'kw' && e.u === g.u && e.k === 'stone') && some(r, (e) => e.e === 'kw' && e.u === r.B.u && e.k === 'shield' && e.v); }, 'стража в Каменной коже, за павшего — Щит');
  T('b_tax', () => { const a = two(), r = bf('b_tax', a); return some(r, (e) => e.e === 'buf' && e.u === a[1].u && e.atk === 3 && e.hp === 15) && some(r, (e) => e.e === 'buf' && e.u === r.B.u && e.atk === 12 && e.hp === 55); }, 'забирает половину чисел самого сильного');
  T('b_champ', () => { const r = bf('b_champ', [V('nv_dog', 0, 5, {}), V('nv_dog', 0, 5, {}), V('nv_dog', 0, 5, {})]); return r.w === 1 && xs(r, 'att').length === 3 && r.log.filter((e) => e.e === 'att').every((e) => e.u === r.B.u); }, 'убил — сразу атакует снова');
  T('b_dragon', () => { const r = bf('b_dragon', two()); return xs(r, 'hit').slice(0, 2).every((e) => e.d === 2); }, 'обжигает всех на пятую часть атаки');
  T('b_twin', () => { const r = bf('b_twin', [V('nv_dog', 50, 900, {})]); return xs(r, 'sum').length === 6 && r.w === 0; }, 'распадается надвое, осколки — ещё раз (2 + 4)');
  T('b_wolf', () => { const g = dog(), r = bf('b_wolf', two(), [g]); return some(r, (e) => e.e === 'beast' && e.u === g.u); }, 'обращается сама и обращает всех своих');
  T('b_moon', () => { const a = two(), g = dog(), r = bf('b_moon', a, [g]); return xs(r, 'beast').length === 4; }, 'все на поле — звери');
  T('b_shadow', () => { const r = bf('b_shadow', two()); return some(r, (e) => e.e === 'kw' && e.u === r.B.u && e.k === 'stealth' && e.v); }, 'после атаки снова в Скрытности');
  T('b_thief', () => { const r = bf('b_thief', two()); return xs(r, 'steal').length === 2; }, 'крадёт у каждого врага');
  T('b_count', () => { const more = (g) => { const r = bf('b_count', [V('nv_dog', 60, 900, {})], g, { hp: 20 }); return xs(r, 'sum').filter((e) => e.m.id === 'b_count').length; }; return more([V('nv_dog', 1, 500, {})]) >= 1 && more([]) === 0; }, 'возвращается, пока жива свита, один — нет');
  T('b_lady', () => { const g = dog(), r = bf('b_lady', two(), [g]); return some(r, (e) => e.e === 'heal' && e.u === g.u && e.lc) && some(r, (e) => e.e === 'buf' && e.u === r.B.u && e.atk === 15); }, 'Вампиризм у всех, атака растёт на половину лечения');
  T('b_king', () => { const g = V('nv_dog', 1, 200, {}), r = bf('b_king', two(), [g]), k = r.log.findIndex((e) => e.e === 'hit' && e.u === r.B.u); return some(r, (e) => e.e === 'kw' && e.u === g.u && e.k === 'taunt') && k < 0 && bf('b_king', two()).log.some((e) => e.e === 'hit' && e.d === 5); }, 'неуязвим, пока жива стража');
  T('b_queen', () => { const r = bf('b_queen', two(), [V('nv_dog', 4, 9, {})]); return some(r, (e) => e.e === 'sum' && e.m.id === 'tk_shade' && e.m.atk === 2 && e.m.hp === 5); }, 'на месте павшего — Тень с половиной чисел');
  T('b_echo', () => { const r = bf('b_echo', two()); return J(xs(r, 'sum').slice(0, 2).map((e) => [e.m.atk, e.m.hp]).sort()) === J([[2, 10], [3, 15]]); }, 'копии всех врагов с половиной чисел');
  ok(E.BOSS_LIST.every((b) => seen[b.id]), 'Проверен каждый босс: ' + E.BOSS_LIST.filter((b) => !seen[b.id]).map((b) => b.id));
  // Яд, превращение и мгновенное уничтожение босса не убивают: минус четверть полного здоровья
  { const r = bf('b_golem', [V('nv_dog', 1, 900, { poison: 1 })], [], { kw: {}, hp: 400, atk: 0 }), h = xs(r, 'hit').filter((e) => e.u === r.B.u); ok(h.length > 2 && !h.some((e) => e.poison) && r.w === 0 && h.some((e) => e.d === 100), 'Яд отнимает у босса четверть здоровья, а не всё'); }
  ok(E.BOSS_LIST.every((b) => CARD[b.id].token && !POOL_IDS.includes(b.id)), 'Боссов не бывает в таверне и Раскопках');

  // сокровища боссов: в бою
  const loot = (id, a, b, more) => runCombat(Object.assign(side(a, 3), { perk: E.perkSide({}, Object.assign({ perks: [id], board: a, hand: [] }, more || {})) }), side(b, 3), 7);
  const LT = {}, L = (id, f, what) => { LT[id] = 1; ok(f(), `Сокровище «${E.PERK[id].name}»: ${what}`); }, foe = () => [V('nv_dog', 4, 60, {})];
  L('l_twin', () => some(loot('l_twin', two(), foe()), (e) => e.e === 'sum' && e.s === 0 && e.m.atk === 3 && e.m.hp === 20), 'копия крайнего левого');
  L('l_king', () => { const a = two(); return some(loot('l_king', a, foe()), (e) => e.e === 'buf' && e.u === a[0].u && e.atk === 8 && e.hp === 50); }, 'числа соседа');
  L('l_shield', () => { const r = loot('l_shield', two(), foe()); return r.log[0].b[0].every((x) => x.kw.shield) || xs(r, 'kw').filter((e) => e.k === 'shield' && e.v).length === 2; }, 'Щит всем');
  L('l_blood', () => xs(loot('l_blood', two(), foe()), 'kw').filter((e) => e.k === 'leech' && e.v).length === 2, 'Вампиризм всем');
  L('l_moon', () => xs(loot('l_moon', two(), foe()), 'beast').length === 2, 'все — звери');
  L('l_storm', () => xs(loot('l_storm', two(), foe()), 'hit')[0].d === 9, '3 урона за уровень таверны');
  L('l_phoenix', () => xs(loot('l_phoenix', [V('nv_dog', 1, 1, {}), V('nv_dog', 2, 7, {}), V('nv_dog', 3, 8, {})], [V('nv_dog', 50, 900, {})]), 'sum').map((e) => e.m.hp).sort().join() === '7,8', 'двое сильнейших возвращаются');
  L('l_first', () => { const a = [V('nv_dog', 3, 20, {})], r = loot('l_first', a, foe()), i = r.log.findIndex((e) => e.e === 'att' && e.u === a[0].u); return !some({ log: r.log.slice(i, i + 3) }, (e) => e.e === 'hit' && e.u === a[0].u); }, 'первая атака без ответа');
  // сокровища: в таверне
  const tav = (perk, f) => { const G = E.trekNew({ squad: 'no', lv: 1, seed: 4711 }), P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0], pw: 0 }); P.perks = perk ? [perk] : []; act(G, 0, { t: 'trek', a: 'land', i: 0 }); if (f) f(G, P); act(G, 0, { t: 'trek', a: 'go', i: 0 }); return [G, P]; };
  const base = tav('')[1];
  L('l_echo', () => { const p = E.perkSide({}, { perks: ['l_echo'], board: [], hand: [] }); return p.dr === 1 && p.soc === 1 && E.perkN({ perks: ['l_echo'] }, 'g_cry') === 1; }, 'Кличи, Посмертия и «В начале боя» ещё раз');
  L('l_stone', () => { const [G, P] = tav('l_stone'), x = P.board[0], a = x.atk; E.recruitCtx(G, P).buff(x, 1, 1); return x.atk === a + 2; }, 'усиление на 1 больше');
  L('l_cheap', () => { const [G, P] = tav('l_cheap'); return E.buyCost(P, P.shop.find((x) => !x.sp), G) === E.buyCost(base, P.shop.find((x) => !x.sp), G) - 1; }, 'существа на 1 дешевле');
  L('l_mint', () => tav('l_mint')[1].gold === base.gold + 5, 'ещё 5 золотых');
  L('l_bell', () => !!tav('l_bell')[1].disc, 'Раскопки в начале хода');
  L('l_vein', () => { const f = (r) => tav('l_vein', (G) => { G.round = r; })[1].board.filter((x) => x.g).length; return f(1) === 1 && f(2) === 0; }, 'золотое — через ход');
  L('l_books', () => { const h = tav('l_books')[1].hand; return h.length === 3 && h.some((x) => CARD[x.id] && CARD[x.id].item) && h.some((x) => CARD[x.id] && CARD[x.id].scroll); }, 'вещь, свиток и заклинание');
  L('l_fire', () => { const [G, P] = tav('l_fire'), s = P.board.map((x) => x.atk); P.ready = true; resolveRound(G); return P.board.every((x, i) => x.atk > s[i]); }, 'рост в конце хода');
  L('l_life', () => { const [G, P] = tav('l_life'); P.hp = 1; P.armor = 0; P.board = []; P.ready = true; resolveRound(G); return P.hp === 15 && P.alive !== false && G.phase === 'trek' && (() => { const H = tav('')[0], Q = H.players[0]; Q.hp = 1; Q.armor = 0; Q.board = []; Q.ready = true; resolveRound(H); return H.phase === 'over' && !H.trek.win; })(); }, 'герой остаётся с 15 здоровья; без него поход окончен');
  ok(E.LOOT_LIST.every((x) => LT[x.id]), 'Проверено каждое сокровище: ' + E.LOOT_LIST.filter((x) => !LT[x.id]).map((x) => x.id));

  // карты: из каждого узла есть дорога, в каждый можно попасть, развилок много
  { let bad = 0, fork = 0, n = 0; const r = E.rngFrom({ s: 4747 }, 's'), kinds = new Set();
    for (let i = 0; i < 400; i++) { const t = Object.keys(E.TREK_LANDS)[i % 11], M = E.trekMap(r, t);
      if (M.length !== 6 || M[5][0].k !== 'boss' || CARD[M[5][0].b].tribe !== t) bad++;
      M.forEach((row, k) => { if (k < 5 && row.length < 2) bad++; row.forEach((x, j) => { kinds.add(x.k); if (k < 5) { n++; if (!x.to.length || x.to.some((q) => !M[k + 1][q])) bad++; if (x.to.length > 1) fork++; } if (k && !M[k - 1].some((y) => y.to.includes(j))) bad++; }); }); }
    eq(bad, 0, 'Карты глав: каждый узел достижим, из каждого есть дорога, босс — из этой земли'); ok(fork / n > 0.4 && kinds.size === 7, `Развилок хватает (${Math.round(100 * fork / n)} %), виды узлов: ${kinds.size}`); }
  // подарки: каждый вид во всех событиях, у торговца и в наградах выдаётся и подписан; номера карт настоящие
  { const [G0] = tav(''); G0.phase = 'trek'; let bad = [], evs = 0, gifts = 0; const used = new Set();
    for (const id of Object.keys(E.TREK_EV)) for (let s = 0; s < 6; s++) { const G = E.clone(G0), P = G.players[0]; G.round = 1 + s * 3; P.tier = 1 + s; G.rs = s; const o = E.TREK_EV[id].opts(E.trekZ(G)); evs++; if (o.length < 2) bad.push(id);
      for (const [nm, ...g] of o) { if (!nm || !g.length) bad.push(id); const H = E.clone(G), q = H.players[0], was = J([H.trek.coins, q]); for (const x of g) { gifts++; used.add(x.k); if (!E.giftText(x) || /undefined|null|NaN/.test(E.giftText(x))) bad.push(id + ' ' + x.k); E.trekGive(H, x); } if (J([H.trek.coins, q]) === was) bad.push(id + ' ничего: ' + nm); } }
    for (let s = 0; s < 40; s++) { const G = E.clone(G0); G.round = 1 + (s % 18); G.players[0].tier = 1 + (s % 6); for (const x of E.trekPrize(G, s % 2 ? 'fight' : 'chest').concat(E.trekShop(G))) for (const y of x.g) { used.add(y.k); if (/undefined|null|NaN/.test(E.giftText(y))) bad.push('награда ' + y.k); E.trekGive(E.clone(G), y); } const l = E.trekPrize(G, 'fight'); if (l.length !== 3 || new Set(l.map(J)).size !== 3) bad.push('награды одинаковые'); if (E.trekPrize(E.clone(G), 'elite').length !== 3) bad.push('капитан'); }
    ok(!bad.length, `События (${evs}), награды и торговец: всё настоящее и подписано (${gifts}) ${[...new Set(bad)].slice(0, 6).join('; ')}`); ok(Object.keys(E.GIFTS).every((k) => used.has(k)), 'Каждый вид подарка встречается: ' + Object.keys(E.GIFTS).filter((k) => !used.has(k))); }
  // правила: чужие и поздние действия не проходят
  { const [G, P] = tav(''); eq([act(G, 0, { t: 'trek', a: 'go', i: 0 }).ok, act(G, 0, { t: 'trek', a: 'take', i: 0 }).ok], [false, false], 'В таверне по карте не ходят'); P.board = []; P.hp = 30; P.armor = 0; P.ready = true; const n0 = G.trek.at; resolveRound(G);
    ok(G.phase === 'trek' && G.trek.st === 'map' && G.trek.n.l === 1 && J(G.trek.at) === J(n0) && P.hp < 30, 'Проиграли бой — без награды, но дорога дальше есть'); ok(!act(G, 0, { t: 'trek', a: 'take', i: 0 }).ok && !act(G, 0, { t: 'trek', a: 'go', i: 99 }).ok, 'Награды за поражение нет, несуществующей тропы — тоже');
    // босс не пропускает
    const T = G.trek; T.at = [4, 0]; T.map[4][0].to = [0]; const bossN = T.map[5][0]; bossN.foe = E.trekFoe(G, bossN, []); act(G, 0, { t: 'trek', a: 'go', i: 0 }); P.board = []; P.hp = 60; P.ready = true; resolveRound(G);
    ok(T.st === 'map' && J(E.trekNext(G)) === '[5,[0]]' && !T.boss.length, 'Босс не побеждён — к нему можно вернуться'); }
  // целые походы: каждым отрядом, на всех трудностях
  { let bad = [], win = 0, n = 0, big = 0, news = 0; const sq = Object.keys(E.TREK_SQUADS);
    for (let i = 0; i < 40; i++) { const o = { squad: sq[i % sq.length], lv: 1 + (i % 5), seed: 47000 + i }; let G, st = 0;
      try { G = E.trekBot(Object.assign({ each: (x) => { st++; const P = x.players[0]; if (P.gold < 0 || P.board.length > E.boardMax(P) || P.hand.length > RULES.maxHand || (P.hp <= 0 && x.phase !== 'over') || x.trek.coins < 0) bad.push(o.squad + ' ход ' + x.round); if (x.phase !== 'recruit' && st % 3 === 0) big = Math.max(big, require('zlib').deflateSync(J(x)).length * 4 / 3); } }, o)); } catch (e) { bad.push(o.squad + o.lv + ': ' + e.message); continue; }
      n++; win += G.trek.win ? 1 : 0; const T = G.trek; if (G.phase !== 'over') bad.push(o.squad + ' не кончился'); if (T.win && (T.boss.length !== 4 || !E.BOSS[T.boss[3]] || CARD[T.boss[3]].tribe !== 'ne')) bad.push('боссы'); if (new Set(T.seen).size !== T.seen.length) bad.push('события повторились'); if (new Set(T.been).size !== T.been.length) bad.push('земли повторились');
      if (i < 4 && J(E.trekBot(o)) !== J(G)) bad.push('не повторяется по зерну'); }
    eq(bad, [], `Походы (${n}, пройдено ${win}): доходят до конца, повторяются по зерну`); ok(win > 8 && win < 38, `Поход не даётся даром и не безнадёжен (${win} из ${n})`); ok(big < 14000, `Поход в облаке — до ${Math.round(big)} знаков из 40 000`); }
  // прогресс двух устройств
  { const a = { boss: ['b_hag'], best: { no: 2 }, hist: [{ g: 1, t: 10 }] }, b = { boss: ['b_frost', 'b_hag'], best: { no: 1, cn: 3 }, hist: [{ g: 1, t: 10 }, { g: 2, t: 5 }] }, u = E.mergeTrekp(a, b);
    eq(u, { boss: ['b_frost', 'b_hag'], best: { cn: 3, no: 2 }, hist: [{ g: 2, t: 5 }, { g: 1, t: 10 }] }, 'Прогресс Похода с двух устройств складывается'); ok(J(E.mergeTrekp(b, a)) === J(u) && J(E.mergeTrekp(u, a)) === J(u) && E.mergeTrekp(null, { x: 1 }) === null && J(E.mergeTrekp(a, null)) === J(a), 'Порядок и повтор не важны, испорченное не берём');
    const g = (seed, mt, over) => ({ seed, mt, round: 3, trek: {}, phase: over ? 'over' : 'trek' }); eq([E.mergeTrek(g(1, 5), g(2, 9)).seed, E.mergeTrek(g(1, 5), g(2, 9, 1)).seed, E.mergeTrek(g(1, 5), g(2, 9), [[2, 1]]).seed, E.mergeTrek(null, g(1, 5), [[1, 1]])], [2, 1, 1, null], 'Остаётся поход, в котором ходили последним; законченный не возвращается'); }
}
BOTS.then((R) => {
  if (!N) { console.log(fails ? `\nНе прошли: ${fails} (прошли ${passed})` : `\nВсё прошло: ${passed} проверок (без партий ботов)`); process.exit(fails ? 1 : 0); }
  console.log('Партии ботами:');
  for (const k in R) for (const t of R[k].msgs) console.log('  ' + k + ': ' + t);
  eq(R.plain.bad, 0, `${N} партий: золото ≥ 0, мест на столе ≤ 7, рука ≤ 10, пул сходится, номера существ не повторяются, места 1…8`);
  eq(R.mods.bad, 0, `${R.mods.n} партий со всеми переключателями: без ошибок, пул сходится, партия заканчивается`);
  eq(R.same.bad, 0, 'Партия с тем же зерном идёт одинаково, с модулем тоже');
  const m = R.mods, S = R.smart, av = S.pl.map((x, i) => x / S.cnt[i]);
  ok(m.grow > m.n * 6 && m.guests >= m.n * 3, `Рост героя и гости у ботов: ${m.grow} улучшений, ${m.guests} гостей`);
  console.log(`  Подвигов взято ${m.quests}, выполнено ${m.done} (${Math.round(100 * m.done / Math.max(1, m.quests))}%); Даров у игроков ${m.boons}, улучшений силы ${m.grow}, гостей ${m.guests}`);
  // сильные боты (30b-smart): играют сильнее средних, ходят по правилам, бой без журнала считает то же самое
  eq(S.bad, 0, 'Партии ботов разного умения: без ошибок');
  eq(S.stuck, 0, 'Сильный бот заканчивает ход: всё выбрано, стол не пуст');
  eq(S.quiet, 0, 'Бой без журнала: тот же победитель, урон, рост навсегда, Кладбище, золото и здоровье');
  ok(av[1] < av[2] - 0.8 && av[0] < av[2] - 0.8, `Сильные боты заметно сильнее средних: места ${av.map((x) => x.toFixed(2)).join(' / ')} (умение 0,95 / 0,75 / 0,45)`);
  console.log(`  среднее место по умению 0,95 / 0,75 / 0,45: ${av.map((x) => x.toFixed(2)).join(' / ')} (${S.n} партий)`);
  const pct = (o) => Object.keys(o).sort((x, y) => o[y] - o[x]).map((k) => `${k} ${Math.round((100 * o[k]) / N)}%`).join(', '), P = R.plain, by = (o, f) => pct(Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v])));
  console.log(`  ходов в партии: в среднем ${(P.rounds / N).toFixed(1)}, самое большее ${P.maxR}`);
  console.log('  победы по уровню бота: ' + by(P.won, (k) => E.BOT_LEVELS[k]));
  console.log('  победы по фракции: ' + by(P.tribes, (k) => (E.TRIBES[k] || { name: 'последние двое погибли в ничьей' }).name));
  console.log('  победы по герою: ' + by(P.heroes, (k) => HERO[k].name));
  console.log(fails ? `\nНе прошли: ${fails} (прошли ${passed})` : `\nВсё прошло: ${passed} проверок`);
  process.exit(fails ? 1 : 0);
}).catch((e) => { console.log(e); process.exit(1); });
