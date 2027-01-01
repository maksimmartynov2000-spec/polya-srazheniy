// ===================== АРЕНЫ БОЯ (23.12.2026) =====================
// У каждой партии своё поле боя: двор замка, лесная поляна, горный перевал, причал, старое кладбище, турнирное поле
// или подземелье гномов. Арена рисуется кодом под размер экрана, один раз (SVG → картинка), и лежит на слое #table:
// вид сверху, посередине место для карточек, предметы — по краям. Номер арены — v.ar (20-game, viewFor): по зерну
// партии, поэтому у хозяина и гостя сетевой игры она одна.
const ARENAS = [
  { id: 'castle', name: 'Двор замка', sky: ['#9C94A6', '#57506A'] },
  { id: 'forest', name: 'Лесная поляна', sky: ['#7DB24A', '#2F6A34'] },
  { id: 'pass', name: 'Горный перевал', sky: ['#E6F1FA', '#8AA9C6'] },
  { id: 'pier', name: 'Старый причал', sky: ['#C08B56', '#7A4E2C'] },
  { id: 'grave', name: 'Старое кладбище', sky: ['#6F7C8E', '#30384E'] },
  { id: 'joust', name: 'Турнирное поле', sky: ['#CBA96A', '#8E6B38'] },
  { id: 'mine', name: 'Подземелье гномов', sky: ['#7A6A62', '#352A2C'] },
];
const arenaOf = (v) => (v && v.trek && v.trek.t && ARENAS.find((a) => a.id === TREK_LANDS[v.trek.t].ar)) || ARENAS[((v && v.ar) || 0) % ARENAS.length];

// ---------- предметы: основание в точке (0, 0), вверх — минус, рост около 60 ----------
const ARD = {
  tree(P, r) { const c = r() < 0.5 ? '#4FA045' : '#6DB34A'; P.F('M-24 0a24 7 0 1 0 48 0a24 7 0 1 0-48 0z', '#12240E', 0.35); P.S('M-6 0L-4-22H4L6 0z', '#7A4E2C'); P.S('M-30-30Q-34-48-18-52-14-70 4-66 22-70 24-52 38-44 28-28 20-16 2-20-20-14-30-30z', c, { hi: 'M-22-36Q-20-48-8-52M2-60q8-2 12 3', hw: 3 }); },
  pine(P, r, snow) { P.F('M-22 0a22 6 0 1 0 44 0a22 6 0 1 0-44 0z', '#101C24', 0.32); P.S('M-4 0V-12H4V0z', '#6B4226'); for (const [y, w, h] of [[-8, 25, 26], [-26, 20, 24], [-42, 14, 24]]) { P.S(`M${-w} ${y}Q0 ${y + 7} ${w} ${y}L0 ${y - h}z`, '#2F6E58', { w: 2.2 }); if (snow) P.S(`M${-w * 0.56} ${y - h * 0.44}L0 ${y - h} ${w * 0.56} ${y - h * 0.44} ${w * 0.2} ${y - h * 0.36} 0 ${y - h * 0.5} ${-w * 0.24} ${y - h * 0.34}z`, '#F6FBFF', { w: 1.6, dk: '#CFE0EE' }); } },
  bush(P, r) { P.F('M-20 0a20 5 0 1 0 40 0a20 5 0 1 0-40 0z', '#12240E', 0.3); P.S('M-20 0Q-28-14-14-18-10-30 2-24 16-30 18-16 28-10 20 0z', '#5BA548', { hi: 'M-14-10q2-6 8-6', hw: 2.4 }); if (r() < 0.6) for (const [x, y] of [[-8, -12], [6, -18], [12, -8]]) P.ball(x, y, 3, '#E8508A', { w: 1.4 }); },
  rock(P, r, snow) { P.F('M-22 1a22 5 0 1 0 44 0a22 5 0 1 0-44 0z', '#101820', 0.3); P.S('M-22 0L-17-18-4-28 12-22 22-6 20 0z', '#8C93A2', { hi: 'M-13-16L-3-23', in: '<path d="M4-24L0-12 8-2" stroke="#666D7E" stroke-width="2" fill="none"/>' }); if (snow) P.S('M-17-18L-4-28 12-22 17-14Q8-18 4-13-4-18-8-12-12-17-17-18z', '#F6FBFF', { w: 1.7, dk: '#CFE0EE' }); },
  stump(P) { P.S('M-13 0L-11-14H11L13 0Q0 5-13 0z', '#7A4E2C'); P.S('M-12-14a12 4.500 0 1 0 24 0a12 4.500 0 1 0-24 0z', '#E2B97C', { w: 1.8, in: '<ellipse cx="0" cy="-14" rx="6" ry="2.200" fill="none" stroke="#A97A44" stroke-width="1.500"/>' }); },
  shrooms(P) { P.at(-8, 0, 0, 0.8, 0.8, () => FIG_ITEM.shroom(P, 'red')); P.at(8, 2, 8, 0.6, 0.6, () => FIG_ITEM.shroom(P, 'orn')); },
  tomb(P, r) { P.F('M-20 2a20 5 0 1 0 40 0a20 5 0 1 0-40 0z', '#0A0E18', 0.4); P.at(0, 0, r() * 12 - 6, 1, 1, () => { P.S('M-14 0V-26Q-14-40 0-40T14-26V0z', '#99A0B0', { hi: 'M-9-10V-26Q-8-32-4-34' }); P.S(r() < 0.5 ? 'M-2.500-32h5v6h5v5h-5v12h-5v-12h-5v-5h5z' : 'M-8-27H8v3H-8zM-8-20H8v3H-8zM-8-13H4v3H-8z', '#737B8E', { w: 1.3 }); }); P.S('M-20 2Q-14-6-6-3 0-8 8-3 16-6 20 2z', '#4F7A4A', { w: 1.8 }); },
  deadtree(P) { P.L('M0 0Q-2-20 2-34M0-18Q-12-24-16-40M-10-28L-22-32M2-26Q14-32 16-48M12-38L24-42M2-34L-2-54', FIG_INK, 9); P.L('M0 0Q-2-20 2-34M0-18Q-12-24-16-40M-10-28L-22-32M2-26Q14-32 16-48M12-38L24-42M2-34L-2-54', '#5E5468', 4.6); },
  bones(P) { P.at(0, 0, 0, 0.8, 0.8, () => FIG_ITEM.skull(P)); P.L('M-20 4L-8-2', FIG_INK, 6.5); P.L('M-20 4L-8-2', '#EFE8D2', 3); },
  candles(P) { for (const [x, h] of [[-8, 14], [0, 20], [8, 11]]) { P.glow(x, -h - 5, 11, '#FFC24A', 0.7); P.S(`M${x - 3} 0V${-h}h6V0z`, '#F2EAD2', { w: 1.6 }); P.F(`M${x} ${-h - 9}q4 5 0 8q-4-3 0-8z`, '#FF9F3C'); } },
  barrel(P) { P.F('M-17 2a17 5 0 1 0 34 0a17 5 0 1 0-34 0z', '#1A0E06', 0.4); P.S('M-13 0Q-20-18-13-36H13Q20-18 13 0Q0 5-13 0z', '#A8703C', { in: '<path d="M-6-36Q-10-18-6 2M6-36Q10-18 6 2" stroke="#7A4E2C" stroke-width="1.800" fill="none"/><path d="M-18-26H18M-18-10H18" stroke="#6E7884" stroke-width="4"/>' }); P.S('M-13-36a13 4.500 0 1 0 26 0a13 4.500 0 1 0-26 0z', '#C08B56', { w: 1.8 }); },
  crate(P) { P.S('M-17 0V-30H17V0z', '#B98148', { in: '<path d="M-17-30L17 0M-17 0L17-30" stroke="#8A5A30" stroke-width="4"/><path d="M-15-28H15V-2H-15z" stroke="#8A5A30" stroke-width="4" fill="none"/>' }); P.S('M-17-30L-11-39H23L17-30z', '#D9A566', { w: 2 }); P.S('M17-30L23-39V-8L17 0z', '#8A5A30', { w: 2 }); },
  rope(P) { for (const y of [0, -6, -12]) { P.S(`M-15 ${y}a15 6 0 1 0 30 0a15 6 0 1 0-30 0z`, '#D9BE8A', { w: 2 }); } P.S('M-6-12a6 2.400 0 1 0 12 0a6 2.400 0 1 0-12 0z', '#6B4A2A', { w: 1.6 }); },
  bollard(P) { P.S('M-7 0V-22H7V0z', '#6B4A2E'); P.S('M-10-20a10 5 0 1 0 20 0a10 5 0 1 0-20 0z', '#8A6238', { w: 2 }); P.L('M-9-10H9M-9-6H9', '#E6D2A0', 2.6); },
  anchor(P) { P.L('M0-44V-4M-9-32H9M-18-14Q-14 0 0 0T18-14', FIG_INK, 9); P.L('M0-44V-4M-9-32H9M-18-14Q-14 0 0 0T18-14', '#77828F', 4.6); P.L('M-4-48a4 4 0 1 0 8 0a4 4 0 1 0-8 0', FIG_INK, 5.6); P.L('M-4-48a4 4 0 1 0 8 0a4 4 0 1 0-8 0', '#77828F', 2.4); },
  torch(P) { P.glow(0, -40, 30, '#FFB03A', 0.7); P.S('M-3 0L-4-30H4L3 0z', '#6B4226'); P.S('M-7-28H7L5-36H-5z', '#6E7884', { w: 1.8 }); P.S('M0-60Q14-46 8-36 0-31-8-36-13-46 0-60z', '#FF8A2E', { w: 2 }); P.F('M0-50q7 7 3 13-3 2-6 0-4-6 3-13z', '#FFE58A'); },
  banner(P, r) { P.S('M-2 2V-58H2V2z', '#8A5A30', { w: 1.8 }); P.S('M2-56H30L22-46 30-36H2z', r() < 0.5 ? '#2F6FD0' : '#C8382E', { w: 2.2, hi: 'M6-52H22' }); P.ball(0, -60, 3.2, FIG_GOLD, { w: 1.6 }); },
  tent(P, r) { const c = r() < 0.5 ? '#C8382E' : '#2F6FD0'; P.F('M-36 2a36 7 0 1 0 72 0a36 7 0 1 0-72 0z', '#2A1A08', 0.32); P.S('M-32 0Q-16-22 0-52 16-22 32 0Q0 8-32 0z', '#F6EED8', { in: `<path d="M-32 2Q-14-24 0-52-6-22-12 6zM32 2Q14-24 0-52 6-22 12 6z" fill="${c}"/>` }); P.S('M-7 4Q-4-14 0-20 4-14 7 4z', '#3A2414', { w: 1.8 }); P.L('M0-52V-62', FIG_INK, 2.6); P.S('M0-63L13-59 0-54z', FIG_GOLD, { w: 1.6 }); },
  hay(P) { P.F('M-22 2a22 5 0 1 0 44 0a22 5 0 1 0-44 0z', '#2A1A08', 0.3); P.S('M-20 0V-22Q0-30 20-22V0Q0 5-20 0z', '#EBC55A', { in: '<path d="M-20-14H20M-20-6H20" stroke="#B8882C" stroke-width="2.600"/><path d="M-12-22l2 8M4-24l-2 9M12-10l2 8" stroke="#FFF0A8" stroke-width="1.600"/>' }); },
  fence(P) { P.S('M-34-22H34V-16H-34zM-34-11H34V-5H-34z', '#E8D9B4', { w: 2 }); for (const x of [-26, 0, 26]) P.S(`M${x - 4} 2V-28L${x}-33 ${x + 4}-28V2z`, '#D2473C', { w: 2 }); },
  shield(P, r) { P.at(0, -14, r() * 20 - 10, 0.9, 0.9, () => FIG_ITEM.kite(P, r() < 0.5 ? 'blu' : 'red', 'gld')); },
  target(P) { P.L('M-10 2L0-30 10 2', FIG_INK, 6); P.L('M-10 2L0-30 10 2', '#8A5A30', 3); P.ball(0, -26, 17, '#F6F1E2'); P.ball(0, -26, 11, '#D2473C', { w: 1.6 }); P.ball(0, -26, 5, '#F6F1E2', { w: 1.6 }); },
  pillar(P) { P.F('M-20 3a20 6 0 1 0 40 0a20 6 0 1 0-40 0z', '#14101E', 0.4); P.S('M-16 2V-6H16V2z', '#ADA6BC'); P.S('M-11-6V-50H11V-6z', '#C2BCD0', { x: -5, y: 0, in: '<path d="M-4-50V-6M4-50V-6" stroke="#8D86A0" stroke-width="2"/>' }); P.S('M-16-50V-59H16V-50z', '#ADA6BC'); },
  statue(P) { ARD.pillar(P); P.at(0, -60, 0, 0.7, 0.7, () => FIG_ITEM.helmet(P, 'stn')); },
  crystal(P, r) { const c = ['#5FD8E8', '#B07CFF', '#FF9A4A'][Math.floor(r() * 3)]; P.glow(0, -16, 32, c, 0.6); P.S('M-4 0L-9-32 0-46 9-32 5 0z', c, { hi: 'M-3-34L-1-8', hw: 2.4 }); P.S('M-8 0L-20-16-15-26-6-12zM8 0L18-20 23-12 12 2z', c); P.S('M-22 2Q0-9 22 2 0 9-22 2z', '#5A4C48', { w: 2 }); },
  stalag(P) { P.S('M-18 0L-13-20-8-12 0-44 9-14 13-22 18 0Q0 6-18 0z', '#8A7A70', { hi: 'M-1-32L-4-10' }); },
  ore(P) { P.S('M-22 0L-16-14-4-20 10-16 22 0Q0 5-22 0z', '#6E605A'); P.S('M-10-10l5-5 6 4-4 6zM6-8l5-4 4 5-4 4z', '#FFCF4A', { w: 1.6 }); },
  cart(P) { P.at(-36, -72, 0, 0.72, 0.72, () => FIG_KIND.cart(P, {})); },
  anvil(P) { P.S('M-12 0V-5L-6-9V-15L-20-19V-27H20L12-18 6-15V-9L12-5V0z', '#7A8592', { hi: 'M-16-24H10' }); },
};
// какие предметы и как часто стоят по краям
const ARENA_SET = {
  castle: ['pillar', 'banner', 'barrel', 'torch', 'crate', 'statue', 'bush', 'shield'],
  forest: ['tree', 'tree', 'bush', 'tree', 'stump', 'shrooms', 'rock', 'tree'],
  pass: ['pine', 'rock', 'pine', 'pine', 'rock', 'banner', 'pine'],
  pier: ['barrel', 'crate', 'bollard', 'rope', 'anchor', 'crate', 'barrel'],
  grave: ['tomb', 'deadtree', 'tomb', 'candles', 'tomb', 'bones', 'tomb'],
  joust: ['tent', 'banner', 'hay', 'shield', 'fence', 'target', 'tent', 'banner'],
  mine: ['crystal', 'stalag', 'ore', 'torch', 'cart', 'crystal', 'anvil', 'stalag'],
};

// ---------- земля ----------
function arenaGround(P, k, W, H, s, r) {
  const spots = (n, f) => { for (let i = 0; i < n; i++) f(r() * W, r() * H); };
  const N = Math.round((W * H) / (s * s) / 5200); // сколько мелочей на земле — от площади экрана
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) * (W > H ? 0.42 : 0.4);
  const el = (x, y, a, b, c, op, st) => P.raw(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${a.toFixed(1)}" ry="${b.toFixed(1)}" ${st ? `fill="none" stroke="${c}" stroke-width="${st}"` : `fill="${c}"`} opacity="${op}"/>`);
  if (k === 'castle') {
    // булыжник рядами и круг с короной посередине
    const h = 26 * s;
    for (let y = -h, j = 0; y < H + h; y += h, j++) for (let x = -40 * s * r(); x < W; ) { const w = (30 + r() * 26) * s; P.raw(`<rect x="${(x + 1.5).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="${(w - 3).toFixed(1)}" height="${(h - 3).toFixed(1)}" rx="${(6 * s).toFixed(1)}" fill="${r() < 0.5 ? '#fff' : '#1E1830'}" opacity="${(0.05 + r() * 0.09).toFixed(3)}"/>`); x += w; }
    el(cx, cy, R, R * 0.62, '#2E2748', 0.35); el(cx, cy, R, R * 0.62, '#E8C15A', 0.55, 3 * s); el(cx, cy, R * 0.86, R * 0.53, '#E8C15A', 0.35, 1.6 * s);
    P.at(cx, cy, 0, R / 46, R / 46, () => P.F('M-24 12L-28-10-13 0 0-16 13 0 28-10 24 12z', '#E8C15A', 0.5));
  } else if (k === 'forest') {
    el(cx, cy, R * 1.25, R * 0.95, '#C9D86A', 0.32); el(cx, cy, R * 0.95, R * 0.6, '#E2DB92', 0.3);
    spots(N, (x, y) => P.at(x, y, 0, s, s, () => P.L('M-5 0q-1-6-4-8M0 0V-10M5 0q1-6 4-8', r() < 0.5 ? '#3F7F33' : '#A6CF60', 2, 0.8)));
    spots(N * 0.5, (x, y) => P.at(x, y, 0, s, s, () => { const c = ['#fff', '#FFD85A', '#F59AC4'][Math.floor(r() * 3)]; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) P.raw(`<circle cx="${a}" cy="${b}" r="2.400" fill="${c}" opacity=".9"/>`); P.raw('<circle r="1.800" fill="#E89A2A"/>'); }));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; P.at(cx + Math.cos(a) * R * 1.05, cy + Math.sin(a) * R * 0.66, 0, 0.42 * s, 0.42 * s, () => ARD.rock(P, r)); }
  } else if (k === 'pass') {
    spots(N * 0.7, (x, y) => el(x, y, (30 + r() * 50) * s, (7 + r() * 9) * s, r() < 0.5 ? '#fff' : '#7F9EBE', 0.22));
    el(cx, cy, R * 1.05, R * 0.62, '#5E93BE', 0.55); el(cx, cy, R * 1.05, R * 0.62, '#F6FBFF', 0.9, 5 * s); el(cx, cy - 3 * s, R * 0.92, R * 0.5, '#A9DAF2', 0.55);
    P.at(cx, cy, 0, R / 60, R / 60, () => { P.L('M-40-8L-18 2-6-10 12 4 34-6M-6-10L-12-22M12 4L20 18', '#EAF8FF', 1.6, 0.8); });
    spots(N * 0.4, (x, y) => P.raw(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.5 + r() * 2).toFixed(1)}" fill="#fff" opacity=".9"/>`));
  } else if (k === 'pier') {
    const h = 44 * s;
    for (let y = -10 * s, j = 0; y < H; y += h, j++) { P.raw(`<rect x="0" y="${y.toFixed(1)}" width="${W}" height="${(h - 3 * s).toFixed(1)}" fill="${j % 2 ? '#fff' : '#2A1408'}" opacity="${(0.05 + r() * 0.07).toFixed(3)}"/><rect x="0" y="${(y + h - 3 * s).toFixed(1)}" width="${W}" height="${(3 * s).toFixed(1)}" fill="#2A1408" opacity=".6"/>`); for (let i = 0; i < 3; i++) { const x = r() * W, l = (40 + r() * 90) * s; P.L(`M${x.toFixed(0)} ${(y + h * (0.25 + r() * 0.5)).toFixed(0)}q${(l / 2).toFixed(0)} ${(4 * s).toFixed(0)} ${l.toFixed(0)} 0`, '#4E2E16', 1.4 * s, 0.4); } const jx = r() * W; P.raw(`<rect x="${jx.toFixed(1)}" y="${y.toFixed(1)}" width="${(2.5 * s).toFixed(1)}" height="${h.toFixed(1)}" fill="#2A1408" opacity=".55"/>`); for (const d of [-8, 10]) P.raw(`<circle cx="${(jx + d * s).toFixed(1)}" cy="${(y + h * 0.5).toFixed(1)}" r="${(2.2 * s).toFixed(1)}" fill="#2A1408" opacity=".6"/>`); }
    el(cx, cy, R, R * 0.66, '#3A2414', 0.4, 4 * s);
    P.at(cx, cy, 0, R / 46, (R / 46) * 0.66, () => { P.F('M0-40L8-8 40 0 8 8 0 40-8 8-40 0-8-8z', '#3A2414', 0.42); P.F('M0-40L0 0-8-8zM40 0L0 0 8-8zM0 40L0 0 8 8zM-40 0L0 0-8 8z', '#F6D690', 0.5); });
  } else if (k === 'grave') {
    spots(N * 0.8, (x, y) => P.at(x, y, 0, s, s, () => P.L('M-5 0q-1-6-4-8M0 0V-9M5 0q1-6 4-8', r() < 0.5 ? '#4E6A62' : '#93A5A0', 2, 0.6)));
    el(cx, cy, R * 1.05, R * 0.66, '#1E2338', 0.4); el(cx, cy, R, R * 0.62, '#9FE8D0', 0.6, 2.6 * s); el(cx, cy, R * 0.8, R * 0.49, '#9FE8D0', 0.4, 1.6 * s);
    P.at(cx, cy, 0, R / 46, (R / 46) * 0.62, () => P.F('M6-34A34 34 0 1 0 6 34 27 27 0 1 1 6-34z', '#9FE8D0', 0.34));
    spots(8, (x, y) => el(x, y, (70 + r() * 70) * s, (12 + r() * 10) * s, '#DCE6F0', 0.12));
  } else if (k === 'joust') {
    spots(N * 0.6, (x, y) => el(x, y, (24 + r() * 46) * s, (6 + r() * 9) * s, r() < 0.5 ? '#F0D79A' : '#6E4E24', 0.18));
    spots(N * 0.3, (x, y) => P.at(x, y, r() * 40 - 20, s, s, () => P.L('M-4 4V-1Q-4-6 0-6T4-1V4', '#6E4E24', 2.2, 0.45)));
    el(cx, cy, R * 1.1, R * 0.68, '#fff', 0.75, 4 * s); P.raw(`<path d="M0 ${cy}H${W}" stroke="#fff" stroke-width="${(4 * s).toFixed(1)}" stroke-dasharray="${(26 * s).toFixed(0)} ${(12 * s).toFixed(0)}" opacity=".7"/>`);
  } else {
    // подземелье: каменные плиты, трещины с лавой, наковальня на круге
    const h = 58 * s;
    for (let y = -h * 0.4; y < H; y += h) for (let x = -h * r(); x < W; ) { const w = (50 + r() * 44) * s; P.raw(`<path d="M${(x + 5).toFixed(0)} ${(y + 3).toFixed(0)}h${(w - 10).toFixed(0)}l5 ${(h * 0.4).toFixed(0)}l-4 ${(h * 0.5).toFixed(0)}h${(-w + 12).toFixed(0)}l-5 ${(-h * 0.4).toFixed(0)}z" fill="${r() < 0.5 ? '#FFE2C4' : '#120A0C'}" opacity="${(0.05 + r() * 0.08).toFixed(3)}"/>`); x += w; }
    for (let i = 0; i < 6; i++) { const x = r() * W, y = r() * H; const d = `M${x.toFixed(0)} ${y.toFixed(0)}l${(34 * s).toFixed(0)} ${(12 * s).toFixed(0)}l${(16 * s).toFixed(0)} ${(-16 * s).toFixed(0)}l${(38 * s).toFixed(0)} ${(20 * s).toFixed(0)}`; P.L(d, '#1A0A06', 9 * s, 0.7); P.L(d, '#FF7A2A', 4.6 * s); P.L(d, '#FFE07A', 1.8 * s); }
    el(cx, cy, R * 1.04, R * 0.64, '#1A1012', 0.45); el(cx, cy, R, R * 0.61, '#FF9A3A', 0.7, 3 * s);
    P.at(cx, cy, 0, R / 60, (R / 60) * 0.8, () => { for (let i = 0; i < 8; i++) P.at(Math.cos(i * 0.785) * 50, Math.sin(i * 0.785) * 45, 0, 0.5, 0.5, () => P.L(['M-6 12V-12L8-2-6 4', 'M0 12V-12M0-12L8-4M0-12L-8-4', 'M-6-12L6 12M6-12L-6 12', 'M6-12L-6 0 6 12'][i % 4], '#FFC46A', 4, 0.8)); });
  }
}
function arenaSVG(k, W, H) {
  const A = ARENAS.find((a) => a.id === k) || ARENAS[0];
  let q = 77 + ARENAS.indexOf(A) * 1013; // свой генератор: арена всегда одинаковая
  const r = () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const s = Math.max(0.8, Math.min(1.5, Math.min(W, H) / 480));
  const P = figPen();
  P.defs += `<radialGradient id="sky" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="${A.sky[0]}"/><stop offset="1" stop-color="${A.sky[1]}"/></radialGradient>`;
  P.raw(`<rect width="${W}" height="${H}" fill="url(#sky)"/>`);
  arenaGround(P, A.id, W, H, s, r);
  // предметы по краям, дальние — раньше
  const put = [], set = ARENA_SET[A.id], step = 62 * s;
  let n = Math.floor(r() * set.length);
  const add = (x, y) => put.push([x + (r() - 0.5) * 14 * s, y + (r() - 0.5) * 10 * s, set[n++ % set.length], 0.9 + r() * 0.35]);
  for (let x = step * 0.3; x < W; x += step) { add(x, 40 * s); add(x + step * 0.4, H + 4 * s); }
  for (let y = 40 * s + step; y < H - step * 0.5; y += step) { add(2 * s, y); add(W - 2 * s, y + step * 0.3); }
  put.sort((a, b) => a[1] - b[1]);
  for (const [x, y, id, z] of put) P.at(+x.toFixed(1), +y.toFixed(1), 0, +(s * z * (x > W / 2 ? -1 : 1)).toFixed(3), +(s * z).toFixed(3), () => ARD[id](P, r, A.id === 'pass'));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" stroke-linecap="round" stroke-linejoin="round"><defs>${P.defs}</defs>${P.o}</svg>`;
}
// нарисовать арену под нынешний экран и отдать слою стола; та же арена и размер — ничего не делает
function bakeArena(k) {
  const W = Math.max(320, innerWidth), H = Math.max(320, innerHeight), key = k + W + 'x' + H;
  if (bakeArena.key === key) return;
  bakeArena.key = key;
  const z = Math.min(2, window.devicePixelRatio || 1), im = new Image();
  im.onload = () => {
    if (bakeArena.key !== key) return;
    const c = document.createElement('canvas'); c.width = Math.round(W * z); c.height = Math.round(H * z);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    c.toBlob((b) => {
      freeCanvas(c);
      if (!b || bakeArena.key !== key) return;
      if (bakeArena.url) URL.revokeObjectURL(bakeArena.url);
      bakeArena.url = URL.createObjectURL(b);
      document.documentElement.style.setProperty('--arena', `url("${bakeArena.url}")`);
    }, 'image/jpeg', 0.88);
  };
  im.src = 'data:image/svg+xml,' + encodeURIComponent(arenaSVG(k, W, H));
}
