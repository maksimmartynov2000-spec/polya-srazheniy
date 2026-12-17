// Баланс: тысячи партий ботами, итоги по мифологиям, героям и существам.
// Запуск: node tools/balance.js [партий=2000] [боты: strong|mixed|medium] [--cards] [--mods — с Подвигами, Дарами и Знамениями] [--relics — с Реликвиями] [--spells — по заклинаниям]
// Мифология игрока — та, к которой относится больше всего существ его последнего стола (без нейтральных и призванных).
// «Топ-4» — доля игроков, занявших 1–4 место. Идеал — 50% у всех.
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { load } = require('../tests/load');

// какие заклинания применял игрок (за партию): обёртка над cast
const SPW = new WeakMap();
function hookSpells(E) {
  for (const s of E.SPELL_LIST) { const f = s.cast; s.cast = function (R, t) { let set = SPW.get(R.P); if (!set) SPW.set(R.P, (set = new Set())); set.add(s.id); return f.call(this, R, t); }; }
}
function play(E, seed, mode, mods, relics) {
  const lv = (i) => (mode === 'strong' ? 3 : mode === 'medium' ? 2 : 1 + (i % 3));
  const G = E.newGame({ seed, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: lv(i) })), mods: mods || relics ? { q: mods ? 1 : 0, b: mods ? 1 : 0, o: mods ? 1 : 0, r: relics ? 1 : 0 } : null });
  let guard = 0;
  while (G.phase === 'recruit' && guard++ < 80) E.resolveRound(G);
  const out = [];
  for (const p of G.players) {
    const b = (G.boards[p.pid] || { board: [] }).board;
    const cnt = {};
    for (const x of b) { const c = E.CARD[x.id]; if (c.token || c.tribe === 'ne') continue; cnt[c.tribe] = (cnt[c.tribe] || 0) + 1; }
    const tr = Object.keys(cnt).sort((a, c) => cnt[c] - cnt[a])[0] || 'none';
    out.push({ sp: [...(SPW.get(p) || [])], place: p.place, hero: p.hero, pk: p.pw ? p.hero + '2' : p.hero, rel: b.flatMap((x) => (x.rel || []).map((y) => y.id)), quest: p.quest ? p.quest.id + (p.quest.done ? '+' : '-') : null, perks: p.perks || [], omen: G.omen || null, tribe: tr, lvl: p.bot, cards: [...new Set(b.filter((x) => !E.CARD[x.id].token).map((x) => x.id))], tribes: G.tribes, round: G.round });
  }
  return out;
}

if (!isMainThread) {
  const E = load();
  hookSpells(E);
  const res = [];
  for (let s = workerData.from; s < workerData.to; s++) res.push(...play(E, 90000 + s, workerData.mode, workerData.mods, workerData.relics));
  parentPort.postMessage(res);
} else {
  const N = +(process.argv[2] || 2000);
  const mode = process.argv[3] || 'strong';
  const showCards = process.argv.includes('--cards');
  const mods = process.argv.includes('--mods');
  const relics = process.argv.includes('--relics');
  const E = load();
  const W = Math.max(1, os.cpus().length);
  const t0 = Date.now();
  const parts = [];
  for (let i = 0; i < W; i++) parts.push(new Promise((ok, no) => {
    const from = Math.floor((N * i) / W), to = Math.floor((N * (i + 1)) / W);
    const w = new Worker(__filename, { workerData: { from, to, mode, mods, relics } });
    w.on('message', ok); w.on('error', no);
  }));
  Promise.all(parts).then((chunks) => {
    const all = chunks.flat();
    const agg = (key) => {
      const o = {};
      for (const r of all) {
        const k = key(r);
        if (k == null) continue;
        const a = (o[k] = o[k] || { n: 0, top4: 0, win: 0, place: 0 });
        a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++;
      }
      return o;
    };
    const fmt = (o, name) => Object.keys(o).sort((a, b) => o[b].top4 / o[b].n - o[a].top4 / o[a].n).map((k) => {
      const a = o[k];
      return `  ${String(name(k)).padEnd(18)} ${String(a.n).padStart(6)}  топ-4 ${(100 * a.top4 / a.n).toFixed(1).padStart(5)}%  победы ${(100 * a.win / a.n).toFixed(1).padStart(5)}%  место ${(a.place / a.n).toFixed(2)}`;
    }).join('\n');
    console.log(`${N} партий, боты: ${mode}, ${((Date.now() - t0) / 1000).toFixed(1)} с; ходов в среднем ${(all.reduce((s, r) => s + r.round, 0) / all.length).toFixed(1)}`);
    console.log('\nМифологии (по последнему столу):');
    console.log(fmt(agg((r) => r.tribe), (k) => (E.TRIBES[k] ? E.TRIBES[k].name : 'без мифологии')));
    // мифология в партии — как часто игроки её берут
    const pick = {}, present = {};
    for (const r of all) { for (const t of r.tribes) present[t] = (present[t] || 0) + 1; if (r.tribe !== 'none') pick[r.tribe] = (pick[r.tribe] || 0) + 1; }
    console.log('\nКак часто берут мифологию, когда она в партии: ' + E.TRIBE_IDS.map((t) => `${E.TRIBES[t].name} ${(100 * (pick[t] || 0) / (present[t] || 1)).toFixed(0)}%`).join(', '));
    console.log('\nГерои:');
    console.log(fmt(agg((r) => r.hero), (k) => E.HERO[k].name));
    console.log('\nСилы героев (вторая — с «2»):');
    console.log(fmt(agg((r) => r.pk), (k) => E.HERO[k.replace(/2$/, '')].name + (k.endsWith('2') ? ' 2' : ' 1')));
    if (process.argv.includes('--spells')) {
      const o = {};
      for (const r of all) for (const id of r.sp) { const a = (o[id] = o[id] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log(`\nЗаклинания (применял за партию хотя бы раз; в среднем разных заклинаний у игрока — ${(all.reduce((t, r) => t + r.sp.length, 0) / all.length).toFixed(1)}):`);
      console.log(fmt(o, (k) => E.SPELL[k].name + (E.SPELL[k].tr ? ' · ' + E.SPELL[k].tr : '')));
    }
    if (relics) {
      const o = {};
      for (const r of all) for (const id of new Set(r.rel)) { const a = (o[id] = o[id] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log('\nРеликвии на последнем столе:');
      console.log(fmt(o, (k) => E.RELIC[k].name));
    }
    if (mode === 'mixed') { console.log('\nУровни ботов:'); console.log(fmt(agg((r) => r.lvl), (k) => E.BOT_LEVELS[k])); }
    if (mods) {
      console.log('\nПодвиги (+ выполнен, − нет):');
      console.log(fmt(agg((r) => r.quest), (k) => (E.QUEST[k.slice(0, -1)] ? E.QUEST[k.slice(0, -1)].name : k) + ' ' + k.slice(-1)));
      const o = {};
      for (const r of all) for (const id of new Set(r.perks)) { const a = (o[id] = o[id] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log('\nДары (у кого был):');
      console.log(fmt(o, (k) => E.PERK[k].name));
    }
    if (showCards) {
      const o = {};
      for (const r of all) for (const id of r.cards) { const a = (o[id] = o[id] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log('\nСущества на последнем столе (сколько раз, топ-4, среднее место):');
      console.log(fmt(o, (k) => E.CARD[k].name));
    }
  });
}
