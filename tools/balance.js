// Баланс: тысячи партий ботами, итоги по фракциям, героям и существам.
// Запуск: node tools/balance.js [партий=2000] [боты: strong|mixed|medium] [--cards] [--mods — с Подвигами, Дарами, Знамениями, ростом героя, гостями и местами] [--relics — с Реликвиями] [--spells — по заклинаниям]
//   [--rand — боты выбирают Подвиг, Дар и Реликвию случайно: честная цена каждой вещи, без умения бота выбирать]
//   [--buys — по покупкам: кто купил существо хоть раз, с каким местом, оставил ли до конца] [--wipes — бои, где до первой атаки погибло 3+ существа]
// Фракция игрока — та, к которой относится больше всего существ его последнего стола (без нейтральных и призванных).
// «Топ-4» — доля игроков, занявших 1–4 место. Идеал — 50% у всех.
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { load } = require('../tests/load');

// какие заклинания применял игрок (за партию): обёртка над cast
const SPW = new WeakMap();
function hookSpells(E) {
  for (const s of E.SPELL_LIST) { const f = s.cast; s.cast = function (R, t) { let set = SPW.get(R.P); if (!set) SPW.set(R.P, (set = new Set())); set.add(s.id); return f.call(this, R, t); }; }
}
// покупки и Раскопки игрока за партию (крючок __bal в движке)
const BUY = new WeakMap();
const PERKS = new WeakMap(), RELS = new WeakMap();
const BAL = {
  rnd: false, // ставит поток из workerData (у потока свой process.argv)
  buy(G, P, id, disc) { let m = BUY.get(P); if (!m) BUY.set(P, (m = {})); m[id] = (m[id] || 0) + 1; },
  // Дары: откуда взялся (boon — купил, quest — награда Подвига); знамения кладут Дар мимо grantPerk
  perk(G, P, id, why) { let l = PERKS.get(P); if (!l) PERKS.set(P, (l = [])); l.push({ id, why: why || '', r: G.round }); },
  // рост героя (какое улучшение у какой силы) и гости (что взяли)
  grow(G, P, id) { P.balGrow = (P.pw ? P.hero + '2' : P.hero) + '·' + id; },
  guest(G, P, id, i) { (P.balGuest = P.balGuest || []).push(id + '·' + i); },
  relic(G, P, id, lv) { let l = RELS.get(P); if (!l) RELS.set(P, (l = [])); l.push({ id, lv }); },
};
// разбор боёв: сколько существ погибло до первой атаки и чьи столы так «выкашивают»
function wipes(E, G, acc) {
  for (const f of G.fights || []) {
    const L = f.log, init = L.find((x) => x.e === 'init');
    if (!init) continue;
    const side = {};
    init.b.forEach((b, s) => b.forEach((m) => (side[m.u] = s)));
    const dead = [0, 0];
    for (const x of L) { if (x.e === 'att') break; if (x.e === 'die' && side[x.u] != null) dead[side[x.u]]++; }
    for (let s = 0; s < 2; s++) {
      const foe = 1 - s, n = init.b[s].length;
      acc.fights++; acc.h[Math.min(dead[s], 7)] = (acc.h[Math.min(dead[s], 7)] || 0) + 1;
      const ids = [...new Set(init.b[foe].map((m) => m.id))];
      for (const id of ids) acc.seen[id] = (acc.seen[id] || 0) + 1;
      if (n >= 4 && dead[s] >= 3) { acc.wipe++; const k = f.round <= 8 ? 'early' : f.round <= 13 ? 'mid' : 'late'; acc.by[k] = (acc.by[k] || 0) + 1; for (const id of ids) acc.cards[id] = (acc.cards[id] || 0) + 1; }
      for (const m of init.b[s]) { if (m.atk + m.hp > acc.max.v) acc.max = { v: m.atk + m.hp, id: m.id, atk: m.atk, hp: m.hp, round: f.round }; }
    }
  }
}
function play(E, seed, mode, mods, relics, acc) {
  const lv = (i) => (mode === 'strong' ? 3 : mode === 'medium' ? 2 : 1 + (i % 3));
  const G = E.newGame({ seed, players: Array.from({ length: 8 }, (_, i) => ({ name: 'Б' + i, bot: lv(i) })), mods: mods || relics ? { q: mods ? 1 : 0, b: mods ? 1 : 0, o: mods ? 1 : 0, r: relics ? 1 : 0, h: mods ? 1 : 0, g: mods ? 1 : 0, p: mods ? 1 : 0 } : null });
  let guard = 0;
  while (G.phase === 'recruit' && guard++ < 80) { E.resolveRound(G); if (acc) wipes(E, G, acc); }
  const out = [];
  for (const p of G.players) {
    const b = (G.boards[p.pid] || { board: [] }).board;
    const cnt = {};
    for (const x of b) { const c = E.CARD[x.id]; if (c.token) continue; for (const t of E.tribesOf(c)) if (t !== 'ne' && (G.tribes || []).includes(t)) cnt[t] = (cnt[t] || 0) + 1; }
    const tr = Object.keys(cnt).sort((a, c) => cnt[c] - cnt[a])[0] || 'none';
    out.push({ sp: [...(SPW.get(p) || [])], place: p.place, hero: p.hero, pk: p.pw ? p.hero + '2' : p.hero, rel: b.flatMap((x) => (x.rel || []).map((y) => y.id)), relCh: RELS.get(p) || [], perkSrc: PERKS.get(p) || [], quest: p.quest ? p.quest.id + (p.quest.done ? '+' : '-') : null, qd: p.quest ? p.quest.d || 0 : null, omen2: G.omen2 || null, perks: p.perks || [], omen: G.omen || null, tribe: tr, lvl: p.bot, cards: [...new Set(b.filter((x) => !E.CARD[x.id].token).map((x) => x.id))], tribes: G.tribes, round: G.round, ally: E.allyOn(G, b).length, grow: p.balGrow || null, guest: p.balGuest || [], place0: E.placeOf(G), buy: BUY.get(p) || {} });
  }
  return out;
}

if (!isMainThread) {
  BAL.rnd = !!workerData.rnd;
  const E = load(null, { __bal: BAL });
  hookSpells(E);
  const res = [];
  const acc = { fights: 0, wipe: 0, by: {}, cards: {}, seen: {}, max: { v: 0 }, h: {} };
  for (let s = workerData.from; s < workerData.to; s++) res.push(...play(E, 90000 + s, workerData.mode, workerData.mods, workerData.relics, acc));
  parentPort.postMessage({ res, acc });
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
    const w = new Worker(__filename, { workerData: { from, to, mode, mods, relics, rnd: process.argv.includes('--rand') } });
    w.on('message', ok); w.on('error', no);
  }));
  Promise.all(parts).then((chunks) => {
    const all = chunks.flatMap((c) => c.res);
    const W8 = { fights: 0, wipe: 0, by: {}, cards: {}, seen: {}, max: { v: 0 }, h: {} };
    for (const { acc } of chunks) {
      W8.fights += acc.fights; W8.wipe += acc.wipe;
      for (const k in acc.by) W8.by[k] = (W8.by[k] || 0) + acc.by[k];
      for (const k in acc.cards) W8.cards[k] = (W8.cards[k] || 0) + acc.cards[k];
      for (const k in acc.seen) W8.seen[k] = (W8.seen[k] || 0) + acc.seen[k];
      if (acc.max.v > W8.max.v) W8.max = acc.max;
      for (const k in acc.h) W8.h[k] = (W8.h[k] || 0) + acc.h[k];
    }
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
    console.log('\nФракции (по последнему столу):');
    console.log(fmt(agg((r) => r.tribe), (k) => (E.TRIBES[k] ? E.TRIBES[k].name : 'без фракции')));
    // фракция в партии — как часто игроки её берут
    const pick = {}, present = {};
    for (const r of all) { for (const t of r.tribes) present[t] = (present[t] || 0) + 1; if (r.tribe !== 'none') pick[r.tribe] = (pick[r.tribe] || 0) + 1; }
    console.log('\nКак часто берут фракцию, когда она в партии: ' + E.TRIBE_IDS.map((t) => `${E.TRIBES[t].name} ${(100 * (pick[t] || 0) / (present[t] || 1)).toFixed(0)}%`).join(', '));
    console.log('Союзов на последнем столе: ' + [0, 1, 2, 3].map((n) => { const l = all.filter((r) => r.ally === n); return `${n} — ${(100 * l.length / all.length).toFixed(0)}% (топ-4 ${(100 * l.filter((r) => r.place <= 4).length / Math.max(1, l.length)).toFixed(0)}%)`; }).join(', '));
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
      console.log('\nРеликвии на последнем столе (смещено: кто дожил до конца):');
      console.log(fmt(o, (k) => E.RELIC[k].name));
    }
    if (mode === 'mixed') { console.log('\nУровни ботов:'); console.log(fmt(agg((r) => r.lvl), (k) => E.BOT_LEVELS[k])); }
    if (relics) {
      // по выбору (не по тому, что дожило до конца): при --rand выбор случайный — честная цена реликвии
      const o = {};
      for (const r of all) for (const x of r.relCh) for (const k of [x.id, x.id + '·' + x.lv]) { const a = (o[k] = o[k] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log('\nРеликвии по выбору (всех ступеней; ·N — ступень):');
      console.log(fmt(Object.fromEntries(Object.entries(o).filter(([k]) => !k.includes('·'))), (k) => E.RELIC[k].name));
      console.log(fmt(Object.fromEntries(Object.entries(o).filter(([k]) => k.includes('·'))), (k) => E.RELIC[k.split('·')[0]].name.slice(0, 14) + ' ·' + k.split('·')[1]));
    }
    if (mods) {
      console.log('\nРост героя (по виду улучшения; ниже — по силам, 30 раз и больше):');
      console.log(fmt(agg((r) => (r.grow ? r.grow.split('·')[1] : null)), (k) => E.GROW_LIST[k].name));
      const gr = agg((r) => r.grow); for (const k in gr) if (gr[k].n < 30) delete gr[k];
      console.log(fmt(gr, (k) => k));
      const gs = {}; for (const r of all) for (const k of new Set(r.guest)) { const a = (gs[k] = gs[k] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log('\nГости (взяли предложение):');
      console.log(fmt(gs, (k) => E.GUEST[k.split('·')[0]].deals[+k.split('·')[1]].name));
      const src = (why) => { const o = {}; for (const r of all) for (const id of new Set(r.perkSrc.filter((x) => x.why === why).map((x) => x.id))) { const a = (o[id] = o[id] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; } return o; };
      console.log('\nДары, купленные на 6-м и 9-м ходу:');
      console.log(fmt(src('boon'), (k) => E.PERK[k].name));
      const nob = all.filter((r) => !r.perkSrc.some((x) => x.why === 'boon'));
      console.log(`  (не купили ни одного: ${nob.length}, топ-4 ${(100 * nob.filter((r) => r.place <= 4).length / Math.max(1, nob.length)).toFixed(1)}%)`);
      console.log('\nПодвиги по выбору (топ-4 выбравших; выполнили — доля):');
      const qo = {};
      for (const r of all) if (r.quest) { const id = r.quest.slice(0, -1), a = (qo[id] = qo[id] || { n: 0, top4: 0, win: 0, place: 0, done: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; if (r.quest.endsWith('+')) a.done++; }
      console.log(fmt(qo, (k) => (E.QUEST[k] ? E.QUEST[k].name + (E.QUEST[k].d ? ' ' + '·'.repeat(E.QUEST[k].d) : '') + ' ' + Math.round(100 * qo[k].done / qo[k].n) + '%' : k)));
      const om = {};
      for (const r of all) for (const id of [r.omen, r.omen2]) { if (!id) continue; const a = (om[id] = om[id] || { n: 0, rounds: 0, tr: {} }); a.n++; a.rounds += r.round; if (r.tribe !== 'none') { const t = (a.tr[r.tribe] = a.tr[r.tribe] || { n: 0, top4: 0 }); t.n++; if (r.place <= 4) t.top4++; } }
      console.log('\nЗнамения (партий; ходов в среднем; фракции, сыгранные 40+ раз: лучшая и худшая по топ-4):');
      for (const id of Object.keys(om).sort((a, b) => om[a].rounds / om[a].n - om[b].rounds / om[b].n)) {
        const a = om[id], tl = Object.entries(a.tr).filter(([, t]) => t.n >= 40).map(([k, t]) => [k, 100 * t.top4 / t.n]).sort((x, y) => y[1] - x[1]);
        const ex = tl.length ? `  ${E.TRIBES[tl[0][0]].name} ${tl[0][1].toFixed(0)}% … ${E.TRIBES[tl[tl.length - 1][0]].name} ${tl[tl.length - 1][1].toFixed(0)}%` : '';
        console.log(`  ${E.OMEN[id].name.padEnd(20)} ${String(Math.round(a.n / 8)).padStart(4)}  ${(a.rounds / a.n).toFixed(1)} хода${ex}`);
      }
      console.log('\nПодвиги (+ выполнен, − нет):');
      console.log(fmt(agg((r) => r.quest), (k) => (E.QUEST[k.slice(0, -1)] ? E.QUEST[k.slice(0, -1)].name : k) + ' ' + k.slice(-1)));
      const o = {};
      for (const r of all) for (const id of new Set(r.perks)) { const a = (o[id] = o[id] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log('\nДары (у кого был):');
      console.log(fmt(o, (k) => E.PERK[k].name));
    }
    if (process.argv.includes('--buys')) {
      // по уровням: среднее место тех, кто купил хоть одно существо этого уровня — от него и считаем «лучше/хуже обычного»
      const o = {}, tierAvg = {};
      for (const r of all) {
        const fin = new Set(r.cards);
        for (const id in r.buy) {
          const c = E.CARD[id]; if (!c || E.SPELL[id]) continue;
          const a = (o[id] = o[id] || { n: 0, top4: 0, place: 0, kept: 0, copies: 0 });
          a.n++; a.place += r.place; a.copies += r.buy[id]; if (r.place <= 4) a.top4++; if (fin.has(id)) a.kept++;
          const t = (tierAvg[c.tier] = tierAvg[c.tier] || { n: 0, top4: 0 }); t.n++; if (r.place <= 4) t.top4++;
        }
      }
      console.log('\nПокупки существ (партий, где купили хоть раз; топ-4 покупателей; разница с уровнем; доля оставленных до конца):');
      const ids = Object.keys(o).sort((a, b) => E.CARD[a].tribe.localeCompare(E.CARD[b].tribe) || E.CARD[a].tier - E.CARD[b].tier);
      let tr = '';
      for (const id of ids) {
        const a = o[id], c = E.CARD[id], t = tierAvg[c.tier];
        if (c.tribe !== tr) { tr = c.tribe; console.log('  — ' + (E.TRIBES[tr] ? E.TRIBES[tr].name : tr)); }
        const d = 100 * a.top4 / a.n - 100 * t.top4 / t.n;
        console.log(`   ${c.tier} ${c.name.padEnd(24)} ${String(a.n).padStart(6)}  топ-4 ${(100 * a.top4 / a.n).toFixed(1).padStart(5)}%  ${(d >= 0 ? '+' : '') + d.toFixed(1).padStart(5)}  до конца ${(100 * a.kept / a.n).toFixed(0).padStart(3)}%`);
      }
      const never = E.POOL_IDS.filter((id) => !o[id]);
      if (never.length) console.log('  Не покупали ни разу: ' + never.map((id) => E.CARD[id].name).join(', '));
    }
    if (process.argv.includes('--wipes')) {
      console.log(`\nБои, где до первой атаки погибло 3+ существа (стол из 4+): ${W8.wipe} из ${W8.fights} (${(100 * W8.wipe / W8.fights).toFixed(1)}%); ходы 1–8: ${W8.by.early || 0}, 9–13: ${W8.by.mid || 0}, 14+: ${W8.by.late || 0}`);
      const top = Object.keys(W8.cards).filter((id) => W8.seen[id] >= 50).sort((a, b) => W8.cards[b] / W8.seen[b] - W8.cards[a] / W8.seen[a]).slice(0, 15);
      console.log('  Погибло до первой атаки (0…7+): ' + [0, 1, 2, 3, 4, 5, 6, 7].map((k) => W8.h[k] || 0).join(' / '));
      console.log('  Чаще всего на столе «выкашивающего»: ' + top.map((id) => `${E.CARD[id].name} ${(100 * W8.cards[id] / W8.seen[id]).toFixed(1)}%`).join(', '));
      console.log(`  Самое крупное существо: ${E.CARD[W8.max.id] ? E.CARD[W8.max.id].name : '?'} ${W8.max.atk}/${W8.max.hp} (ход ${W8.max.round})`);
    }
    if (showCards) {
      const o = {};
      for (const r of all) for (const id of r.cards) { const a = (o[id] = o[id] || { n: 0, top4: 0, win: 0, place: 0 }); a.n++; a.place += r.place; if (r.place <= 4) a.top4++; if (r.place === 1) a.win++; }
      console.log('\nСущества на последнем столе (сколько раз, топ-4, среднее место):');
      console.log(fmt(o, (k) => E.CARD[k].name));
    }
  });
}
