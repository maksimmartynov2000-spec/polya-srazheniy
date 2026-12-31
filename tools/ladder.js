// Турнир рейтингового пула: все сто ботов играют между собой, рейтинги считаются по местам — как Эло, но сразу по всем партиям.
// Запуск: node tools/ladder.js [партий=1200] [--seed=1] [--put]   (около 0,25 с на партию на четырёх ядрах)
//   Партия — восемь ботов, близких по прошлой оценке, и двое издалека: так шкала связана и сверху донизу, и по соседству.
//   Турнир считает в обычных очках Эло (середина — 1200). В игру рейтинги пишутся растянутыми на 500…2300 (LOW, TOP), порядок и
//   соотношение расстояний те же; во столько же раз больше и делитель в формуле Эло (ELO_D) — ожидания остаются честными.
//   --put — записать рейтинги в src/js/31-rating.js (POOL_R). После этого поднять там POOL_V.
const fs = require('fs'), os = require('os'), path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { load } = require('../tests/load');
const LOW = 500, TOP = 2300;
const FILE = path.join(__dirname, '..', 'src', 'js', '31-rating.js');

if (!isMainThread) {
  const E = load(['makeBotPool', 'formSk', 'rngFrom', 'skLevel']), pool = E.makeBotPool();
  parentPort.on('message', ({ ids, seed }) => {
    const r = E.rngFrom({ s: seed + 99 }, 's');
    const G = E.newGame({ seed, players: ids.map((i) => { const b = pool[i]; return { name: b.name, bot: E.skLevel(b.sk), botSk: E.formSk(b, r), botStyle: b.st, botFav: b.fav, rid: b.id, rating: b.r }; }) });
    for (let k = 0; G.phase === 'recruit' && k < 80; k++) E.resolveRound(G);
    parentPort.postMessage(G.players.map((p) => p.place));
  });
} else {
  const a = process.argv.slice(2), n = +(a.find((x) => /^\d+$/.test(x)) || 1200), seed = +((a.find((x) => x.startsWith('--seed=')) || '').slice(7) || 1);
  const E = load(['makeBotPool', 'rngFrom']), pool = E.makeBotPool(), N = pool.length, r = E.rngFrom({ s: seed * 7717 }, 's');
  let R = pool.map((b) => 500 + 1400 * b.sk); // первая прикидка — по умению, дальше по итогам
  const games = [];
  // самая правдоподобная шкала: у каждого «ожидали побед» = «победил»
  const fit = () => {
    const W = new Float64Array(N), P = [];
    for (const g of games) for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const x = g.ids[i], y = g.ids[j]; P.push([x, y]); if (g.pl[i] < g.pl[j]) W[x]++; else W[y]++; }
    for (let it = 0; it < 400; it++) {
      const X = new Float64Array(N), D = new Float64Array(N);
      for (const [x, y] of P) { const e = 1 / (1 + Math.pow(10, (R[y] - R[x]) / 400)), d = e * (1 - e); X[x] += e; X[y] += 1 - e; D[x] += d; D[y] += d; }
      let mx = 0;
      R = R.map((v, i) => { const d = Math.max(-60, Math.min(60, (173.7 * (W[i] - X[i] - (v - 1200) * 0.0002)) / (D[i] + 0.05))) * 0.6; mx = Math.max(mx, Math.abs(d)); return v + d; });
      if (mx < 0.05) break;
    }
    const m = R.reduce((s, v) => s + v, 0) / N; R = R.map((v) => v - m + 1200);
  };
  const draw = () => {
    const by = R.map((v, i) => i).sort((x, y) => R[x] - R[y]), c = r.int(N), at = Math.max(0, Math.min(N - 14, c - 7));
    const near = r.shuffle(by.slice(at, at + 14)).slice(0, 6), ids = near.slice();
    while (ids.length < 8) { const x = r.int(N); if (!ids.includes(x)) ids.push(x); }
    return r.shuffle(ids);
  };
  const ws = Array.from({ length: Math.min(4, os.cpus().length) }, () => new Worker(__filename, { workerData }));
  const run = (l) => new Promise((done) => { let i = 0, left = l.length; for (const w of ws) { w.removeAllListeners('message'); let cur = null; const next = () => { if (i < l.length) { cur = l[i++]; w.postMessage(cur); } }; w.on('message', (pl) => { games.push({ ids: cur.ids, pl }); next(); if (!--left) done(); }); next(); } });
  (async () => {
    const parts = 4, t0 = Date.now();
    for (let p = 0; p < parts; p++) {
      await run(Array.from({ length: Math.ceil(n / parts) }, (_, k) => ({ ids: draw(), seed: seed * 1000003 + p * 100000 + k }))); fit();
      const s = R.slice().sort((x, y) => x - y); console.log(`${games.length} партий, ${((Date.now() - t0) / 1000).toFixed(0)} с: слабейший ${Math.round(s[0])}, четверть ${Math.round(s[N >> 2])}, середина ${Math.round(s[N >> 1])}, три четверти ${Math.round(s[(3 * N) >> 2])}, сильнейший ${Math.round(s[N - 1])}`);
    }
    for (const w of ws) w.terminate();
    for (let i = 0; i < N; i += 10) console.log(`умение ${pool[i].sk}–${pool[Math.min(N - 1, i + 9)].sk}: ` + R.slice(i, i + 10).map(Math.round).join(' '));
    const st = {}; pool.forEach((b, i) => { const x = (st[b.st] = st[b.st] || [0, 0]); x[0]++; x[1] += R[i] - (R.reduce((s, v, j) => (Math.abs(j - i) < 8 ? [s[0] + v, s[1] + 1] : s), [0, 0]).reduce((x1, y1) => x1 / y1)); });
    console.log('стиль против соседей по умению: ' + Object.entries(st).map(([k, [c, v]]) => `${k} ${Math.round(v / c)}`).join(', '));
    if (a.includes('--put')) {
      const lo = Math.min(...R), k = (TOP - LOW) / (Math.max(...R) - lo), l = R.map((v) => Math.round(LOW + (v - lo) * k)), rows = []; // порядок и расстояния — из турнира, шкала — игры for (let i = 0; i < N; i += 20) rows.push('  ' + l.slice(i, i + 20).join(', ') + ',');
      const s = fs.readFileSync(FILE, 'utf8'), t = s.replace(/const POOL_R = \[[^\]]*\];/, `const POOL_R = [\n${rows.join('\n')}\n];`);
      if (!/const ELO_D = \d+;/.test(t) || (t === s && !s.includes(rows[0]))) throw new Error('не нашёл POOL_R или ELO_D');
      fs.writeFileSync(FILE, t.replace(/const ELO_D = \d+;/, `const ELO_D = ${Math.round(400 * k)};`).replace(/разошлись на \d+ очков/, `разошлись на ${Math.round(Math.max(...R) - lo)} очков`)); console.log('записано в 31-rating.js — не забудьте поднять POOL_V');
    }
  })();
}
