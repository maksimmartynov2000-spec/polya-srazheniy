// Проверка движка: правила боя, каждое свойство существ и героев, таверна (золото, пул, тройки, улучшение),
// и прогон целых партий ботами с проверкой, что ничего не теряется и не ломается.
// Запуск: node tests/engine.js          node tests/engine.js 50 — меньше партий (быстро)
const { load } = require('./load');
const E = load();
const { CARD, HERO, RULES, runCombat, newGame, act, resolveRound, viewFor, POOL_IDS } = E;

let fails = 0, passed = 0;
function ok(cond, what) { if (cond) passed++; else { fails++; console.log('  ✗ ' + what); } }
const eq = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ждали ${JSON.stringify(b)}, получили ${JSON.stringify(a)}`);

let U = 1;
function m(id, o) {
  const c = CARD[id];
  if (!c) throw new Error('нет карты ' + id);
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

console.log('Бой:');
{
  const r = fight([m('gr_hoplite', { atk: 3, hp: 3 })], [m('gr_hoplite', { atk: 1, hp: 1 })]);
  eq([r.w, r.dmg], [0, 2], 'простой бой: победа, урон = уровень таверны + уровень выжившего');
}
{
  const r = fight([m('gr_hoplite', { atk: 1, hp: 1 })], [m('gr_hoplite', { atk: 1, hp: 1 })]);
  eq([r.w, r.dmg], [-1, 0], 'оба погибли — ничья без урона');
}
{
  const r = fight([m('gr_hoplite', { atk: 0, hp: 5, kw: {} })], [m('gr_hoplite', { atk: 0, hp: 5, kw: {} })]);
  eq(r.w, -1, 'никто не может атаковать — ничья');
}
for (let s = 1; s <= 30; s++) {
  const t = m('gr_hoplite', { atk: 1, hp: 10 });
  const r = fight([m('sl_kolobok', { atk: 1, hp: 50 })], [m('sl_kolobok', { atk: 0, hp: 50 }), t, m('sl_kolobok', { atk: 0, hp: 50 })], s);
  const died = r.log.findIndex((e) => e.e === 'die' && e.u === t.u);
  const before = died < 0 ? r.log : r.log.slice(0, died);
  ok(before.filter((a) => a.e === 'att' && r.log[0].b[0].some((x) => x.u === a.u)).every((a) => a.t === t.u), 'Провокация: пока жив, атакуют только существо с Провокацией (зерно ' + s + ')');
  if (s > 3) break;
}
{
  const a = m('eg_ushabti', { atk: 1, hp: 1 });
  const r = fight([a], [m('gr_hoplite', { atk: 5, hp: 1, kw: {} })], 2);
  eq(r.w, 0, 'Эгида поглощает удар 5, существо с 1 здоровьем побеждает');
  ok(ev(r, 'kw').some((e) => e.u === a.u && e.k === 'shield' && e.v === 0), 'Эгида исчезает после удара');
}
{
  const r = fight([m('gr_medusa', { hp: 30 })], [m('gr_hoplite', { atk: 1, hp: 100, kw: {} })]);
  eq(r.w, 0, 'Яд убивает существо со 100 здоровьем');
}
{
  const a = m('eg_ushabti', { atk: 1, hp: 3 });
  const r = fight([m('gr_medusa', { hp: 30 })], [a]);
  eq(r.w, 0, 'Яд против Эгиды: Эгида снимается, второй удар добивает');
  ok(ev(r, 'att').length >= 2, 'Яд против Эгиды: понадобилось две атаки');
}
{
  const r = fight([m('eg_scarab', { atk: 2, hp: 3 })], [m('gr_hoplite', { atk: 3, hp: 3, kw: {} })], 5);
  const s = ev(r, 'sum')[0];
  ok(s && s.reborn && s.m.hp === 1 && s.m.atk === CARD.eg_scarab.atk && !s.m.kw.reborn, 'Возрождение: возвращается с 1 здоровьем, базовой атакой и без Возрождения');
}
{
  const d = m('no_draugr');
  const r = fight([d, m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], [m('gr_hoplite', { atk: 9, hp: 99, kw: {} })], 3);
  const s = ev(r, 'sum')[0];
  ok(s && s.m.id === 'tk_skel' && s.i === 0, 'Посмертие: Костяной воин встаёт на место погибшего (слева)');
}
{
  const r = fight([m('no_sleipnir', { atk: 1, hp: 50 })], [m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], 1);
  const first = ev(r, 'att').slice(0, 2).map((a) => a.u);
  ok(first[0] === first[1], 'Ярость: атакует дважды подряд');
}
{
  const r = fight([m('no_geri'), m('no_norns', { atk: 0, hp: 99 })], [m('gr_hoplite', { atk: 9, hp: 99, kw: {} })], 1);
  eq(ev(r, 'sum').filter((s) => s.m.id === 'tk_wolf').length >= 4, true, 'Норны: Посмертие Волка Гери сработало дважды (4 волчонка)');
}
{
  const many = [m('no_jormungand', { atk: 1, hp: 1 })];
  for (let i = 0; i < 6; i++) many.push(m('gr_hoplite', { atk: 0, hp: 99, kw: {} }));
  const r = fight(many, [m('gr_hoplite', { atk: 99, hp: 999, kw: { taunt: 1 } })], 1);
  ok(ev(r, 'sum').length <= 1, 'Призыв не выходит за 7 существ на столе');
}
{
  const r = fight([m('gr_minotaur', { kw: {} })], [m('gr_hoplite', { atk: 1, hp: 100, kw: {} })], 1);
  ok(ev(r, 'buf').some((b) => b.atk === CARD.gr_minotaur.atk + 2), 'Минотавр: получив урон, +2 к атаке');
}
{
  const h = m('gr_hydra');
  const r = fight([h], [m('gr_hoplite', { atk: 1, hp: 100, kw: {} })], 1);
  ok(ev(r, 'sum').some((s) => s.m.id === 'tk_head' && s.m.atk === 3), 'Гидра: получив урон, призывает Голову 3/3');
  const rg = fight([m('gr_hydra', { g: 1 })], [m('gr_hoplite', { atk: 1, hp: 100, kw: {} })], 1);
  ok(ev(rg, 'sum').some((s) => s.m.id === 'tk_head' && s.m.atk === 6 && s.m.g), 'Золотая Гидра призывает золотую Голову 6/6');
}
{
  const r = fight([m('gr_centaur', { atk: 0 })], [m('gr_hoplite', { atk: 0, hp: 2, kw: {} })], 1);
  eq(r.w, 0, 'Кентавр: в начале боя 2 урона убивают существо с 2 здоровьем');
  const r2 = fight([m('gr_cyclops', { atk: 0 })], [m('gr_hoplite', { atk: 0, hp: 4, kw: {} })], 1);
  eq(r2.w, 0, 'Циклоп: в начале боя 4 урона');
  const r3 = fight([m('sl_gorynych', { atk: 0 })], [m('gr_hoplite', { atk: 0, hp: 6, kw: {} })], 1);
  eq(r3.w, 0, 'Змей Горыныч: три раза по 2 урона');
}
{
  const t = m('gr_hoplite', { atk: 5, hp: 99, kw: {} });
  const r = fight([m('sl_bayun', { atk: 0, hp: 99 })], [t], 1);
  ok(ev(r, 'buf').some((b) => b.u === t.u && b.atk === 2), 'Кот Баюн: противник теряет 3 атаки');
}
{
  const t = m('eg_ushabti', { atk: 0, hp: 99 });
  const r = fight([m('eg_apep', { atk: 0, hp: 99 })], [t], 1);
  ok(ev(r, 'kw').some((e) => e.u === t.u && e.k === 'shield' && e.v === 0), 'Апоп: снимает Эгиду в начале боя');
  const t2 = m('eg_mummy', { atk: 0, hp: 99 });
  const r2 = fight([m('eg_apep', { atk: 0, hp: 99, g: 1 })], [t2], 1);
  ok(ev(r2, 'kw').some((e) => e.u === t2.u && e.k === 'reborn' && e.v === 0), 'Золотой Апоп: снимает и Возрождение');
}
{
  const c = m('eg_cat');
  const r = fight([m('eg_ushabti', { atk: 1, hp: 50 }), c], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r, 'buf').some((b) => b.u === c.u && b.atk === CARD.eg_cat.atk + 1 && b.hp === CARD.eg_cat.hp + 1), 'Кошка Бастет: союзник потерял Эгиду → +1/+1');
  const h = m('eg_horus');
  const r2 = fight([m('eg_ushabti', { atk: 1, hp: 50 }), h], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r2, 'buf').some((b) => b.u === h.u && b.atk === CARD.eg_horus.atk + 2), 'Сокол Гора: союзник потерял Эгиду → +2/+2');
  const r3 = fight([m('eg_ushabti', { atk: 0, hp: 50 }), m('eg_uraeus', { atk: 0, hp: 50 })], [m('gr_hoplite', { atk: 1, hp: 2, kw: {} })], 1);
  eq(r3.w, 0, 'Урей: союзник потерял Эгиду → 2 урона врагу');
}
{
  const b = m('no_berserk', { hp: 50 });
  const r = fight([m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), b], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r, 'buf').some((x) => x.u === b.u && x.atk === 3), 'Берсерк: союзник погиб → +1 к атаке');
  const v = m('no_volva', { hp: 50 });
  const r2 = fight([m('no_draugr', { atk: 1, hp: 1 }), v], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r2, 'buf').some((x) => x.u === v.u && x.atk === CARD.no_volva.atk + 2 && x.hp >= 51), 'Вёльва: погиб союзник с Посмертием → +2/+2');
  const f = m('no_fenrir', { hp: 50 });
  const r3 = fight([m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), f], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r3, 'buf').some((x) => x.u === f.u && x.atk === 7), 'Фенрир: союзник погиб → +2/+2');
}
{
  const r = fight([m('no_ratatosk', { atk: 1, hp: 1 }), m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r, 'buf').some((b) => b.atk === 1 && b.hp >= 50), 'Рататоск: Посмертие даёт союзнику +1/+1');
  const r2 = fight([m('no_valkyrie', { atk: 1, hp: 1 }), m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r2, 'kw').some((e) => e.k === 'shield' && e.v === 1), 'Валькирия: Посмертие даёт Эгиду');
  const r3 = fight([m('no_troll', { atk: 1, hp: 1 })], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r3, 'sum').some((s) => s.m.id === 'tk_ice' && s.m.kw.taunt), 'Ледяной тролль: Льдинка с Провокацией');
  const r4 = fight([m('no_firegiant', { atk: 0, hp: 1 }), m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], [m('gr_hoplite', { atk: 1, hp: 4, kw: {} })], 1);
  eq(r4.w, 0, 'Огненный великан: Посмертие — 4 урона');
  const r5 = fight([m('no_surt', { atk: 0, hp: 1 }), m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], [m('gr_hoplite', { atk: 1, hp: 3, kw: {} }), m('gr_hoplite', { atk: 0, hp: 3, kw: {} })], 1);
  eq(r5.w, 0, 'Сурт: Посмертие — 3 урона всем врагам');
  const r6 = fight([m('eg_jackal', { atk: 1, hp: 1 }), m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r6, 'kw').some((e) => e.k === 'reborn' && e.v === 1), 'Шакал Анубиса: Посмертие даёт Возрождение');
  const r7 = fight([m('no_jormungand', { atk: 1, hp: 1 })], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  eq(ev(r7, 'sum').filter((s) => s.m.id === 'tk_snake' && s.m.kw.taunt).length, 2, 'Ёрмунганд: два Змеёныша с Провокацией');
}
{
  const r = fight([m('eg_bennu', { atk: 1, hp: 1, kw: { reborn: 1 } })], [m('gr_hoplite', { atk: 2, hp: 50, kw: {} })], 1);
  ok(ev(r, 'sum').some((s) => s.reborn && s.m.kw.shield), 'Бенну: возрождается с Эгидой');
  const r2 = fight([m('sl_koschei', { atk: 1, hp: 3 })], [m('gr_hoplite', { atk: 5, hp: 50, kw: {} })], 1);
  ok(ev(r2, 'sum').some((s) => s.reborn && s.m.hp === CARD.sl_koschei.hp), 'Кощей: возрождается с полным здоровьем');
}
{
  const r = fight([m('gr_hoplite', { atk: 0, hp: 10, kw: {} })], [m('gr_hoplite', { atk: 0, hp: 3, kw: {} })], 1, 1, 1, 'thor');
  ok(ev(r, 'hit').some((h) => h.d === 3), 'Тор: в начале боя 3 урона');
  const r2 = fight([m('gr_hoplite', { atk: 0, hp: 10, kw: {} })], [m('gr_hoplite', { atk: 0, hp: 3, kw: {} })], 1, 1, 1, 'isis');
  ok(ev(r2, 'kw').some((e) => e.k === 'reborn' && e.v === 1), 'Исида: в начале боя даёт Возрождение');
}
{
  const a = [m('no_geri'), m('gr_hydra'), m('eg_bennu')], b = [m('sl_gorynych'), m('no_surt'), m('eg_colossus')];
  eq(fight(a, b, 77).log, fight(a, b, 77).log, 'Тот же бой с тем же зерном идёт одинаково');
}
{
  const a = [m('gr_hoplite', { atk: 2, hp: 2 }), m('eg_scarab')], b = [];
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
  const G = newGame({ seed, players: NAMES8() });
  const P = G.players[0];
  act(G, 0, { t: 'hero', id: P.heroOpts[0] });
  return { G, P };
}
const poolTotal = (G) => {
  let n = 0;
  for (const id of POOL_IDS) n += G.pool[id];
  for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop, p.disc || [])) if (!CARD[x.id].token) n += x.g ? 3 : 1;
  return n;
};
const POOL0 = POOL_IDS.reduce((s, id) => s + RULES.copies[CARD[id].tier], 0);
{
  const { G, P } = solo(11);
  eq([G.round, P.gold, P.shop.length, P.tier, P.hp], [1, 3, 3, 1, 40], 'Первый ход: 3 золотых, витрина из 3 существ, таверна 1, здоровье 40');
  const u = P.shop[0].u;
  ok(act(G, 0, { t: 'buy', u }).ok && P.gold === 0 && P.hand.length === 1, 'Покупка: −3 золотых, существо в руку');
  ok(!act(G, 0, { t: 'roll' }).ok, 'Без золота обновить витрину нельзя');
  ok(act(G, 0, { t: 'play', u, at: 0 }).ok && P.board.length === 1, 'Выставить существо на стол');
  ok(act(G, 0, { t: 'sell', u }).ok && P.gold === 1 + (P.hero === 'anubis' ? 1 : 0) + (P.board.length ? 0 : 0), 'Продажа: +1 золотой');
  eq(poolTotal(G), POOL0, 'Пул: ни одно существо не потерялось');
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
  eq(P.shop.length, 4, 'Витрина 2-го уровня — 4 существа');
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
  for (let i = 0; i < 3; i++) { for (const x of P.shop) G.pool[x.id]++; P.shop = [E.mkMinion(G, 'gr_hoplite', 0)]; G.pool.gr_hoplite--; act(G, 0, { t: 'buy', u: P.shop[0].u }); }
  ok(P.hand.length === 1 && P.hand[0].g === 1 && P.hand[0].atk === 4, 'Три одинаковых → одно золотое существо 4/4 в руке');
  eq(poolTotal(G), POOL0, 'Пул после тройки сходится');
  const gu = P.hand[0].u;
  act(G, 0, { t: 'play', u: gu });
  ok(P.disc && P.disc.length === 3 && P.disc.every((x) => CARD[x.id].tier === Math.min(6, P.tier + 1)), 'Золотое существо на столе → выбор из 3 существ следующего уровня');
  ok(!act(G, 0, { t: 'buy', u: P.shop[0] && P.shop[0].u }).ok, 'Пока не выбрал — другие действия нельзя');
  act(G, 0, { t: 'pick', u: P.disc[1].u });
  ok(!P.disc && P.hand.length === 1, 'Выбранное существо — в руку');
  eq(poolTotal(G), POOL0, 'Пул после выбора сходится');
}
{
  const { G, P } = solo(15);
  P.gold = 100; P.board = []; P.hand = [];
  const put = (id, o) => { const x = E.mkMinion(G, id, o && o.g); G.pool[id]--; P.hand.push(x); act(G, 0, { t: 'play', u: x.u }); return x; };
  const n = put('gr_nymph');
  put('gr_hoplite');
  eq([n.atk, n.hp], [CARD.gr_nymph.atk + 1, CARD.gr_nymph.hp + 1], 'Нимфа: после розыгрыша существа Эллады +1/+1');
  const a = put('gr_athlete');
  eq([a.atk, a.hp], [CARD.gr_athlete.atk + 2, CARD.gr_athlete.hp + 2], 'Атлет: +1/+1 за каждое другое существо Эллады (2)');
  P.board = []; P.hand = [];
  const l = put('sl_kolobok'), b = put('gr_bard');
  const h1 = put('gr_hoplite'); P.board.splice(P.board.indexOf(h1), 1); P.board.unshift(h1);
  const s = put('gr_satyr');
  const total = l.atk + b.atk + h1.atk - (CARD.sl_kolobok.atk + CARD.gr_bard.atk + CARD.gr_hoplite.atk);
  eq(total, 2, 'Аэд: Клич Сатира срабатывает дважды (+2 атаки суммарно)');
  P.board = []; P.hand = [];
  const x1 = put('sl_kolobok'), x2 = put('sl_kolobok');
  const harpy = E.mkMinion(G, 'gr_harpy', 0); G.pool.gr_harpy--; P.hand.push(harpy);
  act(G, 0, { t: 'play', u: harpy.u, at: 1 });
  eq([x1.atk, x2.atk], [2, 2], 'Гарпия: соседи слева и справа +1/+1');
}
{
  const { G, P } = solo(16);
  P.board = [E.mkMinion(G, 'sl_kolobok', 0), E.mkMinion(G, 'sl_rusalka', 0), E.mkMinion(G, 'sl_leshy', 0), E.mkMinion(G, 'gr_muse', 0), E.mkMinion(G, 'gr_hoplite', 0)];
  for (const x of P.board) G.pool[x.id]--;
  const [k, r, l, mu, ho] = P.board;
  act(G, 0, { t: 'ready' }); resolveRound(G);
  ok(k.atk >= 3 && k.hp >= 3, 'Колобок +1/+1 и Русалка +1/+1 соседям (Колобок 3/3)');
  ok(l.hp >= CARD.sl_leshy.hp + 1 + 1, 'Леший +1 к здоровью и сосед Русалки');
  ok(ho.atk === CARD.gr_hoplite.atk + 2 && ho.hp === CARD.gr_hoplite.hp + 2, 'Муза: другое существо Эллады +2/+2');
}
// журнал «В конце хода»: стол до + кто кого усилил; если проиграть журнал на старом столе, выйдет стол перед боем
{
  const { G, P } = solo(16);
  P.board = [E.mkMinion(G, 'sl_kolobok', 0), E.mkMinion(G, 'sl_rusalka', 0), E.mkMinion(G, 'sl_leshy', 0), E.mkMinion(G, 'gr_muse', 0), E.mkMinion(G, 'gr_hoplite', 0)];
  for (const x of P.board) G.pool[x.id]--;
  const r0 = G.round;
  act(G, 0, { t: 'ready' }); resolveRound(G);
  const e = viewFor(G, 0).me.eot;
  ok(e && e.round === r0 && e.board.length === 5 && e.log.length >= 4, 'В конце хода: журнал и стол до эффектов попали в вид игрока');
  const b = JSON.parse(JSON.stringify(e.board));
  for (const x of e.log) if (x.k === 'buff') { const t = b.find((m) => m.u === x.t); t.atk += x.a; t.hp += x.h; }
  eq(b.map((m) => [m.u, m.atk, m.hp]), P.board.map((m) => [m.u, m.atk, m.hp]), 'В конце хода: журнал на старом столе даёт стол перед боем');
  ok(e.log.every((x) => P.board.some((m) => m.u === x.s)), 'В конце хода: у каждой записи есть существо-источник');
}
{
  const { G, P } = solo(18);
  P.gold = 100; P.board = [E.mkMinion(G, 'gr_hoplite', 0), E.mkMinion(G, 'gr_hoplite', 0)]; G.pool.gr_hoplite -= 2;
  const pg = E.mkMinion(G, 'gr_pegasus', 0); G.pool.gr_pegasus--; P.hand = [pg];
  act(G, 0, { t: 'play', u: pg.u });
  const L = viewFor(G, 0).me.fxl;
  ok(L.length === 2 && L.every((x) => x.s === pg.u && x.k === 'buff') && L[0].t !== L[1].t, 'Боевой клич: в журнале лучи от выставленного существа к каждому усиленному');
  act(G, 0, { t: 'move', u: pg.u, at: 0 });
  eq(viewFor(G, 0).me.fxl, [], 'Журнал эффектов очищается следующим действием');
}
{
  const { G, P } = solo(17);
  P.board = [E.mkMinion(G, 'sl_domovoy', 1)]; G.pool.sl_domovoy -= 3;
  act(G, 0, { t: 'ready' }); resolveRound(G);
  eq(P.gold, RULES.goldAt(2) + 2, 'Золотой Домовой: +2 золотых в начале хода');
  const p = E.mkMinion(G, 'sl_polevik', 0); G.pool.sl_polevik--; P.board.push(p);
  const g0 = P.gold; act(G, 0, { t: 'sell', u: p.u });
  eq(P.gold - g0, 2 + (P.hero === 'anubis' ? 1 : 0), 'Полевик: продажа приносит 2');
}
{
  const { G, P } = solo(18);
  P.hero = 'anubis'; P.board = [E.mkMinion(G, 'gr_hoplite', 0), E.mkMinion(G, 'gr_hoplite', 0)]; G.pool.gr_hoplite -= 2;
  const g0 = P.gold;
  act(G, 0, { t: 'sell', u: P.board[0].u }); act(G, 0, { t: 'sell', u: P.board[0].u });
  eq(P.gold - g0, 3, 'Анубис: первая продажа за ход +2, вторая +1');
  P.hero = 'odin'; P.freeRef = 1; P.gold = 1;
  ok(act(G, 0, { t: 'roll' }).ok && P.gold === 1, 'Один: первое обновление бесплатно');
  ok(act(G, 0, { t: 'roll' }).ok && P.gold === 0, 'Один: второе — за 1');
}
{
  const { G, P } = solo(19);
  P.gold = 10; P.board = [E.mkMinion(G, 'gr_hoplite', 0)]; G.pool.gr_hoplite--;
  P.hero = 'ra'; act(G, 0, { t: 'power' });
  ok(P.board[0].kw.shield && P.gold === 8, 'Ра: Эгида за 2 золотых');
  ok(!act(G, 0, { t: 'power' }).ok, 'Сила героя — раз в ход');
  P.used = false; P.hero = 'hel'; act(G, 0, { t: 'power' });
  ok(P.board[0].dr.includes('shade'), 'Хель: Посмертие «Тень»');
  const r = runCombat({ board: P.board, tier: 1 }, { board: [m('gr_hoplite', { atk: 9, hp: 99, kw: {} })], tier: 1 }, 1);
  ok(ev(r, 'sum').some((s) => s.m.id === 'tk_shade'), 'Хель: в бою призывается Тень');
  P.used = false; P.hero = 'hercules'; P.board.push(E.mkMinion(G, 'gr_hoplite', 0)); G.pool.gr_hoplite--;
  act(G, 0, { t: 'power' });
  ok(P.board.every((x) => x.atk === 3), 'Геракл: два существа +1/+1');
  P.used = false; P.hero = 'babayaga'; const h0 = P.hand.length; act(G, 0, { t: 'power' });
  ok(P.hand.length === h0 + 1 && CARD[P.hand[P.hand.length - 1].id].tier === P.tier, 'Баба-Яга: существо уровня таверны в руку');
  eq(poolTotal(G), POOL0, 'Пул после сил героев сходится');
}
{
  const { G, P } = solo(20);
  P.hero = 'veles';
  act(G, 0, { t: 'ready' }); resolveRound(G);
  const c = P.shop.filter((x) => x.atk + x.hp > CARD[x.id].atk + CARD[x.id].hp).length;
  eq(c, 1, 'Велес: одно существо в новой витрине +1/+1');
}
{
  const { G, P } = solo(21);
  P.gold = 100; P.board = []; P.hand = [];
  const sv = E.mkMinion(G, 'no_svartalf', 0), h = E.mkMinion(G, 'gr_hoplite', 0); G.pool.no_svartalf--; G.pool.gr_hoplite--;
  P.board.push(h); P.hand.push(sv); act(G, 0, { t: 'play', u: sv.u });
  ok(h.dr.length === 1, 'Чёрный альв: союзник получает Посмертие');
  const j = E.mkMinion(G, 'no_jarl', 0); G.pool.no_jarl--; P.hand.push(j); act(G, 0, { t: 'play', u: j.u });
  ok(h.atk === CARD.gr_hoplite.atk + 2 && h.hp === CARD.gr_hoplite.hp + 2, 'Ярл: существа с Посмертием +2/+2');
  const pr = E.mkMinion(G, 'eg_priest', 0); G.pool.eg_priest--; P.hand.push(pr); act(G, 0, { t: 'play', u: pr.u });
  ok(P.board.filter((x) => x.kw.shield).length === 1, 'Жрец Ра: Эгида союзнику');
  const ph = E.mkMinion(G, 'eg_sphinx', 0); G.pool.eg_sphinx--; P.hand.push(ph); act(G, 0, { t: 'play', u: ph.u });
  ok(pr.atk === 4 && pr.kw.taunt, 'Сфинкс: существо Египта +2/+2 и Провокация');
  const ti = E.mkMinion(G, 'gr_titan', 0); G.pool.gr_titan--; P.hand.push(ti); act(G, 0, { t: 'play', u: ti.u });
  ok(pr.atk === 6, 'Титан: другие существа +2/+2');
  P.board = P.board.slice(0, 6);
  for (const x of P.board) x.flag = 1;
  ok(poolTotal(G) <= POOL0, 'Пул не растёт');
}
{
  const { G, P } = solo(22);
  P.hand = []; for (let i = 0; i < 10; i++) { const x = E.mkMinion(G, 'gr_hoplite', 1); P.hand.push(x); }
  P.gold = 10;
  ok(!act(G, 0, { t: 'buy', u: P.shop[0].u }).ok, 'Полная рука — купить нельзя');
  P.board = []; for (let i = 0; i < 7; i++) P.board.push(E.mkMinion(G, 'gr_hoplite', 1));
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

console.log('Партии ботами:');
const N = +(process.argv[2] || 300);
const won = {}, tribes = {}, heroes = {};
let rounds = 0, bad = 0, maxR = 0;
const t0 = Date.now();
for (let g = 0; g < N; g++) {
  const G = newGame({ seed: 1000 + g, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: 1 + (i % 3) })) });
  let guard = 0;
  while (G.phase === 'recruit' && guard++ < 80) {
    resolveRound(G);
    for (const p of G.players) {
      if (p.gold < 0 || p.board.length > 7 || p.hand.length > 10) bad++;
      if (p.alive && (p.board.some((x) => x.hp <= 0) || p.shop.length > RULES.shopSize[p.tier])) bad++;
    }
    if (poolTotal(G) !== POOL0) { bad++; console.log('  пул разошёлся в партии', g, 'ход', G.round); break; }
    const us = new Set();
    for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop)) { if (us.has(x.u)) bad++; us.add(x.u); }
  }
  if (G.phase !== 'over') { bad++; console.log('  партия не закончилась', g); }
  const places = G.players.map((p) => p.place).sort((a, b) => a - b).join();
  if (places !== '1,2,3,4,5,6,7,8') { bad++; console.log('  места не 1…8:', places); }
  const w = G.players.find((p) => p.place === 1);
  won[w.bot] = (won[w.bot] || 0) + 1;
  heroes[w.hero] = (heroes[w.hero] || 0) + 1;
  const tc = {};
  for (const x of w.board) tc[CARD[x.id].tribe] = (tc[CARD[x.id].tribe] || 0) + 1;
  const main = Object.keys(tc).sort((a, b) => tc[b] - tc[a])[0];
  tribes[main] = (tribes[main] || 0) + 1;
  rounds += G.round; maxR = Math.max(maxR, G.round);
  JSON.parse(JSON.stringify(viewFor(G, 0)));
}
eq(bad, 0, `${N} партий: золото ≥ 0, стол ≤ 7, рука ≤ 10, пул сходится, номера существ не повторяются, места 1…8`);
{
  const a = newGame({ seed: 5, players: NAMES8(3).map((p) => Object.assign(p, { bot: 3 })) });
  const b = newGame({ seed: 5, players: NAMES8(3).map((p) => Object.assign(p, { bot: 3 })) });
  while (a.phase === 'recruit') resolveRound(a);
  while (b.phase === 'recruit') resolveRound(b);
  eq(JSON.stringify(a) === JSON.stringify(b), true, 'Партия с тем же зерном идёт одинаково');
}
const pct = (o) => Object.keys(o).sort((x, y) => o[y] - o[x]).map((k) => `${k} ${Math.round((100 * o[k]) / N)}%`).join(', ');
console.log(`  ходов в партии: в среднем ${(rounds / N).toFixed(1)}, самое большее ${maxR}; ${Date.now() - t0} мс`);
console.log('  победы по уровню бота: ' + pct(Object.fromEntries(Object.entries(won).map(([k, v]) => [E.BOT_LEVELS[k], v]))));
console.log('  победы по мифологии: ' + pct(Object.fromEntries(Object.entries(tribes).map(([k, v]) => [E.TRIBES[k].name, v]))));
console.log('  победы по герою: ' + pct(Object.fromEntries(Object.entries(heroes).map(([k, v]) => [HERO[k].name, v]))));

console.log(fails ? `\nНе прошли: ${fails} (прошли ${passed})` : `\nВсё прошло: ${passed} проверок`);
process.exit(fails ? 1 : 0);
