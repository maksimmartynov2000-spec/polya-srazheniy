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
const { STORM_HITS } = E;
// i-е число {…} из текста карты: проверки сверяют поведение с тем, что карта обещает
const TX = (id, i) => +[...CARD[id].text.matchAll(/\{(\d+)\}/g)][i || 0][1];

// Учебные карты: простые существа только для тестов (в игре их нет), чтобы проверки правил не зависели от списка карт
const FIX = [
  { id: 't_guard', name: 'Учебный страж', tribe: 'gr', tier: 1, atk: 2, hp: 3, kw: ['taunt'], text: '' },
  { id: 't_cry', name: 'Учебный клич', tribe: 'gr', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> другое случайное ваше существо получает +{1}/+{1}.',
    fx: { play(R, m, n) { const t = R.rand(R.others(m)); if (t) R.buff(t, n, n); } } },
  { id: 't_undead', name: 'Учебный мертвец', tribe: 'no', tier: 1, atk: 2, hp: 3, text: '<b>Посмертие:</b> призывает Призрачного воина {2}/{2}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_skel', n > 1); } } },
  { id: 't_bun', name: 'Учебный росток', tribe: 'sl', tier: 1, atk: 1, hp: 1, text: '<b>В конце хода:</b> получает +{1}/+{1}.', fx: { eot(R, m, n) { R.buff(m, n, n); } } },
  { id: 't_dawn', name: 'Учебный казначей', tribe: 'gr', tier: 1, atk: 1, hp: 2, text: '<b>В начале хода:</b> вы получаете {1} золотой.', fx: { sot(R, m, n) { R.gold(n); } } },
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
const fight = (a, b, seed, ta, tb, ha, hb) => runCombat(side(a, ta, ha), side(b, tb, hb), seed == null ? 1 : seed);
const ev = (res, e) => res.log.filter((x) => x.e === e);
// Оборотни, Гильдия, Гномы и все существа 7-го уровня (файл 06f-data7) — их проверки ниже, отдельным разделом
const NEWC = E.CARD_LIST.filter((c) => !c.token && (['in', 'me', 'cn'].includes(c.tribe) || c.tier === 7));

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
  const a = m('eg_ushabti', { atk: 1, hp: 1 });
  const r = fight([a], [m('t_guard', { atk: 5, hp: 1, kw: {} })], 2);
  eq(r.w, 0, 'Щит поглощает удар 5, существо с 1 здоровьем побеждает');
  ok(ev(r, 'kw').some((e) => e.u === a.u && e.k === 'shield' && e.v === 0), 'Щит исчезает после удара');
}
{
  const r = fight([m('gr_medusa', { hp: 30 })], [m('t_guard', { atk: 1, hp: 100, kw: {} })]);
  eq(r.w, 0, 'Яд убивает существо со 100 здоровьем');
}
{
  const a = m('eg_ushabti', { atk: 1, hp: 3 });
  const r = fight([m('gr_medusa', { hp: 30 })], [a]);
  eq(r.w, 0, 'Яд против Щита: Щит снимается, второй удар добивает');
  ok(ev(r, 'att').length >= 2, 'Яд против Щита: понадобилось две атаки');
}
{
  const r = fight([m('eg_scarab', { atk: 2, hp: 3 })], [m('t_guard', { atk: 3, hp: 3, kw: {} })], 5);
  const s = ev(r, 'sum')[0];
  ok(s && s.reborn && s.m.hp === 1 && s.m.atk === CARD.eg_scarab.atk && !s.m.kw.reborn, 'Возрождение: возвращается с 1 здоровьем, базовой атакой и без Возрождения');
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
  const r = fight([m('jp_nekomata', { atk: 1, hp: 1 }), m('no_norns', { atk: 0, hp: 99 })], [m('t_guard', { atk: 9, hp: 99, kw: {} })], 1);
  eq(ev(r, 'sum').filter((s) => s.m.id === 'tk_hito').length >= 4, true, 'Пряхи судьбы: Посмертие Груды костей сработало дважды (4 Скелета)');
}
{
  const many = [m('jp_nue', { atk: 1, hp: 1 })];
  for (let i = 0; i < 6; i++) many.push(m('t_guard', { atk: 0, hp: 99, kw: {} }));
  const r = fight(many, [m('t_guard', { atk: 99, hp: 999, kw: { taunt: 1 } })], 1);
  ok(ev(r, 'sum').length <= 1, 'Призыв не выходит за 7 существ на столе');
}
{
  const h = m('gr_hydra');
  const r = fight([h], [m('t_guard', { atk: 1, hp: 100, kw: {} })], 1);
  ok(ev(r, 'sum').some((s) => s.m.id === 'tk_head' && s.m.atk === 3), 'Гидра: получив урон, призывает Голову 3/3');
  const rg = fight([m('gr_hydra', { g: 1 })], [m('t_guard', { atk: 1, hp: 100, kw: {} })], 1);
  const rgs = ev(rg, 'sum').filter((s) => s.m.id === 'tk_head');
  ok(rgs.length >= 2 && rgs.every((s) => s.m.atk === 3 && !s.m.g), 'Золотой Комендант: Ополченец 3/3 призывается ещё раз');
}
{
  const r = fight([m('gr_centaur', { atk: 0 })], [m('t_guard', { atk: 0, hp: 2, kw: {} })], 1);
  eq(r.w, 0, 'Кентавр: в начале боя 2 урона убивают существо с 2 здоровьем');
  const r2 = fight([m('gr_cyclops', { atk: 0 })], [m('t_guard', { atk: 0, hp: 4, kw: {} })], 1);
  eq(r2.w, 0, 'Циклоп: в начале боя 4 урона');
}
{
  const t = m('eg_ushabti', { atk: 0, hp: 99 });
  const r = fight([m('eg_apep', { atk: 0, hp: 99 })], [t], 1);
  ok(ev(r, 'kw').some((e) => e.u === t.u && e.k === 'shield' && e.v === 0), 'Апоп: снимает Щит в начале боя');
  const t2 = m('eg_scarab', { atk: 0, hp: 99 });
  const r2 = fight([m('eg_apep', { atk: 0, hp: 99, g: 1 })], [t2], 1);
  ok(ev(r2, 'kw').some((e) => e.u === t2.u && e.k === 'reborn' && e.v === 0), 'Золотой Апоп: снимает и Возрождение');
}
{
  const c = m('eg_cat');
  const r = fight([m('eg_ushabti', { atk: 1, hp: 50 }), c], [m('t_guard', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r, 'buf').some((b) => b.u === c.u && b.atk === CARD.eg_cat.atk + TX('eg_cat') && b.hp === CARD.eg_cat.hp + TX('eg_cat', 1)), 'Кошка Бастет: союзник потерял Щит → прибавка из текста');
  const r3 = fight([m('eg_ushabti', { atk: 0, hp: 50 }), m('eg_uraeus', { atk: 0, hp: 50 })], [m('t_guard', { atk: 1, hp: 2, kw: {} })], 1);
  eq(r3.w, 0, 'Урей: союзник потерял Щит → 2 урона врагу');
}
{
  const r6 = fight([m('eg_jackal', { atk: 1, hp: 1 }), m('t_guard', { atk: 0, hp: 50, kw: {} })], [m('t_guard', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r6, 'kw').some((e) => e.k === 'reborn' && e.v === 1), 'Шакал Анубиса: Посмертие даёт Возрождение');
}
{
  const r = fight([m('eg_bennu', { atk: 1, hp: 1, kw: { reborn: 1 } })], [m('t_guard', { atk: 2, hp: 50, kw: {} })], 1);
  ok(ev(r, 'sum').some((s) => s.reborn && s.m.kw.shield), 'Бенну: возрождается со Щитом');
  const r2 = fight([m('dd_fallen', { atk: 1, hp: 3, kw: { reborn: 1 } })], [m('t_guard', { atk: 5, hp: 50, kw: {} })], 1);
  ok(ev(r2, 'sum').some((s) => s.reborn && s.m.hp === CARD.dd_fallen.hp), 'Падший паладин: возрождается с полным здоровьем');
}
{
  const r = fight([m('t_guard', { atk: 0, hp: 10, kw: {} })], [m('t_guard', { atk: 0, hp: 3, kw: {} })], 1, 1, 1, 'thor');
  ok(ev(r, 'hit').some((h) => h.d === 3), 'Тор: в начале боя 3 урона');
  const r2 = fight([m('t_guard', { atk: 0, hp: 10, kw: {} })], [m('t_guard', { atk: 0, hp: 3, kw: {} })], 1, 1, 1, 'isis');
  ok(ev(r2, 'kw').some((e) => e.k === 'reborn' && e.v === 1), 'Исида: в начале боя даёт Возрождение');
}
{
  const a = [m('nv_ship'), m('gr_hydra'), m('eg_bennu')], b = [m('gb_catapult'), m('nv_giant'), m('eg_colossus')];
  eq(fight(a, b, 77).log, fight(a, b, 77).log, 'Тот же бой с тем же зерном идёт одинаково');
}
{
  const a = [m('t_guard', { atk: 2, hp: 2 }), m('eg_scarab')], b = [];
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
          if ((e.e === 'att' || e.e === 'hit' || e.e === 'buf' || e.e === 'kw') && !on.has(e.u)) bad++;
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
  const cnt = (x) => (CARD[x.id].token || CARD[x.id].grown ? 0 : x.g ? 3 : 1); // взрослые из Всходов — не из пула: карта Всхода уже вернулась
  for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop, p.disc || [], (p.sleep || []).map((y) => y.m), p.board.filter((y) => y.rd).map((y) => y.rd))) {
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
  ok(act(G, 0, { t: 'sell', u }).ok && P.gold === 1 + (P.hero === 'anubis' ? 1 : 0) + (P.board.length ? 0 : 0), 'Продажа: +1 золотой');
  eq(poolTotal(G), pool0(G), 'Пул: ни одно существо не потерялось');
}
{
  const { G, P } = solo(12);
  P.hero = 'hercules';
  eq(E.upCost(P), 5, 'Улучшение до 2-го уровня в первый ход — 5');
  act(G, 0, { t: 'ready' }); resolveRound(G);
  eq([E.upCost(P), P.gold], [4, 4], 'Во второй ход улучшение дешевле на 1, золота 4');
  ok(act(G, 0, { t: 'up' }).ok && P.tier === 2 && P.gold === 0, 'Улучшение таверны');
  eq(E.upCost(P), 7, 'Следующее улучшение — 7');
  P.hero = 'athena';
  eq(E.upCost(P), 6, 'Афина: на 1 дешевле');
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
  const n = put('gr_nymph');
  put('t_guard');
  eq([n.atk, n.hp], [CARD.gr_nymph.atk + 1, CARD.gr_nymph.hp + 1], 'Нимфа: после розыгрыша существа Рыцарей +1/+1');
  const a = put('gr_athlete');
  eq([a.atk, a.hp], [CARD.gr_athlete.atk + 2, CARD.gr_athlete.hp + 2], 'Атлет: +1/+1 за каждое другое существо Рыцарей (2)');
  P.board = []; P.hand = [];
  const l = put('t_bun'), b = put('gr_bard');
  const h1 = put('t_guard'); P.board.splice(P.board.indexOf(h1), 1); P.board.unshift(h1);
  const s = put('t_cry');
  const total = l.atk + b.atk + h1.atk - (CARD.t_bun.atk + CARD.gr_bard.atk + CARD.t_guard.atk);
  eq(total, 2, 'Аэд: Клич Сатира срабатывает дважды (+2 атаки суммарно)');
  P.board = []; P.hand = [];
  const x1 = put('t_bun'), x2 = put('t_bun');
  const harpy = E.mkMinion(G, 'gr_harpy', 0); G.pool.gr_harpy--; P.hand.push(harpy);
  act(G, 0, { t: 'play', u: harpy.u, at: 1 });
  eq([x1.atk, x2.atk], [2, 2], 'Гарпия: соседи слева и справа +1/+1');
}
// журнал «В конце хода»: стол до + кто кого усилил; если проиграть журнал на старом столе, выйдет стол перед боем
{
  const { G, P } = solo(16);
  P.board = [E.mkMinion(G, 't_bun', 0), E.mkMinion(G, 'jp_zashiki', 0), E.mkMinion(G, 't_bun', 0), E.mkMinion(G, 'gr_muse', 0), E.mkMinion(G, 't_guard', 0)];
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
  const pg = E.mkMinion(G, 'gr_pegasus', 0); G.pool.gr_pegasus--; P.hand = [pg];
  act(G, 0, { t: 'play', u: pg.u });
  const L = viewFor(G, 0).me.fxl;
  ok(L.length === 2 && L.every((x) => x.s === pg.u && x.k === 'buff') && L[0].t !== L[1].t, 'Боевой клич: в журнале лучи от выставленного существа к каждому усиленному');
  act(G, 0, { t: 'move', u: pg.u, at: 0 });
  eq(viewFor(G, 0).me.fxl, [], 'Журнал эффектов очищается следующим действием');
}
{
  const { G, P } = solo(18);
  P.hero = 'anubis'; P.board = [E.mkMinion(G, 't_guard', 0), E.mkMinion(G, 't_guard', 0)]; G.pool.t_guard -= 2;
  const g0 = P.gold;
  act(G, 0, { t: 'sell', u: P.board[0].u }); act(G, 0, { t: 'sell', u: P.board[0].u });
  eq(P.gold - g0, 4, 'Анубис: каждая продажа приносит ещё 1 золотой');
  P.hero = 'odin'; P.freeRef = 1; P.gold = 1;
  ok(act(G, 0, { t: 'roll' }).ok && P.gold === 1, 'Один: первое обновление бесплатно');
  ok(act(G, 0, { t: 'roll' }).ok && P.gold === 0, 'Один: второе — за 1');
}
{
  const { G, P } = solo(19);
  P.gold = 10; P.board = [E.mkMinion(G, 't_guard', 0)]; G.pool.t_guard--;
  P.hero = 'anubis'; P.pw = 1; act(G, 0, { t: 'power' });
  ok(P.board[0].kw.reborn && P.gold === 10 - HERO.anubis.power2.cost, 'Анубис: Возрождение за золото');
  ok(!act(G, 0, { t: 'power' }).ok, 'Сила героя — раз в ход');
  P.pw = 0;
  P.used = false; P.hero = 'babayaga'; const h0 = P.hand.length; act(G, 0, { t: 'power' });
  ok(P.hand.length === h0 + 1 && CARD[P.hand[P.hand.length - 1].id].tier === P.tier, 'Баба-Яга: существо уровня таверны в руку');
  eq(poolTotal(G), pool0(G), 'Пул после сил героев сходится');
}
{
  const { G, P } = solo(20);
  P.hero = 'veles';
  act(G, 0, { t: 'ready' }); resolveRound(G);
  P.board = [E.mkMinion(G, 'na_groom', 0), E.mkMinion(G, 'na_groom', 0)]; P.gold = 40; let all = 0;
  for (let i = 0; i < 20; i++) { act(G, 0, { t: 'roll' }); all += P.shop.some((x) => !x.sp && E.isTribe(x, 'na')); }
  eq(all, 20, 'Тандор: в каждой новой витрине — существо главной фракции');
}
{
  const { G, P } = solo(21);
  P.gold = 100; P.board = []; P.hand = [];
  P.board.push(E.mkMinion(G, 't_guard', 0)); G.pool.t_guard--;
  const pr = E.mkMinion(G, 'eg_priest', 0); G.pool.eg_priest--; P.hand.push(pr); act(G, 0, { t: 'play', u: pr.u });
  ok(P.board.filter((x) => x.kw.shield).length === 1, 'Жрец Ра: Щит союзнику');
  const ti = E.mkMinion(G, 'gr_titan', 0); G.pool.gr_titan--; P.hand.push(ti); act(G, 0, { t: 'play', u: ti.u });
  ok(pr.atk === CARD.eg_priest.atk + 3, 'Король-воитель: другие существа +3/+3');
  P.board = P.board.slice(0, 6);
  for (const x of P.board) x.flag = 1;
  ok(poolTotal(G) <= pool0(G), 'Пул не растёт');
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

console.log('Новые фракции и механики:');
// --- бой: призыв ---
{
  const k = m('jp_kappa'), t = m('jp_tanuki');
  const r = fight([k, t], [m('t_guard', { atk: 0, hp: 99, kw: {} })], 3);
  ok(ev(r, 'sum').some((e) => e.m.id === 'tk_hito'), 'Каппа: в начале боя призывает Скелет');
  ok(ev(r, 'buf').some((e) => e.u === t.u && e.atk === CARD.jp_tanuki.atk + 1 && e.hp === CARD.jp_tanuki.hp + 1), 'Тануки: растёт, когда призывают существо');
}
{
  const k = m('jp_kappa'), tg = m('jp_tengu'), rj = m('jp_raiju'), kr = m('jp_kirin');
  const foe = m('t_guard', { atk: 0, hp: 99, kw: {} });
  const r = fight([k, tg, rj, kr], [foe], 4);
  const tok = ev(r, 'sum').find((e) => e.m.id === 'tk_hito');
  ok(tok && ev(r, 'buf').some((e) => e.u === tok.m.u && e.atk >= 3), 'Тэнгу: призванное существо получает +2/+2');
  ok(ev(r, 'zap').some((e) => e.f === rj.u && e.t === foe.u), 'Райдзю: призыв — 3 урона противнику');
  ok(ev(r, 'buf').some((e) => e.u === k.u && e.atk === CARD.jp_kappa.atk + 1), 'Кирин: призыв — ваши существа +1/+1');
}
{
  const t = m('jp_tanuki');
  const r = fight([m('eg_scarab'), t], [m('t_guard', { atk: 9, hp: 99, kw: {} })], 5);
  ok(!ev(r, 'buf').some((e) => e.u === t.u), 'Возрождение — не призыв: Тануки не растёт');
}
{
  const r1 = fight([m('jp_nekomata', { atk: 1, hp: 1 })], [m('t_guard', { atk: 5, hp: 99, kw: {} })], 6);
  eq(ev(r1, 'sum').filter((e) => e.m.id === 'tk_hito').length, 2, 'Нэкомата: Посмертие — два Скелета');
  const r2 = fight([m('jp_nue', { atk: 1, hp: 1 })], [m('t_guard', { atk: 5, hp: 99, kw: {} })], 6);
  eq(ev(r2, 'sum').filter((e) => e.m.id === 'tk_hito').length, 3, 'Нуэ: Посмертие — три Скелета');
  const r3 = fight([m('jp_orochi', { atk: 1, hp: 1 })], [m('t_guard', { atk: 5, hp: 99, kw: {} })], 6);
  eq(ev(r3, 'sum').filter((e) => e.m.id === 'tk_orochi').length, 3, 'Ороти: Посмертие — три Головы');
  const r5 = fight([m('jp_kitsune', { hp: 20 })], [m('t_guard', { atk: 1, hp: 99, kw: {} })], 6);
  ok(ev(r5, 'sum').some((e) => e.m.id === 'tk_hito'), 'Кицунэ: получив урон, призывает Скелет');
}
// --- бой: Ковен, нейтральные, герои ---
{
  const l = m('eg_ushabti', { atk: 4, hp: 5 }), x = m('az_xolotl');
  const r = fight([l, x], [m('t_guard', { atk: 0, hp: 99, kw: {} })], 7);
  ok(ev(r, 'die').some((e) => e.u === l.u), 'Шолотль: уничтожает существо слева (Щит не спасает)');
  ok(ev(r, 'buf').some((e) => e.u === x.u && e.atk === CARD.az_xolotl.atk + 4 && e.hp === CARD.az_xolotl.hp + 5), 'Шолотль: получает его атаку и здоровье');
  const d = m('t_undead'), x2 = m('az_xolotl');
  const r2 = fight([d, x2], [m('t_guard', { atk: 0, hp: 99, kw: {} })], 7);
  ok(ev(r2, 'sum').some((e) => e.m.id === 'tk_skel'), 'Шолотль: Посмертие уничтоженного срабатывает');
  const a = m('t_guard', { atk: 1, hp: 1, kw: {} }), b = m('t_guard', { atk: 1, hp: 1, kw: {} }), tz = m('az_tezcat');
  const r3 = fight([a, tz, b], [m('t_guard', { atk: 0, hp: 99, kw: {} })], 7);
  ok(ev(r3, 'die').some((e) => e.u === a.u) && ev(r3, 'buf').some((e) => e.u === b.u && e.atk === 1 + TX('az_tezcat')), 'Тескатлипока: уничтожает левого, остальным прибавка');
}
{
  const me = m('t_guard', { atk: 1, hp: 1, kw: {} });
  const r2 = fight([me, m('t_guard', { atk: 1, hp: 1, kw: {} })], [m('t_guard', { atk: 1, hp: 99, kw: {} })], 8, 4, 1, 'izanami');
  const iz = ev(r2, 'sum').filter((e) => e.m.id === 'tk_hito');
  ok(iz.length === 1 && ev(r2, 'buf').some((e) => e.u === iz[0].m.u && e.atk === 4 && e.hp === 4), 'Идзанами: первое погибшее — Скелет 4/4 при таверне 4 (один раз)');
}
{
  const t = m('t_guard', { atk: 1, hp: 99, kw: {} });
  const r = fight([m('ne_manticore'), t], [m('t_guard', { atk: 0, hp: 99, kw: {} })], 9);
  ok(ev(r, 'kw').some((e) => e.k === 'poison' && e.v === 1), 'Мантикора: в начале боя Яд союзнику');
  const r2 = fight([m('ne_kraken')], [m('t_guard', { atk: 0, hp: 99, kw: {} })], 9);
  eq(ev(r2, 'zap').length, 2, 'Кракен: два удара в начале боя');
  const r3 = fight([m('ne_dragon', { atk: 1, hp: 1 })], [m('t_guard', { atk: 3, hp: 99, kw: {} }), m('t_guard', { atk: 3, hp: 99, kw: {} })], 9);
  ok(ev(r3, 'hit').filter((e) => e.d === 2).length === 2, 'Дракон: Посмертие — 2 урона всем существам противника');
}
// --- таверна ---
function put(G, P, id, g, where) { const x = E.mkMinion(G, id, g); if (!CARD[id].token) G.pool[id] -= g ? 3 : 1; (where || P.board).push(x); return x; }
// партия со всеми двадцатью фракциями
function soloT(seed, hero) {
  const G = newGame({ seed, players: NAMES8(), tribes: E.TRIBE_IDS.slice() });
  const P = G.players[0];
  P.heroOpts[0] = 'freya'; act(G, 0, { t: 'hero', id: 'freya' });
  if (hero) P.hero = hero;
  P.gold = 30; P.shop = P.shop.filter((x) => !x.sp);
  return { G, P };
}
{
  const G = newGame({ seed: 31, players: NAMES8() });
  ok(G.v === E.GAME_V && E.TRIBE_IDS.length === 20 && G.tribes.length === 5 && new Set(G.tribes).size === 5, 'Новая партия: пять фракций из двадцати');
  ok(POOL_IDS.every((id) => (E.tribesOf(CARD[id]).some((t) => t === 'ne' || G.tribes.includes(t)) ? G.pool[id] > 0 : !(id in G.pool))), 'Пул: только пять фракций партии (двойное — если есть хоть одна из двух) и Наёмники');
  const seen = new Set();
  for (let s = 0; s < 60; s++) seen.add(newGame({ seed: 100 + s, players: NAMES8() }).tribes.join());
  ok(seen.size >= 6, 'Состав фракций меняется от партии к партии');
}
{
  const { G, P } = soloT(32);
  const tn = put(G, P, 'jp_tanuki', 0), tg = put(G, P, 'jp_tengu', 0);
  const k = put(G, P, 'jp_kodama', 0, P.hand);
  act(G, 0, { t: 'play', u: k.u });
  const tok = P.board.find((x) => x.id === 'tk_hito');
  ok(tok && P.board.indexOf(tok) === P.board.indexOf(P.board.find((x) => x.id === 'jp_kodama')) + 1, 'Кодама: Скелет справа от себя');
  ok(tok && tok.atk === 1 + TX('jp_tengu') && tn.atk === CARD.jp_tanuki.atk + 1 && tg.atk === CARD.jp_tengu.atk, 'Таверна: Некромант усиливает Скелет, Упырь растёт');
  const z = put(G, P, 'jp_zashiki', 0);
  for (const p of G.players) p.ready = true;
  const n0 = P.board.length;
  resolveRound(G);
  ok(P.board.length === n0 + 1 && P.board.filter((x) => x.id === 'tk_hito').length === 2, 'Дзасики-вараси: в конце хода призывает Скелет');
  ok(P.eot && P.eot.log.some((x) => x.k === 'sum'), 'Призыв в конце хода попадает в показ «В конце хода»');
  ok(z && true, '');
  const ry = put(G, P, 'jp_ryujin', 0);
  P.board = [ry];
  for (const p of G.players) p.ready = true;
  resolveRound(G);
  ok(P.board.filter((x) => x.id === 'tk_hito').length === 3 || P.hand.some((x) => x.id === 'tk_hito' && x.g), 'Лич: в конце хода — три Скелета (или уже золотой Скелет в руке)');
}
{
  const { G, P } = soloT(33);
  P.board = []; P.hand = [];
  const low = put(G, P, 't_guard', 0);
  const eagle = put(G, P, 'az_eagle', 0);
  const nov = put(G, P, 'az_novice', 0, P.hand);
  const before = E.poolReturn ? 0 : 0;
  act(G, 0, { t: 'play', u: nov.u, at: 1 });
  ok(!P.board.includes(low) && nov.atk === CARD.az_novice.atk + low.atk && nov.hp === CARD.az_novice.hp + low.hp, 'Послушник: жертва слева, получает её атаку и здоровье');
  ok(eagle.atk === 3, 'Воин-орёл: после жертвы +1/+1');
  const pr = put(G, P, 'az_priest', 0, P.hand);
  const g0 = P.gold;
  act(G, 0, { t: 'play', u: pr.u, at: 0 });
  ok(P.gold === g0 && P.board.includes(eagle), 'Жрец Тлалока: слева никого — ни жертвы, ни золота');
  const pr2 = put(G, P, 'az_priest', 0, P.hand);
  act(G, 0, { t: 'play', u: pr2.u, at: P.board.indexOf(eagle) + 1 });
  ok(P.gold === g0 + 2 && !P.board.includes(eagle), 'Жрец Тлалока: жертва слева — +2 золотых');
  eq(poolTotal(G), pool0(G), 'Жертвы: пул сходится');
}
{
  const { G, P } = soloT(34, 'tlaloc');
  P.board = []; P.sacT = 0; P.shop = [];
  const ah = put(G, P, 'az_ahuizotl', 0), a = put(G, P, 't_guard', 0), mi = put(G, P, 'az_mictlan', 0);
  const s0 = a.atk + mi.atk;
  act(G, 0, { t: 'sell', u: ah.u });
  ok(a.atk + mi.atk === s0 + 2 + 2, 'Ауисотль: Жертва +2/+2, с Миктлантекутли — дважды'); eq(P.shop.filter((x) => x.sp).length, 1, 'Ливень в склянке: первая жертва за ход — заклинание в витрину');
  const po = put(G, P, 'az_pochteca', 0);
  act(G, 0, { t: 'sell', u: po.u });
  eq(P.bank, 2 * TX('az_pochteca'), 'Почтека с Миктлантекутли: золото дважды');
  const ja = put(G, P, 'az_jaguar', 0), az2 = put(G, P, 'az_eagle', 0), hp0 = az2.hp;
  act(G, 0, { t: 'sell', u: ja.u });
  ok(az2.hp >= hp0 + 2 + 1, 'Воин-ягуар: Жертва — существа Ковена +1/+1 (дважды)');
  const co = put(G, P, 'az_coatlicue', 0), h1 = a.hp;
  act(G, 0, { t: 'sell', u: co.u });
  ok(a.hp >= h1 + 4, 'Коатликуэ: Жертва — ваши существа +2/+2');
  for (const p of G.players) p.ready = true;
  resolveRound(G);
  ok(P.gold === RULES.goldAt(G.round) + 4 || P.gold >= RULES.goldAt(G.round) + 4, 'Золото из прошлого хода пришло');
  eq(P.bank, 0, 'Запас на следующий ход обнулился');
}
{
  const { G, P } = soloT(35);
  P.board = []; P.hand = [];
  const h = put(G, P, 't_guard', 0);
  for (const id of ['t_cry', 't_undead', 'eg_scarab', 'jp_tanuki', 'jp_kodama', 'az_eagle']) put(G, P, id, 0);
  const ta = put(G, P, 'gr_talos', 0, P.hand);
  ok(act(G, 0, { t: 'play', u: ta.u, onto: h.u }).ok, 'Слияние: можно и при полном столе');
  ok(h.atk === 2 + CARD.gr_talos.atk && h.hp === 3 + CARD.gr_talos.hp && h.kw.shield && P.board.length === 7 && !P.hand.includes(ta), 'Талос: отдаёт атаку, здоровье и Щит');
  const ei = put(G, P, 'gr_talos', 1, P.hand);
  act(G, 0, { t: 'play', u: ei.u, onto: h.u });
  ok(P.disc && P.disc.length === 3 && P.discT === 'gold', 'Слияние золотого — тоже награда: Раскопки уровнем выше');
  act(G, 0, { t: 'pick', u: P.disc[0].u });
  ok(!act(G, 0, { t: 'play', u: P.hand[0].u, onto: h.u }).ok || CARD[P.hand[0] ? P.hand[0].id : 'gr_talos'].merge, 'Обычное существо слить нельзя');
  act(G, 0, { t: 'sell', u: h.u });
  eq(poolTotal(G), pool0(G), 'Слияние: при продаже в пул возвращаются все слитые');
}
{
  // жетоны тоже собираются в тройку (с 15.12.2026), находка — как у обычной тройки
  const { G, P } = soloT(36);
  P.board = []; P.hand = [];
  const z = put(G, P, 'jp_zashiki', 0);
  const t1 = put(G, P, 'tk_hito', 0); const t2 = put(G, P, 'tk_hito', 0);
  t1.atk += 2; t1.hp += 1;
  const n0 = poolTotal(G);
  ok(act(G, 0, { t: 'ready' }).ok, 'Готов к бою');
  // в конце хода Дзасики призывает третий Скелет — в бой идут все три, тройка собирается в начале следующего хода
  resolveRound(G);
  const gt = P.hand.find((x) => x.id === 'tk_hito' && x.g);
  ok(gt && !P.board.some((x) => x.id === 'tk_hito') && P.board.includes(z), 'Три Скелета → золотой Скелет в руке');
  ok(gt && gt.atk === 2 + 2 && gt.hp === 2 + 1, 'Золотой Скелет 2/2 сохраняет усиления частей');
  eq(poolTotal(G), n0, 'Тройка жетонов не трогает пул');
  act(G, 0, { t: 'play', u: gt.u });
  ok(P.disc && P.disc.length === 3 && P.disc.every((x) => CARD[x.id].tier === Math.min(6, P.tier + 1)), 'Золотой жетон на столе → выбор существа уровнем выше');
}
{
  // тройка из призыва в таверне собирается сразу; рука полна — золотое встаёт на стол
  const { G, P } = soloT(37);
  P.board = []; P.hand = [];
  put(G, P, 'tk_hito', 0); put(G, P, 'tk_hito', 0);
  const k = put(G, P, 'jp_kodama', 0, P.hand);
  ok(act(G, 0, { t: 'play', u: k.u }).ok && P.hand.some((x) => x.id === 'tk_hito' && x.g) && !P.board.some((x) => x.id === 'tk_hito'), 'Клич Кодамы призвал третий Скелет → золотой в руке');
  P.board = P.board.filter((x) => x.id !== 'jp_kodama'); P.hand = [];
  for (let i = 0; i < 3; i++) put(G, P, 'tk_hito', 0);
  for (let i = 0; i < RULES.maxHand; i++) put(G, P, 't_cry', 1, P.hand);
  act(G, 0, { t: 'freeze' });
  ok(P.board.some((x) => x.id === 'tk_hito' && x.g) && P.hand.length === RULES.maxHand, 'Рука полна — золотой жетон встаёт на стол');
}
{
  const { G, P } = soloT(36);
  P.board = []; P.hand = []; P.tier = 3;
  const o = put(G, P, 'gr_oracle', 0, P.hand);
  act(G, 0, { t: 'play', u: o.u });
  ok(P.disc && P.disc.length === 3 && new Set(P.disc.map((x) => x.id)).size === 3 && P.disc.every((x) => CARD[x.id].tribe === 'gr' && CARD[x.id].tier <= 3), 'Оракул: три разных существа Рыцарей не выше уровня таверны');
  ok(!act(G, 0, { t: 'roll' }).ok, 'Пока идут Раскопки, другие действия ждут');
  act(G, 0, { t: 'pick', u: P.disc[1].u });
  ok(!P.disc && P.hand.length === 1, 'Раскопки: выбранное — в руку');
  const c = put(G, P, 'ne_carto', 1, P.hand);
  act(G, 0, { t: 'play', u: c.u });
  ok(P.disc && P.discQ.length === 2, 'Золотой Картограф: две Раскопки + награда золотого — в очереди');
  let picks = 0;
  while (P.disc && picks < 5) { act(G, 0, { t: 'pick', u: P.disc[0].u }); picks++; }
  eq(picks, 3, 'Очередь Раскопок: три выбора подряд');
  const mi = put(G, P, 'el_teller', 0, P.hand);
  act(G, 0, { t: 'play', u: mi.u });
  ok(P.disc && P.disc.every((x) => CARD[x.id].grow), 'Сказитель рощи: Раскопки — только Всходы');
  act(G, 0, { t: 'pick', u: P.disc[0].u });
  eq(poolTotal(G), pool0(G), 'Раскопки: пул сходится');
}
{
  const { G, P } = soloT(37);
  P.board = [put(G, P, 't_guard', 0)]; P.tier = 5;
  const add = (id) => { const x = { u: G.uid++, id, sp: 1 }; P.shop.push(x); P.buys = 0; return x; }; // лимит покупок здесь не проверяем
  const g0 = P.gold;
  const coin = add('sp_coin');
  ok(act(G, 0, { t: 'buy', u: coin.u }).ok && P.gold === g0 - 1 && P.bank === 0 && P.hand.some((x) => x.u === coin.u), 'Версия 5: купленное заклинание — в руке, ещё не применено');
  ok(act(G, 0, { t: 'play', u: coin.u }).ok && P.bank === 2 && !P.hand.some((x) => x.u === coin.u), 'Клад из руки: +2 в следующем ходу');
  act(G, 0, { t: 'buy', u: add('sp_wind').u, cast: true });
  const g1 = P.gold;
  act(G, 0, { t: 'roll' }); act(G, 0, { t: 'roll' });
  ok(P.gold === g1, 'Попутный ветер: два обновления бесплатно');
  const up0 = E.upCost(P);
  act(G, 0, { t: 'buy', u: add('sp_plan').u, cast: true });
  eq(E.upCost(P), Math.max(0, up0 - 2), 'Чертёж: улучшение дешевле на 2');
  act(G, 0, { t: 'buy', u: add('sp_relic').u, cast: true });
  ok(P.disc && P.disc.every((x) => x.g && CARD[x.id].tier <= 4), 'Золотая реликвия: золотые существа уровнем ниже');
  eq(poolTotal(G), pool0(G), 'Золотые Раскопки берут из пула по три копии');
  act(G, 0, { t: 'pick', u: P.disc[0].u });
  ok(P.hand.some((x) => x.g), 'Золотое существо — в руке');
  eq(poolTotal(G), pool0(G), 'Пул сходится после золотых Раскопок');
  const v0 = P.board[0].kw.poison;
  act(G, 0, { t: 'buy', u: add('sp_venom').u, cast: true });
  ok(!v0 && P.board[0].kw.poison, 'Змеиный яд: Яд существу');
  const ven = add('sp_venom'); act(G, 0, { t: 'buy', u: ven.u });
  ok(!act(G, 0, { t: 'play', u: ven.u }).ok && P.hand.some((x) => x.u === ven.u), 'Заклинание без цели не применяется и остаётся в руке');
  const fe = add('sp_feast'); act(G, 0, { t: 'buy', u: fe.u });
  P.board = []; ok(!act(G, 0, { t: 'play', u: fe.u }).ok, 'Пир без существ на столе — нельзя');
  P.hand = P.hand.filter((x) => !x.sp);
  ok(act(G, 0, { t: 'buy', u: add('sp_feast').u, cast: true }).ok && P.hand.some((x) => x.id === 'sp_feast'), 'Купить и применить без цели — заклинание остаётся в руке');
  P.hand = P.hand.filter((x) => !x.sp);
  // три одинаковых заклинания в руке — не тройка
  for (let j = 0; j < 3; j++) act(G, 0, { t: 'buy', u: add('sp_coin').u });
  eq(P.hand.filter((x) => x.id === 'sp_coin').length, 3, 'Три одинаковых заклинания в руке не сливаются');
  P.hand = P.hand.filter((x) => !x.sp);
  const G2 = newGame({ seed: 38, players: NAMES8() });
  let spells = 0, rolls = 0;
  const P2 = G2.players[0]; act(G2, 0, { t: 'hero', id: P2.heroOpts[0] });
  for (let i = 0; i < 300; i++) { P2.gold = 5; act(G2, 0, { t: 'roll' }); rolls++; spells += P2.shop.filter((x) => x.sp).length; }
  eq(spells, rolls, `В витрине всегда одно заклинание (${spells} из ${rolls})`);
}
{
  // покупок за ход не больше RULES.buys(ход) — существа и заклинания вместе
  const lim = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 20].map((r) => RULES.buys(r));
  eq(lim.join(' '), '4 5 5 6 7 8 9 11 12 14 16 19 20 20', 'Лимит покупок растёт: 4 5 5 6 7 8 9 11 12 14 16 19 20');
  const { G, P } = soloT(41);
  P.board = []; P.hand = []; P.gold = 99;
  const lm = E.buyMax(G);
  let n = 0;
  for (let j = 0; j < 30; j++) {
    if (!P.shop.some((x) => !x.sp)) { P.gold++; act(G, 0, { t: 'roll' }); }
    const m = P.shop.find((x) => !x.sp);
    if (act(G, 0, { t: 'buy', u: m.u }).ok) n++;
    P.hand = []; // рука не мешает
  }
  eq(n, lm, `Первый ход: куплено ровно ${lm} — дальше «покупки кончились»`);
  const sp = { u: G.uid++, id: 'sp_coin', sp: 1 }; P.shop.push(sp);
  ok(!act(G, 0, { t: 'buy', u: sp.u }).ok, 'Заклинание тоже считается покупкой');
  eq(E.viewFor(G, 0).me.buys + '/' + E.viewFor(G, 0).me.buyMax, lm + '/' + lm, 'Счётчик покупок виден игроку');
  for (const Q of G.players) if (!Q.ready) act(G, Q.pid, { t: 'ready' });
  E.resolveRound(G);
  eq(P.buys, 0, 'Новый ход — счётчик покупок с нуля');
}
{
  // Котёл + Фонарщик + Верховный друид: «В конце хода» дважды, каждое заклинание ещё раз — 4 срабатывания, и экран видит все 4
  // (у части заклинаний цель пропадает — тогда меньше; поэтому несколько партий)
  let most = 0, seen = true;
  const orig = {}; let n = 0, who = null;
  for (const s of E.SPELL_LIST) { orig[s.id] = s.cast; s.cast = function (R, t) { if (R.P === who) n++; return orig[s.id].call(this, R, t); }; }
  for (let k = 0; k < 6; k++) {
    const { G, P } = soloT(49 + k, 'athena');
    P.tier = 6; P.board = []; P.hand = []; who = P; n = 0;
    for (const id of ['ce_cauldron', 'ne_dusk', 'ce_archdruid', 't_guard']) put(G, P, id, 0);
    act(G, 0, { t: 'ready' }); E.resolveRound(G);
    const shown = P.eot ? P.eot.log.filter((x) => x.k === 'spell').length : 0;
    most = Math.max(most, n); if (shown !== n) seen = false;
  }
  for (const s of E.SPELL_LIST) s.cast = orig[s.id];
  ok(most >= 4 && seen, `Котёл + Фонарщик + Верховный друид: заклинание срабатывает 4 раза (${most}), и все видны`);
}
{
  const { G, P } = soloT(39, 'hermes');
  P.board = []; P.hand = [];
  act(G, 0, { t: 'roll' });
  eq(P.shop.filter((x) => !x.sp).length, RULES.shopSize[P.tier] + 1, 'Гермес: в витрине на одно существо больше');
  P.shop = P.shop.filter((x) => !x.sp);
  const me = put(G, P, 'ne_merchant', 0, P.hand);
  act(G, 0, { t: 'play', u: me.u });
  eq(E.buyCost(P), 2, 'Торговец: следующая покупка дешевле на 1');
  act(G, 0, { t: 'roll' });
  const g1 = P.gold; act(G, 0, { t: 'buy', u: P.shop[0].u });
  ok(g1 - P.gold === 2 && E.buyCost(P) === 3, 'Скидка — на одну покупку');
}
{
  const { G, P } = soloT(40);
  P.board = []; P.hand = [];
  put(G, P, 'ne_seeker', 0); put(G, P, 'gr_midas', 0);
  P.gold = 5;
  for (const p of G.players) p.ready = true;
  resolveRound(G);
  eq(P.gold, RULES.goldAt(G.round) + 1, 'Остаток золота не переходит; Королевский казначей: +1');
  eq(P.freeRef, 1, 'Кладоискатель: 1 бесплатное обновление');
}
{
  const { G, P } = soloT(41, 'thoth');
  P.gold = 30;
  const c0 = E.upCost(P); P.hero = 'hel'; const c1 = E.upCost(P); P.hero = 'thoth';
  eq(c0 - c1, 2, 'Тот: улучшение таверны на 2 дороже');
  act(G, 0, { t: 'up' });
  ok(P.disc && P.disc.every((x) => CARD[x.id].tier === 1), 'Тот: улучшив таверну, Раскопки существа прежнего уровня');
  act(G, 0, { t: 'pick', u: P.disc[0].u });
  P.hero = 'freya'; P.used = false; const g0 = P.gold;
  act(G, 0, { t: 'power' });
  ok(P.gold === g0 - 2 && P.bank === 3, 'Фрейя: 2 золотых сейчас — 3 в следующем ходу');
  P.hero = 'amaterasu'; P.used = false; P.board = [];
  act(G, 0, { t: 'power' });
  ok(P.board.length === 1 && P.board[0].id === 'tk_hito' && P.board[0].atk === P.tier && P.board[0].hp === P.tier, 'Аматэрасу: Скелет на стол, атака и здоровье — уровень таверны');
}
{
  const { G, P } = soloT(42);
  P.board = [];
  const a = put(G, P, 'eg_ushabti', 0), b = put(G, P, 't_guard', 0);
  const al = put(G, P, 'ne_alch', 0, P.hand);
  act(G, 0, { t: 'play', u: al.u, at: 1 });
  ok(a.kw.taunt && a.kw.shield && b.kw.shield && b.kw.taunt && a.atk === 3, 'Алхимик: соседи получают свойства друг друга и +1/+1');
  const ob = put(G, P, 'az_obsidian', 0);
  act(G, 0, { t: 'sell', u: ob.u });
  ok(P.board.some((x) => x.kw.poison), 'Обсидиановый змей: Жертва — Яд другому существу');
}
// ===== золотые, броня, ограничение урона =====
{
  // золотая змея: получив урон, призывает две обычные Головы, а не одну золотую
  const r = runCombat(side([m('gr_hydra', { g: 1, hp: 99, atk: 1 })]), side([m('t_guard', { atk: 1, hp: 99, kw: {} })]), 1);
  const heads = ev(r, 'sum').filter((x) => x.m.id === 'tk_head');
  ok(heads.length >= 2 && heads.every((x) => !x.m.g && x.m.atk === 3), 'Золотое: Ополченец призывается ещё раз — две обычные 3/3');
  // золотой громовой зверь: тот же урон ещё раз, а не вдвое больше
  const rr = runCombat(side([m('jp_raiju', { g: 1, hp: 99 }), m('jp_kappa', { hp: 99 })]), side([m('t_guard', { atk: 0, hp: 99, kw: {} })]), 2);
  const zaps = ev(rr, 'hit').filter((x) => x.d === TX('jp_raiju')).length, six = ev(rr, 'hit').filter((x) => x.d === 2 * TX('jp_raiju')).length;
  ok(zaps >= 2 && six === 0, 'Золотой громовой зверь: тот же урон, срабатывает ещё раз');
  eq(cardText('jp_raiju', true).includes(TX('jp_raiju') + ' урона') && cardText('jp_raiju', true).includes('ещё раз'), true, 'Текст золотого: те же числа и «срабатывает ещё раз»');
  eq(cardText('gr_bard', true), CARD.gr_bard.gtext, 'Глашатай золотой: «ещё 2 раза»');
}
{
  // таверна: золотой дух дерева призывает два обычных Скелета
  const { G, P } = soloT(41);
  P.board = []; P.hand = [];
  const k = put(G, P, 'jp_kodama', 1, P.hand);
  act(G, 0, { t: 'play', u: k.u });
  eq(P.board.filter((x) => x.id === 'tk_hito' && !x.g).length, 2, 'Золотой дух дерева: Клич ещё раз — два Скелета');
}
{
  // броня и ограничение урона
  const G = newGame({ seed: 42, players: NAMES8(), autoHeroes: true });
  ok(G.players.every((p) => p.hp === 30 && p.armor === (HERO[p.hero].armor || 0)), 'У всех 30 здоровья и броня своего героя');
  ok(HERO_LIST.every((h) => h.armor >= 0 && h.armor <= 15), 'Броня героев от 0 до 15');
  eq([RULES.cap(1), RULES.cap(3), RULES.cap(4), RULES.cap(7), RULES.cap(8), RULES.cap(20)], [5, 5, 10, 10, 15, 15], 'Ограничение урона: 5 / 10 / 15 по ходам');
  // большой стол против пустого на 2-м ходу: урон не больше 5, сначала броня
  const P = G.players[0], Q = G.players[1];
  for (const p of G.players) p.ready = true;
  G.pairs = [[P.pid, Q.pid]].concat(G.pairs.filter(([a, b]) => a !== P.pid && b !== P.pid && a !== Q.pid && b !== Q.pid));
  P.board = [0, 1, 2, 3, 4, 5].map(() => E.mkMinion(G, 'gr_titan', 0)); Q.board = []; Q.armor = 3;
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
  P.board = [0, 1, 2, 3, 4, 5].map(() => E.mkMinion(G, 'gr_titan', 0)); Q.board = []; Q.armor = 0;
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
{
  // олимпийский наставник и вестник Вальгаллы
  const { G, P } = soloT(45);
  P.board = []; P.hand = [];
  const c = put(G, P, 'gr_coach', 0), h = put(G, P, 't_guard', 0);
  const sat = put(G, P, 't_cry', 0, P.hand);
  const h0 = h.atk;
  act(G, 0, { t: 'play', u: sat.u });
  ok(h.atk >= h0 + 1 && c.atk >= CARD.gr_coach.atk + 1, 'Коронаийский наставник: после Клича существа Рыцарей +1/+1');
}


console.log('Герои, чья сила держится на своей фракции, — только с ней:');
{
  // сила говорит о механике фракции — у героя должна быть пометка needs этой фракции
  const MECH = [[/Каменн/, 'cn'], [/Прилив/, 'po'], [/Засад/, 'rb'], [/Громадин/, 'gi'], [/Постройк/, 'zo'], [/[Вв]садник/, 'na'], [/молни/, 'bu'], [/огонь/, 'og'], [/вещь/, 'me']];
  const miss = [];
  for (const h of E.HERO_LIST) {
    const txt = [h.power, h.power2].filter(Boolean).map((p) => p.text).join(' ');
    for (const [re, tr] of MECH) if (re.test(txt) && h.needs !== tr) miss.push(`${h.name} (${tr})`);
  }
  ok(!miss.length, `У героев, чья сила говорит о механике фракции, есть пометка needs ${miss.join(', ')}`);
  ok(HERO.maui.needs === 'po', 'Рыжебород («Попутный ветер» — Прилив) — только с Пиратами');
  for (const tr of ['cn', 'po', 'zo', 'na', 'bu', 'og']) {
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
  eq(pool.length, 48, 'Пул: 48 ботов');
  eq(new Set(pool.map((b) => b.name)).size, 48, 'Пул: имена не повторяются');
  eq(JSON.stringify(E.makeBotPool()) === JSON.stringify(pool), true, 'Пул одинаковый на всех устройствах');
  ok(pool.every((b) => E.BOT_STYLES[b.st] && b.sk > 0 && b.sk <= 1), 'Пул: у каждого стиль и сила');
  ok(pool[0].r < 700 && pool[47].r > 1700, 'Пул: от Бронзы до Короны');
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
  // Хранитель рун: заклинание кладётся в начале хода — витрина его уже не сбросит
  const { G, P } = soloT(71);
  P.board = []; put(G, P, 'ce_runes', 0); put(G, P, 'ce_runes', 0);
  act(G, 0, { t: 'ready' }); E.resolveRound(G);
  ok(P.shop.filter((x) => x.sp).length >= 2, 'Два Хранителя рун: в начале хода в витрине не меньше 2 заклинаний');
  eq(cardText('ce_runes').indexOf('В начале хода') >= 0, true, 'Хранитель рун: «В начале хода»');
}
{
  // золотой Архангел снимает и Возрождение
  const st = (board) => ({ board, tier: 1, hero: null });
  const res = runCombat(st([m('eg_apep', { g: 1, atk: 14, hp: 16 })]), st([m('eg_scarab')]), 1);
  eq(ev(res, 'sum').filter((x) => x.reborn).length, 0, 'Золотой Змей тьмы: Священный жук не возрождается');
  ok(cardText('eg_apep', true).indexOf('Возрождение') >= 0, 'Золотой Змей тьмы: в тексте — и Возрождение');
}
{
  // Золотая реликвия: ровно уровнем ниже таверны
  const { G, P } = soloT(73);
  P.tier = 4; P.hand = []; P.board = [];
  P.shop.push({ u: G.uid++, id: 'sp_relic', sp: 1 });
  act(G, 0, { t: 'buy', u: P.shop[P.shop.length - 1].u, cast: true });
  ok(P.disc && P.disc.length && P.disc.every((x) => CARD[x.id || x].tier === 3), 'Золотая реликвия при таверне 4: все варианты 3-го уровня');
}
{
  // Странствующие барды складываются
  const { G, P } = soloT(75);
  P.board = []; put(G, P, 'ce_bard', 0); put(G, P, 'ce_bard', 0);
  eq(E.buyCost(P, { id: 'sp_relic', sp: 1 }, G), CARD.sp_relic.cost - 2, 'Два барда: заклинания на 2 дешевле');
}
console.log('«Ещё раз» складываются:');
{
  // клич: сколько раз сработал Клич Козлоногого плясуна (+1/+1 другому) — по сумме атаки остальных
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
  // Жертвы: Водяной пёс (+2/+2 остальным при продаже) и Повелители мёртвых
  const { G, P } = soloT(64);
  P.board = []; P.hero = 'hermes';
  const ah = put(G, P, 'az_ahuizotl', 0);
  put(G, P, 't_guard', 0); put(G, P, 'az_mictlan', 0); put(G, P, 'az_mictlan', 1);
  const sum = () => P.board.reduce((t, x) => t + x.atk, 0);
  const a0 = sum();
  act(G, 0, { t: 'sell', u: ah.u });
  eq((sum() - a0 + CARD.az_ahuizotl.atk) / 2, 4, 'Повелитель мёртвых и золотой Повелитель: Жертва 1 + 1 + 2 = 4 раза');
}
{
  // заклинания: Верховные друиды
  const { G, P } = soloT(65);
  P.board = []; P.bank = 0;
  put(G, P, 'ce_archdruid', 0); put(G, P, 'ce_archdruid', 0);
  P.shop.push({ u: G.uid++, id: 'sp_coin', sp: 1 });
  act(G, 0, { t: 'buy', u: P.shop[P.shop.length - 1].u, cast: true });
  eq(P.bank, 6, 'Два Верховных друида: «Клад» 1 + 2 = 3 раза (+6 золотых)');
}
{
  // бой: Пряхи судьбы и Дар «Нить судьбы» складываются
  const st = (board, perk) => ({ board, tier: 1, hero: null, perk });
  const skels = (a, perk) => ev(runCombat(st(a, perk), st([m('t_guard', { atk: 9, hp: 999, kw: { taunt: 1 } })], null), 1), 'sum').filter((x) => x.m.id === 'tk_skel').length;
  const nn = () => m('no_norns', { atk: 0, hp: 999 });
  eq(skels([m('t_undead'), nn(), nn(), nn()], null), 4, 'Трое Прях: Посмертие Мертвеца-воина 1 + 3 = 4 раза');
  eq(skels([m('t_undead', { g: 1 }), nn()], null), 3, 'Золотой Мертвец-воин и Пряхи: 1 + 1 + 1 = 3 раза');
  eq(skels([m('t_undead'), m('no_norns', { atk: 0, hp: 999, g: 1 })], { sh: 0, a: 0, h: 0, dr: 1 }), 4, 'Золотые Пряхи и «Нить судьбы»: 1 + 2 + 1 = 4 раза');
}

// ---------- Маги, Гномы, Гильдия, Драконы ----------
console.log('Маги, Гномы, Гильдия, Драконы:');
{
  for (const t of E.TRIBE_IDS) {
    const cs = E.CARD_LIST.filter((c) => c.tribe === t && !c.token);
    const tiers = [1, 2, 3, 4, 5, 6, 7].map((k) => cs.filter((c) => c.tier === k).length);
    ok(cs.length >= 17 && tiers.slice(0, 6).every((k) => k >= 2) && tiers[6] === 2, `${E.TRIBES[t].name}: не меньше 17 существ, на каждом уровне хотя бы два (${tiers})`);
    ok(E.HERO_LIST.filter((h) => h.tribe === t).length >= 2, `${E.TRIBES[t].name}: хотя бы два героя`);
    ok(E.SPELL_LIST.filter((s) => s.tr === t).length === 2, `${E.TRIBES[t].name}: два заклинания`);
  }
}
{
  // Драконы: поглощение
  const { G, P } = soloT(903);
  P.board = []; P.hand = [];
  const light = put(G, P, 'pe_light', 0), l0 = light.atk;
  const tgt = P.shop.filter((x) => !x.sp).reduce((b, x) => (x.atk + x.hp > b.atk + b.hp ? x : b));
  const n0 = P.shop.length, kn = put(G, P, 'pe_knight', 0, P.hand);
  act(G, 0, { t: 'play', u: kn.u });
  ok(P.shop.length === n0 - 1 && !P.shop.includes(tgt) && kn.atk === CARD.pe_knight.atk + Math.ceil(tgt.atk / 2) && kn.hp === CARD.pe_knight.hp + Math.ceil(tgt.hp / 2), 'Непобедимый витязь: поглотил самое сильное существо витрины');
  ok(light.atk === l0 + 1, 'Дева света: после поглощения другим существом +1/+1');
  eq(poolTotal(G), pool0(G), 'Поглощение: поглощённое вернулось в пул');
  put(G, P, 'pe_whitediv', 0);
  P.shop.push(E.mkMinion(G, 't_guard', 0)); G.pool.t_guard--;
  P.shop = P.shop.filter((x) => x.id === 't_guard').slice(0, 1).concat(P.shop.filter((x) => x.sp));
  for (const x of P.shop) if (!x.sp) x.kw = { taunt: 1, shield: 1 };
  const imp = put(G, P, 'dd_bonewyrm', 0, P.hand);
  act(G, 0, { t: 'play', u: imp.u });
  ok(imp.kw.taunt && imp.kw.shield, 'Костяной змей: поглотивший получает свойства поглощённого');
  const mt = put(G, P, 'pe_mountain', 0, P.hand);
  act(G, 0, { t: 'roll' });
  act(G, 0, { t: 'play', u: mt.u });
  ok(mt.atk > CARD.pe_mountain.atk, 'Пожиратель гор: поглотил существа витрины');
}
{
  // Маги: заклинания
  const { G, P } = soloT(904);
  P.board = []; P.hand = [];
  const fairy = put(G, P, 'ce_sprite', 0), bard = put(G, P, 'ce_bard', 0);
  P.shop.push({ u: G.uid++, id: 'sp_coin', sp: 1 });
  const sp = P.shop[P.shop.length - 1];
  const cost = E.buyCost(P, sp);
  eq(cost, 1, 'Странствующий бард: «Клад» не дешевле 1');
  const f0 = fairy.atk, c0 = P.casts || 0;
  act(G, 0, { t: 'buy', u: sp.u, cast: true });
  ok(fairy.atk === f0 + 1 && P.casts === c0 + 1, 'Лесная фея: после заклинания +1/+1, счётчик заклинаний');
  put(G, P, 'ce_archdruid', 0);
  P.shop.push({ u: G.uid++, id: 'sp_coin', sp: 1 });
  const g0 = P.gold, f1 = fairy.atk;
  act(G, 0, { t: 'buy', u: P.shop[P.shop.length - 1].u, cast: true });
  ok(fairy.atk === f1 + 1, 'Верховный друид: заклинание дважды, но «после заклинания» — один раз');
  const hg = put(G, P, 'ce_hillgiant', 0, P.hand);
  act(G, 0, { t: 'play', u: hg.u });
  ok(hg.atk === CARD.ce_hillgiant.atk + Math.floor(P.casts / 2), 'Холмовой великан: +1/+1 за каждые два заклинания за партию');
}
{
  // герои
  let { G, P } = soloT(907, 'rostam');
  P.board = []; put(G, P, 't_guard', 0);
  const n0 = P.shop.length; P.used = false; act(G, 0, { t: 'power' });
  ok(P.shop.length === n0 - 1 && P.board[0].atk > CARD.t_guard.atk, 'Рустам: существо поглотило существо из витрины');
  eq(poolTotal(G), pool0(G), 'Рустам: пул сходится');
  ({ G, P } = soloT(908, 'scheherazade'));
  const k0 = P.shop.filter((x) => !x.sp).length; P.used = false; act(G, 0, { t: 'power' });
  ok(P.shop.filter((x) => !x.sp).length === k0 + 1, 'Шахерезада: в витрине на одно существо больше');
  eq(poolTotal(G), pool0(G), 'Шахерезада: пул сходится');
  ({ G, P } = soloT(910, 'morrigan')); P.gold = 9; act(G, 0, { t: 'roll' });
  eq(P.shop.filter((x) => x.sp).length, 2, 'Инесса: в витрине два заклинания');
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
  P.board = [E.mkMinion(G, 'gr_titan', 1)]; P.board[0].atk = 99; P.board[0].hp = 99;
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
  if (o2) { o2.board = Array.from({ length: 7 }, () => { const x = E.mkMinion(G, 'gr_titan', 1); x.atk = 50; x.hp = 50; return x; }); o2.tier = 6; }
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
// каждое новое существо: выставить, продать, сыграть бой — без ошибок, пул сходится
{
  let bad = 0;
  const REST = E.CARD_LIST.filter((c) => !c.token && !NEWC.includes(c)); // остальные — в разделе Оборотней, Гильдии, Гномов
  ok(REST.length > 150, `Существ девяти фракций и Наёмников до 6-го уровня: ${REST.length}`);
  for (const [i, c] of REST.entries()) {
    for (const g of [0, 1]) {
      try {
        const { G, P } = soloT(500 + i * 2 + g);
        P.board = []; P.hand = [];
        for (const id of ['t_guard', 'tk_hito', 'eg_ushabti']) put(G, P, id, 0);
        const x = put(G, P, c.id, g, P.hand);
        const r = c.merge ? act(G, 0, { t: 'play', u: x.u, onto: P.board[0].u }) : act(G, 0, { t: 'play', u: x.u, at: 1 });
        if (!r.ok) { bad++; console.log('  не выставить', c.id, r.err); }
        while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u });
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после', c.id, g); }
        for (const p of G.players) p.ready = true;
        resolveRound(G);
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после боя', c.id, g); }
        const y = P.board.find((z) => z.id === c.id);
        if (y) { act(G, 0, { t: 'sell', u: y.u }); while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u }); }
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после продажи', c.id, g); }
      } catch (err) { bad++; console.log(c.id, err); }
    }
  }
  eq(bad, 0, 'Каждое существо (и золотое): Клич, Слияние, бой, продажа — без ошибок, пул сходится');
}
{
  const txt = E.CARD_LIST.concat(E.SPELL_LIST).filter((c) => /\{\d+\}/.test(c.text || '') && !c.token);
  ok(E.CARD_LIST.every((c) => c.token || c.text !== undefined), 'У каждого существа есть текст (хотя бы пустой)');
  ok(E.CARD_LIST.concat(E.SPELL_LIST).every((c) => [0, 1].every((g) => !/\{\d+\}|undefined|NaN/.test(E.cardText(c.id, g)))) && txt.every((c) => !/\{\d+\}/.test(E.cardText(c.id, 1)) && !/\{\d+\}/.test(E.cardText(c.id, 0))), 'Числа в текстах подставляются');
  ok(E.HERO_LIST.length === 62 && new Set(E.HERO_LIST.map((h) => h.id)).size === 62, '62 героя, без повторов');
}

// ---------- свойства, Реликвии, вторые силы ----------
console.log('Шипы, Расщепление, Скрытность, Регенерация, Пираты, Реликвии, вторые силы:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  // Шипы: атакующий получает 2 урона за уровень таверны хозяина шипов
  {
    const a = m('t_guard', { atk: 1, hp: 20, kw: {} });
    const r = runCombat(sd([a]), sd([m('gr_spartan', { atk: 0, hp: 50 })], { tier: 3 }), 1);
    const hits = ev(r, 'hit').filter((e) => e.u === a.u);
    ok(hits.length && hits[0].d === 6, 'Шипы на таверне 3: атакующий получает 6 урона');
    ok(ev(r, 'zap').some((e) => e.k === 'thorns' && e.t === a.u), 'Шипы: в журнале удар шипами');
  }
  {
    const a = m('eg_ushabti', { atk: 1, hp: 3 });
    const r = runCombat(sd([a]), sd([m('gr_spartan', { atk: 0, hp: 50 })], { tier: 1 }), 1);
    const lost = r.log.findIndex((e) => e.e === 'kw' && e.u === a.u && e.k === 'shield' && e.v === 0), hit2 = r.log.findIndex((e) => e.e === 'hit' && e.u === a.u && e.d === 2);
    ok(lost >= 0 && hit2 > lost, 'Шипы без ответного удара: первым снимают Щит, вторым — урон');
  }
  // Скрытность
  for (let sdn = 1; sdn <= 6; sdn++) {
    const hid = m('jp_kamaitachi', { atk: 0, hp: 10 });
    const r = runCombat(sd([m('t_guard', { atk: 1, hp: 99, kw: {} })]), sd([hid, m('t_guard', { atk: 0, hp: 999, kw: {} })]), sdn);
    ok(ev(r, 'att').every((e) => e.t !== hid.u), 'Скрытность: существо, которое не атакует, никто не атакует (зерно ' + sdn + ')');
    if (sdn > 3) break;
  }
  {
    const hid = m('jp_kamaitachi', { atk: 1, hp: 30 });
    const r = runCombat(sd([hid]), sd([m('t_guard', { atk: 1, hp: 99, kw: {} })]), 2);
    const lost = ev(r, 'kw').find((e) => e.u === hid.u && e.k === 'stealth' && e.v === 0);
    const firstMine = ev(r, 'att').findIndex((e) => e.u === hid.u);
    ok(lost && firstMine >= 0, 'Скрытность пропадает после первой атаки');
    ok(ev(r, 'att').some((e) => e.t === hid.u), 'После атаки скрытое существо можно атаковать');
  }
  {
    const r = runCombat(sd([m('t_guard', { atk: 2, hp: 99, kw: {} })]), sd([m('jp_kamaitachi', { atk: 0, hp: 4 })]), 3);
    eq(r.w, 0, 'Скрыты все — атакуют скрытых, бой не встаёт');
  }
  // Расщепление
  {
    const f = m('jp_umibozu', { atk: 8, hp: 6, kw: { split: 1 } });
    const r = runCombat(sd([f]), sd([m('t_guard', { atk: 6, hp: 99, kw: {} })]), 4);
    const sm = ev(r, 'sum').filter((e) => e.m.id === 'jp_umibozu');
    ok(sm.length === 2 && sm.every((e) => e.m.atk === 4 && e.m.hp === 3 && e.m.nofx && !Object.keys(e.m.kw).length), 'Расщепление: две копии 4/3 без свойств');
    ok(ev(r, 'sum').filter((e) => e.m.id === 'jp_umibozu').length === 2, 'Копии не расщепляются снова');
  }
  {
    // копия без эффектов: Посмертие не срабатывает
    const d = m('t_undead', { atk: 2, hp: 2, kw: { split: 1 } });
    const r = runCombat(sd([d]), sd([m('t_guard', { atk: 9, hp: 99, kw: {} })]), 5);
    eq(ev(r, 'sum').filter((e) => e.m.id === 'tk_skel').length, 1, 'Расщепление: Посмертие только у самого существа, у копий — нет');
  }
  {
    // копии — это призыв: Енот-оборотень растёт
    const t = m('jp_tanuki', { atk: 0, hp: 99 });
    const r = runCombat(sd([m('jp_umibozu', { atk: 1, hp: 1, kw: { split: 1 } }), t]), sd([m('t_guard', { atk: 5, hp: 99, kw: { taunt: 1 } })]), 6);
    ok(ev(r, 'buf').filter((e) => e.u === t.u).length >= 2, 'Копии Расщепления считаются призывом');
  }
  // Регенерация и лечение
  {
    const g = m('t_guard', { atk: 1, hp: 10, kw: { regen: 1 } });
    const r = runCombat(sd([g], { tier: 2 }), sd([m('t_guard', { atk: 3, hp: 99, kw: {} })]), 7);
    const h = ev(r, 'heal').filter((e) => e.u === g.u);
    ok(h.length && h[0].n === 3 && h[0].hp === 10, 'Регенерация: восстанавливает до прежнего здоровья, не больше (таверна 2: до 4, нужно 3)');
  }
  // Пираты: Прилив
  {
    const c = m('po_crab');
    const r = runCombat(sd([c], { tide: 3 }), sd([m('t_guard', { atk: 0, hp: 5, kw: {} })]), 1);
    ok(ev(r, 'buf').some((e) => e.u === c.u && e.hp === 6), 'Береговой краб при Приливе 3: +3 к здоровью');
    const w = m('po_whale', { atk: 1, hp: 1 });
    const r2 = runCombat(sd([w], { tide: 2 }), sd([m('t_guard', { atk: 9, hp: 99, kw: {} })]), 1);
    const wave = ev(r2, 'sum').find((e) => e.m.id === 'tk_wave');
    ok(wave && ev(r2, 'buf').some((e) => e.u === wave.m.u && e.atk === 6 && e.hp === 6), 'Кит при Приливе 2: Волна 6/6');
  }
  // Реликвии
  {
    const G = newGame({ seed: 7010, players: NAMES8(), tribes: E.TRIBE_IDS.slice(0, 5), mods: { r: 1 } });
    const P = G.players[0];
    act(G, 0, { t: 'hero', id: P.heroOpts[0] });
    ok(G.mods && G.mods.r && E.hasMods(G), 'Модуль «Реликвии» включается своим переключателем');
    let offered = 0;
    while (G.round < 4) { for (const p of G.players) p.ready = true; resolveRound(G); }
    ok(P.choice && P.choice.k === 'relic' && P.choice.opts.length === 3 && P.choice.lv === 1, 'На 4-м ходу — выбор из трёх реликвий 1-й ступени');
    if (P.choice) offered++;
    P.board = []; P.hand = []; P.gold = 30;
    const x = put(G, P, 't_guard', 0);
    P.choice.opts[0] = 'r_sword';
    ok(act(G, 0, { t: 'choose', i: 0 }).ok && P.relq.length === 1, 'Выбранная реликвия ждёт, пока её наденут');
    ok(!act(G, 0, { t: 'relic', u: 12345 }).ok, 'Реликвию надевают только на своё существо на столе');
    ok(act(G, 0, { t: 'relic', u: x.u }).ok && x.atk === CARD.t_guard.atk + 4 && x.hp === CARD.t_guard.hp + 2 && x.rel.length === 1 && !P.relq.length, 'Меч героя: +4/+2');
    // золотое существо сохраняет реликвию
    put(G, P, 't_guard', 0, P.hand); put(G, P, 't_guard', 0, P.hand);
    E.checkTriple(G, P);
    const g = P.hand.concat(P.board).find((y) => y.g && y.id === 't_guard');
    ok(g && g.rel && g.rel[0].id === 'r_sword' && g.atk === 2 * CARD.t_guard.atk + 4, 'Реликвия переходит в золотое существо вместе с прибавкой');
    // рог, кольцо, знамя
    P.board = []; P.hand = [];
    const h = put(G, P, 't_guard', 0); h.rel = [{ id: 'r_horn', lv: 2 }, { id: 'r_ring', lv: 1 }];
    for (const p of G.players) p.ready = true;
    const hp0 = h.hp;
    resolveRound(G);
    ok(h.hp === hp0 + 1, 'Кольцо роста: в конце хода +1/+1');
    ok(P.gold >= E.RULES.goldAt(G.round) + 2, 'Рог изобилия 2-й ступени: +2 золотых в начале хода');
    const a = m('t_guard', { atk: 1, hp: 1, kw: {} }), b = m('t_guard', { atk: 1, hp: 1, kw: {} });
    const r = runCombat(sd([a, m('t_guard', { atk: 0, hp: 9, kw: {}, rel: [{ id: 'r_banner', lv: 1 }] }), b]), sd([m('t_guard', { atk: 0, hp: 9, kw: {} })]), 1);
    ok(ev(r, 'buf').filter((e) => (e.u === a.u || e.u === b.u) && e.atk === 2 && e.hp === 3).length === 2, 'Боевое знамя: соседи +1/+2 в начале боя');
    // ничего не выбрал и не надел — при «В бой» реликвия надевается сама
    const G2 = newGame({ seed: 7011, players: NAMES8(), tribes: E.TRIBE_IDS.slice(0, 5), mods: { r: 1 } });
    const P2 = G2.players[0];
    act(G2, 0, { t: 'hero', id: P2.heroOpts[0] });
    while (G2.round < 4) { for (const p of G2.players) p.ready = true; resolveRound(G2); }
    P2.board = []; put(G2, P2, 't_guard', 0);
    act(G2, 0, { t: 'ready' });
    ok(!P2.choice && (P2.relq || []).length === 1 && !(P2.board[0].rel || []).length, 'Не выбрали реликвию — при «В бой» берётся первая, но сама не надевается');
    for (const p of G2.players) p.ready = true; resolveRound(G2);
    ok((P2.relq || []).length === 1 && !P2.board.some((x) => (x.rel || []).length), 'Реликвия ждёт и после боя — человек наденет её сам');
    ok(act(G2, 0, { t: 'relic', u: P2.board[0].u }).ok && !P2.relq.length && P2.board[0].rel.length === 1, 'Надели реликвию через ход');
  }
  // вторые силы героев
  {
    ok(E.HERO_LIST.every((h) => h.power2 && h.power2.name && h.power2.text && h.power2.name !== h.power.name), 'У каждого героя вторая сила');
    const G = newGame({ seed: 7020, players: NAMES8() });
    const P = G.players[0];
    const h = P.heroOpts[0];
    ok(act(G, 0, { t: 'hero', id: h, pw: 1 }).ok && P.pw === 1 && E.pkey(P) === h + '2', 'Выбор героя со второй силой');
    ok(G.players.filter((p) => p.bot).every((p) => p.pw === 0 || p.pw === 1), 'Боты тоже выбирают одну из сил');
    // каждая сила: действие без ошибок, пул сходится
    let bad = 0;
    for (const hh of E.HERO_LIST) for (const pw of [0, 1]) {
      try {
        const { G: G3, P: P3 } = soloT(7100 + E.HERO_LIST.indexOf(hh) * 2 + pw);
        P3.hero = hh.id; P3.pw = pw;
        P3.board = []; P3.hand = [];
        for (const id of ['t_cry', 'iw_pup', 'rp_wallgnome', 'eg_ushabti', 'gi_boy']) put(G3, P3, id, 0);
        put(G3, P3, 'rb_lookout', 0, P3.hand);
        P3.lastSold = 't_guard'; // Гретта: есть кого откопать
        const ps = E.powerState(G3, P3);
        if (ps.active) {
          if (!ps.can) { bad++; console.log('  нельзя применить', hh.id, pw, ps.why); }
          else if (!act(G3, 0, { t: 'power' }).ok) { bad++; console.log('  не сработала', hh.id, pw); }
          while (P3.disc) act(G3, 0, { t: 'pick', u: P3.disc[0].u });
        }
        for (const p of G3.players) p.ready = true;
        resolveRound(G3);
        if (poolTotal(G3) !== pool0(G3)) { bad++; console.log('  пул после силы', hh.id, pw); }
      } catch (err) { bad++; console.log(hh.id, pw, err); }
    }
    eq(bad, 0, 'Каждая сила каждого героя: применяется, ход и бой без ошибок, пул сходится');
    const sd2 = (board, pw) => ({ board, tier: 2, hero: pw.replace(/2$/, ''), pw });
    const big = m('t_guard', { atk: 9, hp: 9, kw: {} });
    const r = runCombat(sd2([m('t_guard', { atk: 1, hp: 1, kw: {} }), big], 'thor2'), sd2([m('t_guard', { atk: 0, hp: 50, kw: {} })], 'hercules'), 1);
    ok(ev(r, 'kw').some((e) => e.u === big.u && e.k === 'wind' && e.v === 1), 'Тор, вторая сила: Ярость существу с наибольшей атакой');
    const r2 = runCombat(sd2([m('t_guard', { atk: 0, hp: 50, kw: {} })], 'ra2'), sd2([m('t_guard', { atk: 4, hp: 5, kw: {} }), m('t_guard', { atk: 1, hp: 5, kw: {} })], 'hercules'), 1);
    ok(ev(r2, 'buf').filter((e) => e.atk === 3).length === 1 && !ev(r2, 'buf').some((e) => e.atk === 0), 'Ра, вторая сила: существа противника теряют 1 атаки, но не меньше 1');
    const r3 = runCombat(sd2([m('t_guard', { atk: 0, hp: 5, kw: {} })], 'hercules'), sd2([m('t_guard', { atk: 0, hp: 5, kw: {} })], 'thor'), 1);
    eq(ev(r3, 'zap').length, 1, 'Тор с первой силой бьёт как раньше');
  }
}

console.log('Заклинания фракций, цель, место в витрине:');
{
  const NEW = E.SPELL_LIST.filter((s) => s.tr);
  eq(NEW.length, 40, 'Заклинаний фракций — по два на каждую из двадцати');
  ok(E.TRIBE_IDS.every((t) => NEW.filter((s) => s.tr === t).length === 2), 'У каждой фракции — по два заклинания');
  ok(NEW.every((s) => s.tier >= 1 && s.tier <= 6 && (s.cost >= 1 || s.id === 'sp_cup') && s.text && s.name), 'У каждого есть уровень, цена (Кубок крови — здоровьем), имя и текст');
  // набор заклинаний партии: только фракции партии
  {
    const G = newGame({ seed: 81, players: NAMES8(), tribes: ['gr', 'no', 'eg', 'sl', 'jp'] });
    const P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); P.tier = 6;
    const got = new Set();
    for (let i = 0; i < 400; i++) { E.rollShop(G, P, true); for (const x of P.shop) if (x.sp) got.add(x.id); }
    ok([...got].every((id) => !E.SPELL[id].tr || ['gr', 'no', 'eg', 'sl', 'jp'].includes(E.SPELL[id].tr)), 'В витрине — только заклинания фракций партии');
    ok(['sp_hymn', 'sp_rune', 'sp_ankh', 'sp_apple', 'sp_cranes'].every((id) => got.has(id)), 'Заклинания фракций партии выпадают');
    // обновление меняет и заклинание (решение от 26.12.2026)
    const sp0 = P.shop.filter((x) => x.sp).map((x) => x.u).join(); P.gold = 5; act(G, 0, { t: 'roll' });
    const s1 = P.shop.filter((x) => x.sp); ok(s1.length === 1 && String(s1[0].u) !== sp0, 'Обновление витрины приносит новое заклинание');
    P.gold = 9; P.hand = []; act(G, 0, { t: 'buy', u: s1[0].u }); ok(!P.shop.some((x) => x.sp), 'Купили заклинание — его место пустое'); P.gold = 5; act(G, 0, { t: 'roll' });
    eq(P.shop.filter((x) => x.sp).length, 1, 'Обновили витрину — заклинание снова есть');
    G.omen = 'o_miracle'; E.rollShop(G, P, true);
    eq(P.shop.filter((x) => x.sp).length, 2, '«Время чудес» — два заклинания в витрине');
  }
  // каждое заклинание
  const fresh = (seed) => { const r = soloT(seed || 82, 'athena'); r.P.tier = 6; r.P.board = []; r.P.hand = []; return r; };
  const castIn = (G, P, id, tg) => { const x = { u: G.uid++, id, sp: 1 }; P.hand.push(x); return act(G, 0, { t: 'play', u: x.u, tg }); };
  {
    const { G, P } = fresh(); const a = put(G, P, 't_cry', 0), b = put(G, P, 't_guard', 0);
    ok(castIn(G, P, 'sp_hymn', a.u).ok && b.atk === 3 && b.hp === 4, 'Эхо гимна: Клич сатира сработал ещё раз (+1/+1 другому)');
    ok(!castIn(G, P, 'sp_hymn', b.u).ok, 'Эхо гимна: на существо без Клича нельзя');
    P.hand = []; P.board = [b];
    ok(!castIn(G, P, 'sp_hymn').ok, 'Эхо гимна: без существа с Кличем не применяется');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 't_guard', 0), b = put(G, P, 'eg_scarab', 0);
    castIn(G, P, 'sp_olympia'); ok(a.atk === 4 && a.hp === 5 && b.atk === 3, 'Коронаийский огонь: +2/+2 только Рыцарям');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'nv_viking', 0), b = put(G, P, 't_guard', 0);
    castIn(G, P, 'sp_valhalla'); ok(a.atk === CARD.nv_viking.atk + 2 && a.hp === CARD.nv_viking.hp + 2 && b.atk === 2, 'Рог ярла: +2/+2 только существам с Последним ударом');
    P.board = [b]; ok(!castIn(G, P, 'sp_valhalla').ok, 'Рог ярла: без таких существ не применяется');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 't_guard', 0), b = put(G, P, 'eg_scarab', 0), c = put(G, P, 'pe_lion', 0);
    castIn(G, P, 'sp_ankh', a.u); ok(a.kw.reborn && !c.kw.reborn, 'Анх: Возрождение выбранному');
    ok(!castIn(G, P, 'sp_ankh', a.u).ok, 'Анх: на существо с Возрождением нельзя');
    P.hand = [];
    castIn(G, P, 'sp_barque'); ok(b.kw.shield && b.atk === 4 && b.hp === 2 && !a.kw.shield, 'Ладья вечности: Ордену Щит и +1/+1');
  }
  {
    const { G, P } = fresh(); P.board = [];
    castIn(G, P, 'sp_apple'); const sd1 = P.board[0]; ok(sd1 && sd1.id === 'tk_seed' && sd1.gr === 2, 'Волшебное семя: Росток, вырастет через 2 хода');
    castIn(G, P, 'sp_dusk'); ok(sd1.gr === 1 && sd1.atk === 2 && sd1.hp === 2, 'Тёплый дождь: Всходам +1/+1 и на ход быстрее');
    castIn(G, P, 'sp_dusk'); ok(sd1.id === 'tk_ent' && sd1.atk === CARD.tk_ent.atk + 2 && sd1.hp === CARD.tk_ent.hp + 2 && !sd1.gr, 'Тёплый дождь: Росток стал Древнем, усиления остались');
    ok(!castIn(G, P, 'sp_dusk').ok, 'Тёплый дождь: без Всходов не применяется');
    while (P.board.length < 7) put(G, P, 't_guard', 1);
    ok(!castIn(G, P, 'sp_apple').ok, 'Волшебное семя: на полном столе нельзя');
  }
  {
    let hi = 0, lo = 0;
    for (let i = 0; i < 30; i++) {
      const { G, P } = fresh(300 + i); const a = put(G, P, 't_guard', 0);
      castIn(G, P, 'sp_dice', a.u); const h = a.hp - 3, at = a.atk - 2;
      if (h >= 1 && h <= 6 && at === (h >= 5 ? h : 0)) { if (h >= 5) hi++; else lo++; } else hi = -99;
      P.gold = 0; castIn(G, P, 'sp_jackpot'); if (!(P.gold >= 1 && P.gold <= 6)) hi = -99;
    }
    ok(hi > 2 && lo > 8, 'Кости судьбы: здоровье по кубику, при удаче и атака; Большой куш: 1–6 золотых');
  }
  {
    const { G, P } = fresh(); put(G, P, 'jp_kappa', 0);
    castIn(G, P, 'sp_cranes'); eq(P.board.filter((x) => x.id === 'tk_hito').length, 2, 'Бумажные журавли: два Скелета');
    castIn(G, P, 'sp_parade');
    // пять Скелетов — тройка: золотой Скелет уходит в руку
    ok(P.fxl.filter((e) => e.k === 'sum').length === 3 && P.hand.some((x) => x.id === 'tk_hito' && x.g) && P.board.filter((x) => x.id === 'tk_hito').every((x) => x.atk >= 2), 'Шествие духов: три Скелета, +1/+1 Нежити (и тройка из Скелетов)');
    while (P.board.length < 7) put(G, P, 't_guard', 0);
    P.hand = []; ok(!castIn(G, P, 'sp_cranes').ok, 'Бумажные журавли: на полном столе нельзя');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'az_pochteca', 0); P.bank = 0;
    ok(castIn(G, P, 'sp_knife', a.u).ok && P.bank === TX('az_pochteca') && P.board.includes(a), 'Ритуальный нож: Жертва сработала, существо осталось');
    const b = put(G, P, 't_guard', 0), c = put(G, P, 'az_jaguar', 0);
    castIn(G, P, 'sp_altar', a.u);
    ok(!P.board.includes(a) && P.bank === 2 * TX('az_pochteca') && b.atk === 3 && b.hp === 4 && c.atk >= 5, 'Обсидиановый алтарь: жертва (и её Жертва), остальным +1/+1, Ковену +2/+2');
  }
  {
    const { G, P } = fresh(); put(G, P, 't_guard', 0);
    const n0 = P.shop.filter((x) => x.sp).length;
    castIn(G, P, 'sp_mistletoe'); ok(P.shop.filter((x) => x.sp).length === n0 + 1, 'Омела: в витрину добавилось заклинание');
    const c0 = P.casts; castIn(G, P, 'sp_beltane'); ok(P.casts - c0 === 3, `Белтайн: применил ещё два заклинания (${P.casts - c0 - 1})`);
  }
  {
    const { G, P } = fresh(); E.rollShop(G, P, true); const a = put(G, P, 'rp_spark', 0), b = put(G, P, 'pe_lion', 0);
    const s0 = P.shop.filter((x) => !x.sp).length;
    castIn(G, P, 'sp_lamp', a.u); ok(P.shop.filter((x) => !x.sp).length === s0 - 1 && a.hp > 2, 'Волшебная лампа: выбранное поглотило существо витрины');
    castIn(G, P, 'sp_jamshid'); ok(P.shop.filter((x) => !x.sp).length === s0 - 3, 'Пир Джамшида: каждое существо Драконов поглотило');
    P.shop = P.shop.filter((x) => x.sp); P.hand = []; ok(!castIn(G, P, 'sp_lamp', a.u).ok, 'Волшебная лампа: без существ в витрине нельзя');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'po_crab', 0), b = put(G, P, 't_guard', 0); P.tide = 0;
    const a0 = a.atk, b0 = b.atk;
    castIn(G, P, 'sp_conch', b.u); ok(P.tide === 1 && b.atk === b0 + 1, 'Морская раковина: Прилив +1, затем +1/+1 выбранному');
    castIn(G, P, 'sp_wave'); ok(P.tide === 3 && a.atk === a0 + 3 && b.atk === b0 + 1, 'Великая волна: Прилив +2, затем +3/+3 только Пиратам');
  }
  // цель: из витрины на существо, без цели — случайная подходящая, повтор Верховного друида — на ту же
  {
    const { G, P } = fresh(); const a = put(G, P, 't_guard', 0), b = put(G, P, 'pe_lion', 0);
    const x = { u: G.uid++, id: 'sp_rune', sp: 1 }; P.shop.push(x);
    ok(act(G, 0, { t: 'buy', u: x.u, cast: true, tg: b.u }).ok && b.kw.last && !a.kw.last, 'Купить и применить на выбранное существо');
    ok((P.fxl || []).some((e) => e.k === 'spell' && e.t === b.u), 'В журнале — цель заклинания (для луча на экране)');
    const s0 = a.hp + b.hp; castIn(G, P, 'sp_rune'); ok(a.hp + b.hp === s0 + 1, 'Без цели — случайное подходящее');
    put(G, P, 'ce_archdruid', 0); const h0 = a.hp;
    castIn(G, P, 'sp_rune', a.u); ok(a.hp === h0 + 2, 'Верховный друид: повтор — на то же существо');
    const z = put(G, P, 'az_jaguar', 0);
    castIn(G, P, 'sp_altar', z.u); ok(!P.board.includes(z) && P.board.length === 3, 'Алтарь с друидом: второй раз никого не приносит в жертву');
  }
  // случайное применение (Котёл, Белтайн, Дагда) и случайные состояния: ни одно заклинание не ломает партию
  {
    let bad = 0;
    for (let s = 0; s < 60; s++) {
      const { G, P } = fresh(200 + s); E.rollShop(G, P, true);
      const ids = Object.keys(G.pool).filter((id) => G.pool[id] > 2);
      for (let j = 0; j < (s % 8); j++) put(G, P, ids[(s * 7 + j * 13) % ids.length], (s + j) % 5 === 0 ? 1 : 0);
      for (const sp of E.SPELL_LIST) {
        try { if (!(sp.can && sp.can(P))) castIn(G, P, sp.id); P.hand = P.hand.filter((x) => !x.sp); while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u }); if (P.board.length > 7) bad++; } catch (e) { bad++; console.log('   ', sp.id, e.message); }
      }
      try { for (let j = 0; j < 5; j++) E.recruitCtx(G, P, 'hero').castRandom(); } catch (e) { bad++; console.log('    castRandom', e.message); }
    }
    eq(bad, 0, 'Все заклинания в случайных состояниях и случайно применённые — без ошибок');
  }
}
// ---------- 7-й уровень таверны ----------
console.log('7-й уровень таверны:');
{
  const T7 = E.POOL7_IDS;
  ok(T7.length === 42 && T7.every((id) => CARD[id].tier === 7 && !CARD[id].token), '42 существа 7-го уровня');
  for (const t of E.TRIBE_IDS.concat(['ne'])) ok(T7.filter((id) => CARD[id].tribe === t).length === 2, `${E.TRIBES[t].name}: два существа 7-го уровня`);
  const at6 = (seed, hero, round) => {
    const { G, P } = soloT(seed, hero);
    P.tier = 6; G.round = round || 12; P.gold = 40; P.upDisc = 0;
    return { G, P };
  };
  // без ключа 7-й уровень закрыт
  {
    const { G, P } = at6(901, 'odin');
    eq([E.maxTier(G, P), E.upLock(G, P)], [6, 'Таверна уже на высшем уровне'], 'Без знамения, Дара и героя — высший уровень 6');
    ok(!act(G, 0, { t: 'up' }).ok && P.tier === 6, 'Улучшить до 7-го нельзя');
    ok(E.upCost(P, G) === 0, 'Цена улучшения на высшем уровне — 0 (кнопки нет)');
  }
  // герой с t7: до 10-го хода нельзя, потом можно
  for (const h of ['hercules', 'athena', 'thoth']) ok(HERO[h].t7, `${HERO[h].name} открывает себе 7-й уровень`);
  ok(HERO_LIST.filter((h) => h.t7).length === 3, 'Таких героев трое');
  {
    const { G, P } = at6(902, 'hercules', 9);
    eq(E.maxTier(G, P), 7, 'Эдгар: высший уровень 7');
    eq(E.upLock(G, P), '7-й уровень откроется с 10-го хода', 'На 9-м ходу 7-й уровень ещё закрыт');
    ok(!act(G, 0, { t: 'up' }).ok, 'На 9-м ходу улучшить нельзя');
    G.round = 10;
    eq(E.upCost(P, G), RULES.upBase[7], 'Цена 7-го уровня — ' + RULES.upBase[7]);
    ok(act(G, 0, { t: 'up' }).ok && P.tier === 7, 'С 10-го хода — 7-й уровень');
    eq(E.upLock(G, P), 'Таверна уже на высшем уровне', 'Выше 7-го — нельзя');
    // витрина 7-го уровня: бывают существа 7-го
    let seen = 0;
    for (let j = 0; j < 30; j++) { E.rollShop(G, P, true); seen += P.shop.filter((x) => !x.sp && CARD[x.id].tier === 7).length; }
    ok(seen > 0, `В витрине 7-го уровня бывают существа 7-го уровня (${seen} за 30 обновлений)`);
    eq(poolTotal(G), pool0(G), 'Пул сходится с витриной 7-го уровня');
  }
  // игрок без ключа никогда не видит 7-й уровень в витрине и Раскопках
  {
    const { G, P } = at6(903, 'odin');
    let bad = 0;
    for (let j = 0; j < 40; j++) { E.rollShop(G, P, true); bad += P.shop.filter((x) => !x.sp && CARD[x.id].tier === 7).length; }
    E.discover(G, P, { tier: E.nextTier(G, P), why: 'gold' });
    bad += P.disc.filter((x) => CARD[x.id].tier === 7).length;
    eq(bad, 0, 'Без ключа: ни в витрине, ни в Раскопках «уровнем выше» нет 7-го уровня');
  }
  // золотое на 6-м уровне с открытым 7-м — Раскопки 7-го
  {
    const { G, P } = at6(904, 'athena');
    P.board = []; P.hand = [];
    for (let j = 0; j < 3; j++) put(G, P, 'gr_titan', 0, P.hand);
    E.checkTriple(G, P);
    const gm = P.hand.find((x) => x.g);
    ok(gm && act(G, 0, { t: 'play', u: gm.u, at: 0 }).ok, 'Золотое существо собрано и выставлено');
    ok(P.disc && P.disc.length && P.disc.every((x) => CARD[x.id].tier === 7), 'Золотое на 6-м уровне при открытом 7-м — Раскопки 7-го уровня');
  }
  // знамение «Седьмая таверна» — для всех
  {
    const G = newGame({ seed: 905, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), mods: { o: true }, omen: 'o_crown', autoHeroes: true });
    ok(G.players.every((p) => E.maxTier(G, p) === 7), 'Знамение «Седьмая таверна»: 7-й уровень открыт всем');
    ok(E.POOL7_IDS.every((id) => G.pool[id] === RULES.copies[7]), 'В пуле по ' + RULES.copies[7] + ' копий каждого существа 7-го уровня');
  }
  // Дар «Ключ от сокровищницы»: открывает и удешевляет; не предлагается, если уже открыт
  {
    const { G, P } = at6(906, 'odin');
    E.grantPerk(G, P, 'g_t7');
    eq([E.maxTier(G, P), E.upCost(P, G)], [7, RULES.upBase[7] - 2], 'Ключ от сокровищницы: 7-й уровень открыт, на 2 дешевле');
    let offered = 0;
    for (let j = 0; j < 60; j++) { P.choice = null; P.choiceQ = []; E.offerBoons(G, P, 2); if (P.choice.opts.some((o) => o.id === 'g_t7')) offered++; }
    eq(offered, 0, 'Ключ не предлагают, когда 7-й уровень уже открыт');
    const b = at6(907, 'odin');
    let k9 = 0;
    for (let j = 0; j < 80; j++) { b.P.choice = null; b.P.choiceQ = []; E.offerBoons(b.G, b.P, 2); if (b.P.choice.opts.some((o) => o.id === 'g_t7')) k9++; }
    ok(k9 > 0, `Ключ предлагают, пока 7-й уровень закрыт (${k9} из 80)`);
  }
  // каждое существо 7-го уровня (и золотое): выставить, бой, продать — без ошибок, пул сходится
  {
    let bad = 0;
    for (const [i, id] of T7.entries()) for (const g of [0, 1]) {
      try {
        const { G, P } = at6(1200 + i * 2 + g, 'athena'); P.tier = 7;
        P.board = []; P.hand = [];
        for (const x of ['t_guard', 'tk_hito', 'iw_pup']) put(G, P, x, 0);
        const x = put(G, P, id, g, P.hand);
        const r = act(G, 0, { t: 'play', u: x.u, at: 1 });
        if (!r.ok) { bad++; console.log('  не выставить', id, r.err); }
        while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u });
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после', id, g); }
        for (const p of G.players) p.ready = true;
        resolveRound(G);
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после боя', id, g); }
        const y = P.board.find((z) => z.id === id);
        if (y) { act(G, 0, { t: 'sell', u: y.u }); while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u }); }
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после продажи', id, g); }
      } catch (err) { bad++; console.log(id, err); }
    }
    eq(bad, 0, 'Каждое существо 7-го уровня (и золотое): Клич, бой, продажа — без ошибок, пул сходится');
  }
}
// ---------- одноразовый Яд, свой Прилив ----------
console.log('Яд, Прилив:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  // Яд одноразовый: первое существо гибнет, Яд пропадает до конца боя
  {
    const p = m('gr_medusa', { atk: 1, hp: 100 });
    const r = runCombat(sd([p]), sd([m('t_guard', { atk: 0, hp: 1000, kw: {} }), m('t_guard', { atk: 0, hp: 1000, kw: {} })]), 3);
    eq(ev(r, 'hit').filter((e) => e.poison).length, 1, 'Яд: убил одного и пропал');
    ok(ev(r, 'kw').some((e) => e.u === p.u && e.k === 'poison' && e.v === 0), 'Яд пропадает (событие для экрана)');
    eq(r.w, -1, 'Без Яда второе существо 0/1000 не убить: ничья');
  }
  {
    const p = m('gr_medusa', { atk: 1, hp: 100 });
    const r = runCombat(sd([p]), sd([m('eg_ushabti', { atk: 0, hp: 50 })]), 3);
    ok(r.w === 0 && ev(r, 'hit').some((e) => e.poison), 'Яд против Щита: Щит Яд не тратит, следующий удар убивает');
  }
  {
    // золотой Пиратский фрегат с Ядом при Приливе 5: залпы дважды по 2 урона, Ядом гибнет одно существо
    const fr = m('po_volcano', { g: 1, atk: 12, hp: 12, kw: { poison: 1 } });
    const foes = [1, 2, 3, 4, 5, 6, 7].map(() => m('t_guard', { atk: 1, hp: 20, kw: {} }));
    const r = runCombat(sd([fr], { tide: 5 }), sd(foes), 4);
    const firstAtt = r.log.findIndex((e) => e.e === 'att');
    eq(r.log.slice(0, firstAtt).filter((e) => e.e === 'die').length, 1, 'Золотой фрегат с Ядом: до первой атаки погибло одно существо, а не все');
  }
  {
    // Мантикора даёт Яд двум существам
    const r = runCombat(sd([m('ne_manticore'), m('t_guard', { kw: {} }), m('t_guard', { kw: {} })]), sd([m('t_guard', { atk: 1, hp: 30, kw: {} })]), 5);
    eq(ev(r, 'kw').filter((e) => e.k === 'poison' && e.v === 1).length, 2, 'Мантикора: Яд двум существам');
  }
  // Прилив у каждого свой: 0–5, сам не меняется
  {
    const { G, P } = soloT(10001);
    const Q = G.players[1];
    eq([P.tide, Q.tide], [1, 1], 'Новая партия: Прилив у всех 1');
    P.board = []; P.hand = []; P.tide = 0;
    const R = E.recruitCtx(G, P, null);
    const pup = put(G, P, 'po_mako', 0), turtle = put(G, P, 'po_honu', 0);
    const g0 = P.gold;
    eq([R.tideUp(3), P.tide], [3, 3], 'Прилив +3');
    ok(pup.atk === 5 && pup.hp === 5, 'Акулёнок: +1/+1 за каждую ступень подъёма');
    eq([R.tideUp(4), P.tide], [2, 5], 'Прилив не выше 5');
    eq([R.ebb(2), P.tide], [2, 3], 'Отлив 2');
    ok(turtle.atk > CARD.po_honu.atk && P.gold === g0, 'Черепаха растёт, когда Прилив меняется');
    eq([R.ebb(), P.tide], [3, 0], 'Отлив без числа — до 0');
    eq([R.ebb(1), P.tide], [0, 0], 'Ниже 0 не опускается');
    ok(Q.tide === 1, 'У соперника Прилив свой и не изменился');
    ok((P.fxl || []).some((e) => e.k === 'tide' && e.n === -3), 'В журнале — изменения Прилива (для экрана)');
    eq(viewFor(G, 0).tide, 0, 'Игрок видит свой Прилив');
  }
  {
    // Юнга, Боцман, Шлюпка, Сирена, Корабельный кок; Прилив по ходам сам не меняется
    const { G, P } = soloT(10002);
    P.board = []; P.hand = []; P.tide = 0;
    const play = (id) => { const x = E.mkMinion(G, id, 0); G.pool[id]--; P.hand.push(x); ok(act(G, 0, { t: 'play', u: x.u }).ok, 'выставили ' + CARD[id].name); return x; };
    play('po_menehune'); eq(P.tide, 1, 'Юнга: Клич — Прилив +1');
    const y = P.board[0], y0 = y.atk;
    play('po_hee'); ok(P.tide === 2 && y.atk === y0 + 2, 'Боцман: Прилив +1, затем другому +2/+2 (Прилив 2)');
    const cook = play('po_moo'); ok(P.tide === 0 && cook.atk === CARD.po_moo.atk + 3 && cook.hp === CARD.po_moo.hp + 3, 'Корабельный кок: Отлив 2 — +3/+3');
    const cook2 = play('po_moo'); ok(P.tide === 0 && cook2.atk === CARD.po_moo.atk, 'Кок без Прилива 2: ничего');
    P.board = P.board.filter((x) => x !== cook2);
    const boat = put(G, P, 'po_waka', 0);
    P.tide = 1;
    for (const p of G.players) p.ready = true;
    E.resolveRound(G);
    ok(P.tide === 3, 'Абордажная шлюпка: в конце хода Прилив 1 → 3');
    P.tide = 3; P.board = []; for (const p of G.players) p.ready = true; E.resolveRound(G);
    eq(P.tide, 3, 'Прилив по ходам сам не меняется');
  }
  {
    // в бою — свой Прилив стороны
    const cap = m('po_tiki'), a = m('po_crab'), b = m('t_guard', { kw: {} });
    const r = runCombat(sd([cap, a, b], { tide: 4 }), sd([m('t_guard', { atk: 0, hp: 99, kw: {} })], { tide: 0 }), 2);
    ok(ev(r, 'buf').some((e) => e.u === a.u && e.atk === 1 + 4 + 4) && !ev(r, 'buf').some((e) => e.u === b.u), 'Капитан при Приливе 4: Пиратам +4/+4, остальным нет');
    const r0 = runCombat(sd([m('po_taniwha'), m('po_mano')], { tide: 0 }), sd([m('t_guard', { atk: 0, hp: 99, kw: {} })]), 2);
    ok(!ev(r0, 'zap').length && !ev(r0, 'buf').length, 'Прилив 0: Пушкарь и Акула-людоед ничего не делают');
    const sh = m('po_mano');
    const r5 = runCombat(sd([sh], { tide: 5 }), sd([m('t_guard', { atk: 0, hp: 99, kw: {} })]), 2);
    ok(ev(r5, 'kw').some((e) => e.u === sh.u && e.k === 'wind' && e.v === 1), 'Акула-людоед при Приливе 5: Ярость');
  }
  {
    // бой партии: сторона берёт Прилив игрока, призрак — Прилив выбывшего
    const { G, P } = soloT(10003);
    P.board = [E.mkMinion(G, 'po_crab', 0)]; P.tide = 4;
    for (const p of G.players) p.ready = true;
    E.resolveRound(G);
    const f = G.fights[P.fight.i];
    const crab = f.log.find((e) => e.e === 'init').b[f.a === 0 ? 0 : 1].find((x) => x.id === 'po_crab');
    ok(crab && f.log.some((e) => e.e === 'buf' && e.u === crab.u && e.atk === 5 && e.hp === 7), 'В бою партии — Прилив игрока (краб +4/+4)');
  }
  {
    // Рыжебород со второй силой: Прилив +1 в начале хода
    const { G, P } = soloT(10004, 'maui'); P.pw = 1; P.tide = 0;
    for (const p of G.players) p.ready = true; E.resolveRound(G);
    eq(P.tide, 1, 'Рыжебород, «Попутный ветер»: в начале хода Прилив +1');
  }
  // переделанные карты (19.12.2026)
  {
    // Аббат монастыря: возродившееся существо получает прибавку
    const ab = m('eg_khepri', { atk: 0, hp: 50 }), sc = m('eg_scarab', { atk: 1, hp: 1 });
    const r = runCombat(sd([sc, ab]), sd([m('t_guard', { atk: 5, hp: 99, kw: {} })]), 2);
    const rb = ev(r, 'sum').find((e) => e.reborn);
    ok(rb && ev(r, 'buf').some((e) => e.u === rb.m.u && e.atk === CARD.eg_scarab.atk + TX('eg_khepri')), 'Аббат монастыря: возродившееся существо получает прибавку');
    // Северная травница: Посмертие — существам с Посмертием +1/+1
    // Костяной барабанщик: два Скелета; Комендант: Ополченец с Провокацией
    const r4 = runCombat(sd([m('jp_kappa')]), sd([m('t_guard', { atk: 0, hp: 9, kw: {} })]), 2);
    eq(ev(r4, 'sum').filter((e) => e.m.id === 'tk_hito').length, 2, 'Костяной барабанщик: два Скелета в начале боя');
    const r5 = runCombat(sd([m('gr_hydra')]), sd([m('t_guard', { atk: 1, hp: 99, kw: {} })]), 2);
    ok(ev(r5, 'sum').some((e) => e.m.id === 'tk_head' && e.m.kw.taunt), 'Комендант крепости: Ополченец с Провокацией');
  }
  {
    const { G, P } = soloT(10005);
    P.board = []; P.hand = [];
    const play = (id) => { const x = E.mkMinion(G, id, 0); if (!CARD[id].token) G.pool[id]--; P.hand.push(x); act(G, 0, { t: 'play', u: x.u }); return x; };
    const t1 = put(G, P, 't_guard', 0);
    play('gr_spartan'); ok(t1.kw.thorns, 'Колючий стражник: Шипы существу с Провокацией');
    const co = put(G, P, 'gr_coach', 0), x0 = t1.atk;
    play('t_cry'); ok(t1.atk >= x0 + 1 && co.atk >= CARD.gr_coach.atk + 1, 'Королевский маршал: после Клича — всем вашим существам +1/+1');
    // Укротитель драконов: два Дракона поглощают
    P.board = []; P.hand = []; E.rollShop(G, P, true);
    const d1 = put(G, P, 'pe_lion', 0), d2 = put(G, P, 'rp_picky', 0), s0 = P.shop.filter((x) => !x.sp).length;
    play('pe_cupbearer');
    ok(P.shop.filter((x) => !x.sp).length === s0 - 2 && d1.atk > CARD.pe_lion.atk && d2.atk > CARD.rp_picky.atk, 'Укротитель драконов: два Дракона поглощают');
  }
  {
    // Свежая могила и Лич: стол полон — вместо Скелета усиление Нежити
    const { G, P } = soloT(10006);
    P.board = []; P.hand = [];
    const gr = put(G, P, 'jp_zashiki', 0), li = put(G, P, 'jp_ryujin', 0);
    for (const id of ['jp_tengu', 'jp_nekomata', 'jp_raiju', 'jp_nue', 'jp_umibozu']) put(G, P, id, 0);
    const g0 = gr.atk + li.atk;
    for (const p of G.players) p.ready = true; resolveRound(G);
    ok(P.board.length === 7 && !P.board.some((x) => x.id === 'tk_hito') && gr.atk + li.atk > g0 + 2, 'Свежая могила и Лич при полном столе: усиливают Нежить');
  }
}

console.log('Дары фракций, Подвиги, Знамения, Реликвии:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  const { PERK, QUEST, OMEN, RELIC } = E;
  const PK = (o) => ({ perk: Object.assign({ sh: 0, a: 0, h: 0, dr: 0 }, o) });
  ok(E.TRIBE_IDS.filter((t) => t !== 'ne').every((t) => E.tribePerk(t, 1) && E.tribePerk(t, 2)), 'У каждой из 12 фракций — малый и великий Дар');
  ok(E.PERK_LIST.filter((p) => p.tr).every((p) => p.cost >= 1 && p.cost <= 5), 'Дары фракций стоят 1–5');
  // ---- выровненные Дары ----
  {
    const { G, P } = soloT(1101, 'hercules');
    P.board = []; P.hand = []; P.perks = ['p_sell']; P.sold = 0;
    const xs = [0, 1, 2].map(() => put(G, P, 't_guard', 0));
    const g0 = P.gold;
    for (const x of xs) act(G, 0, { t: 'sell', u: x.u });
    eq(P.gold - g0, 3 * RULES.sell + 2, 'Весы торговца: +1 только у первых двух продаж за ход');
  }
  {
    const { G, P } = soloT(1102, 'freya');
    P.board = []; P.hand = []; P.perks = ['p_bless', 'g_roll'];
    const a = put(G, P, 't_guard', 0);
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    eq(a.atk - CARD.t_guard.atk, 1, 'Утренняя молитва: два разных существа по +1/+1 (одно на столе — один раз)');
    eq(P.freeRef, 3, 'Зачарованный мешок: три бесплатных обновления');
  }
  // ---- Дары фракций: предложение ----
  {
    const { G, P } = soloT(1103, 'hercules');
    P.board = []; P.hand = [];
    for (let i = 0; i < 3; i++) put(G, P, 't_guard', 0);
    let fine = true, f2 = true;
    for (let i = 0; i < 20; i++) {
      P.choice = null; P.choiceQ = []; E.offerBoons(G, P, 1);
      const o = P.choice.opts;
      if (!(o.some((x) => x.id === 'f_gr1') && o.some((x) => x.cost <= 1) && new Set(o.map((x) => x.id)).size === 4 && o.filter((x) => PERK[x.id].tr).length === 1)) fine = false;
      P.choice = null; P.choiceQ = []; E.offerBoons(G, P, 2);
      if (!P.choice.opts.some((x) => x.id === 'f_gr2')) f2 = false;
    }
    ok(fine, '3 Рыцаря на столе — среди четырёх малых Даров ровно один Дар Рыцарей, вариант за 0–1 остаётся');
    ok(f2, '…и великий Дар Рыцарей на 9-м ходу');
    P.board.pop();
    let any = false;
    for (let i = 0; i < 30; i++) { P.choice = null; P.choiceQ = []; E.offerBoons(G, P, 1); if (P.choice.opts.some((o) => PERK[o.id].tr)) any = true; }
    ok(!any, 'Меньше 3 существ фракции — Даров фракции нет');
    P.board = []; for (let i = 0; i < 3; i++) put(G, P, 'tk_hito', 0);
    any = false;
    for (let i = 0; i < 30; i++) { P.choice = null; P.choiceQ = []; E.offerBoons(G, P, 1); if (P.choice.opts.some((o) => PERK[o.id].tr)) any = true; }
    ok(!any, 'Жетоны для Дара фракции не считаются');
    P.choice = null;
  }
  // ---- Дары фракций: действие ----
  {
    const { G, P } = soloT(1104, 'hercules');
    const clean = (perks) => { P.board = []; P.hand = []; P.perks = perks; P.flash = []; P.fxl = []; };
    clean(['f_gr1']);
    const k = put(G, P, 't_guard', 0, P.hand), n = put(G, P, 't_undead', 0, P.hand);
    act(G, 0, { t: 'play', u: k.u }); act(G, 0, { t: 'play', u: n.u });
    ok(k.atk === CARD.t_guard.atk + 2 && k.hp === CARD.t_guard.hp + 2 && n.atk === CARD.t_undead.atk, 'Рыцарская присяга: выставленный Рыцарь +2/+2, другие — нет');
    clean(['f_gr2']);
    const h = put(G, P, 't_guard', 0), sat = put(G, P, 't_cry', 0, P.hand);
    act(G, 0, { t: 'play', u: sat.u });
    eq(h.atk - CARD.t_guard.atk, 2, 'Королевский указ: Клич Рыцаря срабатывает дважды');
    clean(['f_gr2']);
    put(G, P, 't_guard', 0);
    const kod = put(G, P, 'jp_kodama', 0, P.hand);
    act(G, 0, { t: 'play', u: kod.u });
    eq(P.board.filter((x) => x.id === 'tk_hito').length, 1, 'Королевский указ: Кличи других фракций — один раз');
    clean(['f_jp1']);
    E.perkFx(G, P, 'eot');
    ok(P.board.length === 1 && P.board[0].id === 'tk_hito' && P.board[0].atk === 2 && P.board[0].hp === 2, 'Могильный холод: в конце хода — Скелет 2/2');
    const ug = P.board[0];
    for (let i = 0; i < 6; i++) put(G, P, 't_guard', 0);
    E.perkFx(G, P, 'eot');
    ok(P.board.length === 7 && ug.atk === 3 && ug.hp === 3, 'Могильный холод: места нет — существо Нежити +1/+1');
    clean(['f_jp2']);
    const kd = put(G, P, 'jp_kodama', 0, P.hand);
    act(G, 0, { t: 'play', u: kd.u });
    const sk = P.board.find((x) => x.id === 'tk_hito');
    ok(sk && sk.atk === 2 && sk.hp === 2, 'Некрополь: призванный в таверне Скелет 2/2');
    clean(['f_az1']);
    const pr = put(G, P, 'az_priest', 0), x1 = put(G, P, 't_guard', 0);
    act(G, 0, { t: 'sell', u: x1.u });
    eq([pr.atk, pr.hp], [CARD.az_priest.atk + 2, CARD.az_priest.hp + 2], 'Кровавая метка: после продажи существо Ковена +2/+2');
    clean(['f_az2']);
    const h3 = put(G, P, 't_guard', 0), cat = put(G, P, 'az_ahuizotl', 0);
    act(G, 0, { t: 'sell', u: cat.u });
    eq(h3.atk - CARD.t_guard.atk, 4, 'Шабаш: «Жертва» Чёрного кота дважды');
    clean(['f_ce1']);
    const sp0 = P.shop.filter((x) => x.sp).length;
    G.round = 3; E.perkFx(G, P, 'sot');
    const sp1 = P.shop.filter((x) => x.sp).length;
    G.round = 2; E.perkFx(G, P, 'sot');
    ok(sp1 === sp0 && P.shop.filter((x) => x.sp).length === sp0 + 1, 'Свиток мага: в чётный ход ещё одно заклинание в витрине');
    clean(['f_ce2']);
    const h4 = put(G, P, 't_guard', 0);
    E.castSpell(G, P, 'sp_bless', 'hero');
    eq(h4.atk - CARD.t_guard.atk, 4, 'Магическая академия: заклинание срабатывает дважды');
    clean(['f_pe1']);
    const ln = put(G, P, 'pe_lion', 0), n0 = P.shop.filter((x) => !x.sp).length;
    E.perkFx(G, P, 'sot');
    ok(P.shop.filter((x) => !x.sp).length === n0 - 1 && ln.atk > CARD.pe_lion.atk, 'Драконий голод: в начале хода Дракон поглощает существо витрины');
    clean(['f_pe2']);
    const ln2 = put(G, P, 'pe_lion', 0);
    P.shop = [E.mkMinion(G, 't_guard', 0)];
    E.recruitCtx(G, P, 'hero').consume(ln2);
    eq([ln2.atk, ln2.hp], [CARD.pe_lion.atk + CARD.t_guard.atk, CARD.pe_lion.hp + CARD.t_guard.hp], 'Драконья кровь: поглощение целиком');
    clean(['f_po1']);
    P.tide = 1;
    E.perkFx(G, P, 'sot');
    eq(P.tide, 2, 'Морской волк: Прилив +1 в начале хода');
    clean(['f_po2']);
    const cr = put(G, P, 'po_crab', 0);
    E.recruitCtx(G, P, 'hero').tideUp(1);
    E.recruitCtx(G, P, 'hero').ebb(1);
    eq(cr.atk - CARD.po_crab.atk, 2, 'Буря: Прилив поднялся и спал — Пираты дважды +1/+1');
    clean([]);
  }
  {
    const { G, P } = soloT(1105, 'hercules');
    P.board = []; P.hand = []; P.perks = ['f_sl2'];
    const sd = put(G, P, 'tk_seed', 0); E.hurryAll(G, P, 2);
    ok(sd.id === 'tk_ent' && sd.atk === CARD.tk_ent.atk + 5 && sd.hp === CARD.tk_ent.hp + 5, 'Вечная весна: Всход, вырастая, получает ещё +5/+5');
  }
  {
    const { G, P } = soloT(1106, 'hercules');
    P.board = []; P.hand = []; P.perks = ['f_sl1'];
    G.round = 5; E.perkFx(G, P, 'sot'); eq(P.board.length, 0, 'Лесной питомник: в нечётный ход — ничего');
    G.round = 6; E.perkFx(G, P, 'sot'); eq(P.board.map((x) => x.id), ['tk_seed'], 'Лесной питомник: в чётный ход — Росток');
    // кубик: Заячья лапка — только Гоблину и не больше 6; Счастливый кубик — число в среднем больше
    P.board = []; P.perks = ['f3_gb1'];
    const gb = put(G, P, 'gb_brat', 0), kn = put(G, P, 'gr_athlete', 0), k0 = kn.hp;
    let bad = 0;
    for (let i = 0; i < 40; i++) { const h = gb.hp, a = gb.atk; E.perkFx(G, P, 'eot'); if (gb.hp - h < 1 || gb.hp - h > 6 || gb.atk < a) bad++; }
    ok(!bad && kn.hp === k0, 'Заячья лапка: Гоблин получает от 1 до 6 здоровья, другие фракции — нет');
    const avg = (perks) => { P.perks = perks; let t = 0; for (let i = 0; i < 1500; i++) t += E.recruitCtx(G, P, 'hero').dice(gb); return t / 1500; };
    const one = avg([]), two = avg(['f3_gb2']);
    ok(Math.abs(one - 3.5) < 0.2 && Math.abs(two - 161 / 36) < 0.2, `Счастливый кубик: лучшее из двух бросков (в среднем ${one.toFixed(2)} → ${two.toFixed(2)})`);
  }
  // бой
  {
    const a = m('t_guard', { atk: 1, hp: 1, kw: {} });
    const r3 = runCombat(sd([a], PK({ rebL: 1 })), sd([m('t_guard', { atk: 5, hp: 50, kw: {} })]), 3);
    ok(ev(r3, 'kw').some((e) => e.u === a.u && e.k === 'reborn' && e.v === 1) && ev(r3, 'sum').some((e) => e.reborn && e.s === 0), 'Обет: крайнее левое существо получает Возрождение');
    const r4 = runCombat(sd([m('eg_scarab')], PK({ rebSh: 1 })), sd([m('t_guard', { atk: 5, hp: 50, kw: {} })]), 3);
    const rb = ev(r4, 'sum').find((e) => e.reborn);
    ok(rb && rb.m.kw.shield, 'Святая вера: возродившееся существо — со Щитом');
    const r5 = runCombat(sd([m('jp_kappa')], PK({ sum: 1 })), sd([m('t_guard', { atk: 0, hp: 50, kw: {} })]), 3);
    const sm = ev(r5, 'sum').map((e) => e.m.u);
    ok(sm.length === 2 && sm.every((u) => ev(r5, 'buf').some((e) => e.u === u && e.atk === 2 && e.hp === 2)), 'Некрополь: призванные в бою Скелеты 2/2');
  }
  // ---- Подвиги ----
  {
    const G = newGame({ seed: 1110, players: NAMES8(), tribes: E.TRIBE_IDS.slice(0, 5), mods: { q: 1 } });
    const P = G.players[0];
    act(G, 0, { t: 'hero', id: P.heroOpts[0] });
    while (G.round < 3) { for (const p of G.players) p.ready = true; resolveRound(G); }
    const c = P.choice;
    ok(c && c.k === 'quest' && c.opts.map((o) => o.d).join() === '1,2,3' && c.opts.every((o) => QUEST[o.id].d === o.d), 'Подвиги: лёгкая, средняя и трудная задача');
    ok(c && PERK[c.opts[0].r].lv === 1 && PERK[c.opts[1].r].lv === 2 && PERK[c.opts[2].r].lv === 2 && c.opts[2].g === E.QUEST_GOLD && !c.opts[0].g && !c.opts.some((o) => PERK[o.r].tr),
      'Награды: малый Дар, великий, великий и золото; Даров фракций в наградах нет');
    ok(G.players.filter((p) => p.bot).every((p) => p.quest && p.quest.d), 'Боты берут Подвиг новых правил');
  }
  {
    const { G, P } = soloT(1112, 'hercules');
    P.quest = { id: 'q_sell', n: 0, need: 2, r: 'p_armor', done: 0, d: 1 };
    const a0 = P.armor;
    P.board = []; P.hand = [];
    const xs = [put(G, P, 't_guard', 0), put(G, P, 't_guard', 0)];
    for (const x of xs) act(G, 0, { t: 'sell', u: x.u });
    ok(P.quest.done && P.armor === a0 + 5, 'Лёгкий Подвиг: награда — малый Дар');
    P.quest = { id: 'q_t5', n: 0, need: 3, r: 'g_armor', done: 0, d: 3, g: 4 };
    P.tier = 2; P.upDisc = 99;
    const g0 = P.gold;
    act(G, 0, { t: 'up' });
    ok(P.quest.done && P.gold === g0 + 4 && perkN(P, 'g_armor') === 1, 'Трудный Подвиг: великий Дар и 4 золотых сразу');
    P.quest = { id: 'q_full', n: 0, need: 3, r: 'p_armor', done: 0, d: 1 };
    P.board = []; for (let i = 0; i < 3; i++) put(G, P, 't_guard', 0);
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(P.quest.done, 'Задача «закончите ход с…» засчитывается в конце хода');
  }
  {
    const { G, P } = soloT(1113, 'hercules');
    P.board = []; P.hand = [];
    put(G, P, 'jp_kodama', 0); put(G, P, 'jp_tanuki', 0);
    let mine = 0, other = 0;
    for (let i = 0; i < 40; i++) { P.choice = null; P.choiceQ = []; E.offerQuests(G, P); const q = QUEST[P.choice.opts[1].id]; if (q.tr === 'jp') mine++; else if (q.tr) other++; }
    ok(mine > 10 && !other, 'Средний Подвиг — часто задача своей фракции (2 существа), чужих фракций — нет');
    P.choice = null;
    const tri = E.QUEST_LIST.filter((q) => q.tr);
    ok(tri.length >= 10 && tri.every((q) => q.d === 2) && E.QUEST_LIST.filter((q) => q.d === 3).length >= 5 && E.QUEST_LIST.filter((q) => q.d === 1).length >= 6, 'Задач: фракций 10+, трудных 5+, лёгких 6+');
  }
  {
    const r = runCombat(sd([m('t_guard', { atk: 10, hp: 10, kw: {} })]), sd([m('t_guard', { atk: 1, hp: 1, kw: {} }), m('t_guard', { atk: 1, hp: 1, kw: {} })]), 2);
    const fs = E.fightStats(r.log);
    ok(r.w === 0 && fs.die[0] === 0 && fs.die[1] === 2, 'Счёт боя для задач: погибшие по сторонам');
    const r2 = runCombat(sd([m('t_undead', { atk: 1, hp: 1 })]), sd([m('t_guard', { atk: 5, hp: 50, kw: {} })]), 2);
    const f2 = E.fightStats(r2.log);
    ok(f2.dr[0] === 1 && f2.die[0] === 2, '…и погибшие с Посмертием');
    const r3 = runCombat(sd([m('eg_scarab')]), sd([m('t_guard', { atk: 5, hp: 50, kw: {} })]), 2);
    eq(E.fightStats(r3.log).reb[0], 1, '…и возрождения');
  }
  // ---- Знамения ----
  {
    let n = 0, perkOk = null, bad = 0;
    for (let sdn = 1120; sdn < 1150 && (n < 6 || perkOk == null); sdn++) {
      const G = newGame({ seed: sdn, players: NAMES8(2).map((p) => Object.assign(p, { bot: 2 })), tribes: E.TRIBE_IDS.slice(0, 5), mods: { o: 1 } });
      while (G.round < 8 && G.phase === 'recruit') resolveRound(G);
      if (G.round !== 8) continue;
      n++;
      if (!G.omen2 || G.omen2 === G.omen || E.OMEN2_NO.includes(G.omen2)) bad++;
      if (G.omen2 && OMEN[G.omen2].perk && perkOk == null) perkOk = E.aliveP(G).every((p) => perkN(p, OMEN[G.omen2].perk) >= 1);
    }
    ok(n >= 6 && !bad, 'Второе знамение на 8-м ходу: не то же, не «с начала партии»');
    ok(perkOk === true, 'Второе знамение с Даром — Дар у всех живых');
    const G = newGame({ seed: 1151, players: NAMES8(), mods: { o: 1 }, omen: 'o_blood' });
    ok(!G.omen2 && E.omenOn(G, 'o_blood') && !E.omenOn(G, 'o_fire'), 'omenOn: первое знамение');
    G.omen2 = 'o_fire';
    ok(E.omenOn(G, 'o_fire'), 'omenOn: второе знамение');
  }
  {
    const { G, P } = soloT(1152, 'hercules');
    G.omen = 'o_spoils';
    P.board = []; P.hand = [];
    const x = put(G, P, 't_guard', 0); x.atk = 60; x.hp = 60;
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(P.won === 1 && P.gold === P.maxGold + 1, 'Военная добыча: победитель +1 золотой в следующем ходу');
  }
  {
    const { G, P } = soloT(1153, 'hercules');
    G.omen = 'o_truce';
    P.board = []; P.hand = [];
    const x = put(G, P, 't_guard', 0); x.atk = 60; x.hp = 60;
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    const f = G.fights.find((y) => y.a === 0 || y.b === 0);
    ok(P.won === 1 && f.dmg === 1, 'Перемирие: урон на 2 меньше, но не меньше 1 (2 → 1)');
  }
  {
    const om = (o) => ({ om: o });
    const r1 = runCombat(sd([m('tk_hito')], om(['o_fire'])), sd([m('t_guard', { atk: 1, hp: 5, kw: {} })], om(['o_fire'])), 2);
    ok(r1.w === 1 && ev(r1, 'hit').filter((e) => e.d === 1).length >= 2 && ev(r1, 'att').length === 0, 'Огненный дождь: 1 урона всем в начале боя');
    const a = m('t_guard', { atk: 1, hp: 9, kw: {} }), b = m('t_guard', { atk: 3, hp: 9, kw: {} });
    const r2 = runCombat(sd([a, b], Object.assign(om(['o_storm', 'o_venom', 'o_ghosts', 'o_hunt']), { tier: 3 })), sd([m('t_guard', { atk: 0, hp: 50, kw: {} })]), 2);
    const kws = ev(r2, 'kw').filter((e) => e.v);
    ok(kws.some((e) => e.k === 'wind') && kws.some((e) => e.k === 'poison') && kws.some((e) => e.u === b.u && e.k === 'reborn'), 'Гроза, Змеиный яд, Призрачная ночь (крайнее правое)');
    ok(ev(r2, 'buf').some((e) => e.u === b.u && e.atk === 6 && e.hp === 12), 'Большая охота: самое сильное +3/+3 при таверне 3-го уровня');
  }
  {
    const { G, P } = soloT(1154, 'babayaga');
    G.omen = 'o_heroes';
    eq(E.powerState(G, P).cost, HERO.babayaga.power.cost - 1, 'Век героев: сила героя на 1 дешевле');
    G.omen = 'o_scrolls';
    ok(E.buyCost(P, { sp: 1, id: 'sp_omen' }, G) === 2 && E.buyCost(P, { sp: 1, id: 'sp_coin' }, G) === 1, 'Великая библиотека: заклинание на 1 дешевле, не дешевле 1');
    G.omen = 'o_builders';
    P.board = []; P.hand = [];
    const d0 = P.upDisc;
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    eq(P.upDisc - d0, 2, 'Великая стройка: улучшение дешевеет на 2 за ход');
    G.omen = 'o_fair';
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    const s0 = P.shop.find((x) => !x.sp);
    ok(P.cheap === 1 && E.buyCost(P, s0, G) === RULES.buy - 1, 'Базарный день: первое существо на 1 дешевле');
    P.gold = 30;
    act(G, 0, { t: 'buy', u: s0.u });
    eq(E.buyCost(P, P.shop.find((x) => !x.sp), G), RULES.buy, '…а второе — по обычной цене');
  }
  {
    const { G, P } = soloT(1155, 'hercules');
    G.omen = 'o_bells';
    P.board = []; P.hand = [];
    put(G, P, 't_dawn', 0);
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    eq(P.gold, P.maxGold + 2, 'Колокольный звон: «В начале хода» дважды');
    G.omen = 'o_gifts';
    while (G.round < 4) { P.disc = null; P.discQ = []; for (const p of G.players) p.ready = true; resolveRound(G); }
    const d4 = !!P.disc;
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(!d4 && G.round === 5 && P.disc && P.disc.length, 'Дары небес: Раскопки на 5-м ходу');
  }
  // ---- Реликвии ----
  {
    eq([E.relicBonus('r_cloak', 1), E.relicBonus('r_cloak', 2), E.relicBonus('r_tower', 3), E.relicBonus('r_mirror', 1), E.relicBonus('r_mirror', 3), E.relicBonus('r_feather', 2), E.relicBonus('r_sword', 3)], [3, 5, 0, 0, 0, 4, 0], 'Прибавка реликвий: b и ступень');
    const { G, P } = soloT(1160, 'hercules');
    P.board = []; P.hand = [];
    const x = put(G, P, 't_guard', 0);
    E.attachRelic(G, P, x, { id: 'r_bones', lv: 1 });
    eq(x.dr, ['skel', 'skel'], 'Костяной амулет: два Призрачных воина');
    const y = put(G, P, 't_undead', 0);
    E.attachRelic(G, P, y, { id: 'r_tower', lv: 2 });
    ok(y.kw.taunt && y.hp === CARD.t_undead.hp + 8 && y.atk === CARD.t_undead.atk + 2, 'Башенный щит 2-й ступени: Провокация и +2/+8');
    const z = put(G, P, 't_guard', 0); z.rel = [{ id: 'r_loot', lv: 2 }];
    act(G, 0, { t: 'sell', u: x.u });
    eq(z.atk - CARD.t_guard.atk, 2, 'Кошель мародёра 2-й ступени: после продажи +2/+2');
    z.rel = [{ id: 'r_lantern', lv: 1 }];
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    eq(P.freeRef, 1, 'Фонарь искателя: бесплатное обновление в начале хода');
    P.choice = null;
  }
  {
    const big = m('t_guard', { atk: 10, hp: 10, kw: {}, dr: ['mirror'] });
    const r = runCombat(sd([big]), sd([m('t_guard', { atk: 30, hp: 100, kw: {} })]), 2);
    const s = ev(r, 'sum').find((e) => e.s === 0);
    ok(s && s.m.atk === 5 && s.m.hp === 5 && !Object.keys(s.m.kw).length && ev(r, 'sum').filter((e) => e.s === 0).length === 1, 'Зеркало-двойник: одна копия с половиной атаки и здоровья');
    const f = m('t_guard', { atk: 2, hp: 50, kw: {}, rel: [{ id: 'r_fang', lv: 1 }] });
    const r2 = runCombat(sd([f]), sd([m('t_guard', { atk: 0, hp: 50, kw: {} })]), 2);
    ok(ev(r2, 'buf').some((e) => e.u === f.u && e.atk === 4 && e.hp === 52), 'Клык вампира: после своей атаки +2/+2');
    const th = m('t_guard', { atk: 1, hp: 50, kw: {}, rel: [{ id: 'r_thief', lv: 2 }] }), en = m('t_guard', { atk: 7, hp: 50, kw: {} });
    const r3 = runCombat(sd([th]), sd([en]), 2);
    ok(ev(r3, 'buf').some((e) => e.u === en.u && e.atk === 3) && ev(r3, 'buf').some((e) => e.u === th.u && e.atk === 5), 'Перчатка вора 2-й ступени: забирает 4 атаки');
    const tt = m('t_guard', { atk: 1, hp: 50, kw: {}, rel: [{ id: 'r_totem', lv: 1 }] }), k1 = m('t_cry', { atk: 1, hp: 50, kw: {} }), o1 = m('t_undead', { atk: 1, hp: 50, kw: {} });
    const cw = m('ne_carto', { atk: 1, hp: 50, kw: {}, rel: [{ id: 'r_crownw', lv: 1 }] });
    const r4 = runCombat(sd([tt, k1, o1, cw]), sd([m('t_guard', { atk: 0, hp: 50, kw: {} })]), 2);
    const bf = ev(r4, 'buf');
    ok(bf.some((e) => e.u === k1.u && e.hp === 51) && !bf.some((e) => e.u === o1.u && e.hp === 51), 'Тотем рода: +1/+1 только своей фракции');
    ok([tt, k1, o1, cw].every((x) => bf.some((e) => e.u === x.u && e.atk >= 2)), 'Корона полководца: всем +1/+0');
    const sk = m('t_guard', { atk: 0, hp: 50, kw: {}, rel: [{ id: 'r_skull', lv: 1 }] });
    const r5 = runCombat(sd([m('t_guard', { atk: 1, hp: 1, kw: {} }), sk]), sd([m('t_guard', { atk: 5, hp: 200, kw: {} })]), 2);
    ok(ev(r5, 'buf').some((e) => e.u === sk.u && e.atk === 1), 'Череп предка: погиб союзник — +1/+1');
  }
  {
    const G = newGame({ seed: 1170, players: NAMES8(), mods: { q: 1, b: 1 } });
    const P = G.players[0];
    act(G, 0, { t: 'hero', id: P.heroOpts[0] });
    G.players[1].perks = ['p_gold']; G.players[1].quest = { id: 'q_buy', n: 3, need: 10, r: 'p_armor', done: 0, d: 1 };
    const v = viewFor(G, 0);
    ok(v.players[1].perks.join() === 'p_gold' && v.players[1].quest.need === 10 && v.omen2 === null, 'Вид игрока: Дары и Подвиг соперников видны');
    const G0 = newGame({ seed: 1171, players: NAMES8() });
    ok(!('perks' in viewFor(G0, 0).players[1]), '…а без модуля их нет');
  }
}

// ---------- Оборотни, Гильдия, Гномы и существа 7-го уровня ----------
console.log('Охота, вещи, Каменная кожа, существа 7-го уровня:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  const h0 = (o) => m('t_guard', Object.assign({ atk: 0, hp: 1, kw: {} }, o || {}));
  // ---- версия правил: прежних карт и партий больше нет (решение владельца от 22.12.2026) ----
  ok(E.GAME_V === 15 && [undefined, 1, 5, 12, 13, 14].every((v) => !E.gameOk({ v })) && !E.gameOk(null) && E.gameOk(newGame({ seed: 12000, players: NAMES8() })), 'Продолжаются только партии нынешней версии правил');
  ok([E.CARD_LIST, E.SPELL_LIST, HERO_LIST, E.PERK_LIST, E.QUEST_LIST, E.OMEN_LIST, E.RELIC_LIST].every((l) => l.every((x) => !['v', 'gone', 'old', 'n0', 'gtext3', 'text8'].some((k) => k in x))), 'В данных нет пометок прежних версий');
  ok(NEWC.filter((c) => c.tier === 7).length === 42, 'На 7-м уровне — 42 существа');
  {
    const G = newGame({ seed: 12100, players: NAMES8(), tribes: ['in', 'me', 'cn', 'gr', 'no'] });
    ok(NEWC.filter((c) => ['in', 'me', 'cn'].includes(c.tribe) && !c.token && !c.grown).every((c) => G.pool[c.id] === RULES.copies[c.tier]), 'Новые существа трёх фракций — в пуле новой партии');
    const P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); P.tier = 6;
    const got = new Set();
    for (let i = 0; i < 300; i++) { E.rollShop(G, P, true); for (const x of P.shop) if (x.sp) got.add(x.id); }
    ok([...got].every((id) => !E.SPELL[id].item), 'В витрине нет вещей');
    ok(['sp_bloodmoon', 'sp_order', 'sp_stonerune'].every((id) => got.has(id)), 'Новые заклинания фракций выпадают');
  }
  // ---- Каменная кожа ----
  {
    const g = m('rp_wallgnome', { atk: 0, hp: 10 });
    const r = runCombat(sd([g]), sd([m('t_guard', { atk: 5, hp: 50, kw: {} })]), 3);
    ok(ev(r, 'hit').filter((h) => h.u === g.u).every((h) => h.d === 3 && h.st), 'Каменная кожа: 5 урона → 3');
    const g2 = m('rp_wallgnome', { atk: 0, hp: 10 });
    const r2 = runCombat(sd([g2]), sd([m('t_guard', { atk: 1, hp: 50, kw: {} })]), 3);
    ok(ev(r2, 'hit').filter((h) => h.u === g2.u).every((h) => h.d === 1), 'Каменная кожа: 1 урон остаётся 1');
    const g3 = m('rp_wallgnome', { atk: 0, hp: 10 });
    const r3 = runCombat(sd([g3]), sd([m('t_guard', { atk: 1, hp: 50, kw: { poison: 1 } })]), 3);
    ok(ev(r3, 'die').some((d) => d.u === g3.u), 'Каменная кожа: Яд всё равно убивает');
    // Хозяин горы: сбережённое получает атаковавший
    const lord = m('dw_lord'), att = m('t_guard', { atk: 6, hp: 50, kw: {} });
    const r4 = runCombat(sd([lord]), sd([att]), 4);
    ok(ev(r4, 'zap').some((z) => z.k === 'stone' && z.t === att.u) && ev(r4, 'hit').some((h) => h.u === att.u && h.d === 3), 'Хозяин горы: 6 урона → 3 ему, 3 — атаковавшему');
    // закалка: Бывалый гном навсегда +1/+1, до 2 раз
    const hd = m('dw_hardened', { atk: 0, hp: 40 });
    const r5 = runCombat(sd([hd]), sd([m('t_guard', { atk: 2, hp: 99, kw: {} })]), 5);
    ok(r5.perm[0][hd.u] && r5.perm[0][hd.u].a === 2 && r5.perm[0][hd.u].h === 2, 'Бывалый гном: навсегда +1/+1 за каждое ранение, не больше 2 раз за бой');
  }
  // ---- Охота и Добыча ----
  {
    const pup = m('iw_pup');
    const r = runCombat(sd([pup]), sd([h0()]), 1);
    ok(r.prey[0] === 1 && r.perm[0][pup.u] && r.perm[0][pup.u].a === 1 && r.perm[0][pup.u].h === 1, 'Охота: убил — навсегда +1/+1 и Добыча +1');
    const pup2 = m('iw_pup');
    const r2 = runCombat(sd([pup2, m('iw_bloodpriest')]), sd([h0()]), 1);
    ok(r2.perm[0][pup2.u] && r2.perm[0][pup2.u].a === 2, 'Жрец кровавой луны: Охота даёт вдвое больше');
    const pup3 = m('iw_pup');
    const r3 = runCombat(sd([pup3], { perk: { sh: 0, a: 0, h: 0, dr: 0, hunt: 1 } }), sd([h0()]), 1);
    ok(r3.perm[0][pup3.u] && r3.perm[0][pup3.u].a === 2, 'Дар «Вечная охота»: на +1/+1 больше');
    const pup4 = m('iw_pup', { atk: 5, hp: 50 });
    const r4 = runCombat(sd([pup4]), sd([h0(), h0(), h0()]), 1);
    ok(r4.prey[0] === 3 && r4.perm[0][pup4.u].a === 3, 'Охота: три убийства — +3/+3 и Добыча 3');
    // без Охоты — ничего навсегда
    const r5 = runCombat(sd([m('t_guard', { atk: 5, hp: 50, kw: {} })]), sd([h0()]), 1);
    ok(!Object.keys(r5.perm[0]).length && !r5.prey[0], 'Без Охоты убийство ничего не даёт навсегда');
    // Король волков: убитые охотниками не срабатывают
    const k = m('iw_pup', { atk: 5, hp: 50 });
    const r6 = runCombat(sd([k, m('iw_wolfking', { atk: 0 })]), sd([m('t_guard', { atk: 0, hp: 1, kw: { reborn: 1 } })]), 2);
    ok(ev(r6, 'mute').length === 1 && !ev(r6, 'sum').length, 'Король волков: убитое охотником не возрождается');
    // Неутомимый охотник: убив, атакует снова
    const et = m('iw_eternal');
    const r7 = runCombat(sd([et]), sd([h0(), h0(), h0()]), 1);
    const at7 = ev(r7, 'att').filter((a) => a.u === et.u);
    const all7 = ev(r7, 'att'), i7 = all7.findIndex((a) => a.u === et.u);
    ok(at7.length === 3 && all7.slice(i7, i7 + 3).every((a) => a.u === et.u), 'Неутомимый охотник: убил — сразу атакует снова');
    // Кровожадный зверь: убив, восстанавливает здоровье
    const bb = m('iw_bloodbeast');
    const r8 = runCombat(sd([bb]), sd([m('t_guard', { atk: 3, hp: 1, kw: {} })]), 1);
    ok(ev(r8, 'heal').some((h) => h.u === bb.u), 'Кровожадный зверь: убив, восстанавливает здоровье');
    // Добыча и рост навсегда — в партии
    const { G, P } = soloT(12200, 'athena');
    P.board = []; P.hand = [];
    const dire = put(G, P, 'iw_dire', 0);
    for (const p of G.players) if (p !== P) { p.board = [put(G, p, 't_guard', 0), put(G, p, 't_guard', 0)]; for (const x of p.board) { x.atk = 0; x.hp = 1; x.kw = {}; } }
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(P.prey === 2 && dire.atk === CARD.iw_dire.atk + 2 && dire.hp === CARD.iw_dire.hp + 2, 'После боя: Охота оставила +2/+2 навсегда, Добыча 2');
    ok(viewFor(G, 0).me.prey === 2, 'Добыча видна игроку');
  }
  // ---- вещи ----
  {
    const { G, P } = soloT(12300, 'athena');
    P.board = []; P.hand = [];
    const R = E.recruitCtx(G, P, null);
    const a = put(G, P, 't_guard', 0), b = put(G, P, 't_guard', 0);
    const it = R.forge('it_sword');
    ok(it && P.hand.includes(it) && it.sp, 'Куёт вещь — она в руке');
    const a0 = a.atk, c0 = P.casts || 0;
    ok(act(G, 0, { t: 'play', u: it.u, tg: a.u }).ok && a.atk === a0 + 3 && a.eq.length === 1 && !P.hand.includes(it), 'Надеть Меч: +3 к атаке, вещь на существе');
    ok((P.casts || 0) === c0, 'Вещь — не заклинание (счётчик заклинаний не растёт)');
    const am = R.forge('it_amulet');
    act(G, 0, { t: 'play', u: am.u, tg: b.u });
    ok(b.kw.shield && b.eq.length === 1, 'Талисман: Щит');
    // без стола надеть нельзя
    const { G: G2, P: P2 } = soloT(12301, null);
    P2.board = []; P2.hand = [];
    const it2 = E.recruitCtx(G2, P2, null).forge('it_mail');
    ok(!act(G2, 0, { t: 'play', u: it2.u }).ok && P2.hand.includes(it2), 'Без существа на столе вещь не надеть');
    // Портной, Гильдейский боец, Носильщик, Продавец доспехов
    P.board = []; P.hand = [];
    const tl = put(G, P, 'mg_tailor', 0), fg = put(G, P, 'mg_fighter', 0), dl = put(G, P, 'mg_dealer', 0);
    const fa = fg.atk, g0 = P.gold;
    const s1 = R.forge('it_sword'); act(G, 0, { t: 'play', u: s1.u, tg: fg.u });
    ok(fg.atk === fa + 3 + TX('mg_tailor') + TX('mg_fighter') && P.gold === g0 + 1, 'Меч на Гильдейского бойца: +3, прибавки Портного и его самого; Продавец доспехов +1 золотой');
    for (let i = 0; i < 3; i++) { const x = R.forge('it_mail'); act(G, 0, { t: 'play', u: x.u, tg: tl.u }); }
    ok(P.gold === g0 + 2, 'Продавец доспехов: не больше 2 золотых за ход');
    // Старьёвщик: продали существо с вещами — вещи в руку
    // Великий мастер: копия соседям
    P.board = []; P.hand = [];
    const l1 = put(G, P, 't_guard', 0), mid = put(G, P, 't_guard', 0), r1 = put(G, P, 't_guard', 0); put(G, P, 'mg_great', 0);
    const s3 = R.forge('it_mail'); act(G, 0, { t: 'play', u: s3.u, tg: mid.u });
    ok(E.eqN(mid) === 1 && E.eqN(l1) === 1 && E.eqN(r1) === 1, 'Великий мастер: вещь надевается и на соседей');
    // тройка: вещи переходят на золотое
    P.board = []; P.hand = [];
    const f1 = put(G, P, 'mg_fighter', 0), f2 = put(G, P, 'mg_fighter', 0);
    const s4 = R.forge('it_sword'); act(G, 0, { t: 'play', u: s4.u, tg: f1.u });
    const s5 = R.forge('it_amulet'); act(G, 0, { t: 'play', u: s5.u, tg: f2.u });
    const f3 = put(G, P, 'mg_fighter', 0, P.hand);
    E.checkTriple(G, P);
    const gold = P.hand.concat(P.board).find((x) => x.id === 'mg_fighter' && x.g);
    ok(gold && E.eqN(gold) === 2, 'Тройка: вещи переходят на золотое существо');
    // Интендант и Чемпион гильдии в бою
    const e1 = m('t_guard', { atk: 1, hp: 5, kw: {}, eq: [{ id: 'it_sword', a: 3, h: 0 }, { id: 'it_mail', a: 0, h: 4 }] });
    const ch = m('mg_champion');
    const r6 = runCombat(sd([e1, m('mg_quarter'), ch]), sd([m('t_guard', { atk: 0, hp: 99, kw: {} })]), 2);
    ok(ev(r6, 'buf').some((x) => x.u === e1.u && x.atk === 3) && ev(r6, 'buf').some((x) => x.u === ch.u && x.atk === CARD.mg_champion.atk + 4), 'Интендант: +1/+1 за вещь; Чемпион гильдии: +2/+2 за каждую вещь');
    ok(E.ITEM_LIST.length === 8 && E.ITEM_LIST.every((x) => E.SPELL[x.id] && E.SPELL[x.id].item), 'Вещей восемь, в руке они лежат как карты');
  }
  // ---- 7-й уровень: новые правила ----
  {
    const big = (o) => m('t_guard', Object.assign({ atk: 0, hp: 99, kw: {} }, o || {}));
    // Великий мечник: и по соседям цели
    const cl = m('gr_cleaver');
    const ts = [big(), big(), big()];
    const r1 = runCombat(sd([cl]), sd(ts), 1);
    const first = ev(r1, 'att').find((a) => a.u === cl.u);
    const hitBy = ev(r1, 'hit').filter((h) => h.d === 9).length;
    ok(first && hitBy >= 2, 'Великий мечник: бьёт цель и её соседей');
    // Звёздный лучник: без ответного удара
    const sb = m('sl_starbow');
    const r2 = runCombat(sd([sb]), sd([m('t_guard', { atk: 5, hp: 99, kw: {} })]), 1);
    const i2 = r2.log.findIndex((e) => e.e === 'att' && e.u === sb.u);
    const j2 = r2.log.findIndex((e, j) => j > i2 && e.e === 'att');
    ok(i2 >= 0 && !r2.log.slice(i2, j2 < 0 ? undefined : j2).some((e) => e.e === 'hit' && e.u === sb.u), 'Звёздный лучник: атакуя, не получает ответного урона');
    // Небесный заступник: первые 3 атаки по другим — на себя
    const wd = m('eg_warden'), wk = m('t_guard', { atk: 0, hp: 50, kw: {} });
    const r3 = runCombat(sd([wk, wd]), sd([m('t_guard', { atk: 1, hp: 99, kw: {} })]), 1);
    const ta = ev(r3, 'att').filter((a) => a.u !== wk.u && a.u !== wd.u).map((a) => a.t);
    ok(ta.slice(0, 3).every((t) => t === wd.u), 'Небесный заступник: первые 3 атаки противника — на себя');
    // Небесный паладин: Щит на два удара
    const pl = m('eg_paladin');
    const r4 = runCombat(sd([pl]), sd([m('t_guard', { atk: 1, hp: 99, kw: {} })]), 1);
    ok(ev(r4, 'kw').some((e) => e.u === pl.u && e.k === 'shield' && e.v === 2), 'Небесный паладин: Щиты выдерживают два удара');
    // Рыцарь-поединщик
    const du = m('gr_duelist'), strong = m('t_guard', { atk: 7, hp: 3, kw: {} });
    const r5 = runCombat(sd([du]), sd([big(), strong]), 1);
    const j5 = r5.log.findIndex((e) => e.e === 'att' && e.u !== du.u);
    ok(ev(r5, 'die').some((d) => d.u === strong.u) && (j5 < 0 || r5.log.findIndex((e) => e.e === 'die' && e.u === strong.u) < j5), 'Рыцарь-поединщик: в начале боя убивает в поединке самое сильное по атаке');
    // Последний берсерк
    const ls = m('no_last');
    const r6 = runCombat(sd([h0({ hp: 1 }), ls]), sd([m('t_guard', { atk: 1, hp: 99, kw: {} })]), 1);
    ok(ev(r6, 'buf').some((e) => e.u === ls.u && e.atk === 16) && ev(r6, 'kw').some((e) => e.u === ls.u && e.k === 'wind'), 'Последний берсерк: один на столе — +8/+8 и Ярость');
    // Вождь павших
    const fv = h0({ hp: 1 });
    const r7 = runCombat(sd([fv, m('no_fallenchief')]), sd([m('t_guard', { atk: 3, hp: 99, kw: {} })]), 1);
    ok(r7.perm[0][fv.u] && r7.perm[0][fv.u].a === 2, 'Вождь павших: погибшие навсегда +2/+2');
    // Костяной царь и Хозяин склепа
    const r8 = runCombat(sd([m('jp_boneking')]), sd([h0(), h0()]), 1);
    ok(ev(r8, 'sum').filter((x) => x.m.id === 'tk_hito').length === 2, 'Костяной царь: гибель существа противника — Скелет');
    const cr = m('jp_cryptlord');
    const r9 = runCombat(sd([cr, m('t_guard', { atk: 0, hp: 1, kw: { reborn: 0 }, dr: ['skel'] })]), sd([m('t_guard', { atk: 2, hp: 99, kw: {} })]), 1);
    const sm = ev(r9, 'sum').map((x) => x.m.u);
    ok(!sm.length || ev(r9, 'att').some((a) => sm.includes(a.u)), 'Хозяин склепа: призванные сразу атакуют');
    // Огненный маг
    const fm = m('ce_firemage'), tgt = big();
    const r11 = runCombat(sd([fm], { casts: 7 }), sd([tgt]), 1);
    ok(ev(r11, 'hit').some((h) => h.u === tgt.u && h.d === 7), 'Огненный маг: урон по числу заклинаний');
    // Чёрный дракон
    const bd = m('pe_black'), weak = m('t_guard', { atk: 2, hp: 3, kw: {} });
    const r12 = runCombat(sd([bd]), sd([big(), weak]), 1);
    ok(ev(r12, 'die').some((d) => d.u === weak.u) && ev(r12, 'buf').some((e) => e.u === bd.u && e.atk === 12 && e.hp === 13), 'Чёрный дракон: поглощает самое слабое и забирает его числа');
    // Капитан абордажа
    const bo = m('po_boarder'), wk2 = m('t_guard', { atk: 1, hp: 1, kw: {} });
    const r13 = runCombat(sd([bo]), sd([big(), wk2]), 1);
    ok(ev(r13, 'sum').some((x) => x.s === 0 && x.m.id === 't_guard'), 'Капитан абордажа: слабое существо противника переходит на вашу сторону');
    // Двойник
    const db = m('ne_double'), tc = m('t_guard', { atk: 20, hp: 20, kw: { taunt: 1 } });
    const r14 = runCombat(sd([db]), sd([tc]), 1);
    ok(ev(r14, 'xf').some((x) => x.u === db.u && x.m.atk === 20 && x.m.kw.taunt), 'Двойник: становится копией самого сильного существа противника');
    // каждое новое существо 7-го уровня — в бою с полным столом без ошибок
    let bad = 0;
    for (const [i, id] of E.POOL7_IDS.entries()) for (const g of [0, 1]) {
      try {
        const a = [m(id, { g }), m('iw_pup'), m('rp_wallgnome'), m('t_guard')], b = [m('nv_ship'), m('eg_bennu'), m(E.POOL7_IDS[(i + 5) % 26]), m('dw_lord')];
        const r = runCombat(sd(a), sd(b), 300 + i * 2 + g);
        if (r.log[r.log.length - 1].e !== 'end') bad++;
      } catch (err) { bad++; console.log(id, err); }
    }
    eq(bad, 0, 'Каждое новое существо 7-го уровня в бою (и золотое) — без ошибок');
  }
  // ---- 7-й уровень в таверне ----
  {
    const { G, P } = soloT(12400, 'athena');
    P.board = []; P.hand = []; P.tier = 7;
    // Хозяйка шабаша: продажа дороже
    put(G, P, 'az_mistress', 0); const sv = put(G, P, 't_guard', 0);
    const g0 = P.gold; act(G, 0, { t: 'sell', u: sv.u });
    ok(P.gold === g0 + RULES.sell + 1, 'Хозяйка шабаша: +1 золотой за продажу');
    // Хранитель свитков: заклинания дешевле
    P.board = []; put(G, P, 'ce_scrollkeeper', 0);
    E.rollShop(G, P, true);
    const sp = P.shop.find((x) => x.sp);
    ok(sp && E.buyCost(P, sp, G) === Math.max(1, E.SPELL[sp.id].cost - 1 - (P.cheap || 0)), 'Хранитель свитков: заклинание на 1 дешевле');
    // Владыка пучины: Прилив до 8
    P.board = []; put(G, P, 'po_abyss', 0); P.tide = 5;
    E.recruitCtx(G, P, null).tideUp(5);
    ok(P.tide === 8 && E.tideMax(G, P) === 8, 'Владыка пучины: Прилив до 8');
    P.board = []; P.tide = 5; E.recruitCtx(G, P, null).tideUp(2);
    ok(P.tide === 5, 'Без него — не выше 5');
    // Мастер на все руки: повторяет последний Клич
    P.board = []; P.hand = []; put(G, P, 'ne_jack', 0);
    const hl = put(G, P, 'mg_helper', 0, P.hand);
    act(G, 0, { t: 'play', u: hl.u, at: 1 });
    const swords0 = P.hand.filter((x) => x.id === 'it_sword').length;
    for (const p of G.players) p.ready = true;
    const pr = P;
    resolveRound(G);
    ok(swords0 === 1 && pr.hand.filter((x) => x.id === 'it_sword').length >= 2, 'Мастер на все руки: в конце хода повторяет Клич (ещё один Меч)');
  }
  {
    // Хранитель казны и Дракон-скопидом — золото на следующий ход
    const { G, P } = soloT(12500, 'athena');
    P.board = []; P.hand = []; P.tier = 7;
    put(G, P, 'mg_treasurer', 0);
    P.gold = 4;
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(P.gold >= RULES.goldAt(G.round) + 4, 'Хранитель казны: неистраченное золото переходит на следующий ход');
  }
  {
    // Страж Подгорья: урон герою вдвое меньше
    const lose = (warden) => {
      const { G, P } = soloT(12600, 'athena');
      P.board = []; P.hand = [];
      if (warden) { const w = put(G, P, 'dw_warden', 0); w.atk = 0; w.hp = 1; }
      for (const p of G.players) if (p !== P) { p.tier = 4; p.board = [put(G, p, 't_guard', 0), put(G, p, 't_guard', 0), put(G, p, 't_guard', 0)]; for (const x of p.board) { x.atk = 5; x.hp = 50; } }
      G.round = 9;
      const hp0 = P.hp + (P.armor || 0);
      for (const p of G.players) p.ready = true;
      resolveRound(G);
      return hp0 - P.hp - (P.armor || 0);
    };
    const a = lose(false), b = lose(true);
    ok(a > 0 && b === Math.ceil(a / 2), `Страж Подгорья: урон герою вдвое меньше (${a} → ${b})`);
  }
  // ---- герои ----
  {
    const g1 = m('t_guard', { atk: 0, hp: 9, kw: {} });
    const r = runCombat(sd([g1], { hero: 'grimbold', pw: 'grimbold' }), sd([m('t_guard', { atk: 4, hp: 99, kw: {} })]), 1);
    ok(ev(r, 'kw').some((e) => e.u === g1.u && e.k === 'stone') && ev(r, 'hit').filter((h) => h.u === g1.u).every((h) => h.d === 2), 'Гримбольд: крайнее левое — Каменная кожа в начале боя');
    const { G, P } = soloT(12700, 'konrad');
    P.pw = 0; P.board = []; P.hand = []; P.gold = 5;
    ok(act(G, 0, { t: 'power' }).ok && P.hand.some((x) => E.ITEM[x.id]), 'Конрад: куёт вещь');
    const { G: G2, P: P2 } = soloT(12701, 'rowena');
    P2.pw = 0; P2.board = []; P2.hand = []; P2.gold = 5; P2.tier = 3;
    ok(act(G2, 0, { t: 'power' }).ok && P2.board.some((x) => x.id === 'tk_wolfpet' && x.atk === 4 && x.kw.hunt), 'Ровена: Волк-спутник с Охотой по уровню таверны');
  }
  // ---- Дары и Подвиги ----
  {
    const st = m('rp_wallgnome', { atk: 0, hp: 9 });
    const r = runCombat(sd([st], { perk: { sh: 0, a: 0, h: 0, dr: 0, stone: 1 } }), sd([m('t_guard', { atk: 0, hp: 99, kw: {} })]), 1);
    ok(ev(r, 'buf').some((e) => e.u === st.u && e.atk === 2 && e.hp === 11), 'Дар «Недра»: Каменной коже +2/+2 в начале боя');
    const { G, P } = soloT(12800, 'athena');
    P.board = []; P.hand = [];
    const t = put(G, P, 't_guard', 0);
    E.grantPerk(G, P, 'f2_me2');
    const a0 = t.atk;
    const it = E.recruitCtx(G, P, null).forge('it_mail');
    act(G, 0, { t: 'play', u: it.u, tg: t.u });
    ok(t.atk === a0 + 2, 'Дар «Клеймо гильдии»: при надевании ещё +2/+2');
    P.quest = { id: 'q_equip', n: 0, need: 2, r: 'p_armor', done: 0, d: 2 };
    for (let i = 0; i < 2; i++) { const x = E.recruitCtx(G, P, null).forge('it_sword'); act(G, 0, { t: 'play', u: x.u, tg: t.u }); }
    ok(P.quest.done, 'Подвиг «Заказ короля»: считает надетые вещи');
    P.quest = { id: 'q_hunt', n: 0, need: 2, r: 'p_armor', done: 0, d: 2 };
    E.questEv(G, P, 'hunt', 2);
    ok(P.quest.done, 'Подвиг «Большая охота»: считает Добычу');
  }
  // ---- каждое новое существо: выставить, бой, продать — пул сходится ----
  {
    let bad = 0;
    for (const [i, c] of NEWC.entries()) for (const g of [0, 1]) {
      try {
        const { G, P } = soloT(13000 + i * 2 + g, 'athena');
        P.tier = 7; P.board = []; P.hand = [];
        for (const id of ['t_guard', 'iw_pup', 'rp_wallgnome']) put(G, P, id, 0);
        const it = E.recruitCtx(G, P, null).forge('it_sword');
        act(G, 0, { t: 'play', u: it.u, tg: P.board[0].u });
        const x = put(G, P, c.id, g, P.hand);
        const r = act(G, 0, { t: 'play', u: x.u, at: 1 });
        if (!r.ok) { bad++; console.log('  не выставить', c.id, r.err); }
        while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u });
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после', c.id, g); }
        for (const p of G.players) p.ready = true;
        resolveRound(G);
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после боя', c.id, g); }
        const y = P.board.find((z) => z.id === c.id);
        if (y) { act(G, 0, { t: 'sell', u: y.u }); while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u }); }
        if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул после продажи', c.id, g); }
      } catch (err) { bad++; console.log(c.id, err); }
    }
    eq(bad, 0, 'Каждое существо этого раздела (и золотое): Клич, бой, продажа — без ошибок, пул сходится');
  }
}

// ---------- аудит карт 22.12.2026: текст = поведение ----------
console.log('Версия 13: Последний удар, Всходы, кубик, двойные существа, новые карты и герои:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  const dummy = (o) => m('t_guard', Object.assign({ atk: 0, hp: 99, kw: {} }, o || {}));
  const F = (a, b, seed, oa, ob) => runCombat(sd(a, oa), sd(b, ob), seed || 1);
  const lasts = (r, u) => ev(r, 'zap').filter((z) => /^last/.test(z.k || '') && (u == null || z.f === u));
  const play = (G, P, id, g, at) => { const x = put(G, P, id, g, P.hand); ok(act(G, 0, { t: 'play', u: x.u, at }).ok, 'выставили ' + CARD[id].name); return x; };
  const fresh = (seed, hero) => { const q = soloT(seed, hero || 'athena'); q.P.board = []; q.P.hand = []; q.P.perks = []; return q; };
  const next = (G) => { for (const p of G.players) p.ready = true; resolveRound(G); };

  // ---- фракции и двойные ----
  ok(E.TRIBE_IDS.includes('gb') && E.TRIBES.gb.name === 'Гоблины' && E.CARD_LIST.filter((c) => c.tribe2).length === 44, 'Гоблины — тринадцатая фракция; 43 двойных существа (и взрослый Медведь-оборотень)');
  ok(E.CARD_LIST.every((c) => !c.tribe2 || (c.tribe2 !== c.tribe && E.TRIBES[c.tribe2])), 'У двойного — две разные фракции');
  for (const t of E.TRIBE_IDS) if (t !== 'ne') ok(E.CARD_LIST.some((c) => c.tribe2 && E.cardIs(c, t)), 'Двойное существо есть у каждой фракции: ' + E.TRIBES[t].name);
  for (const t of E.TRIBE_IDS) for (let k = 1; k <= 7; k++) { const n = POOL_IDS.filter((id) => !id.startsWith('t_') && E.cardIs(CARD[id], t) && CARD[id].tier === k).length; ok(n >= 2, `${E.TRIBES[t].name}, уровень ${k}: не меньше двух существ (${n})`); }
  {
    const G = newGame({ seed: 13001, players: NAMES8(), tribes: ['gr', 'jp', 'az', 'ce', 'me'] });
    ok(G.pool.dd_templar > 0 && G.pool.dd_drowned > 0 && !('dd_ulf' in G.pool) && !('nv_viking' in G.pool), 'Двойное в пуле, если есть хоть одна из его фракций');
    const { G: H, P } = fresh(13002);
    put(H, P, 'dd_templar', 0); put(H, P, 'dd_hex', 0);
    const c = E.tribeCount(P); ok(c.gr === 1 && c.eg === 1 && c.az === 1 && c.ce === 1, 'Двойное считается за обе фракции');
  }

  // ---- Последний удар ----
  {
    const a = m('nv_viking', { atk: 3, hp: 1 }), b = m('t_guard', { atk: 1, hp: 6, kw: {} });
    const r = F([a], [b]); // бьют друг друга (6 → 3), погибший Последним ударом добивает
    ok(r.w === -1 && lasts(r, a.u).length === 1 && lasts(r)[0].t === b.u, 'Последний удар: погибший бьёт убийцу на свою атаку');
    const sh = m('nv_viking', { atk: 3, hp: 1 }), g = F([sh], [m('eg_ushabti', { atk: 1, hp: 6 })]);
    ok(ev(g, 'hit').filter((h) => h.d === 3).length >= 1 && ev(g, 'kw').some((k) => k.k === 'shield' && k.v === 0), 'Последний удар: Щит его принимает как обычный урон');
    const rb = m('nv_viking', { atk: 1, hp: 1, kw: { last: 1, reborn: 1 } });
    eq(lasts(F([rb], [m('t_guard', { atk: 9, hp: 99, kw: {} })])).length, 2, 'Возродившийся с Последним ударом бьёт ещё раз');
    const bear = m('nv_bear', { atk: 1, hp: 1 }); eq(lasts(F([bear], [m('t_guard', { atk: 9, hp: 99, kw: {} })])).length, 2, 'Белый медведь: бьёт дважды');
    const bearG = m('nv_bear', { g: 1, atk: 1, hp: 1 }); eq(lasts(F([bearG], [m('t_guard', { atk: 9, hp: 99, kw: {} })])).length, 3, 'Золотой Белый медведь: бьёт трижды');
    const v = m('nv_viking', { atk: 1, hp: 1, kw: { last: 1, taunt: 1 } });
    eq(lasts(F([v, m('nv_oath', { atk: 0, hp: 99 })], [m('t_guard', { atk: 9, hp: 9, kw: {} })]), v.u).length, 2, 'Хранительница клятв: ещё раз');
    const v2 = m('nv_viking', { atk: 1, hp: 1, kw: { last: 1, taunt: 1 } });
    eq(lasts(F([v2, m('nv_oath', { g: 1, atk: 0, hp: 99 })], [m('t_guard', { atk: 9, hp: 99, kw: {} })]), v2.u).length, 3, 'Золотая Хранительница клятв: ещё 2 раза');
    const v3 = m('nv_viking', { atk: 1, hp: 1 });
    eq(lasts(F([v3], [m('t_guard', { atk: 9, hp: 99, kw: {} })], 1, { perk: { sh: 0, a: 0, h: 0, dr: 0, lastX: 1 } })).length, 2, 'Дар «Зал героев»: ещё раз');
    const gi = m('nv_giant', { atk: 2, hp: 1 }), foes = [dummy({ atk: 9 }), dummy(), dummy()];
    const rg = F([gi], foes); ok(foes.every((f) => ev(rg, 'hit').some((h) => h.u === f.u && h.d === 2)), 'Исполин вьюги: Последний удар — всем существам противника');
    const dog = m('nv_dog', { atk: 0, hp: 99 }), mo = m('nv_mourner', { atk: 0, hp: 99 }), v4 = m('nv_viking', { atk: 1, hp: 1, kw: { last: 1, taunt: 1 } });
    const rd = F([v4, dog, mo], [m('t_guard', { atk: 9, hp: 20, kw: {} })]);
    ok(ev(rd, 'perm').some((x) => x.u === dog.u) && ev(rd, 'buf').some((x) => x.u === mo.u && x.atk === TX('nv_mourner')), 'Ездовой пёс растёт навсегда, Плакальщица даёт своим атаку');
    const ar = m('nv_archer', { atk: 0, hp: 99 }), t = dummy();
    const ra = F([ar, m('nv_viking', { atk: 0, hp: 50 }), m('nv_maid', { atk: 0, hp: 50 })], [t]);
    ok(ev(ra, 'hit').some((h) => h.u === t.u && h.d === 2), 'Северный лучник: урон по числу существ с Последним ударом');
    const be = m('nv_berserk', { atk: 1, hp: 20 }); ok(ev(F([be], [m('t_guard', { atk: 1, hp: 20, kw: {} })]), 'buf').some((x) => x.u === be.u && x.atk === 4), 'Берсерк: получил урон — +3 к атаке');
    const ship = m('nv_ship', { atk: 0, hp: 1 }); eq(ev(F([ship], [m('t_guard', { atk: 9, hp: 99, kw: {} })]), 'sum').filter((x) => x.m.id === 'tk_rower' && x.m.kw.last).length, 2, 'Боевая ладья: два Гребца с Последним ударом');
    const l = dummy(), ch = m('nv_chief', { atk: 5, hp: 50 }), rr = dummy(); const rc = F([l, ch, rr], [dummy()]);
    ok([l, rr].every((x) => ev(rc, 'buf').some((y) => y.u === x.u && y.atk === 5)), 'Вождь клана: соседи получают его атаку');
    const q = m('nv_queen', { atk: 0, hp: 50 }), n1 = dummy({ atk: 1, hp: 50 }), n2 = m('nv_viking', { atk: 1, hp: 50 }); const rq = F([q, n1, n2], [dummy()]);
    ok(ev(rq, 'kw').some((k) => k.u === n1.u && k.k === 'last' && k.v === 1) && ev(rq, 'buf').some((y) => y.u === n2.u && y.atk === 3), 'Королева севера: Последний удар — всем, у кого есть — +2 к атаке');
    const w1 = dummy({ atk: 1, hp: 9 }), w2 = dummy({ atk: 1, hp: 9 }), w3 = dummy({ atk: 1, hp: 9 });
    eq(ev(F([w1, w2, w3], [dummy()], 1, { perk: { sh: 0, a: 0, h: 0, dr: 0, lastL: 2 } }), 'kw').filter((k) => k.k === 'last').map((k) => k.u), [w1.u, w2.u], 'Дар «Клятва мести»: два крайних левых');
  }
  {
    const { G, P } = fresh(13010); const a = put(G, P, 't_guard', 0), b = put(G, P, 't_guard', 0);
    play(G, P, 'nv_raven'); eq(P.board.filter((x) => x.kw.last).length, 1, 'Ворон войны: одному существу — Последний удар');
    P.board = [a, b]; a.kw.last = b.kw.last = 0; delete a.kw.last; delete b.kw.last;
    const j = play(G, P, 'nv_jarl', 0, 1); ok(P.board[1] === j && a.kw.last && b.kw.last, 'Северный ярл: соседям — Последний удар');
    const aa = a.atk, ah = a.hp; play(G, P, 'nv_skald'); ok(a.atk === aa + 2 && a.hp === ah + 1, 'Скальд: существам с Последним ударом +2/+1');
    P.board = [a, b]; put(G, P, 'nv_smith', 0); const a1 = a.atk; next(G); eq(a.atk, a1 + 1, 'Кузнец секир: +1 к атаке в конце хода');
  }

  // ---- Всходы ----
  {
    const { G, P } = fresh(13020); const o = put(G, P, 'el_oakling', 0); G.pool.el_oakling; const p0 = G.pool.el_oakling;
    E.equipItem && 0; o.atk += 3; o.kw.shield = 1; o.eq = [{ id: 'it_sword' }];
    next(G); ok(o.id === 'el_oakling' && o.gr === 1, 'Всход: через ход остался один ход');
    next(G); ok(o.id === 'el_oak' && !o.gr && o.atk === CARD.el_oak.atk + 3 && o.hp === CARD.el_oak.hp && o.kw.taunt && o.kw.shield && o.eq.length === 1, 'Всход вырос: числа взрослого, усиления, свойства и вещи остались');
    ok(G.pool.el_oakling >= 0 && poolTotal(G) === pool0(G), 'Карта Всхода вернулась в таверну');
    ok(E.CARD_LIST.filter((c) => c.grown).every((c) => !POOL_IDS.includes(c.id)) && E.CARD_LIST.filter((c) => c.grow).every((c) => CARD[c.grow.to] && (CARD[c.grow.to].grown || CARD[c.grow.to].token)), 'Взрослых в таверне нет; у каждого Всхода есть взрослый');
    for (const c of E.CARD_LIST.filter((x) => x.grow)) { const t = CARD[c.grow.to]; ok(c.text.includes(`через ${c.grow.n} хода`) && (c.text.includes(`{${t.atk}}/{${t.hp}}`)), `${c.name}: в тексте — верные числа взрослого`); }
  }
  {
    const { G, P } = fresh(13021); const sg = E.mkMinion(G, 'el_rose', 1); P.board.push(sg); G.pool.el_rose -= 3; E.hurryAll(G, P, 2);
    ok(sg.g && sg.atk === 2 * CARD.el_briar.atk && sg.hp === 2 * CARD.el_briar.hp && sg.id === 'el_briar', 'Золотой Всход вырастает вдвое сильнее');
    P.board = []; play(G, P, 'el_gardener'); ok(P.board.length === 2 && P.board[1].id === 'tk_seed' && P.board[1].gr === 2, 'Юная садовница: сажает Росток');
    const bee = put(G, P, 'el_bee', 0), seed = P.board[1];
    play(G, P, 'el_water'); eq(seed.gr, 1, 'Эльфийка с лейкой: Всходы на ход быстрее');
    const pr = put(G, P, 'el_prince', 0), sp = put(G, P, 'el_spring', 0); const p0 = pr.atk, b0 = bee.atk;
    E.hurryAll(G, P, 1); ok(seed.id === 'tk_ent' && bee.atk === b0 + 2 + TX('el_prince') && pr.atk === p0 + TX('el_prince') && seed.atk === CARD.tk_ent.atk + TX('el_spring') + TX('el_prince'), 'Вырос Всход: Пчела +2/+2, Вестница весны — ему, Эльфийский князь — всем Эльфам');
    P.board = []; const sq = put(G, P, 'el_squirrel', 0); act(G, 0, { t: 'sell', u: sq.u }); ok(P.board.length === 1 && P.board[0].id === 'tk_seed', 'Запасливая белка: при продаже — Росток');
    P.board = []; const fo = put(G, P, 'el_foal', 0); play(G, P, 'el_reaper'); ok(fo.id === 'el_unicorn' && fo.kw.wind && fo.kw.regen, 'Хранитель времён: Всход вырастает сразу');
    P.board = []; put(G, P, 'el_druid', 0); next(G); ok(P.board.some((x) => x.id === 'tk_seed'), 'Друид: в конце хода — Росток');
    P.board = []; put(G, P, 'el_lady', 0); const st = play(G, P, 'el_fawn'); ok(st.id === 'el_stag' && st.kw.shield, 'Владычица весны: Всход вырастает сразу');
    const tree = m('el_lifetree', { atk: 0, hp: 50 }), al = dummy({ hp: 10 }); ok(ev(F([tree, al], [dummy()]), 'buf').some((x) => x.u === al.u && x.atk === 4 && x.hp === 14), 'Древо жизни: в начале боя остальным +4/+4');
  }
  {
    const { G, P } = fresh(13022); const s6 = put(G, P, 'el_sleeper', 0); put(G, P, 'el_queen', 0);
    next(G); ok(s6.id === 'el_awake' && s6.atk === CARD.el_awake.atk + 5 && s6.hp === CARD.el_awake.hp + 5, 'Королева эльфов: Всходы растут вдвое быстрее и получают ещё +5/+5');
  }

  // ---- кубик и удача ----
  {
    const R0 = E.rngFrom({ s: 5 }, 's'); let a = 0, b = 0; for (let i = 0; i < 3000; i++) { a += E.rollDice(R0, 0) >= 5; b += E.rollDice(R0, 1) >= 5; }
    ok(Math.abs(a / 3000 - 1 / 3) < 0.04 && Math.abs(b / 3000 - 5 / 9) < 0.04 && E.rollDice(R0, 0, true) === 6, 'Кубик: удача в трети бросков, с подковой — в 5 из 9; Повелитель случая — всегда 6');
    eq(E.luckSum([{ id: 'gb_shoe', g: 1 }, { id: 'gb_shoe', g: 0 }]), 3, 'Подковы складываются: золотая — ещё 2 броска');
    const { G, P } = fresh(13030); put(G, P, 'gb_fate', 0);
    const br = play(G, P, 'gb_brat'); eq(br.hp, CARD.gb_brat.hp + 6, 'Гоблин-задира: здоровье по кубику (6)');
    ok((P.fxl || []).some((e) => e.k === 'dice' && e.n === 6), 'Бросок виден в журнале (для экрана)');
    const gm = put(G, P, 'gb_gambler', 0), dr = put(G, P, 'gb_drum', 0), ch = put(G, P, 'gb_cheat', 0); const x0 = [gm.atk, ch.atk, br.atk];
    P.gold = 0; const th = put(G, P, 'gb_thief', 0); act(G, 0, { t: 'sell', u: th.u });
    ok(P.gold === 1 + TX('gb_thief') && gm.atk === x0[0] + TX('gb_gambler') + TX('gb_drum') && ch.atk === x0[1] + TX('gb_cheat') + TX('gb_drum') && br.atk === x0[2] + TX('gb_drum'), 'Удача в таверне: Карманник — золото, Игрок и Шулер растут, Барабанщик — всем Гоблинам');
    P.board = P.board.filter((x) => x.id === 'gb_fate'); const g0 = put(G, P, 't_guard', 0), ck = P.board.map((x) => [x, x.atk, x.hp]); void g0; play(G, P, 'gb_cook'); ok(ck.some(([x, a, h]) => x.atk === a + 6 && x.hp === h + 6), 'Гоблин-повар: +6/+6 другому');
    P.board = P.board.filter((x) => x.id === 'gb_fate'); const kg = put(G, P, 'gb_king', 0), k0 = kg.atk, sh = put(G, P, 'gb_shroom', 0); P.gold = 0; put(G, P, 'gb_banker', 0); next(G);
    ok(kg.atk >= k0 + 4, 'Король гоблинов: при удаче +4/+4'); eq(P.gold - P.maxGold, TX('gb_banker'), 'Гоблин-ростовщик: при удаче золото в начале хода');
    P.board = [P.board.find((x) => x.id === 'gb_fate')]; const sm = put(G, P, 'dd_smuggler', 0); act(G, 0, { t: 'sell', u: sm.u }); ok(P.disc && P.disc.every((x) => CARD[x.id].tier === P.tier), 'Гоблин-контрабандист: при удаче — Раскопки'); act(G, 0, { t: 'pick', u: P.disc[0].u });
    P.hand = []; put(G, P, 'dd_tinker', 0); next(G); eq(P.hand.filter((x) => E.ITEM[x.id]).length, 2, 'Гоблин-механик: вещь, при удаче — ещё одна');
  }
  {
    const fate = () => m('gb_fate', { atk: 0, hp: 99 });
    const t1 = dummy(), r1 = F([fate(), m('gb_sling', { atk: 0, hp: 50 })], [t1]); ok(ev(r1, 'dice').some((d) => d.n === 6 && d.s === 0) && ev(r1, 'hit').some((h) => h.u === t1.u && h.d === 6), 'Гоблин с рогаткой: урон по кубику');
    const r2 = F([m('gb_cracker', { atk: 0, hp: 1, kw: { taunt: 1 } }), fate()], [m('t_guard', { atk: 1, hp: 99, kw: {} })]); ok(ev(r2, 'hit').some((h) => h.d === 6), 'Гоблин с петардой: Посмертие — урон по кубику');
    const r3 = F([m('gb_cart', { atk: 0, hp: 1, kw: { taunt: 1 } }), fate()], [m('t_guard', { atk: 1, hp: 99, kw: {} })]); eq(ev(r3, 'sum').filter((x) => x.m.id === 'tk_goblin').length, 6, 'Гоблинская телега: Гоблинят — сколько выпало (6, но не больше места)');
    const rk = m('gb_rocket', { atk: 1, hp: 99 }), r4 = F([rk, fate()], [dummy({ hp: 60 })]); ok(ev(r4, 'hit').filter((h) => h.d === 12).length >= 1, 'Гоблин-ракетчик: после атаки — вдвое больше, чем на кубике');
    const fs3 = [dummy(), dummy(), dummy(), dummy()], r5 = F([m('gb_catapult', { atk: 0, hp: 50 }), fate()], fs3); eq(new Set(ev(r5, 'hit').filter((h) => h.d === 6).map((h) => h.u)).size, 3, 'Гоблинская катапульта: трём разным');
    const cc = m('gb_cheat', { atk: 0, hp: 50 }), r6 = F([cc, m('gb_sling', { atk: 0, hp: 50 }), fate()], [dummy()]); ok(ev(r6, 'perm').some((x) => x.u === cc.u), 'Король шулеров: удача в бою — +2/+2 навсегда');
    const gol = m('gb_machine', { atk: 0, hp: 50 }), r7 = F([gol, fate()], [dummy()]); ok(ev(r7, 'buf').some((x) => x.u === gol.u && x.atk === 12 && x.hp === 62), 'Железный громила: сумма кубиков (два Гоблина — 12)');
    const big = m('nv_giant', { atk: 20, hp: 60 }), r8 = F([m('gb_trick', { atk: 0, hp: 50 }), fate()], [big, dummy({ hp: 20 }), dummy({ hp: 20 }), dummy({ hp: 1 })]);
    const fr = ev(r8, 'xf').filter((x) => x.m.id === 'tk_frog'); ok(fr.length === 3 && fr[0].u === big.u && fr[0].m.atk === 1 && fr[0].m.hp === 1 && !fr[0].m.kw.last, 'Гоблин-фокусник: три самых сильных — в Лягушек 1/1 без свойств');
    const rd = m('dd_rider', { atk: 0, hp: 50 }); ok(ev(F([rd, fate()], [dummy()]), 'buf').some((x) => x.u === rd.u && x.atk === 6), 'Наездник на волке: атака по кубику');
    const st = E.fightStats(F([cc, m('gb_sling', { atk: 0, hp: 50 }), fate()], [dummy()]).log); ok(st.lucky[0] >= 1 && !st.lucky[1], 'Подвиг «Любимец удачи» считает удачу в бою');
    const st2 = E.fightStats(F([m('nv_viking', { atk: 1, hp: 1 })], [m('t_guard', { atk: 9, hp: 99, kw: {} })]).log); eq(st2.last, [1, 0], 'Подвиг «Сага о мести» считает Последние удары');
  }

  // ---- двойные ----
  {
    const { G, P } = fresh(13040);
    play(G, P, 'dd_dwarfsmith'); ok(P.hand.some((x) => x.id === 'it_amulet'), 'Гном-бронник: куёт Талисман'); P.hand = [];
    P.board = []; const t = put(G, P, 't_guard', 0); play(G, P, 'dd_templar', 0, 1); ok(t.kw.shield, 'Рыцарь-храмовник: Щит соседу слева');
    P.board = [t]; const c0 = P.casts || 0; play(G, P, 'dd_hex', 0, 1); ok(!P.board.includes(t) && P.casts >= c0 + 1, `Колдунья на метле: жертва слева — два случайных заклинания (${P.casts - c0})`);
    while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u });
    P.board = []; put(G, P, 't_guard', 0); play(G, P, 'dd_woodwitch', 0, 1); eq(P.board.filter((x) => x.id === 'tk_seed').length, 2, 'Лесная ведьма: жертва слева — два Ростка');
    P.board = []; E.rollShop(G, P, true); const s0 = P.shop.filter((x) => !x.sp).length, w = play(G, P, 'dd_bonewyrm'); ok(P.shop.filter((x) => !x.sp).length === s0 - 1 && w.atk > 3 && P.board.some((x) => x.id === 'tk_hito'), 'Костяной змей: поглощает и призывает Скелета');
    P.board = []; const kn = put(G, P, 't_bun', 0); play(G, P, 'dd_freeknight'); ok(kn.kw.last && kn.atk === 3 && kn.hp === 2, 'Рыцарь севера: Последний удар и +2/+1');
    P.board = []; E.rollShop(G, P, true); const sdk = put(G, P, 'dd_spelldrake', 0), mer = put(G, P, 'dd_mermaid', 0); const at = sdk.atk, sum0 = P.board.reduce((q, x) => q + x.hp, 0), s1 = P.shop.filter((x) => !x.sp).length;
    E.castSpell(G, P, 'sp_coin', 'hero'); ok(sdk.atk > at && P.shop.filter((x) => !x.sp).length === s1 - 1 && P.board.reduce((q, x) => q + x.hp, 0) >= sum0 + 4, 'После заклинания: Чародейский дракон поглощает, Морская чародейка — двоим +1/+2');
    const fl = m('dd_fallen', { atk: 1, hp: 1, kw: { reborn: 1 } }); ok(ev(F([fl], [m('t_guard', { atk: 9, hp: 99, kw: {} })]), 'sum').some((x) => x.reborn && x.m.hp === CARD.dd_fallen.hp), 'Падший паладин: возрождается с полным здоровьем');
    const dr = m('dd_drowned', { atk: 1, hp: 1, kw: {} }); ok(ev(F([dr], [m('t_guard', { atk: 9, hp: 99, kw: {} })]), 'sum').some((x) => x.m.id === 'tk_hito'), 'Утопленник: Посмертие — Скелет');
  }

  // ---- карты вместо слабых ----
  {
    const { G, P } = fresh(13050); const sq = put(G, P, 'rp_squire', 0); play(G, P, 't_guard'); eq(sq.hp, CARD.rp_squire.hp + 1, 'Оруженосец: +1 к здоровью за выставленное');
    P.board = []; play(G, P, 'rp_taxman'); eq(P.bank, 1, 'Сборщик податей: золотой на следующий ход');
    P.cries = 0; P.board = []; play(G, P, 't_cry'); play(G, P, 't_cry'); const js = play(G, P, 'rp_joust'); eq(js.atk, CARD.rp_joust.atk + 4, 'Турнирный боец: +2/+2 за каждый Клич этого хода');
    P.board = []; const nv = m('rp_novice', { atk: 0, hp: 9 }), lf = dummy(); ok(ev(F([lf, nv], [dummy()]), 'kw').some((k) => k.u === lf.u && k.k === 'shield' && k.v), 'Послушник: Щит соседу слева');
    const iq = m('rp_inquis', { atk: 0, hp: 9 }), vic = m('nv_giant', { atk: 9, hp: 9 }); const ri = F([iq], [vic, dummy({ atk: 1, kw: { shield: 1 } })]); ok(ev(ri, 'kw').filter((k) => k.u === vic.u && !k.v).length === 2, 'Великий инквизитор: сильнейший теряет все свойства');
    const gf = m('rp_gonf', { atk: 0, hp: 9 }), us = m('eg_ushabti', { atk: 0, hp: 9 }); ok(ev(F([us, gf], [m('t_guard', { atk: 1, hp: 9, kw: {} })]), 'buf').some((x) => x.u === us.u && x.atk === TX('rp_gonf')), 'Хоругвеносец: потерян Щит — своим атака');
    const c0 = P.casts || 0, wc = put(G, P, 'rp_wizcat', 0); act(G, 0, { t: 'sell', u: wc.u }); while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u }); ok(P.casts > c0, 'Кот чародея: при продаже — случайное заклинание');
    P.hand = []; P.board = []; play(G, P, 'rp_book'); ok(P.hand.some((x) => x.sp), 'Живая книга: заклинание в руку');
    P.hand = []; P.board = []; const mi = put(G, P, 'rp_mirror', 0), tg = put(G, P, 't_guard', 0); E.castSpell(G, P, 'sp_rune', 'hero', tg.u); ok(tg.kw.last && mi.kw.last && mi.atk === CARD.rp_mirror.atk + 1, 'Зеркальный маг: заклинание на другого действует и на него');
    P.board = [tg]; const ms = put(G, P, 'rp_mason', 0); act(G, 0, { t: 'sell', u: ms.u }); ok(tg.kw.stone, 'Гном-каменотёс: при продаже — Каменная кожа другому');
    const wg = m('rp_wallgnome', { atk: 0, hp: 9 }); ok(ev(F([wg, m('rp_mason', { atk: 0, hp: 9 })], [dummy()]), 'buf').some((x) => x.u === wg.u && x.atk === 1 && x.hp === 10), 'Гном-щитоносец: +1/+1 за каждую Каменную кожу');
    const fe = m('rp_ferry', { atk: 0, hp: 99 }), rf = F([m('jp_nue', { atk: 0, hp: 1, kw: { taunt: 1 } }), fe], [m('t_guard', { atk: 9, hp: 99, kw: {} })]); eq(ev(rf, 'perm').filter((x) => x.u === fe.u).length, 3, 'Гробовщик: навсегда +1/+1, не больше трёх раз за бой');
    P.board = []; put(G, P, 'rp_soulmaw', 0); const eat = put(G, P, 't_guard', 0), rest = P.board[0], a0 = rest.atk; act(G, 0, { t: 'sell', u: eat.u }); eq(rest.atk, a0 + eat.atk, 'Пожирательница душ: атака и здоровье проданного — другому');
    const wf = m('rp_shewolf', { atk: 0, hp: 1 }); eq(ev(F([wf], [m('t_guard', { atk: 9, hp: 99, kw: {} })]), 'sum').filter((x) => x.m.id === 'tk_cub' && x.m.kw.hunt).length, 2, 'Волчица-мать: два Волчонка с Охотой');
    const pr = P.prey || 0; play(G, P, 'rp_scout'); eq(P.prey, pr + 2, 'Лунный следопыт: Добыча +2');
    P.board = []; P.hand = []; const tk = put(G, P, 'rp_tinker', 0); act(G, 0, { t: 'sell', u: tk.u }); ok(P.hand.some((x) => E.ITEM[x.id]), 'Уличный лудильщик: при продаже — вещь');
    P.hand = []; P.board = []; const ow = put(G, P, 't_guard', 0); for (let i = 0; i < 4; i++) E.equipItem(G, P, ow, 'it_sword'); const cp = play(G, P, 'rp_copyist'); eq([E.eqN(ow), E.eqN(cp)], [4, 3], 'Мастер-подражатель: копии не больше трёх вещей');
    const po = m('rp_polish', { atk: 0, hp: 9 }), ee = m('t_guard', { atk: 0, hp: 9, kw: {}, eq: [{ id: 'it_sword' }] }); ok(ev(F([po, ee], [dummy()]), 'kw').some((k) => k.u === ee.u && k.k === 'shield' && k.v), 'Полировщик: Щит существу с вещами');
    P.board = []; P.gold = 5; const pk = put(G, P, 'rp_picky', 0); act(G, 0, { t: 'roll' }); eq(pk.atk, CARD.rp_picky.atk + 1, 'Привередливый дракон: +1 к атаке за обновление');
    P.board = []; E.rollShop(G, P, true); const hr = put(G, P, 'rp_hoard', 0), dn = put(G, P, 't_guard', 0), g1 = P.gold, R = E.recruitCtx(G, P, null); R.consume(dn); R.consume(dn); R.consume(dn); eq(P.gold, g1 + 2, 'Хранитель клада: не больше 2 золотых за ход');
    P.board = []; P.tide = 2; const g2 = P.gold; play(G, P, 'rp_pearl'); ok(P.tide === 1 && P.gold === g2 + 2, 'Ловец жемчуга: Отлив 1 — 2 золотых');
    const si = m('rp_siren', { atk: 0, hp: 9 }), ft = dummy({ atk: 9 }); ok(ev(F([si], [ft], 1, { tide: 3 }), 'buf').some((x) => x.u === ft.u && x.atk === Math.max(0, 9 - 3 * TX('rp_siren'))), 'Сирена: отнимает атаку за каждый уровень Прилива');
    P.board = []; P.tier = 1; P.gold = 30; const bl = put(G, P, 'rp_builder', 0); act(G, 0, { t: 'up' }); eq(bl.atk, CARD.rp_builder.atk + 2, 'Ученик строителя: +2/+2 за улучшение таверны');
    P.board = []; put(G, P, 'dd_templar', 0); put(G, P, 't_bun', 0); const en = play(G, P, 'rp_envoy'); ok(en.atk === CARD.rp_envoy.atk + Object.keys(E.tribeCount(P)).length, 'Посол: +1/+1 за каждую фракцию');
    P.board = []; const big = put(G, P, 'nv_giant', 0); big.atk += 9; const mm = play(G, P, 'rp_mimic', 0, 1); ok(mm.id === 'nv_giant' && mm.atk === CARD.nv_giant.atk && mm.kw.last, 'Сундук-мимик: обычная копия соседа слева'); eq(poolTotal(G) <= pool0(G), true, 'Пул не вырос');
    const ar = m('rp_arena', { atk: 0, hp: 9 }), one = m('nv_viking', { atk: 0, hp: 9 }), two = m('t_guard', { atk: 0, hp: 9, kw: {} }), same = m('t_cry', { atk: 0, hp: 9 });
    ok(ev(F([ar, one, two], [dummy()]), 'buf').some((x) => x.u === one.u && x.atk === 3) && !ev(F([ar, one, two, same], [dummy()]), 'buf').some((x) => x.u === one.u), 'Распорядитель арены: все из разных фракций — +3/+3, иначе ничего');
    const ax = m('t_guard', { atk: 2, hp: 1, kw: { last: 1 }, rel: [{ id: 'r_axe', lv: 1 }] }); ok(E.RELIC.r_axe.kw === 'last' && lasts(F([ax], [m('t_guard', { atk: 9, hp: 9, kw: {} })])).length === 1, 'Топор налётчика: Последний удар');
  }

  // ---- герои ----
  {
    const pw = (seed, hero, b) => { const q = fresh(seed, hero.replace('2', '')); q.P.pw = hero.endsWith('2') ? 1 : 0; q.P.used = false; q.P.gold = 10; for (const id of b || []) put(q.G, q.P, id, 0); return q; };
    const use = (q) => act(q.G, 0, { t: 'power' });
    { const q = pw(13062, 'selina', ['t_guard']); const g = q.P.board[0], a0 = g.atk; q.P.casts = 1; E.castSpell(q.G, q.P, 'sp_rune', 'hero', g.u); const d1 = g.atk - a0; E.castSpell(q.G, q.P, 'sp_rune', 'hero', g.u); ok(d1 === 1 && g.atk - a0 === 3, 'Селина: каждое третье заклинание — ещё раз, остальные — нет'); }
    { const q = pw(13063, 'selina2'); ok(use(q).ok && q.P.hand.some((x) => x.sp && E.SPELL[x.id].tier <= q.P.tier), 'Селина (Чтение звёзд): заклинание в руку'); }
    { const q = pw(13065, 'kornelia2', ['t_guard', 't_guard']); q.P.sold = 0; const f = q.P.freeRef || 0; act(q.G, 0, { t: 'sell', u: q.P.board[0].u }); act(q.G, 0, { t: 'sell', u: q.P.board[0].u }); eq((q.P.freeRef || 0) - f, 1, 'Корнелия (Обмен товара): одно бесплатное обновление за первую продажу'); }
    { const q = pw(13066, 'torvald'); q.P.gold = 20; const c = E.upCost(q.P, q.G); act(q.G, 0, { t: 'up' }); eq(q.P.gold, 20 - c + 2, 'Торвальд: улучшили таверну — 2 золотых'); }
    { const q = pw(13068, 'frederika2'); use(q); ok(q.P.hand.some((x) => x.id === 'it_amulet'), 'Фредерика: Талисман'); }
    { const q = pw(13070, 'ivain'); use(q); ok(q.P.board[0] && q.P.board[0].id === 'tk_seed', 'Ивейн: Росток'); }
    { const q = pw(13072, 'gretta2', ['t_cry']); act(q.G, 0, { t: 'sell', u: q.P.board[0].u }); q.P.gold = 5; ok(use(q).ok && q.P.hand.some((x) => x.id === 't_cry'), 'Гретта (Откопать): последнее проданное — в руку'); }
    { const q = pw(13073, 'jadwiga', ['t_guard']); use(q); ok(CARD[q.P.board[0].id].tier === 2, 'Ядвига: существо уровнем выше'); }
    { const q = pw(13076, 'tonatiuh2'); const h = q.P.hp, g = q.P.gold; use(q); ok(q.P.hp === h - 1 && q.P.gold === g + 1, 'Гризельда (Кровь за золото)'); }
    { const q = pw(13077, 'tonatiuh', ['t_guard', 't_cry', 't_undead', 't_bun']); q.P.sacN = 0; for (let i = 0; i < 4; i++) act(q.G, 0, { t: 'sell', u: q.P.board[0].u }); ok(!!q.P.disc || (q.P.sacN || 0) < 4, 'Гризельда (Ведьмин счёт): за каждые 4 — Раскопки'); }
    { const q = pw(13078, 'sadko2', ['t_cry', 't_guard']); const s0 = q.P.board[1].atk; ok(use(q).ok && q.P.board[1].atk === s0 + 1, 'Лиор (Припев): Клич крайнего левого ещё раз'); }
    const H = (a, b, hero, o) => F(a, b, 3, Object.assign({ hero: hero.replace('2', ''), pw: hero, tier: 3 }, o || {}));
    { const e1 = dummy(); ok(ev(H([dummy()], [e1], 'grymza2'), 'hit').some((h) => h.u === e1.u && h.d >= 1 && h.d <= 6), 'Грымза (Тухлое яйцо): урон по кубику'); }
    { const e1 = dummy(), e2 = dummy(); ok(ev(H([dummy()], [e1, e2], 'darina2'), 'hit').some((h) => h.u === e1.u && h.d === 6), 'Дарина (Драконье пламя): крайнему левому 2 × уровень'); }
    { const e1 = dummy({ atk: 5, hp: 50 }), e2 = dummy(); ok(ev(H([dummy()], [e1, e2], 'jadwiga2'), 'buf').some((x) => x.u === e2.u && x.hp === 96), 'Ядвига (Порча): у самого здорового −здоровье и атака'); }
    { const q = pw(13079, 'darina', ['nv_giant']); q.P.board[0].atk = 99; q.P.board[0].hp = 999; next(q.G); eq(q.P.gold - q.P.maxGold, 1, 'Дарина: выигранный бой — ещё 1 золотой'); }
    { const q = pw(13080, 'shmyg2', ['gb_fate']); q.G.round = 2; next(q.G); eq(q.P.gold - q.P.maxGold, 6, 'Шмыг (Краденая удача): каждый третий ход — золото по кубику'); }
  }
}

console.log('Версия 14: Засада, Громадина, Кровь, рост героя, гости, места:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  const dummy = (o) => m('t_guard', Object.assign({ atk: 0, hp: 99, kw: {} }, o || {}));
  const F = (a, b, oa, ob, seed) => runCombat(sd(a, oa), sd(b, ob), seed || 1);
  const amb = (r, s) => ev(r, 'sum').filter((x) => x.amb && (s == null || x.s === s));
  const sum = (l) => l.reduce((a, b) => a + b, 0);
  const play = (G, P, id, g, at) => { const x = put(G, P, id, g, P.hand); ok(act(G, 0, { t: 'play', u: x.u, at }).ok, 'выставили ' + CARD[id].name); return x; };
  const fresh = (seed, hero) => { const q = soloT(seed, hero || 'athena'); q.P.board = []; q.P.hand = []; q.P.perks = []; return q; };
  const next = (G) => { for (const p of G.players) p.ready = true; resolveRound(G); };
  const last = (r, u) => { const l = ev(r, 'buf').filter((e) => e.u === u); return l.length ? [l[l.length - 1].atk, l[l.length - 1].hp] : null; };
  const weak = () => m('t_guard', { atk: 1, hp: 1, kw: { taunt: 1 } });
  const big = (o) => dummy(Object.assign({ atk: 5, hp: 200 }, o || {}));

  // ---- фракции ----
  ok(['rb', 'gi', 'va'].every((t) => E.CARD_LIST.filter((c) => c.tribe === t && !c.token && !c.tribe2).length === 18), 'Разбойники, Великаны, Вампиры — по 18 своих существ');
  ok(E.CARD_LIST.every((c) => !c.blood || /<b>Кровь:<\/b> стоит \d/.test(c.text)), 'Цена Кровью написана на карте');

  // ---- Засада ----
  {
    const l = [weak(), m('t_guard', { atk: 0, hp: 50, kw: {} }), weak(), weak()];
    const h = [m('rb_lookout'), m('rb_lookout'), m('rb_lookout')];
    const r = F(l, [big()], { hand: h }), a = amb(r);
    ok(a.length === 2 && a[0].m.u === h[0].u && a[1].m.u === h[1].u, 'Засада: за бой выходят двое, по порядку в руке');
    const d0 = ev(r, 'die')[0].u, i0 = l.findIndex((x) => x.u === d0);
    eq(a[0].i, i0, 'Засада: выходит на место погибшего');
    const full = [weak()].concat(Array.from({ length: 6 }, () => dummy({ hp: 200 })));
    ok(amb(F(full, [big()], { hand: h })).length >= 1, 'Засада: на полном столе место освобождает погибший');
    const giants = [weak(), m('gi_boy', { atk: 0, hp: 200 }), m('gi_boy', { atk: 0, hp: 200 }), m('gi_boy', { atk: 0, hp: 200 })];
    const hb = [m('gi_club', { kw: { big: 1, amb: 1 } }), m('rb_lookout')];
    ok(amb(F(giants, [big()], { hand: hb }))[0].m.id === 'rb_lookout', 'Засада: Громадине не хватило места — выходит следующий');
    ok(!amb(F([weak()], [big()], {})).length, 'Засада: пустая рука — никто не выходит');
    const x = m('rb_archer'), e1 = big();
    const r2 = F([weak()], [e1], { hand: [x] });
    ok(ev(r2, 'hit').some((z) => z.u === e1.u && z.d === 3), 'Лучник из чащи: 3 урона, выходя из Засады');
    const dog = m('rb_dog', { atk: 0, hp: 90 }), k0 = m('rb_lookout');
    eq(last(F([dog, weak()], [big()], { hand: [k0] }), dog.u), [2, 92], 'Пёс шайки: +2/+2, когда вышли из Засады');
    const br = F([weak()], [big()], { hand: [m('rb_brothers')] });
    ok(ev(br, 'sum').some((z) => !z.amb && z.m.id === 'tk_thug'), 'Братья: рядом — Головорез');
    const av = m('rb_avenger'), dead = m('t_guard', { atk: 9, hp: 1, kw: { taunt: 1 } });
    eq(last(F([dead], [big()], { hand: [av] }), av.u)[0], CARD.rb_avenger.atk + 9, 'Лесной мститель: прибавил атаку погибшего');
    const ag = m('rb_avenger', { g: 1 }), dg = m('t_guard', { atk: 9, hp: 1, kw: { taunt: 1 } });
    eq(last(F([dg], [big()], { hand: [ag] }), ag.u)[0], 2 * CARD.rb_avenger.atk + 9, 'Золотой мститель: тоже один раз');
    const cut = m('rb_cutthroat'), rc = F([weak(), dummy({ hp: 200 })], [big()], { hand: [cut] }), ic = rc.log.findIndex((z) => z.amb);
    eq((rc.log.slice(ic).find((z) => z.e === 'att') || {}).u, cut.u, 'Душегуб: вышел и сразу атакует');
    const st = m('rb_storm', { atk: 0, hp: 200 }), lk = m('rb_lookout'), rs = F([weak(), st], [big()], { hand: [lk] }), is = rs.log.findIndex((z) => z.amb);
    eq((rs.log.slice(is).find((z) => z.e === 'att') || {}).u, lk.u, 'Гроза дорог: любой из Засады сразу атакует');
    const many = () => Array.from({ length: 6 }, () => m('rb_lookout', { atk: 0, hp: 1 }));
    eq(amb(F([m('rb_ataman', { atk: 0, hp: 300 }), weak(), weak()], [big({ atk: 9 })], { hand: many() })).length, 3, 'Атаман: на одного больше');
    eq(amb(F([m('rb_ataman', { g: 1, atk: 0, hp: 300 }), weak(), weak()], [big({ atk: 9 })], { hand: many() })).length, 4, 'Золотой Атаман: на двоих больше');
    eq(amb(F([m('rb_shadow', { atk: 0, hp: 300 }), weak(), weak()], [big({ atk: 9 })], { hand: many() })).length, 6, 'Тень леса: выходят все');
    eq(amb(F([dummy({ hp: 300 }), weak(), weak()], [big({ atk: 9 })], { hand: many(), pws: { reynar2: 1 } })).length, 3, 'Рейнар, «Живая ограда»: на одного больше');
    eq(amb(F([dummy({ hp: 300 }), weak(), weak()], [big({ atk: 9 })], { hand: many(), perk: { amb: 1 } })).length, 3, 'Дар «Тайная тропа»: на одного больше');
    const pb = m('rb_lookout');
    eq(last(F([weak()], [big()], { hand: [pb], perk: { ambB: 1 } }), pb.u), [CARD.rb_lookout.atk + 6, CARD.rb_lookout.hp + 6], 'Дар «Лесное братство»: +6/+6');
    const g1 = m('dd_ambgob'), eg = big(), rg = F([weak()], [eg], { hand: [g1] }), dc = ev(rg, 'dice')[0];
    ok(dc && ev(rg, 'hit').some((z) => z.u === eg.u && z.d === dc.n), 'Гоблин-засадник: урон по кубику');
    const rp = m('dd_rivpir');
    eq(last(F([weak()], [big()], { hand: [rp], tide: 4 }), rp.u), [CARD.dd_rivpir.atk + 4, CARD.dd_rivpir.hp + 4], 'Речной пират: +1/+1 за уровень Прилива');
  }
  { // рост навсегда и порядок — в настоящей партии
    const { G, P } = fresh(14001);
    const kg = put(G, P, 'rb_king', 0); kg.atk = 0; kg.hp = 900; put(G, P, 't_guard', 0); P.board[1].atk = 0; P.board[1].hp = 1;
    const x = put(G, P, 'rb_lookout', 0, P.hand), y = put(G, P, 't_bun', 0, P.hand);
    for (const p of G.players.slice(1)) { p.board = [E.mkMinion(G, 'tk_thug', 0)]; p.board[0].atk = 2; p.board[0].hp = 400; }
    const h0 = [x.atk, x.hp]; next(G);
    eq([x.atk, x.hp], [h0[0] + 3, h0[1] + 3], 'Король разбойников: существо в руке выросло навсегда');
    ok(P.hand.includes(x) && P.hand.includes(y), 'После боя засадник снова в руке');
    ok(E.viewFor(G, 0).fight.log.some((e) => e.amb && e.m.u !== undefined), 'Засада видна в журнале боя');
  }
  { // таверна Разбойников
    const { G, P } = fresh(14002); G.round = 3;
    const tr = put(G, P, 't_guard', 0, P.hand); const a0 = tr.atk;
    play(G, P, 'rb_trapper', 0);
    ok(tr.kw.amb && tr.atk === a0 + TX('rb_trapper'), 'Мастер ловушек: существо в руке получило Засаду и прибавку');
    const f = put(G, P, 'rb_fence', 0), s = put(G, P, 't_guard', 0); const a1 = tr.atk;
    act(G, 0, { t: 'sell', u: s.u }); eq(tr.atk, a1 + TX('rb_fence'), 'Скупщик краденого: прибавка засадникам в руке после продажи');
    P.board = [put(G, P, 'rb_singer', 0, []), put(G, P, 'rb_keeper', 0, []), put(G, P, 'rb_chiefess', 0, [])];
    const no = put(G, P, 't_guard', 0, P.hand), n0 = no.atk, a2 = tr.atk, hn = P.hand.length;
    for (const p of G.players.slice(1)) p.board = [];
    next(G);
    eq([tr.atk - a2, no.atk - n0], [5, 0], 'Запевала и Хранитель: только существа с Засадой в руке (+1 и +4)');
    ok(P.hand.length === hn + 1 && P.hand[P.hand.length - 1].id === 'tk_thug' && E.isAmb(P.hand[P.hand.length - 1]), 'Атаманша: Головорез с Засадой в руку');
    P.hand = Array.from({ length: RULES.maxHand }, () => E.mkMinion(G, 'tk_thug', 1)); next(G);
    eq(P.hand.length, RULES.maxHand, 'Атаманша: рука полна — ничего');
  }
  { // грабёж
    const { G, P } = fresh(14003); G.round = 4;
    P.board = [put(G, P, 'rb_robber', 0, [])]; P.board[0].atk = 50; P.board[0].hp = 90;
    for (const p of G.players.slice(1)) p.board = [E.mkMinion(G, 't_guard', 0), E.mkMinion(G, 't_guard', 0)];
    next(G); eq(P.gold, RULES.goldAt(G.round) + 1, 'Дорожный грабитель: +1 золотой, только за первое убийство');
    const pr = m('rb_purse', { atk: 0, hp: 1 }), gp = m('rb_purse', { g: 1, atk: 0, hp: 1 });
    eq([F([pr], [big()]).loot[0], F([gp], [big()]).loot[0]], [1, 2], 'Срезатель кошельков: 1 золотой, золотой — 2');
    eq(F([dummy({ atk: 9, hp: 99 })], [weak(), weak()], { pws: { marika2: 1 } }).loot[0], 1, 'Марика: золотой за первое убийство');
    eq(F([dummy({ atk: 9, hp: 99 })], [weak(), weak(), weak()], { pws: { marika2: 2 } }).loot[0], 2, 'Марика (усиленная): за два');
  }

  // ---- Громадина ----
  {
    const { G, P } = fresh(14010);
    for (const id of ['gi_boy', 'gi_club', 'gi_ogre']) play(G, P, id, 0);
    eq(E.slotsOf(P.board), 6, 'Три Громадины — шесть мест');
    const c = put(G, P, 'gi_stone', 0, P.hand);
    eq(act(G, 0, { t: 'play', u: c.u }).err, 'Громадине нужно два места', 'Четвёртой Громадине места нет');
    play(G, P, 't_guard', 0);
    const z = put(G, P, 't_bun', 0, P.hand); ok(!act(G, 0, { t: 'play', u: z.u }).ok, 'Три Громадины и ещё одно — стол полон');
    let one = 0, both = 0;
    for (let s = 1; s <= 20; s++) {
      const b = m('gi_boy', { atk: 3, hp: 90 }), en = [dummy({ hp: 50 }), dummy({ hp: 50 }), dummy({ hp: 50 })];
      const r = F([b], en, null, null, s), at = r.log.findIndex((e) => e.e === 'att' && e.u === b.u), nx = r.log.findIndex((e, i) => i > at && e.e === 'att');
      const h = r.log.slice(at, nx < 0 ? undefined : nx).filter((e) => e.e === 'hit' && e.d === 3).length; if (h === 2) one++;
      const cy = m('gi_cyclops', { atk: 3, hp: 90 }), t2 = dummy({ hp: 50, kw: { taunt: 1 } }), r2 = F([cy], [dummy({ hp: 50 }), t2, dummy({ hp: 50 })], null, null, s);
      const a2 = r2.log.findIndex((e) => e.e === 'att' && e.u === cy.u), n2 = r2.log.findIndex((e, i) => i > a2 && e.e === 'att');
      if (r2.log.slice(a2, n2 < 0 ? undefined : n2).filter((e) => e.e === 'hit' && e.d === 3).length === 3) both++;
    }
    eq([one, both], [20, 20], 'Громадина бьёт цель и одного соседа, Одноглазый великан — обоих');
    const sk = m('gi_sky', { atk: 0, hp: 300 }), b2 = m('gi_boy', { atk: 3, hp: 90 }), mid = dummy({ hp: 500, kw: { taunt: 1 } }), rk = F([b2, sk], [dummy({ hp: 500 }), mid, dummy({ hp: 500 })]);
    const k1 = rk.log.findIndex((e) => e.e === 'att' && e.u === b2.u), k2 = rk.log.findIndex((e, i) => i > k1 && e.e === 'att');
    eq(rk.log.slice(k1, k2).filter((e) => e.e === 'hit' && e.d === 3).length, 3, 'Держатель неба: Громадины бьют обоих соседей');
    const one1 = m('gi_boy', { atk: 3, hp: 5 }), t = dummy({ atk: 2, hp: 50, kw: { taunt: 1 } }), n1 = dummy({ atk: 2, hp: 50 });
    const r1 = F([one1], [t, n1]); const ia = r1.log.findIndex((e) => e.e === 'att' && e.u === one1.u), ib = r1.log.findIndex((e, i) => i > ia && e.e === 'att');
    eq(sum(r1.log.slice(ia, ib < 0 ? undefined : ib).filter((e) => e.e === 'hit' && e.u === one1.u).map((e) => e.d)), 2, 'В ответ бьёт только цель');
  }
  {
    const { G, P } = fresh(14011);
    const b = play(G, P, 'gi_boy', 0), he = play(G, P, 'gi_herder', 0), a0 = he.atk;
    play(G, P, 'gi_goat', 0); eq([b.atk, b.hp], [CARD.gi_boy.atk + 2, CARD.gi_boy.hp + 2], 'Горная коза: Громадине +2/+2');
    P.board.splice(P.board.findIndex((x) => x.id === 'gi_goat'), 1);
    const c = play(G, P, 'gi_club', 0); ok(he.atk === a0 + 2, 'Подпасок: +2/+2, когда выставили Громадину');
    P.board = [b, put(G, P, 'gi_tailor', 0, [])]; const o = play(G, P, 'gi_ogre', 0); eq([o.atk, o.hp], [CARD.gi_ogre.atk + 4, CARD.gi_ogre.hp + 4], 'Великанья портниха: выставленной Громадине +4/+4');
    P.board = [b, put(G, P, 'gi_cook', 0, []), put(G, P, 'gi_king', 0, []), put(G, P, 't_guard', 0, [])]; const q = [b.atk, b.hp], g0 = P.board[3].atk;
    for (const p of G.players.slice(1)) p.board = [];
    next(G); eq([b.atk - q[0], b.hp - q[1], P.board[3].atk - g0], [6, 6, 0], 'Кухарка (+2/+2) и Король великанов (+4/+4) — только Громадинам');
    // Слияние с Погонщиком: Громадина не становится «двойной», обычное существо не вырастает в Громадину
    const rd = put(G, P, 'gi_rider', 0, P.hand), gu = P.board[3], ga = gu.atk; ok(act(G, 0, { t: 'play', u: rd.u, onto: gu.u }).ok && gu.atk === ga + CARD.gi_rider.atk && !E.isBig(gu), 'Погонщик: Слияние с обычным существом');
  }
  { // бой Великанов
    const g = m('gi_boy', { atk: 0, hp: 200 }), sh = m('gi_shepherd', { atk: 0, hp: 1, kw: { taunt: 1 } });
    eq(last(F([sh, g], [big()]), g.u), [3, 203], 'Пастушка великанов: Посмертие — Громадинам +3/+3');
    const e = [dummy({ hp: 60 }), dummy({ hp: 60 }), dummy({ hp: 60 })], sl = F([m('gi_slinger', { atk: 0 })], e), zs = ev(sl, 'hit').filter((x) => x.d === 2);
    ok(zs.length >= 2 && zs.length <= 3, `Метатель валунов: цель и её соседи (${zs.length})`);
    eq(ev(F([m('gi_stomper', { atk: 0 })], [dummy(), dummy(), dummy()]), 'hit').filter((x) => x.d === 2).length, 3, 'Топотун: 2 урона всем');
    const cl = m('gi_cloud', { atk: 0 }), gb = m('gi_boy', { atk: 0, hp: 9 }), nb = dummy();
    const rc = F([cl, gb, nb], [dummy()]); ok(last(rc, gb.u) && last(rc, gb.u)[0] === 4 && !last(rc, nb.u), 'Облачная великанша: Громадинам +4/+4, другим — нет');
    const og = m('gi_ogre', { atk: 9, hp: 50 }); eq(last(F([og], [weak()]), og.u), [11, 51], 'Огр-обжора: +2/+2 за убийство');
    const ea = m('gi_eater', { atk: 10, hp: 5 }), re = F([ea], [big({ atk: 9 })]), bs = ev(re, 'sum').filter((x) => x.m.id === 'tk_boulder');
    ok(bs.length === 2 && bs.every((x) => x.m.atk === 5 && x.m.hp === 3 && !x.m.kw.big), 'Пожиратель гор: два валуна с половиной атаки и здоровья');
    const e1 = dummy({ atk: 9 }), e2 = dummy({ atk: 2 }), e3 = dummy({ atk: 9 }), rt = F([dummy()], [e1, e3, e2], { tier: 3, pws: { torbrand: 1 } });
    eq([last(rt, e1.u)[0], last(rt, e2.u)[0], last(rt, e3.u)], [6, 1, null], 'Торбранд: крайним — минус уровень таверны, но не ниже 1');
    eq(last(F([m('gi_boy', { atk: 0, hp: 9 })], [dummy()], { perk: { big: 1 } }), U - 2), [5, 14], 'Дар «Тяжёлая поступь»: Громадинам +5/+5');
  }

  // ---- Кровь и Жажда ----
  {
    const { G, P } = fresh(14020);
    P.shop = [E.mkMinion(G, 'va_bat', 0), E.mkMinion(G, 't_guard', 0)]; P.gold = 5; P.armor = 7; P.hp = 20; P.cheap = 1;
    const sv = put(G, P, 'va_servant', 0), ld = put(G, P, 'va_lady', 0), s0 = sv.atk;
    ok(E.buyCost(P, P.shop[0]) === 0 && E.bloodOf(P.shop[0]) === CARD.va_bat.blood, 'Кровь: золотом не стоит ничего');
    ok(act(G, 0, { t: 'buy', u: P.shop[0].u }).ok && P.gold === 5 && P.hp === 20 - CARD.va_bat.blood && P.armor === 7, 'Кровь: платим здоровьем, броня цела');
    eq([P.cheap, sv.atk - s0], [1, 2], 'Скидка на золото не потрачена; Слуга (+1) и Леди в алом (+1)');
    P.hp = CARD.va_bat.blood; P.shop = [E.mkMinion(G, 'va_bat', 0)];
    ok(act(G, 0, { t: 'buy', u: P.shop[0].u }).err === 'Здоровья слишком мало', 'Кровь: до смерти доплатиться нельзя');
    P.hp = 20; const cp = put(G, P, 'va_cup', 0, P.hand), l0 = ld.atk; act(G, 0, { t: 'play', u: cp.u, at: 2 });
    ok(P.hp === 18 && ld.atk === l0 + 2 + 1, 'Виночерпий: −2 здоровья, соседу +2/+2 (и Леди в алом +1)');
    P.board = [cp, put(G, P, 'va_queen', 0, []), put(G, P, 'va_nurse', 0, [])]; P.hp = 20; const c0 = cp.atk;
    for (const p of G.players.slice(1)) p.board = [];
    next(G); eq([cp.atk - c0, P.hp], [3, 20], 'Королева ночи: −2 здоровья, Вампирам +3/+3; Сиделка: +2 здоровья в начале хода');
    P.hp = 2; const c1 = cp.atk; P.board = [cp, P.board[1]]; next(G); eq([cp.atk, P.hp], [c1, 2], 'Королева ночи: здоровья не хватает — ничего');
    const w = put(G, P, 'dd_bloodwitch', 0); P.hp = 10; for (let i = 0; i < 3; i++) act(G, 0, { t: 'sell', u: put(G, P, 't_guard', 0).u });
    eq(P.hp, 12, 'Кровавая ведьма: +1 здоровье за жертву, не больше 2 за ход');
    const cu = put(G, P, 't_guard', 0), x0 = cu.atk; P.hand = []; P.hp = 10; castIn14(G, P, 'sp_cup', cu.u); ok(P.hp === 8 && cu.atk === x0 + 2, 'Кубок крови: −2 здоровья, +2/+2');
    P.hp = 28; castIn14(G, P, 'sp_ball'); eq(P.hp, RULES.hp, 'Бал вампиров: лечит не выше полного');
  }
  function castIn14(G, P, id, tg) { const x = { u: G.uid++, id, sp: 1 }; P.hand.push(x); return act(G, 0, { t: 'play', u: x.u, tg }); }
  { // Жажда в бою
    const f = (o, oa, en) => F([m('va_fledgling', Object.assign({ atk: 9, hp: 300 }, o))], en || Array.from({ length: 7 }, weak), Object.assign({ miss: 20 }, oa));
    eq([f().heal[0], f({ g: 1 }).heal[0], f({}, { miss: 2 }).heal[0], f({}, { miss: 0 }).heal[0]], [E.THIRST_MAX, E.THIRST_MAX, 2, 0], 'Жажда: +1 за убийство, не больше 5 за бой и не выше полного');
    eq([f({}, {}, [weak(), weak()]).heal[0], f({ g: 1 }, {}, [weak(), weak()]).heal[0]], [2, 4], 'Жажда: 1 за убийство, у золотого — 2');
    const fr = m('va_first', { atk: 9, hp: 300 }), t = m('t_guard', { atk: 9, hp: 300, kw: {} });
    eq(F([fr, t], Array.from({ length: 7 }, weak), { miss: 20 }).heal[0], 7, 'Прародитель: Жажда у всех и без предела');
    const co = m('va_countess', { atk: 9, hp: 99, ou: 5 }), rc = F([co], [weak(), weak()], { miss: 9 }); ok(ev(rc, 'perm').length === 2, 'Юная графиня: растёт навсегда с каждым восстановлением');
    const cn = m('va_count', { atk: 9, hp: 99 }), r2 = F([cn], [weak()], { miss: 9 }); eq([ev(r2, 'perm')[0].a, ev(r2, 'perm')[0].h], [1, 2], 'Ночной граф: +1/+2 навсегда');
    const si = m('va_singer', { atk: 0, hp: 99 }), fl = m('va_fledgling', { atk: 9, hp: 99 }); eq(last(F([fl, si], [weak()], { miss: 9 }), si.u), [2, 100], 'Ночная певица: Вампирам +2/+1');
    ok(ev(F([m('va_coffin', { atk: 0, hp: 1 })], [big()]), 'sum').some((x) => x.m.id === 'tk_vamp' && x.m.kw.thirst), 'Бархатный гроб: призывает вампира с Жаждой');
    const bl = m('va_ball', { atk: 0, hp: 9 }); eq(last(F([bl], [dummy()], { miss: 13 }), bl.u), [4, 13], 'Хозяйка бала: +1/+1 за каждые 3 недостающих здоровья');
    eq([F([t], [weak(), weak(), weak()], { miss: 9, pws: { kazimir2: 1 } }).heal[0], F([t], Array.from({ length: 6 }, weak), { miss: 9, pws: { kazimir2: 2 } }).heal[0]], [2, 4], 'Казимир: первые два убийства за бой (усиленный — четыре)');
  }
  { // лечение и спасение — в партии
    const { G, P } = fresh(14021, 'lucrezia'); P.pw = 0; P.hp = 3; P.armor = 0; P.board = [put(G, P, 't_guard', 0, [])]; P.board[0].atk = 0; P.board[0].hp = 1; G.round = 9;
    for (const p of G.players.slice(1)) { p.tier = 6; p.board = Array.from({ length: 5 }, () => { const x = E.mkMinion(G, 'gr_titan', 0); x.atk = 90; x.hp = 900; return x; }); }
    next(G); ok(P.alive && P.hp === 5 && P.saves === 1 && E.viewFor(G, 0).fight.saved === E.viewFor(G, 0).fight.side, 'Лукреция: вместо гибели — 5 здоровья');
    P.hp = 1; next(G); ok(!P.alive, 'Лукреция: во второй раз — уже нет');
    const q = fresh(14022); q.P.hp = 10; q.P.board = [put(q.G, q.P, 'va_fledgling', 0, [])]; q.P.board[0].atk = 90; q.P.board[0].hp = 900;
    for (const p of q.G.players.slice(1)) p.board = [E.mkMinion(q.G, 't_guard', 0), E.mkMinion(q.G, 't_guard', 0)];
    next(q.G); eq([q.P.hp, E.viewFor(q.G, 0).fight.heal[E.viewFor(q.G, 0).fight.side]], [12, 2], 'Жажда: здоровье вернулось герою');
  }

  // ---- места ----
  {
    const n = 2, pl = (p, my, en) => F(my, en, { place: p, tier: n }, { place: p, tier: n }), D = () => dummy({ hp: 60 });
    const a = [D(), D()], b = [D(), D()], c = pl('castle', a, b);
    ok(last(c, a[0].u)[1] === 64 && last(c, b[0].u)[1] === 64 && ev(c, 'kw').filter((x) => x.k === 'taunt').length === 2, 'Двор замка: крайнему левому +0/+2 за уровень и Провокация — обеим сторонам');
    const f = pl('forest', a, b); eq(ev(f, 'kw').filter((x) => x.k === 'stealth' && x.v === 1).map((x) => x.u).sort(), [a[1].u, b[1].u].sort(), 'Лесная поляна: крайнему правому — Скрытность');
    eq(ev(pl('pass', a, b), 'hit').filter((x) => x.d === n).length, 4, 'Горный перевал: урон крайним');
    eq(ev(pl('mine', a, b), 'kw').filter((x) => x.k === 'stone').length, 2, 'Подземелье: Каменная кожа крайнему правому');
    const j = pl('joust', [dummy({ atk: 3, hp: 90 })], [dummy({ atk: 3, hp: 90 })]); eq(ev(j, 'hit').filter((x) => x.d === 6).length, 2, 'Турнирное поле: первая атака каждой стороны — двойной урон');
    const g = pl('grave', [weak(), weak(), D()], [big()]); const sk = ev(g, 'sum').filter((x) => x.m.id === 'tk_hito' && x.s === 0); ok(sk.length === 1 && sk[0].m.atk === n && sk[0].m.hp === n, 'Кладбище: Скелет на месте первого погибшего');
    const G = newGame({ seed: 14040, players: NAMES8(), mods: { p: 1 } }); act(G, 0, { t: 'hero', id: G.players[0].heroOpts[0] });
    const seen = []; for (let r = 1; r <= 12; r++) { G.round = r; seen.push(E.placeOf(G)); }
    ok(new Set(seen).size === 4 && [0, 3, 6, 9].every((i) => seen[i] === seen[i + 1] && seen[i] === seen[i + 2]), 'Место меняется каждые три хода и не повторяется подряд');
    G.round = 5; const v = E.viewFor(G, 0); ok(v.place === E.placeOf(G) && v.placeLeft === 2 && E.PLACE_LIST[v.ar].id === v.place, 'Вид игрока: место, его арена и сколько ходов осталось');
    ok(!('place' in E.viewFor(newGame({ seed: 14041, players: NAMES8() }), 0)), 'Без переключателя мест нет');
    // причал: золото обеим сторонам
    let pg = null; for (let s = 0; s < 200 && !pg; s++) { const X = newGame({ seed: 15000 + s, players: NAMES8(), mods: { p: 1 } }); if (E.placeOf(X) === 'pier') pg = X; }
    const Q = pg.players[0]; act(pg, 0, { t: 'hero', id: Q.heroOpts[0] }); Q.hero = 'athena'; Q.board = [E.mkMinion(pg, 't_guard', 0)]; Q.board[0].atk = 99; Q.board[0].hp = 99; next(pg);
    eq(Q.gold, RULES.goldAt(pg.round) + 1, 'Старый причал: победителю +1 золотой');
    Q.board = []; for (const p of pg.players.slice(1)) { p.board = [E.mkMinion(pg, 't_guard', 0)]; p.board[0].hp = 99; } next(pg); eq(Q.gold, RULES.goldAt(pg.round) + 2, 'Старый причал: проигравшему +2');
  }

  // ---- рост героя ----
  {
    ok(E.HERO_LIST.every((h) => [0, 1].every((pw) => (E.powerOf(h.id, pw).cost == null) === !!E.POW_UP[h.id + (pw ? '2' : '')])), 'Усиленный текст есть у каждой силы, которая действует сама, и только у них');
    const G = newGame({ seed: 14050, players: NAMES8(), mods: { h: 1, b: 1, g: 1 } }), P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0], pw: 0 });
    while (G.round < 5) { P.hp = 30; next(G); }
    ok(P.choice && P.choice.k === 'guest' && G.guest === P.choice.id && P.choice.opts.length === 2, '5-й ход: гость таверны');
    ok(G.players.slice(1).every((p) => !p.alive || !p.choice), 'Боты гостю ответили');
    ok(act(G, 0, { t: 'choose', i: -1 }).ok && !P.choice, 'Гостю можно отказать');
    P.hp = 30; next(G);
    ok(P.choice.k === 'grow' && P.choiceQ.length === 1 && P.choiceQ[0].k === 'boon', '6-й ход: рост героя, следом — Дар');
    ok(!act(G, 0, { t: 'choose', i: -1 }).ok && !act(G, 0, { t: 'choose', i: 5 }).ok, 'От роста отказаться нельзя');
    const id = P.choice.opts[1].id; act(G, 0, { t: 'choose', i: 1 }); ok(P.grow === id && P.choice.k === 'boon', 'Выбрали рост — открылся Дар');
    act(G, 0, { t: 'ready' }); ok(!P.choice, 'Ход закончен — Дар пропущен');
    const H = newGame({ seed: 14051, players: NAMES8(), mods: { h: 1, r: 1, q: 1, b: 1 } }), Q = H.players[0]; act(H, 0, { t: 'hero', id: Q.heroOpts[0] });
    while (H.round < 6) { Q.hp = 30; next(H); } act(H, 0, { t: 'ready' }); ok(Q.grow && !Q.choice && !(Q.choiceQ || []).length, 'Не выбрали рост — берётся первый вариант');
    // варианты для каждой силы
    let bad = 0; for (const h of E.HERO_LIST) for (const pw of [0, 1]) { const q = fresh(14052, h.id); q.P.pw = pw; const o = E.growOpts(q.G, q.P); if (o.length !== 2 || o[0] === o[1] || o.some((i) => !E.growText(h.id, pw, i))) { bad++; console.log(h.id, pw, o); } }
    eq(bad, 0, 'У каждой силы два разных улучшения с текстом');
  }
  { // сами улучшения
    const q = fresh(14060, 'babayaga'); q.P.pw = 0; q.P.gold = 30; const cc = HERO.babayaga.power.cost, t = put(q.G, q.P, 't_guard', 0), a0 = t.atk;
    q.P.grow = 'cheap'; eq(E.powerState(q.G, q.P).cost, cc - 1, 'Сноровка: сила дешевле на 1');
    q.P.grow = 'twice'; ok(act(q.G, 0, { t: 'power' }).ok && act(q.G, 0, { t: 'power' }).ok && !act(q.G, 0, { t: 'power' }).ok && q.P.gold === 30 - 2 * cc, 'Второе дыхание: дважды за ход');
    q.P.used = false; q.P.usedN = 0; q.P.grow = 'gift'; act(q.G, 0, { t: 'power' }); eq(t.atk, a0 + 2, 'Пример для всех: ещё +2/+2');
    q.P.grow = 'sec'; eq([E.pwN(q.P, 'babayaga2'), E.pwN(q.P, 'babayaga')], [1, 1], 'Вторая сила: действуют обе');
    ok(E.powerState(q.G, q.P).active, 'Вторая сила: кнопка прежней силы на месте');
    const o = fresh(14061, 'babayaga'); o.P.pw = 1; ok(!E.powerState(o.G, o.P).active, 'Сила действует сама — кнопки нет');
    o.P.grow = 'sec'; ok(E.powerState(o.G, o.P).active && E.powerState(o.G, o.P).pw === 0, 'Вторая сила с кнопкой — кнопка появилась');
    o.P.grow = 'up'; eq(E.pwsOf(o.P).babayaga2, 2, 'Мастерство: сила вдвое');
  }
  { // усиленные силы в бою: по тексту POW_UP
    const X = (k, n, a, b, o) => F(a, b, Object.assign({ tier: 2, round: 6, pws: { [k]: n } }, o)), D = (o) => dummy(o);
    const kw = (r, k) => ev(r, 'kw').filter((e) => e.k === k && e.v === 1).length;
    eq([1, 2].map((n) => kw(X('athena2', n, [D(), D(), D()], [D()]), 'shield')), [1, 2], 'Щит: одному / двум');
    eq([1, 2].map((n) => ev(X('thor', n, [D()], [D()]), 'hit').filter((x) => x.d === 3).length), [1, 2], 'Гром: раз / дважды');
    const s = D({ atk: 5 }); eq(last(X('thor2', 2, [s], [D()]), s.u)[0], 10, 'Ярость и +5/+5');
    const e = D({ atk: 5 }); eq(last(X('ra2', 2, [D()], [e]), e.u)[0], 3, 'Ослепление: −2');
    eq([1, 2].map((n) => kw(X('isis', n, [D(), D(), D()], [D()]), 'reborn')), [1, 2], 'Возрождение: одному / двум');
    eq([1, 2].map((n) => kw(X('isis2', n, [D(), D(), D()], [D()]), 'regen')), [1, 2], 'Регенерация: одному / двум');
    eq([1, 2].map((n) => ev(X('babayaga2', n, [D()], [D({ atk: 8 }), D({ atk: 8 }), D({ atk: 8 })]), 'buf').filter((x) => x.atk === 4).length), [1, 2], 'Половина атаки: одному / двум');
    eq([1, 2].map((n) => ev(X('pele', n, [D()], [D(), D(), D(), D(), D()]), 'hit').filter((x) => x.d === 2).length), [2, 4], 'Пороховой залп: двоим / четверым');
    eq([1, 2].map((n) => kw(X('grimbold', n, [D(), D(), D()], [D()]), 'stone')), [1, 2], 'Каменная кожа: одному / двум');
    eq([1, 2].map((n) => kw(X('rowena2', n, [D(), D(), D(), D(), D()], [D()]), 'stealth')), [2, 4], 'Скрытность: двум / четырём');
    eq([1, 2].map((n) => ev(X('grymza2', n, [D()], [D()]), 'dice').length), [1, 2], 'Кубик: раз / дважды');
    eq([1, 2].map((n) => ev(X('darina2', n, [D()], [D(), D(), D()]), 'hit').filter((x) => x.d === 4).length), [1, 2], 'Огонь дракона: одному / двум');
    // свежие силы (правила версии 15): обычная и усиленная
    eq([1, 2].map((n) => ev(X('hel2', n, [weak(), weak(), weak(), weak(), weak()], [big()]), 'zap').filter((x) => x.k === 'last').length), [2, 4], 'Последнее слово: двое / четверо');
    eq([1, 2].map((n) => ev(X('susanoo', n, [big({ atk: 20 })], [weak(), weak(), weak()]), 'sum').filter((x) => x.s === 0).length), [1, 2], 'Призыв павших: один / два');
    eq([1, 2].map((n) => ev(X('brigitta2', n, [D()], [D({ atk: 1 }), D({ atk: 1 })]), 'miss').length), [1, 2], 'Глубокий ров: одна / две атаки мимо');
    eq([1, 2].map((n) => ev(X('brigitta', n, [D()], [D()]), 'sum')[0].m.hp), [10, 20], 'Каменный заслон: 5 / 10 здоровья за уровень');
    eq([1, 2].map((n) => ev(X('osvin2', n, [D()], [D({ atk: 1 }), D({ atk: 1 }), D({ atk: 1 })]), 'stun').filter((x) => x.v).length), [1, 2], 'Оглушительный удар: один / двое');
    eq([1, 2].map((n) => ev(X('osvin', n, [D({ atk: 1, hp: 900 })], [D({ hp: 900 })]), 'hit').some((x) => x.d === 4 * n)), [true, true], 'Громовой колокол: 2 / 4 за уровень');
    eq([1, 2].map((n) => ev(X('ksantia', n, [D()], [D(), D(), D()]), 'burn').length), [1, 2], 'Первая искра: один / двое');
    eq([1, 2].map((n) => last(X('severin2', n, [D({ hp: 5 }), D()], [D({ hp: 200 })]), U - 3)), [[0, 7], [0, 9]], 'Тихий укус: 1 / 2 за уровень');
    eq([1, 2].map((n) => ev(X('lukan', n, [D(), D()], [D()], { round: 7 }), 'kw').filter((x) => x.k === 'hunt').length), [0, 2], 'Полнолуние: каждый второй / каждый ход');
    eq([1, 2].map((n) => ev(X('izanami', n, [weak(), weak(), weak()], [big()]), 'sum').length), [1, 2], 'Изабо: Скелет за первого / за двоих');
  }

  // ---- гости ----
  {
    eq(E.GUEST_LIST.length, 10, 'Десять гостей'); ok(E.GUEST_LIST.every((g) => g.deals.length === 2 && g.deals.some((d) => d.cost <= 2)), 'У каждого два предложения, одно — недорогое');
    let bad = 0;
    for (const g of E.GUEST_LIST) for (const i of [0, 1]) for (const empty of [0, 1]) {
      const { G, P } = fresh(14100); G.guest = g.id; G.tribes = E.TRIBE_IDS.slice(); P.tier = 3; P.hp = 20; P.gold = 10;
      if (!empty) for (const id of ['t_guard', 'rb_lookout', 'gi_boy']) put(G, P, id, 0);
      P.choice = null; E.offerGuest(G, P); const why = E.dealWhy(G, P, g.id, i), g0 = P.gold, h0 = P.hp, p0 = poolTotal(G), r = act(G, 0, { t: 'choose', i });
      if (r.ok === !!why) { bad++; console.log('  гость', g.id, i, why, r.err); }
      if (r.ok && g.deals[i].cost && P.gold > g0 - g.deals[i].cost && !['taxman', 'dicer'].includes(g.id)) { bad++; console.log('  цена', g.id, i); }
      if (r.ok && g.deals[i].hp && P.hp !== h0 - g.deals[i].hp) { bad++; console.log('  здоровье', g.id, i); }
      while (P.disc) act(G, 0, { t: 'pick', u: P.disc[0].u });
      if (poolTotal(G) !== pool0(G) || p0 !== pool0(G) || E.slotsOf(P.board) > 7) { bad++; console.log('  пул/места', g.id, i, poolTotal(G), pool0(G)); }
    }
    eq(bad, 0, 'Каждое предложение каждого гостя: цена, условие, пул сходится — и с пустым столом');
    const { G, P } = fresh(14101); G.guest = 'brewer'; P.tier = 4; const x = put(G, P, 't_guard', 0); x.atk += 5; x.hp += 6; E.offerGuest(G, P); act(G, 0, { t: 'choose', i: 0 });
    const y = P.board[0], c = CARD[y.id]; ok(c.tier === 2 && y.atk === c.atk + 5 && y.hp === c.hp + 6 && y.u === x.u, 'Зелье перемен: уровень выше, усиления остались');
    P.choice = null; G.guest = 'mentor'; E.offerGuest(G, P); P.gold = 0; { const w = E.viewFor(G, 0).me.choice.why; ok(w.length === 2 && w.every((z, i) => z === (E.dealWhy(G, P, 'mentor', i) || '')) && w[1], 'Гость: экран знает, какое предложение нельзя принять и почему'); }
    ok(!act(G, 0, { t: 'choose', i: 1 }).ok && P.choice, 'Гость: нет золота — нельзя, выбор остаётся');
    const gs = []; const H = newGame({ seed: 14102, players: NAMES8(), mods: { g: 1 } }), Q = H.players[0]; act(H, 0, { t: 'hero', id: Q.heroOpts[0] });
    while (H.phase === 'recruit' && H.round < 14) { Q.hp = 30; if (H.guest) gs.push([H.round, H.guest]); next(H); } if (H.guest) gs.push([H.round, H.guest]);
    ok(gs.length >= 3 && gs.every(([r], i) => r === 5 + 3 * i) && new Set(gs.map((z) => z[1])).size === gs.length, `Гости приходят на 5, 8, 11-м… ходу и не повторяются (${gs.map((z) => z.join(':')).join(' ')})`);
  }

  { // порядок в руке важен для Засады — его можно менять; следующее место боя видно заранее
    const { G, P } = fresh(14103), l = ['rb_lookout', 'rb_archer', 'rb_dog'].map((id) => put(G, P, id, 0, P.hand));
    ok(act(G, 0, { t: 'move', u: l[2].u, at: 0 }).ok, 'Переставить в руке'); eq(P.hand.map((x) => x.u), [l[2].u, l[0].u, l[1].u], 'Порядок в руке новый');
    const H = newGame({ seed: 14104, players: NAMES8(), mods: { p: 1 } }); act(H, 0, { t: 'hero', id: H.players[0].heroOpts[0] });
    let bad = 0, was = null; for (let i = 0; i < 7; i++) { H.players[0].hp = 30; const v = E.viewFor(H, 0); if (was && v.place !== (was.placeLeft === 1 ? was.placeNext : was.place)) bad++; was = v; next(H); }
    eq(bad, 0, 'Место боя меняется тогда и на то, что обещано');
  }

  // ---- заклинания, Дары, Подвиги, герои ----
  {
    const { G, P } = fresh(14110); const h = put(G, P, 't_guard', 0, P.hand), a0 = h.atk;
    castIn14(G, P, 'sp_hideout'); ok(E.isAmb(h) && h.atk === a0 + 2, 'Лесное укрытие: Засада и +2/+2 существу в руке');
    const n0 = P.hand.length; castIn14(G, P, 'sp_highway'); eq(P.hand.length, n0 + 2, 'Лихие люди: два Головореза в руку');
    const keep = P.hand; P.hand = Array.from({ length: RULES.maxHand - 1 }, () => E.mkMinion(G, 'tk_thug', 1)); P.fxl = []; castIn14(G, P, 'sp_highway');
    ok(P.hand.length === RULES.maxHand && P.fxl.filter((x) => x.k === 'lost').length === 1, 'В руке одно место: вторая карта пропала, и это видно'); P.hand = keep;
    const b = put(G, P, 'gi_boy', 0), t = put(G, P, 't_guard', 0), b0 = b.hp; castIn14(G, P, 'sp_porridge', b.u); eq(b.hp, b0 + 3, 'Великанья каша: Громадине +2/+3');
    castIn14(G, P, 'sp_growth', t.u); ok(E.isBig(t) && t.atk === CARD.t_guard.atk + 6, 'Зелье роста: стало Громадиной, +6/+7');
    P.board = [b, t, put(G, P, 'gi_club', 0, []), put(G, P, 't_guard', 0, [])]; ok(!castIn14(G, P, 'sp_growth', P.board[3].u).ok, 'Зелье роста: нет второго места — нельзя'); P.hand = [];
    P.perks = ['f4_gi1', 'f4_va2']; const v = put(G, P, 'va_bat', 0, P.hand); P.board = [b]; act(G, 0, { t: 'play', u: v.u }); const v0 = v.atk, bb = b.atk; P.hp = 20; E.recruitCtx(G, P, 'hero').bleed(1); eq(v.atk, v0 + 2, 'Дар «Вечная ночь»: Вампирам +2/+2');
    for (const p of G.players.slice(1)) p.board = []; P.perks.push('f4_va1'); P.hp = 10; next(G); eq([b.atk - bb, P.hp], [1, 13], 'Дары «Крепкие кости» (+1/+1 Громадинам) и «Сытный ужин» (+3 после победы)');
    P.quest = { id: 'q_bled', n: 0, need: 3, r: 'g_armor', done: 0 }; E.recruitCtx(G, P, 'hero').bleed(3); ok(P.quest.done, 'Подвиг «Кровавый договор»');
    P.quest = { id: 'q_bigs', n: 0, need: 1, r: 'g_armor', done: 0 }; next(G); ok(P.quest.done, 'Подвиг «Парад великанов»');
    P.quest = { id: 'q_amb', n: 0, need: 1, r: 'g_armor', done: 0 }; const w = put(G, P, 't_guard', 0); w.hp = 1; w.atk = 0; w.kw = { taunt: 1 }; P.board = [w, put(G, P, 't_guard', 0, [])]; P.board[1].atk = 0; P.board[1].hp = 500; P.hand = [put(G, P, 'rb_lookout', 0, [])];
    for (const p of G.players.slice(1)) { p.board = [E.mkMinion(G, 'tk_thug', 0)]; p.board[0].atk = 1; p.board[0].hp = 500; } next(G); ok(P.quest.done, 'Подвиг «Лесной закон»');
    P.quest = { id: 'q_full', n: 0, need: 7, r: 'g_armor', done: 0 }; P.hp = 30; P.board = ['gi_boy', 'gi_boy', 'gi_club', 't_guard'].map((id) => put(G, P, id, 0, [])); next(G); ok(P.quest.done, 'Подвиг «Полный стол»: считаются места, а не существа');
    const R = fresh(14111, 'marika'); R.P.pw = 0; R.P.tier = 3; act(R.G, 0, { t: 'power' }); ok(R.P.hand[0].id === 'tk_thug' && R.P.hand[0].atk === 3 + 2, 'Марика: Головорез +1/+1 за уровень выше первого');
  }
}

console.log('Версия 15: Постройки, Наездники, Гроза, Огонь, герои:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null }, o || {});
  const dummy = (o) => m('t_guard', Object.assign({ atk: 0, hp: 99, kw: {} }, o || {}));
  const b = (id, fl, o) => m(id, Object.assign({ fl: fl || 1 }, o || {}));
  const F = (x, y, ox, oy, seed) => runCombat(sd(x, ox), sd(y, oy), seed || 1);
  const pair = (host, rid, o) => { const h = typeof host === 'string' ? m(host) : host; E.putRider(h, Object.assign(m(rid), o || {})); return h; };
  const last = (r, u) => { const l = ev(r, 'buf').filter((e) => e.u === u); return l.length ? [l[l.length - 1].atk, l[l.length - 1].hp] : null; };
  const firstAtt = (r) => r.log.findIndex((e) => e.e === 'att');
  const early = (r, e) => r.log.slice(0, firstAtt(r) < 0 ? r.log.length : firstAtt(r)).filter((x) => x.e === e);
  const fresh = (seed, hero, pw) => { const q = soloT(seed, hero || 'freya'); q.P.pw = pw || 0; q.P.board = []; q.P.hand = []; q.P.perks = []; q.P.used = false; return q; };
  const next = (G) => { for (const p of G.players) p.ready = true; resolveRound(G); };
  const play = (G, P, id, g, a) => { const x = put(G, P, id, g || 0, P.hand); const r = act(G, 0, Object.assign({ t: 'play', u: x.u }, a || {})); ok(r.ok, `выставили ${CARD[id].name} ${r.err || ''}`); return x; };
  const calm = (G) => { for (const p of G.players.slice(1)) { p.board = [E.mkMinion(G, 't_guard', 0)]; p.board[0].atk = 0; p.board[0].hp = 1; } };
  const lose = (G) => { for (const p of G.players.slice(1)) { p.board = [E.mkMinion(G, 't_guard', 0)]; p.board[0].atk = 900; p.board[0].hp = 9000; } };

  // ---- фракции ----
  ok(E.TRIBE_IDS.length === 20 && ['zo', 'na', 'bu', 'og'].every((t) => E.CARD_LIST.filter((c) => c.tribe === t && !c.token && !c.tribe2).length === 18 && E.TRIBES[t].hint && E.MOUNT[t]), 'Четыре новые фракции по 18 существ');
  ok(E.TRIBE_IDS.concat('ne').every((t) => E.MOUNT[t] && E.MOUNT[t].text && (E.MOUNT[t].kw || E.MOUNT[t].k || E.MOUNT[t].soc || E.MOUNT[t].sot || E.MOUNT[t].cast)), 'Бонус скакуна есть у каждой фракции и у Наёмников');
  ok(E.CARD_LIST.filter((c) => c.tribe2 && !c.grown && ['zo', 'na', 'bu', 'og'].some((t) => E.cardIs(c, t))).length === 20, 'Двадцать двойных существ с новыми фракциями');

  // ---- Постройки: бой ----
  {
    const t = b('zo_fence', 1, { atk: 5, hp: 20 }), e = dummy({ atk: 1, hp: 30 });
    const r = F([t], [e]); ok(ev(r, 'att').every((x) => x.u !== t.u) && ev(r, 'hit').some((x) => x.u === e.u && x.d === 5), 'Постройка не атакует, но бьёт в ответ');
    eq(F([b('zo_fence', 1, { atk: 9 })], [b('zo_fence', 1, { atk: 9 })]).w, -1, 'Две Постройки друг против друга — ничья');
    const wt = b('zo_watch', 3, { hp: 90 }), a = dummy({ atk: 1 }), e2 = dummy({ hp: 9 });
    eq(ev(F([a, wt], [e2]), 'hit').filter((x) => x.u === e2.u).slice(0, 2).map((x) => x.d), [1, 3], 'Сторожевая вышка: атакует сосед — 1 урон за этаж');
    eq(ev(F([a, b('zo_ballista', 2, { hp: 90 })], [dummy()]), 'hit').filter((x) => x.d > 1)[0].d, 10, 'Башня с баллистой: 5 за этаж');
    const n1 = dummy(), n2 = dummy(), far = dummy(), bl = F([n1, b('zo_bell', 2), n2, far], [dummy()]);
    ok(last(bl, n1.u).join() === '4,101' && last(bl, n2.u).join() === '4,101' && !last(bl, far.u), 'Башня с набатом: соседям +2/+1 за этаж');
    const c1 = dummy({ atk: 3 }), c2 = dummy({ atk: 4 }), br = F([c1, b('zo_bridge', 1, { hp: 500 }), c2], [dummy({ hp: 900 })]);
    eq(ev(br, 'att').slice(0, 2).map((x) => x.u), [c1.u, c2.u], 'Подъёмный мост: второй сосед атакует следом'); 
    const seq = (fl) => { const q = F([dummy({ atk: 3 }), b('zo_bridge', fl, { hp: 500 }), dummy({ atk: 4 })], [dummy({ hp: 900 }), dummy({ hp: 900, atk: 0 })]); return ev(q, 'trig').length; };
    eq([seq(1), seq(3)], [1, 3], 'Подъёмный мост: за бой столько раз, сколько этажей');
    const s1 = dummy({ hp: 50 }), bs = F([s1, b('zo_bastion', 2, { hp: 500 })], [dummy({ atk: 9 })], null, null, 3), hs = ev(bs, 'hit').filter((x) => x.u === s1.u);
    ok(!hs.length || hs[0].d === 5, 'Бастион: соседу на 2 меньше за этаж'); ok([1, 2, 3, 4, 5, 6].some((z) => ev(F([dummy({ hp: 50, kw: { taunt: 1 } }), b('zo_bastion', 2, { hp: 500 })], [dummy({ atk: 9 })], null, null, z), 'hit').some((x) => x.d === 5)), 'Бастион: удар на 9 стал ударом на 5');
    const p1 = m('t_guard', { atk: 4, hp: 9, kw: { taunt: 1 } }), ch = F([p1, b('zo_chapel', 2, { hp: 500 })], [dummy({ atk: 30, hp: 300 })]), bk = ev(ch, 'sum');
    ok(bk.length === 1 && bk[0].m.id === 't_guard' && bk[0].m.atk === 4 && bk[0].m.hp === 6, 'Придорожная часовня: первый сосед вернулся с двумя третями здоровья');
    const cu = m('t_guard', { atk: 1, hp: 5, kw: { taunt: 1 } }), ca = F([cu, b('zo_cathedral', 2, { hp: 5000 })], [dummy({ atk: 30, hp: 900 })]);
    eq(ev(ca, 'save').filter((x) => x.u === cu.u).length, 2, 'Кафедральный собор: сосед устоял столько раз, сколько этажей');
    const weakE = dummy({ atk: 1, hp: 50 }), strongE = dummy({ atk: 9, hp: 90 }), jl = (fl) => ev(F([b('zo_dungeon', fl, { hp: 900 }), dummy()], [weakE, strongE].map((x) => Object.assign({}, x, { kw: {} }))), 'jail').map((x) => x.u);
    eq([jl(1), jl(3)], [[weakE.u], [strongE.u]], 'Темница: на первом этаже — слабейший, на третьем — сильнейший');
    const jr = F([b('zo_dungeon', 3, { hp: 900, kw: { build: 1 } }), dummy({ atk: 1 })], [Object.assign({}, weakE, { kw: {} }), Object.assign({}, strongE, { kw: {} })]);
    ok(!ev(jr, 'att').slice(0, 20).some((x) => x.u === strongE.u || x.t === strongE.u), 'Темница: запертый не атакует, и его не атакуют');
    const big1 = dummy({ hp: 200 }), en = F([m('zo_engineer', { atk: 0, hp: 200 }), b('zo_fence', 1, { hp: 1 })], [dummy({ atk: 5, hp: 90 }), big1]); eq(ev(en, 'hit').filter((x) => x.d === 8).length, 2, 'Осадный мастер: 8 урона двум врагам');
    const ct = m('zo_carter', { hp: 1, kw: { taunt: 1 } }), k1 = dummy(); eq(last(F([ct, k1], [dummy({ atk: 5 })]), k1.u), [3, 104], 'Возчик камня: соседям +3/+5');
    const cr = F([b('dd_crypt', 3, { hp: 1, kw: { build: 1, taunt: 1 } })], [dummy({ atk: 5 })]); eq(ev(cr, 'sum').map((x) => [x.m.id, x.m.atk, x.m.hp]), Array(3).fill(['tk_hito', TX('dd_crypt'), TX('dd_crypt')]), 'Фамильный склеп: Скелеты по числу этажей');
    const bc = dummy({ hp: 99 }); eq(ev(F([dummy({ atk: 1 }), b('dd_beacon', 3, { hp: 90 })], [bc]), 'burn')[0].n, 3, 'Огненный маяк: поджигает цель соседа');
  }
  // ---- Постройки: таверна ----
  {
    const { G, P } = fresh(15010); const f = put(G, P, 'zo_fence', 0), h0 = f.hp; calm(G);
    eq([f.fl, E.floorsOf(f)], [1, 1], 'Новая Постройка — один этаж'); next(G); eq([f.fl, f.hp], [2, h0 + 2], 'Начало хода: +1 этаж и 2 здоровья за уровень карты');
    calm(G); next(G); calm(G); next(G); eq([f.fl, f.hp], [3, h0 + 4], 'Выше трёх этажей Постройка сама не растёт');
    E.recruitCtx(G, P, null).raise(f); eq([f.fl, f.hp], [3, h0 + 6], 'Поднять трёхэтажную — просто здоровье');
    const ap = put(G, P, 'zo_apprentice', 0), a0 = ap.atk; play(G, P, 'zo_watch'); eq(ap.atk, a0 + 2, 'Подмастерье зодчего: +2/+2 за Постройку'); 
    const w = P.board.find((x) => x.id === 'zo_watch'); P.board = [w]; w.fl = 1; play(G, P, 'zo_mason'); eq(w.fl, 2, 'Каменщик: Постройка выросла на этаж'); P.board = []; const ms = play(G, P, 'zo_mason'); eq([ms.atk, ms.hp], [4, 5], 'Каменщик без Построек: +1/+2');
    P.board = []; const kt = put(G, P, 'zo_kitchen', 0), x1 = put(G, P, 't_guard', 0); P.board = [x1, kt]; x1.atk = 1; calm(G); next(G); eq(x1.atk, 2, 'Полевая кухня: соседу +1/+1'); kt.fl = 3; calm(G); next(G); eq(x1.atk, 4, 'Полевая кухня с третьего этажа: +2/+2');
    P.board = []; const f1 = put(G, P, 'zo_fence', 0); put(G, P, 'zo_surveyor', 0); f1.fl = 1; calm(G); next(G); eq(f1.fl, 3, 'Землемер: самая низкая Постройка +1 этаж (и ещё +1 сама)');
    P.board = []; const g1 = put(G, P, 'zo_fence', 0), g2 = put(G, P, 'zo_watch', 0); put(G, P, 'zo_master', 0); calm(G); next(G); eq([g1.fl, g2.fl], [3, 3], 'Мастер-строитель: все Постройки +1 этаж');
    P.board = []; const h1 = put(G, P, 'zo_fence', 0); put(G, P, 'zo_architect', 0); calm(G); next(G); eq(h1.fl, 3, 'Великий зодчий: два этажа за ход'); calm(G); next(G); eq(h1.fl, 5, 'Великий зодчий: до пяти этажей');
    P.board = []; const ci = put(G, P, 'zo_citadel', 0), o1 = put(G, P, 't_guard', 0), o0 = o1.atk; calm(G); next(G); eq(o1.atk, o0 + 1, 'Цитадель: остальным +1/+1'); ci.fl = 3; calm(G); next(G); eq(o1.atk, o0 + 3, 'Цитадель с третьего этажа: +2/+2');
    P.board = []; const c0 = put(G, P, 't_guard', 0), cs = put(G, P, 'dd_castle', 0), q0 = c0.atk; void cs; play(G, P, 't_cry'); ok(c0.atk >= q0 + 2, 'Рыцарский замок: после Клича соседям +2/+2');
    P.board = []; P.hand = []; const mk = put(G, P, 'dd_market', 0); mk.fl = 2; calm(G); next(G); ok(P.hand.some((x) => E.ITEM[x.id]), 'Рыночная площадь: на третьем этаже куёт вещь');
    P.board = []; P.hand = []; const st = put(G, P, 'dd_stable', 0), sp = put(G, P, 't_guard', 0); st.fl = 3; E.putRider(sp, E.mkMinion(G, 'na_squire', 0)); const s0 = sp.atk; calm(G); next(G); eq(sp.atk, s0 + 4, 'Королевская конюшня: паре +1/+1 и ещё по этажам');
    P.board = []; const t1 = put(G, P, 't_guard', 0), t2 = put(G, P, 'zo_fence', 0); P.gold = 9; const sc = t2.hp; t2.fl = 1; ok(!castIn14(G, P, 'sp_scaffold', t1.u).ok, 'Строительные леса: только на Постройку'); P.hand = []; castIn14(G, P, 'sp_scaffold', t2.u); eq([t2.fl, t2.hp], [2, sc + 4], 'Строительные леса: этаж и +0/+2');
    castIn14(G, P, 'sp_masonry'); eq([t1.atk, t2.hp], [CARD.t_guard.atk + 2, sc + 8], 'Укрепить стены: крайним +2/+4');
  }
  // ---- Наездники ----
  {
    const { G, P } = fresh(15020); const h = put(G, P, 't_guard', 0), a0 = h.atk, hp0 = h.hp; const gr = put(G, P, 'na_groom', 0);
    const r = play(G, P, 'na_shield', 0, { onto: h.u }); eq([P.board.length, h.atk, h.hp, !!h.kw.shield, h.rd.id], [2, a0 + CARD.na_shield.atk + TX('na_groom'), hp0 + TX('na_groom', 1), true, 'na_shield'], 'Верхом: атака и Щит — скакуну, Конюх: паре прибавка'); void r; void gr;
    // «Верхом», Постройка и Громадина — не свойства: поглощением и Алхимиком не передаются
    { const { G: g3, P: p3 } = fresh(15197); p3.tier = 6; put(g3, p3, 'pe_whitediv', 0); const dr = put(g3, p3, 'pe_glutton', 0); p3.shop = [E.mkMinion(g3, 'na_shield', 0)]; E.recruitCtx(g3, p3, dr.u).consume(dr); ok(dr.kw.shield && !dr.kw.ride, 'Белый дракон: Щит всадника — да, «Верхом» — нет');
      p3.shop = [E.mkMinion(g3, 'dd_gatehouse', 0)]; E.recruitCtx(g3, p3, dr.u).consume(dr); ok(dr.kw.stone && dr.kw.taunt && !dr.kw.build, 'Белый дракон: съел башню — Постройкой не стал');
      p3.board = []; const a1 = put(g3, p3, 't_guard', 0), a2 = put(g3, p3, 'na_shield', 0); p3.hand = []; const al = put(g3, p3, 'ne_alch', 0, p3.hand); act(g3, 0, { t: 'play', u: al.u, at: 1 }); ok(a1.kw.shield && a2.kw.taunt && !a1.kw.ride, 'Алхимик: соседи меняются свойствами, но не «Верхом»'); }
    // смена всадника: прежний уходит, оставив золотой; пар — не больше трёх
    { const { G: g2, P: p2 } = fresh(15199); const hs = ['rp_envoy', 't_guard', 'pe_chick', 'gb_cart'].map((id) => put(g2, p2, id, 0));
      const seat = (r, x) => act(g2, 0, { t: 'play', u: put(g2, p2, r, 0, p2.hand).u, onto: x.u }); p2.hand = [];
      ok(seat('na_scout', hs[0]).ok && seat('na_shield', hs[1]).ok && seat('na_archer', hs[2]).ok, 'Три пары — можно'); const r4 = seat('na_lancer', hs[3]); ok(!r4.ok && /Больше 3 пар/.test(r4.err) && !hs[3].rd && p2.hand.length === 1, 'Четвёртая пара — нельзя, всадник остался в руке');
      const g0 = p2.gold, a0 = hs[1].atk, n0 = g2.pool.na_shield; ok(act(g2, 0, { t: 'play', u: p2.hand[0].u, onto: hs[1].u }).ok && hs[1].rd.id === 'na_lancer' && !hs[1].kw.shield, 'Смена всадника: новый сел, свойства прежнего ушли');
      eq([p2.gold, hs[1].atk, g2.pool.na_shield, p2.hand.length], [g0 + 1, a0 - CARD.na_shield.atk + CARD.na_lancer.atk, n0 + 1, 0], 'Смена всадника: 1 золотой, атака и пул верны'); }
    P.hand = [];
    const f = put(G, P, 'zo_fence', 0), q = put(G, P, 'na_squire', 0, P.hand); ok(!act(G, 0, { t: 'play', u: q.u, onto: f.u }).ok && P.hand.includes(q), 'На Постройке не ездят');
    const q2 = put(G, P, 'na_scout', 0); ok(!act(G, 0, { t: 'mount', u: q2.u, onto: q2.u }).ok && act(G, 0, { t: 'mount', u: q2.u, onto: gr.u }).ok && gr.rd && !P.board.includes(q2), 'Всадник со стола тоже садится верхом');
    P.hand = []; act(G, 0, { t: 'sell', u: h.u }); ok(P.hand.length === 1 && P.hand[0].id === 'na_shield' && P.hand[0].atk === CARD.na_shield.atk && P.hand[0].kw.shield, 'Продали скакуна — всадник вернулся в руку');
    eq(poolTotal(G) > 0, true, 'пул цел');
    P.board = []; P.hand = []; const hs = [0, 1, 2].map(() => put(G, P, 't_guard', 0)); E.putRider(hs[0], E.mkMinion(G, 'na_squire', 0)); E.checkTriple(G, P); ok(P.hand.some((x) => x.id === 't_guard' && x.g) && P.hand.some((x) => x.id === 'na_squire' && !x.g), 'Тройка из скакунов: золотой и всадник — в руке');
    P.board = []; P.hand = []; const ho = [put(G, P, 't_cry', 0), put(G, P, 't_bun', 0)]; for (const x of ho) E.putRider(x, E.mkMinion(G, 'na_squire', 0)); put(G, P, 'na_squire', 0, P.hand); E.checkTriple(G, P); ok(P.hand.length === 1 && P.hand[0].g && P.hand[0].id === 'na_squire' && ho.every((x) => !x.rd) && ho[0].atk === CARD.t_cry.atk, 'Тройка из всадников: и те, что в седле');
    P.board = []; P.hand = []; const wh = put(G, P, 'na_warhorse', 0), w0 = [wh.atk, wh.hp]; play(G, P, 'na_squire', 0, { onto: wh.u }); eq([wh.atk, wh.hp], [w0[0] + CARD.na_squire.atk + 3, w0[1] + 3], 'Боевой конь: ещё +3/+3');
    put(G, P, 'na_saddler', 0); const w1 = wh.atk; calm(G); next(G); eq(wh.atk, w1 + 1, 'Шорник: парам +1/+1'); P.board = [wh]; put(G, P, 'na_trainer', 0); const w2 = wh.atk; calm(G); next(G); eq(wh.atk, w2 + TX('na_trainer'), 'Старая наездница: парам прибавка');
    P.board = []; P.hand = []; play(G, P, 'na_tamer'); ok(P.disc && P.disc.every((x) => E.isTribe(x, 'na')), 'Объездчик: Раскопки Наездников'); act(G, 0, { t: 'pick', u: P.disc[0].u });
    P.board = []; P.hand = []; const jh = put(G, P, 't_guard', 0), j0 = jh.atk; play(G, P, 'dd_jouster', 0, { onto: jh.u }); eq(jh.atk, j0 + CARD.dd_jouster.atk + TX('dd_jouster'), 'Рыцарь на турнире: посадили — скакуну прибавка'); P.board = []; const js = play(G, P, 'dd_jouster'); eq(js.atk, CARD.dd_jouster.atk, 'Рыцарь на турнире пешим — без прибавки');
    P.board = []; P.hand = []; const eh = put(G, P, 't_guard', 0); E.putRider(eh, E.mkMinion(G, 'dd_elkrider', 0)); const e0 = eh.atk; calm(G); next(G); eq(eh.atk, e0 + 1, 'Всадница оленя верхом: паре +1/+1 в начале хода');
    P.board = []; const el = put(G, P, 'el_oak' in CARD ? 'el_oak' : 'na_groom', 0); void el; P.board = []; const sl = E.POOL_IDS.find((id) => CARD[id].tribe === 'sl' && !CARD[id].tribe2 && !CARD[id].grow && !CARD[id].fx.sot && !CARD[id].fx.eot), sm = put(G, P, sl, 0); E.putRider(sm, E.mkMinion(G, 'na_squire', 0)); const sa = sm.atk; calm(G); next(G); eq(sm.atk, sa + 1, 'Скакун-Эльф: +1/+1 в начале хода');
    P.board = []; const mg = E.POOL_IDS.find((id) => CARD[id].tribe === 'ce' && !CARD[id].fx.cast && !CARD[id].tribe2), mm = put(G, P, mg, 0); E.putRider(mm, E.mkMinion(G, 'na_squire', 0)); const ma = mm.atk; P.hand = []; castIn14(G, P, 'sp_jar'); eq([mm.atk, P.volt], [ma + 1, 2], 'Скакун-Маг: после заклинания +1/+1; Гроза в кувшине: молния +2');
    P.board = []; P.hand = []; castIn14(G, P, 'sp_saddle'); ok(P.hand[0].id === 'na_squire' && P.hand[0].atk === CARD.na_squire.atk + 2, 'Новобранец в седле'); P.hand = []; const gl = put(G, P, 't_guard', 0); E.putRider(gl, E.mkMinion(G, 'na_squire', 0)); const g0 = gl.atk; castIn14(G, P, 'sp_gallop'); eq(gl.atk, g0 + 3, 'Галоп: парам +3/+3');
    // бой
    const off = F([pair(dummy({ hp: 1 }), 'na_squire')], [dummy({ atk: 5, hp: 90 })]); ok(ev(off, 'sum').some((x) => x.m.id === 'na_squire' && x.m.atk === CARD.na_squire.atk && x.m.hp === CARD.na_squire.hp), 'Скакун погиб — всадник дерётся пешим');
    const wide = F([pair(dummy({ hp: 1, kw: { taunt: 1 } }), 'na_scout')], [dummy({ atk: 5, hp: 90 })]), su = ev(wide, 'sum')[0].m.u, iS = wide.log.findIndex((x) => x.e === 'sum'); ok(wide.log.slice(iS).find((x) => x.e === 'att').u === su, 'Разведчик степи: сойдя, сразу атакует');
    const la = pair(dummy({ hp: 50 }), 'na_lancer'), lr = F([la], [dummy({ atk: 7, hp: 900, kw: {} })]), ia = lr.log.findIndex((x) => x.e === 'att' && x.u === la.u); ok(!lr.log.slice(ia + 1, lr.log.findIndex((x, i) => i > ia && x.e === 'att')).some((x) => x.e === 'hit' && x.u === la.u), 'Конный копейщик: первая атака без ответа');
    const kwOf = (id) => { const x = pair(m(id, { atk: 0, hp: 900, kw: {} }), 'na_squire'), r2 = F([x], [dummy()], { tier: 3, tide: 2 }); return { x, r: r2, kw: early(r2, 'kw').filter((e) => e.u === x.u && e.v).map((e) => e.k), buf: early(r2, 'buf').filter((e) => e.u === x.u) }; };
    const plain = (t) => E.POOL_IDS.find((id) => CARD[id].tribe === t && !CARD[id].tribe2 && !CARD[id].fx.soc && !CARD[id].kw.length);
    for (const [t, k] of [['gr', 'shield'], ['no', 'last'], ['eg', 'regen'], ['cn', 'stone'], ['in', 'hunt'], ['rb', 'stealth'], ['va', 'thirst'], ['og', 'fire']]) ok(kwOf(plain(t)).kw.includes(k), `Скакун фракции ${E.TRIBES[t].name}: ${E.KW[k].name}`);
    { const p = kwOf(plain('po')); eq(p.buf[0].atk - p.x.atk, 4, 'Скакун-Пират: +2 атаки за Прилив'); const n = kwOf(plain('ne')); eq([n.buf[0].atk - n.x.atk, n.buf[0].hp - 900], [3, 3], 'Скакун-Наёмник: +1/+1 за уровень таверны'); const z = kwOf(plain('zo')); eq(z.buf[0].hp - 900, 9, 'Скакун-Зодчий: +3 здоровья за уровень'); const gb = kwOf(plain('gb')); ok(ev(gb.r, 'dice').length >= 1 && gb.buf.length >= 1, 'Скакун-Гоблин: кубик'); }
    { const e1 = dummy({ atk: 30 }), x = pair(m(plain('az'), { atk: 0, hp: 900 }), 'na_squire'); eq(last({ log: early(F([x], [e1], { tier: 3 }), 'buf') }, e1.u)[0], 24, 'Скакун Ковена: сильнейшему −2 атаки за уровень'); }
    { const x = pair(m(plain('jp'), { atk: 0, hp: 1, kw: { taunt: 1 } }), 'na_squire'), r2 = F([x], [dummy({ atk: 5, hp: 90 })], { tier: 3 }); ok(ev(r2, 'sum').some((e) => e.m.id === 'tk_hito' && e.m.atk === 3), 'Скакун-Нежить: оставляет Скелета'); }
    { const x = pair(m(plain('me'), { atk: 90, hp: 900 }), 'na_squire'), r2 = F([x], [dummy({ hp: 1 }), dummy({ hp: 1 })]); eq(r2.loot, [1, 0], 'Скакун Гильдии: золотой за первое убийство'); }
    { const e = [dummy(), dummy(), dummy()], x = pair(m(plain('gi'), { atk: 0, hp: 900, kw: {} }), 'na_squire'), r2 = F([x], e, null, null, 2), i1 = r2.log.findIndex((z) => z.e === 'att'), h1 = r2.log.slice(i1).findIndex((z, i) => i && z.e === 'att'); ok(r2.log.slice(i1, h1 < 0 ? undefined : i1 + h1).filter((z) => z.e === 'hit').length >= 2, 'Скакун-Великан: бьёт и соседей цели'); }
    { const x = pair(m(plain('pe'), { atk: 0, hp: 900, kw: {} }), 'na_squire'), r2 = F([x], [dummy(), dummy(), dummy()], { tier: 4 }); ok(ev(r2, 'hit').some((h2) => h2.d === 4), 'Скакун-Дракон: жжёт соседей цели'); }
    { const x = pair(m('na_pony', { hp: 900 }), 'na_squire'), r2 = F([x], [dummy({ atk: 1 }), dummy({ atk: 1 }), dummy({ atk: 1 })]); eq(ev(r2, 'att')[0].u, x.u, 'Скакун Наездников: атакует сразу'); }
    { const x = pair(m(plain('bu'), { atk: 0, hp: 900 }), 'na_squire'), r2 = F([x], [dummy()]); ok(ev(r2, 'cloud').some((c) => c.u === x.u), 'Скакун Повелителей бури: атака заряжает тучу'); }
    { const x = pair(m(plain('ne'), { atk: 0, hp: 900 }), 'na_guard'), r2 = F([x], [dummy()], { tier: 3 }); eq(early(r2, 'buf').filter((e) => e.u === x.u)[0].hp, 906, 'Гвардеец степи: бонус дважды'); ok(early(r2, 'kw').some((e) => e.u === x.u && e.k === 'shield'), 'Гвардеец степи: Щит'); }
    { const x = pair(m(plain('ne'), { atk: 0, hp: 900 }), 'na_first'), k = early(F([x, m('gr_titan' in CARD ? 'gr_titan' : plain('gr'), { hp: 900 }), m(plain('cn'), { hp: 900 })], [dummy()]), 'kw').filter((e) => e.u === x.u).map((e) => e.k); ok(k.includes('shield') && k.includes('stone'), 'Всадница тысячи земель: бонусы всех фракций стола'); }
    { const x = pair(dummy({ hp: 1, kw: { taunt: 1 } }), 'na_lord'), y = dummy(), r2 = F([x, y], [dummy({ atk: 5, hp: 900 })]); ok(ev(r2, 'mount').some((e) => e.u === y.u && e.m.rd.id === 'na_lord'), 'Владыка степи: пересел на соседа'); }
    { const x = dummy(), y = dummy(), r2 = F([x, y, m('na_herdqueen', { atk: 0, hp: 900 })], [dummy()]); eq(ev(r2, 'mount').map((e) => e.m.rd.atk), [5, 5, 5], 'Повелительница табунов: каждому — всадник 5/5'); }
    { const c = m('na_chief', { atk: 0, hp: 900 }), r2 = F([pair(dummy({ hp: 1, kw: { taunt: 1 } }), 'na_squire'), c], [dummy({ atk: 5, hp: 900 })]); eq(last(r2, c.u), [TX('na_chief'), 900 + TX('na_chief', 1)], 'Предводитель наездников: сошёл всадник — всем прибавка'); }
    { const x = pair(dummy(), 'na_squire'), bn = F([x, m('na_banner', { atk: 0 })], [dummy()]); eq(last(bn, x.u), [CARD.na_squire.atk + TX('na_banner'), 99 + TX('na_banner', 1)], 'Знаменосец конницы: парам прибавка'); }
    { const r2 = F([m('na_archer', { hp: 900 })], [dummy()]); ok(ev(r2, 'hit').some((h2) => h2.d === TX('na_archer') && h2.u), 'Конный лучник: выстрел'); }
    { const r2 = F([m('na_herd', { hp: 1, kw: { taunt: 1 } })], [dummy({ atk: 5, hp: 900 })]); eq(ev(r2, 'sum').filter((x) => x.m.id === 'na_pony').length, 2, 'Хозяйка табуна: два пони'); }
    ok(E.cardText('na_squire', 0) !== undefined && Object.keys(E.dropRider(pair('t_guard', 'na_shield'))).includes('kw'), 'Всадник сходит таким, каким садился');
  }
  // ---- Гроза ----
  {
    const one = () => m('t_guard', { atk: 0, hp: 1, kw: {} }), five = () => [one(), one(), one(), one(), one()];
    const bu = (o) => m('bu_kite', Object.assign({ atk: 50, hp: 900 }, o || {}));
    const r = F([bu()], five().concat(dummy({ hp: 900 }), dummy({ hp: 900 })), { tier: 3 }), bo = ev(r, 'bolt');
    ok(bo.length >= 1 && bo[0].n === 6 && ev(r, 'cloud').some((c) => c.s === 0 && c.n === 5 && c.need === 5), 'Пять гибелей — молния силой 2 за уровень таверны'); 
    ok(!ev(F([dummy({ atk: 50 })], five().concat(dummy())), 'cloud').length, 'Без Повелителей бури тучи нет');
    eq(ev(F([bu()], five().concat([dummy(), dummy(), dummy(), dummy()].slice(0, 2)), { tier: 3, volt: 4 }), 'bolt')[0].n, 10, 'Накопленная навсегда сила молнии прибавляется');
    const hits = (o, c) => ev(F([bu(), c || dummy()], [dummy({ hp: 900 }), dummy({ hp: 900 }), dummy({ hp: 900 }), dummy({ hp: 900 }), dummy({ hp: 900 }), dummy({ hp: 900 })], Object.assign({ tier: 2, perk: { cloud: 3 } }, o || {})), 'bolt')[0];
    eq([hits().t.length, hits(null, m('bu_twin', { atk: 0, hp: 900 })).t.length, hits(null, m('bu_heart', { atk: 0, hp: 900 })).t.length], [STORM_HITS, STORM_HITS + CARD.bu_twin.boltN, 6], 'Цели молнии: обычно, с Заклинателем молний, с Сердцем бури — все');
    const h1 = F([bu()], [dummy({ hp: 900 })], { perk: { cloud: 3 } }); ok(h1.log.findIndex((e) => e.e === 'bolt') > firstAtt(h1), 'До первой атаки молния не бьёт');
    const need = (c, n) => ev(F([bu()].concat(Array.from({ length: n || 1 }, () => m(c, { atk: 0, hp: 900 }))), [dummy()], { perk: { cloud: 1 } }), 'cloud')[0].need; eq([need('bu_lord', 1), need('bu_lord', 4)], [4, 2], 'Повелитель бури: на заряд меньше, но не меньше двух');
    const S1 = (c, o) => { const x = m(c, Object.assign({ atk: 0, hp: 900 }, o || {})), y = dummy({ hp: 50 }); return { x, y, r: F([bu(), x, y], [dummy({ hp: 9000 })], { tier: 1, perk: { cloud: 3 } }) }; };
    { const q = S1('bu_drummer'); ok(last(q.r, q.x.u)[0] >= 3, 'Барабанщик грома: +3/+3 после молнии'); const h = S1('bu_herder'); ok(h.r.perm[0][h.x.u].a >= 1, 'Пастушка туч: навсегда +1/+1'); const k = S1('bu_knight', { kw: {} }); ok(ev(k.r, 'kw').some((e) => e.u === k.x.u && e.k === 'shield' && e.v === 1), 'Наэлектризованный рыцарь: Щит'); const n = S1('bu_queen'); ok(last(n.r, n.y.u)[0] >= 3, 'Королева грома: всем +3/+3'); const g = S1('dd_stormgiant', { atk: 1, kw: {} }); ok(ev(g.r, 'att').some((e) => e.u === g.x.u), 'Грозовой великан: атакует после молнии'); }
    { const r2 = F([m('bu_rain', { atk: 0, hp: 900 }), m('bu_eternal', { atk: 1, hp: 900 }), dummy({ hp: 200, kw: { taunt: 1 } })], [dummy({ atk: 7, hp: 200 })]); ok(ev(r2, 'heal').some((e) => e.n === 4), 'Дух дождя: лечит по 4'); }
    { const c = F([m('bu_caller', { atk: 0, hp: 900 })].concat(bu()), [dummy({ hp: 9000 })], { perk: { cloud: 9 } }); eq(c.volt[0], 2, 'Призыватель гроз: молния навсегда +1, не чаще двух раз за бой'); }
    { const sp = m('bu_spark', { hp: 1, kw: { taunt: 1 } }), r2 = F([sp, dummy()], [dummy({ atk: 5 })]); eq(ev(r2, 'cloud').filter((c) => c.s === 0).slice(0, 2).map((c) => c.n), [1, 2], 'Искорка: ещё один заряд'); }
    eq(early(F([m('bu_pupil')], [dummy()]), 'cloud')[0].n, 1, 'Ученица громовника: заряд в начале боя');
    { const rd = m('bu_rod', { atk: 0, hp: 50 }), r2 = F([rd], [dummy({ atk: 1 })]); ok(ev(r2, 'cloud').some((c) => c.u === rd.u), 'Громоотвод: получил урон — заряд'); }
    { const w = m('bu_wolf', { hp: 90 }); ok(ev(F([w], [dummy()]), 'cloud').some((c) => c.u === w.u), 'Грозовой волк: заряд после атаки'); }
    { const p = m('bu_petrel', { hp: 1, kw: { taunt: 1 } }); ok(ev(F([p, dummy()], [dummy({ atk: 5 })]), 'bolt').length === 1, 'Буревестник: Посмертие — молния'); }
    { const r2 = F([m('bu_eternal', { atk: 0, hp: 900 }), dummy({ atk: 1 })], [dummy({ atk: 1, hp: 90 })]); ok(ev(r2, 'bolt').length >= 1 && ev(r2, 'cloud').length >= 5, 'Вечная гроза: каждая атака — заряд'); }
    { const r2 = F([m('dd_stormcap', { atk: 0 })], [dummy()], { tide: 4 }); eq(early(r2, 'cloud').map((c) => c.n), [4], 'Штормовой капитан: заряды по Приливу'); }
    { const p = m('dd_thunderjarl', { hp: 1, kw: { taunt: 1, last: 1 } }); eq(ev(F([p, dummy()], [dummy({ atk: 5, hp: 900 })]), 'cloud').filter((c) => c.s === 0).slice(0, 2).map((c) => c.n), [1, 1 + TX('dd_thunderjarl')], 'Громовой ярл: ещё заряд'); }
    { let n = 0; for (let z = 1; z < 30; z++) { const q = F([m('dd_goblinrod', { atk: 0, hp: 200 })], [dummy({ atk: 1, hp: 90 })], null, null, z); n += ev(q, 'dice').some((d) => d.n >= 5) === ev(q, 'bolt').some((x) => x.u) ? 1 : 0; } eq(n, 29, 'Гоблин-громоотвод: молния — только на удаче'); }
    const { G, P } = fresh(15030); P.volt = 0; play(G, P, 'bu_kite'); eq(P.volt, 1, 'Запускатель змеев: молния навсегда +1'); put(G, P, 'bu_weather', 0); put(G, P, 'bu_keeper', 0); calm(G); next(G); eq(P.volt, 4, 'Смотрительница бури (+2 в конце хода) и Погодная ведунья (+1 в начале)');
    put(G, P, 'dd_stormmage', 0); P.hand = []; const vj = P.volt; castIn14(G, P, 'sp_jar'); const jv = P.volt; eq(jv - vj, 2 + TX('dd_stormmage'), 'Маг бури: первое заклинание за ход — молния ещё сильнее'); castIn14(G, P, 'sp_jar'); eq(P.volt, jv + 2, 'Маг бури: второе — уже нет'); const k = P.board.find((x) => x.id === 'bu_kite'), k0 = k.atk; castIn14(G, P, 'sp_tempest'); eq([P.volt, k.atk], [jv + 2 + 3, k0 + 2], 'Буря столетия');
    P.board = [put(G, P, 'bu_caller', 0, [])]; P.board[0].hp = 9000; P.board[0].atk = 1; const v0 = P.volt; for (const p of G.players.slice(1)) { p.board = Array.from({ length: 7 }, () => { const x = E.mkMinion(G, 't_guard', 0); x.hp = 60; x.atk = 0; x.kw = {}; return x; }); } next(G); ok(P.volt > v0, 'Сила молнии, накопленная в бою, остаётся навсегда');
  }
  // ---- Огонь ----
  {
    const n = m('og_novice', { hp: 500, atk: 1 }), e1 = dummy({ hp: 500 }), r = F([n], [e1], { tier: 3 }), sc = ev(r, 'scorch');
    ok(ev(r, 'burn')[0].n === 3 && sc.length >= 1 && ev(r, 'hit').some((h) => h.u === e1.u && h.d === 3), 'Поджог: огонь по уровню таверны, горящий теряет здоровье после схватки');
    const t1 = dummy({ hp: 500 }), t2 = dummy({ hp: 900 }), nb = [dummy({ hp: 300 }), m('t_guard', { atk: 0, hp: 2, kw: { taunt: 1 } }), dummy({ hp: 300 })], sp = F([m('og_novice', { hp: 500, atk: 5 })], nb, { tier: 3 }); void t1; void t2;
    eq(ev(sp, 'burn').filter((x) => x.sp).slice(0, 2).map((x) => [x.u, x.n]), [[nb[0].u, 3], [nb[2].u, 3]], 'Горящий погиб — огонь на соседях'); eq(sp.burnt[0] >= 1, true, 'Погибшие в огне считаются');
    const al = F([m('og_novice', { hp: 500, atk: 5 }), m('og_alarm', { atk: 0, hp: 500 })], nb.map((x) => Object.assign({}, x)), { tier: 3 }); eq(ev(al, 'burn').filter((x) => x.sp)[0].n, 6, 'Раздуватель пожаров: +3 при переходе');
    eq(early(F([m('og_torch')], [dummy()]), 'burn')[0].n, 2, 'Факельщик: огонь 2 в начале боя'); eq(early(F([m('og_torch'), m('og_coal')], [dummy()]), 'burn')[0].n, 2 + TX('og_coal'), 'Угольщик: огонь сильнее'); eq(early(F([m('og_torch')], [dummy()], { perk: { fire: 1 } }), 'burn')[0].n, 4, 'Дар «Сухая трава»: +2');
    { const a = dummy({ atk: 1, hp: 90 }); ok(ev(F([m('og_lizard', { atk: 0, hp: 90 })], [a]), 'burn').some((x) => x.u === a.u && x.n === 2), 'Угольная ящерка: атаковавший загорелся'); }
    { const w = [m('og_novice', { hp: 900, atk: 50 }), m('og_candle', { atk: 0, hp: 900 }), m('og_ash', { atk: 0, hp: 900 }), m('og_salam', { atk: 0, hp: 900 })], r2 = F(w, [m('t_guard', { atk: 0, hp: 1, kw: {} }), dummy({ hp: 90000 })]); ok(r2.perm[0][w[1].u] && r2.perm[0][w[1].u].a >= 1 && Object.values(r2.perm[0]).some((p) => p.a >= 2) && last(r2, w[3].u), 'Хранительница свечи, Собирательница пепла, Саламандра: погиб горящий'); }
    { const o = m('og_oil', { hp: 1, kw: { taunt: 1 } }), r2 = F([o, dummy()], [dummy({ atk: 5 }), dummy()]); eq(ev(r2, 'burn').slice(0, 2).map((x) => x.n), [3, 3], 'Разливатель масла: двое горят'); const b2 = m('og_bomb', { hp: 1, kw: { taunt: 1 } }); eq(new Set(ev(F([b2, dummy()], [dummy({ atk: 5 }), dummy(), dummy()]), 'burn').map((x) => x.u)).size, 3, 'Живой факел: горят все'); }
    { const d = F([m('og_dancer', { hp: 900 })], [dummy(), dummy(), dummy()]), i = firstAtt(d), k = d.log.slice(i).findIndex((x, z) => z && x.e === 'att'); ok(d.log.slice(i, k < 0 ? undefined : i + k).filter((x) => x.e === 'burn').length >= 2, 'Танцовщица с огнём: цель и соседи'); }
    { const y = m('og_bird', { hp: 1, atk: 0, kw: { fire: 1, reborn: 1, taunt: 1 } }), r2 = F([y], [dummy({ atk: 5, hp: 900 }), dummy({ hp: 900 })]); ok(ev(r2, 'burn').filter((x) => x.n >= 5).length >= 2, 'Огненная птица: возродилась — все горят'); }
    { const a = dummy({ atk: 10, hp: 900 }), y = dummy({ hp: 900 }), r2 = F([m('og_pyre', { atk: 0, hp: 900, kw: { taunt: 1 } }), m('og_torch', { atk: 0, hp: 900 }), y], [a]), hs = ev(r2, 'hit').filter((h) => h.u !== a.u); ok(hs.length && hs[0].d === 5, 'Повелительница костров: горящий бьёт вдвое слабее'); }
    { const all = early(F([m('og_volcano')], [dummy(), dummy(), dummy()]), 'burn'); eq(all.map((x) => x.n), [5, 5, 5], 'Огнедышащая гора: все горят, огонь 5'); }
    { const f = F([m('og_flame', { atk: 1, hp: 900 }), m('og_volcano', { atk: 0, hp: 900 })], [dummy({ hp: 900 }), dummy({ hp: 900 }), dummy({ hp: 900 })]), i = firstAtt(f); ok(f.log.slice(i, i + 25).filter((x) => x.e === 'scorch').length >= 3, 'Первое пламя: страдают все горящие'); }
    { const f = F([m('og_sun', { atk: 9, hp: 900 })], [dummy({ hp: 900 }), dummy({ hp: 900 })]); eq(ev(f, 'burn').slice(0, 2).map((x) => x.n), [5, 5], 'Дитя солнца: огонь — половина атаки'); }
    { const h = m('t_guard', { atk: 1, hp: 90, mhp: 99, kw: { regen: 1 } }), r2 = F([m('og_novice', { atk: 1, hp: 90 })], [h]); ok(ev(r2, 'burn').some((x) => x.u === h.u && x.n === 0), 'Лечение тушит огонь'); }
    { const s = m('t_guard', { atk: 0, hp: 90, kw: { shield: 1, taunt: 1 } }), st = m('t_guard', { atk: 0, hp: 90, kw: { stone: 1 } }), r2 = F([m('og_volcano', { atk: 0, hp: 900, kw: {} }), dummy({ atk: 1 })], [st]); ok(ev(r2, 'hit').some((x) => x.u === st.u && x.d === 3), 'Каменная кожа: огонь вдвое слабее'); const r3 = F([m('og_volcano', { atk: 0, hp: 900, kw: {} }), dummy({ atk: 1 })], [s]); ok(ev(r3, 'kw').some((x) => x.u === s.u && x.k === 'shield' && !x.v), 'Щит гасит удар'); }
    { const f = m('dd_arsonist'), r2 = F([m('t_guard', { atk: 0, hp: 1, kw: {} })], [dummy({ atk: 5 }), dummy()], { hand: [f] }); eq(ev(r2, 'burn').slice(0, 2).map((x) => x.n), [TX('dd_arsonist'), TX('dd_arsonist')], 'Поджигатель: вышел из Засады — все горят'); }
    const { G, P } = fresh(15040); const p1 = put(G, P, 'og_novice', 0), p2 = put(G, P, 'og_torch', 0); put(G, P, 'og_priest', 0); const s0 = p1.hp + p2.hp; calm(G); next(G); eq(p1.hp + p2.hp, s0 + 2 * TX('og_priest', 1), 'Жрец очага: двум прибавка'); P.board = [p1]; put(G, P, 'og_high', 0); const a0 = p1.atk; calm(G); next(G); eq(p1.atk, a0 + 3, 'Верховная жрица огня: +3/+3');
    P.board = [p1]; const pw0 = put(G, P, 'dd_pyrewitch', 0), v0 = pw0.atk, sac = put(G, P, 't_guard', 0); act(G, 0, { t: 'sell', u: sac.u }); eq(pw0.atk, v0 + 1, 'Ведьма костра: +1/+1 за жертву'); P.shop = [E.mkMinion(G, 't_guard', 0)]; const fw = play(G, P, 'dd_firewyrm'); eq(fw.atk, CARD.dd_firewyrm.atk + 1, 'Огненный змей: поглотил'); P.shop = [E.mkMinion(G, 't_guard', 0)]; const dh = put(G, P, 't_guard', 0), d0 = dh.atk; play(G, P, 'dd_drakerider', 0, { onto: dh.u }); eq(dh.atk, d0 + CARD.dd_drakerider.atk + 1, 'Драконья всадница: пара поглотила существо');
    P.board = [put(G, P, 't_guard', 0, [])]; P.hand = []; castIn14(G, P, 'sp_torch', P.board[0].u); ok(P.board[0].kw.fire && P.board[0].atk === CARD.t_guard.atk + 2, 'Зажечь факел: Поджог'); castIn14(G, P, 'sp_bonfire'); eq(P.board[0].atk, CARD.t_guard.atk + 5, 'Большой костёр');
  }
  // ---- Дары и Подвиги ----
  {
    const { G, P } = fresh(15050); const f = put(G, P, 'zo_fence', 0), h0 = f.hp; P.perks = ['f5_zo1']; calm(G); next(G); eq(f.hp, h0 + 4 + 2, 'Дар «Прочный раствор»: +0/+4');
    const n = dummy(), z = F([n, b('zo_fence')], [dummy()], { perk: { wall: 1 } }); eq(last(z, n.u), [6, 105], 'Дар «Гарнизон»: соседям +6/+6'); const x = pair(dummy(), 'na_squire'); ok(early(F([x], [dummy()], { perk: { pair: 1 } }), 'buf').some((e) => e.u === x.u && e.atk === CARD.na_squire.atk + 4), 'Дар «Крепкие стремена»: парам +4/+4');
    const off = F([pair(dummy({ hp: 1 }), 'na_squire')], [dummy({ atk: 5, hp: 90 })], { perk: { offB: 1 } }); ok(ev(off, 'buf').some((e) => e.atk === CARD.na_squire.atk + 8 && e.hp === CARD.na_squire.hp + 8), 'Дар «Кавалерия»: +8/+8 и Щит');
    eq(early(F([dummy()], [dummy()], { perk: { cloud: 1 } }), 'cloud')[0].n, 2, 'Дар «Грозовой фронт»: 2 заряда'); const v = ev(F([m('bu_kite', { atk: 0 }), dummy({ atk: 1 })], Array.from({ length: 6 }, () => dummy()), { perk: { cloud: 3, volt2: 1 } }), 'bolt')[0]; eq([v.t.length, v.n], [STORM_HITS + 1, 4], 'Дар «Цепная молния»');
    eq(early(F([dummy()], [dummy(), dummy(), dummy()], { perk: { blaze: 1 } }), 'burn').map((e) => e.n), [8, 8], 'Дар «Лесной пожар»');
    const Q = (id, need) => { P.quest = { id, n: 0, need, r: 'g_armor', done: 0 }; }; Q('q_floor', 1); f.fl = 1; E.recruitCtx(G, P, null).raise(f); ok(P.quest.done, 'Подвиг «Город на холме»');
    Q('q_mount', 1); const h = put(G, P, 't_guard', 0); play(G, P, 'na_squire', 0, { onto: h.u }); ok(P.quest.done, 'Подвиг «По коням»');
    Q('q_bolt', 1); P.board = [put(G, P, 'bu_eternal', 0, [])]; P.board[0].hp = 9000; P.board[0].atk = 1; for (const p of G.players.slice(1)) { p.board = Array.from({ length: 3 }, () => { const y = E.mkMinion(G, 't_guard', 0); y.hp = 40; y.atk = 0; return y; }); } next(G); ok(P.quest.done, 'Подвиг «Гнев небес»');
    Q('q_burnt', 1); P.board = [put(G, P, 'og_novice', 0, [])]; P.board[0].hp = 9000; calm(G); next(G); ok(P.quest.done, 'Подвиг «Огненная жатва»');
  }
  // ---- герои: выбор ----
  {
    let bad = 0, n = 0, none = 0;
    for (let s = 1; s <= 300; s++) { const G = newGame({ seed: s, players: NAMES8() }), l = G.players[0].heroOpts; n++; const own = l.filter((h) => G.tribes.includes(HERO[h].tribe)).length; if (own < 2 || new Set(l).size !== 3) bad++; none += l.concat(G.players.map((p) => p.hero).filter(Boolean)).filter((h) => HERO[h].needs && !G.tribes.includes(HERO[h].needs)).length; }
    eq([bad, none], [0, 0], `Выбор героя (${n} партий): двое и больше — из фракций партии, чужих без нужной фракции нет`);
    const G2 = newGame({ seed: 5, players: Array.from({ length: 8 }, (_, i) => ({ name: 'И' + i, bot: i < 4 ? 0 : 2 })) }); ok(G2.players.slice(0, 4).every((p) => p.heroOpts.length === 2 && p.heroOpts.some((h) => G2.tribes.includes(HERO[h].tribe))) && new Set(G2.players.slice(0, 4).flatMap((p) => p.heroOpts)).size === 8, 'Четверо людей: по два героя, без повторов');
    const pw = E.HERO_LIST.flatMap((h) => [h.power, h.power2]), pas = pw.filter((p) => p.cost == null).length; ok(pas / pw.length >= 0.7, `Сил, которые действуют сами, — ${Math.round(100 * pas / pw.length)} %`);
    ok(E.HERO_LIST.every((h) => [h.id, h.id + '2'].every((k, i) => (E.powerOf(h.id, i).cost == null) === !!E.POW_UP[k])), 'Усиленный текст — у каждой силы, которая действует сама, и только у них');
  }
  // ---- силы героев: таверна ----
  const H = (seed, k, ids) => { const two = k.endsWith('2'), q = fresh(seed, two ? k.slice(0, -1) : k, two ? 1 : 0); q.P.gold = 20; q.P.hp = 30; q.m = (ids || []).map((id) => put(q.G, q.P, id, 0)); q.use = () => act(q.G, 0, { t: 'power' }); q.go = (l) => { (l ? lose : calm)(q.G); next(q.G); }; return q; };
  { const q = H(15101, 'hercules', ['t_guard', 't_undead', 't_guard']); q.go(); eq(q.m.map((x) => x.atk - CARD[x.id].atk).sort(), [0, 1, 1], 'Круглый стол: по одному каждой фракции +1/+1'); const z = H(15136, 'hercules', ['gr_page', 'no_axe', 'eg_cat', 'ne_jack'].filter((id) => CARD[id]).concat(['zo_fence', 'na_squire', 'bu_kite'])); z.G.tribes = ['gr', 'eg', 'zo', 'na', 'bu']; const s0 = z.m.map((x) => x.atk); z.go(); eq(z.m.filter((x, i) => x.atk > s0[i]).length, 2, 'Круглый стол: двое, не больше'); }
  { const q = H(15102, 'hercules2', ['t_guard']); q.m[0].atk += 5; q.G.round = 2; q.go(); ok(CARD[q.m[0].id].tier === 2 && q.m[0].atk === CARD[q.m[0].id].atk + 5, 'Посвящение: на третьем ходу — уровнем выше'); const i0 = q.m[0].id; q.go(); eq(q.m[0].id, i0, 'Посвящение: на четвёртом — нет'); }
  { const q = H(15103, 'hel', ['t_guard']); q.go(); ok(q.m[0].dr.includes('shade'), 'Царство мёртвых: «призывает Тень 1/1»'); q.go(); eq(q.m[0].dr.length, 1, 'Царство мёртвых: у существа с Посмертием — не второе'); }
  { const q = H(15104, 'amaterasu2'); const R = E.recruitCtx(q.G, q.P, null); eq([R.summon('tk_hito', 0), R.summon('tk_hito', 0), R.summon('tk_hito', 0)].map((x) => x.g), [0, 0, 1], 'Тёмное зеркало: третий призванный — золотой'); }
  { const q = H(15105, 'xochiquetzal2', ['t_guard', 't_cry']); q.m[1].atk = 10; q.m[1].hp = 7; act(q.G, 0, { t: 'sell', u: q.m[1].u }); eq([q.m[0].atk, q.m[0].hp], [2 + 5, 3 + 3], 'Цветочный венок: половина атаки и здоровья жертвы'); const x = put(q.G, q.P, 't_cry', 0); act(q.G, 0, { t: 'sell', u: x.u }); eq(q.m[0].atk, 7, 'Цветочный венок: только первая за ход'); }
  { const q = H(15106, 'sadko', ['t_guard']); play(q.G, q.P, 't_cry'); eq(q.m[0].atk, 4, 'Вечерняя баллада: первый Клич дважды'); play(q.G, q.P, 't_cry'); eq(q.P.board.reduce((s, x) => s + x.atk - CARD[x.id].atk, 0), 3, 'Вечерняя баллада: второй Клич — один раз'); }
  { const q = H(15107, 'dagda', ['t_guard', 't_guard', 't_guard']); castIn14(q.G, q.P, 'sp_rune', q.m[0].u); eq(q.m.map((x) => x.atk > 2), [true, true, false], 'Отголосок магии: и соседу справа'); }
  { const q = H(15108, 'rostam2'); q.G.round = 0; q.P.egg = null; next(q.G); }
  { const G = newGame({ seed: 15109, players: NAMES8() }), P = G.players[0]; P.heroOpts[0] = 'rostam'; act(G, 0, { t: 'hero', id: 'rostam', pw: 1 }); ok(P.egg && P.egg.n === 1 && P.egg.a > 0, 'Драконье яйцо: на первом ходу съело существо'); const a1 = P.egg.a; for (let i = 0; i < 5; i++) { P.hp = 30; next(G); } const d = P.hand.find((x) => x.id === 'tk_eggdrake'); ok(d && d.atk > a1 + 2 && !P.egg, 'Драконье яйцо: на шестом ходу вылупился дракон'); eq(poolTotal(G), pool0(G), 'Драконье яйцо: пул сходится'); }
  { const q = H(15110, 'scheherazade2'); act(q.G, 0, { t: 'freeze' }); const s = q.P.shop.filter((x) => !x.sp).map((x) => [x.u, x.atk]); q.go(); ok(s.every(([u, a]) => q.P.shop.find((x) => x.u === u).atk === a + 2), 'Сказка на ночь: замороженные +2/+2'); }
  { const q = H(15111, 'hilda2'); const got = []; for (let i = 0; i < 6; i++) { q.P.gold = 9; q.P.buys = 0; q.P.hand = []; q.P.shop = [E.mkMinion(q.G, 't_guard', 0)]; act(q.G, 0, { t: 'buy', u: q.P.shop[0].u }); got.push(q.P.hand[0].kw.stone ? 1 : 0); } eq(got, [0, 0, 1, 0, 0, 1], 'Горн: каждое третье купленное — Каменная кожа'); }
  { const q = H(15112, 'matias', ['t_guard']); for (let i = 0; i < 2; i++) { const it = E.recruitCtx(q.G, q.P, null).forge('it_amulet'); act(q.G, 0, { t: 'play', u: it.u, tg: q.m[0].u }); } eq(q.m[0].atk, 2 + 2 * E.ITEM.it_amulet.a + 4, 'Перековка: вторая вещь — ещё +4/+4'); }
  { const q = H(15113, 'grymza', ['gb_fate']); q.use(); ok(q.P.hand.some((x) => x.sp) && q.P.hand.some((x) => !x.sp && CARD[x.id].tier === q.P.tier), 'Варево наугад: на 6 — и заклинание, и существо'); }
  { const q = H(15114, 'torvald2'); q.P.gold = 7; q.go(); eq(q.P.gold - q.P.maxGold, 3, 'Подгорный сундук: до 3 золотых на следующий ход'); }
  { const q = H(15115, 'lukan2', ['t_guard']); q.m[0].atk = 99; q.m[0].hp = 999; for (const p of q.G.players.slice(1)) { p.board = [E.mkMinion(q.G, 'na_pony', 0)]; p.board[0].hp = 1; p.board[0].atk = 0; } next(q.G); ok(q.P.shop.some((x) => x.id === 'na_pony') && q.P.shop.filter((x) => !x.sp).length === 4, 'Охотничий трофей: копия существа противника в витрине'); }
  { const q = H(15116, 'gretta', ['na_pony', 't_guard']); q.m[0].hp = 1; q.m[0].kw = { taunt: 1 }; q.go(1); ok(q.P.shop.some((x) => x.id === 'na_pony'), 'Эпитафия: копия первого погибшего в витрине'); }
  { const q = H(15117, 'frederika', ['nv_giant', 'na_archer']); put(q.G, q.P, 'na_archer', 0, q.P.hand); E.checkTriple(q.G, q.P); ok(q.P.hand.some((x) => x.id === 'na_archer' && x.g), 'Ювелирная работа: пара карт 4-го уровня — золотая'); put(q.G, q.P, 'zo_chapel', 0); put(q.G, q.P, 'zo_chapel', 0); E.checkTriple(q.G, q.P); ok(!q.P.hand.some((x) => x.id === 'zo_chapel'), 'Ювелирная работа: один раз за партию'); }
  { const q = H(15198, 'ivain2', ['t_guard', 'na_pony']); q.P.hand = []; E.putRider(q.m[1], E.mkMinion(q.G, 'na_scout', 0)); ok(q.use().ok && q.P.hand.some((x) => x.id === 'na_scout') && !q.P.sleep[0].m.rd, 'Долгий сон: скакун уснул — всадник вернулся в руку'); }
  { const q = H(15118, 'ivain2', ['t_guard', 'na_pony']); const x = q.m[1]; x.atk = 7; x.hp = 9; ok(q.use().ok && !q.P.board.includes(x) && q.P.sleep.length === 1, 'Долгий сон: ушло со стола'); q.go(); ok(!q.P.hand.includes(x), 'Долгий сон: через ход ещё спит'); q.go(); ok(q.P.hand.includes(x) && x.atk === 14 && x.hp === 18 && !q.P.sleep.length, 'Долгий сон: вернулось вдвое сильнее'); q.P.board = [x]; q.P.hand = []; q.P.used = false; ok(!q.use().ok, 'Долгий сон: одно существо спит только раз'); }
  { const q = H(15119, 'osvald', ['t_guard']); q.P.shop = ['na_pony', 'gr_spartan', 'ne_bog', 'bu_kite'].map((id) => E.mkMinion(q.G, id, 0)); eq(q.P.shop.map((x) => E.buyCost(q.P, x, q.G)), [2, 3, 3, 2], 'Дальние странствия: фракции, которых нет на столе, — на 1 дешевле'); eq(E.viewFor(q.G, 0).me.minCost[q.P.shop[0].u], 2, 'Цена каждого существа видна на экране'); act(q.G, 0, { t: 'buy', u: q.P.shop[0].u }); eq(E.buyCost(q.P, q.P.shop[2], q.G), 3, 'Дальние странствия: скидка — только первому за ход'); }
  { const q = H(15120, 'reynar'); put(q.G, q.P, 't_guard', 0, q.P.hand); eq(E.fightSide(q.G, q.P).hand.length, 1, 'Схрон: любое существо в руке — в Засаде'); }
  { const q = H(15121, 'ursula'); const ids = ['gi_boy', 'gi_boy', 'gi_club', 'gi_boy']; for (const id of ids.slice(0, 3)) play(q.G, q.P, id); E.act(q.G, 0, { t: 'freeze' }); ok(E.slotsOf(q.P.board) <= 7, 'Ручной великан: помещаются'); eq(q.P.board.filter((x) => x.sm).length, 1, 'Ручной великан: одно место — у одной Громадины'); const s = q.P.board.find((x) => x.sm); act(q.G, 0, { t: 'sell', u: s.u }); eq(q.P.board.filter((x) => x.sm).length, 1, 'Ручной великан: продали — одно место у другой'); }
  { const q = H(15122, 'kazimir', ['t_guard']); ok(q.use().ok && q.P.bn === 3, 'Кровавая сделка заключена'); q.P.shop = [E.mkMinion(q.G, 't_guard', 0), E.mkMinion(q.G, 't_guard', 0)]; const g = q.P.gold; act(q.G, 0, { t: 'buy', u: q.P.shop[0].u }); eq([q.P.gold, q.P.hp, q.P.bn], [g, 27, 0], 'Кровавая сделка: 3 здоровья вместо золота'); act(q.G, 0, { t: 'buy', u: q.P.shop[0].u }); eq(q.P.gold, g - 3, 'Кровавая сделка: следующее — снова за золото'); }
  { const q = H(15123, 'lucrezia2', ['t_guard']); q.go(1); eq(q.P.gold - q.P.maxGold, 2, 'Кровная обида: поражение — 2 золотых'); }
  { const q = H(15124, 'shmyg'); const seen = new Set(); for (let i = 0; i < 40; i++) { q.P.gold = 9; const c = E.rollCost(q.P), g = q.P.gold; act(q.G, 0, { t: 'roll' }); if (q.P.rcost != null && i) { eq(g - q.P.gold, c, 'Краплёный кубик: цена на кнопке — та, что снимут'); seen.add(c); } } eq([...seen].sort(), [0, 1, 2], 'Краплёный кубик: цена 0, 1 или 2'); }
  { const q = H(15125, 'kornelia', ['t_guard']); q.m[0].atk += 4; q.m[0].hp += 4; q.P.shop = [E.mkMinion(q.G, 'na_shield', 0), E.mkMinion(q.G, 't_cry', 0)]; ok(q.use().ok && q.m[0].id === 'na_shield' && q.m[0].atk === CARD.na_shield.atk + 4 && q.m[0].kw.shield && !q.m[0].kw.taunt && q.P.shop[0].id === 't_guard' && q.P.shop[0].atk === 2, 'Подмена товара: усиления остались'); }
  { const q = H(15126, 'gijom2'); const x = play(q.G, q.P, 'zo_fence'); eq([x.fl, x.hp], [2, CARD.zo_fence.hp + 2], 'Крепкий фундамент: сразу два этажа'); const G = newGame({ seed: 15127, players: NAMES8() }), P = G.players[0]; P.heroOpts[0] = 'gijom'; act(G, 0, { t: 'hero', id: 'gijom' }); ok(P.board.length === 1 && P.board[0].id === 'zo_watch', 'Первый камень: вышка на столе с первого хода'); }
  { const q = H(15128, 'eldar'); q.P.tier = 3; q.use(); eq([q.P.hand[0].id, q.P.hand[0].atk], ['na_squire', CARD.na_squire.atk + 2], 'Вольные всадники: Юный наездник по уровню таверны'); }
  { const q = H(15129, 'fitil'); q.go(); const bag = q.P.shop.find((x) => x.id === 'sp_bag'); ok(bag && E.buyCost(q.P, bag, q.G) === 2, 'Лавка чудес: «Кот в мешке» в витрине'); q.P.gold = 9; q.P.tier = 3; q.P.hand = []; act(q.G, 0, { t: 'buy', u: bag.u, cast: 1 }); ok(q.P.hand.length === 1 && CARD[q.P.hand[0].id].tier === 3, '«Кот в мешке»: существо уровня таверны'); }
  { const q = H(15130, 'fitil2', ['t_guard', 't_guard', 'na_scout']); q.P.hand = []; for (const x of q.m) act(q.G, 0, { t: 'sell', u: x.u }); ok(q.P.hand.length === 1 && CARD[q.P.hand[0].id].tier === 3, 'Вторая сборка: за третью продажу — существо уровнем выше проданного'); }
  { const q = H(15131, 'zhil2', ['t_guard']); q.m[0].atk = 99; q.m[0].hp = 99; q.go(); ok(q.P.hand.length === 1 && E.SPELL[q.P.hand[0].id].tier === 1, 'Вольная добыча: заклинание 1-го уровня после победы'); }
  { const q = H(15132, 'bruna', ['t_guard']); q.m[0].atk = 9; const h = q.m[0].hp; q.G.round = 3; q.go(); eq(q.m[0].hp, h + 9, 'Медовуха: на четвёртом ходу здоровья — по атаке'); }
  { const q = H(15133, 'bruna2', ['t_guard', 't_guard']); q.m[0].hp = 9; q.m[1].hp = 9; const g = q.P.gold; act(q.G, 0, { t: 'sell', u: q.m[0].u }); act(q.G, 0, { t: 'sell', u: q.m[1].u }); eq(q.P.gold, g + 2 + 1, 'Пир горой: первое здоровое — ещё 1 золотой'); }
  { const q = H(15134, 'severin', ['t_guard']); const h = q.m[0].hp, p = q.P.hp + q.P.armor; q.go(1); eq(q.m[0].hp - h, p - q.P.hp - q.P.armor, 'Донорская кровь: здоровья — сколько урона получил герой'); const z = H(15135, 'baltazar', ['t_guard']), pz = z.P.hp + z.P.armor; z.go(1); const f = E.viewFor(z.G, 0).fight; eq(pz - z.P.hp - z.P.armor, f.dmg, 'Дымовая завеса: урон на экране — уже уменьшенный'); }
  // ---- силы героев: бой ----
  const B = (k, x, y, o, seed) => F(x, y, Object.assign({ pws: { [k]: 1 }, tier: 3 }, o || {}), null, seed);
  { const x = dummy(), r = B('ra', [x], [dummy({ atk: 1, hp: 90 })]); ok(early(r, 'kw').some((e) => e.k === 'shield') && ev(r, 'kw').filter((e) => e.k === 'shield' && e.v === 1).length === 2, 'Негасимый щит: Щит в начале боя и возвращается один раз'); }
  { const r = B('hel2', [m('t_guard', { atk: 4, hp: 1, kw: {} }), m('t_guard', { atk: 4, hp: 1, kw: {} }), m('t_guard', { atk: 4, hp: 1, kw: {} })], [dummy({ atk: 5, hp: 900 })]); eq(ev(r, 'zap').filter((e) => e.k === 'last').length, 2, 'Последнее слово: первые двое бьют убийцу'); }
  { const r = B('susanoo', [dummy({ atk: 50, hp: 900 })], [m('t_guard', { atk: 7, hp: 1, kw: {} }), m('t_guard', { atk: 7, hp: 1, kw: {} })]), s = ev(r, 'sum'); ok(s.length === 1 && s[0].s === 0 && s[0].m.atk === 7 && s[0].m.hp === 1, 'Призыв павших: первый убитый — Скелетом на вашу сторону'); }
  { const e1 = dummy({ atk: 10, hp: 100 }), r = B('susanoo2', [m('t_guard', { atk: 0, hp: 1, kw: { taunt: 1 } }), dummy()], [e1]); eq(last(r, e1.u), [5, 50], 'Проклятый меч: убийца теряет половину'); }
  { const e1 = dummy({ kw: { taunt: 1 } }), e2 = dummy({ kw: { shield: 1, regen: 1, taunt: 1 } }), r = B('tlaloc2', [dummy()], [e1, e2]); ok(early(r, 'kw').length === 3 && early(r, 'kw').every((e) => e.u === e2.u && !e.v), 'Живительный дождь: смыты свойства самого богатого на них'); }
  { const r = B('pele2', [m('t_guard', { atk: 0, hp: 1, kw: { taunt: 1 } }), dummy()], [dummy({ atk: 5 }), dummy()]); eq(ev(r, 'hit').filter((e) => e.d === 3).length, 2, 'Пороховой погреб: первый погибший — урон врагам'); const r5 = B('pele2', [m('t_guard', { atk: 0, hp: 1, kw: { taunt: 1 } }), dummy()], [dummy({ atk: 5 }), dummy(), dummy(), dummy(), dummy()]); eq(ev(r5, 'hit').filter((e) => e.d === 3).length, 3, 'Пороховой погреб: не больше трёх врагов'); }
  { const x = dummy({ atk: 6 }), r = B('thor2', [x, dummy()], [dummy()]); ok(ev(r, 'kw').some((e) => e.u === x.u && e.k === 'wind') && ev(r, 'buf').some((e) => e.u === x.u && e.atk === 8), 'Бьёрн: сильнейшему — Ярость и +2/+2'); }
  { const e1 = dummy({ atk: 5, hp: 100 }), r = B('grimbold2', [dummy({ kw: { stone: 1 } })], [e1]); ok(ev(r, 'hit').some((e) => e.u === e1.u && e.d === 3), 'Королевская кладка: ударивший по Каменной коже — урон'); }
  { const x = dummy({ atk: 9 }), r = B('ranulf', [dummy({ atk: 1 }), x], [dummy()]); ok(early(r, 'kw').some((e) => e.u === x.u && e.k === 'hunt'), 'Метка вожака: сильнейшему — Охота'); }
  { const a = dummy({ atk: 50 }), c = dummy({ atk: 1 }), r = B('ranulf2', [a, c, dummy({ atk: 1 })], [m('t_guard', { atk: 0, hp: 1, kw: { taunt: 1 } }), dummy({ hp: 9000 })]); eq(ev(r, 'att').slice(0, 2).map((e) => e.u), [a.u, c.u], 'Стая за вожаком: сосед справа атакует следом'); }
  { const l = [dummy({ hp: 5 }), dummy({ hp: 90 }), dummy({ hp: 6 })], r = B('rowena2', l, [dummy()]); eq(early(r, 'kw').filter((e) => e.k === 'stealth').map((e) => e.u), [l[0].u, l[2].u], 'Скрытая тропа: двум слабым здоровьем — Скрытность'); }
  { const x = [dummy({ atk: 1 }), dummy({ atk: 1 })]; eq([6, 7].map((n) => early(B('lukan', x, [dummy()], { round: n }), 'kw').filter((e) => e.k === 'hunt').length), [2, 0], 'Полнолуние: Охота всем — на каждом втором ходу'); }
  { const e1 = dummy({ atk: 10, hp: 900 }), r = B('osvald2', [m('t_guard', { atk: 0, hp: 1, kw: { taunt: 1 } }), dummy({ hp: 90 })], [e1]); eq(ev(r, 'buf').filter((e) => e.u === e1.u).map((e) => e.atk), [5], 'Один против всех: атака врагов вдвое меньше, один раз'); }
  { const g = m('gi_boy', { atk: 0, hp: 20, kw: { big: 1, taunt: 1 } }), r = B('ursula2', [g], [dummy({ atk: 30 }), dummy(), dummy()]); ok(ev(r, 'hit').filter((e) => e.d === 10).length >= 2, 'Падение горы: половина здоровья — врагам'); }
  { const x = dummy({ atk: 5, hp: 500 }), r = B('torbrand2', [x], [dummy(), dummy(), dummy()]), i = r.log.findIndex((e) => e.e === 'att' && e.u === x.u), k = r.log.slice(i + 1).findIndex((e) => e.e === 'att'); eq(r.log.slice(i, k < 0 ? undefined : i + 1 + k).filter((e) => e.e === 'hit' && e.d === 5).length, 2, 'Размашистый удар: цель и её сосед'); }
  { const r = B('veles2', [dummy()], [dummy()]); eq(ev(r, 'sum').map((e) => [e.m.id, e.m.atk, e.m.hp]), [['tk_beast', 6, 6]], 'Зов зверей: зверь 2/2 за уровень таверны'); }
  { const r = B('brigitta', [dummy()], [dummy()]), s = ev(r, 'sum'); ok(s.length === 1 && s[0].i === 0 && s[0].m.id === 'tk_wall' && s[0].m.hp === 15 && s[0].m.kw.taunt, 'Каменный заслон: стена слева'); const x = dummy({ hp: 90 }), r2 = B('brigitta2', [x], [dummy({ atk: 7 })]); ok(ev(r2, 'miss').length === 1 && r2.log.indexOf(ev(r2, 'miss')[0]) < r2.log.findIndex((e) => e.e === 'hit'), 'Глубокий ров: первая атака — мимо'); }
  { const x = pair(dummy({ hp: 1, kw: { taunt: 1 } }), 'na_squire'), y = dummy(), r = B('rogneda', [x, y], [dummy({ atk: 5, hp: 900 })]); ok(ev(r, 'mount').some((e) => e.u === y.u), 'Пересадка: всадник на соседе'); const r2 = B('rogneda2', [pair(dummy({ hp: 1, kw: { taunt: 1 } }), 'na_squire')], [dummy({ atk: 5, hp: 900 })]), u = ev(r2, 'sum')[0].m.u; ok(r2.log.slice(r2.log.findIndex((e) => e.e === 'sum')).find((e) => e.e === 'att').u === u, 'Из седла в бой: атакует сразу'); }
  { const x = dummy({ atk: 1, hp: 90 }), r = B('eldar2', [x], [dummy({ atk: 9, hp: 900, kw: {} })]), at = r.log.map((e, i) => (e.e === 'att' && e.u === x.u ? i : -1)).filter((i) => i >= 0), hurt = at.map((i) => { const j = r.log.findIndex((e, z) => z > i && e.e === 'att'); return r.log.slice(i, j < 0 ? undefined : j).some((e) => e.e === 'hit' && e.u === x.u); }); eq(hurt.slice(0, 3), [false, false, true], 'Степной налёт: первые две атаки без ответа'); }
  { eq(ev(B('velimira', [dummy({ atk: 50 })], [m('t_guard', { hp: 1, kw: {} }), dummy()]), 'cloud')[0].need, 4, 'Гроза в крови: туча и без Повелителей бури, на заряд меньше'); const r = B('velimira2', [m('bu_kite', { atk: 0 }), dummy({ atk: 1 })], [m('t_guard', { atk: 0, hp: 6, kw: {} }), m('t_guard', { atk: 0, hp: 6, kw: {} })], { perk: { cloud: 3 } }); eq(r.volt[0], 2, 'Громовой раскат: молния убила — навсегда +2'); }
  { const r = B('osvin', [dummy({ atk: 1, hp: 900 })], [dummy({ hp: 900 })]), h = ev(r, 'hit').filter((e) => e.d === 6).length, a = ev(r, 'att').length; eq(h, Math.floor(a / 5), 'Громовой колокол: после каждой пятой атаки'); const e1 = dummy({ atk: 5 }), r2 = B('osvin2', [dummy()], [e1]); ok(ev(r2, 'stun').length === 2 && ev(r2, 'stun')[1].v === 0, 'Оглушительный удар: пропуск первой атаки'); }
  { const l = [dummy(), dummy()], r = B('ksantia', [dummy()], l); eq(early(r, 'burn').map((e) => [e.u, e.n]), [[l[1].u, 3]], 'Первая искра: крайний правый горит'); const nb = [dummy({ hp: 300 }), m('t_guard', { atk: 0, hp: 2, kw: { taunt: 1 } })]; eq(ev(B('ksantia2', [m('og_novice', { atk: 5, hp: 500 })], nb), 'burn').find((e) => e.sp).n, 5, 'Раздутое пламя: огонь на 2 сильнее'); }
  { const e1 = dummy({ atk: 5, kw: { regen: 1, hunt: 1 } }), r = B('baltazar2', [m('t_guard', { atk: 0, hp: 1, kw: { taunt: 1 } }), dummy()], [e1]); eq(ev(r, 'kw').filter((e) => e.u === e1.u && !e.v).length, 2, 'Дотла: убийца без свойств'); ok(ev(r, 'buf').some((e) => e.u === e1.u && e.atk === 0), 'Дотла: и слабее на 2 атаки за уровень таверны'); }
  { const e1 = dummy({ atk: 5, hp: 100 }), r = B('zhil', [m('t_guard', { atk: 0, hp: 1, kw: { taunt: 1 } }), dummy()], [e1]); ok(ev(r, 'hit').some((e) => e.u === e1.u && e.d === 9), 'Меткий выстрел: 3 урона за уровень'); }
  { const e1 = dummy({ hp: 200 }), a = dummy({ hp: 5 }), r = B('severin2', [a, dummy()], [e1, dummy()]); eq([last(r, e1.u), last(r, a.u)], [[0, 197], [0, 8]], 'Тихий укус: здоровье врага — вашему слабому'); }
  // ---- разное ----
  { const G = newGame({ seed: 15200, players: Array.from({ length: 8 }, (_, i) => ({ name: 'И' + i, bot: 2 })) }); for (const p of G.players) { p.board = [b('zo_fence', 3, { u: 900000 + p.pid, atk: 0 })]; p.bot = 0; p.ready = true; p.armor = 0; p.hp = 30; p.shop = []; p.hand = []; } G.round = 20; const pr = G.pairs[0]; resolveRound(G); ok(G.players.filter((p) => p.hp === 25).length === 8 && pr, 'С 20-го хода ничья бьёт по обоим героям'); }
  { const G = newGame({ seed: 15201, players: NAMES8() }), P = G.players[0]; P.heroOpts[0] = 'freya'; act(G, 0, { t: 'hero', id: 'freya' }); P.gold = 9; const s0 = P.shop.find((x) => x.sp).u; act(G, 0, { t: 'roll' }); const s1 = P.shop.filter((x) => x.sp); ok(s1.length === 1 && s1[0].u !== s0, 'Каждое обновление — новое заклинание'); }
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
  const hop = (atk, hp, o) => m('t_guard', Object.assign({ atk, hp, kw: {} }, o || {}));
  // бой
  const db = m('ne_double', { g: 1, atk: 14, hp: 14 });
  const r1 = runCombat(sd([db]), sd([hop(20, 20)]), 1);
  ok(ev(r1, 'xf').length === 1 && ev(r1, 'buf').some((e) => e.u === db.u && e.atk === 27 && e.hp === 27), 'Золотой Двойник: копия один раз и ещё +7/+7');
  const bk = m('jp_boneking', { atk: 0, hp: 500 });
  const r2 = runCombat(sd([bk].concat(Array.from({ length: 6 }, () => hop(5, 90)))), sd(Array.from({ length: 5 }, () => hop(0, 1))), 1);
  ok(!ev(r2, 'sum').length, 'Костяной царь: стол полон — Скелетов нет');
  const bk2 = m('jp_boneking', { g: 1, atk: 40, hp: 500 });
  const r3 = runCombat(sd([bk2]), sd(Array.from({ length: 7 }, () => hop(0, 1))), 1);
  const n3 = ev(r3, 'sum').filter((x) => x.m.id === 'tk_hito').length;
  ok(n3 > 4 && n3 <= 8, `Золотой Костяной царь: до 8 Скелетов за бой (${n3})`);
  const ls = m('no_last');
  const r4 = runCombat(sd([ls]), sd([hop(1, 99), hop(1, 99)]), 1);
  const iB = r4.log.findIndex((e) => e.e === 'buf' && e.u === ls.u && e.atk === 16), iA = r4.log.findIndex((e) => e.e === 'att');
  ok(iB >= 0 && iB < iA, 'Последний берсерк: вышел на бой один — усиление до первой атаки');
  const r5 = runCombat(sd([m('no_last', { kw: { reborn: 1 } })]), sd([hop(30, 200)]), 1);
  ok(ev(r5, 'kw').filter((e) => e.k === 'wind' && e.v === 1).length === 1, 'Последний берсерк: после Возрождения усиление не повторяется');
  const th = m('iw_pup', { atk: 0, hp: 20, kw: { hunt: 1, thorns: 1 } });
  const r6 = runCombat(sd([th], { tier: 3 }), sd([hop(1, 3)]), 1);
  ok(r6.prey[0] === 1, 'Охота: убийство Шипами засчитывается');
  const vk = hop(0, 1), kw6 = hop(5, 60);
  const r7 = runCombat(sd([m('iw_pup', { atk: 9, hp: 90 }), m('iw_wolfking', { atk: 0, hp: 90 })]), sd([vk, hop(1, 60, { rel: [{ id: 'r_skull', lv: 1 }] })]), 1);
  ok(ev(r7, 'mute').length >= 1 && ev(r7, 'buf').length >= 1, 'Король волков: «Череп предка» у выживших всё равно срабатывает');
  void kw6;
  for (const id of ['dw_hardened', 'dw_deep']) {
    const x = m(id, { g: 1, atk: 0, hp: 200 }), k = id === 'dw_deep' ? 2 : 1;
    const r = runCombat(sd([x]), sd([hop(2, 40), hop(2, 40), hop(2, 40)]), 1);
    ok(r.perm[0][x.u] && r.perm[0][x.u].a === 4 * k, `${CARD[id].name}, золотой: два ранения по два раза`);
  }
  // тексты золотых: «ещё раз» — только там, где это что-то даёт
  for (const id of ['eg_paladin', 'ne_briar', 'rp_novice', 'dd_templar', 'nv_jarl']) ok(!/ещё раз/.test(E.cardText(id, 1)), `${CARD[id].name}, золотой: без «срабатывает ещё раз»`);
  ok(/на 2 золотых/.test(E.cardText('az_mistress', 1)) && /Первые 6 атак /.test(E.cardText('eg_warden', 1)), 'Золотые Хозяйка шабаша и Небесный заступник — верные числа и падежи');
  // таверна
  const { G, P } = soloT(12700, 'hercules');
  const R = E.recruitCtx(G, P, null);
  const clean = () => { P.board = []; P.hand = []; P.perks = []; };
  clean();
  put(G, P, 'mg_dealer', 0); put(G, P, 'mg_dealer', 0);
  const g0 = P.gold;
  for (let i = 0; i < 3; i++) { const it = R.forge('it_mail'); act(G, 0, { t: 'play', u: it.u, tg: P.board[0].u }); }
  eq(P.gold - g0, 4, 'Два Продавца доспехов: каждый до 2 золотых за ход');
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
    const { G: H, P: Q } = soloT(12710, 'sadko');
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
    for (const id of E.POOL_IDS) if (CARD[id].tribe === 'gr') H.pool[id] = 0;
    Q.disc = null; Q.discQ = []; E.discover(H, Q, { tribe: 'gr' });
    eq(Q.discT, 'существо', 'Раскопки: существ фракции не осталось — в заголовке просто «существо»');
    E.poolReturn && Q.disc.forEach((x) => E.poolReturn(H, x)); H.pool.t_guard = 3; Q.disc = null; E.discover(H, Q, { tribe: 'gr' });
    ok(/ или другое$/.test(Q.discT), `Раскопки: осталось одно — «${Q.discT}»`);
  }
  // Хранитель свитков: ещё два заклинания в каждой новой витрине
  clean(); P.tier = 3; put(G, P, 'ce_scrollkeeper', 0); E.rollShop(G, P, true); eq(P.shop.filter((x) => x.sp).length, 3, 'Хранитель свитков: в витрине три заклинания');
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
  eq(mk({ seed: 78, pick: ['og', 'og', 'xx', 'gr', 'ne'] }).tribes.filter((t) => t === 'og' || t === 'gr' || !T.includes(t)), ['gr', 'og'], 'Повторы, чужие имена и Наёмники в выборе не считаются');
  eq(mk({ seed: 79, pick: T.slice(0, 9) }).tribes, T.slice(0, N5), 'Больше пяти фракций не бывает');
  // партия с выбранными фракциями доигрывается
  let done = 0; for (const pick of [['zo', 'na', 'bu', 'og', 'va'], ['po', 'in', 'bu', 'me', 'gi'], ['zo']]) { const G = newGame({ seed: 4300 + done, players: NAMES8(2).map((p) => Object.assign(p, { bot: 2 })), pick }); for (let k = 0; k < 80 && G.phase !== 'over'; k++) { for (const P of G.players) if (P.alive) { E.botTurn(G, P); P.ready = true; } E.resolveRound(G); } if (G.phase === 'over') done++; }
  eq(done, 3, 'Партии с выбранными фракциями доигрываются');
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
  eq(S.quiet, 0, 'Бой без журнала: тот же победитель, урон, рост навсегда, Добыча, золото и здоровье');
  ok(av[1] < av[2] - 0.8 && av[0] < av[2] - 0.8, `Сильные боты заметно сильнее средних: места ${av.map((x) => x.toFixed(2)).join(' / ')} (умение 0,95 / 0,75 / 0,45)`);
  console.log(`  среднее место по умению 0,95 / 0,75 / 0,45: ${av.map((x) => x.toFixed(2)).join(' / ')} (${S.n} партий)`);
  const pct = (o) => Object.keys(o).sort((x, y) => o[y] - o[x]).map((k) => `${k} ${Math.round((100 * o[k]) / N)}%`).join(', '), P = R.plain, by = (o, f) => pct(Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v])));
  console.log(`  ходов в партии: в среднем ${(P.rounds / N).toFixed(1)}, самое большее ${P.maxR}`);
  console.log('  победы по уровню бота: ' + by(P.won, (k) => E.BOT_LEVELS[k]));
  console.log('  победы по фракции: ' + by(P.tribes, (k) => E.TRIBES[k].name));
  console.log('  победы по герою: ' + by(P.heroes, (k) => HERO[k].name));
  console.log(fails ? `\nНе прошли: ${fails} (прошли ${passed})` : `\nВсё прошло: ${passed} проверок`);
  process.exit(fails ? 1 : 0);
}).catch((e) => { console.log(e); process.exit(1); });
