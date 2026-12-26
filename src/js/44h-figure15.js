// ===================== РИСУНКИ ВЕРСИИ 15 (26.12.2026) =====================
// Зодчие, Наездники, Повелители бури, Огнепоклонники и новые герои. Люди и звери — из тех же частей, что и раньше;
// Постройки — свой набор: стена, зубцы, крыша, дверь и окна, в которых горит свет (окна — «глаза» постройки).
const FIG_WALL = '#D8CDB8', FIG_ROOF = '#B5523A', FIG_LIT = '#FFD66B';
// стена с кладкой: левый верхний угол, ширина, высота, цвет; t — на сколько стена шире книзу
const figWall = (P, x, y, w, h, c, t) => {
  t = t || 0; let d = '';
  for (let i = 1, r = y + 7; r < y + h - 2; r += 7, i++) { d += `M${x - 6} ${r}h${w + 12}`; for (let a = x + (i % 2 ? 6 : 12); a < x + w; a += 12) d += `M${a} ${r}v7`; }
  P.S(`M${x} ${y}h${w}l${t} ${h}h${-w - 2 * t}z`, c, { hi: `M${x + 3} ${y + 4}V${y + h * 0.6}`, hw: 1.6, in: `<path d="${d}" stroke="${figDk(c, 0.2)}" stroke-width="1" fill="none" opacity=".7"/>` });
};
// зубцы: n штук на ширине w
const figMerl = (P, x, y, w, n, c, h) => { h = h || 8; const u = w / (2 * n - 1); let d = `M${x} ${y + h}`; for (let i = 0; i < n; i++) d += `V${y}h${u}V${y + h * 0.55}` + (i < n - 1 ? `h${u}` : ''); P.S(d + `V${y + h}z`, c, { w: 2 }); };
const figRoof = (P, x, y, w, h, c) => P.S(`M${x} ${y}L${x + w / 2} ${y - h} ${x + w} ${y}Q${x + w / 2} ${y + 5} ${x} ${y}z`, c, { in: `<path d="M${x + w * 0.2} ${y - h * 0.3}q${w * 0.3} 5 ${w * 0.6} 0M${x + w * 0.32} ${y - h * 0.58}q${w * 0.18} 4 ${w * 0.36} 0" stroke="${figDk(c, 0.3)}" stroke-width="1.6" fill="none"/>` });
// светящееся окно; g — зрачок (окно смотрит)
const figWin = (P, x, y, w, h, g, c) => { P.glow(x, y, w * 1.9, c || '#FFC04A', 0.75); P.S(`M${x - w / 2} ${y + h / 2}V${y - h / 6}Q${x - w / 2} ${y - h / 2} ${x} ${y - h / 2}T${x + w / 2} ${y - h / 6}V${y + h / 2}z`, c || FIG_LIT, { w: 1.9, x: -1, y: -1 }); if (g) { P.C(x + 0.6, y + 1, w * 0.24, FIG_INK, 0); P.C(x - 0.6, y - 0.6, w * 0.09, '#fff', 0); } };
const figDoor = (P, x, y, w, h, c) => { P.S(`M${x - w / 2} ${y}V${y - h * 0.55}Q${x - w / 2} ${y - h} ${x} ${y - h}T${x + w / 2} ${y - h * 0.55}V${y}z`, c || '#7C4E2C', { w: 2.2, in: `<path d="M${x} ${y - h}V${y}M${x - w / 4} ${y - h}V${y}M${x + w / 4} ${y - h}V${y}" stroke="#4E2F1C" stroke-width="1.2"/>` }); P.C(x + w * 0.14, y - h * 0.4, 1.3, FIG_GOLD, 0.8); };
const figFlag = (P, x, y, c, s) => { P.L(`M${x} ${y}V${y - 17}`, FIG_INK, 2.6); P.S(`M${x} ${y - 17}q${(s || 1) * 7}-4 ${(s || 1) * 14} 1l${(s || 1) * -4} 4 ${(s || 1) * 4} 4q${(s || 1) * -7}-4 ${(s || 1) * -14}-1z`, c, { w: 1.7 }); };
const figGrass = (P, c) => P.S('M2 96Q8 88 20 91 34 86 50 90 66 86 82 90 94 88 98 96 74 101 50 100 24 101 2 96z', c || '#6FA044', { w: 2 });

const FIG_BLD = {
  fence(P) { figGrass(P); for (const [x, y] of [[10, 34], [24, 26], [38, 31], [52, 22], [66, 30], [80, 27]]) P.S(`M${x} ${y + 10}l7-12 7 12V94H${x}z`, '#A8743C', { x: -2, y: 0, in: `<path d="M${x + 5} ${y + 16}v20M${x + 9} ${y + 40}v18" stroke="#7C4E2C" stroke-width="1.4"/>` });
    P.S('M4 48H96V55H4zM4 76H96V83H4z', '#8A5A30', { w: 2 }); for (const x of [38, 61]) { P.C(x, 43, 5, FIG_INK, 0); P.C(x, 43, 3.4, '#FFE27A', 0); P.C(x + 0.7, 43, 1.4, FIG_INK, 0); } P.at(50, 67, 0, 0.86, 0.86, () => FIG_ITEM.round(P, figC('red'), figC('wht'))); },
  watchb(P) { figGrass(P); P.L('M28 96L38 50M72 96L62 50M32 78L66 58M68 78L34 58', FIG_INK, 8); P.L('M28 96L38 50M72 96L62 50M32 78L66 58M68 78L34 58', '#A8743C', 4.2); P.S('M30 20H34V52H30zM66 20H70V52H66z', '#8A5A30', { w: 2 }); P.S('M34 22H66V48H34z', '#4E2F1C', { w: 1.8 }); },
  watchf(P) { P.S('M24 44H76V54H24z', '#A8743C', { in: '<path d="M34 44v10M44 44v10M54 44v10M64 44v10" stroke="#5E3A22" stroke-width="1.6"/>' }); figRoof(P, 20, 22, 60, 26, '#C08A3E'); figFlag(P, 50, 0, figC('red')); },
  kitchen(P) { figGrass(P); P.S('M66 34V6H80V40z', '#9A958C', { w: 2.2 }); P.ball(74, -2, 6, '#E8E4DC', { w: 1.8 }); P.ball(84, -6, 4, '#F4F1EA', { w: 1.6 }); figWall(P, 16, 46, 68, 48, '#C9A27A'); figRoof(P, 8, 48, 84, 26, '#8E3B2E'); P.S('M28 92V70Q28 56 50 56T72 70V92z', '#33303C', { w: 2.2 }); P.glow(50, 86, 20, '#FF9A2A', 0.95); P.F('M38 92q-1-9 6-13 1 5 5 6 1-8 5-11 8 8 7 18z', '#FF8A2A'); P.F('M44 92q0-5 4-8 5 3 4 8z', '#FFE27A'); P.S('M34 68H66Q66 84 50 84T34 68z', '#5B6470', { hi: 'M39 71q1 6 5 8' }); P.S('M31 65H69V70H31z', '#8E97A3', { w: 1.9 }); P.F('M38 65q4-5 8-2 4-5 8-1 5-3 8 3z', '#E9A24A'); },
  bell(P) { figGrass(P); figWall(P, 30, 50, 40, 45, FIG_WALL, 4); P.S('M24 14H76V52H24z', '#B9AE98', { w: 2.4 }); P.S('M32 52V30Q32 18 50 18T68 30V52z', '#4A3A5E', { w: 2.2 }); P.glow(50, 38, 18, '#FFE08A', 0.7); P.at(50, 38, 0, 1.15, 1.15, () => FIG_ITEM.bell(P)); figRoof(P, 18, 16, 64, 22, '#3E6EA8'); P.ball(50, -5, 3, FIG_GOLD, { w: 1.7 }); figWin(P, 42, 66, 7, 11, 1); figWin(P, 58, 66, 7, 11, 1); figDoor(P, 50, 95, 14, 16); },
  bridge(P) { for (const x of [6, 70]) { figWall(P, x, 26, 24, 62, FIG_WALL); figMerl(P, x - 3, 17, 30, 3, '#C4B8A0', 11); } figWin(P, 18, 44, 7, 11, 1); figWin(P, 82, 44, 7, 11, 1); P.S('M28 88V40Q50 22 72 40V88z', '#C4B8A0', { w: 2.4 }); P.S('M35 88V52Q50 36 65 52V88z', '#33303C', { w: 2.2 }); P.L('M41 48V80M50 44V80M59 48V80M36 58H64M36 68H64', '#77828F', 2.4); P.S('M34 74H66L82 98H18z', '#A8743C', { in: '<path d="M30 80H70M26 86H74M22 92H78" stroke="#5E3A22" stroke-width="1.6"/>' }); P.L('M30 40L20 92M70 40L80 92', FIG_INK, 4.4); P.L('M30 40L20 92M70 40L80 92', '#B9C4CF', 1.8); },
  bastion(P) { figGrass(P); figFlag(P, 26, 34, figC('red'), -1); figFlag(P, 74, 34, figC('red')); figWall(P, 14, 42, 72, 52, '#B9AE98', 7); figMerl(P, 8, 30, 84, 5, '#CFC4AE', 15); figWin(P, 38, 60, 9, 13, 1); figWin(P, 62, 60, 9, 13, 1); P.L('M31 51L44 55M69 51L56 55', FIG_INK, 3); P.S('M40 78H60V84H40z', '#33303C', { w: 1.8 }); for (const x of [20, 74]) P.S(`M${x} 74h7v12h-7z`, '#8E97A3', { w: 1.8 }); },
  chapel(P) { P.glow(50, 40, 52, '#FFE9A0', 0.8); figGrass(P); figWall(P, 22, 48, 56, 46, '#EFE8DA'); figRoof(P, 14, 50, 72, 30, '#5B7FB0'); P.S('M42 26H58V14H42z', '#EFE8DA', { w: 2 }); figRoof(P, 38, 15, 24, 14, '#5B7FB0'); P.S('M48.500-14h3v5h5v3h-5v8h-3v-8h-5v-3h5z', FIG_GOLD, { w: 1.6 }); figWin(P, 34, 66, 9, 15, 1); figWin(P, 66, 66, 9, 15, 1); figDoor(P, 50, 94, 16, 24, '#8A5A30'); P.C(50, 42, 5, '#7EC0F0', 1.8); P.L('M50 37V47M45 42H55', '#F4F1EA', 1.4); },
  dungeon(P) { P.glow(50, 56, 50, '#6A4AA0', 0.55); figWall(P, 20, 28, 60, 68, '#7C7688', 6); figMerl(P, 14, 14, 72, 4, '#8E889A', 16); P.S('M28 66V46Q28 34 50 34T72 46V66z', '#1E1826', { w: 2.4 }); P.L('M34 38V66M50 34V66M66 38V66', FIG_INK, 4.6); P.L('M34 38V66M50 34V66M66 38V66', '#B9C4CF', 2); for (const x of [42, 58]) { P.glow(x, 51, 11, '#FF6A4A', 1); P.C(x, 51, 4.6, '#FFE0A8', 1.4); P.C(x + 0.6, 51.6, 2, FIG_INK, 0); } figDoor(P, 50, 96, 18, 20, '#4E4652'); P.L('M22 70q8 8 6 18M78 70q-8 8-6 18', FIG_INK, 4.4); P.L('M22 70q8 8 6 18M78 70q-8 8-6 18', '#9AA6B2', 1.8); },
  ballista(P) { figGrass(P); figWall(P, 28, 46, 44, 49, FIG_WALL, 6); figMerl(P, 20, 34, 60, 4, '#C4B8A0', 14); figWin(P, 41, 63, 8, 12, 1); figWin(P, 59, 63, 8, 12, 1); figDoor(P, 50, 95, 14, 15); P.S('M44 38L38 22H62L56 38z', '#8A5A30', { w: 2 }); P.at(50, 16, 38, 1.5, 1.5, () => { P.S('M-26-6Q0-24 26-6 0-14-26-6z', '#77828F', { w: 1.7 }); P.L('M-24-6L0 6 24-6', '#F4F1EA', 1); P.S('M-3-20h6V14h-6z', FIG_WOOD, { w: 1.7 }); P.S('M0-30l5 9h-10z', '#CBD5DE', { w: 1.5 }); }); },
  citadel(P) { figGrass(P); for (const [x, y] of [[4, 40], [76, 40]]) { figWall(P, x, y, 20, 54, '#C4B8A0'); figRoof(P, x - 4, y + 1, 28, 24, FIG_ROOF); } figWall(P, 34, 26, 32, 40, '#D8CDB8'); figMerl(P, 29, 14, 42, 4, '#E4DAC6', 13); figFlag(P, 50, 14, figC('red')); figWall(P, 20, 58, 60, 36, '#CFC4AE'); figMerl(P, 18, 49, 64, 6, '#E4DAC6', 10); figWin(P, 43, 40, 8, 13, 1); figWin(P, 57, 40, 8, 13, 1); figDoor(P, 50, 94, 20, 25); figWin(P, 14, 58, 6, 10); figWin(P, 86, 58, 6, 10); },
  cathedral(P) { P.glow(50, 44, 54, '#FFE9A0', 0.75); for (const x of [10, 66]) { figWall(P, x, 34, 24, 61, '#EDE5D4'); figRoof(P, x - 3, 36, 30, 38, '#4F6FA8'); P.S(`M${x + 11}-9h2v4h4v2h-4v5h-2v-5h-4v-2h4z`, FIG_GOLD, { w: 1.3 }); } figWall(P, 32, 40, 36, 55, '#F7F1E4'); P.S('M28 42L50 14 72 42z', '#4F6FA8', { w: 2.4 }); P.glow(50, 50, 16, '#FF9AC0', 0.7); P.C(50, 50, 11, '#5B3C8A', 2.2); for (let i = 0; i < 8; i++) P.at(50, 50, i * 45, 1, 1, () => P.F('M0-2.5L-3-9 0-10.500 3-9z', ['#FF7A9A', '#7EC0F0', '#FFD66B', '#8FE07A'][i % 4])); P.C(50, 50, 2.6, '#FFF3D0', 1); figWin(P, 22, 58, 8, 17, 1); figWin(P, 78, 58, 8, 17, 1); figDoor(P, 50, 95, 18, 24, '#8A5A30'); },
  wall(P) { figGrass(P); figWall(P, 6, 46, 88, 48, '#C4B8A0'); figMerl(P, 2, 32, 96, 5, '#D8CDB8', 17); P.at(50, 68, 0, 0.95, 0.95, () => FIG_ITEM.kite(P, figC('red'), figC('gld'))); P.S('M14 72h10v14H14zM76 72h10v14H76z', '#8E97A3', { w: 1.8 }); },
  castle(P) { figGrass(P); for (const [x, y, r] of [[2, 44, 26], [74, 44, 26]]) { figWall(P, x, y, 24, 50, '#D6DEE8'); figRoof(P, x - 4, y + 2, 32, r, '#2F6FC0'); figFlag(P, x + 12, y - r + 2, figC('gld'), x < 40 ? -1 : 1); } figWall(P, 33, 24, 34, 40, '#E6ECF2'); figRoof(P, 27, 26, 46, 30, '#2F6FC0'); figWall(P, 22, 60, 56, 34, '#DCE3EA'); figMerl(P, 20, 51, 60, 5, '#EDF1F5', 11); figWin(P, 43, 40, 8, 12, 1); figWin(P, 57, 40, 8, 12, 1); figDoor(P, 50, 94, 20, 25); },
  gatehouse(P) { P.S('M0 96L8 52 22 34 34 14 50 4 66 14 78 34 92 52 100 96z', '#8C7F6C', { hi: 'M14 54L36 18', hw: 3 }); figWall(P, 18, 44, 64, 50, '#A89C88'); figMerl(P, 14, 33, 72, 5, '#BFB39E', 13); for (const x of [33, 67]) { P.glow(x, 57, 10, '#FF9A3A', 0.9); P.at(x, 60, 0, 0.6, 0.6, () => FIG_ITEM.rune(P, figC('orn'))); } P.S('M34 94V72Q34 58 50 58T66 72V94z', '#C08A45', { w: 2.6, in: '<path d="M50 58V96M34 76H66" stroke="#6B4A1E" stroke-width="2.4"/>' }); P.C(45, 80, 2.6, '#FFE27A', 1.4); P.C(55, 80, 2.6, '#FFE27A', 1.4); P.at(50, 26, 0, 0.8, 0.8, () => FIG_ITEM.hammer(P)); },
  market(P) { figGrass(P); P.S('M12 40H17V94H12zM83 40H88V94H83z', '#8A5A30', { w: 2 }); P.S('M16 46H84V72H16z', '#5E3A22', { w: 2 }); P.S('M4 40Q10 14 20 12H80Q90 14 96 40 90 48 82 41 74 48 66 41 58 48 50 41 42 48 34 41 26 48 18 41 10 48 4 40z', '#F4F1EA', { in: '<path d="M20 10L4 44H20L31 10zM42 10L36 46H50V10zM60 10L66 46H81L70 10z" fill="#D9407A"/>' }); figFlag(P, 50, 13, figC('gld')); P.S('M10 68H90V94H10z', '#A8743C', { in: '<path d="M10 76H90M30 68V94M52 68V94M72 68V94" stroke="#5E3A22" stroke-width="1.6"/>' }); for (const [x, c] of [[20, 'red'], [28, 'red'], [24, 'orn']]) P.ball(x, c === 'orn' ? 58 : 64, 5, figC(c), { w: 1.7 }); P.at(46, 62, 0, 0.7, 0.7, () => FIG_ITEM.helmet(P)); P.at(64, 60, 0, 0.72, 0.72, () => FIG_ITEM.potion(P, figC('sky'))); P.at(80, 64, 0, 0.8, 0.8, () => FIG_ITEM.coins(P)); figWin(P, 38, 53, 0.1, 0.1); },
  crypt(P) { P.glow(50, 50, 52, '#8A6AD8', 0.6); figGrass(P, '#5B6A4A'); figWall(P, 14, 60, 72, 35, '#8D8A9A'); figWall(P, 26, 32, 48, 30, '#9A97A8'); P.S('M8 60H92V66H8zM20 30H80V36H20z', '#B7B4C4', { w: 2 }); P.S('M20 30L50 8 80 30z', '#7A778A', { w: 2.4 }); P.at(50, 25, 0, 0.62, 0.62, () => FIG_ITEM.skull(P)); for (const x of [40, 60]) { P.glow(x, 48, 9, '#B08CFF', 1); P.S(`M${x - 5} 54V46q0-5 5-5t5 5v8z`, '#2A1B3E', { w: 1.8 }); P.C(x, 48, 2.6, '#E3D3FF', 0); } P.S('M38 95V76Q38 68 50 68T62 76V95z', '#2A1B3E', { w: 2.2 }); P.F('M42 95q2-12 8-14 6 4 8 14z', '#8A6AD8', 0.75); },
  beacon(P) { P.glow(50, 20, 40, '#FF9A2A', 0.95); figGrass(P); figWall(P, 32, 42, 36, 53, '#B9A08A', 7); figMerl(P, 24, 31, 52, 4, '#CDB59E', 13); P.S('M34 30H66L60 38H40z', '#4A4652', { w: 2.2 }); P.at(50, 30, 0, 1.25, 1.25, () => FIG_ITEM.fire(P)); figWin(P, 43, 58, 7, 11, 1); figWin(P, 57, 58, 7, 11, 1); figDoor(P, 50, 95, 14, 18); },
  stable(P) { figGrass(P); figWall(P, 12, 50, 76, 44, '#C98A5A'); P.S('M2 52L22 22H78L98 52Q50 60 2 52z', '#E0B04A', { in: '<path d="M14 42Q50 50 86 42M20 32Q50 38 80 32" stroke="#A8701A" stroke-width="1.8" fill="none"/>' }); P.S('M40 24H60V14H40z', '#C98A5A', { w: 2 }); P.at(50, 19, 0, 0.55, 0.55, () => FIG_ITEM.shoe(P)); for (const x of [31, 69]) P.S(`M${x - 13} 92V64q0-7 13-7t13 7v28z`, '#33241A', { w: 2.2 }); },
};
FIG_KIND.bld = (P, o) => FIG_BLD[o.k[0]](P, o);
FIG_KIND.stablef = (P) => { for (const x of [31, 69]) P.S(`M${x - 14} 78h28v16h-28z`, '#8A5A30', { w: 2, in: `<path d="M${x - 14} 78l28 16M${x + 14} 78l-28 16" stroke="#5E3A22" stroke-width="2"/>` }); };
// туча: c — цвет, eye — глаза, rn — дождь, k=big — с тремя молниями
const figBolt = (P, x, y, s, c) => P.at(x, y, 0, s, s, () => { P.glow(0, 12, 20, '#8FD0FF', 0.9); P.S('M4-6L-11 14H-2L-7 32 12 8H2L10-6z', c || '#FFE45A', { w: 2, x: -1.4, y: -1 }); });
FIG_KIND.cloudk = (P, o) => { const c = figC(o.c && o.c[0], '#6A76B8');
  P.glow(50, 44, 52, '#8FB4FF', 0.6); if (o.big) { figBolt(P, 24, 62, 1.05); figBolt(P, 76, 62, 1.05); } figBolt(P, 50, 64, 1.2);
  P.S('M20 66Q2 66 4 48 6 34 20 34 22 14 44 14 58 4 70 18 90 16 92 36 102 52 88 64 80 70 70 66 60 74 50 67 38 74 20 66z', c, { hi: 'M14 44Q18 38 26 38M28 26Q34 18 46 19', hw: 3 });
  figEye(P, 40, 44, 6, figC(o.eye && o.eye[0], '#CFF0FF')); figEye(P, 60, 44, 6, figC(o.eye && o.eye[0], '#CFF0FF')); if (o.ang) P.L('M31 33L46 39M69 33L54 39', FIG_INK, 3.2); P.L(o.ang ? 'M43 57Q50 53 57 57' : 'M43 55Q50 60 57 55', FIG_INK, 2.4); };
FIG_KIND.boltk = (P, o) => figBolt(P, 50, 34, 1.9, o.c && figC(o.c[0]));
FIG_ITEM.bolt = (P) => { P.glow(2, -26, 24, '#8FD0FF', 0.95); P.S('M8-56L-12-26H-1L-8 4 15-32H4L14-56z', '#FFE45A', { w: 2.2 }); };
FIG_ITEM.saddle = (P) => { P.S('M-16-10Q0-2 14-14L18-6Q8 2 10 14L4 16Q0 6-8 6T-18 0z', '#9A4A2A', { hi: 'M-12-6Q0 0 10-8' }); P.L('M-2 6V20', FIG_INK, 3); P.S('M-7 20h10v6h-10z', '#CBD5DE', { w: 1.6 }); };
FIG_ITEM.compass = (P) => { P.L('M-9 8L0-32 9 8', FIG_INK, 6); P.L('M-9 8L0-32 9 8', FIG_GOLD, 2.8); P.L('M-5-10H5', FIG_INK, 4); P.C(0, -34, 4.4, FIG_GOLD, 1.7); };
FIG_ITEM.plan = (P) => { P.S('M-17-16H17V10H-17z', '#3E6EA8', { in: '<path d="M-11 5V-4L-4-10 3-4V5zM7 5V-9h5V5M-13 5H14" stroke="#E3F0FF" stroke-width="1.5" fill="none"/>' }); };
FIG_ITEM.kitef = (P, c) => { P.L('M0 6Q10-14 2-30', '#F4F1EA', 1.4); P.at(6, -46, 24, 1, 1, () => { P.S('M0-20L14 0 0 22-14 0z', figC(c, 'red'), { in: '<path d="M0-20V22M-14 0H14" stroke="#FFE27A" stroke-width="2"/>' }); P.L('M0 22q-6 8 0 14t-2 12', FIG_INK, 2); }); };
FIG_ITEM.oil = (P) => { P.S('M-9-14H9L11 10H-11z', '#5B6470', { in: '<path d="M-12-6H12M-12 4H12" stroke="#33303C" stroke-width="2"/>' }); P.S('M-9-14a9 3 0 1 0 18 0a9 3 0 1 0-18 0z', '#2B2630', { w: 1.7 }); P.F('M4-14q4 8 1 16-4-4-1-16z', '#2B2630'); };
FIG_ITEM.bellows = (P) => { P.S('M-14-22Q0-34 14-22L6 2H-6z', '#9A4A2A', { in: '<path d="M-10-14Q0-22 10-14M-8-6Q0-12 8-6" stroke="#5E2A1A" stroke-width="2" fill="none"/>' }); P.S('M-3 2H3V14H-3z', '#CBD5DE', { w: 1.6 }); };
FIG_ITEM.coalk = (P) => { P.S('M-14 0L14 0 10 14H-10z', '#7C4E2C', { w: 2 }); for (const [x, y] of [[-8, -3], [0, -7], [8, -3]]) P.S(`M${x - 6} ${y + 2}l3-7 6-1 4 6-3 5h-7z`, '#33303C', { w: 1.5 }); P.F('M-3-6l3-3 3 4-3 2zM6-2l2-2 2 3z', '#FF8A2A'); };

Object.assign(FIGS, {
  // ---------- Зодчие ----------
  zo_fence: 'bld k=fence', zo_watch: 'bld k=watchb | @50,30,0.36 m s=l h=short:brn c=tun:red:wht hat=kettle:stl r=spear m=calm | bld k=watchf',
  zo_apprentice: 'm s=l h=curly:red c=apron:tan:lea hat=cap:lea r=hammer l=plan m=hap', zo_kitchen: 'bld k=kitchen', zo_bell: 'bld k=bell',
  zo_mason: 'd s=t b=full:brn h=short:brn c=apron:gry:wht band=red r=bigham:stn m=hap', zo_bridge: 'bld k=bridge',
  zo_surveyor: 'm s=l h=short:gry b=goat:gry c=coat:nav:bon hat=tri:nav:gld specs r=spear:#C8382E l=map m=calm',
  zo_carter: '@50,66,0.92 cart c=lea | @26,50,0.56,1 golem c=stn:orn | @70,38,0.52 m s=o h=wild:blk b=full:blk c=vest:mos:wht r=whip m=hap', zo_bastion: 'bld k=bastion', zo_chapel: 'bld k=chapel',
  zo_engineer: 'm s=t h=short:blk b=mous:blk c=plate:lea:gld hat=gogg:brn:sky r=xbow l=gear:gld m=sly', zo_dungeon: 'bld k=dungeon',
  zo_master: 'm s=o b=full:gry h=ring:gry c=vest:orn:wht hat=cap:wht r=hammer l=plan m=ang', zo_ballista: 'bld k=ballista', zo_citadel: 'bld k=citadel', zo_cathedral: 'bld k=cathedral',
  zo_architect: 'm s=l b=long:wht h=long:wht c=robe:nav:gld hat=mitre:nav:gld r=staff:yel l=plan back=rays:yel specs m=calm', tk_wall: 'bld k=wall',
  // ---------- Наездники ----------
  na_pony: 'quad c=lea:bon h=horse eye=wht collar=red', na_squire: '@50,66,0.92 quad c=wht:bon h=horse eye=wht | @42,34,0.62 m s=l h=short:bln c=tun:orn:wht r=spear m=hap',
  na_groom: 'm s=o h=puffs:brn c=apron:tea:lea r=brush l=saddle m=hap', na_scout: '@50,66,0.92 quad c=tan:bon h=horse eye=wht | @42,34,0.62 m s=t h=braids:blk c=vest:mos:bon hat=cap:mos:wht l=spy m=sly',
  na_saddler: 'm s=t b=full:blk h=ring:blk c=apron:brn:lea r=needle l=saddle m=calm', na_lancer: '@50,66,0.92 quad c=brn:tan h=horse arm=red:gld eye=wht | @42,34,0.62 m s=l h=short:red c=plate:stl:red hat=plume:stl:red r=lance:wht:red m=ang',
  na_warhorse: 'quad c=blk:gry h=horse arm=red:gld eye=red collar=gld aura=orn', na_shield: '@50,66,0.92 quad c=gry:wht h=horse eye=wht | @42,34,0.62 m s=o b=short:brn c=mail:tea:gld hat=horn:stl:bon l=round:tea:gld r=sword m=ang',
  na_banner: 'm s=t h=pony:blk c=coat:red:gld hat=furh:red:bon r=banner:red:gld l=horn m=hap', na_archer: '@50,66,0.92 quad c=orn:bon h=horse eye=wht | @42,34,0.62 m s=t h=braids:blk c=tun:pur:gld hat=furh:pur:tan r=bow back=quiver:lea m=sly',
  na_herd: '@72,70,0.6 quad c=wht h=horse eye=wht | @24,74,0.52,-1 quad c=brn h=horse eye=wht | @48,42,0.76 m s=t h=long:blk c=gown:red:yel hat=wreath:red:yel r=whip m=hap',
  na_tamer: 'm s=o h=wild:orn c=bare:lea:tan band=tea r=whip l=meat scar m=sly', na_guard: '@50,66,0.92 quad c=wht:sky h=horse arm=nav:gld eye=sky | @42,34,0.62 m s=o c=plate:gld:nav hat=plume:gld:sky r=halberd cape=nav m=calm',
  na_chief: 'm s=t b=long:blk h=long:blk c=coat:crm:gld hat=furh:gld:brn r=saber l=horn furc=brn cape=crm m=ang', na_lord: '@50,66,0.94 quad c=blk:red h=horse arm=gld:red eye=yel aura=yel | @42,33,0.66 m s=t b=full:gry c=plate:crm:gld hat=horn:gld:bon r=gsword cape=crm m=ang',
  na_trainer: 'm s=t h=braids:wht c=coat:tea:gld hat=furh:tea:wht r=whip l=shoe m=calm', na_herdqueen: '@22,70,0.6,-1 quad c=wht h=horse eye=sky | @80,70,0.6 quad c=blk h=horse eye=red | @50,44,0.86 m s=t h=long:blk c=gown:red:gld hat=crown:gld:tea r=crook cape=red m=calm',
  na_first: '@50,66,0.94 quad c=wht:pnk h=horse unic wings=wht eye=pnk aura=yel | @42,33,0.66 m s=o h=long:red c=plate:pnk:gld hat=tiara:gld:tea r=lance:wht:pur m=calm', tk_beast: 'quad c=mos:bon h=boar eye=orn ang spot=dgr',
  // ---------- Повелители бури ----------
  bu_spark: 'elem k=spark c=sky:wht', bu_kite: 'm s=l h=wild:bln c=tun:nav:yel r=kitef:pnk m=hap', bu_pupil: 'm s=o h=puffs:vio c=robe:nav:sky hat=hood:nav:sky r=wand:yel l=book:blu m=hap',
  bu_rod: 'd s=o b=long:gry h=wild:gry c=mail:irn:nav hat=horn:brz:yel r=spear:gld l=tower:irn:yel m=ang', bu_drummer: 'm s=t h=moh:sky c=bare:nav:yel band=yel l=drum:nav r=mace paint=sky m=hap',
  bu_herder: '@70,26,0.56 cloudk c=wht | @40,56,0.88 m s=l h=long:sil c=gown:sky:wht r=crook:gld m=hap', bu_wolf: 'quad c=nav:sky h=wolf eye=yel aura=sky ang stripe=yel',
  bu_weather: 'm s=l h=braids:gry c=robe:tea:wht hat=witch:nav:yel r=broom l=orb:sky m=sly', bu_rain: 'cloudk c=sky eye=wht | @50,92,0.7 rain', bu_petrel: 'bird k=eagle fly c=nav:wht wc=nav hc=sky eye=yel',
  bu_knight: 'm s=p c=plate:nav:yel hat=great:nav:yel r=bolt l=kite:nav:yel aura=sky', bu_caller: 'm s=l b=long:gry h=wild:gry c=coat:nav:sky r=staff:yel l=horn eye=sky m=ang',
  bu_twin: 'm s=v h=wild:wht c=robe:pur:yel r=bolt l=bolt eye=yel aura=sky m=ang', bu_keeper: 'm s=o h=long:vio c=coat:nav:gld hat=circ:gld:sky r=trident:sky l=orb:yel m=calm',
  bu_lord: 'm s=o b=full:wht h=long:wht c=plate:nav:gld hat=crown:gld:sky r=bolt cape=nav back=stars:yel eye=sky m=ang', bu_queen: 'm s=p h=long:nav c=gown:vio:yel hat=crown:gld:yel r=staff:yel l=bolt aura=pur eye=yel m=calm',
  bu_heart: 'golem c=nav:sky sp rune eye=yel | @50,22,0.5 boltk', bu_eternal: 'cloudk c=nav big ang eye=yel',
  // ---------- Огнепоклонники ----------
  og_novice: 'm s=t h=short:blk c=robe:red:orn l=fire r=candle m=hap', og_torch: 'm s=l h=curly:orn c=vest:brn:yel r=torch band=red m=hap', og_lizard: 'quad c=blk:orn h=liz eye=orn spot=orn horn=red',
  og_candle: 'm s=l h=bun:gry c=gown:orn:wht hat=veil:wht:orn r=candle l=candle m=calm', og_oil: 'm s=o h=ring:blk b=mous:blk c=apron:dgy:blk r=torch l=oil m=sly', og_coal: 'd s=t b=full:blk h=wild:blk c=apron:blk:gry r=spade l=coalk m=hap',
  og_dancer: 'm s=t h=long:blk c=gown:red:yel hat=circ:gld:red r=torch l=fire m=hap', og_salam: 'quad c=orn:yel h=liz eye=yel aura=fir stripe=red ang', og_priest: 'm s=o b=full:gry h=ring:gry c=robe:crm:orn halo=orn r=staff:orn l=fire m=calm',
  og_bomb: 'elem k=fire c=orn:yel ang', og_ash: 'm s=p h=long:gry c=robe:dgy:red hat=hood:dgy:red r=broom l=bag:gry m=sad', og_alarm: 'g c=vest:red:orn hat=gogg:brn:orn r=torch l=bellows m=evl', og_bird: 'bird k=phoenix c=orn:yel wc=red eye=yel',
  og_pyre: 'm s=t h=wild:red c=gown:blk:orn hat=crown:gld:orn r=staff:orn l=fire back=rays:orn eye=orn m=ang', og_high: 'm s=o h=long:wht c=robe:wht:orn hat=mitre:orn:gld r=staff:fir l=fire aura=orn m=calm',
  og_volcano: 'golem c=blk:fir sp rune eye=fir | @50,12,0.8 fire', og_flame: '@50,46,1.06 elem k=fire c=red:yel ang | @50,0,0.75 crownk', og_sun: 'm s=o h=wild:orn c=plate:gld:orn hat=circ:gld:red r=orb:yel back=rays:yel eye=yel cape=orn m=hap',
  // ---------- двойные ----------
  dd_castle: 'bld k=castle', dd_gatehouse: 'bld k=gatehouse', dd_market: 'bld k=market', dd_crypt: 'bld k=crypt', dd_beacon: 'bld k=beacon', dd_stable: 'bld k=stable | @31,80,0.62,-1 horseh c=brn | @69,80,0.62 horseh c=wht | stablef',
  dd_wolfrider: '@50,66,0.94 quad c=gry:wht h=wolf eye=yel ang | @42,34,0.62 m s=t h=wild:red c=vest:brn:tan furc=gry r=spear paint=red m=ang', dd_elkrider: '@50,66,0.9 quad c=tan:bon h=deer ant=lea eye=wht | @40,34,0.6 e s=e h=long:grn c=gown:grn:yel hat=wreath:lim:pnk r=bow m=calm',
  dd_jouster: '@50,66,0.94 quad c=wht h=horse arm=blu:gld eye=wht | @42,33,0.64 m s=l c=plate:stl:blu hat=great:stl:gld r=lance:wht:blu l=kite:blu:gld m=calm', dd_drakerider: '@52,56,1 drag c=orn:yel w=red | @40,26,0.52 m s=t h=long:blk c=plate:crm:gld hat=horn:gld:bon r=lance:wht:red m=ang',
  dd_nightrider: '@50,66,0.94 quad c=blk:crm h=horse eye=red aura=crm | @42,34,0.62 m s=p h=long:blk c=coat:blk:crm cape=red r=saber fang eye=red m=ang', dd_stormcap: 'm s=t b=full:gry h=long:gry c=coat:nav:yel hat=tri:nav:yel r=bolt l=hook eye=sky m=ang',
  dd_stormmage: 'm s=l h=short:wht b=goat:wht c=robe:tea:yel hat=wiz:nav:yel r=staff:yel l=book:nav m=sly', dd_thunderjarl: 'm s=l b=full:bln h=long:bln c=mail:nav:yel hat=wing:stl:wht r=bigham:nav:yel furc=wht eye=sky m=ang',
  dd_stormgiant: 'o s=i h=wild:nav b=full:nav c=plate:nav:yel r=bolt l=bolt aura=sky eye=yel m=ang', dd_goblinrod: 'g c=mail:brz:yel hat=kettle:brz r=spear:gld l=bolt m=hap',
  dd_firewyrm: 'snake c=red:yel wings=orn eye=yel horn=blk | @86,54,0.6 fire', dd_pyrewitch: 'm s=l h=long:red c=gown:mos:orn hat=witch:blk:orn r=torch l=fire m=evl', dd_arsonist: 'm s=o h=short:blk c=tun:blk:red hat=hood:blk:red mask=red r=torch l=oil m=sly',
  dd_magmasmith: 'd s=r b=full:orn h=wild:orn c=apron:blk:orn r=bigham:dgy:orn l=tongs aura=fir eye=yel m=ang', tk_eggdrake: 'drag c=tea:yel w=lim aura=yel',
  // ---------- заклинания ----------
  sp_scaffold: 'scaf', sp_masonry: '@50,60,0.9 bld k=wall | @74,58,1.15,1,24 hammer', sp_saddle: '@50,58,2.4 saddle', sp_gallop: '@26,60,0.6 quad c=tan h=horse | @72,64,0.72 quad c=wht h=horse | @50,86,0.5 windy', sp_jar: 'jar', sp_tempest: 'cloudk c=vio big ang eye=pnk',
  sp_torch: '@50,84,1.5,1,14 torch', sp_bonfire: 'fireb', sp_bag: '@50,58,2.5 bag | @50,30,0.5 sit c=blk h=cat eye=lim',
});
FIG_KIND.crownk = (P) => P.at(0, 40, 0, 1, 1, () => FIG_HAT.crown(P, FIG_GOLD, figC('red')));
FIG_KIND.horseh = (P, o) => P.at(50, 46, 0, 1.5, 1.5, () => FIG_BHEAD.horse(P, figC(o.c && o.c[0], 'brn'), {}));
FIG_KIND.scaf = (P) => { figGrass(P); figWall(P, 30, 40, 40, 55, FIG_WALL); figWin(P, 42, 56, 8, 13, 1); figWin(P, 58, 56, 8, 13, 1); figDoor(P, 50, 95, 14, 18); P.L('M14 98V8M86 98V8', FIG_INK, 8); P.L('M14 98V8M86 98V8', '#C9995A', 4); P.S('M4 26H96V33H4zM4 66H28V72H4zM72 66H96V72H72z', '#A8743C', { w: 2 }); P.L('M14 72L30 40M86 72L70 40', FIG_INK, 6); P.L('M14 72L30 40M86 72L70 40', '#C9995A', 2.6); P.S('M36 26V16H50V26zM52 26V16H66V26z', '#D8CDB8', { w: 1.9 }); P.at(78, 58, 20, 0.8, 0.8, () => FIG_ITEM.hammer(P)); };
FIG_KIND.jar = (P) => { P.glow(50, 56, 50, '#7EB8FF', 0.8); P.S('M34 10H66V22H34z', '#A8743C', { w: 2.4 }); P.S('M32 20H68V30Q90 40 88 66 84 96 50 96T12 66Q10 40 32 30z', '#CFE6FA', { hi: 'M22 60Q22 46 32 40', hw: 4, ho: 0.9, in: '<path d="M8 40H92V100H8z" fill="#3E5AA8" opacity=".55"/>' }); P.at(50, 56, 0, 0.62, 0.62, () => { P.raw('<g transform="translate(-50 -50)">'); FIG_KIND.cloudk(P, { c: ['#8E9AD8'], ang: 1 }); P.raw('</g>'); }); };
FIG_KIND.fireb = (P) => { P.glow(50, 50, 56, '#FF9A2A', 0.95); P.at(50, 92, 0, 1, 1, () => { for (const a of [62, -62, 88]) P.at(0, 0, a, 1, 1, () => P.S('M-6-40H6V40H-6z', '#7C4E2C', { in: '<path d="M-2-36V34" stroke="#4E2F1C" stroke-width="1.6"/>' })); }); P.at(50, 84, 0, 2.5, 2.5, () => FIG_ITEM.fire(P)); };

Object.assign(HERO_FIG, {
  gijom: 'm s=o b=full:brn h=short:brn c=vest:tan:wht hat=cap:lea:wht r=compass l=plan m=calm',
  brigitta: 'm s=l h=bun:red c=apron:dgy:tan band=red r=bigham:stn l=gem:sky m=hap',
  rogneda: 'm s=t h=braids:bln c=mail:red:gld hat=furh:red:bon r=lance:wht:red l=round:red:gld m=ang',
  eldar: 'm s=t h=pony:blk b=goat:blk c=coat:tea:gld hat=furh:tea:tan r=whip l=shoe pet=na_pony:86:90:0.42 m=hap',
  velimira: 'm s=l h=long:sil c=gown:nav:yel hat=tiara:gld:yel r=bolt l=orb:sky back=stars:yel eye=sky m=calm',
  osvin: 'm s=o b=long:gry h=ring:gry c=robe:nav:bon hat=hood:nav:sky r=staff:yel l=bell m=calm',
  ksantia: 'm s=t h=long:red c=robe:crm:gld hat=circ:gld:red l=fire r=torch back=rays:orn eye=orn m=calm',
  baltazar: 'm s=t b=full:blk h=wild:blk c=apron:lea:dgy band=orn r=spade l=coalk scar m=ang',
  fitil: 'g h=moh:orn c=apron:tea:orn hat=gogg:lea:orn l=bomb r=hammer back=gears m=hap',
  zhil: 'm s=l h=long:brn b=short:brn c=tun:dgr:tan hat=cap:dgr:red r=bow back=quiver:lea scarf=red m=sly',
  bruna: 'o s=o h=braids:orn c=apron:brn:yel hat=kettle:brz l=mug r=mug m=hap',
  severin: 'm s=p h=side:sil c=coat:nav:wht specs l=potion:red r=candle back=moon:wht fang m=calm',
});

// короткие имена на карточках (до 10 букв, без повторов)
Object.assign(SHORT_NAME, {
  zo_watch: 'Вышка', zo_apprentice: 'Ученик', zo_kitchen: 'Кухня', zo_bell: 'Набат', zo_mason: 'Каменщик', zo_bridge: 'Мост', zo_surveyor: 'Землемер', zo_carter: 'Возчик', zo_chapel: 'Часовня',
  zo_engineer: 'Осадник', zo_master: 'Десятник', zo_ballista: 'Баллиста', zo_cathedral: 'Собор', zo_architect: 'Зодчий', tk_wall: 'Крепость',
  na_pony: 'Пони', na_squire: 'Юнец', na_scout: 'Разъезд', na_lancer: 'Копейщик', na_warhorse: 'Конь', na_shield: 'Щит степи', na_banner: 'Знаменщик', na_archer: 'Стрела', na_herd: 'Табунщица',
  na_tamer: 'Объездчик', na_guard: 'Гвардеец', na_chief: 'Сотник', na_lord: 'Владыка', na_trainer: 'Наставница', na_herdqueen: 'Табуны', na_first: 'Всадница', tk_beast: 'Зверь',
  bu_spark: 'Разряд', bu_kite: 'Змей', bu_pupil: 'Громовница', bu_rod: 'Громоотвод', bu_drummer: 'Раскат', bu_herder: 'Тучка', bu_wolf: 'Грозоволк', bu_weather: 'Погода', bu_rain: 'Ливень',
  bu_petrel: 'Птица бури', bu_knight: 'Искристый', bu_caller: 'Грозовик', bu_twin: 'Молнии', bu_keeper: 'Штормовая', bu_lord: 'Властитель', bu_queen: 'Гром', bu_heart: 'Сердце', bu_eternal: 'Вечность',
  og_novice: 'Неофит', og_torch: 'Факельщик', og_lizard: 'Ящерка', og_candle: 'Свеча', og_oil: 'Масло', og_coal: 'Угольщик', og_dancer: 'Танцовщица', og_salam: 'Саламандра', og_priest: 'Очаг',
  og_bomb: 'Факел', og_ash: 'Пепел', og_alarm: 'Пожар', og_bird: 'Жар-птица', og_pyre: 'Костёр', og_high: 'Жрица', og_volcano: 'Вулкан', og_flame: 'Пламя', og_sun: 'Солнце',
  dd_castle: 'Замок', dd_gatehouse: 'Врата', dd_market: 'Рынок', dd_crypt: 'Усыпальня', dd_beacon: 'Маяк', dd_stable: 'Конюшня', dd_wolfrider: 'На волке', dd_elkrider: 'На олене', dd_jouster: 'Ристалище',
  dd_drakerider: 'На драконе', dd_nightrider: 'Полночь', dd_stormcap: 'Шторм', dd_stormmage: 'Маг бури', dd_thunderjarl: 'Громовой', dd_stormgiant: 'Грозовой', dd_goblinrod: 'Искрун', dd_firewyrm: 'Огнезмей',
  dd_pyrewitch: 'Костровая', dd_arsonist: 'Поджог', dd_magmasmith: 'Магма', tk_eggdrake: 'Вылупок',
  sp_scaffold: 'Леса', sp_masonry: 'Кладка', sp_saddle: 'В седле', sp_jar: 'Кувшин', sp_tempest: 'Буря', sp_torch: 'Поджечь', sp_bonfire: 'Кострище', sp_bag: 'Мешок',
});
