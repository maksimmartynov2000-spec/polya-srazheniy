// ---------- кукла: голова, волосы, борода, убор, одежда, руки с вещами (поле 100×100, ноги внизу) ----------
// строка: «тип ключ=вид:цвет:цвет …»; тип — m человек, e эльф, d гном, g гоблин, s скелет, u мертвец, w волк-человек, o великан, x демон
const FIG_HEAD = 'M32.5 35Q31 16 50 16T67.500 35Q67.500 53 50 54T32.5 35z';
const FIG_DOLL = {
  m: { sk: 'l' }, e: { sk: 'e', ears: 'elf' }, d: { sk: 'o', wide: 1.18, y: 8 }, g: { sk: 'g', ears: 'gob', nose: 1, y: 7, wide: 0.92 }, s: { sk: 'bon' }, u: { sk: 'z' }, w: { sk: 'fur' }, o: { sk: 'o', wide: 1.3, big: 1 }, x: { sk: 'r', ears: 'gob', horns: 1 },
};
const figParse = (s) => { const o = {}; s.trim().split(/\s+/).forEach((t, i) => { if (!i) { o.t = t; return; } const k = t.indexOf('='); if (k < 0) o[t] = [1]; else o[t.slice(0, k)] = t.slice(k + 1).split(':'); }); return o; };

const FIG_WEAR = {
  // общий низ: штаны и сапоги
  legs(P, c, b) { P.S('M35 76H49V92H33zM51 76H65L67 92H51z', c, { x: -2 }); P.S('M31 88H49V97H27Q26 91 31 88zM51 88H69Q74 91 73 97H51z', b, { x: -2 }); },
  robe(P, a, b) { P.S('M37 53Q50 48 63 53L76 95Q50 101 24 95z', a, { in: `<path d="M46 50L43 100H57L54 50z" fill="${b}"/><path d="M22 91Q50 98 78 91V102H22z" fill="${b}"/><path d="M35 66L30 90M65 66L70 90" stroke="${figDk(a)}" stroke-width="1.600"/>` }); P.S('M35 68Q50 73 65 68L66 73Q50 78 34 73z', FIG_GOLD, { w: 1.8 }); },
  gown(P, a, b) { P.S('M38 53Q50 49 62 53L60 68 77 95Q50 101 23 95L40 68z', a, { in: `<path d="M50 70L38 100H62z" fill="${b}"/><path d="M36 74L28 96M64 74L72 96" stroke="${figDk(a)}" stroke-width="1.600"/>` }); P.S('M40 65Q50 69 60 65V70Q50 74 40 70z', b, { w: 1.7 }); },
  tun(P, a, b) { FIG_WEAR.legs(P, '#5B4A3E', '#6B4226'); P.S('M36 53Q50 48 64 53L69 82Q50 88 31 82z', a, { in: `<path d="M30 78Q50 85 70 78V90H30z" fill="${b}"/><path d="M44 50L50 60 56 50z" fill="${b}"/>` }); P.S('M33.500 68Q50 73 66.500 68L67.500 73Q50 78 32.500 73z', '#6B4226', { w: 1.8 }); P.S('M46 68H54V76H46z', FIG_GOLD, { w: 1.6 }); },
  mail(P, a, b) { FIG_WEAR.legs(P, '#7C8794', '#5B6470'); P.S('M34 53Q50 47 66 53L70 80H30z', '#98A4B0', { in: '<path d="M30 60h40M30 65h40M30 70h40M30 75h40" stroke="#5F6B78" stroke-width="1.500" stroke-dasharray="2 1.600"/>' }); P.S('M39 52Q50 48 61 52L63 87Q50 91 37 87z', a, { in: `<path d="M50 48V92M36 66H64" stroke="${b}" stroke-width="6"/>` }); P.S('M34 70Q50 75 66 70V75Q50 80 34 75z', '#6B4226', { w: 1.8 }); },
  plate(P, a, b) { FIG_WEAR.legs(P, a, figDk(a, 0.2)); P.S('M35 52Q50 47 65 52L67 72Q50 79 33 72z', a, { hi: 'M39 56Q38 64 40 71', in: `<path d="M50 49V77" stroke="${figDk(a, 0.25)}" stroke-width="1.800"/>` }); P.S('M33 70Q50 76 67 70L70 84 60 82 50 87 40 82 30 84z', b, { w: 2 }); P.L('M33.500 71Q50 77 66.500 71', FIG_GOLD, 2.6); },
  coat(P, a, b) { FIG_WEAR.legs(P, '#4A4250', '#3A2A20'); P.S('M42 52H58L60 82H40z', b); P.S('M36 53L45 50 44 88Q36 92 27 88zM64 53L55 50 56 88Q64 92 73 88z', a, { in: `<path d="M44 52L42 90M56 52L58 90" stroke="${FIG_GOLD}" stroke-width="2.400"/>` }); P.S('M42 70H58V75H42z', '#6B4226', { w: 1.7 }); },
  vest(P, a, b) { FIG_WEAR.legs(P, '#6A5846', '#4E2F1C'); P.S('M36 53Q50 48 64 53L67 80Q50 85 33 80z', b); P.S('M36 53L45 50 47 82Q40 83 32 80zM64 53L55 50 53 82Q60 83 68 80z', a); P.S('M33 72Q50 77 67 72V77Q50 82 33 77z', '#4E2F1C', { w: 1.8 }); },
  apron(P, a, b) { FIG_WEAR.legs(P, '#5B4A3E', '#4E2F1C'); P.S('M36 53Q50 48 64 53L68 82Q50 87 32 82z', a); P.S('M42 58H58L62 86Q50 91 38 86z', b, { in: `<path d="M44 74H56V81H44z" fill="none" stroke="${figDk(b)}" stroke-width="1.600"/>` }); P.L('M42 58L38 52M58 58L62 52', figDk(b, 0.15), 2.4); },
  bare(P, a, b, sk) { FIG_WEAR.legs(P, a, '#4E2F1C'); P.S('M34 54Q50 48 66 54L65 78Q50 83 35 78z', sk, { in: `<path d="M41 62Q46 66 50 63 54 66 59 62M50 65V76M45 71H55" stroke="${figDk(sk)}" stroke-width="1.600" fill="none"/>` }); P.S('M34 74Q50 80 66 74V80Q50 86 34 80z', b, { w: 1.9 }); },
  fur(P, a, b) { FIG_WEAR.tun(P, a, b); },
  rags(P, a, b) { FIG_WEAR.legs(P, '#6A6470', '#4E4650'); P.S('M36 53Q50 48 64 53L68 80 62 85 57 80 52 87 46 81 40 86 36 80 31 83z', a, { in: `<path d="M42 60l8 4M54 70l8-3" stroke="${b}" stroke-width="2"/>` }); },
  ribs(P, a, b) { P.S('M42 74H58L60 84 50 82 40 84z', '#EFE6CF'); P.S('M43 82H48V93H43zM52 82H57V93H52z', '#EFE6CF', { w: 1.9 }); P.S('M37 91H49V97H35Q34 93 37 91zM51 91H63Q66 93 65 97H51z', '#EFE6CF', { w: 1.9 }); P.S('M38 54Q50 49 62 54L60 72Q50 77 40 72z', '#4A3F52', { w: 2 }); P.L('M50 52V75M40 57Q50 61 60 57M40 63Q50 67 60 63M41 69Q50 73 59 69', FIG_INK, 4.6); P.L('M50 52V75M40 57Q50 61 60 57M40 63Q50 67 60 63M41 69Q50 73 59 69', '#EFE6CF', 2.8); if (a !== '#999999') P.S('M36 53L44 51 42 70 45 82 38 78 32 84zM64 53L56 51 58 70 55 82 62 78 68 84z', a, { w: 2 }); },
  wolf(P, a, b, sk) { P.S('M34 74H48V90H34zM52 74H66V90H52z', sk); P.S('M30 88H48V97H26Q26 91 30 88zM52 88H70Q74 91 74 97H52z', figDk(sk, 0.18), { x: -2 }); P.S('M33 53Q50 47 67 53L66 78Q50 84 34 78z', sk, { in: `<path d="M42 50Q50 80 58 50z" fill="${figLt(sk, 0.35)}"/>` }); P.S('M33 72Q50 78 67 72L69 84 60 81 50 87 40 81 31 84z', a, { w: 2 }); },
};
const FIG_HAIRB = { // сзади
  long: 'M31 36Q26 12 50 12T69 36L73 64Q62 70 50 66 38 70 27 64z', wild: 'M29 38Q20 30 24 20 26 8 40 10 50 2 60 10 74 8 76 20 80 30 71 38L78 50 70 52 72 62 58 58 42 58 28 62 30 52 22 50z',
  braids: 'M31 34Q28 12 50 12T69 34L76 60 73 76 67 74 66 50H34L33 74 27 76 24 60z', pony: 'M60 16Q80 12 82 34 82 50 74 58 74 40 62 30z', bun: 'M40 12Q40 2 50 2T60 12 50 20 40 12z', puffs: 'M30 22a9 9 0 1 0 6 8zM70 22a9 9 0 1 1-6 8z',
};
const FIG_HAIRF = {
  short: 'M31.500 36Q28 12 50 11T68.500 36Q66 27 61 24 54 28 45 23 37 25 31.500 36z', long: 'M31 40Q27 12 50 11T69 40Q68 26 54 20 42 30 35 28 33 32 31 40z', wild: 'M30 36Q28 26 33 22L30 14 39 15 42 7 50 12 58 6 61 14 70 13 67 22Q72 28 70 36L64 27 59 30 53 23 46 30 41 25 36 30z',
  braids: 'M31 38Q28 12 50 11T69 38Q68 26 50 19 32 26 31 38z', pony: 'M31.500 34Q28 12 50 11T68.500 34Q62 20 50 20 38 20 31.500 34z', bun: 'M31.500 34Q28 12 50 11T68.500 34Q62 22 50 21 38 22 31.500 34z', puffs: 'M31.500 34Q28 12 50 11T68.500 34Q66 22 50 24 34 22 31.500 34z',
  curly: 'M31 36Q25 32 29 26 26 18 34 17 36 9 44 12 50 6 56 12 64 9 66 17 74 18 71 26 75 32 69 36 68 28 62 28 58 23 53 27 48 22 43 28 38 25 35 31 32 30 31 36z', side: 'M31.500 38Q27 12 50 11T68.500 36Q64 24 42 18 40 32 31.500 38z', moh: 'M45 24Q40 4 50-2 62 2 56 24z', ring: 'M31.500 40Q29 32 33 27 36 32 34 40zM68.500 40Q71 32 67 27 64 32 66 40z',
};
const FIG_BEARD = {
  full: 'M32 38Q31 60 50 63T68 38Q65 45 59 44 54 40 50 41 46 40 41 44 35 45 32 38z', long: 'M32 38Q30 62 42 74L50 84 58 74Q70 62 68 38 65 45 59 44 54 40 50 41 46 40 41 44 35 45 32 38z', short: 'M34 42Q36 58 50 58T66 42Q61 47 56 45 50 43 44 45 39 47 34 42z', goat: 'M43 48Q50 45 57 48 56 60 50 64 44 60 43 48z', mous: 'M36 46Q43 39 50 43 57 39 64 46 57 49 50 46 43 49 36 46z',
};
const FIG_HAT = {
  crown(P, a, b) { P.S('M33 24L30 6 40 14 50 2 60 14 70 6 67 24Q50 18 33 24z', a); P.S('M32 21Q50 15 68 21V27Q50 21 32 27z', a, { w: 2 }); for (const [x, y] of [[50, 12], [40, 17], [60, 17]]) P.C(x, y, 2.2, b, 1.2); },
  tiara(P, a, b) { P.S('M33 27Q50 14 67 27L66 31Q50 19 34 31z', a, { w: 2 }); P.S('M50 9L55 18 50 24 45 18z', b, { w: 1.8 }); },
  circ(P, a, b) { P.S('M32 28Q50 20 68 28V32Q50 24 32 32z', a, { w: 1.8 }); P.C(50, 26, 3, b, 1.5); },
  kettle(P, a, b) { P.S('M33 28Q33 10 50 10T67 28z', a, { hi: 'M39 25Q39 17 46 14' }); P.S('M25 28Q50 20 75 28L73 33Q50 26 27 33z', a, { w: 2.2 }); },
  coif(P, a) { P.S('M28 60Q25 11 50 11T72 60Q60 66 50 66T28 60zM37 34Q37 48 50 49T63 34Q62 24 50 24T37 34z', a, { in: '' }); P.L('M33 22Q50 12 67 22M30 54q20 10 40 0', figDk(a), 1.4); },
  helm(P, a, b) { P.S('M31 40Q29 11 50 11T69 40L63 44Q63 30 50 28 37 30 37 44z', a, { hi: 'M37 26Q39 17 47 15' }); P.S('M47 11H53V34L50 38 47 34z', b, { w: 1.9 }); },
  great(P, a, b) { P.S('M31 18Q50 6 69 18V48Q50 62 31 48z', a, { hi: 'M37 20V46' }); P.S('M46 12H54V54H46z', b, { w: 1.8 }); P.S('M33 32H67V38H33z', b, { w: 1.8 }); P.F('M36 33.600H46.500V36.500H36zM53.500 33.600H64V36.500H53.500z', '#160E1E'); P.L('M57 44v6M61 43v5', FIG_INK, 1.6); },
  plume(P, a, b) { P.S('M50 12Q46-2 62-3 80 0 82 20 74 10 66 14 58 10 50 12z', b); FIG_HAT.helm(P, a, FIG_GOLD); },
  horn(P, a, b) { P.S('M33 22Q18 20 16 2 24 10 38 14zM67 22Q82 20 84 2 76 10 62 14z', b); P.S('M31 32Q29 10 50 10T69 32Q50 24 31 32z', a, { hi: 'M37 24Q39 16 47 14' }); P.S('M30 27Q50 19 70 27V33Q50 25 30 33z', '#8A6A3C', { w: 2 }); },
  wing(P, a, b) { P.S('M32 26Q16 20 14-2 26 6 40 14zM68 26Q84 20 86-2 74 6 60 14z', b, { in: '<path d="M18 6L34 20M82 6L66 20" stroke="#9FB0C0" stroke-width="1.600"/>' }); P.S('M31 32Q29 10 50 10T69 32L60 27 50 32 40 27z', a, { hi: 'M37 24Q39 16 47 14' }); },
  hood(P, a, b) { P.S('M24 64Q22 8 50 6T76 64Q64 58 62 58 72 24 50 22T38 58Q36 58 24 64z', a, { in: `<path d="M38 58Q28 24 50 22T62 58" stroke="${b}" stroke-width="5" fill="none"/>` }); },
  wiz(P, a, b) { P.S('M26 26Q50 14 74 26L82 29Q50 38 18 29z', a); P.S('M32 26Q38 2 58-8 70-8 72 2 62-2 61 4L68 26Q50 32 32 26z', a, { in: `<path d="M46 6l2 5 5 .5-4 3 1.500 5-4.500-3-4.500 3 1.500-5-4-3 5-.5z" fill="${b}"/>` }); P.S('M32 22Q50 28 68 22V28Q50 34 32 28z', b, { w: 1.8 }); },
  witch(P, a, b) { P.S('M14 28Q50 14 86 28 70 36 50 35 30 36 14 28z', a); P.S('M31 27Q38 8 46 0 58-8 74 2 80 8 76 12 66 6 63 12L69 27Q50 33 31 27z', a); P.S('M32 21Q50 27 67 21L69 27Q50 33 31 27z', b, { w: 1.8 }); },
  tri(P, a, b) { P.S('M20 26Q24 8 38 14 50 2 62 14 76 8 80 26 66 20 50 24 34 20 20 26z', a, { in: `<path d="M20 25Q34 18 50 23 66 18 80 25" stroke="${b}" stroke-width="3.400" fill="none"/>` }); P.F('M50 9a4 4 0 0 1 2.500 7l-.5 2h-4l-.5-2A4 4 0 0 1 50 9z', '#F7F1E0'); },
  bandana(P, a, b) { P.S('M66 24L80 20 76 28 82 34 66 30z', a, { w: 2 }); P.S('M31 30Q28 11 50 11T69 30Q50 22 31 30z', a, { in: `<g fill="${b}"><circle cx="40" cy="20" r="2"/><circle cx="50" cy="16" r="2"/><circle cx="60" cy="20" r="2"/></g>` }); },
  cap(P, a, b) { P.S('M29 28Q26 8 54 8 78 12 72 26 60 20 50 22 38 22 29 28z', a); P.S('M30 25Q50 17 70 25V31Q50 23 30 31z', figDk(a, 0.18), { w: 1.9 }); if (b) P.S('M66 18Q72 2 86 0 84 12 70 22z', b, { w: 1.9 }); },
  furh(P, a, b) { P.S('M33 24Q33 6 50 6T67 24z', a); P.S('M29 26q-2-8 6-8 4-5 9-2 6-4 11 0 6-3 9 2 8 0 7 8 1 7-6 6-7-6-15-6-15 6-15 6-7 1-6-6z', b); },
  chef(P, a) { P.S('M35 26Q22 20 28 10 34 2 42 6 50-4 58 6 68 2 72 10 78 20 65 26z', a); P.S('M34 23H66V31Q50 25 34 31z', a, { w: 2 }); },
  wreath(P, a, b) { for (const [x, y, r] of [[32, 28, -60], [37, 20, -35], [44, 15, -12], [56, 15, 12], [63, 20, 35], [68, 28, 60]]) P.at(x, y, r, 1, 1, () => P.S('M0 5Q-7-3 0-10 7-3 0 5z', a, { w: 1.6 })); if (b) for (const [x, y] of [[40, 20], [50, 14], [60, 20]]) { P.C(x, y, 4, b, 1.6); P.C(x, y, 1.5, '#FFE27A', 0); } },
  mitre(P, a, b) { P.S('M32 28Q28 8 50-6 72 8 68 28 50 20 32 28z', a, { in: `<path d="M50-6V24M38 10H62" stroke="${b}" stroke-width="4.500"/>` }); P.S('M31 24Q50 16 69 24V30Q50 22 31 30z', b, { w: 1.9 }); },
  veil(P, a, b) { P.S('M27 64Q22 9 50 9T73 64Q66 66 62 58 70 24 50 24T38 58Q34 66 27 64z', a); P.S('M35 30Q36 19 50 19T65 30L63 27Q50 22 37 27z', b, { w: 1.7 }); },
  halo(P, a) { P.L('M34 8a16 5 0 1 0 32 0a16 5 0 1 0-32 0', FIG_INK, 6.600); P.L('M34 8a16 5 0 1 0 32 0a16 5 0 1 0-32 0', a, 3.200); },
  horns(P, a) { P.S('M37 18Q26 16 26 0 32 8 44 12zM63 18Q74 16 74 0 68 8 56 12z', a, { w: 2 }); },
  antl(P, a) { P.L('M40 16Q34 6 26 4M36 8L36-4M30 5L22-2M60 16Q66 6 74 4M64 8V-4M70 5L78-2', FIG_INK, 7); P.L('M40 16Q34 6 26 4M36 8L36-4M30 5L22-2M60 16Q66 6 74 4M64 8V-4M70 5L78-2', a, 3.4); },
  top(P, a, b) { P.S('M34 22L32-6Q50-10 68-6L66 22z', a); P.S('M34 15H66V22H34z', b, { w: 1.7 }); P.S('M22 22Q50 14 78 22 76 29 50 28 24 29 22 22z', a); },
  turb(P, a, b) { P.S('M28 28Q26 8 50 6T72 28Q50 18 28 28z', a, { in: `<path d="M28 26Q44 10 66 10M36 26Q50 14 72 20" stroke="${figDk(a, 0.25)}" stroke-width="2" fill="none"/>` }); P.S('M50 8Q46-6 56-8 58 0 54 10z', b, { w: 1.8 }); P.C(50, 16, 3.4, FIG_GOLD, 1.5); },
  straw(P, a, b) { P.S('M12 30Q50 14 88 30 70 37 50 36 30 37 12 30z', a, { in: `<path d="M20 30Q50 20 80 30" stroke="${figDk(a, 0.2)}" stroke-width="1.500" fill="none"/>` }); P.S('M34 26Q34 6 50 6T66 26Q50 31 34 26z', a); P.S('M34 21Q50 27 66 21V26Q50 32 34 26z', b, { w: 1.7 }); },
  jest(P, a, b) { P.S('M50 24Q34 20 30 8 18 2 14 16 18 30 32 30z', a); P.S('M50 24Q66 20 70 8 82 2 86 16 82 30 68 30z', b); P.S('M34 28Q36 6 50-2 64 6 66 28 50 20 34 28z', figMix(a, b, 0.5)); for (const [x, y] of [[14, 17], [86, 17], [50, -3]]) P.C(x, y, 3.4, FIG_GOLD, 1.7); },
  lamp(P, a, b) { P.S('M32 28Q32 9 50 9T68 28z', a, { hi: 'M38 24Q39 16 46 14' }); P.S('M27 27H73V32H27z', a, { w: 2 }); P.glow(50, 18, 14, '#FFE27A', 0.9); P.C(50, 18, 5, '#FFF3B0', 1.9); },
  leafh(P, a, b) { P.S('M30 28Q24 8 44 4 50-8 58 2 76 6 70 28 50 18 30 28z', a, { in: `<path d="M50 20V0M50 12L38 8M50 12L62 8" stroke="${figDk(a, 0.25)}" stroke-width="1.600"/>` }); if (b) P.C(60, 12, 3.6, b, 1.5); },
  skullh(P, a) { P.S('M31 30Q28 7 50 7T69 30L62 28 58 33 50 28 42 33 38 28z', a); P.C(42, 19, 3.6, '#2A1B2E', 0); P.C(58, 19, 3.6, '#2A1B2E', 0); P.F('M50 21l2 4h-4z', '#2A1B2E'); },
  wolfh(P, a, b) { P.S('M26 60Q22 30 30 20L26 2 40 10H60L74 2 70 20Q78 30 74 60L66 54 67 34Q50 22 33 34L34 54z', a); P.S('M36 18Q50 10 64 18L56 30H44z', b, { w: 2 }); P.C(40, 18, 2, '#FFD24A', 1.200); P.C(60, 18, 2, '#FFD24A', 1.200); P.ball(50, 29, 2.6, '#33303C', { w: 1 }); },
  skullcap(P, a) { P.S('M33 26Q33 10 50 10T67 26Q50 19 33 26z', a, { w: 2 }); },
  gogg(P, a, b) { P.S('M31 24Q50 17 69 24V29Q50 22 31 29z', a, { w: 1.7 }); for (const x of [42, 58]) { P.C(x, 23, 6, FIG_GOLD, 1.8); P.C(x, 23, 3.6, b, 1.2); } },
  mushh(P, a) { P.S('M16 32Q16 4 50 2T84 32Q50 20 16 32z', a, { in: '<g fill="#FFF6E0"><circle cx="34" cy="16" r="4"/><circle cx="54" cy="10" r="4.500"/><circle cx="70" cy="20" r="3.600"/></g>' }); },
};
const FIG_BACK = { // за спиной
  angel(P, a) { for (const s of [1, -1]) P.at(50, 60, 0, s, 1, () => P.S('M-10-4Q-20-40-46-44-50-30-44-24-50-16-42-10-46 0-36 2-34 12-10 8z', a, { in: '<path d="M-14-4L-42-38M-14 0L-42-20M-14 4L-38-4" stroke="#8FA3BC" stroke-width="1.500" opacity=".7"/>' })); },
  bat(P, a) { for (const s of [1, -1]) P.at(50, 58, 0, s, 1, () => P.S('M-8 2Q-18-34-46-40-40-24-46-6-36-12-32 2-26-6-22 10-14 0-8 8z', a, { in: `<path d="M-10 0L-44-38M-12 2L-32 2M-12 0L-44-8" stroke="${figDk(a)}" stroke-width="1.800"/>` })); },
  bee(P) { for (const s of [1, -1]) P.at(50, 52, 0, s, 1, () => { P.S('M-6 0Q-30-36-46-26-50-8-8 6z', '#DDF3FF'); P.S('M-6 6Q-36 2-38 16-30 26-6 12z', '#DDF3FF'); }); },
  leafw(P, a) { for (const s of [1, -1]) P.at(50, 54, 0, s, 1, () => { P.S('M-6 0Q-20-36-44-36-46-10-8 6z', a); P.S('M-6 6Q-34 4-38 20-24 28-6 12z', figLt(a, 0.25)); P.L('M-10 0L-38-30M-10 8L-32 18', figDk(a), 1.500); }); },
  pack(P, a) { P.S('M26 46Q24 40 32 40H68Q76 40 74 46L78 80H22z', a); P.S('M24 36H76V46H24z', '#CFA46C', { w: 2 }); P.L('M34 36V46M66 36V46', '#7C4E2C', 2.6); },
  quiver(P, a) { P.at(70, 58, 24, 1, 1, () => { for (const x of [-5, 0, 5]) { P.L(`M${x} 0V-34`, FIG_INK, 3); P.S(`M${x - 3}-36L${x}-46 ${x + 3}-36 ${x}-28z`, x ? '#F4F1EA' : '#C8382E', { w: 1.5 }); } P.S('M-8-18H8L6 20H-6z', a); }); },
  axes(P) { P.at(30, 60, -32, 1, 1, () => FIG_ITEM.axe(P)); P.at(70, 60, 32, -1, 1, () => FIG_ITEM.axe(P)); },
  swords(P) { P.at(34, 66, -34, 1, 1, () => FIG_ITEM.sword(P)); P.at(66, 66, 34, 1, 1, () => FIG_ITEM.sword(P)); },
  flags(P, a, b) { P.at(26, 58, -18, 0.8, 0.9, () => FIG_ITEM.flag(P, a, b)); P.at(74, 58, 18, 0.8, 0.9, () => FIG_ITEM.flag(P, a, b)); },
  tentac(P, a) { for (const s of [1, -1]) for (const [d, w] of [['M-10 20Q-44 20-38-4-34-14-26-6', 7], ['M-8 26Q-40 44-46 24', 7], ['M-8 6Q-30-6-26-26-22-36-14-30', 6]]) P.at(50, 60, 0, s, 1, () => P.limb(d, a, w)); },
  moon(P, a) { P.glow(50, 30, 50, a, 0.7); P.C(50, 28, 34, a, 0); P.F('M34 18a5 5 0 1 0 .01 0zM68 40a6 6 0 1 0 .01 0zM60 8a3 3 0 1 0 .01 0z', figDk(a, 0.12)); },
  rays(P, a) { P.glow(50, 38, 52, a, 0.95); for (let i = 0; i < 12; i++) P.at(50, 38, i * 30, 1, 1, () => P.F('M-3-26L0-50 3-26z', a, 0.85)); },
  web(P) { P.L('M50 44L2 4M50 44L98 4M50 44L0 50M50 44L100 50M50 44L50-4M20 19Q50 30 80 19M8 9Q50 24 92 9M18 48Q14 30 20 19M82 48Q86 30 80 19', '#F4F1EA', 1.6, 0.85); },
  gears(P) { P.at(20, 30, 0, 1.2, 1.2, () => FIG_ITEM.gear(P)); P.at(82, 38, 20, 0.9, 0.9, () => FIG_ITEM.gear(P, 'stl')); },
  coinsb(P) { for (const [x, y, k] of [[16, 90, 1.1], [84, 90, 1.1], [26, 96, 1], [74, 96, 1]]) P.at(x, y, 0, k, k, () => FIG_ITEM.coins(P)); },
  stars(P, a) { P.glow(50, 40, 50, a, 0.45); for (const [x, y, k] of [[12, 20, 1], [88, 16, 1.200], [8, 54, 0.8], [92, 52, 0.9], [26, 4, 0.7], [76, 2, 0.7]]) P.at(x, y, 0, k, k, () => P.F('M0-8l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', a)); },
};
const FIG_EYES = {
  dot(P, c) { for (const x of [42.5, 57.5]) { P.o += `<ellipse cx="${x}" cy="37" rx="2.700" ry="3.700" fill="${c || FIG_INK}"/>`; P.C(x - 0.9, 35.6, 1.1, '#fff', 0); } },
  glow(P, c) { for (const x of [42.5, 57.5]) { P.glow(x, 37, 8, c, 0.9); P.o += `<ellipse cx="${x}" cy="37" rx="3" ry="3.200" fill="${c}"/><ellipse cx="${x}" cy="37" rx="1.300" ry="1.500" fill="#fff"/>`; } },
  shut(P) { P.L('M38.500 37q4 3.500 8 0M53.500 37q4 3.500 8 0', FIG_INK, 2.1); },
  big(P, c) { for (const x of [42, 58]) { P.C(x, 36, 5.4, c || '#FFE27A', 1.6); P.C(x, 36.500, 2.4, FIG_INK, 0); P.C(x - 1, 35, 0.9, '#fff', 0); } },
};
const FIG_MOOD = { // брови и рот
  calm: ['M38 30.500q4-2 8 0M54 30.500q4-2 8 0', 'M46 46.500q4 2.600 8 0'], ang: ['M37 29l9 3.600M63 29l-9 3.600', 'M45 48q5-2.600 10 0'], hap: ['M38 30q4-3 8 0M54 30q4-3 8 0', ''], sad: ['M38 32.500l8-3M62 32.500l-8-3', 'M46 49q4-3 8 0'], evl: ['M37 28.500l9 4M63 28.500l-9 4', 'M43 45.500q7 5 14 0'], sly: ['M38 31.500l8 1M54 29.500q4-2 8 1', 'M45 46q6 3.500 11-1.500'],
};

function figDoll(P, o) {
  const T = FIG_DOLL[o.t], W = T.wide || 1, g = (k, i, d) => figC(o[k] && o[k][i], d);
  const fur = o.fur ? g('fur', 0) : '#8A7A6A', sk = o.t === 's' ? '#F1E9D4' : o.t === 'w' ? fur : FIG_SKIN[(o.s && o.s[0]) || T.sk] || figC(o.s && o.s[0], FIG_SKIN.o);
  const hr = o.h && (FIG_HAIR[o.h[1]] || figC(o.h[1], '#5E3A22')), wear = (o.c && o.c[0]) || (o.t === 's' ? 'ribs' : o.t === 'w' ? 'wolf' : 'tun');
  const c1 = figC(o.c && o.c[1], o.t === 's' ? '#999999' : 'brn'), c2 = figC(o.c && o.c[2], figLt(c1, 0.35)), y0 = T.y || 0, hs = T.big ? 0.84 : o.hd ? +o.hd[0] : 1;
  const mood = (o.m && o.m[0]) || (o.t === 'g' ? 'sly' : 'calm'), hat = o.hat && o.hat[0], close = hat === 'great';
  if (o.back) { const [k, c, t] = o.back; FIG_BACK[k](P, figC(c, 'wht'), figC(t, 'gld')); }
  if (o.aura) P.glow(50, 50, 50, figC(o.aura[0]), 0.75);
  // туловище (гномы и гоблины ниже ростом: низ стоит на той же земле)
  const body = (f) => P.at(50 * (1 - W), y0 * 1.0 - (y0 ? y0 * 0.98 : 0) + (y0 ? 0 : 0), 0, W, 1, f);
  const by = y0 ? 97 - (97 - 52) * (1 - y0 / 45) - 52 * (1 - y0 / 45) : 0, bs = 1 - y0 / 45; // сжатие тела по высоте
  const inBody = (f) => (y0 ? P.at(50 * (1 - W), 97 * (1 - bs), 0, W, bs, f) : body(f));
  const sleeve = o.sl ? figC(o.sl[0]) : ({ mail: '#98A4B0', plate: c1, bare: sk, vest: c2, apron: c1, ribs: '#EFE6CF', wolf: sk, coat: c1 })[wear] || c1;
  const skel = o.t === 's', aw = skel && wear === 'ribs' ? 3.6 : o.t === 'o' ? 11 : o.t === 'w' ? 10 : 8.6;
  inBody(() => {
    if (o.cape) P.S('M36 52Q50 48 64 52L82 92Q66 98 50 95 34 98 18 92z', g('cape', 0, 'red'), { in: `<path d="M32 62L24 94M68 62L76 94" stroke="${figDk(g('cape', 0, 'red'))}" stroke-width="2"/>` });
  });
  P.at(0, y0, 0, 1, 1, () => { if (o.h && FIG_HAIRB[o.h[0]] && !close) P.S(FIG_HAIRB[o.h[0]], hr); });
  // руки: правая (слева на рисунке) и левая; вещь — в руке, поверх неё кисть
  const RH = [19, 72], LH = [81, 72];
  const arm = (left) => {
    const it = left ? o.l : o.r, hx = left ? LH[0] : RH[0], hy = (left ? LH[1] : RH[1]) + y0 * 0.4, sx = left ? 65 * W + 50 * (1 - W) : 35 * W + 50 * (1 - W), sy = 59 + y0 * 0.75;
    const up = it && /^(book|tome|scroll|map|potion|bomb|dyn|die|cards|coin|orb|skull|mirror|chalice|gem|pearl|letter|rune|acorn|shroom|mug|fire|drum|bell|bag|hourglass|flower|quill|candle|hook|gear|lute|harp|horn|fish|shoe)$/.test(it[0]);
    const x = up ? hx + (left ? -3 : 3) : hx, y = up ? hy - 3 : hy, hand = o.gl ? figC(o.gl[0]) : skel ? '#F1E9D4' : wear === 'plate' ? figDk(c1, 0.12) : sk;
    const shield = it && /^(round|kite|kitel|tower|spiked)$/.test(it[0]);
    const mid = left ? [sx + 9, (sy + y) / 2 + 3] : [sx - 9, (sy + y) / 2 + 3];
    const draw = () => { P.at(x, up ? y - 7 : y, it[4] ? +it[4] : it && shield ? 0 : left ? 7 : -7, left ? -1 : 1, 1, () => { const sc = it[3] ? +it[3] : 1; P.at(0, 0, 0, sc, sc, () => FIG_ITEM[it[0]](P, figN(it[1]), figN(it[2]))); }); };
    if (it && !up && !shield) draw();
    P.limb(`M${sx} ${sy}Q${mid[0]} ${mid[1]} ${x} ${y}`, sleeve, aw);
    if (wear === 'plate' || o.pad) P.S(`M${sx - 9} ${sy + 3}Q${sx - 8} ${sy - 9} ${sx} ${sy - 9}T${sx + 9} ${sy + 3}Q${sx} ${sy + 6} ${sx - 9} ${sy + 3}z`, o.pad ? g('pad', 0) : figLt(c1, 0.2), { w: 2 });
    if (it && up) draw();
    if (shield) { P.at(hx - (left ? 5 : -5), hy + 2, 0, 1, 1, () => { const sc = it[3] ? +it[3] : 1.05; P.at(0, 0, 0, sc, sc, () => FIG_ITEM[it[0]](P, figN(it[1]), figN(it[2]))); }); }
    else P.ball(x, y + (up ? 4 : 0), skel ? 4 : aw * 0.6, hand, { w: 2 });
    if (o.t === 'w' && !shield) P.L(`M${x - 4} ${y + 5}l-1 5M${x} ${y + 6}v5M${x + 4} ${y + 5}l1 5`, '#F4F1EA', 2.2);
  };
  const behind = (left) => { const it = left ? o.l : o.r; return it && /^(lance|spear|staff|oldstaff|crook|cross|halberd|flag|banner|trident|scythe|broom|gsword|bigham|lampole|oar)$/.test(it[0]); };
  if (behind(0)) arm(0); if (behind(1)) arm(1);
  inBody(() => { (FIG_WEAR[wear])(P, c1, c2, sk); if (o.furc || wear === 'fur') P.S('M32 57Q30 48 40 49 50 44 60 49 70 48 68 57 62 63 57 58 50 64 43 58 38 63 32 57z', g('furc', 0, 'bon'), { w: 2.2 }); if (o.scarf) { P.S('M35 52Q50 60 65 52L67 58Q50 67 33 58z', g('scarf', 0), { w: 2 }); P.S('M58 58L66 57 68 74 60 73z', g('scarf', 0), { w: 2 }); } if (o.chain) { P.L('M38 53Q50 72 62 53', FIG_INK, 4.4); P.L('M38 53Q50 72 62 53', FIG_GOLD, 2.2); P.C(50, 64, 4, g('chain', 0, 'gld'), 1.7); } if (o.emb) P.at(50, 63, 0, 0.42, 0.42, () => FIG_ITEM[o.emb[0]](P, o.emb[1], o.emb[2])); });
  if (!behind(0)) arm(0); if (!behind(1)) arm(1);
  // голова
  const head = () => {
    if (o.t === 'w') { figWolfHead(P, sk, o); if (o.hat && FIG_HAT[hat]) P.at(0, -4, 0, 1, 1, () => FIG_HAT[hat](P, g('hat', 1, 'gld'), g('hat', 2, 'red'))); return; }
    if (T.ears === 'elf') P.S('M34 38Q18 34 12 20 28 20 36 29zM66 38Q82 34 88 20 72 20 64 29z', sk, { w: 2.1 });
    if (T.ears === 'gob') P.S('M35 41Q14 42 2 26 20 20 36 29zM65 41Q86 42 98 26 80 20 64 29z', sk, { in: `<path d="M34 36Q18 36 9 28M66 36Q82 36 91 28" stroke="${figDk(sk)}" stroke-width="2.400" fill="none"/>` });
    if (T.horns) FIG_HAT.horns(P, '#EFE6CF');
    if (skel) {
      P.S('M31 32Q30 12 50 12T69 32Q69 42 62 45V55Q50 59 38 55V45Q31 42 31 32z', sk);
      for (const x of [41, 59]) P.o += `<ellipse cx="${x}" cy="34" rx="6" ry="6.600" fill="#2A1B2E"/>`;
      if (o.eye) { P.glow(41, 34, 8, figC(o.eye[0]), 1); P.glow(59, 34, 8, figC(o.eye[0]), 1); P.C(41, 34, 2, '#fff', 0); P.C(59, 34, 2, '#fff', 0); }
      P.F('M50 39l3 6h-6z', '#2A1B2E'); P.L('M43 49V55.500M47.500 50V57M52.500 50V57M57 49V55.500', '#2A1B2E', 1.6);
    } else if (!close) {
      if (o.h && !FIG_HAIRB[o.h[0]] && o.h[0] !== 'moh' && o.h[0] !== 'ring') { /* короткие волосы — только спереди */ }
      P.S(FIG_HEAD, sk);
      const ek = (o.eye && FIG_EYES[o.eye[0]] ? o.eye[0] : o.eye ? 'glow' : o.t === 'g' ? 'big' : 'dot'), ec = o.eye && (FIG_EYES[o.eye[0]] ? o.eye[1] && figC(o.eye[1]) : figC(o.eye[0]));
      if (o.t !== 'u' && ek !== 'big') { P.F('M35 43a4 2.600 0 1 0 8 0a4 2.600 0 1 0-8 0zM57 43a4 2.600 0 1 0 8 0a4 2.600 0 1 0-8 0z', '#E2604A', 0.28); }
      if (o.cyc) { P.C(50, 34, 9, '#FFF6D8', 2); P.C(50, 35, 4.6, '#3E8FD0', 1.4); P.C(50, 35, 2.2, FIG_INK, 0); P.C(48, 32.5, 1.5, '#fff', 0); } else FIG_EYES[ek](P, ec);
      const M = FIG_MOOD[mood], bc = hr ? figDk(hr, 0.25) : FIG_INK;
      P.L(M[0], bc, 2.4);
      if (o.t === 'g') { P.S('M46 40Q50 34 54 40 58 48 50 49 42 48 46 40z', sk, { w: 2 }); P.L('M41 49.500Q50 56 60 48', FIG_INK, 2); P.F('M45 51.500l2.500 4 1.500-3.200zM54 52.200l1.500 3.500 2-4z', '#FFFBEA'); }
      else {
        if (T.nose || o.nose || o.t === 'd') P.S('M47 39Q50 35 53 39 56 45 50 46 44 45 47 39z', sk, { w: 1.8 }); else P.L('M50 40.500q1.600 1.600 0 2.600', figDk(sk, 0.4), 1.6);
        if (!(o.b && /full|long|mous/.test(o.b[0]))) { if (mood === 'hap') P.S('M43.500 45.500Q50 47 56.500 45.500 55 52 50 52T43.500 45.500z', '#8E2A2A', { w: 1.700, in: '<path d="M43 45H57V47.500H43z" fill="#fff"/>' }); else P.L(M[1], o.lip ? '#C8382E' : FIG_INK, o.lip ? 2.6 : 1.9); }
        if (o.fang) P.F('M45 47l1.600 4.500 1.600-4zM52 47.500l1.600 4 1.600-4.500z', '#fff');
      }
      if (o.b) { P.S(FIG_BEARD[o.b[0]], FIG_HAIR[o.b[1]] || hr || '#5E3A22', { hi: o.b[0] === 'long' ? 'M44 56V68M50 58V76M56 56V68' : '', ho: 0.25 }); if (/full|long/.test(o.b[0])) P.L('M45 48.500q5 3 10 0', '#8E2A2A', 2.4); if (T.nose || o.t === 'd') P.S('M46 39Q50 34 54 39 58 46 50 47 42 46 46 39z', sk, { w: 1.9 }); }
      if (o.scar) P.L('M56 27L61 45M55 34l5-1M56 40l5-1', '#A8453A', 1.8);
      if (o.patch) { P.L('M31 26L69 33', FIG_INK, 2.4); P.S('M52 31H64V39Q58 44 52 39z', '#33303C', { w: 1.7 }); }
      if (o.specs) { P.L('M36 37a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0M51 37a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0', '#8A5A20', 2); P.F('M37 37a5.500 5.500 0 1 0 11 0a5.500 5.500 0 1 0-11 0M52 37a5.500 5.500 0 1 0 11 0a5.500 5.500 0 1 0-11 0', '#DFF4FF', 0.35); }
      if (o.mask) P.S('M33 41Q50 35 67 41 66 54 50 56 34 54 33 41z', g('mask', 0, 'red'), { w: 2 });
      if (o.band) P.S('M32 27Q50 20 68 27V32Q50 25 32 32z', g('band', 0), { w: 1.8 });
      if (o.paint) P.L('M36 42l8 2M64 42l-8 2M50 22v7', g('paint', 0), 2.4);
      if (o.stitch) P.L('M58 24l5 8M57 28l4-3M60 32l4-3', FIG_INK, 1.4);
      if (o.h && !(hat && /hood|coif|helm|plume|veil/.test(hat))) P.S(FIG_HAIRF[o.h[0]], hr, { w: 2.2 });
    } else P.S(FIG_HEAD, sk);
    if (o.hat && FIG_HAT[hat]) FIG_HAT[hat](P, g('hat', 1, 'gld'), g('hat', 2, 'red'));
    if (o.halo) FIG_HAT.halo(P, g('halo', 0, 'yel'));
  };
  if (hs === 1) P.at(0, y0, 0, 1, 1, head); else P.at(50 * (1 - hs), 54 * (1 - hs) + y0, 0, hs, hs, head);
  if (o.pet) P.at(+(o.pet[1] || 84), +(o.pet[2] || 90), 0, +(o.pet[3] || 0.36), Math.abs(+(o.pet[3] || 0.36)), () => { P.raw('<g transform="translate(-50 -97)">'); figDraw(P, FIGS[o.pet[0]]); P.raw('</g>'); });
}
function figWolfHead(P, c, o) {
  const lt = figLt(c, 0.45), ang = (o.m && o.m[0]) !== 'calm';
  P.S('M30 22L24 0 42 12zM70 22L76 0 58 12z', c, { in: '<path d="M31 18L28 6 38 13zM69 18L72 6 62 13z" fill="#E7A0A0"/>' });
  P.S('M27 34Q26 12 50 11T73 34L80 46 70 45 68 54 60 50 50 60 40 50 32 54 30 45 20 46z', c);
  P.S('M39 36Q50 28 61 36 64 48 58 54 50 58 42 54 36 48 39 36z', lt, { w: 2 });
  for (const x of [38, 62]) { P.o += `<ellipse cx="${x}" cy="31" rx="4" ry="3.400" fill="${o.eye ? figC(o.eye[0]) : '#FFD24A'}"/>`; P.C(x + (x < 50 ? 0.8 : -0.8), 31, 1.7, FIG_INK, 0); }
  if (ang) P.L('M31 24L43 29M69 24L57 29', FIG_INK, 3);
  P.S('M44 37Q50 33 56 37 54 43 50 44 46 43 44 37z', '#2B2630', { w: 1.4 });
  P.L('M50 44V48M42 49Q50 54 58 49', FIG_INK, 2); if (ang) P.F('M43 50l2 5 2-4zM57 50l-2 5-2-4z', '#fff');
}
