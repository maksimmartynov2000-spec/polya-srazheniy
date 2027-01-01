// Партии ботов для tests/engine.js — в рабочих потоках, рядом с остальными проверками (так прогон в несколько раз короче).
// Задание: { kind, from, to }; ответ — { bad, msgs, … }. kind: plain — обычные партии, mods — со всеми переключателями, smart — боты разного умения.
const { parentPort } = require('worker_threads');
const { load } = require('./load');
const E = load();
const { CARD, RULES, runCombat, newGame, resolveRound, viewFor, POOL_IDS } = E;
const ALL = Object.fromEntries(E.MOD_KEYS.map((k) => [k, 1]));
const poolTotal = (G) => {
  let n = 0;
  for (const id of POOL_IDS) n += G.pool[id] || 0;
  const cnt = (x) => (CARD[x.id].token ? 0 : x.g ? 3 : 1);
  for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop, p.disc || [], (p.owe || []).filter((o) => o.m).map((o) => o.m))) if (!x.sp) { n += cnt(x); for (const y of x.mg || []) n += cnt(y); }
  return n;
};
const pool0 = (G) => POOL_IDS.filter((id) => E.tribesOf(CARD[id]).some((t) => t === 'ne' || G.tribes.includes(t))).reduce((s, id) => s + RULES.copies[CARD[id].tier], 0);
const eight = (f) => Array.from({ length: 8 }, (_, i) => Object.assign({ name: 'Б' + i }, f(i)));
// что должно быть верно после каждого хода
function look(G, err) {
  for (const p of G.players) {
    if (p.gold < 0 || p.board.length > E.boardMax(p) || p.hand.length > RULES.maxHand) err(`золото/места/рука: ${p.gold} ${p.board.length} ${p.hand.length}`);
    if (p.hp > RULES.hp || (p.alive && p.hp < 1)) err('здоровье ' + p.hp);
    for (const x of p.board.concat(p.hand)) if (!x.sp && (!Number.isFinite(x.atk) || !Number.isFinite(x.hp) || (x.eq || []).some((e) => !Number.isFinite(e.a) || !Number.isFinite(e.h)))) err('не числа: ' + JSON.stringify(x));
    if (p.alive && p.board.some((x) => x.hp <= 0)) err('на столе мёртвые: ' + p.board.filter((x) => x.hp <= 0).map((x) => x.id));
    const max = RULES.shopSize[p.tier] + (E.pwN(p, 'hermes') ? 1 : 0) + (E.omenOn(G, 'o_wide') ? 1 : 0);
    if (p.alive && (p.shop.length > (G.mods ? 9 : 8) || (!['scheherazade', 'gretta', 'lukan'].includes(p.hero) && p.shop.filter((x) => !x.sp).length > max))) err(`витрина ${p.hero} ${p.shop.map((x) => x.id)}`);
  }
  if (poolTotal(G) !== pool0(G)) err('пул разошёлся');
  const us = new Set();
  for (const p of G.players) for (const x of p.board.concat(p.hand, p.shop)) { if (us.has(x.u)) err('повтор номера ' + x.u); us.add(x.u); }
}
function play(opts, err, each) {
  const G = newGame(opts);
  for (let k = 0; G.phase === 'recruit' && k < 80; k++) { if (each) each(G, k); resolveRound(G); look(G, (t) => err(`партия ${opts.seed}, ход ${G.round}: ${t}`)); }
  if (G.phase !== 'over') err(`партия ${opts.seed} не закончилась`);
  if (G.players.map((p) => p.place).sort((a, b) => a - b).join() !== '1,2,3,4,5,6,7,8') err(`партия ${opts.seed}: места не 1…8`);
  JSON.parse(JSON.stringify(viewFor(G, 0)));
  return G;
}
const KIND = {
  plain(g, S, err) {
    const G = play({ seed: 1000 + g, players: eight((i) => ({ bot: 1 + (i % 3) })) }, err);
    const w = G.players.find((p) => p.place === 1), tc = {}, inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
    for (const x of w.board) inc(tc, CARD[x.id].tribe);
    inc(S.won, w.bot); inc(S.heroes, w.hero); inc(S.tribes, Object.keys(tc).sort((a, b) => tc[b] - tc[a])[0]);
    S.rounds += G.round; S.maxR = Math.max(S.maxR, G.round);
  },
  mods(g, S, err) {
    const G = play({ seed: 4000 + g, players: eight((i) => ({ bot: 1 + (i % 3) })), mods: ALL }, err);
    for (const p of G.players) { if (p.quest) S.quests++; if (p.quest && p.quest.done) S.done++; S.boons += (p.perks || []).length; if (p.grow) S.grow++; }
    S.guests += (G.guests || []).length;
  },
  same(g, S, err) {
    const o = () => ({ seed: 5 + g, players: eight(() => ({ bot: 3 })), mods: g % 2 ? ALL : null });
    if (JSON.stringify(play(o(), err)) !== JSON.stringify(play(o(), err))) err('партия с тем же зерном пошла иначе');
  },
  smart(g, S, err) {
    const SK = [0.95, 0.75, 0.45];
    const G = play({ seed: 91000 + g, players: eight((i) => ({ bot: 3, botSk: SK[(i + g) % 3], botStyle: 'bal' })), mods: g % 2 ? ALL : null }, err, (G, k) => {
      const [a, b] = G.players.filter((p) => p.alive && p.board.length).slice(0, 2);
      if (a && b) {
        const s = (p) => E.clone(E.fightSide(G, p)), T = (x) => JSON.stringify([x.w, x.dmg, x.perm, x.grave, x.loot, x.heal]);
        if (T(runCombat(s(a), s(b), 77 + k)) !== T(runCombat(s(a), s(b), 77 + k, true))) S.quiet++;
      }
      // после хода у сильного бота нет ни невыбранных Раскопок, ни Дара, а живой стол к 5-му ходу не пуст
      for (const p of G.players) if (p.alive && p.botSk >= E.SMART_SK && (p.disc || p.choice || (G.round >= 5 && !p.board.length))) S.stuck++;
    });
    for (const p of G.players) { const i = SK.indexOf(p.botSk); S.pl[i] += p.place; S.cnt[i]++; }
  },
};
const ZERO = {
  plain: () => ({ won: {}, heroes: {}, tribes: {}, rounds: 0, maxR: 0 }), mods: () => ({ quests: 0, done: 0, boons: 0, grow: 0, guests: 0 }), same: () => ({}),
  smart: () => ({ pl: [0, 0, 0], cnt: [0, 0, 0], quiet: 0, stuck: 0 }),
};
parentPort.on('message', ({ kind, from, to }) => {
  const S = Object.assign({ kind, n: to - from, bad: 0, msgs: [] }, ZERO[kind]());
  const err = (t) => { S.bad++; if (S.msgs.length < 5) S.msgs.push(t); };
  for (let g = from; g < to; g++) { try { KIND[kind](g, S, err); } catch (e) { err(`партия ${g}: ${e.stack}`); } }
  parentPort.postMessage(S);
});
