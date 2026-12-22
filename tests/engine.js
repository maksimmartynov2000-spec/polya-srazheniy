// Проверка движка: правила боя, каждое свойство существ и героев, таверна (золото, пул, тройки, улучшение),
// и прогон целых партий ботами с проверкой, что ничего не теряется и не ломается.
// Запуск: node tests/engine.js          node tests/engine.js 50 — меньше партий (быстро)
const { load } = require('./load');
const E = load();
const { CARD, HERO, HERO_LIST, RULES, runCombat, newGame, act, resolveRound, viewFor, POOL_IDS, cardText } = E;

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
// карта (существо, заклинание, герой) прежних правил — до версии 12 (в том числе ушедшие в версии 12)
const OLD = (c) => !(c.v >= 12);
// существа правил версии 7 (17.12.2026): Оборотни, Пираты и новые карты прежних фракций
const V7 = new Set(E.CARD_LIST.filter((c) => OLD(c) && ['in', 'po'].includes(c.tribe) && c.tier <= 6).map((c) => c.id).concat(['gr_spartan', 'gr_asclepius', 'no_frost', 'no_eir', 'eg_scorpion', 'eg_physician',
  'sl_znakharka', 'sl_volkh', 'jp_kamaitachi', 'jp_tsuchigumo', 'az_ocelot', 'az_xipe', 'ce_bramble', 'ce_sidhe', 'cn_claygd', 'cn_crane', 'me_scorpman', 'me_lamassu',
  'pe_peri', 'pe_manydiv', 'ne_bog', 'ne_thief', 'ne_spring', 'ne_briar']));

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
  eq(r.w, 0, 'Щит поглощает удар 5, существо с 1 здоровьем побеждает');
  ok(ev(r, 'kw').some((e) => e.u === a.u && e.k === 'shield' && e.v === 0), 'Щит исчезает после удара');
}
{
  const r = fight([m('gr_medusa', { hp: 30 })], [m('gr_hoplite', { atk: 1, hp: 100, kw: {} })]);
  eq(r.w, 0, 'Яд убивает существо со 100 здоровьем');
}
{
  const a = m('eg_ushabti', { atk: 1, hp: 3 });
  const r = fight([m('gr_medusa', { hp: 30 })], [a]);
  eq(r.w, 0, 'Яд против Щита: Щит снимается, второй удар добивает');
  ok(ev(r, 'att').length >= 2, 'Яд против Щита: понадобилось две атаки');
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
  ok(s && s.m.id === 'tk_skel' && s.i === 0, 'Посмертие: Призрачный воин встаёт на место погибшего (слева)');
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
  ok(ev(r, 'kw').some((e) => e.u === t.u && e.k === 'shield' && e.v === 0), 'Апоп: снимает Щит в начале боя');
  const t2 = m('eg_mummy', { atk: 0, hp: 99 });
  const r2 = fight([m('eg_apep', { atk: 0, hp: 99, g: 1 })], [t2], 1);
  ok(ev(r2, 'kw').some((e) => e.u === t2.u && e.k === 'reborn' && e.v === 0), 'Золотой Апоп: снимает и Возрождение');
}
{
  const c = m('eg_cat');
  const r = fight([m('eg_ushabti', { atk: 1, hp: 50 }), c], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r, 'buf').some((b) => b.u === c.u && b.atk === CARD.eg_cat.atk + 1 && b.hp === CARD.eg_cat.hp + 1), 'Кошка Бастет: союзник потерял Щит → +1/+1');
  const h = m('eg_horus');
  const r2 = fight([m('eg_ushabti', { atk: 1, hp: 50 }), h], [m('gr_hoplite', { atk: 1, hp: 50, kw: {} })], 1);
  ok(ev(r2, 'buf').some((b) => b.u === h.u && b.atk === CARD.eg_horus.atk + 2), 'Сокол Гора: союзник потерял Щит → +2/+2');
  const r3 = fight([m('eg_ushabti', { atk: 0, hp: 50 }), m('eg_uraeus', { atk: 0, hp: 50 })], [m('gr_hoplite', { atk: 1, hp: 2, kw: {} })], 1);
  eq(r3.w, 0, 'Урей: союзник потерял Щит → 2 урона врагу');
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
  ok(ev(r2, 'kw').some((e) => e.k === 'shield' && e.v === 1), 'Валькирия: Посмертие даёт Щит');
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
  ok(ev(r, 'sum').some((s) => s.reborn && s.m.kw.shield), 'Бенну: возрождается со Щитом');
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
  const G = newGame({ seed, players: NAMES8(), tribes: E.TRIBE_IDS.slice() });
  const P = G.players[0];
  act(G, 0, { t: 'hero', id: P.heroOpts[0] });
  return { G, P };
}
// всё, что взято из пула, — на руках, на столах, в витринах и Раскопках (золотое — три копии, слитые — внутри)
const poolTotal = (G) => {
  let n = 0;
  for (const id of POOL_IDS) n += G.pool[id] || 0;
  const cnt = (x) => (CARD[x.id].token ? 0 : x.g ? 3 : 1);
  for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop, p.disc || [])) {
    if (x.sp) continue;
    n += cnt(x);
    for (const y of x.mg || []) n += cnt(y);
  }
  return n;
};
// в пуле партии — только пять её фракций и нейтральные
const pool0 = (G) => POOL_IDS.filter((id) => E.inV(G, CARD[id]) && (CARD[id].tribe === 'ne' || G.tribes.includes(CARD[id].tribe))).reduce((s, id) => s + RULES.copies[CARD[id].tier], 0);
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
  for (let i = 0; i < 3; i++) { for (const x of P.shop) G.pool[x.id]++; P.shop = [E.mkMinion(G, 'gr_hoplite', 0)]; G.pool.gr_hoplite--; act(G, 0, { t: 'buy', u: P.shop[0].u }); }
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
  put('gr_hoplite');
  eq([n.atk, n.hp], [CARD.gr_nymph.atk + 1, CARD.gr_nymph.hp + 1], 'Нимфа: после розыгрыша существа Рыцарей +1/+1');
  const a = put('gr_athlete');
  eq([a.atk, a.hp], [CARD.gr_athlete.atk + 2, CARD.gr_athlete.hp + 2], 'Атлет: +1/+1 за каждое другое существо Рыцарей (2)');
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
  ok(ho.atk === CARD.gr_hoplite.atk + 2 && ho.hp === CARD.gr_hoplite.hp + 2, 'Муза: другое существо Рыцарей +2/+2');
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
  eq(P.gold - g0, 4, 'Анубис: каждая продажа приносит ещё 1 золотой');
  P.hero = 'odin'; P.freeRef = 1; P.gold = 1;
  ok(act(G, 0, { t: 'roll' }).ok && P.gold === 1, 'Один: первое обновление бесплатно');
  ok(act(G, 0, { t: 'roll' }).ok && P.gold === 0, 'Один: второе — за 1');
}
{
  const { G, P } = solo(19);
  P.gold = 10; P.board = [E.mkMinion(G, 'gr_hoplite', 0)]; G.pool.gr_hoplite--;
  P.hero = 'ra'; act(G, 0, { t: 'power' });
  ok(P.board[0].kw.shield && P.gold === 8, 'Ра: Щит за 2 золотых');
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
  eq(poolTotal(G), pool0(G), 'Пул после сил героев сходится');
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
  ok(P.board.filter((x) => x.kw.shield).length === 1, 'Жрец Ра: Щит союзнику');
  const ph = E.mkMinion(G, 'eg_sphinx', 0); G.pool.eg_sphinx--; P.hand.push(ph); act(G, 0, { t: 'play', u: ph.u });
  ok(pr.atk === 5 && pr.kw.taunt, 'Наставник ордена: существо Ордена +3/+3 и Провокация');
  const ti = E.mkMinion(G, 'gr_titan', 0); G.pool.gr_titan--; P.hand.push(ti); act(G, 0, { t: 'play', u: ti.u });
  ok(pr.atk === 7, 'Титан: другие существа +2/+2');
  P.board = P.board.slice(0, 6);
  for (const x of P.board) x.flag = 1;
  ok(poolTotal(G) <= pool0(G), 'Пул не растёт');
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

console.log('Новые фракции и механики:');
// --- бой: призыв ---
{
  const k = m('jp_kappa'), t = m('jp_tanuki');
  const r = fight([k, t], [m('gr_hoplite', { atk: 0, hp: 99, kw: {} })], 3);
  ok(ev(r, 'sum').some((e) => e.m.id === 'tk_hito'), 'Каппа: в начале боя призывает Скелет');
  ok(ev(r, 'buf').some((e) => e.u === t.u && e.atk === 4 && e.hp === 4), 'Тануки: растёт, когда призывают существо');
}
{
  const k = m('jp_kappa'), tg = m('jp_tengu'), rj = m('jp_raiju'), kr = m('jp_kirin');
  const foe = m('gr_hoplite', { atk: 0, hp: 99, kw: {} });
  const r = fight([k, tg, rj, kr], [foe], 4);
  const tok = ev(r, 'sum').find((e) => e.m.id === 'tk_hito');
  ok(tok && ev(r, 'buf').some((e) => e.u === tok.m.u && e.atk >= 3), 'Тэнгу: призванное существо получает +2/+2');
  ok(ev(r, 'zap').some((e) => e.f === rj.u && e.t === foe.u), 'Райдзю: призыв — 3 урона противнику');
  ok(ev(r, 'buf').some((e) => e.u === k.u && e.atk === CARD.jp_kappa.atk + 1), 'Кирин: призыв — ваши существа +1/+1');
}
{
  const t = m('jp_tanuki');
  const r = fight([m('eg_scarab'), t], [m('gr_hoplite', { atk: 9, hp: 99, kw: {} })], 5);
  ok(!ev(r, 'buf').some((e) => e.u === t.u), 'Возрождение — не призыв: Тануки не растёт');
}
{
  const r1 = fight([m('jp_nekomata', { atk: 1, hp: 1 })], [m('gr_hoplite', { atk: 5, hp: 99, kw: {} })], 6);
  eq(ev(r1, 'sum').filter((e) => e.m.id === 'tk_hito').length, 2, 'Нэкомата: Посмертие — два Скелета');
  const r2 = fight([m('jp_nue', { atk: 1, hp: 1 })], [m('gr_hoplite', { atk: 5, hp: 99, kw: {} })], 6);
  eq(ev(r2, 'sum').filter((e) => e.m.id === 'tk_hito').length, 3, 'Нуэ: Посмертие — три Скелета');
  const r3 = fight([m('jp_orochi', { atk: 1, hp: 1 })], [m('gr_hoplite', { atk: 5, hp: 99, kw: {} })], 6);
  eq(ev(r3, 'sum').filter((e) => e.m.id === 'tk_orochi').length, 3, 'Ороти: Посмертие — три Головы');
  const r5 = fight([m('jp_kitsune', { hp: 20 })], [m('gr_hoplite', { atk: 1, hp: 99, kw: {} })], 6);
  ok(ev(r5, 'sum').some((e) => e.m.id === 'tk_hito'), 'Кицунэ: получив урон, призывает Скелет');
}
// --- бой: Ковен, нейтральные, герои ---
{
  const l = m('eg_ushabti', { atk: 4, hp: 5 }), x = m('az_xolotl');
  const r = fight([l, x], [m('gr_hoplite', { atk: 0, hp: 99, kw: {} })], 7);
  ok(ev(r, 'die').some((e) => e.u === l.u), 'Шолотль: уничтожает существо слева (Щит не спасает)');
  ok(ev(r, 'buf').some((e) => e.u === x.u && e.atk === 8 && e.hp === 9), 'Шолотль: получает его атаку и здоровье');
  const d = m('no_draugr'), x2 = m('az_xolotl');
  const r2 = fight([d, x2], [m('gr_hoplite', { atk: 0, hp: 99, kw: {} })], 7);
  ok(ev(r2, 'sum').some((e) => e.m.id === 'tk_skel'), 'Шолотль: Посмертие уничтоженного срабатывает');
  const a = m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), b = m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), tz = m('az_tezcat');
  const r3 = fight([a, tz, b], [m('gr_hoplite', { atk: 0, hp: 99, kw: {} })], 7);
  ok(ev(r3, 'die').some((e) => e.u === a.u) && ev(r3, 'buf').some((e) => e.u === b.u && e.atk === 3), 'Тескатлипока: уничтожает левого, остальные +2/+2');
}
{
  const foes = [m('gr_hoplite', { atk: 1, hp: 3, kw: {} }), m('eg_ushabti', { atk: 1, hp: 2 })];
  const r = fight([m('gr_hoplite', { atk: 0, hp: 9, kw: {} })], foes, 8, 1, 1, 'susanoo');
  ok(ev(r, 'hit').some((e) => e.u === foes[0].u && e.d === 1) && ev(r, 'kw').some((e) => e.u === foes[1].u && e.k === 'shield' && e.v === 0), 'Сусаноо: 1 урон всем существам противника');
  const me = m('gr_hoplite', { atk: 1, hp: 1, kw: {} });
  const r2 = fight([me, m('gr_hoplite', { atk: 1, hp: 1, kw: {} })], [m('gr_hoplite', { atk: 1, hp: 99, kw: {} })], 8, 4, 1, 'izanami');
  const iz = ev(r2, 'sum').filter((e) => e.m.id === 'tk_hito');
  ok(iz.length === 1 && ev(r2, 'buf').some((e) => e.u === iz[0].m.u && e.atk === 4 && e.hp === 4), 'Идзанами: первое погибшее — Скелет 4/4 при таверне 4 (один раз)');
}
{
  const t = m('gr_hoplite', { atk: 1, hp: 99, kw: {} });
  const r = fight([m('ne_manticore'), t], [m('gr_hoplite', { atk: 0, hp: 99, kw: {} })], 9);
  ok(ev(r, 'kw').some((e) => e.k === 'poison' && e.v === 1), 'Мантикора: в начале боя Яд союзнику');
  const r2 = fight([m('ne_kraken')], [m('gr_hoplite', { atk: 0, hp: 99, kw: {} })], 9);
  eq(ev(r2, 'zap').length, 2, 'Кракен: два удара в начале боя');
  const r3 = fight([m('ne_dragon', { atk: 1, hp: 1 })], [m('gr_hoplite', { atk: 3, hp: 99, kw: {} }), m('gr_hoplite', { atk: 3, hp: 99, kw: {} })], 9);
  ok(ev(r3, 'hit').filter((e) => e.d === 2).length === 2, 'Дракон: Посмертие — 2 урона всем существам противника');
}
// --- таверна ---
function put(G, P, id, g, where) { const x = E.mkMinion(G, id, g); if (!CARD[id].token) G.pool[id] -= g ? 3 : 1; (where || P.board).push(x); return x; }
// партия правил версии 11: старые проверки карт идут на прежних картах (так проверяется и то, что сохранённые партии доигрываются)
function soloT(seed, hero, v) {
  const G = newGame({ seed, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), v: v || 11 });
  const P = G.players[0];
  act(G, 0, { t: 'hero', id: P.heroOpts[0] });
  if (hero) P.hero = hero;
  P.gold = 30; P.shop = P.shop.filter((x) => !x.sp);
  return { G, P };
}
{
  const G = newGame({ seed: 31, players: NAMES8() });
  ok(G.v === E.GAME_V && E.TRIBE_IDS.length === 12 && G.tribes.length === 5 && new Set(G.tribes).size === 5, 'Новая партия: пять фракций из двенадцати');
  ok(POOL_IDS.every((id) => ((CARD[id].tribe !== 'ne' && !G.tribes.includes(CARD[id].tribe)) || !E.inV(G, CARD[id]) ? !(id in G.pool) : G.pool[id] > 0)), 'Пул: только пять фракций партии и нейтральные (карты своей версии правил)');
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
  ok(tok && tok.atk === 3 && tn.atk === 4 && tg.atk === 4, 'Таверна: Тэнгу усиливает Скелет (+2/+2), Тануки растёт');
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
  const low = put(G, P, 'gr_hoplite', 0);
  const eagle = put(G, P, 'az_eagle', 0);
  const nov = put(G, P, 'az_novice', 0, P.hand);
  const before = E.poolReturn ? 0 : 0;
  act(G, 0, { t: 'play', u: nov.u, at: 1 });
  ok(!P.board.includes(low) && nov.atk === 2 + low.atk && nov.hp === 3 + low.hp, 'Послушник: жертва слева, получает её атаку и здоровье');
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
  P.board = [];
  const ah = put(G, P, 'az_ahuizotl', 0), a = put(G, P, 'gr_hoplite', 0), mi = put(G, P, 'az_mictlan', 0);
  const s0 = a.atk + mi.atk;
  act(G, 0, { t: 'sell', u: ah.u });
  ok(a.atk + mi.atk === s0 + 2 + 2 + 2, 'Ауисотль: Жертва +2/+2, с Миктлантекутли — дважды; Тлалок +2/+1');
  const po = put(G, P, 'az_pochteca', 0);
  act(G, 0, { t: 'sell', u: po.u });
  eq(P.bank, 4, 'Почтека с Миктлантекутли: +4 золотых на следующий ход');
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
  const h = put(G, P, 'gr_hoplite', 0);
  for (const id of ['gr_satyr', 'no_draugr', 'eg_scarab', 'sl_domovoy', 'jp_kodama', 'az_eagle']) put(G, P, id, 0);
  const ta = put(G, P, 'gr_talos', 0, P.hand);
  ok(act(G, 0, { t: 'play', u: ta.u, onto: h.u }).ok, 'Слияние: можно и при полном столе');
  ok(h.atk === 2 + 3 && h.hp === 3 + 4 && h.kw.shield && P.board.length === 7 && !P.hand.includes(ta), 'Талос: отдаёт атаку, здоровье и Щит');
  const ei = put(G, P, 'no_einherjar', 1, P.hand);
  act(G, 0, { t: 'play', u: ei.u, onto: h.u });
  ok(h.dr.filter((x) => x === 'skel').length === 2, 'Золотой Эйнхерий: Посмертие переходит дважды');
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
  for (let i = 0; i < 3; i++) put(G, P, 'tk_inu', 0);
  for (let i = 0; i < RULES.maxHand; i++) put(G, P, 'gr_satyr', 1, P.hand);
  act(G, 0, { t: 'freeze' });
  ok(P.board.some((x) => x.id === 'tk_inu' && x.g) && P.hand.length === RULES.maxHand, 'Рука полна — золотой жетон встаёт на стол');
}
{
  // старая партия (версия 1) — жетоны в тройку не собираются
  const { G, P } = soloT(38);
  G.v = 1; P.board = []; P.hand = [];
  for (let i = 0; i < 3; i++) put(G, P, 'tk_skel', 0);
  act(G, 0, { t: 'freeze' });
  eq(P.board.filter((x) => x.id === 'tk_skel' && !x.g).length, 3, 'Старая партия: жетоны в тройку не собираются');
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
  const mi = put(G, P, 'no_mimir', 0, P.hand);
  act(G, 0, { t: 'play', u: mi.u });
  ok(P.disc && P.disc.every((x) => CARD[x.id].fx.dr), 'Мимир: существа с Посмертием');
  act(G, 0, { t: 'pick', u: P.disc[0].u });
  eq(poolTotal(G), pool0(G), 'Раскопки: пул сходится');
}
{
  const { G, P } = soloT(37);
  P.board = [put(G, P, 'gr_hoplite', 0)]; P.tier = 5;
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
  { const Gv = soloT(39).G, Pv = Gv.players[0]; Gv.v = 4; Pv.board = [put(Gv, Pv, 'gr_hoplite', 0)]; const x = { u: Gv.uid++, id: 'sp_coin', sp: 1 }; Pv.shop.push(x); act(Gv, 0, { t: 'buy', u: x.u }); ok(Pv.bank === 2 && !Pv.hand.some((y) => y.sp), 'Партия версии 4: заклинание действует сразу при покупке'); }
  const G2 = newGame({ seed: 38, players: NAMES8() });
  let spells = 0, rolls = 0;
  const P2 = G2.players[0]; act(G2, 0, { t: 'hero', id: P2.heroOpts[0] });
  for (let i = 0; i < 300; i++) { P2.gold = 5; act(G2, 0, { t: 'roll' }); rolls++; spells += P2.shop.filter((x) => x.sp).length; }
  eq(spells, rolls, `Правила версии 8: в витрине всегда одно заклинание (${spells} из ${rolls})`);
  const G7 = newGame({ seed: 38, players: NAMES8() }); G7.v = 7;
  let sp7 = 0, my7 = 0;
  const P7 = G7.players[0]; act(G7, 0, { t: 'hero', id: P7.heroOpts[0] }); P7.tier = 6;
  for (let i = 0; i < 300; i++) { P7.gold = 5; act(G7, 0, { t: 'roll' }); sp7 += P7.shop.filter((x) => x.sp).length; my7 += P7.shop.filter((x) => x.sp && E.SPELL[x.id].tr).length; }
  ok(sp7 > 300 * 0.2 && sp7 < 300 * 0.5 && my7 === 0, `Партия версии 7: заклинание примерно в трети обновлений, без заклинаний фракций (${sp7} из 300, фракций ${my7})`);
}
{
  // правила версии 6: покупок за ход не больше RULES.buys(ход) — существа и заклинания вместе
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
  { const Gv = soloT(42).G, Pv = Gv.players[0]; Gv.v = 5; Pv.gold = 99; let k = 0; for (let j = 0; j < 12; j++) { if (!Pv.shop.some((x) => !x.sp)) act(Gv, 0, { t: 'roll' }); const m = Pv.shop.find((x) => !x.sp); if (act(Gv, 0, { t: 'buy', u: m.u }).ok) k++; Pv.hand = []; } eq(k, 12, 'Партия версии 5: покупки не ограничены'); }
}
{
  // Котёл + Фонарщик + Верховный друид: «В конце хода» дважды, каждое заклинание ещё раз — 4 срабатывания, и экран видит все 4
  const { G, P } = soloT(43, 'athena');
  P.tier = 6; P.board = []; P.hand = [];
  for (const id of ['ce_cauldron', 'ne_dusk', 'ce_archdruid', 'gr_hoplite']) put(G, P, id, 0);
  let n = 0; const orig = {};
  for (const s of E.SPELL_LIST) { orig[s.id] = s.cast; s.cast = function (R, t) { if (R.P === P) n++; return orig[s.id].call(this, R, t); }; }
  act(G, 0, { t: 'ready' }); E.resolveRound(G);
  for (const s of E.SPELL_LIST) s.cast = orig[s.id];
  const shown = P.eot ? P.eot.log.filter((x) => x.k === 'spell').length : 0;
  ok(n >= 4, `Котёл + Фонарщик + Верховный друид: заклинание срабатывает 4 раза (${n})`);
  eq(shown, n, 'Каждое срабатывание заклинания — в журнале «В конце хода» (показывается на экране)');
}
{
  const { G, P } = soloT(39, 'hermes');
  P.board = []; P.hand = [];
  act(G, 0, { t: 'roll' });
  eq(P.shop.filter((x) => !x.sp).length, RULES.shopSize[P.tier] + 1, 'Гермес: в витрине на одно существо больше');
  G.v = 3; act(G, 0, { t: 'roll' });
  eq(P.shop.filter((x) => x.sp).length, 1, 'Партия версии 3: у Гермеса всегда есть заклинание');
  G.v = E.GAME_V;
  P.shop = P.shop.filter((x) => !x.sp);
  const me = put(G, P, 'ne_merchant', 0, P.hand);
  act(G, 0, { t: 'play', u: me.u });
  eq(E.buyCost(P), 2, 'Торговец: следующая покупка дешевле на 1');
  act(G, 0, { t: 'roll' });
  const g1 = P.gold; act(G, 0, { t: 'buy', u: P.shop[0].u });
  ok(g1 - P.gold === 2 && E.buyCost(P) === 3, 'Скидка — на одну покупку');
}
{
  const { G, P } = soloT(40, 'sadko');
  P.board = []; P.hand = [];
  put(G, P, 'sl_emelya', 0); put(G, P, 'ne_seeker', 0); put(G, P, 'eg_khepri', 0); put(G, P, 'gr_midas', 0);
  const egg = put(G, P, 'ne_egg', 0, P.hand);
  put(G, P, 'no_dwarf', 0); const dg = put(G, P, 'no_draugr', 0), dg0 = dg.atk;
  P.gold = 5;
  for (const p of G.players) p.ready = true;
  resolveRound(G);
  ok(egg.atk === 3 && egg.hp === 6, 'Драконье яйцо (+2/+2) и Северный кузнец (+1/+1): в руке растёт в конце хода');
  eq(dg.atk, dg0 + 1, 'Цверг-кузнец: существа с Посмертием на столе +1/+1');
  eq(P.gold, RULES.goldAt(G.round) + RULES.bankMax + 1 + 1, 'Садко: остаток до ' + RULES.bankMax + ' переходит; Мидас: +1; Лесной меняла: +1');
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
  P.hero = 'tonatiuh'; P.used = false;
  const l = P.board[0], rt = put(G, P, 'gr_hoplite', 0), ra = rt.atk + l.atk, rh = rt.hp + l.hp;
  act(G, 0, { t: 'power' });
  ok(!P.board.includes(l) && rt.atk === ra && rt.hp === rh, 'Тонатиу: крайний левый — в жертву, крайний правый получает его атаку и здоровье');
  P.hero = 'xochiquetzal'; P.used = false; const g1 = P.gold;
  act(G, 0, { t: 'power' });
  ok(!P.board.length && P.gold === g1 + 4, 'Шочикецаль: жертва крайнего левого — +4 золотых');
  eq(poolTotal(G), pool0(G), 'Силы новых героев: пул сходится');
}
{
  const { G, P } = soloT(42);
  P.board = [];
  const a = put(G, P, 'eg_ushabti', 0), b = put(G, P, 'gr_hoplite', 0);
  const al = put(G, P, 'ne_alch', 0, P.hand);
  act(G, 0, { t: 'play', u: al.u, at: 1 });
  ok(a.kw.taunt && a.kw.shield && b.kw.shield && b.kw.taunt && a.atk === 3, 'Алхимик: соседи получают свойства друг друга и +1/+1');
  const ob = put(G, P, 'az_obsidian', 0);
  act(G, 0, { t: 'sell', u: ob.u });
  ok(P.board.some((x) => x.kw.poison), 'Обсидиановый змей: Жертва — Яд другому существу');
}
{
  // старая партия (до обновления) продолжается: без заклинаний в витрине и без новых существ
  const G = newGame({ seed: 43, players: NAMES8(), tribes: ['gr', 'no', 'eg', 'sl'] });
  G.v = 1; delete G.tribes;
  for (const id of Object.keys(G.pool)) if (!['gr', 'no', 'eg', 'sl'].includes(CARD[id].tribe)) delete G.pool[id];
  const P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] });
  let sp = 0, fresh = 0;
  for (let i = 0; i < 100; i++) { P.gold = 5; act(G, 0, { t: 'roll' }); sp += P.shop.filter((x) => x.sp).length; fresh += P.shop.filter((x) => !['gr', 'no', 'eg', 'sl'].includes(CARD[x.id].tribe)).length; }
  eq([sp, fresh], [0, 0], 'Партия прежней версии: без заклинаний и новых существ');
  ok(viewFor(G, 0).tribes.length === 4, 'Партия прежней версии: в ней четыре фракции');
}
// ===== правила версии 3 (15.12.2026) =====
{
  const sideR = (board, tier) => ({ board, tier: tier || 1, hero: null, rep: true });
  // золотая змея: получив урон, призывает две обычные Головы, а не одну золотую
  const r = runCombat(sideR([m('gr_hydra', { g: 1, hp: 99, atk: 1 })]), sideR([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), 1);
  const heads = ev(r, 'sum').filter((x) => x.m.id === 'tk_head');
  ok(heads.length >= 2 && heads.every((x) => !x.m.g && x.m.atk === 3), 'Золотое (правила 3): Ополченец призывается ещё раз — две обычные 3/3');
  // по старым правилам — одна золотая
  const r0 = runCombat(side([m('gr_hydra', { g: 1, hp: 99, atk: 1 })]), side([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), 1);
  ok(ev(r0, 'sum').some((x) => x.m.id === 'tk_head' && x.m.g), 'Старая партия: золотая змея призывает золотую Голову');
  // золотой громовой зверь: 3 урона ещё раз (два удара по 3), а не 6
  const rr = runCombat(sideR([m('jp_raiju', { g: 1, hp: 99 }), m('jp_kappa', { hp: 99 })]), sideR([m('gr_hoplite', { atk: 0, hp: 99, kw: {} })]), 2);
  const zaps = ev(rr, 'hit').filter((x) => x.d === 3).length, six = ev(rr, 'hit').filter((x) => x.d === 6).length;
  ok(zaps >= 2 && six === 0, 'Золотой громовой зверь: 3 урона, срабатывает ещё раз');
  eq(cardText('jp_raiju', true).includes('3 урона') && cardText('jp_raiju', true).includes('ещё раз'), true, 'Текст золотого: те же числа и «срабатывает ещё раз»');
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
  const kol = put(G, P, 'sl_kolobok', 0); put(G, P, 'ne_dusk', 0);
  const a0 = kol.atk;
  act(G, 0, { t: 'ready' }); E.resolveRound(G);
  eq(kol.atk - a0, 2, 'Вечерний фонарщик: «В конце хода» Колобка срабатывает ещё раз (+2)');
  ok(CARD.gr_bard.tribe === 'ne' && CARD.no_norns.tribe === 'ne', 'Глашатай и Пряхи судьбы — нейтральные');
}
{
  // олимпийский наставник и вестник Вальгаллы
  const { G, P } = soloT(45);
  P.board = []; P.hand = [];
  const c = put(G, P, 'gr_coach', 0), h = put(G, P, 'gr_hoplite', 0);
  const sat = put(G, P, 'gr_satyr', 0, P.hand);
  const h0 = h.atk;
  act(G, 0, { t: 'play', u: sat.u });
  ok(h.atk >= h0 + 1 && c.atk >= CARD.gr_coach.atk + 1, 'Коронаийский наставник: после Клича существа Рыцарей +1/+1');
  const r = fight([m('no_herald', { hp: 99, atk: 0 }), m('no_draugr', { atk: 0, hp: 1 })], [m('gr_hoplite', { atk: 1, hp: 99, kw: {} })], 3);
  ok(ev(r, 'buf').some((b) => b.atk === 1 && b.hp === 100), 'Вестник Вальгаллы: погибло существо с Посмертием — ваши +1/+1');
}


// ---------- карты «ещё раз» складываются (правила версии 4) ----------
console.log('Герои, чья сила держится на своей фракции, — только с ней:');
{
  // сила говорит о механике фракции — у героя должна быть пометка needs этой фракции
  const MECH = [[/Самоцвет|Каменн/, 'cn'], [/Прилив/, 'po'], [/Оборот|перевопло/i, 'in']];
  const miss = [];
  for (const h of E.HERO_LIST) {
    const txt = [h.power, h.power2].filter(Boolean).map((p) => p.text).join(' ');
    for (const [re, tr] of MECH) if (re.test(txt) && h.needs !== tr) miss.push(`${h.name} (${tr})`);
  }
  ok(!miss.length, `У героев с Самоцветом, Приливом, Перевоплощением в силе есть пометка needs ${miss.join(', ')}`);
  ok(HERO.maui.needs === 'po', 'Рыжебород («Попутный ветер» — Прилив) — только с Пиратами');
  for (const [tr, v] of [['cn', 0], ['po', 0], ['in', 11], ['cn', 11]]) {
    let without = 0, bad = 0, withT = 0, seen = 0;
    for (let sd = 1; sd <= 300; sd++) {
      const G = newGame({ seed: sd, players: NAMES8(), v });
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
  // золотой Змей тьмы снимает и Возрождение (версия 3 и новее)
  const st = (board) => ({ board, tier: 1, hero: null, rep: true, stack: true });
  const res = runCombat(st([m('eg_apep', { g: 1, atk: 14, hp: 16 })]), st([m('eg_scarab')]), 1);
  eq(ev(res, 'sum').filter((x) => x.reborn).length, 0, 'Золотой Змей тьмы: Священный жук не возрождается');
  ok(cardText('eg_apep', true).indexOf('Возрождение') >= 0, 'Золотой Змей тьмы: в тексте — и Возрождение');
}
{
  // золотой Банный дух: 2 обновления и 2 золотых
  const { G, P } = soloT(72);
  P.board = []; P.hand = [];
  const b = put(G, P, 'sl_bannik', 1, P.hand);
  const g0 = P.gold;
  act(G, 0, { t: 'play', u: b.u });
  eq(P.gold - g0, 2, 'Золотой Банный дух: +1 золотой за каждое срабатывание (2)');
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
  // Гном-кузнец усиливает и себя, если у него есть Посмертие
  const { G, P } = soloT(74);
  P.board = []; P.hand = [];
  const d = put(G, P, 'no_dwarf', 0); d.dr = ['skel'];
  const a0 = d.atk;
  act(G, 0, { t: 'ready' }); E.resolveRound(G);
  eq(d.atk - a0, 1, 'Гном-кузнец с Посмертием: +1/+1 и себе');
}
{
  // Странствующие барды складываются
  const { G, P } = soloT(75);
  P.board = []; put(G, P, 'ce_bard', 0); put(G, P, 'ce_bard', 0);
  eq(E.buyCost(P, { id: 'sp_relic', sp: 1 }, G), CARD.sp_relic.cost - 2, 'Два барда: заклинания на 2 дешевле');
  G.v = 3;
  eq(E.buyCost(P, { id: 'sp_relic', sp: 1 }, G), CARD.sp_relic.cost - 1, 'Партия версии 3: барды не складываются');
}
console.log('«Ещё раз» складываются:');
{
  // клич: сколько раз сработал Клич Козлоногого плясуна (+1/+1 другому) — по сумме атаки остальных
  const cry = (setup, opts) => {
    const { G, P } = soloT(61);
    if (opts && opts.v) G.v = opts.v;
    P.board = []; P.hand = []; P.perks = (opts && opts.perks) || [];
    const others = setup.map(([id, g]) => put(G, P, id, g));
    const a0 = others.reduce((t, x) => t + x.atk, 0);
    const sat = put(G, P, 'gr_satyr', (opts && opts.g) || 0, P.hand);
    act(G, 0, { t: 'play', u: sat.u });
    return others.reduce((t, x) => t + x.atk, 0) - a0;
  };
  eq(cry([['gr_bard', 0]]), 2, 'Глашатай: Клич срабатывает ещё раз (2)');
  eq(cry([['gr_bard', 0], ['gr_bard', 0]]), 3, 'Два Глашатая: Клич 1 + 2 = 3 раза');
  eq(cry([['gr_bard', 1], ['gr_bard', 1], ['gr_bard', 0], ['gr_bard', 0]]), 7, 'Два золотых и два обычных Глашатая: 1 + 2 + 2 + 1 + 1 = 7 раз');
  eq(cry([['gr_bard', 1]]), 3, 'Золотой Глашатай: «ещё 2 раза» — 3 раза');
  eq(cry([['gr_bard', 1], ['gr_bard', 0]]), 4, 'Золотой и обычный Глашатай: 1 + 2 + 1 = 4 раза');
  eq(cry([['gr_bard', 0], ['gr_bard', 0]], { g: 1 }), 4, 'Золотой Плясун и два Глашатая: 1 + 1 (золотое) + 2 = 4 раза');
  eq(cry([['gr_hoplite', 0]], { g: 1 }), 2, 'Золотой Плясун без Глашатаев: 2 раза');
  eq(cry([['gr_bard', 0]], { perks: ['g_cry'] }), 3, 'Дар «Лютня героев» и Глашатай: 1 + 1 + 1 = 3 раза');
  eq(cry([['gr_bard', 0], ['gr_bard', 0]], { v: 3 }), 2, 'Партия версии 3: два Глашатая не складываются (2 раза)');
}
{
  // «В конце хода»: Колобок +1/+1 за каждое срабатывание
  const eot = (dusks, v) => {
    const { G, P } = soloT(62);
    if (v) G.v = v;
    P.board = []; P.hand = [];
    const kol = put(G, P, 'sl_kolobok', 0);
    for (const g of dusks) put(G, P, 'ne_dusk', g);
    const a0 = kol.atk;
    act(G, 0, { t: 'ready' }); E.resolveRound(G);
    return kol.atk - a0;
  };
  eq(eot([0, 0]), 3, 'Два Вечерних фонарщика: «В конце хода» 1 + 2 = 3 раза');
  eq(eot([1, 0]), 4, 'Золотой и обычный Фонарщик: 1 + 2 + 1 = 4 раза');
  eq(eot([0, 0], 3), 2, 'Партия версии 3: два Фонарщика не складываются');
}
{
  // «В начале хода»: Домовой даёт +1 золотой за срабатывание
  const sot = (dawns) => {
    const { G, P } = soloT(63);
    P.board = []; P.hand = []; P.perks = [];
    put(G, P, 'sl_domovoy', 0);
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
  put(G, P, 'gr_hoplite', 0); put(G, P, 'az_mictlan', 0); put(G, P, 'az_mictlan', 1);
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
  const st = (board, perk, stack) => ({ board, tier: 1, hero: null, rep: true, stack, perk });
  const skels = (a, perk, stack) => ev(runCombat(st(a, perk, stack), st([m('gr_hoplite', { atk: 9, hp: 999, kw: { taunt: 1 } })], null, stack), 1), 'sum').filter((x) => x.m.id === 'tk_skel').length;
  const nn = () => m('no_norns', { atk: 0, hp: 999 });
  eq(skels([m('no_draugr'), nn(), nn(), nn()], null, true), 4, 'Трое Прях: Посмертие Мертвеца-воина 1 + 3 = 4 раза');
  eq(skels([m('no_draugr'), nn(), nn(), nn()], null, false), 2, 'Партия версии 3: Пряхи не складываются');
  eq(skels([m('no_draugr', { g: 1 }), nn()], null, true), 3, 'Золотой Мертвец-воин и Пряхи: 1 + 1 + 1 = 3 раза');
  eq(skels([m('no_draugr'), m('no_norns', { atk: 0, hp: 999, g: 1 })], { sh: 0, a: 0, h: 0, dr: 1 }, true), 4, 'Золотые Пряхи и «Нить судьбы»: 1 + 2 + 1 = 4 раза');
}

// ---------- Маги, Гномы, Гильдия, Драконы ----------
console.log('Маги, Гномы, Гильдия, Драконы:');
{
  for (const t of ['ce', 'cn', 'me', 'pe']) {
    const cs = E.CARD_LIST.filter((c) => OLD(c) && c.tribe === t && !c.token && c.tier <= 6);
    const tiers = [1, 2, 3, 4, 5, 6].map((k) => cs.filter((c) => c.tier === k).length);
    ok(cs.length === 17 && tiers.every((k) => k >= 2), `${E.TRIBES[t].name}: 15 + 2 (версия 7) существ, на каждом уровне хотя бы два (${tiers})`);
    ok(E.HERO_LIST.filter((h) => OLD(h) && h.tribe === t).length === 2, `${E.TRIBES[t].name}: два героя`);
  }
  // Самоцвет
  let { G, P } = soloT(901);
  P.board = []; P.hand = [];
  const a = put(G, P, 'gr_hoplite', 0);
  const lion = put(G, P, 'cn_lion', 0, P.hand);
  act(G, 0, { t: 'play', u: lion.u });
  eq([lion.atk, lion.hp], [CARD.cn_lion.atk + 1, CARD.cn_lion.hp + 1], 'Танцующий лев: Самоцвет 1/1 себе');
  const king = put(G, P, 'cn_king', 0, P.hand);
  act(G, 0, { t: 'play', u: king.u });
  eq([P.jade.a, P.jade.h], [2, 2], 'Царь обезьян: Самоцвет навсегда 2/2');
  const l2 = put(G, P, 'cn_lion', 0, P.hand);
  act(G, 0, { t: 'play', u: l2.u });
  eq([l2.atk, l2.hp], [CARD.cn_lion.atk + 2, CARD.cn_lion.hp + 2], 'После Царя обезьян Самоцвет даёт +2/+2');
  const gk = put(G, P, 'cn_king', 1, P.hand);
  act(G, 0, { t: 'play', u: gk.u });
  eq([P.jade.a, P.jade.h], [4, 4], 'Золотой Царь обезьян: Самоцвет растёт ещё раз (+1/+1 дважды)');
  const r = fight([m('cn_nian', { atk: 1, hp: 1 }), m('gr_hoplite', { atk: 0, hp: 50 })], [m('gr_hoplite', { atk: 5, hp: 99, kw: {} })], 2);
  ok(ev(r, 'buf').some((b) => b.atk === 3), 'Новогодний зверь в бою: три Самоцвета 1/1 по умолчанию');
  const sideJ = (b, j) => ({ board: b, tier: 1, hero: null, rep: true, jade: j });
  const r2 = runCombat(sideJ([m('cn_nian', { atk: 1, hp: 1 }), m('gr_hoplite', { atk: 0, hp: 50 })], { a: 2, h: 3 }), sideJ([m('gr_hoplite', { atk: 5, hp: 99, kw: {} })], { a: 1, h: 1 }), 2);
  ok(ev(r2, 'buf').some((b) => b.atk === 6), 'Новогодний зверь в бою: по силе Самоцвета стороны (2/3 × 3)');
}
{
  // Гильдия: витрина навсегда
  const { G, P } = soloT(902);
  P.board = []; P.hand = [];
  const before = P.shop.map((x) => x.atk + x.hp);
  const gate = put(G, P, 'me_gate', 0, P.hand);
  act(G, 0, { t: 'play', u: gate.u });
  ok(P.shop.every((x, i) => x.atk + x.hp === before[i] + 4), 'Змей ворот: витрина +2/+2 сразу');
  act(G, 0, { t: 'roll' });
  ok(P.shop.filter((x) => !x.sp).every((x) => x.atk === CARD[x.id].atk + 2 && x.hp === CARD[x.id].hp + 2), 'Змей ворот: и новые существа витрины +2/+2');
  const wild = put(G, P, 'me_wild', 0), bld = put(G, P, 'me_builder', 0);
  const w0 = wild.atk, buyU = P.shop.find((x) => !x.sp);
  act(G, 0, { t: 'buy', u: buyU.u });
  const got = P.hand.find((x) => x.u === buyU.u);
  ok(wild.atk === w0 + 1 && got && got.atk === CARD[got.id].atk + 4, 'Покупка: Степной дикарь +1/+1, Царь-строитель даёт купленному +2/+2');
  const storm = put(G, P, 'me_storm', 0), s0 = storm.atk;
  act(G, 0, { t: 'roll' });
  ok(storm.atk === s0 + 1, 'Птица-буря: после обновления +1/+1');
  eq(poolTotal(G), pool0(G), 'Гильдия: пул сходится');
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
  P.shop.push(E.mkMinion(G, 'gr_hoplite', 0)); G.pool.gr_hoplite--;
  P.shop = P.shop.filter((x) => x.id === 'gr_hoplite').slice(0, 1).concat(P.shop.filter((x) => x.sp));
  for (const x of P.shop) if (!x.sp) x.kw = { taunt: 1, shield: 1 };
  const imp = put(G, P, 'pe_imp', 0, P.hand);
  act(G, 0, { t: 'play', u: imp.u });
  ok(imp.kw.taunt && imp.kw.shield, 'Белый дэв: поглотивший получает свойства поглощённого');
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
  let { G, P } = soloT(905, 'jadeemperor');
  P.used = false; act(G, 0, { t: 'power' });
  eq([P.jade.a, P.jade.h], [2, 2], 'Самоцветный император: Самоцвет +1/+1');
  ({ G, P } = soloT(906, 'gilgamesh'));
  const s0 = P.shop.filter((x) => !x.sp).map((x) => x.atk);
  P.used = false; act(G, 0, { t: 'power' });
  ok(P.shop.filter((x) => !x.sp).every((x, i) => x.atk === s0[i] + 2), 'Гильгамеш: витрина +2/+2');
  ({ G, P } = soloT(907, 'rostam'));
  P.board = []; put(G, P, 'gr_hoplite', 0);
  const n0 = P.shop.length; P.used = false; act(G, 0, { t: 'power' });
  ok(P.shop.length === n0 - 1 && P.board[0].atk > CARD.gr_hoplite.atk, 'Рустам: существо поглотило существо из витрины');
  eq(poolTotal(G), pool0(G), 'Рустам: пул сходится');
  ({ G, P } = soloT(908, 'scheherazade'));
  const k0 = P.shop.filter((x) => !x.sp).length; P.used = false; act(G, 0, { t: 'power' });
  ok(P.shop.filter((x) => !x.sp).length === k0 + 1, 'Шахерезада: в витрине на одно существо больше');
  eq(poolTotal(G), pool0(G), 'Шахерезада: пул сходится');
  ({ G, P } = soloT(909, 'enki'));
  const bu = P.shop.find((x) => !x.sp); act(G, 0, { t: 'buy', u: bu.u });
  ok(bu.atk === CARD[bu.id].atk && bu.hp === CARD[bu.id].hp + 2, 'Энки: первое купленное за ход +0/+2');
  const bu2 = P.shop.find((x) => !x.sp); act(G, 0, { t: 'buy', u: bu2.u });
  ok(bu2.hp === CARD[bu2.id].hp, 'Энки: второе — без прибавки');
  ({ G, P } = soloT(910, 'morrigan'));
  P.used = false; act(G, 0, { t: 'power' });
  ok(P.shop.some((x) => x.sp), 'Морриган: заклинание в витрине');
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
  const x = put(G, P, 'gr_hoplite', 0);
  act(G, 0, { t: 'sell', u: x.u });
  eq(P.gold, g0 + RULES.sell + 1, 'Весы торговца: продажа +1');
  P.perks = ['p_up']; P.upDisc = 0; P.tier = 1;
  eq(upCost(P), RULES.upBase[2] - 2, 'Ключ от таверны: улучшение на 2 дешевле');
  P.perks = ['g_cry'];
  const h = put(G, P, 'gr_hoplite', 0);
  const sat = put(G, P, 'gr_satyr', 0, P.hand);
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
  const sideP = (b, pk) => ({ board: b, tier: 1, hero: null, rep: true, perk: pk });
  const r = runCombat(sideP([m('gr_hoplite', { kw: {} }), m('gr_hoplite', { kw: {} }), m('gr_hoplite', { kw: {} })], { sh: 2, a: 2, h: 1 }), sideP([m('gr_hoplite', { kw: {} })], null), 5);
  const init = ev(r, 'init')[0];
  const kws = ev(r, 'kw').filter((k) => k.k === 'shield' && k.v === 1);
  ok(ev(r, 'perk').length === 1 && kws.length === 2 && kws[0].u === init.b[0][0].u && kws[1].u === init.b[0][1].u, 'Небесный щит: Щит двум крайним левым');
  ok(ev(r, 'buf').filter((b) => b.atk === CARD.gr_hoplite.atk + 2).length === 3, 'Знамя войны: всем +2/+1 в начале боя');
  const rd = runCombat(sideP([m('no_draugr', { atk: 1, hp: 1 })], { dr: true }), sideP([m('gr_hoplite', { atk: 5, hp: 99, kw: {} })], null), 2);
  const rd0 = runCombat(sideP([m('no_draugr', { atk: 1, hp: 1 })], null), sideP([m('gr_hoplite', { atk: 5, hp: 99, kw: {} })], null), 2);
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
  // правила версии 9: средневековые знамения дают всем великий Дар
  for (const [id, pk] of [['o_tourney', 'g_war'], ['o_siege', 'g_shield'], ['o_ballad', 'g_cry'], ['o_souls', 'g_dr'], ['o_harvest', 'g_eot']]) {
    G = omen(id);
    ok(G.players.every((p) => perkN(p, pk) === 1), `${E.OMEN[id].name}: у всех Дар «${E.PERK[pk].name}»`);
  }
  G = omen('o_harvest');
  { const Q = G.players[0]; Q.board = [E.mkMinion(G, 'gr_hoplite', 0)]; const a0 = Q.board[0].atk, h0 = Q.board[0].hp; act(G, 0, { t: 'ready' }); resolveRound(G); const x = Q.board.find((y) => y.id === 'gr_hoplite'); ok(!x || (x.atk >= a0 + 1 && x.hp >= h0 + 1), 'Праздник урожая: +1/+1 в конце хода'); }
}
{
  // партии ботов со всеми модулями: ничего не ломается, по зерну повторяется
  let bad = 0, quests = 0, done = 0, boons = 0;
  const runOne = (seed) => {
    const G = newGame({ seed, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: 1 + (i % 3) })), mods: { q: 1, b: 1, o: 1 } });
    for (let guard = 0; G.phase === 'recruit' && guard < 80; guard++) {
      resolveRound(G);
      for (const p of G.players) if (p.gold < 0 || p.board.length > 7 || p.hand.length > 10 || (p.alive && p.choice && G.phase === 'recruit' && false)) bad++;
      if (poolTotal(G) !== pool0(G)) { bad++; break; }
    }
    if (G.phase !== 'over') bad++;
    return G;
  };
  for (let g = 0; g < 60; g++) {
    const G = runOne(4000 + g);
    for (const p of G.players) { if (p.quest) quests++; if (p.quest && p.quest.done) done++; boons += (p.perks || []).length; }
  }
  eq(bad, 0, '60 партий ботов со всеми модулями: без ошибок, пул сходится, партия заканчивается');
  const a = JSON.stringify(runOne(4100)), b = JSON.stringify(runOne(4100));
  ok(a === b, 'С модулями партия повторяется по зерну');
  console.log(`  Подвигов взято ${quests}, выполнено ${done} (${Math.round(100 * done / Math.max(1, quests))}%); Даров у игроков ${boons}`);
}

// каждое новое существо: выставить, продать, сыграть бой — без ошибок, пул сходится
{
  let bad = 0;
  const NEW = E.CARD_LIST.filter((c) => OLD(c) && !V7.has(c.id) && c.tier <= 6 && (!c.token && ['jp', 'az', 'ne', 'ce', 'cn', 'me', 'pe'].includes(c.tribe) || ['gr_oracle', 'gr_midas', 'gr_talos', 'no_einherjar', 'no_mimir', 'no_dwarf', 'eg_thoth', 'eg_canopic', 'eg_khepri', 'sl_skazitel', 'sl_emelya', 'sl_sivka', 'gr_coach', 'no_herald'].includes(c.id)));
  ok(NEW.length === 15 + 15 + 14 + 14 + 60, `Новых существ ${NEW.length} (Нежить 15, Ковен 15, нейтральные 14, старым 14, четыре новые фракции 60)`);
  for (const [i, c] of NEW.concat(E.CARD_LIST.filter((x) => V7.has(x.id) && !x.token)).entries()) {
    for (const g of [0, 1]) {
      try {
        const { G, P } = soloT(500 + i * 2 + g);
        P.board = []; P.hand = [];
        for (const id of ['gr_hoplite', 'tk_hito', 'eg_ushabti']) put(G, P, id, 0);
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
  eq(bad, 0, 'Каждое новое существо (и золотое, и версии 7): Клич, Слияние, бой, продажа — без ошибок, пул сходится');
}
{
  const txt = E.CARD_LIST.concat(E.SPELL_LIST).filter((c) => /\{\d+\}/.test(c.text || '') && !c.token);
  ok(E.CARD_LIST.every((c) => c.token || c.text !== undefined), 'У каждого существа есть текст (хотя бы пустой)');
  ok(txt.every((c) => !/\{\d+\}/.test(E.cardText(c.id, 1)) && !/\{\d+\}/.test(E.cardText(c.id, 0))), 'Числа в текстах подставляются');
  ok(E.HERO_LIST.filter(OLD).length === 32 && E.HERO_LIST.length === 38 && new Set(E.HERO_LIST.map((h) => h.id)).size === 38, '32 героя прежних правил, 38 всего (6 новых в версии 12)');
}

// ---------- правила версии 7 (17.12.2026) ----------
console.log('Правила версии 7: Шипы, Расщепление, Скрытность, Регенерация, Оборотни, Пираты, Реликвии, вторые силы:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null, rep: true, stack: true }, o || {});
  // Шипы: атакующий получает 2 урона за уровень таверны хозяина шипов
  {
    const a = m('gr_hoplite', { atk: 1, hp: 20, kw: {} });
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
    const r = runCombat(sd([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), sd([hid, m('gr_hoplite', { atk: 0, hp: 999, kw: {} })]), sdn);
    ok(ev(r, 'att').every((e) => e.t !== hid.u), 'Скрытность: существо, которое не атакует, никто не атакует (зерно ' + sdn + ')');
    if (sdn > 3) break;
  }
  {
    const hid = m('jp_kamaitachi', { atk: 1, hp: 30 });
    const r = runCombat(sd([hid]), sd([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), 2);
    const lost = ev(r, 'kw').find((e) => e.u === hid.u && e.k === 'stealth' && e.v === 0);
    const firstMine = ev(r, 'att').findIndex((e) => e.u === hid.u);
    ok(lost && firstMine >= 0, 'Скрытность пропадает после первой атаки');
    ok(ev(r, 'att').some((e) => e.t === hid.u), 'После атаки скрытое существо можно атаковать');
  }
  {
    const r = runCombat(sd([m('gr_hoplite', { atk: 2, hp: 99, kw: {} })]), sd([m('jp_kamaitachi', { atk: 0, hp: 4 })]), 3);
    eq(r.w, 0, 'Скрыты все — атакуют скрытых, бой не встаёт');
  }
  // Расщепление
  {
    const f = m('no_frost', { atk: 8, hp: 6 });
    const r = runCombat(sd([f]), sd([m('gr_hoplite', { atk: 6, hp: 99, kw: {} })]), 4);
    const sm = ev(r, 'sum').filter((e) => e.m.id === 'no_frost');
    ok(sm.length === 2 && sm.every((e) => e.m.atk === 4 && e.m.hp === 3 && e.m.nofx && !Object.keys(e.m.kw).length), 'Расщепление: две копии 4/3 без свойств');
    ok(ev(r, 'sum').filter((e) => e.m.id === 'no_frost').length === 2, 'Копии не расщепляются снова');
  }
  {
    // копия без эффектов: Посмертие не срабатывает
    const d = m('no_draugr', { atk: 2, hp: 2, kw: { split: 1 } });
    const r = runCombat(sd([d]), sd([m('gr_hoplite', { atk: 9, hp: 99, kw: {} })]), 5);
    eq(ev(r, 'sum').filter((e) => e.m.id === 'tk_skel').length, 1, 'Расщепление: Посмертие только у самого существа, у копий — нет');
  }
  {
    // копии — это призыв: Енот-оборотень растёт
    const t = m('jp_tanuki', { atk: 0, hp: 99 });
    const r = runCombat(sd([m('no_frost', { atk: 1, hp: 1 }), t]), sd([m('gr_hoplite', { atk: 5, hp: 99, kw: { taunt: 1 } })]), 6);
    ok(ev(r, 'buf').filter((e) => e.u === t.u).length >= 2, 'Копии Расщепления считаются призывом');
  }
  // Регенерация и лечение
  {
    const g = m('cn_crane', { atk: 1, hp: 10 });
    const r = runCombat(sd([g], { tier: 2 }), sd([m('gr_hoplite', { atk: 3, hp: 99, kw: {} })]), 7);
    const h = ev(r, 'heal').filter((e) => e.u === g.u);
    ok(h.length && h[0].n === 3 && h[0].hp === 10, 'Регенерация: восстанавливает до прежнего здоровья, не больше (таверна 2: до 4, нужно 3)');
  }
  {
    const x = m('gr_hoplite', { atk: 0, hp: 20, kw: {} });
    const r = runCombat(sd([m('no_eir', { atk: 1, hp: 1 }), x]), sd([m('gr_hoplite', { atk: 5, hp: 99, kw: {} }), m('gr_hoplite', { atk: 5, hp: 99, kw: {} })]), 8);
    const he = ev(r, 'heal').filter((e) => e.u === x.u);
    ok(ev(r, 'die').length === 0 || he.every((e) => e.hp <= 20), 'Лечение не поднимает здоровье выше начального');
  }
  {
    const s0 = m('ne_spring', { atk: 0, hp: 50 });
    const g = m('cn_crane', { atk: 1, hp: 10 });
    const r = runCombat(sd([g, s0], { tier: 6 }), sd([m('gr_hoplite', { atk: 3, hp: 99, kw: {} })]), 9);
    const h = ev(r, 'heal').find((e) => e.u === g.u);
    ok(h && ev(r, 'buf').some((e) => e.u === g.u && r.log.indexOf(e) > r.log.indexOf(h)), 'Дух источника: вылеченное существо получает +1/+1');
  }
  // Пираты: Прилив
  eq([1, 2, 3, 4, 5, 6, 7, 8, 9].map((rd) => E.tideAt(rd)), [1, 2, 3, 2, 1, 2, 3, 2, 1], 'Прилив по ходам: 1, 2, 3, 2, 1…');
  {
    const c = m('po_crab');
    const r = runCombat(sd([c], { tide: 3 }), sd([m('gr_hoplite', { atk: 0, hp: 5, kw: {} })]), 1);
    ok(ev(r, 'buf').some((e) => e.u === c.u && e.hp === 6), 'Береговой краб при Приливе 3: +3 к здоровью');
    const w = m('po_whale', { atk: 1, hp: 1 });
    const r2 = runCombat(sd([w], { tide: 2 }), sd([m('gr_hoplite', { atk: 9, hp: 99, kw: {} })]), 1);
    const wave = ev(r2, 'sum').find((e) => e.m.id === 'tk_wave');
    ok(wave && ev(r2, 'buf').some((e) => e.u === wave.m.u && e.atk === 6 && e.hp === 6), 'Кит при Приливе 2: Волна 6/6');
  }
  {
    // партия версии 9: Прилив общий по ходам, «ваш Прилив +1» ничего не делает
    const { G, P } = soloT(7001);
    G.v = 9; G.round = 3; P.board = []; P.hand = [];
    eq(E.tideFor(G, P), 3, 'Версия 9: Прилив общий (ход 3 — Прилив 3)');
    eq(E.recruitCtx(G, P, null).tideUp(2), 0, 'Версия 9: «Прилив +2» не меняет общий Прилив');
  }
  // Оборотни: Перевоплощение
  {
    const { G, P } = soloT(7002);
    P.board = []; P.hand = [];
    const f = put(G, P, 'in_matsya', 0); f.atk += 2; f.hp += 1;
    const v = put(G, P, 'in_vanara', 0);
    const p0 = poolTotal(G);
    for (const p of G.players) p.ready = true;
    E.resolveRound(G);
    const c = CARD[f.id];
    ok(c.tribe === 'in' && c.tier === 2 && f.atk === c.atk + 2 && f.hp === c.hp + 1, 'Перевоплощение: в начале хода — существо Оборотней уровня 2, усиления остаются');
    ok(v.atk >= CARD.in_vanara.atk + 1, 'Обезьяна-воин растёт после перевоплощения');
    ok(P.morphs >= 1 && P.morphAll >= 1, 'Перевоплощения считаются');
    eq(poolTotal(G), pool0(G), 'Пул сходится после перевоплощения');
    ok(p0 === poolTotal(G), 'Перевоплощение не создаёт карт из ничего');
  }
  {
    const { G, P } = soloT(7003);
    P.board = []; P.hand = [];
    const a = put(G, P, 'in_narasimha', 0);
    const x = put(G, P, 'in_apsara', 0, P.hand);
    act(G, 0, { t: 'play', u: x.u, at: 1 });
    ok(CARD[a.id].tier === 4 && CARD[a.id].tribe === 'in', 'Небесная танцовщица: существо Оборотней слева перевоплощается');
    const t6 = put(G, P, 'in_kalki', 0);
    const r = E.recruitCtx(G, P, 0);
    ok(r.morph(t6) === null && t6.id === 'in_kalki', 'Существо 6-го уровня не перевоплощается');
    ok(r.morph(put(G, P, 'gr_hoplite', 0)) === null, 'Существо не из Оборотней не перевоплощается');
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
    const x = put(G, P, 'gr_hoplite', 0);
    P.choice.opts[0] = 'r_sword';
    ok(act(G, 0, { t: 'choose', i: 0 }).ok && P.relq.length === 1, 'Выбранная реликвия ждёт, пока её наденут');
    ok(!act(G, 0, { t: 'relic', u: 12345 }).ok, 'Реликвию надевают только на своё существо на столе');
    ok(act(G, 0, { t: 'relic', u: x.u }).ok && x.atk === CARD.gr_hoplite.atk + 4 && x.hp === CARD.gr_hoplite.hp + 2 && x.rel.length === 1 && !P.relq.length, 'Меч героя: +4/+2');
    // золотое существо сохраняет реликвию
    put(G, P, 'gr_hoplite', 0, P.hand); put(G, P, 'gr_hoplite', 0, P.hand);
    E.checkTriple(G, P);
    const g = P.hand.concat(P.board).find((y) => y.g && y.id === 'gr_hoplite');
    ok(g && g.rel && g.rel[0].id === 'r_sword' && g.atk === 2 * CARD.gr_hoplite.atk + 4, 'Реликвия переходит в золотое существо вместе с прибавкой');
    // рог, кольцо, знамя
    P.board = []; P.hand = [];
    const h = put(G, P, 'gr_hoplite', 0); h.rel = [{ id: 'r_horn', lv: 2 }, { id: 'r_ring', lv: 1 }];
    for (const p of G.players) p.ready = true;
    const hp0 = h.hp;
    resolveRound(G);
    ok(h.hp === hp0 + 1, 'Кольцо роста: в конце хода +1/+1');
    ok(P.gold >= E.RULES.goldAt(G.round) + 2, 'Рог изобилия 2-й ступени: +2 золотых в начале хода');
    const a = m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), b = m('gr_hoplite', { atk: 1, hp: 1, kw: {} });
    const r = runCombat(sd([a, m('gr_hoplite', { atk: 0, hp: 9, kw: {}, rel: [{ id: 'r_banner', lv: 1 }] }), b]), sd([m('gr_hoplite', { atk: 0, hp: 9, kw: {} })]), 1);
    ok(ev(r, 'buf').filter((e) => (e.u === a.u || e.u === b.u) && e.atk === 2 && e.hp === 3).length === 2, 'Боевое знамя: соседи +1/+2 в начале боя');
    // ничего не выбрал и не надел — при «В бой» реликвия надевается сама
    const G2 = newGame({ seed: 7011, players: NAMES8(), tribes: E.TRIBE_IDS.slice(0, 5), mods: { r: 1 } });
    const P2 = G2.players[0];
    act(G2, 0, { t: 'hero', id: P2.heroOpts[0] });
    while (G2.round < 4) { for (const p of G2.players) p.ready = true; resolveRound(G2); }
    P2.board = []; put(G2, P2, 'gr_hoplite', 0);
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
        // герои версии 12 — в партии версии 12, с её Оборотнем и Гномом
        const { G: G3, P: P3 } = soloT(7100 + E.HERO_LIST.indexOf(hh) * 2 + pw, null, OLD(hh) ? 11 : 12);
        P3.hero = hh.id; P3.pw = pw;
        P3.board = []; P3.hand = [];
        for (const id of OLD(hh) ? ['gr_hoplite', 'in_matsya', 'cn_carp', 'eg_ushabti'] : ['gr_hoplite', 'iw_pup', 'dw_guard', 'eg_ushabti']) put(G3, P3, id, 0);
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
    const sd2 = (board, pw) => ({ board, tier: 2, hero: pw.replace(/2$/, ''), pw, rep: true, stack: true });
    const big = m('gr_hoplite', { atk: 9, hp: 9, kw: {} });
    const r = runCombat(sd2([m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), big], 'thor2'), sd2([m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], 'hercules'), 1);
    ok(ev(r, 'kw').some((e) => e.u === big.u && e.k === 'wind' && e.v === 1), 'Тор, вторая сила: Ярость существу с наибольшей атакой');
    const r2 = runCombat(sd2([m('gr_hoplite', { atk: 0, hp: 50, kw: {} })], 'ra2'), sd2([m('gr_hoplite', { atk: 4, hp: 5, kw: {} }), m('gr_hoplite', { atk: 1, hp: 5, kw: {} })], 'hercules'), 1);
    ok(ev(r2, 'buf').filter((e) => e.atk === 3).length === 1 && !ev(r2, 'buf').some((e) => e.atk === 0), 'Ра, вторая сила: существа противника теряют 1 атаки, но не меньше 1');
    const r3 = runCombat(sd2([m('gr_hoplite', { atk: 0, hp: 5, kw: {} })], 'hercules'), sd2([m('gr_hoplite', { atk: 0, hp: 5, kw: {} })], 'thor'), 1);
    eq(ev(r3, 'zap').length, 1, 'Тор с первой силой бьёт как раньше');
  }
  // старая партия (версия 6) — без новых сил, Прилива и реликвий
  {
    const G = newGame({ seed: 7030, players: NAMES8() });
    G.v = 6;
    for (const p of G.players) delete p.pw;
    const P = G.players[0];
    act(G, 0, { t: 'hero', id: P.heroOpts[0], pw: 1 });
    ok(P.pw === undefined && E.pkey(P) === P.hero, 'В партии версии 6 вторую силу не выбрать');
    eq(viewFor(G, 0).tide, null, 'В партии версии 6 Прилива нет');
  }
}

console.log('Правила версии 8: заклинания фракций, цель, место в витрине:');
{
  const NEW = E.SPELL_LIST.filter((s) => s.tr && OLD(s));
  eq(NEW.length, 24, 'Заклинаний фракций — 24');
  ok(E.TRIBE_IDS.every((t) => NEW.filter((s) => s.tr === t).length === 2), 'У каждой из 12 фракций — по два заклинания');
  ok(NEW.every((s) => s.tier >= 1 && s.tier <= 6 && s.cost >= 1 && s.text && s.name), 'У каждого есть уровень, цена, имя и текст');
  // набор заклинаний партии: только фракции партии; в партии версии 7 — только прежние
  {
    const G = newGame({ seed: 81, players: NAMES8(), tribes: ['gr', 'no', 'eg', 'sl', 'jp'] });
    const P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); P.tier = 6;
    const got = new Set();
    for (let i = 0; i < 400; i++) { E.rollShop(G, P, true, true); for (const x of P.shop) if (x.sp) got.add(x.id); }
    ok([...got].every((id) => !E.SPELL[id].tr || ['gr', 'no', 'eg', 'sl', 'jp'].includes(E.SPELL[id].tr)), 'В витрине — только заклинания фракций партии');
    ok(['sp_hymn', 'sp_rune', 'sp_ankh', 'sp_apple', 'sp_cranes'].every((id) => got.has(id)), 'Заклинания фракций партии выпадают');
    // обновление меняет только существ: заклинание остаётся до нового хода
    const sp0 = P.shop.filter((x) => x.sp).map((x) => x.u).join();
    P.gold = 5; act(G, 0, { t: 'roll' });
    ok(P.shop.filter((x) => x.sp).map((x) => x.u).join() === sp0 && sp0, 'Обновление витрины не меняет заклинание (оно новое только в начале хода)');
    const ms = P.shop.find((x) => x.sp); P.gold = 9; act(G, 0, { t: 'buy', u: ms.u }); P.gold = 5; act(G, 0, { t: 'roll' });
    ok(!P.shop.some((x) => x.sp), 'Купили заклинание — до нового хода место пустое, обновление его не возвращает');
    G.omen = 'o_miracle'; E.rollShop(G, P, true, true);
    eq(P.shop.filter((x) => x.sp).length, 2, '«Время чудес» в версии 8 — два заклинания в витрине');
  }
  // каждое заклинание
  const fresh = (seed) => { const r = soloT(seed || 82, 'athena'); r.P.tier = 6; r.P.board = []; r.P.hand = []; return r; };
  const castIn = (G, P, id, tg) => { const x = { u: G.uid++, id, sp: 1 }; P.hand.push(x); return act(G, 0, { t: 'play', u: x.u, tg }); };
  {
    const { G, P } = fresh(); const a = put(G, P, 'gr_satyr', 0), b = put(G, P, 'gr_hoplite', 0);
    ok(castIn(G, P, 'sp_hymn', a.u).ok && b.atk === 3 && b.hp === 4, 'Эхо гимна: Клич сатира сработал ещё раз (+1/+1 другому)');
    ok(!castIn(G, P, 'sp_hymn', b.u).ok, 'Эхо гимна: на существо без Клича нельзя');
    P.hand = []; P.board = [b];
    ok(!castIn(G, P, 'sp_hymn').ok, 'Эхо гимна: без существа с Кличем не применяется');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'gr_hoplite', 0), b = put(G, P, 'eg_scarab', 0);
    castIn(G, P, 'sp_olympia'); ok(a.atk === 4 && a.hp === 5 && b.atk === 3, 'Коронаийский огонь: +2/+2 только Рыцарям');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'gr_hoplite', 0);
    castIn(G, P, 'sp_rune', a.u); ok((a.dr || []).includes('skel'), 'Руна смерти: Посмертие «Призрачный воин»');
    const b = put(G, P, 'pe_lion', 0);
    castIn(G, P, 'sp_valhalla'); ok(a.atk === 4 && a.hp === 5 && b.atk === 3, 'Пир в Вальхалле: +2/+2 существам с Посмертием');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'gr_hoplite', 0), b = put(G, P, 'eg_scarab', 0), c = put(G, P, 'pe_lion', 0);
    castIn(G, P, 'sp_ankh', a.u); ok(a.kw.reborn && !c.kw.reborn, 'Анх: Возрождение выбранному');
    ok(!castIn(G, P, 'sp_ankh', a.u).ok, 'Анх: на существо с Возрождением нельзя');
    P.hand = [];
    castIn(G, P, 'sp_barque'); ok(b.kw.shield && b.atk === 4 && b.hp === 2 && !a.kw.shield, 'Ладья вечности: Ордену Щит и +1/+1');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'sl_kolobok', 0), b = put(G, P, 'gr_hoplite', 0);
    castIn(G, P, 'sp_apple', a.u); castIn(G, P, 'sp_apple', b.u);
    ok(a.atk === 3 && a.hp === 4 && b.atk === 3 && b.hp === 5, 'Молодильное яблоко: Эльфов +2/+3, остальным +1/+2');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'gr_muse', 0), b = put(G, P, 'gr_hoplite', 0);
    castIn(G, P, 'sp_dusk'); ok(b.atk === 4 && b.hp === 5, 'Вечерняя заря: «В конце хода» сработало сейчас');
    P.board = [b]; ok(!castIn(G, P, 'sp_dusk').ok, 'Вечерняя заря: без таких существ не применяется');
  }
  {
    const { G, P } = fresh(); put(G, P, 'jp_kappa', 0);
    castIn(G, P, 'sp_cranes'); eq(P.board.filter((x) => x.id === 'tk_hito').length, 2, 'Бумажные журавли: два Скелета');
    castIn(G, P, 'sp_parade');
    // пять Скелетов — тройка: золотой Скелет уходит в руку
    ok(P.fxl.filter((e) => e.k === 'sum').length === 3 && P.hand.some((x) => x.id === 'tk_hito' && x.g) && P.board.filter((x) => x.id === 'tk_hito').every((x) => x.atk >= 2), 'Шествие духов: три Скелета, +1/+1 Нежити (и тройка из Скелетов)');
    while (P.board.length < 7) put(G, P, 'gr_hoplite', 0);
    P.hand = []; ok(!castIn(G, P, 'sp_cranes').ok, 'Бумажные журавли: на полном столе нельзя');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'az_pochteca', 0); P.bank = 0;
    ok(castIn(G, P, 'sp_knife', a.u).ok && P.bank === 2 && P.board.includes(a), 'Ритуальный нож: Жертва сработала, существо осталось');
    const b = put(G, P, 'gr_hoplite', 0), c = put(G, P, 'az_jaguar', 0);
    castIn(G, P, 'sp_altar', a.u);
    ok(!P.board.includes(a) && P.bank === 4 && b.atk === 3 && b.hp === 4 && c.atk >= 5, 'Обсидиановый алтарь: жертва (и её Жертва), остальным +1/+1, Ковену +2/+2');
  }
  {
    const { G, P } = fresh(); put(G, P, 'gr_hoplite', 0);
    const n0 = P.shop.filter((x) => x.sp).length;
    castIn(G, P, 'sp_mistletoe'); ok(P.shop.filter((x) => x.sp).length === n0 + 1, 'Омела: в витрину добавилось заклинание');
    const c0 = P.casts; castIn(G, P, 'sp_beltane'); ok(P.casts - c0 === 3, `Белтайн: применил ещё два заклинания (${P.casts - c0 - 1})`);
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'gr_hoplite', 0), b = put(G, P, 'pe_lion', 0);
    castIn(G, P, 'sp_pendant', a.u); ok(a.atk === 3 && a.hp === 4, 'Самоцветная подвеска: Самоцвет (+1/+1) выбранному');
    castIn(G, P, 'sp_mandate'); ok(P.jade.a === 2 && a.atk === 5 && b.atk === 5, 'Мандат Неба: Самоцвет сильнее и двум существам');
  }
  {
    const { G, P } = fresh(); E.rollShop(G, P, true);
    const m0 = P.shop.find((x) => !x.sp), a0 = m0.atk;
    castIn(G, P, 'sp_tablet'); ok(m0.atk === a0 + 1 && P.shopBuff.a === 1, 'Глиняная табличка: витрина навсегда +1/+1');
    castIn(G, P, 'sp_ishtar'); const g0 = P.gold, m1 = P.shop.find((x) => !x.sp), a1 = m1.atk;
    act(G, 0, { t: 'buy', u: m1.u }); ok(P.gold === g0 && m1.atk === a1 + 2, 'Ворота Иштар: следующее существо бесплатно и +2/+2');
    const m2 = P.shop.find((x) => !x.sp); const g1 = P.gold; act(G, 0, { t: 'buy', u: m2.u }); ok(g1 - P.gold === 3, 'Ворота Иштар: только одно существо');
  }
  {
    const { G, P } = fresh(); E.rollShop(G, P, true); const a = put(G, P, 'pe_imp', 0), b = put(G, P, 'pe_lion', 0);
    const s0 = P.shop.filter((x) => !x.sp).length;
    castIn(G, P, 'sp_lamp', a.u); ok(P.shop.filter((x) => !x.sp).length === s0 - 1 && a.hp > 2, 'Волшебная лампа: выбранное поглотило существо витрины');
    castIn(G, P, 'sp_jamshid'); ok(P.shop.filter((x) => !x.sp).length === s0 - 3, 'Пир Джамшида: каждое существо Драконов поглотило');
    P.shop = P.shop.filter((x) => x.sp); P.hand = []; ok(!castIn(G, P, 'sp_lamp', a.u).ok, 'Волшебная лампа: без существ в витрине нельзя');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'in_matsya', 0), b = put(G, P, 'in_kalki', 0), c = put(G, P, 'gr_hoplite', 0);
    ok(!castIn(G, P, 'sp_samsara', c.u).ok, 'Круг перерождений: не на существо другой фракции'); P.hand = [];
    castIn(G, P, 'sp_samsara', a.u); ok(CARD[a.id].tier === 2 && CARD[a.id].tribe === 'in', 'Круг перерождений: перевоплощение на уровень выше');
    castIn(G, P, 'sp_shiva'); ok(CARD[a.id].tier === 3 && b.atk === 11 && b.hp === 11, 'Танец Шивы: перевоплощение, 6-му уровню +3/+3');
  }
  {
    const { G, P } = fresh(); const a = put(G, P, 'po_crab', 0), b = put(G, P, 'gr_hoplite', 0); P.tide = 0;
    const a0 = a.atk, b0 = b.atk;
    castIn(G, P, 'sp_conch', b.u); ok(P.tide === 1 && b.atk === b0 + 1, 'Морская раковина: Прилив +1, затем +1/+1 выбранному');
    castIn(G, P, 'sp_wave'); ok(P.tide === 3 && a.atk === a0 + 3 && b.atk === b0 + 1, 'Великая волна: Прилив +2, затем +3/+3 только Пиратам');
  }
  // цель: из витрины на существо, без цели — случайная подходящая, повтор Верховного друида — на ту же
  {
    const { G, P } = fresh(); const a = put(G, P, 'gr_hoplite', 0), b = put(G, P, 'pe_lion', 0);
    const x = { u: G.uid++, id: 'sp_apple', sp: 1 }; P.shop.push(x);
    ok(act(G, 0, { t: 'buy', u: x.u, cast: true, tg: b.u }).ok && b.hp === 6 && a.hp === 3, 'Купить и применить на выбранное существо');
    ok((P.fxl || []).some((e) => e.k === 'spell' && e.t === b.u), 'В журнале — цель заклинания (для луча на экране)');
    castIn(G, P, 'sp_apple'); ok(a.hp + b.hp === 3 + 6 + 2, 'Без цели — случайное подходящее');
    put(G, P, 'ce_archdruid', 0); const h0 = a.hp;
    castIn(G, P, 'sp_apple', a.u); ok(a.hp === h0 + 4, 'Верховный друид: повтор — на то же существо');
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
  // партия версии 7 не видит заклинаний фракций даже при Котле и Омеле
  {
    const { G, P } = fresh(); G.v = 7; P.shop = [];
    for (let j = 0; j < 200; j++) E.recruitCtx(G, P, 'hero').addSpell(), (P.shop = []);
    let tr = 0; for (let j = 0; j < 200; j++) { E.recruitCtx(G, P, 'hero').addSpell(); if (P.shop.some((x) => E.SPELL[x.id].tr)) tr++; P.shop = []; }
    eq(tr, 0, 'Партия версии 7: заклинаний фракций нет и в «добавить заклинание»');
  }
}
// ---------- правила версии 9 (18.12.2026): 7-й уровень таверны ----------
console.log('Правила версии 9: 7-й уровень таверны:');
{
  const T7 = E.POOL7_IDS.filter((id) => OLD(CARD[id]));
  ok(T7.length === 26 && T7.every((id) => CARD[id].tier === 7 && !CARD[id].token), '26 существ 7-го уровня');
  for (const t of E.TRIBE_IDS.concat(['ne'])) ok(T7.filter((id) => CARD[id].tribe === t).length === 2, `${E.TRIBES[t].name}: два существа 7-го уровня`);
  ok(E.GAME_V >= 9, 'Новая партия — правила версии 9 и новее');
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
    for (let j = 0; j < 3; j++) put(G, P, 'ne_hydra', 0, P.hand);
    E.checkTriple(G, P);
    const gm = P.hand.find((x) => x.g);
    ok(gm && act(G, 0, { t: 'play', u: gm.u, at: 0 }).ok, 'Золотая Гидра собрана и выставлена');
    ok(P.disc && P.disc.length && P.disc.every((x) => CARD[x.id].tier === 7), 'Золотое на 6-м уровне при открытом 7-м — Раскопки 7-го уровня');
  }
  // знамение «Седьмая таверна» — для всех
  {
    const G = newGame({ seed: 905, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), mods: { o: true }, omen: 'o_crown', autoHeroes: true });
    ok(G.players.every((p) => E.maxTier(G, p) === 7), 'Знамение «Седьмая таверна»: 7-й уровень открыт всем');
    ok(E.POOL7_IDS.filter((id) => E.inV(G, CARD[id])).every((id) => G.pool[id] === RULES.copies[7]), 'В пуле по ' + RULES.copies[7] + ' копий каждого существа 7-го уровня');
  }
  // Дар «Ключ от сокровищницы»: открывает и удешевляет; не предлагается, если уже открыт, и в партиях версии 8
  {
    const { G, P } = at6(906, 'odin');
    E.grantPerk(G, P, 'g_t7');
    eq([E.maxTier(G, P), E.upCost(P, G)], [7, RULES.upBase[7] - 2], 'Ключ от сокровищницы: 7-й уровень открыт, на 2 дешевле');
    let offered = 0;
    for (let j = 0; j < 60; j++) { E.offerBoons(G, P, 2); if (P.choice.opts.some((o) => o.id === 'g_t7')) offered++; }
    eq(offered, 0, 'Ключ не предлагают, когда 7-й уровень уже открыт');
    const b = at6(907, 'odin');
    let k9 = 0, k8 = 0;
    for (let j = 0; j < 80; j++) { E.offerBoons(b.G, b.P, 2); if (b.P.choice.opts.some((o) => o.id === 'g_t7')) k9++; }
    b.G.v = 8;
    for (let j = 0; j < 80; j++) { E.offerBoons(b.G, b.P, 2); E.offerQuests(b.G, b.P); if (b.P.choice.opts.some((o) => o.id === 'g_t7' || o.r === 'g_t7')) k8++; }
    ok(k9 > 0 && k8 === 0, `Ключ предлагают в партии версии 9 (${k9} из 80) и никогда — в версии 8`);
    eq(E.maxTier(b.G, Object.assign(b.P, { hero: 'athena' })), 6, 'Партия версии 8: и Изольда не открывает 7-й уровень');
  }
  // Перевоплощение: 6-й → 7-й, только если 7-й открыт
  {
    for (const [hero, want] of [['athena', 7], ['odin', 6]]) {
      const { G, P } = at6(908, hero);
      P.board = []; const w = put(G, P, 'in_shesha', 0);
      const t0 = CARD[w.id].tier;
      E.recruitCtx(G, P, 'hero').morph(w);
      eq(CARD[w.id].tier, want === 7 && t0 === 6 ? 7 : t0, `Перевоплощение существа 6-го уровня при высшем ${want}`);
    }
  }
  // существа: числа и эффекты
  {
    const { G, P } = at6(910, 'athena'); P.tier = 7;
    P.board = []; P.hand = [];
    const a = put(G, P, 'gr_hoplite', 0), b = put(G, P, 'no_berserk', 0);
    const em = put(G, P, 'gr_emperor', 0, P.hand);
    const a0 = [a.atk, a.hp], b0 = [b.atk, b.hp];
    act(G, 0, { t: 'play', u: em.u, at: 2 });
    eq([a.atk - a0[0], a.hp - a0[1], b.atk - b0[0], b.hp - b0[1]], [5, 5, 3, 3], 'Император: Рыцарям +5/+5, остальным +3/+3');
  }
  {
    const s = fight([m('gr_slayer')], [m('gr_hoplite', { atk: 2, hp: 30 }), m('no_berserk', { atk: 9, hp: 8 })]);
    ok(s.log.some((x) => x.e === 'hit' && x.d === 8), 'Победитель драконов: 8 урона самому сильному');
    const d = fight([m('jp_deathrider')], [m('gr_hoplite', { atk: 0, hp: 50 })]);
    eq(ev(d, 'sum').length, 3, 'Всадник смерти: три Скелета в начале боя');
    ok(ev(d, 'sum').every((x) => x.m.atk === 2 && x.m.hp === 2), 'Скелеты Всадника — 2/2');
    const g = fight([m('po_ghostship', { atk: 0, hp: 1 })], [m('gr_hoplite', { atk: 5, hp: 50 })]);
    eq(ev(g, 'sum').filter((x) => x.m.id === 'tk_wave').length, 3, 'Корабль-призрак: три Волны');
  }
  {
    const { G, P } = at6(911, 'athena'); P.tier = 7;
    P.board = []; P.hand = [];
    const l = put(G, P, 'gr_hoplite', 0); l.atk = 10; l.hp = 7;
    const o = put(G, P, 'no_berserk', 0); const o0 = [o.atk, o.hp];
    const dm = put(G, P, 'az_demon', 0, P.hand);
    act(G, 0, { t: 'play', u: dm.u, at: 1 });
    ok(!P.board.includes(l) && o.atk - o0[0] === 5 && o.hp - o0[1] === 4, 'Великий демон: жертва слева, другим — половина его чисел');
  }
  {
    const { G, P } = at6(912, 'athena'); P.tier = 7;
    P.board = [put(G, P, 'sl_queen', 0)];
    const g0 = P.gold;
    E.startRound(G);
    ok(P.gold >= RULES.goldAt(G.round) + 2 && P.freeRef >= 1, 'Королева эльфов: +2 золотых и бесплатное обновление');
  }
  // каждое существо 7-го уровня (и золотое): выставить, бой, продать — без ошибок, пул сходится
  {
    let bad = 0;
    for (const [i, id] of T7.entries()) for (const g of [0, 1]) {
      try {
        const { G, P } = at6(1200 + i * 2 + g, 'athena'); P.tier = 7;
        P.board = []; P.hand = [];
        for (const x of ['gr_hoplite', 'tk_hito', 'in_shesha']) put(G, P, x, 0);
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
  // партия версии 8 доигрывается без 7-го уровня
  {
    const { G, P } = at6(913, 'athena'); G.v = 8;
    eq([E.maxTier(G, P), E.upLock(G, P)], [6, 'Таверна уже на высшем уровне'], 'Партия версии 8: 7-го уровня нет');
  }
}
// ---------- правила версии 10 (19.12.2026): одноразовый Яд, свой Прилив ----------
console.log('Правила версии 10: Яд, Прилив:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null, rep: true, stack: true, ven: true }, o || {});
  // Яд одноразовый: первое существо гибнет, Яд пропадает до конца боя
  {
    const p = m('gr_medusa', { atk: 1, hp: 100 });
    const r = runCombat(sd([p]), sd([m('gr_hoplite', { atk: 0, hp: 1000, kw: {} }), m('gr_hoplite', { atk: 0, hp: 1000, kw: {} })]), 3);
    eq(ev(r, 'hit').filter((e) => e.poison).length, 1, 'Яд (версия 10): убил одного и пропал');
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
    const foes = [1, 2, 3, 4, 5, 6, 7].map(() => m('gr_hoplite', { atk: 1, hp: 20, kw: {} }));
    const r = runCombat(sd([fr], { tide: 5 }), sd(foes), 4);
    const firstAtt = r.log.findIndex((e) => e.e === 'att');
    eq(r.log.slice(0, firstAtt).filter((e) => e.e === 'die').length, 1, 'Золотой фрегат с Ядом: до первой атаки погибло одно существо, а не все');
    const oldR = runCombat(sd([m('po_volcano', { g: 1, atk: 12, hp: 12, kw: { poison: 1 } })], { tide: 5, ven: false }), sd([1, 2, 3, 4, 5, 6, 7].map(() => m('gr_hoplite', { atk: 1, hp: 20, kw: {} }))), 4);
    ok(oldR.w === 0 && !oldR.log.some((e) => e.e === 'att'), 'Старые правила (без ven): Яд залпом убивает всех');
  }
  {
    // Мантикора даёт Яд двум существам
    const r = runCombat(sd([m('ne_manticore'), m('gr_hoplite', { kw: {} }), m('gr_hoplite', { kw: {} })]), sd([m('gr_hoplite', { atk: 1, hp: 30, kw: {} })]), 5);
    eq(ev(r, 'kw').filter((e) => e.k === 'poison' && e.v === 1).length, 2, 'Мантикора: Яд двум существам');
  }
  // Прилив у каждого свой: 0–5, сам не меняется
  {
    const { G, P } = soloT(10001);
    const Q = G.players[1];
    eq([G.v >= 10, P.tide, Q.tide], [true, 1, 1], 'Новая партия: Прилив у всех 1');
    P.board = []; P.hand = []; P.tide = 0;
    const R = E.recruitCtx(G, P, null);
    const pup = put(G, P, 'po_mako', 0), turtle = put(G, P, 'po_honu', 0), parrot = put(G, P, 'po_iwa', 0);
    const g0 = P.gold;
    eq([R.tideUp(3), P.tide], [3, 3], 'Прилив +3');
    ok(pup.atk === 5 && pup.hp === 5, 'Акулёнок: +1/+1 за каждую ступень подъёма');
    eq([R.tideUp(4), P.tide], [2, 5], 'Прилив не выше 5');
    eq([R.ebb(2), P.tide], [2, 3], 'Отлив 2');
    ok(turtle.atk === 1 + 2 && turtle.hp === 4 + 4 && P.gold === g0 + 1, 'Отлив: Черепаха +1/+2 за ступень, Попугай +1 золотой');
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
    const cook = play('po_moo'); ok(P.tide === 0 && cook.atk === 6 && cook.hp === 8, 'Корабельный кок: Отлив 2 — +3/+3');
    const cook2 = play('po_moo'); ok(P.tide === 0 && cook2.atk === 3, 'Кок без Прилива 2: ничего');
    P.board = P.board.filter((x) => x !== cook2);
    const boat = put(G, P, 'po_waka', 0), siren = put(G, P, 'po_hina', 0);
    P.tide = 1;
    for (const p of G.players) p.ready = true;
    const pir0 = P.board.filter((x) => CARD[x.id].tribe === 'po').map((x) => x.atk);
    E.resolveRound(G);
    ok(P.tide === 1 && P.board.filter((x) => CARD[x.id].tribe === 'po').every((x, i) => x.atk === pir0[i] + 1), 'Шлюпка (+2) и Сирена (Отлив 2): Пираты +1/+1, Прилив 1 → 3 → 1');
    P.tide = 3; P.board = []; for (const p of G.players) p.ready = true; E.resolveRound(G);
    eq(P.tide, 3, 'Прилив по ходам сам не меняется');
    P.board = [E.mkMinion(G, 'po_ghostship', 0)]; for (const p of G.players) p.ready = true; E.resolveRound(G);
    eq(P.tide, 5, 'Корабль-призрак: в конце хода Прилив до 5');
  }
  {
    // в бою — свой Прилив стороны
    const cap = m('po_tiki'), a = m('po_crab'), b = m('gr_hoplite', { kw: {} });
    const r = runCombat(sd([cap, a, b], { tide: 4 }), sd([m('gr_hoplite', { atk: 0, hp: 99, kw: {} })], { tide: 0 }), 2);
    ok(ev(r, 'buf').some((e) => e.u === a.u && e.atk === 1 + 4 + 4) && !ev(r, 'buf').some((e) => e.u === b.u), 'Капитан при Приливе 4: Пиратам +4/+4, остальным нет');
    const r0 = runCombat(sd([m('po_taniwha'), m('po_mano')], { tide: 0 }), sd([m('gr_hoplite', { atk: 0, hp: 99, kw: {} })]), 2);
    ok(!ev(r0, 'zap').length && !ev(r0, 'buf').length, 'Прилив 0: Пушкарь и Акула-людоед ничего не делают');
    const sh = m('po_mano');
    const r5 = runCombat(sd([sh], { tide: 5 }), sd([m('gr_hoplite', { atk: 0, hp: 99, kw: {} })]), 2);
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
    // Рыжебород со второй силой: Прилив +1 в начале хода (в версии 10)
    const { G, P } = soloT(10004, 'maui'); P.pw = 1; P.tide = 0;
    for (const p of G.players) p.ready = true; E.resolveRound(G);
    eq(P.tide, 1, 'Рыжебород, «Попутный ветер»: в начале хода Прилив +1');
  }
  // переделанные карты (19.12.2026)
  {
    // Аббат монастыря: возродившееся существо +2/+2
    const ab = m('eg_khepri', { atk: 0, hp: 50 }), sc = m('eg_scarab', { atk: 1, hp: 1 });
    const r = runCombat(sd([sc, ab]), sd([m('gr_hoplite', { atk: 5, hp: 99, kw: {} })]), 2);
    const rb = ev(r, 'sum').find((e) => e.reborn);
    ok(rb && ev(r, 'buf').some((e) => e.u === rb.m.u && e.atk === CARD.eg_scarab.atk + 2), 'Аббат монастыря: возродившееся существо +2/+2');
    // Северная травница: Посмертие — существам с Посмертием +1/+1
    const d = m('no_draugr', { atk: 1, hp: 99 }), h = m('gr_hoplite', { atk: 1, hp: 99, kw: {} });
    const r2 = runCombat(sd([m('no_eir', { atk: 0, hp: 1 }), d, h]), sd([m('gr_hoplite', { atk: 1, hp: 99, kw: { taunt: 1 } })]), 2);
    ok(ev(r2, 'buf').some((e) => e.u === d.u) && !ev(r2, 'buf').some((e) => e.u === h.u), 'Северная травница: +1/+1 только существам с Посмертием');
    // Фея снов: два существа противника теряют по 3 атаки
    const r3 = runCombat(sd([m('sl_bayun')]), sd([m('gr_hoplite', { atk: 5, hp: 9, kw: {} }), m('gr_hoplite', { atk: 5, hp: 9, kw: {} })]), 2);
    eq(ev(r3, 'buf').filter((e) => e.atk === 2).length, 2, 'Фея снов: усыпляет двоих');
    // Костяной барабанщик: два Скелета; Комендант: Ополченец с Провокацией
    const r4 = runCombat(sd([m('jp_kappa')]), sd([m('gr_hoplite', { atk: 0, hp: 9, kw: {} })]), 2);
    eq(ev(r4, 'sum').filter((e) => e.m.id === 'tk_hito').length, 2, 'Костяной барабанщик: два Скелета в начале боя');
    const r5 = runCombat(sd([m('gr_hydra')]), sd([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), 2);
    ok(ev(r5, 'sum').some((e) => e.m.id === 'tk_head' && e.m.kw.taunt), 'Комендант крепости: Ополченец с Провокацией');
  }
  {
    const { G, P } = soloT(10005);
    P.board = []; P.hand = [];
    const play = (id) => { const x = E.mkMinion(G, id, 0); if (!CARD[id].token) G.pool[id]--; P.hand.push(x); act(G, 0, { t: 'play', u: x.u }); return x; };
    const t1 = put(G, P, 'gr_hoplite', 0);
    play('gr_spartan'); ok(t1.kw.thorns, 'Колючий стражник: Шипы существу с Провокацией');
    const co = put(G, P, 'gr_coach', 0), x0 = t1.atk;
    play('gr_satyr'); ok(t1.atk >= x0 + 1 && co.atk >= CARD.gr_coach.atk + 1, 'Королевский маршал: после Клича — всем вашим существам +1/+1');
    // Торговец ядами: следующее купленное существо — с Ядом
    P.board = []; play('me_scorpion');
    const sh = P.shop.find((x) => !x.sp && !x.kw.poison); P.gold = 10;
    ok(sh && act(G, 0, { t: 'buy', u: sh.u }).ok && sh.kw.poison, 'Торговец ядами: купленное существо получает Яд');
    const sh2 = P.shop.find((x) => !x.sp && !x.kw.poison);
    if (sh2) { act(G, 0, { t: 'buy', u: sh2.u }); ok(!sh2.kw.poison, 'Торговец ядами: только одно существо'); }
    // Укротитель драконов: два Дракона поглощают
    P.board = []; P.hand = []; E.rollShop(G, P, true);
    const d1 = put(G, P, 'pe_lion', 0), d2 = put(G, P, 'pe_horse', 0), s0 = P.shop.filter((x) => !x.sp).length;
    play('pe_cupbearer');
    ok(P.shop.filter((x) => !x.sp).length === s0 - 2 && d1.atk > CARD.pe_lion.atk && d2.atk > CARD.pe_horse.atk, 'Укротитель драконов: два Дракона поглощают');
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
    // Лесной меняла: 4 Эльфа — 2 золотых
    P.board = []; put(G, P, 'sl_emelya', 0); for (let i = 0; i < 3; i++) put(G, P, 'sl_kolobok', 0);
    for (const p of G.players) p.ready = true; resolveRound(G);
    eq(P.gold, RULES.goldAt(G.round) + 2, 'Лесной меняла при 4 Эльфах: +2 золотых');
  }
}

console.log('Правила версии 11: Дары фракций, Подвиги, Знамения, Реликвии:');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null, rep: true, stack: true, ven: true }, o || {});
  const { PERK, QUEST, OMEN, RELIC } = E;
  const PK = (o) => ({ perk: Object.assign({ sh: 0, a: 0, h: 0, dr: 0 }, o) });
  ok(E.GAME_V >= 11 && E.v11({ v: 11 }) && !E.v11({ v: 10 }), 'Правила версии 11');
  ok(E.TRIBE_IDS.filter((t) => t !== 'ne').every((t) => E.tribePerk(t, 1) && E.tribePerk(t, 2)), 'У каждой из 12 фракций — малый и великий Дар');
  ok(E.PERK_LIST.filter((p) => p.tr).every((p) => (p.v === 11 || p.v === 12) && p.cost >= 1 && p.cost <= 5), 'Дары фракций — правил версии 11 и 12, стоят 1–5');
  // ---- выровненные Дары ----
  {
    const { G, P } = soloT(1101, 'hercules');
    P.board = []; P.hand = []; P.perks = ['p_sell']; P.sold = 0;
    const xs = [0, 1, 2].map(() => put(G, P, 'gr_hoplite', 0));
    const g0 = P.gold;
    for (const x of xs) act(G, 0, { t: 'sell', u: x.u });
    eq(P.gold - g0, 3 * RULES.sell + 2, 'Весы торговца: +1 только у первых двух продаж за ход');
  }
  {
    const { G, P } = soloT(1102, 'hercules');
    P.board = []; P.hand = []; P.perks = ['p_bless', 'g_roll'];
    const a = put(G, P, 'gr_hoplite', 0);
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    eq(a.atk - CARD.gr_hoplite.atk, 1, 'Утренняя молитва: два разных существа по +1/+1 (одно на столе — один раз)');
    eq(P.freeRef, 3, 'Зачарованный мешок: три бесплатных обновления');
  }
  // ---- Дары фракций: предложение ----
  {
    const { G, P } = soloT(1103, 'hercules');
    P.board = []; P.hand = [];
    for (let i = 0; i < 3; i++) put(G, P, 'gr_hoplite', 0);
    let fine = true, f2 = true;
    for (let i = 0; i < 20; i++) {
      E.offerBoons(G, P, 1);
      const o = P.choice.opts;
      if (!(o.some((x) => x.id === 'f_gr1') && o.some((x) => x.cost <= 1) && new Set(o.map((x) => x.id)).size === 4 && o.filter((x) => PERK[x.id].tr).length === 1)) fine = false;
      E.offerBoons(G, P, 2);
      if (!P.choice.opts.some((x) => x.id === 'f_gr2')) f2 = false;
    }
    ok(fine, '3 Рыцаря на столе — среди четырёх малых Даров ровно один Дар Рыцарей, вариант за 0–1 остаётся');
    ok(f2, '…и великий Дар Рыцарей на 9-м ходу');
    P.board.pop();
    let any = false;
    for (let i = 0; i < 30; i++) { E.offerBoons(G, P, 1); if (P.choice.opts.some((o) => PERK[o.id].tr)) any = true; }
    ok(!any, 'Меньше 3 существ фракции — Даров фракции нет');
    P.board = []; for (let i = 0; i < 3; i++) put(G, P, 'tk_hito', 0);
    any = false;
    for (let i = 0; i < 30; i++) { E.offerBoons(G, P, 1); if (P.choice.opts.some((o) => PERK[o.id].tr)) any = true; }
    ok(!any, 'Жетоны для Дара фракции не считаются');
    G.v = 10; P.board = []; for (let i = 0; i < 3; i++) put(G, P, 'gr_hoplite', 0);
    any = false;
    for (let i = 0; i < 30; i++) { E.offerBoons(G, P, 1); if (P.choice.opts.some((o) => PERK[o.id].tr)) any = true; }
    ok(!any, 'В партии версии 10 Даров фракций нет');
    P.choice = null;
  }
  // ---- Дары фракций: действие ----
  {
    const { G, P } = soloT(1104, 'hercules');
    const clean = (perks) => { P.board = []; P.hand = []; P.perks = perks; P.flash = []; P.fxl = []; };
    clean(['f_gr1']);
    const k = put(G, P, 'gr_hoplite', 0, P.hand), n = put(G, P, 'no_draugr', 0, P.hand);
    act(G, 0, { t: 'play', u: k.u }); act(G, 0, { t: 'play', u: n.u });
    ok(k.atk === CARD.gr_hoplite.atk + 2 && k.hp === CARD.gr_hoplite.hp + 2 && n.atk === CARD.no_draugr.atk, 'Рыцарская присяга: выставленный Рыцарь +2/+2, другие — нет');
    clean(['f_gr2']);
    const h = put(G, P, 'gr_hoplite', 0), sat = put(G, P, 'gr_satyr', 0, P.hand);
    act(G, 0, { t: 'play', u: sat.u });
    eq(h.atk - CARD.gr_hoplite.atk, 2, 'Королевский указ: Клич Рыцаря срабатывает дважды');
    clean(['f_gr2']);
    put(G, P, 'gr_hoplite', 0);
    const kod = put(G, P, 'jp_kodama', 0, P.hand);
    act(G, 0, { t: 'play', u: kod.u });
    eq(P.board.filter((x) => x.id === 'tk_hito').length, 1, 'Королевский указ: Кличи других фракций — один раз');
    clean(['f_sl1']);
    const e1 = put(G, P, 'sl_leshy', 0), k2 = put(G, P, 'gr_hoplite', 0);
    E.perkFx(G, P, 'eot');
    ok(e1.atk === CARD.sl_leshy.atk + 1 && k2.atk === CARD.gr_hoplite.atk, 'Утренняя роса: два разных существа Эльфов по +1/+1');
    clean(['f_jp1']);
    E.perkFx(G, P, 'eot');
    ok(P.board.length === 1 && P.board[0].id === 'tk_hito' && P.board[0].atk === 2 && P.board[0].hp === 2, 'Могильный холод: в конце хода — Скелет 2/2');
    const ug = P.board[0];
    for (let i = 0; i < 6; i++) put(G, P, 'gr_hoplite', 0);
    E.perkFx(G, P, 'eot');
    ok(P.board.length === 7 && ug.atk === 3 && ug.hp === 3, 'Могильный холод: места нет — существо Нежити +1/+1');
    clean(['f_jp2']);
    const kd = put(G, P, 'jp_kodama', 0, P.hand);
    act(G, 0, { t: 'play', u: kd.u });
    const sk = P.board.find((x) => x.id === 'tk_hito');
    ok(sk && sk.atk === 2 && sk.hp === 2, 'Некрополь: призванный в таверне Скелет 2/2');
    clean(['f_az1']);
    const pr = put(G, P, 'az_priest', 0), x1 = put(G, P, 'gr_hoplite', 0);
    act(G, 0, { t: 'sell', u: x1.u });
    eq([pr.atk, pr.hp], [CARD.az_priest.atk + 2, CARD.az_priest.hp + 2], 'Кровавая метка: после продажи существо Ковена +2/+2');
    clean(['f_az2']);
    const h3 = put(G, P, 'gr_hoplite', 0), cat = put(G, P, 'az_ahuizotl', 0);
    act(G, 0, { t: 'sell', u: cat.u });
    eq(h3.atk - CARD.gr_hoplite.atk, 4, 'Шабаш: «Жертва» Чёрного кота дважды');
    clean(['f_ce1']);
    const sp0 = P.shop.filter((x) => x.sp).length;
    G.round = 3; E.perkFx(G, P, 'sot');
    const sp1 = P.shop.filter((x) => x.sp).length;
    G.round = 2; E.perkFx(G, P, 'sot');
    ok(sp1 === sp0 && P.shop.filter((x) => x.sp).length === sp0 + 1, 'Свиток мага: в чётный ход ещё одно заклинание в витрине');
    clean(['f_ce2']);
    const h4 = put(G, P, 'gr_hoplite', 0);
    E.castSpell(G, P, 'sp_bless', 'hero');
    eq(h4.atk - CARD.gr_hoplite.atk, 4, 'Магическая академия: заклинание срабатывает дважды');
    clean(['f_cn1']);
    P.jade = { a: 1, h: 1 };
    const cl = put(G, P, 'cn_lion', 0), h5 = put(G, P, 'gr_hoplite', 0);
    E.perkFx(G, P, 'eot');
    ok(cl.atk === CARD.cn_lion.atk + 1 && h5.atk === CARD.gr_hoplite.atk, 'Самородок: Самоцвет существу Гномов');
    clean([]);
    E.grantPerk(G, P, 'f_cn2', 'boon');
    eq(E.jadeOf(P), { a: 3, h: 3 }, 'Сердце горы: Самоцвет сразу +2/+2');
    clean(['f_me1']);
    P.gold = 30; P.buys = 0;
    const s0 = P.shop.find((x) => !x.sp), sa = s0.atk;
    act(G, 0, { t: 'buy', u: s0.u });
    eq(s0.atk - sa, 1, 'Гильдейская печать: купленное существо +1/+1');
    clean(['f_me2']);
    const b0 = (P.shopBuff || { a: 0 }).a;
    E.perkFx(G, P, 'sot');
    eq(P.shopBuff.a - b0, 1, 'Ярмарка мастеров: витрина навсегда +1/+1');
    clean(['f_pe1']);
    const ln = put(G, P, 'pe_lion', 0), n0 = P.shop.filter((x) => !x.sp).length;
    E.perkFx(G, P, 'sot');
    ok(P.shop.filter((x) => !x.sp).length === n0 - 1 && ln.atk > CARD.pe_lion.atk, 'Драконий голод: в начале хода Дракон поглощает существо витрины');
    clean(['f_pe2']);
    const ln2 = put(G, P, 'pe_lion', 0);
    P.shop = [E.mkMinion(G, 'gr_hoplite', 0)];
    E.recruitCtx(G, P, 'hero').consume(ln2);
    eq([ln2.atk, ln2.hp], [CARD.pe_lion.atk + CARD.gr_hoplite.atk, CARD.pe_lion.hp + CARD.gr_hoplite.hp], 'Драконья кровь: поглощение целиком');
    clean(['f_in1']);
    const w = put(G, P, 'in_vanara', 0);
    G.round = 3; E.perkFx(G, P, 'sot');
    const t3 = CARD[w.id].tier;
    G.round = 2; E.perkFx(G, P, 'sot');
    ok(t3 === 1 && CARD[w.id].tier === 2 && CARD[w.id].tribe === 'in', 'Полнолуние: перевоплощение только в чётный ход');
    clean(['f_in2']);
    const w1 = put(G, P, 'in_matsya', 0), w2 = put(G, P, 'in_matsya', 0);
    E.recruitCtx(G, P, 'hero').morph(w1);
    eq(w2.atk - CARD.in_matsya.atk, 1, 'Зов стаи: после перевоплощения Оборотни +1/+1');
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
    const kb = put(G, P, 'sl_kolobok', 0);
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    eq(kb.atk - CARD.sl_kolobok.atk, 2, 'Вечная весна: «В конце хода» Эльфа дважды');
  }
  // бой
  {
    const r1 = runCombat(sd([m('gr_hoplite', { atk: 1, hp: 1, kw: {} })], PK({ skel: 1 })), sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), 3);
    ok(ev(r1, 'sum').some((e) => e.s === 0 && e.m.id === 'tk_skel'), 'Руны предков: крайнее левое погибло — Призрачный воин');
    const hp = m('gr_hoplite', { atk: 0, hp: 9, kw: {} });
    const r2 = runCombat(sd([m('no_draugr', { atk: 1, hp: 1 }), hp], PK({ tdie: 1 })), sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), 3);
    ok(ev(r2, 'buf').some((e) => e.u === hp.u && e.atk === 1), 'Тризна: погибло существо с Посмертием — ваши +1/+1');
    const a = m('gr_hoplite', { atk: 1, hp: 1, kw: {} });
    const r3 = runCombat(sd([a], PK({ rebL: 1 })), sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), 3);
    ok(ev(r3, 'kw').some((e) => e.u === a.u && e.k === 'reborn' && e.v === 1) && ev(r3, 'sum').some((e) => e.reborn && e.s === 0), 'Обет: крайнее левое существо получает Возрождение');
    const r4 = runCombat(sd([m('eg_scarab')], PK({ rebSh: 1 })), sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), 3);
    const rb = ev(r4, 'sum').find((e) => e.reborn);
    ok(rb && rb.m.kw.shield, 'Святая вера: возродившееся существо — со Щитом');
    const r5 = runCombat(sd([m('jp_kappa')], PK({ sum: 1 })), sd([m('gr_hoplite', { atk: 0, hp: 50, kw: {} })]), 3);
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
    const G = newGame({ seed: 1111, players: NAMES8(), tribes: E.TRIBE_IDS.slice(0, 5), mods: { q: 1 } });
    G.v = 10;
    const P = G.players[0];
    act(G, 0, { t: 'hero', id: P.heroOpts[0] });
    while (G.round < 3) { for (const p of G.players) p.ready = true; resolveRound(G); }
    ok(P.choice && P.choice.opts.every((o) => QUEST[o.id].old && o.n === (QUEST[o.id].n0 != null ? QUEST[o.id].n0 : QUEST[o.id].n) && !o.d), 'Партия версии 10: прежние задачи и прежние числа');
  }
  {
    const { G, P } = soloT(1112, 'hercules');
    P.quest = { id: 'q_sell', n: 0, need: 2, r: 'p_armor', done: 0, d: 1 };
    const a0 = P.armor;
    P.board = []; P.hand = [];
    const xs = [put(G, P, 'gr_hoplite', 0), put(G, P, 'gr_hoplite', 0)];
    for (const x of xs) act(G, 0, { t: 'sell', u: x.u });
    ok(P.quest.done && P.armor === a0 + 5, 'Лёгкий Подвиг: награда — малый Дар');
    P.quest = { id: 'q_t5', n: 0, need: 3, r: 'g_armor', done: 0, d: 3, g: 4 };
    P.tier = 2; P.upDisc = 99;
    const g0 = P.gold;
    act(G, 0, { t: 'up' });
    ok(P.quest.done && P.gold === g0 + 4 && perkN(P, 'g_armor') === 1, 'Трудный Подвиг: великий Дар и 4 золотых сразу');
    P.quest = { id: 'q_full', n: 0, need: 3, r: 'p_armor', done: 0, d: 1 };
    P.board = []; for (let i = 0; i < 3; i++) put(G, P, 'gr_hoplite', 0);
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(P.quest.done, 'Задача «закончите ход с…» засчитывается в конце хода');
  }
  {
    const { G, P } = soloT(1113, 'hercules');
    P.board = []; P.hand = [];
    put(G, P, 'jp_kodama', 0); put(G, P, 'jp_tanuki', 0);
    let mine = 0, other = 0;
    for (let i = 0; i < 40; i++) { E.offerQuests(G, P); const q = QUEST[P.choice.opts[1].id]; if (q.tr === 'jp') mine++; else if (q.tr) other++; }
    ok(mine > 10 && !other, 'Средний Подвиг — часто задача своей фракции (2 существа), чужих фракций — нет');
    P.choice = null;
    const tri = E.QUEST_LIST.filter((q) => q.tr);
    ok(tri.length >= 10 && tri.every((q) => q.d === 2) && E.QUEST_LIST.filter((q) => q.d === 3).length >= 5 && E.QUEST_LIST.filter((q) => q.d === 1).length >= 6, 'Задач: фракций 10+, трудных 5+, лёгких 6+');
  }
  {
    const r = runCombat(sd([m('gr_hoplite', { atk: 10, hp: 10, kw: {} })]), sd([m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), m('gr_hoplite', { atk: 1, hp: 1, kw: {} })]), 2);
    const fs = E.fightStats(r.log);
    ok(r.w === 0 && fs.die[0] === 0 && fs.die[1] === 2, 'Счёт боя для задач: погибшие по сторонам');
    const r2 = runCombat(sd([m('no_draugr', { atk: 1, hp: 1 })]), sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), 2);
    const f2 = E.fightStats(r2.log);
    ok(f2.dr[0] === 1 && f2.die[0] === 2, '…и погибшие с Посмертием');
    const r3 = runCombat(sd([m('eg_scarab')]), sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), 2);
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
    const x = put(G, P, 'gr_hoplite', 0); x.atk = 60; x.hp = 60;
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(P.won === 1 && P.gold === P.maxGold + 1, 'Военная добыча: победитель +1 золотой в следующем ходу');
  }
  {
    const { G, P } = soloT(1153, 'hercules');
    G.omen = 'o_truce';
    P.board = []; P.hand = [];
    const x = put(G, P, 'gr_hoplite', 0); x.atk = 60; x.hp = 60;
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    const f = G.fights.find((y) => y.a === 0 || y.b === 0);
    ok(P.won === 1 && f.dmg === 1, 'Перемирие: урон на 2 меньше, но не меньше 1 (2 → 1)');
  }
  {
    const om = (o) => ({ om: o });
    const r1 = runCombat(sd([m('tk_hito')], om(['o_fire'])), sd([m('gr_hoplite', { atk: 1, hp: 5, kw: {} })], om(['o_fire'])), 2);
    ok(r1.w === 1 && ev(r1, 'hit').filter((e) => e.d === 1).length >= 2 && ev(r1, 'att').length === 0, 'Огненный дождь: 1 урона всем в начале боя');
    const a = m('gr_hoplite', { atk: 1, hp: 9, kw: {} }), b = m('gr_hoplite', { atk: 3, hp: 9, kw: {} });
    const r2 = runCombat(sd([a, b], Object.assign(om(['o_storm', 'o_venom', 'o_ghosts', 'o_hunt']), { tier: 3 })), sd([m('gr_hoplite', { atk: 0, hp: 50, kw: {} })]), 2);
    const kws = ev(r2, 'kw').filter((e) => e.v);
    ok(kws.some((e) => e.k === 'wind') && kws.some((e) => e.k === 'poison') && kws.some((e) => e.u === b.u && e.k === 'reborn'), 'Гроза, Змеиный яд, Призрачная ночь (крайнее правое)');
    ok(ev(r2, 'buf').some((e) => e.u === b.u && e.atk === 6 && e.hp === 12), 'Большая охота: самое сильное +3/+3 при таверне 3-го уровня');
  }
  {
    const { G, P } = soloT(1154, 'hercules');
    G.omen = 'o_heroes';
    eq(E.powerState(G, P).cost, HERO.hercules.power.cost - 1, 'Век героев: сила героя на 1 дешевле');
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
    put(G, P, 'sl_domovoy', 0);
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
  ok(E.OMEN_LIST.filter((o) => o.v === 11).length >= 10 && E.omenPool(10).every((o) => !o.v || o.v <= 10), 'Знамений правил версии 11 — 10+, в старых партиях их нет');
  // ---- Реликвии ----
  {
    eq([E.relicBonus('r_cloak', 1), E.relicBonus('r_cloak', 2), E.relicBonus('r_tower', 3), E.relicBonus('r_mirror', 1), E.relicBonus('r_mirror', 3), E.relicBonus('r_feather', 2), E.relicBonus('r_sword', 3)], [3, 5, 0, 0, 0, 4, 0], 'Прибавка реликвий: b и ступень');
    const { G, P } = soloT(1160, 'hercules');
    P.board = []; P.hand = [];
    const x = put(G, P, 'gr_hoplite', 0);
    E.attachRelic(G, P, x, { id: 'r_bones', lv: 1 });
    eq(x.dr, ['skel', 'skel'], 'Костяной амулет: два Призрачных воина');
    const y = put(G, P, 'no_draugr', 0);
    E.attachRelic(G, P, y, { id: 'r_tower', lv: 2 });
    ok(y.kw.taunt && y.hp === CARD.no_draugr.hp + 8 && y.atk === CARD.no_draugr.atk + 2, 'Башенный щит 2-й ступени: Провокация и +2/+8');
    const z = put(G, P, 'gr_hoplite', 0); z.rel = [{ id: 'r_loot', lv: 2 }];
    act(G, 0, { t: 'sell', u: x.u });
    eq(z.atk - CARD.gr_hoplite.atk, 2, 'Кошель мародёра 2-й ступени: после продажи +2/+2');
    z.rel = [{ id: 'r_lantern', lv: 1 }];
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    eq(P.freeRef, 1, 'Фонарь искателя: бесплатное обновление в начале хода');
    G.v = 10;
    let any = false;
    for (let i = 0; i < 40; i++) { E.offerRelics(G, P, 1); if (P.choice.opts.some((id) => RELIC[id].v)) any = true; }
    ok(!any, 'В партии версии 10 новых реликвий нет');
    P.choice = null;
  }
  {
    const big = m('gr_hoplite', { atk: 10, hp: 10, kw: {}, dr: ['mirror'] });
    const r = runCombat(sd([big]), sd([m('gr_hoplite', { atk: 30, hp: 100, kw: {} })]), 2);
    const s = ev(r, 'sum').find((e) => e.s === 0);
    ok(s && s.m.atk === 5 && s.m.hp === 5 && !Object.keys(s.m.kw).length && ev(r, 'sum').filter((e) => e.s === 0).length === 1, 'Зеркало-двойник: одна копия с половиной атаки и здоровья');
    const f = m('gr_hoplite', { atk: 2, hp: 50, kw: {}, rel: [{ id: 'r_fang', lv: 1 }] });
    const r2 = runCombat(sd([f]), sd([m('gr_hoplite', { atk: 0, hp: 50, kw: {} })]), 2);
    ok(ev(r2, 'buf').some((e) => e.u === f.u && e.atk === 4 && e.hp === 52), 'Клык вампира: после своей атаки +2/+2');
    const th = m('gr_hoplite', { atk: 1, hp: 50, kw: {}, rel: [{ id: 'r_thief', lv: 2 }] }), en = m('gr_hoplite', { atk: 7, hp: 50, kw: {} });
    const r3 = runCombat(sd([th]), sd([en]), 2);
    ok(ev(r3, 'buf').some((e) => e.u === en.u && e.atk === 3) && ev(r3, 'buf').some((e) => e.u === th.u && e.atk === 5), 'Перчатка вора 2-й ступени: забирает 4 атаки');
    const tt = m('gr_hoplite', { atk: 1, hp: 50, kw: {}, rel: [{ id: 'r_totem', lv: 1 }] }), k1 = m('gr_satyr', { atk: 1, hp: 50, kw: {} }), o1 = m('no_draugr', { atk: 1, hp: 50, kw: {} });
    const cw = m('no_berserk', { atk: 1, hp: 50, kw: {}, rel: [{ id: 'r_crownw', lv: 1 }] });
    const r4 = runCombat(sd([tt, k1, o1, cw]), sd([m('gr_hoplite', { atk: 0, hp: 50, kw: {} })]), 2);
    const bf = ev(r4, 'buf');
    ok(bf.some((e) => e.u === k1.u && e.hp === 51) && !bf.some((e) => e.u === o1.u && e.hp === 51), 'Тотем рода: +1/+1 только своей фракции');
    ok([tt, k1, o1, cw].every((x) => bf.some((e) => e.u === x.u && e.atk >= 2)), 'Корона полководца: всем +1/+0');
    const sk = m('gr_hoplite', { atk: 0, hp: 50, kw: {}, rel: [{ id: 'r_skull', lv: 1 }] });
    const r5 = runCombat(sd([m('gr_hoplite', { atk: 1, hp: 1, kw: {} }), sk]), sd([m('gr_hoplite', { atk: 5, hp: 200, kw: {} })]), 2);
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

// ---------- правила версии 12 (19.12.2026): Оборотни, Гильдия, Гномы, 7-й уровень ----------
console.log('Правила версии 12: Охота, вещи, Каменная кожа, 7-й уровень:');
{
  const NEWC = E.CARD_LIST.filter((c) => c.v === 12);
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null, rep: true, stack: true, ven: true }, o || {});
  const h0 = (o) => m('gr_hoplite', Object.assign({ atk: 0, hp: 1, kw: {} }, o || {}));
  ok(E.GAME_V === 12 && E.v12({ v: 12 }) && !E.v12({ v: 11 }), 'Правила версии 12');
  // ---- состав ----
  for (const t of ['in', 'me', 'cn']) {
    const cs = NEWC.filter((c) => c.tribe === t && !c.token);
    const tiers = [1, 2, 3, 4, 5, 6, 7].map((k) => cs.filter((c) => c.tier === k).length);
    ok(cs.length === 18 && tiers.slice(0, 6).every((k) => k >= 2) && tiers[6] === 2, `${E.TRIBES[t].name}: 16 новых существ + 2 на 7-м уровне (${tiers})`);
    ok(E.CARD_LIST.filter((c) => c.tribe === t && !c.token && !c.v).every((c) => c.gone === 12), `${E.TRIBES[t].name}: прежние существа — только в партиях версии 11 и раньше`);
    ok(E.HERO_LIST.filter((h) => h.tribe === t && h.v === 12).length === 2 && E.HERO_LIST.filter((h) => h.tribe === t && !h.gone).length === 2, `${E.TRIBES[t].name}: два новых героя`);
    ok(E.SPELL_LIST.filter((s) => s.tr === t && s.v === 12).length === 2, `${E.TRIBES[t].name}: два новых заклинания`);
    ok(E.tribePerk(t, 1, { v: 12 }).v === 12 && E.tribePerk(t, 2, { v: 12 }).v === 12 && E.tribePerk(t, 1, { v: 11 }).v === 11, `${E.TRIBES[t].name}: новые Дары в версии 12, прежние — в 11`);
  }
  const T7N = NEWC.filter((c) => c.tier === 7).map((c) => c.id);
  ok(T7N.length === 26 && E.TRIBE_IDS.concat(['ne']).every((t) => T7N.filter((id) => CARD[id].tribe === t).length === 2), '26 новых существ 7-го уровня, по два у каждой фракции и у Наёмников');
  ok(E.CARD_LIST.filter((c) => c.tier === 7 && !c.v).every((c) => c.gone === 12), 'Прежние существа 7-го уровня — только в партиях версии 11 и раньше');
  // ---- пул и герои по версии партии ----
  {
    let bad12 = 0, bad11 = 0, heroes12 = 0, heroes11 = 0;
    for (let s = 0; s < 40; s++) {
      const G = newGame({ seed: 12000 + s, players: NAMES8(), tribes: E.TRIBE_IDS.slice() });
      const G11 = newGame({ seed: 12000 + s, players: NAMES8(), tribes: E.TRIBE_IDS.slice(), v: 11 });
      for (const id of Object.keys(G.pool)) if (CARD[id].gone) bad12++;
      for (const id of Object.keys(G11.pool)) if (CARD[id].v === 12) bad11++;
      for (const p of G.players) for (const id of p.heroOpts.concat(p.hero ? [p.hero] : [])) if (HERO[id].gone) heroes12++;
      for (const p of G11.players) for (const id of p.heroOpts.concat(p.hero ? [p.hero] : [])) if (HERO[id].v === 12) heroes11++;
    }
    ok(!bad12 && !bad11, 'Пул партии — только карты её версии правил (новая — без прежних, версии 11 — без новых)');
    ok(!heroes12 && !heroes11, 'Герои партии — только своей версии правил');
    const G = newGame({ seed: 12100, players: NAMES8(), tribes: ['in', 'me', 'cn', 'gr', 'no'] });
    ok(NEWC.filter((c) => ['in', 'me', 'cn'].includes(c.tribe) && !c.token).every((c) => G.pool[c.id] === RULES.copies[c.tier]), 'Новые существа трёх фракций — в пуле новой партии');
    const P = G.players[0]; act(G, 0, { t: 'hero', id: P.heroOpts[0] }); P.tier = 6;
    const got = new Set();
    for (let i = 0; i < 300; i++) { E.rollShop(G, P, true, true); for (const x of P.shop) if (x.sp) got.add(x.id); }
    ok([...got].every((id) => !E.SPELL[id].item && !E.SPELL[id].gone), 'В витрине нет вещей и прежних заклинаний трёх фракций');
    ok(['sp_bloodmoon', 'sp_order', 'sp_stonerune'].every((id) => got.has(id)), 'Новые заклинания фракций выпадают');
    let qbad = 0;
    for (let i = 0; i < 200; i++) { const p = G.players[i % 8]; p.board = []; E.offerQuests(G, p); if (p.choice.opts.some((o) => E.QUEST[o.id].gone)) qbad++; }
    ok(!qbad, 'Подвиги новой партии — без прежних задач трёх фракций');
  }
  // ---- Каменная кожа ----
  {
    const g = m('dw_guard', { atk: 0, hp: 10 });
    const r = runCombat(sd([g]), sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), 3);
    ok(ev(r, 'hit').filter((h) => h.u === g.u).every((h) => h.d === 3 && h.st), 'Каменная кожа: 5 урона → 3');
    const g2 = m('dw_guard', { atk: 0, hp: 10 });
    const r2 = runCombat(sd([g2]), sd([m('gr_hoplite', { atk: 1, hp: 50, kw: {} })]), 3);
    ok(ev(r2, 'hit').filter((h) => h.u === g2.u).every((h) => h.d === 1), 'Каменная кожа: 1 урон остаётся 1');
    const g3 = m('dw_guard', { atk: 0, hp: 10 });
    const r3 = runCombat(sd([g3]), sd([m('gr_hoplite', { atk: 1, hp: 50, kw: { poison: 1 } })]), 3);
    ok(ev(r3, 'die').some((d) => d.u === g3.u), 'Каменная кожа: Яд всё равно убивает');
    // Хозяин горы: сбережённое получает атаковавший
    const lord = m('dw_lord'), att = m('gr_hoplite', { atk: 6, hp: 50, kw: {} });
    const r4 = runCombat(sd([lord]), sd([att]), 4);
    ok(ev(r4, 'zap').some((z) => z.k === 'stone' && z.t === att.u) && ev(r4, 'hit').some((h) => h.u === att.u && h.d === 3), 'Хозяин горы: 6 урона → 3 ему, 3 — атаковавшему');
    // закалка: Бывалый гном навсегда +1/+1, до 2 раз
    const hd = m('dw_hardened', { atk: 0, hp: 40 });
    const r5 = runCombat(sd([hd]), sd([m('gr_hoplite', { atk: 2, hp: 99, kw: {} })]), 5);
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
    const r5 = runCombat(sd([m('gr_hoplite', { atk: 5, hp: 50, kw: {} })]), sd([h0()]), 1);
    ok(!Object.keys(r5.perm[0]).length && !r5.prey[0], 'Без Охоты убийство ничего не даёт навсегда');
    // Король волков: убитые охотниками не срабатывают
    const k = m('iw_pup', { atk: 5, hp: 50 });
    const r6 = runCombat(sd([k, m('iw_wolfking', { atk: 0 })]), sd([m('gr_hoplite', { atk: 0, hp: 1, kw: { reborn: 1 } })]), 2);
    ok(ev(r6, 'mute').length === 1 && !ev(r6, 'sum').length, 'Король волков: убитое охотником не возрождается');
    // Неутомимый охотник: убив, атакует снова
    const et = m('iw_eternal');
    const r7 = runCombat(sd([et]), sd([h0(), h0(), h0()]), 1);
    const at7 = ev(r7, 'att').filter((a) => a.u === et.u);
    const all7 = ev(r7, 'att'), i7 = all7.findIndex((a) => a.u === et.u);
    ok(at7.length === 3 && all7.slice(i7, i7 + 3).every((a) => a.u === et.u), 'Неутомимый охотник: убил — сразу атакует снова');
    // Кровожадный зверь: убив, восстанавливает здоровье
    const bb = m('iw_bloodbeast');
    const r8 = runCombat(sd([bb]), sd([m('gr_hoplite', { atk: 3, hp: 1, kw: {} })]), 1);
    ok(ev(r8, 'heal').some((h) => h.u === bb.u), 'Кровожадный зверь: убив, восстанавливает здоровье');
    // Добыча и рост навсегда — в партии
    const { G, P } = soloT(12200, 'athena', 12);
    P.board = []; P.hand = [];
    const dire = put(G, P, 'iw_dire', 0);
    for (const p of G.players) if (p !== P) { p.board = [put(G, p, 'gr_hoplite', 0), put(G, p, 'gr_hoplite', 0)]; for (const x of p.board) { x.atk = 0; x.hp = 1; x.kw = {}; } }
    for (const p of G.players) p.ready = true;
    resolveRound(G);
    ok(P.prey === 2 && dire.atk === 6 && dire.hp === 6, 'После боя: Охота оставила +2/+2 навсегда, Добыча 2');
    ok(viewFor(G, 0).me.prey === 2, 'Добыча видна игроку');
  }
  // ---- вещи ----
  {
    const { G, P } = soloT(12300, 'athena', 12);
    P.board = []; P.hand = [];
    const R = E.recruitCtx(G, P, null);
    const a = put(G, P, 'gr_hoplite', 0), b = put(G, P, 'gr_hoplite', 0);
    const it = R.forge('it_sword');
    ok(it && P.hand.includes(it) && it.sp, 'Куёт вещь — она в руке');
    const a0 = a.atk, c0 = P.casts || 0;
    ok(act(G, 0, { t: 'play', u: it.u, tg: a.u }).ok && a.atk === a0 + 3 && a.eq.length === 1 && !P.hand.includes(it), 'Надеть Меч: +3 к атаке, вещь на существе');
    ok((P.casts || 0) === c0, 'Вещь — не заклинание (счётчик заклинаний не растёт)');
    const am = R.forge('it_amulet');
    act(G, 0, { t: 'play', u: am.u, tg: b.u });
    ok(b.kw.shield && b.eq.length === 1, 'Талисман: Щит');
    // без стола надеть нельзя
    const { G: G2, P: P2 } = soloT(12301, null, 12);
    P2.board = []; P2.hand = [];
    const it2 = E.recruitCtx(G2, P2, null).forge('it_mail');
    ok(!act(G2, 0, { t: 'play', u: it2.u }).ok && P2.hand.includes(it2), 'Без существа на столе вещь не надеть');
    // Портной, Гильдейский боец, Носильщик, Продавец доспехов
    P.board = []; P.hand = [];
    const tl = put(G, P, 'mg_tailor', 0), fg = put(G, P, 'mg_fighter', 0), pt = put(G, P, 'mg_porter', 0), dl = put(G, P, 'mg_dealer', 0);
    const fa = fg.atk, pa = pt.atk, g0 = P.gold;
    const s1 = R.forge('it_sword'); act(G, 0, { t: 'play', u: s1.u, tg: fg.u });
    ok(fg.atk === fa + 3 + 1 + 2 && pt.atk === pa + 1 && P.gold === g0 + 1, 'Меч на Гильдейского бойца: +3, Портной +1, сам +2; Носильщик +1; Продавец доспехов +1 золотой');
    for (let i = 0; i < 3; i++) { const x = R.forge('it_mail'); act(G, 0, { t: 'play', u: x.u, tg: tl.u }); }
    ok(P.gold === g0 + 2, 'Продавец доспехов: не больше 2 золотых за ход');
    // Старьёвщик: продали существо с вещами — вещи в руку
    P.board = []; P.hand = [];
    put(G, P, 'mg_junk', 0); const v = put(G, P, 'gr_hoplite', 0);
    const s2 = R.forge('it_sword'); act(G, 0, { t: 'play', u: s2.u, tg: v.u });
    act(G, 0, { t: 'sell', u: v.u });
    ok(P.hand.some((x) => x.id === 'it_sword'), 'Старьёвщик: вещи проданного возвращаются в руку');
    // Великий мастер: копия соседям
    P.board = []; P.hand = [];
    const l1 = put(G, P, 'gr_hoplite', 0), mid = put(G, P, 'gr_hoplite', 0), r1 = put(G, P, 'gr_hoplite', 0); put(G, P, 'mg_great', 0);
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
    const e1 = m('gr_hoplite', { atk: 1, hp: 5, kw: {}, eq: [{ id: 'it_sword', a: 3, h: 0 }, { id: 'it_mail', a: 0, h: 4 }] });
    const ch = m('mg_champion');
    const r6 = runCombat(sd([e1, m('mg_quarter'), ch]), sd([m('gr_hoplite', { atk: 0, hp: 99, kw: {} })]), 2);
    ok(ev(r6, 'buf').some((x) => x.u === e1.u && x.atk === 3) && ev(r6, 'buf').some((x) => x.u === ch.u && x.atk === CARD.mg_champion.atk + 4), 'Интендант: +1/+1 за вещь; Чемпион гильдии: +2/+2 за каждую вещь');
    ok(E.ITEM_LIST.length === 8 && E.ITEM_LIST.every((x) => E.SPELL[x.id] && E.SPELL[x.id].item), 'Вещей восемь, в руке они лежат как карты');
  }
  // ---- 7-й уровень: новые правила ----
  {
    const big = (o) => m('gr_hoplite', Object.assign({ atk: 0, hp: 99, kw: {} }, o || {}));
    // Великий мечник: и по соседям цели
    const cl = m('gr_cleaver');
    const ts = [big(), big(), big()];
    const r1 = runCombat(sd([cl]), sd(ts), 1);
    const first = ev(r1, 'att').find((a) => a.u === cl.u);
    const hitBy = ev(r1, 'hit').filter((h) => h.d === 9).length;
    ok(first && hitBy >= 2, 'Великий мечник: бьёт цель и её соседей');
    // Звёздный лучник: без ответного удара
    const sb = m('sl_starbow');
    const r2 = runCombat(sd([sb]), sd([m('gr_hoplite', { atk: 5, hp: 99, kw: {} })]), 1);
    const i2 = r2.log.findIndex((e) => e.e === 'att' && e.u === sb.u);
    const j2 = r2.log.findIndex((e, j) => j > i2 && e.e === 'att');
    ok(i2 >= 0 && !r2.log.slice(i2, j2 < 0 ? undefined : j2).some((e) => e.e === 'hit' && e.u === sb.u), 'Звёздный лучник: атакуя, не получает ответного урона');
    // Небесный заступник: первые 3 атаки по другим — на себя
    const wd = m('eg_warden'), wk = m('gr_hoplite', { atk: 0, hp: 50, kw: {} });
    const r3 = runCombat(sd([wk, wd]), sd([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), 1);
    const ta = ev(r3, 'att').filter((a) => a.u !== wk.u && a.u !== wd.u).map((a) => a.t);
    ok(ta.slice(0, 3).every((t) => t === wd.u), 'Небесный заступник: первые 3 атаки противника — на себя');
    // Небесный паладин: Щит на два удара
    const pl = m('eg_paladin');
    const r4 = runCombat(sd([pl]), sd([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), 1);
    ok(ev(r4, 'kw').some((e) => e.u === pl.u && e.k === 'shield' && e.v === 2), 'Небесный паладин: Щиты выдерживают два удара');
    // Рыцарь-поединщик
    const du = m('gr_duelist'), strong = m('gr_hoplite', { atk: 7, hp: 3, kw: {} });
    const r5 = runCombat(sd([du]), sd([big(), strong]), 1);
    const j5 = r5.log.findIndex((e) => e.e === 'att' && e.u !== du.u);
    ok(ev(r5, 'die').some((d) => d.u === strong.u) && (j5 < 0 || r5.log.findIndex((e) => e.e === 'die' && e.u === strong.u) < j5), 'Рыцарь-поединщик: в начале боя убивает в поединке самое сильное по атаке');
    // Последний берсерк
    const ls = m('no_last');
    const r6 = runCombat(sd([h0({ hp: 1 }), ls]), sd([m('gr_hoplite', { atk: 1, hp: 99, kw: {} })]), 1);
    ok(ev(r6, 'buf').some((e) => e.u === ls.u && e.atk === 16) && ev(r6, 'kw').some((e) => e.u === ls.u && e.k === 'wind'), 'Последний берсерк: один на столе — +8/+8 и Ярость');
    // Вождь павших
    const fv = h0({ hp: 1 });
    const r7 = runCombat(sd([fv, m('no_fallenchief')]), sd([m('gr_hoplite', { atk: 3, hp: 99, kw: {} })]), 1);
    ok(r7.perm[0][fv.u] && r7.perm[0][fv.u].a === 2, 'Вождь павших: погибшие навсегда +2/+2');
    // Костяной царь и Хозяин склепа
    const r8 = runCombat(sd([m('jp_boneking')]), sd([h0(), h0()]), 1);
    ok(ev(r8, 'sum').filter((x) => x.m.id === 'tk_hito').length === 2, 'Костяной царь: гибель существа противника — Скелет');
    const cr = m('jp_cryptlord'), dd = m('no_einherjar');
    const r9 = runCombat(sd([cr, m('gr_hoplite', { atk: 0, hp: 1, kw: { reborn: 0 }, dr: ['skel'] })]), sd([m('gr_hoplite', { atk: 2, hp: 99, kw: {} })]), 1);
    const sm = ev(r9, 'sum').map((x) => x.m.u);
    ok(!sm.length || ev(r9, 'att').some((a) => sm.includes(a.u)), 'Хозяин склепа: призванные сразу атакуют');
    // Ведьма возмездия
    const vk = m('gr_hoplite', { atk: 4, hp: 1, kw: {} }), kl = m('gr_hoplite', { atk: 5, hp: 50, kw: {} });
    const r10 = runCombat(sd([vk, m('az_vengeance', { atk: 0 })]), sd([kl]), 1);
    ok(ev(r10, 'zap').some((z) => z.f === vk.u && z.t === kl.u), 'Ведьма возмездия: погибший бьёт убийцу на свою атаку');
    // Огненный маг
    const fm = m('ce_firemage'), tgt = big();
    const r11 = runCombat(sd([fm], { casts: 7 }), sd([tgt]), 1);
    ok(ev(r11, 'hit').some((h) => h.u === tgt.u && h.d === 7), 'Огненный маг: урон по числу заклинаний');
    // Чёрный дракон
    const bd = m('pe_black'), weak = m('gr_hoplite', { atk: 2, hp: 3, kw: {} });
    const r12 = runCombat(sd([bd]), sd([big(), weak]), 1);
    ok(ev(r12, 'die').some((d) => d.u === weak.u) && ev(r12, 'buf').some((e) => e.u === bd.u && e.atk === 12 && e.hp === 13), 'Чёрный дракон: поглощает самое слабое и забирает его числа');
    // Капитан абордажа
    const bo = m('po_boarder'), wk2 = m('gr_hoplite', { atk: 1, hp: 1, kw: {} });
    const r13 = runCombat(sd([bo]), sd([big(), wk2]), 1);
    ok(ev(r13, 'sum').some((x) => x.s === 0 && x.m.id === 'gr_hoplite'), 'Капитан абордажа: слабое существо противника переходит на вашу сторону');
    // Двойник
    const db = m('ne_double'), tc = m('gr_hoplite', { atk: 20, hp: 20, kw: { taunt: 1 } });
    const r14 = runCombat(sd([db]), sd([tc]), 1);
    ok(ev(r14, 'xf').some((x) => x.u === db.u && x.m.atk === 20 && x.m.kw.taunt), 'Двойник: становится копией самого сильного существа противника');
    // каждое новое существо 7-го уровня — в бою с полным столом без ошибок
    let bad = 0;
    for (const [i, id] of T7N.entries()) for (const g of [0, 1]) {
      try {
        const a = [m(id, { g }), m('iw_pup'), m('dw_guard'), m('gr_hoplite')], b = [m('no_einherjar'), m('eg_bennu'), m(T7N[(i + 5) % 26]), m('dw_lord')];
        const r = runCombat(sd(a), sd(b), 300 + i * 2 + g);
        if (r.log[r.log.length - 1].e !== 'end') bad++;
      } catch (err) { bad++; console.log(id, err); }
    }
    eq(bad, 0, 'Каждое новое существо 7-го уровня в бою (и золотое) — без ошибок');
  }
  // ---- 7-й уровень в таверне ----
  {
    const { G, P } = soloT(12400, 'athena', 12);
    P.board = []; P.hand = []; P.tier = 7;
    // Хозяйка шабаша: продажа дороже
    put(G, P, 'az_mistress', 0); const sv = put(G, P, 'gr_hoplite', 0);
    const g0 = P.gold; act(G, 0, { t: 'sell', u: sv.u });
    ok(P.gold === g0 + RULES.sell + 1, 'Хозяйка шабаша: +1 золотой за продажу');
    // Владычица рощи: усиление — соседям +1/+1
    P.board = []; const n1 = put(G, P, 'gr_hoplite', 0), c = put(G, P, 'gr_hoplite', 0), n2 = put(G, P, 'gr_hoplite', 0); put(G, P, 'sl_grovelady', 0);
    const x0 = n1.atk; E.recruitCtx(G, P, null).buff(c, 2, 2);
    ok(n1.atk === x0 + 1 && n2.atk === x0 + 1, 'Владычица рощи: соседи усиленного +1/+1 (без цепочки)');
    // Хранитель свитков: заклинания дешевле
    P.board = []; put(G, P, 'ce_scrollkeeper', 0);
    E.rollShop(G, P, true, true);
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
    const { G, P } = soloT(12500, 'athena', 12);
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
      const { G, P } = soloT(12600, 'athena', 12);
      P.board = []; P.hand = [];
      if (warden) { const w = put(G, P, 'dw_warden', 0); w.atk = 0; w.hp = 1; }
      for (const p of G.players) if (p !== P) { p.tier = 4; p.board = [put(G, p, 'gr_hoplite', 0), put(G, p, 'gr_hoplite', 0), put(G, p, 'gr_hoplite', 0)]; for (const x of p.board) { x.atk = 5; x.hp = 50; } }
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
    const g1 = m('gr_hoplite', { atk: 0, hp: 9, kw: {} });
    const r = runCombat(sd([g1], { hero: 'grimbold', pw: 'grimbold' }), sd([m('gr_hoplite', { atk: 4, hp: 99, kw: {} })]), 1);
    ok(ev(r, 'kw').some((e) => e.u === g1.u && e.k === 'stone') && ev(r, 'hit').filter((h) => h.u === g1.u).every((h) => h.d === 2), 'Гримбольд: крайнее левое — Каменная кожа в начале боя');
    const k = m('gr_hoplite', { atk: 5, hp: 99, kw: {} });
    const r2 = runCombat(sd([k], { hero: 'ranulf', pw: 'ranulf2' }), sd([h0()]), 1);
    ok(r2.perm[0][k.u] && r2.perm[0][k.u].a === 1 && r2.perm[0][k.u].h === 0, 'Ранульф («Кровь стаи»): убийство — навсегда +1/+0');
    const k5 = m('gr_hoplite', { atk: 5, hp: 999, kw: {} });
    const r2b = runCombat(sd([k5], { hero: 'ranulf', pw: 'ranulf2' }), sd([h0(), h0(), h0(), h0(), h0()]), 1);
    ok(r2b.perm[0][k5.u] && r2b.perm[0][k5.u].a === 3, 'Ранульф («Кровь стаи»): не больше 3 раз за бой');
    const { G, P } = soloT(12700, 'konrad', 12);
    P.pw = 0; P.board = []; P.hand = []; P.gold = 5;
    ok(act(G, 0, { t: 'power' }).ok && P.hand.some((x) => E.ITEM[x.id]), 'Конрад: куёт вещь');
    const { G: G2, P: P2 } = soloT(12701, 'rowena', 12);
    P2.pw = 0; P2.board = []; P2.hand = []; P2.gold = 5; P2.tier = 3;
    ok(act(G2, 0, { t: 'power' }).ok && P2.board.some((x) => x.id === 'tk_wolfpet' && x.atk === 3 && x.kw.hunt), 'Ровена: Волк-спутник с Охотой по уровню таверны');
  }
  // ---- Дары и Подвиги ----
  {
    const st = m('dw_guard', { atk: 0, hp: 9 });
    const r = runCombat(sd([st], { perk: { sh: 0, a: 0, h: 0, dr: 0, stone: 1 } }), sd([m('gr_hoplite', { atk: 0, hp: 99, kw: {} })]), 1);
    ok(ev(r, 'buf').some((e) => e.u === st.u && e.atk === 2 && e.hp === 11), 'Дар «Недра»: Каменной коже +2/+2 в начале боя');
    const { G, P } = soloT(12800, 'athena', 12);
    P.board = []; P.hand = [];
    const t = put(G, P, 'gr_hoplite', 0);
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
    for (const [i, c] of NEWC.filter((x) => !x.token).entries()) for (const g of [0, 1]) {
      try {
        const { G, P } = soloT(13000 + i * 2 + g, 'athena', 12);
        P.tier = 7; P.board = []; P.hand = [];
        for (const id of ['gr_hoplite', 'iw_pup', 'dw_guard']) put(G, P, id, 0);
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
    eq(bad, 0, 'Каждое новое существо версии 12 (и золотое): Клич, бой, продажа — без ошибок, пул сходится');
  }
  // ---- сохранённая партия версии 11 доигрывается по-старому ----
  {
    const G = newGame({ seed: 12900, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: 2 })), v: 11, tribes: ['in', 'me', 'cn', 'gr', 'no'] });
    let guard = 0, newSeen = 0;
    while (G.phase === 'recruit' && guard++ < 60) {
      resolveRound(G);
      for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop)) if ((x.sp ? E.SPELL[x.id] : CARD[x.id]).v === 12) newSeen++;
    }
    ok(G.v === 11 && !newSeen, 'Партия версии 11: новых карт и вещей не появляется');
  }
}

// ---------- аудит карт 22.12.2026: текст = поведение ----------
console.log('Аудит карт (22.12.2026):');
{
  const sd = (board, o) => Object.assign({ board, tier: 1, hero: null, rep: true, stack: true, ven: true }, o || {});
  const hop = (atk, hp, o) => m('gr_hoplite', Object.assign({ atk, hp, kw: {} }, o || {}));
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
  for (const id of ['eg_paladin', 'ne_briar', 'sl_znakharka', 'mg_junk']) ok(!/ещё раз/.test(E.cardText(id, 1)), `${CARD[id].name}, золотой: без «срабатывает ещё раз»`);
  ok(/на 2 золотых/.test(E.cardText('az_mistress', 1)) && /Первые 6 атак /.test(E.cardText('eg_warden', 1)), 'Золотые Хозяйка шабаша и Небесный заступник — верные числа и падежи');
  // таверна
  const { G, P } = soloT(12700, 'hercules', 12);
  const R = E.recruitCtx(G, P, null);
  const clean = () => { P.board = []; P.hand = []; P.perks = []; };
  clean();
  put(G, P, 'mg_dealer', 0); put(G, P, 'mg_dealer', 0);
  const g0 = P.gold;
  for (let i = 0; i < 3; i++) { const it = R.forge('it_mail'); act(G, 0, { t: 'play', u: it.u, tg: P.board[0].u }); }
  eq(P.gold - g0, 4, 'Два Продавца доспехов: каждый до 2 золотых за ход');
  clean();
  put(G, P, 'mg_junk', 1); put(G, P, 'mg_junk', 0); put(G, P, 'mg_great', 0);
  const a = put(G, P, 'gr_hoplite', 0), b = put(G, P, 'gr_nymph', 0);
  { const it = R.forge('it_sword'); act(G, 0, { t: 'play', u: it.u, tg: a.u }); }
  act(G, 0, { t: 'sell', u: b.u });
  eq(P.hand.length, 0, 'Старьёвщик: копии Великого мастера в руку не возвращаются');
  act(G, 0, { t: 'sell', u: a.u });
  eq(P.hand.filter((x) => x.id === 'it_sword').length, 1, 'Два Старьёвщика: вещь возвращается один раз');
  // «Продать · +N» — столько, сколько даст движок
  clean();
  P.perks = ['p_sell']; P.sold = 0;
  const am = put(G, P, 'az_mistress', 0), h1 = put(G, P, 'gr_hoplite', 0), h2 = put(G, P, 'gr_hoplite', 0);
  for (const x of [h1, h2, am]) {
    const v = E.viewFor(G, 0), want = E.sellGold(v, v.me, x), was = P.gold;
    act(G, 0, { t: 'sell', u: x.u });
    eq(P.gold - was, want, `Кнопка «Продать» показывает верное число (${want})`);
  }
  // цена заклинания на карточке и при покупке — одна
  clean();
  put(G, P, 'ce_bard', 0); E.rollShop(G, P, true, true);
  { const sp = P.shop.find((x) => x.sp); eq(E.viewFor(G, 0).me.spCost[sp.u], E.buyCost(P, sp, G), 'Цена заклинания в витрине — со скидкой'); }
  // золото, полученное в «В конце хода», не пропадает; одно и то же золото не переносится дважды
  {
    const { G: H, P: Q } = soloT(12710, 'sadko', 12);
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
    const add = (what, x) => { if (x && x.name && !x.gone) all.push([x.name.toLowerCase(), what]); };
    E.CARD_LIST.concat(E.SPELL_LIST).forEach((x) => add('карта', x));
    E.HERO_LIST.filter((h) => !h.gone).forEach((h) => { add('герой', h); add('сила', h.power); add('сила', h.power2); });
    E.PERK_LIST.forEach((x) => add('Дар', x)); E.QUEST_LIST.filter((q) => !q.old).forEach((x) => add('Подвиг', x)); E.OMEN_LIST.forEach((x) => add('знамение', x)); E.RELIC_LIST.forEach((x) => add('реликвия', x));
    const seen = new Map(), dup = [];
    for (const [n, w] of all) { if (seen.has(n)) dup.push(`«${n}» — ${seen.get(n)} и ${w}`); else seen.set(n, w); }
    ok(all.length > 400 && !dup.length, `Имена не повторяются (${all.length}) ${dup.join('; ')}`);
  }
  // Раскопки по фракции: не хватило её существ — заголовок не обещает лишнего
  {
    const { G: H, P: Q } = soloT(12720, 'hercules', 12);
    for (const id of E.POOL_IDS) if (CARD[id].tribe === 'gr') H.pool[id] = 0;
    Q.disc = null; Q.discQ = []; E.discover(H, Q, { tribe: 'gr' });
    eq(Q.discT, 'существо', 'Раскопки: существ фракции не осталось — в заголовке просто «существо»');
    E.poolReturn && Q.disc.forEach((x) => E.poolReturn(H, x)); H.pool.gr_hoplite = 3; Q.disc = null; E.discover(H, Q, { tribe: 'gr' });
    ok(/ или другое$/.test(Q.discT), `Раскопки: осталось одно — «${Q.discT}»`);
  }
  // Хранитель свитков: обновление меняет столько же заклинаний, сколько было
  clean(); P.tier = 3; E.rollShop(G, P, true, true);
  put(G, P, 'ce_scrollkeeper', 0); R.addSpell(); R.addSpell();
  { const k = P.shop.filter((x) => x.sp).length, us = P.shop.filter((x) => x.sp).map((x) => x.u); E.rollShop(G, P, true); const now = P.shop.filter((x) => x.sp); ok(now.length === k && now.every((x) => !us.includes(x.u)), `Хранитель свитков: ${k} заклинания заменились на ${now.length} новых`); }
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
      if (p.alive && (p.board.some((x) => x.hp <= 0) || p.shop.length > 8 || (p.hero !== 'scheherazade' && p.shop.filter((x) => !x.sp).length > RULES.shopSize[p.tier] + (p.hero === 'hermes' ? 1 : 0)))) { bad++; console.log('  витрина/стол', g, G.round, p.hero, p.shop.map((x) => x.id + (x.sp ? '*' : '')).join(' '), p.board.filter((x) => x.hp <= 0).map((x) => x.id).join(' ')); }
    }
    if (poolTotal(G) !== pool0(G)) { bad++; console.log('  пул разошёлся в партии', g, 'ход', G.round); break; }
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
console.log('  победы по фракции: ' + pct(Object.fromEntries(Object.entries(tribes).map(([k, v]) => [E.TRIBES[k].name, v]))));
console.log('  победы по герою: ' + pct(Object.fromEntries(Object.entries(heroes).map(([k, v]) => [HERO[k].name, v]))));

console.log(fails ? `\nНе прошли: ${fails} (прошли ${passed})` : `\nВсё прошло: ${passed} проверок`);
process.exit(fails ? 1 : 0);
