// Баланс Похода: сильный бот проходит его много раз. node tools/trek.js [походов на трудность] [трудности: 1,3,5] [ключ=значение]
// Печатает: сколько походов пройдено, на какой главе кончались, сколько ходов, доля побед в боях по видам и по боссам, отряды, сокровища.
const { load } = require('../tests/load.js');
const N = +(process.argv[2] || 60), LV = (process.argv[3] || '1,3,5').split(',').map(Number), E = load();
const SK = +((process.argv.find((x) => x.startsWith('sk=')) || 'sk=0.95').slice(3));
const add = (o, k, w) => { const x = (o[k] = o[k] || [0, 0]); x[0] += w ? 1 : 0; x[1]++; };
const show = (o) => Object.entries(o).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([k, [w, n]]) => `${k} ${Math.round((100 * w) / n)}% (${n})`).join(', ');
for (const lv of LV) {
  const kinds = {}, boss = {}, sq = {}, loot = {}, end = [0, 0, 0, 0, 0], land = {}, tr = {}, hero = {}, hp = [[], [], [], []];
  let win = 0, rounds = 0, nodes = 0, bad = 0;
  for (let i = 0; i < N; i++) {
    const s = E.TRIBE_IDS[i % 10];
    let last = null, ch = 0;
    const G = E.trekBot({ seed: 70000 + lv * 1000 + i, squad: s, lv, sk: SK, each(G) {
      const T = G.trek, n = T.at && T.map[T.at[0]] && T.map[T.at[0]][T.at[1]];
      if (G.phase === 'recruit') { last = { n, ch: T.ch, r: G.round, tr: n.foe.tr }; return; }
      if (T.ch > ch) { hp[ch].push(G.players[0].hp + G.players[0].armor); ch = T.ch; }
      if (last) { const w = !!G.players[0].won; add(kinds, last.n.k + last.ch, w); if (last.n.k === 'boss') add(boss, last.n.b, w); else for (const x of last.tr) add(tr, x, w); last = null; }
    } });
    const w = G.trek.win === 1, P = G.players[0];
    if (G.phase !== 'over') bad++;
    win += w; rounds += G.round; end[w ? 4 : G.trek.ch]++; add(sq, s, w); add(hero, (P.hero || '?') + (P.pw ? '2' : ''), w);
    for (const p of P.perks) if (E.LOOT_IDS.includes(p)) add(loot, p, w);
    for (const t of G.trek.been) add(land, t, w);
  }
  const avg = (l) => (l.length ? (l.reduce((a, b) => a + b, 0) / l.length).toFixed(0) : '-');
  console.log(`Трудность ${lv}: пройдено ${Math.round((100 * win) / N)}% из ${N}; конец на главах 1–4: ${end.slice(0, 4).join(' ')}; ходов в среднем ${(rounds / N).toFixed(1)}; здоровье+броня после глав: ${hp.slice(0, 3).map(avg).join(' ')}${bad ? '; НЕ КОНЧИЛОСЬ: ' + bad : ''}`);
  console.log('  бои: ' + Object.keys(kinds).sort().map((k) => `${k} ${Math.round((100 * kinds[k][0]) / kinds[k][1])}%`).join(', '));
  if (process.argv.includes('--all')) { console.log('  боссы: ' + show(boss)); console.log('  особенности: ' + show(tr)); console.log('  отряды: ' + show(sq)); console.log('  сокровища: ' + show(loot)); console.log('  земли: ' + show(land)); }
}
