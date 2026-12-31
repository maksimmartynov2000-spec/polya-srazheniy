// Проверка на разгоны: случайные столы из семи золотых карт с вещами, свитками, зельями и заклинаниями, 12 ходов подряд.
// Печатает самые большие числа, самый быстрый рост и бои, где враги гибнут до первой атаки, — и связку карт, которая их дала:
// партию повторяют по тому же зерну без каждой из карт, и видно, без какой всё рассыпается.
// Запуск: node tools/broken.js [столов=960] [--seed=1]. Около минуты на четырёх ядрах.
// Норма: рост к 12-му ходу — прибавка, а не умножение (за последние 4 хода — не больше чем вдвое-втрое);
// боёв, где до первой атаки погибло больше двух врагов, — не больше 5 %.
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { load } = require('../tests/load');

const TURNS = 12;

// одна партия: восемь столов по семь золотых карт одной-двух фракций; without — карта, которую у игрока who заменили пустышкой
function play(E, seed, who, without) {
  const { CARD } = E, r = E.rngFrom({ s: seed * 7919 + 13 }, 's'), G = E.newGame({ seed, players: Array.from({ length: 8 }, (_, k) => ({ name: 'Стол ' + (k + 1) })), tribes: E.TRIBE_IDS.slice() });
  const seats = G.players.map(() => {
    const t = r.shuffle(E.TRIBE_IDS.slice()).slice(0, r.chance(0.6) ? 1 : 2);
    const l = E.POOL_IDS.filter((id) => !CARD[id].merge && E.tribesOf(CARD[id]).some((x) => t.includes(x))), ne = E.POOL_IDS.filter((id) => CARD[id].tribe === 'ne');
    const ids = r.shuffle(l).slice(0, r.chance(0.5) ? 5 : 6); while (ids.length < 7) ids.push(r.pick(ne));
    return { t, ids: r.shuffle(ids), l };
  });
  G.players.forEach((P, i) => { E.act(G, i, { t: 'hero', id: P.heroOpts[0] }); });
  G.players.forEach((P, i) => {
    P.hero = 'gretta'; P.pw = 1; P.perks = ['g_board']; P.tier = 6; P.hand = []; P.grave = [];
    P.board = seats[i].ids.map((id) => { const x = E.mkMinion(G, id, 1); if (i === who && id === without) { x.id = 'ne_merchant'; x.kw = {}; x.dr = []; } return x; });
  });
  const out = G.players.map((P, i) => ({ seed, i, ids: seats[i].ids, sum: [], big: 0, atk: 0, pre: 0, fights: 0 }));
  for (let turn = 0; turn < TURNS; turn++) {
    G.players.forEach((P, i) => {
      P.hp = 900; P.gold = 40; P.tier = 6; P.buys = 0;
      const drain = () => { for (let k = 0; k < 12 && (P.disc || P.choice); k++) { if (P.disc) E.act(G, i, { t: 'pick', u: P.disc[0].u }); else E.act(G, i, { t: 'choose', i: 0 }); } };
      const big = (f) => P.board.filter(f || (() => 1)).sort((a, b) => b.atk + b.hp - a.atk - a.hp)[0];
      drain();
      // три карты своей фракции: выставить и продать (кличи, жертвы, зелья)
      for (let k = 0; k < 3; k++) {
        const id = r.pick(seats[i].l), x = E.mkMinion(G, id, 0); if (P.hand.length > 8) P.hand.length = 6; P.hand.push(x);
        if (P.board.length < 8) { E.act(G, i, { t: 'play', u: x.u, at: 1 + (k % 3) }); drain(); const y = P.board.find((z) => z.u === x.u) || (P.board.length > 7 ? P.board[P.board.length - 1] : null); if (y) E.act(G, i, { t: 'sell', u: y.u }); }
        drain();
      }
      // заклинания, свитки, вещи: всё — самому большому подходящему
      const sp = E.SPELL_LIST.filter((x) => !x.hid && !x.item && !x.scroll && !(x.can && x.can(P)) && (!x.tr || seats[i].t.includes(x.tr)));
      const use = (id) => { const s = E.SPELL[id], t = s.tg || s.item ? big((x) => !s.tg || s.item || s.tg(P, x)) : null; if ((s.tg || s.item) && !t) return; const it = { u: G.uid++, id, sp: 1 }; P.hand.push(it); const q = E.act(G, i, { t: 'play', u: it.u, tg: t ? t.u : undefined }); if (!q.ok) P.hand = P.hand.filter((x) => x !== it); drain(); };
      for (let k = 0; k < 3 && sp.length; k++) use(r.pick(sp).id);
      for (let k = 0; k < 2; k++) { use(r.pick(E.SCROLL_LIST).id); use(r.pick(E.ITEM_RAND)); }
      for (const it of P.hand.filter((x) => x.id === 'sp_potion')) { const t = big((x) => E.isTribe(x, 'az')); if (t) E.act(G, i, { t: 'play', u: it.u, tg: t.u }); }
      P.hand = P.hand.filter((x) => !x.sp).slice(0, 5);
    });
    for (const P of G.players) P.ready = true;
    E.resolveRound(G);
    for (const f of G.fights) {
      const init = f.log && f.log.find((e) => e.e === 'init'); if (!init || f.ghost) continue;
      const side = {}, at = {}; init.b.forEach((b, s) => b.forEach((m) => { side[m.u] = s; at[m.u] = m.atk; }));
      const pid = [f.a, f.b], pre = [0, 0], mx = [0, 0]; let started = false;
      for (const e of f.log) { if (e.e === 'att') started = true; if (e.e === 'die' && !started && side[e.u] != null) pre[side[e.u]]++; if (e.e === 'buf' && side[e.u] != null) mx[side[e.u]] = Math.max(mx[side[e.u]], e.atk); }
      for (const s of [0, 1]) { const o = out[pid[s]]; if (!o) continue; o.fights++; if (pre[1 - s] > 2) o.pre++; o.atk = Math.max(o.atk, mx[s]); }
    }
    G.players.forEach((P, i) => { const l = P.board.map((m) => m.atk + m.hp); out[i].sum.push(l.reduce((a, b) => a + b, 0)); out[i].big = Math.max(...l, 0); });
    if (G.phase === 'over') break;
  }
  return out;
}

// «Жадный игрок»: одно и то же заклинание шесть раз подряд — вещи снова надеты, карты из руки снова выставлены.
// Случайный стол такого не играет, а человек — первым делом. Ответ — сколько приносит одно заклинание: доля суммы стола
const CASTS = 6;
function greedy(E, id, seed) {
  const { CARD, SPELL, RULES } = E, sp = SPELL[id], r = E.rngFrom({ s: seed * 104729 + 7 }, 's');
  const t = sp.tr || r.pick(E.TRIBE_IDS), t2 = r.pick(E.TRIBE_IDS.filter((x) => x !== t));
  const G = E.newGame({ seed, players: Array.from({ length: 8 }, (_, k) => ({ name: 'Стол ' + (k + 1) })), tribes: E.TRIBE_IDS.slice() }), P = G.players[0];
  for (const p of G.players) E.act(G, p.pid, { t: 'hero', id: p.heroOpts[0] });
  const mine = r.shuffle(E.POOL_IDS.filter((x) => !CARD[x].merge && E.tribesOf(CARD[x]).includes(t))), any = r.shuffle(E.POOL_IDS.filter((x) => !CARD[x].merge && E.tribesOf(CARD[x]).some((y) => y === t2 || y === 'ne')));
  const ids = r.shuffle(mine.slice(0, 5).concat(any.slice(0, 1))); // шестеро: одному место, чтобы выставлять из руки
  Object.assign(P, { hero: 'gretta', pw: 1, perks: [], tier: 6, hand: [], shop: [], hp: 10, armor: 0, gold: 900, buys: 0, grave: mine.slice(5, 10), board: ids.map((x) => E.mkMinion(G, x, 1)) });
  const drain = () => { for (let k = 0; k < 12 && (P.disc || P.choice); k++) { if (P.disc) E.act(G, 0, { t: 'pick', u: P.disc[0].u }); else E.act(G, 0, { t: 'choose', i: 0 }); } };
  const big = (f) => P.board.filter(f || (() => 1)).sort((a, b) => b.atk + b.hp - a.atk - a.hp)[0];
  const sum = () => P.board.concat(P.hand).reduce((a, m) => a + (m.sp ? 0 : m.atk + m.hp), 0);
  const all = () => { // всё из руки — на стол
    for (let k = 0; k < 40; k++) {
      drain(); const it = P.hand.find((x) => x.sp && x.id !== id && !x.no) || P.hand.find((x) => !x.sp && !x.no && E.hasRoom(P)); if (!it) return;
      const s = SPELL[it.id], g = it.sp ? big((x) => !s.tg || s.item || s.tg(P, x)) : null;
      if (!E.act(G, 0, { t: 'play', u: it.u, tg: g ? g.u : undefined, at: P.board.length }).ok) it.no = 1;
    }
  };
  for (let k = 0; k < 6; k++) E.equipItem(G, P, big((x) => E.isTribe(x, t)) || P.board[0], r.pick(E.ITEM_RAND), null);
  all(); const s0 = sum(), out = [];
  for (let k = 0; k < CASTS; k++) {
    P.gold = 900; P.buys = 0; if (P.hand.length > RULES.maxHand - 3) P.hand.length = RULES.maxHand - 3;
    const a = sum(), g = sp.tg ? big((x) => sp.tg(P, x)) : null; if ((sp.tg && !g) || (sp.can && sp.can(P))) break;
    const it = { u: G.uid++, id, sp: 1 }; P.hand.push(it);
    if (!E.act(G, 0, { t: 'play', u: it.u, tg: g ? g.u : undefined }).ok) break;
    all(); out.push((sum() - a) / s0);
  }
  return { id, seed, s0, ids, out };
}

if (!isMainThread) {
  const E = load(['rngFrom', 'tribesOf', 'hasRoom', 'isTribe']);
  parentPort.on('message', (x) => { try { parentPort.postMessage(x.greedy ? greedy(E, x.greedy, x.seed) : play(E, x.seed, x.who, x.without)); } catch (e) { parentPort.postMessage({ err: `${x.seed}: ${e.stack}` }); } });
} else {
  const n = +(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 960), seed = +((process.argv.find((a) => a.startsWith('--seed=')) || '').slice(7) || 1);
  const ws = Array.from({ length: Math.min(4, os.cpus().length) }, () => new Worker(__filename, { workerData }));
  const run = (jobs) => new Promise((done) => {
    const res = []; let i = 0, left = jobs.length; if (!left) done(res);
    for (const w of ws) { w.removeAllListeners('message'); let cur = -1; const next = () => { if (i < jobs.length) { cur = i; w.postMessage(jobs[i++]); } }; w.on('message', (m) => { res[cur] = m; next(); if (!--left) done(res); }); next(); }
  });
  (async () => {
    const E = load(['tribesOf']), jobs = Array.from({ length: Math.ceil(n / 8) }, (_, k) => ({ seed: seed * 100000 + k }));
    const raw = await run(jobs), bad = raw.filter((x) => x.err); for (const b of bad.slice(0, 3)) console.log(b.err);
    const l = [].concat(...raw.filter((x) => !x.err)), end = (o) => o.sum[o.sum.length - 1], grow = (o) => end(o) / Math.max(1, o.sum[o.sum.length - 5]);
    const q = (f, p) => l.map(f).sort((a, b) => a - b)[Math.floor(l.length * p)];
    const names = (o) => o.ids.map((id) => E.CARD[id].name).join(', ');
    console.log(`Столов: ${l.length}, ошибок: ${bad.length}`);
    for (const [nm, f] of [['сумма стола к 12-му ходу', end], ['самое большое существо', (o) => o.big], ['наибольшая атака в бою', (o) => o.atk], ['рост за последние 4 хода, раз', (o) => +grow(o).toFixed(2)]]) console.log(`${nm}: медиана ${q(f, 0.5)}, 90 % — ${q(f, 0.9)}, 99 % — ${q(f, 0.99)}, больше всех ${q(f, 0.99999)}`);
    const fights = l.reduce((a, o) => a + o.fights, 0), pre = l.reduce((a, o) => a + o.pre, 0);
    console.log(`Боёв, где до первой атаки погибло больше двух врагов: ${(100 * pre / fights).toFixed(1)} % (норма — до 5)`);
    { const by = {}; for (const o of l) for (const id of new Set(o.ids)) { const x = (by[id] = by[id] || [0, 0]); x[0] += o.fights; x[1] += o.pre; } console.log('  чаще всего — со столов, где есть: ' + Object.entries(by).filter((x) => x[1][0] > 60).map(([id, x]) => [E.CARD[id].name, 100 * x[1] / x[0]]).sort((x, y) => y[1] - x[1]).slice(0, 5).map((x) => `${x[0]} ${x[1].toFixed(0)} %`).join(', ')); }
    // коды выхода — чтобы проверка годилась в общий прогон: ошибка в партии, умножение вместо прибавки или выкошенный до боя стол
    const fail = [bad.length && 'ошибки в партиях', q(end, 0.99999) > 12000 && 'стол больше 12 000', q(grow, 0.99) > 2.2 && 'рост вдвое за 4 хода', pre / fights > 0.05 && 'гибель до первой атаки'].filter(Boolean);
    console.log(fail.length ? '✗ Разгон: ' + fail.join(', ') : '✓ Разгонов нет'); process.exitCode = fail.length ? 1 : 0;
    // виновники: повторяем худшие столы без каждой карты
    for (const [nm, f, v] of [['Самые большие столы', end, end], ['Самый быстрый рост', grow, end], ['Самая большая атака в бою', (o) => o.atk, (o) => o.atk], ['Гибель до первой атаки', (o) => o.pre, (o) => o.pre]]) {
      console.log(`\n${nm}:`);
      const top = l.slice().sort((a, b) => f(b) - f(a)).slice(0, 5), js = [].concat(...top.map((o) => [...new Set(o.ids)].map((id) => ({ seed: o.seed, who: o.i, without: id, o }))));
      const back = await run(js.map(({ seed: s, who, without }) => ({ seed: s, who, without })));
      for (const o of top) {
        const drop = js.map((j, k) => (j.o === o && !back[k].err ? [E.CARD[j.without].name, 1 - v(back[k][o.i]) / Math.max(1, v(o))] : null)).filter((x) => x && x[1] > 0.15).sort((a, b) => b[1] - a[1]);
        console.log(`  ${f(o) < 20 ? +f(o).toFixed(2) : Math.round(f(o))} — ход за ходом ${o.sum.filter((_, k) => k % 3 === 2).join(' → ')}\n    держится на: ${drop.map((x) => `${x[0]} (без неё −${Math.round(100 * x[1])} %)`).join(', ') || 'ни на одной карте отдельно'}\n    стол: ${names(o)}`);
      }
    }
    // жадный игрок: каждое заклинание — на двадцати четырёх столах; среднее за шесть раз подряд
    const sp = E.SPELL_LIST.filter((x) => !x.hid && !x.item && !x.scroll), gj = [].concat(...sp.map((x) => Array.from({ length: 24 }, (_, k) => ({ greedy: x.id, seed: seed * 1000 + k })))), gr = await run(gj), ge = gr.filter((x) => x.err);
    for (const b of ge.slice(0, 3)) console.log(b.err);
    const per = sp.map((x) => { const v = gr.filter((o) => o.id === x.id && o.out.length > 2).map((o) => ({ o, m: o.out.reduce((a, b) => a + b, 0) / o.out.length })).sort((a, b) => a.m - b.m); return { x, n: v.length, mid: v.length ? v[v.length >> 1].m : 0, top: v.length ? v[v.length - 1] : null }; }).filter((p) => p.n).map((p) => Object.assign(p, { per: p.mid / Math.max(1, p.x.cost) })).sort((a, b) => b.per - a.per);
    console.log(`\nЖадный игрок: одно заклинание ${CASTS} раз подряд, сколько каждое прибавляет к столу (доля от начальной суммы):`);
    for (const p of per.slice(0, 10)) console.log(`  ${p.x.name}: обычно ${Math.round(100 * p.mid)} % (за золотой — ${(100 * p.per).toFixed(1)} %), больше всего ${Math.round(100 * p.top.m)} %, стол ${p.top.o.s0}, раз за разом +${p.top.o.out.map((x) => Math.round(x * p.top.o.s0)).join(', +')} (${p.top.o.ids.map((id) => E.CARD[id].name).join(', ')})`);
    const greed = per.filter((p) => p.per > 0.2).map((p) => p.x.name); // граница найдена на «Переоснащении» до поправки: 21–26 % за золотой, остальные — не больше 18
    console.log(ge.length || greed.length ? '✗ Жадный игрок: ' + (ge.length ? 'ошибки в партиях ' : '') + greed.join(', ') : '✓ Жадный игрок: ни одно заклинание не прибавляет больше 20 % стола за золотой'); if (ge.length || greed.length) process.exitCode = 1;
    for (const w of ws) w.terminate();
  })();
}
