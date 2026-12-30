// ===================== ОСОБЫЕ РИСУНКИ: свитки, стена, предметы новых карт (27.12.2026) =====================
// стена с кладкой: левый верхний угол, ширина, высота, цвет; t — на сколько стена шире внизу
const figWall = (P, x, y, w, h, c, t) => {
  t = t || 0; let d = '';
  for (let i = 1, r = y + 7; r < y + h - 2; r += 7, i++) { d += `M${x - 6} ${r}h${w + 12}`; for (let a = x + (i % 2 ? 6 : 12); a < x + w; a += 12) d += `M${a} ${r}v7`; }
  P.S(`M${x} ${y}h${w}l${t} ${h}h${-w - 2 * t}z`, c, { hi: `M${x + 3} ${y + 4}V${y + h * 0.6}`, hw: 1.6, in: `<path d="${d}" stroke="${figDk(c, 0.2)}" stroke-width="1" fill="none" opacity=".7"/>` });
};
// зубцы: n штук на ширине w
const figMerl = (P, x, y, w, n, c, h) => { h = h || 8; const u = w / (2 * n - 1); let d = `M${x} ${y + h}`; for (let i = 0; i < n; i++) d += `V${y}h${u}V${y + h * 0.55}` + (i < n - 1 ? `h${u}` : ''); P.S(d + `V${y + h}z`, c, { w: 2 }); };
const figGrass = (P, c) => P.S('M2 96Q8 88 20 91 34 86 50 90 66 86 82 90 94 88 98 96 74 101 50 100 24 101 2 96z', c || '#6FA044', { w: 2 });
FIG_KIND.wallk = (P) => { figGrass(P); figWall(P, 6, 46, 88, 48, '#C4B8A0'); figMerl(P, 2, 32, 96, 5, '#D8CDB8', 17); P.at(50, 68, 0, 0.95, 0.95, () => FIG_ITEM.kite(P, figC('red'), figC('gld'))); P.S('M14 72h10v14H14zM76 72h10v14H76z', '#8E97A3', { w: 1.8 }); };
// боевой свиток: развёрнутый лист своего цвета с печатью; знак — отдельным слоем поверх
FIG_KIND.scr = (P, o) => { const c = figC(o.c && o.c[0], 'red'); P.glow(50, 50, 54, c, 0.75);
  P.S('M20 14H80V88H20z', '#F7EBCB', { hi: 'M26 22V80', in: `<path d="M20 14H80V22H20zM20 80H80V88H20z" fill="${c}" opacity=".35"/>` });
  P.S('M12 4H88V17H12z', c, { hi: 'M18 8H80', w: 2.4 }); P.S('M12 85H88V98H12z', c, { hi: 'M18 89H80', w: 2.4 }); for (const y of [10.5, 91.5]) { P.ball(10, y, 6, FIG_GOLD, { w: 2 }); P.ball(90, y, 6, FIG_GOLD, { w: 2 }); } };
FIG_ITEM.snow = (P) => { P.glow(0, 0, 34, '#BFEAFF', 0.9); for (const [w, c] of [[9.5, FIG_INK], [5, '#5FB4E0']]) for (let i = 0; i < 6; i++) P.at(0, 0, i * 60, 1, 1, () => P.L('M0 0V-24M-7-20L0-13 7-20', c, w * 0.75)); P.ball(0, 0, 4.5, '#EAF8FF', { w: 1.8 }); };
FIG_ITEM.voidk = (P) => { P.glow(0, 0, 32, '#7B4BB8', 0.9); P.ball(0, 0, 22, '#3A2560', { w: 2.6, hi: 'M-15-6Q-12-16-2-18' }); P.L('M12-2Q8-14-3-12-13-8-11 3-6 13 4 9 9 4 4 0 0-2-2 2', '#C9B6E6', 3.4); };
FIG_ITEM.flip = (P) => { for (const s of [1, -1]) P.at(0, 0, s === 1 ? 0 : 180, 1, 1, () => { P.L('M-20 4Q-20-18 2-18H8', FIG_INK, 11); P.S('M6-31L23-18 6-5z', s === 1 ? '#EDB233' : '#C8382E', { w: 2.2 }); P.L('M-20 4Q-20-18 2-18H9', s === 1 ? '#EDB233' : '#C8382E', 6.4); }); };
// фон рисунка: луна, лучи, звёзды
FIG_KIND.moonr = (P) => FIG_BACK.moon(P, '#D8402E');
FIG_KIND.rays = (P, o) => FIG_BACK.rays(P, figC(o.c && o.c[0], 'yel'));
FIG_KIND.stars = (P, o) => FIG_BACK.stars(P, figC(o.c && o.c[0], 'yel'));
FIG_KIND.moonb = (P) => FIG_BACK.moon(P, '#FFF0C4');
// летучая мышь, гроб, глаза в кустах
FIG_KIND.batb = (P, o) => { const c = figC(o.c && o.c[0], 'blk'), i = figC(o.c && o.c[1], 'crm');
  for (const k of [1, -1]) P.at(50, 52, 0, k, 1, () => P.S('M8-6Q22-34 48-38 42-22 49-4 38-6 36 8 26 2 20 16 12 8 6 14z', c, { in: `<path d="M10 0L46-34M12 2L36 4M12 0L46-6" stroke="${i}" stroke-width="2"/>` }));
  P.S('M36 34L34 12 46 24H54L66 12 64 34Q70 60 50 74 30 60 36 34z', c, { hi: 'M40 34Q40 28 45 27' }); P.F('M39 26L38 18 43 24zM61 26L62 18 57 24z', i);
  for (const x of [43, 57]) { P.glow(x, 38, 8, figC(o.eye && o.eye[0], 'red'), 0.9); P.C(x, 38, 3.4, '#FFE9A8', 1.4); P.C(x, 38.6, 1.6, FIG_INK, 0); }
  P.S('M47 44H53L50 48z', i, { w: 1.4 }); P.F('M44 51l2 6 2-5zM52 52l2 5 2-6z', '#fff'); P.L('M42 51Q50 55 58 51', FIG_INK, 1.8); };
FIG_KIND.coffin = (P) => { P.glow(50, 50, 48, '#D8402E', 0.55); P.S('M34 2H66L82 30 70 98H30L18 30z', '#4E2F1C', { hi: 'M27 30L38 9' }); P.S('M38 9H62L74 31 64 91H36L26 31z', '#8E1F35', { in: '<path d="M30 26L70 40M28 40L70 54M31 56L68 68M33 70L66 80" stroke="#C8384E" stroke-width="2.4" opacity=".6"/>', w: 2 });
  for (const x of [42, 58]) { P.glow(x, 36, 8, '#FF5A4A', 1); P.C(x, 36, 3, '#FFD9A8', 1.3); } P.S('M41 46Q50 50 59 46 58 53 50 54 42 53 41 46z', '#3A0A12', { w: 1.6 }); P.F('M43 47l2 6 2-5zM53 48l2 5 2-6z', '#fff');
  P.S('M20 58Q30 54 34 60L32 66Q24 66 18 64z', '#DCE3EA', { w: 1.8 }); P.L('M22 60v5M26 60v5M30 61v4', FIG_INK, 1.4); };
FIG_KIND.eyesb = (P, o) => { for (const x of [40, 60]) { P.C(x, 50, 8, FIG_INK, 0); P.C(x, 50, 6, figC(o.c && o.c[0], 'yel'), 0); P.C(x + 1, 50, 2.4, FIG_INK, 0); } };
// Голодный Котёл — босс Похода: котёл с глазами и зубами, в вареве — черепа
FIG_KIND.cauld = (P) => {
  P.S('M22 88L14 99H24L32 91zM78 88L86 99H76L68 91z', '#3A3440'); P.L('M10 44Q-2 60 12 70M90 44Q102 60 88 70', FIG_INK, 6.500); P.L('M10 44Q-2 60 12 70M90 44Q102 60 88 70', '#77828F', 3);
  P.at(33, 26, -12, 0.75, 0.75, () => FIG_ITEM.skull(P)); P.at(69, 24, 14, 0.7, 0.7, () => FIG_ITEM.skull(P)); P.at(50, 10, 0, 0.62, 0.62, () => FIG_ITEM.skull(P));
  P.S('M16 36Q24 22 36 32 44 20 54 31 66 21 72 32 82 26 85 38L80 46H20z', '#93C83E', { hi: 'M26 34Q32 30 36 35' });
  P.S('M9 42Q50 54 91 42Q100 94 50 96T9 42z', '#4A4452', { hi: 'M17 56Q18 74 28 84' }); P.S('M6 36Q50 50 94 36V45Q50 60 6 45z', '#5D5668');
  P.S('M24 72Q50 82 76 72 74 91 50 91T24 72z', '#8E1F35', { in: '<path d="M27 72l5 9 6-7 6 9 6-8 6 8 6-9 6 7 5-9z" fill="#F4F1EA"/>' });
  for (const x of [35, 65]) { P.glow(x, 62, 13, '#93C83E', 1); P.C(x, 62, 6.500, '#F6D55A', 2); P.C(x, 62, 2.600, FIG_INK, 0); }
  P.L('M26 53L42 58M74 53L58 58', FIG_INK, 3.400);
};
