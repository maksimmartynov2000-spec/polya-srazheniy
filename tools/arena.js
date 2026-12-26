// Арена: нынешние боты против прежних. В каждой партии четверо новых и четверо из указанной версии (git), все на
// нынешних правилах и картах. Среднее место новых меньше 4,5 — новые сильнее.
// Запуск: node tools/arena.js [партий=600] [--old=origin/main] [--sk=0.95] [--sk-old=…] [--mods] [--style=bal] [--tribes]
//   --mods — с Подвигами, Дарами, Знамениями и Реликвиями; --tribes — кто какие фракции собирает.
// 600 партий — около минуты; «±» — ошибка измерения: разница меньше двух таких ошибок ничего не значит.
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const ROOT = path.join(__dirname, '..');
const JS = path.join(ROOT, 'src', 'js');
const isBot = (f) => /^30.*\.js$/.test(f);

// ядро игры; боты версии old (текст) — в своей области, ими ходят игроки с пометкой P.old
function loadDuel(old) {
  const T = [0, 0], C = [0, 0], MX = [0, 0];
  let code = '';
  for (const f of fs.readdirSync(JS).filter((x) => x.endsWith('.js') && x < '4').sort()) {
    let t = fs.readFileSync(path.join(JS, f), 'utf8');
    if (f === '30-bots.js') {
      if (!t.includes('function botTurn(G, P) {')) throw new Error('в 30-bots.js нет botTurn(G, P)');
      t = t.replace('function botTurn(G, P) {', 'function botTurnNew(G, P) {')
        + `\nconst OLDB = ${old ? `(() => {${old}\nreturn { botTurn }; })()` : 'null'};\n`
        + 'function botTurn(G, P) { const t0 = __clock(), o = P.old && OLDB; if (o) OLDB.botTurn(G, P); else botTurnNew(G, P); __time(o ? 0 : 1, __clock() - t0); }\n';
    }
    code += t + '\n';
  }
  const ctx = vm.createContext({ console, crypto: require('crypto').webcrypto, __clock: () => performance.now(), __time: (i, d) => { T[i] += d; C[i]++; if (d > MX[i]) MX[i] = d; } });
  const E = vm.runInContext(code + '\n;({ newGame, resolveRound, CARD, CARD_LIST, SPELL_LIST, TRIBES, TRIBE_IDS, SMART, SMART_BIAS, tribesOf })', ctx);
  return { E, T, C, MX };
}
function oldBots(rev) {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  return git('ls-tree', '--name-only', rev, 'src/js/').split('\n').filter((f) => isBot(path.basename(f))).sort().map((f) => git('show', `${rev}:${f}`)).join('\n');
}
function play(o) {
  const D = loadDuel(o.old), E = D.E;
  if (o.smart) Object.assign(E.SMART, o.smart);
  if (o.bias) { for (const k in E.SMART_BIAS) delete E.SMART_BIAS[k]; Object.assign(E.SMART_BIAS, o.bias); }
  const S = { n: 0, pl: 0, pl2: 0, top: 0, win: 0, rounds: 0, tr: [{}, {}] };
  for (let s = o.from; s < o.to; s++) {
    const isNew = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i + s) % 2);
    const G = E.newGame({ seed: 500000 + s, players: isNew.map((x, i) => ({ name: 'Б' + i, bot: 3, botSk: x ? o.sk : o.skOld, botStyle: o.style })), mods: o.mods ? { q: 1, b: 1, o: 1, r: 1, h: 1, g: 1, p: 1 } : null });
    G.players.forEach((p, i) => { if (!isNew[i]) p.old = 1; });
    for (let g = 0; G.phase === 'recruit' && g < 80; g++) E.resolveRound(G);
    let sp = 0;
    for (const p of G.players) {
      const cnt = {};
      for (const x of (G.boards[p.pid] || { board: [] }).board) { const c = E.CARD[x.id]; if (!c.token && c.tribe !== 'ne') cnt[c.tribe] = (cnt[c.tribe] || 0) + 1; }
      const t = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || 'none', q = S.tr[p.old ? 0 : 1];
      q[t] = q[t] || [0, 0]; q[t][0]++; if (p.place <= 4) q[t][1]++;
      if (!p.old) { sp += p.place; if (p.place <= 4) S.top++; if (p.place === 1) S.win++; }
    }
    S.n++; S.pl += sp / 4; S.pl2 += (sp / 4) ** 2; S.rounds += G.round;
  }
  return Object.assign(S, { T: D.T, C: D.C, MX: D.MX });
}
// o: { N, old — текст прежних ботов, sk, skOld, style, mods, smart, bias }
async function duel(o) {
  const W = Math.max(1, os.cpus().length);
  const parts = await Promise.all(Array.from({ length: W }, (_, i) => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: Object.assign({}, o, { arena: 1, from: Math.floor((o.N * i) / W), to: Math.floor((o.N * (i + 1)) / W) }) });
    w.on('message', ok); w.on('error', no);
  })));
  const R = parts.reduce((a, b) => {
    for (const k of ['n', 'pl', 'pl2', 'top', 'win', 'rounds']) a[k] += b[k];
    for (const k of ['T', 'C']) a[k] = a[k].map((x, i) => x + b[k][i]);
    a.MX = a.MX.map((x, i) => Math.max(x, b.MX[i]));
    b.tr.forEach((q, i) => { for (const t in q) { a.tr[i][t] = (a.tr[i][t] || [0, 0]).map((x, j) => x + q[t][j]); } });
    return a;
  });
  const m = R.pl / R.n;
  return { n: R.n, place: m, se: Math.sqrt((R.pl2 / R.n - m * m) / R.n), top: (100 * R.top) / R.n / 4, win: (100 * R.win) / R.n, rounds: R.rounds / R.n, ms: R.T.map((x, i) => x / (R.C[i] || 1)), mx: R.MX, tr: R.tr };
}
const fmt = (r) => `место новых ${r.place.toFixed(3)} ±${r.se.toFixed(3)}, прежних ${(9 - r.place).toFixed(3)}; топ-4 новых ${r.top.toFixed(1)}%; победили новые ${r.win.toFixed(1)}%; ходов ${r.rounds.toFixed(1)}; мс на ход бота: прежний ${r.ms[0].toFixed(1)}, новый ${r.ms[1].toFixed(1)}`;

module.exports = { loadDuel, oldBots, duel, fmt };
if (!isMainThread && workerData && workerData.arena) parentPort.postMessage(play(workerData));
else if (require.main === module) {
  const a = process.argv.slice(2), opt = (k, d) => { const x = a.find((y) => y.startsWith(`--${k}=`)); return x ? x.slice(k.length + 3) : d; };
  const sk = +opt('sk', 0.95), t0 = Date.now();
  duel({ N: +a.find((x) => /^\d+$/.test(x)) || 600, old: oldBots(opt('old', 'origin/main')), sk, skOld: +opt('sk-old', sk), style: opt('style', 'bal'), mods: a.includes('--mods') }).then((r) => {
    console.log(`${r.n} партий, ${((Date.now() - t0) / 1000).toFixed(0)} с: ${fmt(r)}`);
    if (a.includes('--tribes')) for (const t of Object.keys(r.tr[1])) { const [o, n] = r.tr.map((q) => q[t] || [0, 0]), p = (x) => `${x[0]} (топ-4 ${x[0] ? ((100 * x[1]) / x[0]).toFixed(0) : 0}%)`; console.log(`  ${t}: новые ${p(n)}, прежние ${p(o)}`); }
  });
}
