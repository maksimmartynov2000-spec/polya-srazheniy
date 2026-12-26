// Подбор чисел сильных ботов (SMART и SMART_BIAS в src/js/30c-smart-nums.js) партиями ботов между собой.
// В партии 8 одинаковых ботов, у каждого все числа чуть сдвинуты наугад (P.eps), у соседа — в обратную сторону.
// Кто с каким сдвигом занял место выше — туда числа и двигаются; случайные совпадения гасятся.
// Запуск: node tools/tune.js <файл чисел.json|-> <куда записать.json> [итераций=8] [партий=1000] [шаг=0.4] [зерно=1] [tribes|cards|ids:…]
//   «-» — начать с чисел из игры. Итерация на 1000 партий — около полутора минут. Треть партий — с модулем.
//   tribes — подбирать только поправки фракций, крупными сдвигами: видно, какую боты недооценивают.
//   ids:регулярка — только карты и заклинания с подходящими id (новые фракции), остальное не трогать.
//   cards — всё, кроме поправок фракций (они выровнены так, чтобы боты собирали все фракции одинаково часто).
//   level — не сила, а ровность: поправки фракций ('t:') двигаются, пока боты не станут собирать каждую примерно в 20 %
//     партий, где она есть (решение владельца). «Шаг» — насколько резко; 200 партий на итерацию хватает.
//   node tools/tune.js --put <файл чисел.json> — записать числа в src/js/30c-smart-nums.js.
// После подбора обязательно: node tools/arena.js 600 (сильнее ли прежних) и node tools/balance.js 3000 strong / mixed.
const fs = require('fs'), os = require('os'), path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { loadDuel } = require('./arena.js');

const NUMS = path.join(__dirname, '..', 'src', 'js', '30c-smart-nums.js');
// насколько сдвигать каждое число наугад
const SIG = {
  stat: 0.15, statL: 0.2, atk: 0.15, taunt: 1, shield: 1, poison: 2, poisonL: 3, reborn: 1.5, wind: 1, gold: 3, tier: 0.6, tierL: 0.8, grow: 1.5, growL: 2,
  core: 1.5, three: 3, threeT: 0.8, pair: 1.5, pairL: 1.5,
  up1: 0.8, up2: 0.9, up3: 1, up4: 1.2, up5: 1.2, up6: 1.2, upGold: 0.2, upPow: 1.5, upLow: 1, upRest: 1,
  rolls: 1.2, rollsL: 1.5, need: 1.5, needL: 2, slot: 0.5, fill: 0.8, spell: 0.7, freeze: 2, freezeR: 2,
};
const SIG_T = 1.2, SIG_F = 0.4, SIG_CARD = 2.2; // фракция, каждое своё существо фракции, карта

function worker() {
  const { E } = loadDuel(), { keys, sig } = workerData;
  let rs = workerData.rs >>> 0;
  const rnd = () => { rs = (rs + 0x6D2B79F5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  parentPort.on('message', ({ from, to, nums, bias, level }) => {
    Object.assign(E.SMART, nums, { sim: 0.35 }); // пробных боёв меньше: числам это не мешает, а партии вдвое быстрее
    for (const k in E.SMART_BIAS) delete E.SMART_BIAS[k];
    Object.assign(E.SMART_BIAS, bias);
    if (level) { parentPort.postMessage(picks(E, from, to)); return; }
    const sy = new Float64Array(keys.length), sz = new Float64Array(keys.length);
    for (let s = from; s < to; s++) {
      const G = E.newGame({ seed: s * 7919 + 13, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: 3, botSk: 0.95, botStyle: 'bal' })), mods: s % 3 === 0 ? { q: 1, b: 1, o: 1, r: 1, h: 1, g: 1, p: 1 } : null });
      const X = [];
      for (let i = 0; i < 8; i += 2) { const e = keys.map((k, j) => (rnd() < 0.5 ? -1 : 1) * sig[j]); X.push(e, e.map((v) => -v)); }
      G.players.forEach((p, i) => { p.eps = {}; keys.forEach((k, j) => { p.eps[k] = X[i][j]; }); });
      for (let g = 0; G.phase === 'recruit' && g < 80; g++) E.resolveRound(G);
      for (const p of G.players) { const e = X[p.pid], y = p.place - 4.5; for (let j = 0; j < e.length; j++) { sy[j] += e[j] * y; sz[j] += e[j] * e[j] * y * y; } }
    }
    parentPort.postMessage({ sy, sz });
  });
}

// какую фракцию собрали боты: сколько раз она была в партии (на каждого игрока), сколько раз — главная на последнем столе, сумма мест
function picks(E, from, to) {
  const o = {};
  for (const t of E.TRIBE_IDS) if (t !== 'ne') o[t] = [0, 0, 0];
  for (let s = from; s < to; s++) {
    const G = E.newGame({ seed: s * 7919 + 13, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: 3, botSk: 0.95, botStyle: 'bal' })), mods: s % 3 === 0 ? { q: 1, b: 1, o: 1, r: 1, h: 1, g: 1, p: 1 } : null });
    for (let g = 0; G.phase === 'recruit' && g < 80; g++) E.resolveRound(G);
    for (const t of G.tribes) o[t][0] += 8;
    for (const p of G.players) {
      const n = {};
      for (const [x, w] of (G.boards[p.pid] || { board: [] }).board.flatMap((m) => (m.rd ? [[m, 1], [m.rd, 0.5]] : [[m, 1]]))) if (!E.CARD[x.id].token) for (const t of E.tribesOf(E.CARD[x.id])) if (t !== 'ne' && G.tribes.includes(t)) n[t] = (n[t] || 0) + w; // всадник в паре — за полсущества
      const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
      if (k) { o[k][1]++; o[k][2] += p.place; }
    }
  }
  return o;
}

const r3 = (x) => +x.toFixed(3), r1 = (x) => +x.toFixed(1);
// записать числа в исходник: существа — с точностью до десятых, мелочь (меньше 0,3) не хранится
function put(file) {
  const c = JSON.parse(fs.readFileSync(file, 'utf8'));
  const wrap = (l) => { const out = []; let s = ' '; for (const x of l) { if (s.length + x.length > 150) { out.push(s); s = ' '; } s += ` ${x},`; } out.push(s); return out.join('\n'); };
  const key = (k) => (/^[a-z_$][\w$]*$/i.test(k) ? k : `'${k}'`);
  const bt = Object.keys(c.bt).map((k) => `${key(k)}: ${r3(c.bt[k])}`);
  const cb = Object.keys(c.cb).sort().filter((k) => (k.startsWith('f:') ? Math.abs(c.cb[k]) >= 0.05 : Math.abs(c.cb[k]) >= 0.3)).map((k) => `${key(k)}: ${k.startsWith('f:') ? r3(c.cb[k]) : r1(c.cb[k])}`);
  fs.writeFileSync(NUMS, `// Числа сильных ботов — подобраны партиями ботов (tools/tune.js), руками не менять. Что значит каждое — в 30b-smart.
const SMART = {
${wrap(bt)}
};
// Поправки к ценности: существа и заклинания (по id), фракции ('t:'), каждое своё существо той же фракции ('f:')
const SMART_BIAS = {
${wrap(cb)}
};
`);
  console.log('записано:', bt.length, 'чисел и', cb.length, 'поправок →', path.relative(process.cwd(), NUMS));
}

async function main() {
  const a = process.argv.slice(2);
  if (a[0] === '--put') { put(a[1]); return; }
  const [inp, out, its = 8, N = 1000, lr = 0.4, seed = 1, set = ''] = a;
  if (!out) { console.log('node tools/tune.js <файл чисел.json|-> <куда записать.json> [итераций] [партий] [шаг] [зерно]'); return; }
  const { E } = loadDuel();
  const cur = inp === '-' ? { bt: Object.assign({}, E.SMART), cb: Object.assign({}, E.SMART_BIAS) } : JSON.parse(fs.readFileSync(inp, 'utf8'));
  for (const k in E.SMART) if (cur.bt[k] === undefined) cur.bt[k] = E.SMART[k];
  const keys = [], sig = [], add = (k, s) => { keys.push(k); sig.push(s); };
  const all = set !== 'tribes', big = all ? 1 : 2.5;
  const only = set.startsWith('ids:') ? new RegExp(set.slice(4)) : null;
  if (set !== 'cards' && !only) for (const t of E.TRIBE_IDS) if (t !== 'ne') { add('t:' + t, SIG_T * big); add('f:' + t, SIG_F * big); }
  if (only) for (const c of E.CARD_LIST.concat(E.SPELL_LIST)) { if (!c.token && !c.grown && !c.item && only.test(c.id)) add(c.id, SIG_CARD); }
  else if (all) {
    for (const k in SIG) add(k, SIG[k]);
    for (const c of E.CARD_LIST) if (!c.token && !c.grown) add(c.id, SIG_CARD);
    for (const s of E.SPELL_LIST) if (!s.item) add(s.id, SIG_CARD);
  }
  const W = Math.max(1, os.cpus().length);
  const ws = Array.from({ length: W }, (_, i) => new Worker(__filename, { workerData: { tune: 1, keys, sig, rs: +seed * 1000003 + i * 77777 } }));
  const ask = (w, m) => new Promise((ok, no) => { w.once('message', ok); w.once('error', no); w.postMessage(m); });
  let base = +seed * 100000;
  if (set === 'level') {
    for (let it = 0; it < +its; it++, base += +N) {
      const t0 = Date.now(), tot = {};
      const R = await Promise.all(ws.map((w, i) => ask(w, { level: 1, from: base + Math.floor((N * i) / W), to: base + Math.floor((N * (i + 1)) / W), nums: cur.bt, bias: cur.cb })));
      for (const r of R) for (const t in r) { const a = (tot[t] = tot[t] || [0, 0, 0]); r[t].forEach((x, i) => { a[i] += x; }); }
      const ids = Object.keys(tot), mean = ids.reduce((s, t) => s + tot[t][1], 0) / ids.reduce((s, t) => s + tot[t][0], 0);
      for (const t of ids) {
        const p = (tot[t][1] + 1) / (tot[t][0] + 1 / mean); // доля; на пустом месте — не ноль
        cur.cb['t:' + t] = +((cur.cb['t:' + t] || 0) + +lr * Math.max(-1.5, Math.min(1.5, Math.log(mean / p)))).toFixed(2);
      }
      fs.writeFileSync(out, JSON.stringify(cur));
      console.log(`итерация ${it + 1}: ${((Date.now() - t0) / 1000).toFixed(0)} с; ` + ids.map((t) => `${t} ${Math.round((100 * tot[t][1]) / tot[t][0])}% (${(tot[t][2] / Math.max(1, tot[t][1])).toFixed(1)}) → ${cur.cb['t:' + t]}`).join(', '));
    }
    ws.forEach((w) => w.terminate());
    return;
  }
  for (let it = 0; it < +its; it++, base += +N) {
    const t = Date.now();
    const R = await Promise.all(ws.map((w, i) => ask(w, { from: base + Math.floor((N * i) / W), to: base + Math.floor((N * (i + 1)) / W), nums: cur.bt, bias: cur.cb })));
    const seen = [];
    keys.forEach((k, j) => {
      let y = 0, q = 0;
      for (const r of R) { y += r.sy[j]; q += r.sz[j]; }
      const z = q ? y / Math.sqrt(q) : 0; // во сколько раз связь с местом больше случайной
      const d = -sig[j] * lr * Math.max(-3, Math.min(3, z)) * ((z * z) / (z * z + 1));
      if (k in cur.bt) cur.bt[k] = r3(cur.bt[k] + d); else cur.cb[k] = +((cur.cb[k] || 0) + d).toFixed(2);
      seen.push([k, -z]);
    });
    fs.writeFileSync(out, JSON.stringify(cur));
    seen.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
    console.log(`итерация ${it + 1}: ${((Date.now() - t) / 1000).toFixed(0)} с; заметнее всего: ` + seen.slice(0, 12).map(([k, z]) => `${k} ${z.toFixed(1)}`).join(', '));
  }
  ws.forEach((w) => w.terminate());
}

if (!isMainThread && workerData && workerData.tune) worker();
else if (isMainThread && require.main === module) main();
