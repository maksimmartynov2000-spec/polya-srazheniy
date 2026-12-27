// ===================== ОСОБЫЕ РИСУНКИ: свитки, стена, предметы новых карт (27.12.2026) =====================
const FIG_WALL = '#D8CDB8';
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
