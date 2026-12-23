// ===================== ФИГУРЫ: КОНСТРУКТОР ПЕРСОНАЖЕЙ (23.12.2026) =====================
// Все существа нарисованы заново: не знаки, а персонажи. Каждый собирается из частей по короткой строке (FIGS в 44-figure4):
// люди, эльфы, гномы, гоблины, скелеты — «кукла» (голова, волосы, борода, убор, одежда, вещи в руках, что за спиной),
// звери, драконы, птицы, големы, деревья, корабли — свои шаблоны (44-figure3).
// Поле 100×100; свет сверху слева: у каждой части — тень по нижнему правому краю (cel-shading), общий контур и светлая кайма.
// Рисунок — обычный SVG-текст, растрируется один раз при запуске (preloadArt в 43-color).
const FIG_COL = {
  blu: '#2F78C8', nav: '#23447E', sky: '#7EC0F0', red: '#C8382E', crm: '#8E1F35', orn: '#E5792A', gld: '#EDB233', yel: '#F6D55A', grn: '#3F9A48', dgr: '#22633A',
  lim: '#93C83E', tea: '#1F9A8E', pur: '#7B4BB8', vio: '#4B2C82', pnk: '#E87FA6', ros: '#C94F7C', brn: '#7C4E2C', dbr: '#4E2F1C', tan: '#CFA46C', lea: '#9A6435',
  gry: '#8E97A3', dgy: '#56606E', blk: '#33303C', wht: '#F4F1EA', bon: '#EFE6CF', stl: '#B9C4CF', irn: '#77828F', brz: '#C08A45', ice: '#A6DDF0', stn: '#9A958C',
  mos: '#7D8B4A', lav: '#B9A2E0', fle: '#F2C5A0', mud: '#6B5A45', ash: '#B8B2A6', fir: '#FF8A2A',
};
const FIG_SKIN = { l: '#F7D2B2', o: '#E9B98C', t: '#C98B5B', b: '#8E5A3A', p: '#DCE3EA', g: '#8DBB45', d: '#5F9A3A', z: '#9DB58A', e: '#F3D9BC', r: '#D2553F', i: '#BFE3F2', v: '#C9B6E6', y: '#D9C06A' };
const FIG_HAIR = { blk: '#2B2630', brn: '#5E3A22', red: '#B24A26', bln: '#EBC767', gry: '#C6C3BE', wht: '#F3F1EC', dkb: '#3D2A20', orn: '#E07A2A', grn: '#4F9A46', pnk: '#E58AAE', sil: '#DCE4EE', vio: '#6A4AA0', tea: '#2E9A90', ice: '#BFE6F5' };
const FIG_INK = '#24170F';
const figMix = (a, b, k) => { const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), x = h(a), y = h(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const figDk = (c, k) => figMix(c, '#1C0F2E', k == null ? 0.34 : k), figLt = (c, k) => figMix(c, '#FFFFFF', k == null ? 0.4 : k);
const figC = (n, d) => FIG_COL[n] || (n && n[0] === '#' ? n : FIG_COL[d] || d || '#999999');

const figN = (n) => (n ? FIG_COL[n] || n : undefined); // имя краски → цвет (вещам в руках)

// «холст» одной фигуры: копит части по порядку; S — часть с тенью и контуром, F — плоская, L — линия
function figPen() {
  const P = { n: 0, defs: '', o: '' };
  P.raw = (s) => { P.o += s; };
  P.S = (d, c, o) => {
    o = o || {};
    const id = 'c' + P.n++;
    P.defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    P.o += `<g clip-path="url(#${id})"><path d="${d}" fill="${o.dk || figDk(c, o.k)}"/><path d="${d}" fill="${c}" transform="translate(${o.x == null ? -2.6 : o.x} ${o.y == null ? -2.2 : o.y})"/>`
      + (o.hi ? `<path d="${o.hi}" fill="none" stroke="#fff" stroke-width="${o.hw || 2}" opacity="${o.ho || 0.5}"/>` : '') + (o.in || '') + `</g><path d="${d}" fill="none" stroke="${FIG_INK}" stroke-width="${o.w || 2.3}"/>`;
  };
  P.F = (d, c, op) => { P.o += `<path d="${d}" fill="${c}"${op ? ` opacity="${op}"` : ''}/>`; };
  P.L = (d, c, w, op) => { P.o += `<path d="${d}" fill="none" stroke="${c || FIG_INK}" stroke-width="${w || 1.8}"${op ? ` opacity="${op}"` : ''}/>`; };
  P.C = (x, y, r, c, w) => { P.o += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${w === 0 ? '' : ` stroke="${FIG_INK}" stroke-width="${w || 1.8}"`}/>`; };
  P.ball = (x, y, r, c, o) => P.S(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, c, o);
  // рука, лапа, хвост: толстая линия с контуром и бликом
  P.limb = (d, c, w) => { P.o += `<path d="${d}" fill="none" stroke="${FIG_INK}" stroke-width="${w + 4.4}"/><path d="${d}" fill="none" stroke="${figDk(c, 0.3)}" stroke-width="${w}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w * 0.62}" transform="translate(${-w * 0.14} ${-w * 0.14})"/>`; };
  P.at = (x, y, a, sx, sy, f) => { P.o += `<g transform="translate(${x} ${y})${a ? ` rotate(${a})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${sx} ${sy})` : ''}">`; f(); P.o += '</g>'; };
  P.glow = (x, y, r, c, op) => { const id = 'g' + P.n++; P.defs += `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${op || 0.9}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`; P.o += `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`; };
  return P;
}

// ---------- вещи в руках: рука — в точке (0, 0), вверх — минус ----------
const FIG_STEEL = '#CBD5DE', FIG_WOOD = '#8A5A30', FIG_GOLD = '#EDB233';
const pole = (P, a, b, c, w) => P.S(`M${-(w || 1.9)} ${a}h${2 * (w || 1.9)}V${b}h${-2 * (w || 1.9)}z`, c || FIG_WOOD, { w: 1.8, x: -1.3, y: 0 });
const FIG_ITEM = {
  sword(P, c, t) { P.S('M-3.8-8V-40L0-48 3.8-40V-8z', c || FIG_STEEL, { x: -3.4, y: 0, hi: 'M-1.6-38V-10', hw: 1.2 }); P.S('M-9-11.500h18v4.600h-18z', t || FIG_GOLD); P.S('M-2.200-7h4.400V6h-4.400z', '#6B4226', { w: 1.6 }); P.ball(0, 8, 2.8, t || FIG_GOLD, { w: 1.8 }); },
  gsword(P, c, t) { P.S('M-5.600-8V-44L0-56 5.600-44V-8z', c || FIG_STEEL, { x: -5, y: 0, hi: 'M-2.600-42V-10', hw: 1.6 }); P.S('M-12-12q12 4 24 0v5q-12 4-24 0z', t || FIG_GOLD); P.S('M-2.400-7h4.800V10h-4.800z', '#6B4226', { w: 1.6 }); P.ball(0, 12, 3.4, t || FIG_GOLD, { w: 1.8 }); },
  dagger(P, c, t) { P.S('M-3-6L-2.600-20 0-26 2.600-20 3-6z', c || FIG_STEEL, { x: -2.600, y: 0 }); P.S('M-6-8h12v3.600H-6z', t || FIG_GOLD, { w: 1.8 }); },
  saber(P, c) { P.S('M-3-8Q-6-30 8-46 11-26 3.600-8z', c || FIG_STEEL, { x: -2.6, y: -1 }); P.S('M-7-10Q0-4 7-10V-5Q8 4 2 6L-7-5z', FIG_GOLD, { w: 1.8 }); },
  axe(P, c) { pole(P, -42, 18); P.S('M1-40Q14-46 18-34 20-22 10-16 8-24 1-25z', c || FIG_STEEL, { x: -3 }); },
  baxe(P, c) { pole(P, -46, 20); P.S('M0-41Q14-50 20-38 21-24 10-18 8-26 0-27zM0-41Q-14-50-20-38-21-24-10-18-8-26 0-27z', c || FIG_STEEL, { x: -2.400 }); pole(P, -48, -20, FIG_WOOD); },
  spear(P, c) { pole(P, -36, 28); P.S('M0-54Q8-42 3-33H-3Q-8-42 0-54z', c || FIG_STEEL, { x: -3, y: 0 }); P.S('M-4-35h8v4h-8z', '#C8382E', { w: 1.5 }); },
  halberd(P, c) { pole(P, -40, 28); P.S('M0-56L4-40H-4z', c || FIG_STEEL); P.S('M2-41Q16-46 16-32 14-24 2-27zM-2-40l-10 5 10 5z', c || FIG_STEEL, { w: 2 }); },
  lance(P, c, t) { P.S('M-1-58L-6 4H6L1-58z', c || '#F4F1EA', { in: `<path d="M-8-4L8-14M-8-20L8-30M-8-36L8-46" stroke="${figC(t, 'red')}" stroke-width="5"/>` }); P.S('M-9 2Q0 12 9 2z', FIG_STEEL); },
  mace(P, c) { pole(P, -28, 14); P.S('M0-46l5 5 7-1-1 7 5 5-5 5 1 7-7-1-5 5-5-5-7 1 1-7-5-5 5-5-1-7 7 1z', c || '#8E97A3', { w: 2 }); },
  hammer(P, c) { pole(P, -34, 18); P.S('M-13-44h26v15h-26z', c || '#8E97A3', { hi: 'M-10-40H8' }); P.S('M-4-46h8v19h-8z', figDk(c || '#8E97A3', 0.12), { w: 1.8 }); },
  bigham(P, c, t) { pole(P, -36, 24, null, 2.6); P.S('M-19-54h38v22h-38z', c || '#8E97A3', { hi: 'M-15-49H12', w: 2.6 }); P.S('M-19-54h8v22h-8zM11-54h8v22h-8z', figC(t, 'gld'), { w: 2 }); },
  pick(P) { pole(P, -36, 22); P.S('M-22-30Q-8-48 0-44 8-48 22-30 8-38 0-36-8-38-22-30z', '#A6B2BE'); },
  staff(P, c, w) { pole(P, -36, 28, w ? figC(w) : FIG_WOOD); P.glow(0, -44, 15, figC(c, 'sky'), 0.7); P.S('M-7-34Q-12-46-5-52M7-34', FIG_WOOD, { w: 3 }); P.ball(0, -44, 7.5, figC(c, 'sky'), { hi: 'M-3-46.500q1-2.500 3-3' }); P.L('M-6-34q-4-4-3-9M6-34q4-4 3-9', FIG_INK, 2.4); },
  oldstaff(P, c) { P.S('M-2.500 28L-2-34Q-3-44-10-46-6-54 2-51 10-48 7-38 4-34 3 28z', figC(c, 'lea')); P.C(-1, -45, 2.4, '#8FE07A', 1.4); },
  wand(P, c) { P.S('M-1.700-20h3.400V6h-3.400z', '#5E3A22', { w: 1.6 }); P.glow(0, -25, 12, figC(c, 'yel'), 0.95); P.F('M0-35l2.600 7 7 2.600-7 2.600-2.600 7-2.600-7-7-2.600 7-2.600z', figLt(figC(c, 'yel'), 0.45)); },
  crook(P, c) { P.S('M-2 28V-34Q-2-50 8-50 17-49 16-40 14-33 7-35 11-37 11-42 9-46 6-45 2-43 2-34V28z', c ? figC(c) : FIG_GOLD, { w: 2 }); },
  cross(P, c) { pole(P, -34, 28, figC(c, 'gld')); P.S('M-3-54h6v8h8v6H3v9h-6v-9h-8v-6h8z', figC(c, 'gld')); },
  bow(P, c) { P.L('M8-38Q-1 0 8 38', '#F4F1EA', 1.2); P.S('M8-40Q-14-22-5 0-14 22 8 40 -4 22 0 0-4-22 8-40z', figC(c, 'lea'), { x: -1.200, y: 0, w: 2 }); P.L('M-22 0H22', FIG_INK, 3.4); P.L('M-22 0H20', '#C9995A', 1.6); P.S('M-30 0l9-4v8z', FIG_STEEL, { w: 1.5 }); },
  xbow(P) { P.S('M-3-24h6v36h-6z', FIG_WOOD); P.S('M-22-14Q0-32 22-14 0-24-22-14z', '#77828F'); P.L('M-20-14L0-6 20-14', '#F4F1EA', 1.1); P.S('M0-36l4 8h-8z', '#7FD35A', { w: 1.6 }); },
  torch(P) { pole(P, -20, 14); P.glow(0, -30, 20, '#FFB03A', 0.75); P.S('M0-48Q12-36 8-26 5-19 0-19-8-20-8-28-8-34-3-38-2-42 0-48z', '#FF8A2A', { dk: '#D94A1A' }); P.F('M0-36q6 6 3 12-3 4-6 0-2-5 3-12z', '#FFE27A'); },
  lantern(P, c) { P.L('M0 0V9', FIG_INK, 2.4); P.glow(0, 20, 22, figC(c, 'yel'), 0.75); P.S('M-7 9h14l3 5v14l-3 4H-7l-3-4V14z', '#5E4A3A', { in: `<path d="M-6 14H6V28H-6z" fill="${figLt(figC(c, 'yel'), 0.35)}"/><path d="M0 12V30M-8 21H8" stroke="#5E4A3A" stroke-width="1.600"/>` }); },
  lampole(P) { P.L('M0-40H-14V-34', FIG_INK, 3); pole(P, -44, 28); P.at(-14, -34, 0, 0.8, 0.8, () => FIG_ITEM.lantern(P)); },
  flag(P, c, t) { P.S(`M2-50Q14-56 22-49 30-44 36-49L34-24Q26-19 18-25 10-30 2-25z`, figC(c, 'red'), { in: `<path d="M19-47v20M8-38h22" stroke="${figC(t, 'gld')}" stroke-width="3.600"/>` }); pole(P, -54, 28); P.ball(0, -55, 3, FIG_GOLD, { w: 1.7 }); },
  banner(P, c, t) { pole(P, -52, 28); P.S('M-15-50H15V-16L8-21 0-14-8-21-15-16z', figC(c, 'red'), { in: `<path d="M0-44l4 7 7 1-5 5 1 7-7-3-7 3 1-7-5-5 7-1z" fill="${figC(t, 'gld')}"/>` }); P.S('M-17-54h34v4.500h-34z', FIG_WOOD, { w: 1.8 }); },
  trident(P, c) { pole(P, -30, 28, figC(c, 'gld')); P.S('M-2-30V-50L0-56 2-50V-30zM-11-32V-46L-13-50-9-52-7-46V-36H7V-46L9-52 13-50 11-46V-32z', figC(c, 'gld'), { w: 2 }); },
  scythe(P, c) { pole(P, -46, 28); P.S('M-2-46Q22-54 34-32 18-42-2-38z', figC(c, 'stl')); },
  sickle(P) { P.S('M-2 8V-8Q-14-20-4-32 10-38 16-26 6-32 0-26-6-18 2-8V8z', FIG_STEEL); P.S('M-3-6h6V9h-6z', FIG_WOOD, { w: 1.8 }); },
  broom(P) { pole(P, -30, 20, '#A8743C'); P.S('M-4 18H4L10 38Q0 42-10 38z', '#E0B04A', { in: '<path d="M-4 22L-6 40M0 22V41M4 22L6 40" stroke="#8A5A20" stroke-width="1.200"/>' }); },
  spade(P) { pole(P, -34, 14); P.S('M-6-36h12v4H-6z', FIG_WOOD, { w: 1.8 }); P.S('M-8 12H8V24Q6 34 0 36-6 34-8 24z', '#9AA6B2'); },
  oar(P) { pole(P, -30, 28); P.S('M-6-54Q0-60 6-54L5-30H-5z', '#C9995A'); },
  whip(P, c) { P.limb('M0-4Q-14-30 2-40 20-46 22-26', figC(c, 'brn'), 2); P.S('M-2.600-8h5.200V8h-5.200z', '#3D2A20', { w: 1.7 }); },
  hook(P) { P.S('M-5-2h10v7H-5z', '#8A5A30', { w: 1.8 }); P.L('M0-3V-12Q14-14 12-24 6-34-4-27', FIG_INK, 6.600); P.L('M0-3V-12Q14-14 12-24 6-34-4-27', '#CBD5DE', 3); },
  censer(P) { P.L('M0 0L4 18', FIG_INK, 1.6); P.glow(4, 14, 16, '#FFE9B0', 0.6); P.S('M-4 20H12V24Q10 32 4 32T-4 24zM-3 19Q4 9 11 19z', FIG_GOLD, { w: 1.9 }); },
  // в ладони
  book(P, c, t) { P.S('M-13-12Q-6-16 0-11 6-16 13-12V9Q6 5 0 10-6 5-13 9z', '#F7EBCB', { w: 2, in: '<path d="M0-11V10M-10-7l7-1M-10-3l7-1M-10 1l7-1M10-7l-7-1M10-3l-7-1M10 1l-7-1" stroke="#9A7A50" stroke-width="1"/>' }); P.L('M-14.500-10V12Q-6 7 0 12 6 7 14.500 12V-10', figC(c, 'crm'), 3.4); if (t) P.glow(0, -6, 14, figC(t), 0.6); },
  tome(P, c, t) { P.S('M-11-16H11V10H-11z', figC(c, 'crm'), { in: `<path d="M-9-14v22" stroke="#00000055" stroke-width="2"/>` }); P.S('M1-9l3 5 5 1-4 3 1 5-5-3-5 3 1-5-4-3 5-1z', figC(t, 'gld'), { w: 1.2 }); P.L('M-11 7H11', '#F7EBCB', 2); },
  scroll(P, c) { P.S('M-9-18H9V12H-9z', '#F7EBCB', { in: '<path d="M-5-10H5M-5-6H5M-5-2H3M-5 2H5" stroke="#9A7A50" stroke-width="1.200"/>' }); P.S('M-12-22H12V-16H-12zM-12 10H12V16H-12z', figC(c, 'tan'), { w: 1.8 }); },
  map(P) { P.S('M-15-14L-5-18 5-13 15-17V8L5 12-5 7-15 11z', '#F2DDA8', { in: '<path d="M-5-18V8M5-13V12" stroke="#C9A860" stroke-width="1.400"/><path d="M-11-6q5 6 9 1t8 2" stroke="#8A5A30" stroke-width="1.600" fill="none" stroke-dasharray="2.500 2"/><path d="M8-6l5 5M13-6l-5 5" stroke="#C8382E" stroke-width="2"/>' }); },
  quill(P, c) { P.S('M-1 8Q-2-14 10-30 14-14 2 0z', figC(c, 'wht'), { w: 1.8 }); P.L('M0 8Q2-10 9-24', FIG_INK, 1); },
  potion(P, c) { P.glow(0, 0, 16, figC(c, 'grn'), 0.5); P.S('M-3-16H3V-8Q11-4 10 4 8 12 0 12-8 12-10 4-11-4-3-8z', figLt(figC(c, 'grn'), 0.62), { in: `<path d="M-12 0Q0-4 12 0V14H-12z" fill="${figC(c, 'grn')}"/><circle cx="-3" cy="4" r="1.500" fill="#fff" opacity=".8"/><circle cx="3" cy="7" r="1" fill="#fff" opacity=".8"/>` }); P.S('M-4-20H4V-15H-4z', '#B98A50', { w: 1.6 }); },
  bomb(P) { P.ball(0, -2, 11, '#3A3744', { hi: 'M-6-5q1-4 5-5', hw: 2.4 }); P.S('M-3-16h6v5h-6z', '#77828F', { w: 1.6 }); P.L('M0-16Q2-24 9-23', '#C9995A', 2.2); P.glow(10, -24, 9, '#FFC93A', 1); P.F('M10-31l1.800 5 5 2-5 2-1.800 5-1.800-5-5-2 5-2z', '#FFF3A8'); },
  dyn(P) { for (const x of [-7, 0, 7]) P.S(`M${x - 3.400}-16h6.800V10h-6.800z`, '#C8382E', { w: 1.8 }); P.S('M-11-6H11V0H-11z', '#5E3A22', { w: 1.6 }); P.L('M0-16Q2-26 9-25', '#C9995A', 2); P.glow(10, -26, 9, '#FFC93A', 1); P.C(10, -26, 2, '#FFF3A8', 0); },
  die(P, c) { P.S('M0-17L13-10V4L0 12-13 4V-10z', figC(c, 'wht'), { x: -5, y: 0, w: 2.2, in: `<path d="M0-17L13-10 0-3-13-10z" fill="#fff"/><path d="M0-3V12M0-3L13-10M0-3L-13-10" stroke="${FIG_INK}" stroke-width="1.500"/><g fill="#C8382E"><ellipse cx="0" cy="-10" rx="2.600" ry="1.600"/><circle cx="-9" cy="-3" r="1.500"/><circle cx="-4" cy="4.500" r="1.500"/><circle cx="4" cy="-0.500" r="1.400"/><circle cx="9" cy="1" r="1.400"/><circle cx="6.500" cy="3.500" r="1.400"/></g>` }); },
  cards(P) { for (const [a, c] of [[-24, '#F4F1EA'], [0, '#F4F1EA'], [24, '#F4F1EA']]) P.at(0, 4, a, 1, 1, () => { P.S('M-7-26H7V-6H-7z', c, { w: 1.8 }); P.F('M0-21q4 4 0 9-4-5 0-9z', a ? '#33303C' : '#C8382E'); }); },
  bag(P, c) { P.S('M-4-10Q0-14 4-10L3-6Q12 0 10 9 6 14 0 14T-10 9Q-12 0-3-6z', figC(c, 'lea')); P.L('M-4-6H4', '#EDB233', 2.4); P.S('M0-1a4 4 0 1 0 .01 0z', FIG_GOLD, { w: 1.4 }); },
  coin(P) { P.ball(0, -4, 9, FIG_GOLD, { hi: 'M-5-6q1-3 4-4' }); P.L('M-2-8L2-8 2 0M-2 0H4', '#A8701A', 2); },
  coins(P) { for (const y of [8, 4, 0, -4]) P.S(`M-9 ${y}a9 3.600 0 1 1 18 0v3a9 3.600 0 1 1-18 0z`, FIG_GOLD, { w: 1.6 }); },
  key(P) { P.S('M0-20a7 7 0 1 0 .01 0zM0-16.500a3.500 3.500 0 1 1-.01 0z', FIG_GOLD, { w: 1.8 }); P.S('M-1.800-6H1.800V14H-1.800zM1.800 5H7V8.500H1.800zM1.800 10H6V13.500H1.800z', FIG_GOLD, { w: 1.6 }); },
  mug(P) { P.L('M9-6Q18-6 17 2 16 8 9 7', FIG_INK, 5); P.L('M9-6Q18-6 17 2 16 8 9 7', '#C9995A', 2); P.S('M-9-10H9V11H-9z', '#A8743C', { in: '<path d="M-3-10V12M4-10V12" stroke="#5E3A22" stroke-width="1.300"/>' }); P.S('M-10-9Q-13-15-7-16-4-21 1-18 7-21 9-15 13-12 9-8 4-11 0-8-5-11-10-9z', '#FFFBEA', { w: 1.9 }); },
  lute(P, c) { P.at(0, 0, 28, 1, 1, () => { P.S('M-2.600-34h5.200V-8h-5.200z', '#5E3A22', { w: 1.8 }); P.S('M-5-41H5L3-33H-3z', '#5E3A22', { w: 1.8 }); P.S('M0-12Q14-8 12 6 9 16 0 16T-12 6Q-14-8 0-12z', figC(c, 'orn')); P.C(0, 2, 4, '#3D2A20', 1.4); P.L('M-1.500-32V12M1.500-32V12', '#FFF3D0', 0.8); }); },
  harp(P) { P.S('M-9 14V-22Q4-34 14-18L10-16Q4-26-4-18V8L12 10V15z', FIG_GOLD); P.L('M0-18V9M4-17V9M8-14V10', '#FFF3D0', 1); },
  horn(P, c) { P.S('M-12 6Q-14-6-2-8 8-10 12-26L24-18Q18 2 2 6-6 8-8 8z', figC(c, 'bon'), { w: 2 }); P.L('M10-25L24-17', '#EDB233', 3.4); P.L('M-3-8L0 6', '#EDB233', 2.6); },
  trumpet(P, c) { P.S('M-6-3H-2V-44Q-14-56-14-60H14Q14-56 2-44V-3z', FIG_GOLD, { hi: 'M-1-42V-8', hw: 1.200 }); if (c) P.S('M2-40H22V-16L12-21 2-16z', figC(c, 'red'), { w: 1.9 }); },
  drum(P, c) { P.S('M-14-8V8Q0 16 14 8V-8z', figC(c, 'red'), { in: '<path d="M-14-6L-7 12 0-6 7 12 14-6" stroke="#F7EBCB" stroke-width="1.600" fill="none"/>' }); P.S('M-14-8a14 5 0 1 0 28 0a14 5 0 1 0-28 0z', '#F7EBCB', { w: 2 }); },
  bell(P, c) { P.S('M-3-14h6v5h-6z', FIG_WOOD, { w: 1.7 }); P.S('M0-10Q9-9 9 2L13 9H-13L-9 2Q-9-9 0-10z', figC(c, 'gld'), { hi: 'M-5-3Q-5 3-7 6' }); P.C(0, 11, 3, '#8A5A20', 1.6); },
  candle(P) { P.glow(0, -20, 18, '#FFD27A', 0.8); P.S('M-4-12h8V8h-8z', '#FFF6E0', { w: 1.8 }); P.F('M0-26q5 6 3 10-3 4-6 0-1-5 3-10z', '#FF9A2A'); P.F('M0-21q2 3 1 5-1 2-2 0 0-3 1-5z', '#FFF3A8'); P.S('M-8 7H8V11H-8z', FIG_GOLD, { w: 1.6 }); },
  skull(P, c) { if (c) P.glow(0, -4, 18, figC(c), 0.7); P.S('M-10-6Q-10-17 0-17T10-6Q10 1 6 3V9H-6V3Q-10 1-10-6z', '#EFE6CF'); P.C(-4, -4, 2.8, c ? figC(c) : FIG_INK, 0); P.C(4, -4, 2.8, c ? figC(c) : FIG_INK, 0); P.F('M0 0l2 4h-4z', FIG_INK); P.L('M-2 6V9M2 6V9', FIG_INK, 1.2); },
  orb(P, c) { P.glow(0, -8, 20, figC(c, 'pur'), 0.75); P.ball(0, -8, 11, figLt(figC(c, 'pur'), 0.25), { hi: 'M-6-11q1-5 6-6', hw: 2.4, ho: 0.85 }); P.F('M-5-4q5-6 10 0-3 4-10 0z', '#fff', 0.5); P.S('M-7 3H7L9 8H-9z', FIG_GOLD, { w: 1.7 }); },
  fire(P, c) { P.glow(0, -12, 22, figC(c, 'fir'), 0.85); P.S('M0-32Q14-18 10-6 6 2 0 2-10 1-10-9-9-15-4-18-3-25 0-32z', figC(c, 'fir'), { dk: figDk(figC(c, 'fir'), 0.2), w: 2 }); P.F('M0-18q7 7 4 14-4 5-8 0-3-7 4-14z', figLt(figC(c, 'yel'), 0.55)); },
  ladle(P) { P.S('M-2 10V-24H2V10z', '#A8743C', { w: 1.7 }); P.S('M-10-34a10 10 0 0 0 20 0z', '#9AA6B2'); },
  scis(P) { P.L('M-4 6L6-26M4 6L-6-26', FIG_INK, 6); P.L('M-4 6L6-26M4 6L-6-26', '#CBD5DE', 3); P.C(-6, 9, 4, 'none', 2.6); P.C(6, 9, 4, 'none', 2.6); },
  mirror(P, c) { P.S('M-2.500 6h5v14h-5z', FIG_GOLD, { w: 1.7 }); P.S('M0-24Q14-22 13-8 11 7 0 8-11 7-13-8-14-22 0-24z', FIG_GOLD); P.S('M0-19Q9-18 9-8 8 2 0 3-8 2-9-8-9-18 0-19z', figC(c, 'ice'), { w: 1.6, hi: 'M-5-10L1-16M-3-4L5-13' }); },
  hourglass(P) { P.S('M-9-20H9V-16Q9-9 2-5 9-1 9 6V10H-9V6Q-9-1-2-5-9-9-9-16z', '#DFF2FA', { w: 1.9, in: '<path d="M-6-13H6L0-6zM-7 9Q0-1 7 9z" fill="#EDB233"/>' }); P.S('M-11-24H11V-19H-11zM-11 9H11V14H-11z', FIG_WOOD, { w: 1.8 }); },
  can(P) { P.L('M10-4L22-14', FIG_INK, 6.400); P.L('M10-4L22-14', '#6FB7B0', 3); P.S('M19-20l8 6-4 4-7-6z', '#6FB7B0', { w: 1.7 }); P.S('M-9-10H10L12 11H-11z', '#6FB7B0'); P.L('M-8-8Q-16-4-10 6', FIG_INK, 2.4); P.F('M26-8q2 4 0 6-2-2 0-6zM30-2q2 4 0 6-2-2 0-6zM22-2q2 4 0 6-2-2 0-6z', '#5FB8F0'); },
  flower(P, c) { P.L('M0 12Q-1-6 0-14', '#3F8A3C', 3); P.S('M-1 2q-10-2-11-9 9-1 11 9z', '#5DB24A', { w: 1.6 }); for (let i = 0; i < 5; i++) P.at(0, -18, i * 72, 1, 1, () => P.S('M0-2Q-7-8 0-14 7-8 0-2z', figC(c, 'pnk'), { w: 1.6 })); P.C(0, -18, 3.2, '#FFE27A', 1.4); },
  leaf(P, c) { P.S('M0 8Q-14-6 2-26 16-8 0 8z', figC(c, 'lim')); P.L('M0 8Q1-8 2-20', FIG_INK, 1.200); },
  acorn(P) { P.S('M-9-6Q-8 10 0 14 8 10 9-6z', '#C98A3E'); P.S('M-11-6Q-10-15 0-15T11-6Q0-2-11-6z', '#7C4E2C'); P.L('M0-15V-20', FIG_INK, 2.6); },
  shroom(P, c) { P.S('M-4-2Q-6 10-5 12H5Q6 10 4-2z', '#F7EBCB'); P.S('M-14-2Q-13-18 0-19 13-18 14-2 0 3-14-2z', figC(c, 'red')); P.F('M-7-8a2.600 2.600 0 1 0 .01 0zM4-12a2.200 2.200 0 1 0 .01 0zM8-5a1.800 1.800 0 1 0 .01 0z', '#FFF6E0'); },
  chalice(P, c) { P.S('M-9-16H9Q9-3 2-1V6L7 10H-7L-2 6V-1Q-9-3-9-16z', FIG_GOLD, { w: 2 }); P.S('M-9-16a9 2.800 0 1 0 18 0a9 2.800 0 1 0-18 0z', figC(c, 'crm'), { w: 1.6 }); },
  gem(P, c) { P.glow(0, -6, 18, figC(c, 'tea'), 0.55); P.S('M-7-16H7L12-8 0 9-12-8z', figC(c, 'tea'), { in: '<path d="M-7-16L-4-8 0 9 4-8 7-16M-12-8H12" stroke="#fff" stroke-width="1.200" opacity=".7" fill="none"/>' }); },
  fish(P, c) { P.S('M-14-4Q-4-16 8-6L17-13V6L8-2Q-4 8-14-4z', figC(c, 'sky')); P.C(-7, -5, 1.5, FIG_INK, 0); },
  pearl(P) { P.S('M-14 2Q-14 13 0 13T14 2Q0 7-14 2z', '#E7B6A0'); P.S('M-14 0Q-16-16 0-18 16-16 14 0 0-6-14 0z', '#F1C7B2'); P.ball(0, -1, 5.6, '#FFFFFF', { hi: 'M-2.500-3q1-1.500 2.500-2' }); },
  spy(P) { P.at(0, 0, 40, 1, 1, () => { P.S('M-4-10h8V8h-8z', '#8A5A30', { w: 1.9 }); P.S('M-5.500-28h11V-10h-11z', FIG_GOLD, { w: 1.9 }); }); },
  meat(P) { P.S('M-3 14L-2 2-12-4Q-15-18 0-22 15-20 13-6 8 2 3 3L4 14Q0 18-3 14z', '#C86A3C'); P.S('M-3.500 5H3.500L5 14Q0 19-5 14z', '#F7EBCB', { w: 1.7 }); },
  gear(P, c) { P.S('M-3-18h6l1 5 5 2 4-3 4 5-3 4 1 5 5 1v0l-5 5-4-1-4 3-1 5h-6l-1-5-5-2-4 2-4-5 3-4-1-5-4-2 2-6 5 1 4-3z', figC(c, 'brz'), { w: 1.8 }); P.C(1, -2, 4, FIG_INK, 0); },
  sling(P) { P.S('M-2.600 14V0L-10-14-6-17 0-6 6-17 10-14 2.600 0V14z', FIG_WOOD, { w: 2 }); P.L('M-8-15Q0-6 8-15', '#C8382E', 2.4); P.C(0, -11, 3.6, '#8E97A3', 1.6); },
  shoe(P) { P.S('M-10 8Q-16-18 0-19 16-18 10 8L4 7Q8-12 0-12-8-12-4 7z', '#A6B2BE', { in: '<g fill="#33303C"><circle cx="-9.500" cy="0" r="1.200"/><circle cx="-9" cy="-9" r="1.200"/><circle cx="9.500" cy="0" r="1.200"/><circle cx="9" cy="-9" r="1.200"/></g>' }); },
  letter(P) { P.S('M-13-13H13V6H-13z', '#F7EBCB', { in: '<path d="M-13-13L0-2 13-13" stroke="#9A7A50" stroke-width="1.600" fill="none"/>' }); P.C(0, -2, 3.4, '#C8382E', 1.5); },
  helmet(P, c) { P.S('M-12 6V-4Q-11-18 0-18T12-4V6H5V-3H2V8H-2V-3H-5V6z', figC(c, 'stl')); P.S('M-1-18Q-2-28 8-29 5-22 3-17z', '#C8382E', { w: 1.6 }); },
  brush(P) { P.S('M-2 10V-10H2V10z', FIG_WOOD, { w: 1.6 }); P.S('M-6-10H6L4-24Q0-28-4-24z', '#EFE6CF', { w: 1.9 }); },
  chisel(P) { P.S('M-2.600 8V-6H2.600V8z', FIG_WOOD, { w: 1.7 }); P.S('M-3.600-6V-20L0-25 3.600-20V-6z', '#CBD5DE', { w: 1.8 }); },
  tongs(P) { P.L('M-6 10L4-14Q8-24 0-28M6 10L-4-14Q-8-24 0-28', FIG_INK, 5); P.L('M-6 10L4-14Q8-24 0-28M6 10L-4-14Q-8-24 0-28', '#8E97A3', 2.4); P.glow(0, -30, 12, '#FF8A2A', 0.8); P.S('M-5-36H5V-26H-5z', '#FF9A3C', { w: 1.8 }); },
  needle(P) { P.L('M0 6L6-30', FIG_INK, 4.400); P.L('M0 6L6-30', '#E8EEF4', 2); P.L('M6-28Q20-24 12-12T18 4', '#C8382E', 1.6); },
  rune(P, c) { P.glow(0, -5, 20, figC(c, 'orn'), 0.7); P.S('M-9-17L5-20 11-6 7 8-7 9-12-4z', '#8C8578'); P.L('M-3-12V3M-3-12L4-7-3-3', figLt(figC(c, 'orn'), 0.2), 2.6); },
  claw(P, c) { P.S('M-6 2L-10-10-3-4-1-14 3-4 9-10 6 3z', figC(c, 'bon'), { w: 1.7 }); },
  round(P, c, t) { P.ball(0, 0, 17, figC(c, 'red'), { w: 2.6, in: `<path d="M0-18V18M-18 0H18" stroke="${figC(t, 'wht')}" stroke-width="7"/>` }); P.L('M-17 0a17 17 0 1 0 34 0a17 17 0 1 0-34 0', '#8E97A3', 2.4); P.L('M-18.600 0a18.600 18.600 0 1 0 37.200 0a18.600 18.600 0 1 0-37.200 0', FIG_INK, 1.8); P.ball(0, 0, 5, '#CBD5DE', { w: 2 }); },
  kite(P, c, t) { P.S('M-15-18Q0-24 15-18 17 8 0 25-17 8-15-18z', figC(c, 'blu'), { w: 2.8, in: `<path d="M0-24V26M-18-6H18" stroke="${figC(t, 'gld')}" stroke-width="6"/>` }); },
  kitel(P, c, t) { P.S('M-15-18Q0-24 15-18 17 8 0 25-17 8-15-18z', figC(c, 'blu'), { w: 2.8 }); P.S('M0-14l4 8 9 1-6.500 6 1.600 9L0 6l-8 4 1.600-9L-13-5l9-1z', figC(t, 'gld'), { w: 1.5 }); },
  tower(P, c, t) { P.S('M-16-24Q0-30 16-24V24Q0 30-16 24z', figC(c, 'irn'), { w: 2.8, in: `<path d="M0-30V30" stroke="${figC(t, 'gld')}" stroke-width="5"/><path d="M-18-14H18M-18 12H18" stroke="${figC(t, 'gld')}" stroke-width="3.400"/>` }); P.ball(0, 0, 5, FIG_GOLD, { w: 1.9 }); },
  spiked(P, c) { for (let i = 0; i < 8; i++) P.at(0, 0, i * 45, 1, 1, () => P.S('M-4-15L0-26 4-15z', '#CBD5DE', { w: 1.7 })); P.ball(0, 0, 16, figC(c, 'crm'), { w: 2.6 }); P.ball(0, 0, 5, '#CBD5DE', { w: 1.9 }); },
};
