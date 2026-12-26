// ===================== ЗАСТАВКА ПРИ ЗАПУСКЕ =====================
// Одна цельная сцена во весь экран — тронный зал (решение владельца от 22.12.2026; прежние шесть сцен убраны):
// вспыхивают чаши с огнём, в круглом окне один за другим загораются двадцать витражей — цвета и знаки фракций,
// свет падает на престол, сверху летит корона, ударяется о сиденье, подпрыгивает — и по буквам появляется название.
//
// Как устроено:
//   • tools/build.py запускает этот файл (node src/splash.js) и вставляет фрагмент в самое начало <body>: заставка видна сразу,
//     пока браузер разбирает остальной файл. Знаки и цвета фракций — из кода игры.
//   • Часы одни на всех: у каждого события своё время в T (секунды), от него — задержки анимаций и подписей.
//   • Маленький скрипт фрагмента ведёт заставку: 10 с, «Коснитесь, чтобы начать» — когда корона упала и игра загрузилась,
//     касание — сразу в игру, без касания — сама через 10 с. Игра сообщает «загрузилась» вызовом window.__SPLASH.load(обещание) из 95-boot.
//   • После перезагрузки от автообновления (адрес …?v=сборка) и в автотестах (navigator.webdriver) заставки нет;
//     ?splash=1 — показать как обычно, ?splash=3000 — показать с длительностью 3 с (для tools/check.js).
//   • Пока заставка на экране, бой и показ «В конце хода» не начинаются, а найденное обновление ждёт (window.__SPLASH.after).
//   • Вся анимация — CSS, только transform и opacity: её ведёт видеокарта, и она идёт, даже когда основной поток занят загрузкой.
//     Внутри SVG анимаций нет. «Уменьшение движения» — без анимации: базовый вид каждого элемента = конец сцены.
//   • Координаты сцены: x — от середины экрана, y — 0…1000 (на телефоне стоя видно −160…1160); единица — --u.
// Запуск: node src/splash.js → фрагмент HTML в stdout.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const A = (() => {
  const dir = path.join(__dirname, 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '45').sort();
  const code = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const ctx = vm.createContext({ console, crypto: require('crypto').webcrypto });
  return vm.runInContext(code + '\n;({ GLYPH, TRIBE_IDS })', ctx);
})();
const COL = { gr: '#3E9BF0', no: '#2CC3D8', eg: '#FFBF3C', sl: '#35CB70', jp: '#B06BF2', az: '#A2D834', ce: '#17BF9F', cn: '#FF9A3A', me: '#F04E8A', pe: '#F5524A', in: '#C08A52', po: '#5479FA', gb: '#E8D23A', rb: '#7FA83C', gi: '#D9B083', va: '#D42A5C', zo: '#E08A64', na: '#25BFD6', bu: '#7486F2', og: '#FF7A32' };
const NP = A.TRIBE_IDS.length, PA = 360 / NP; // сколько витражей и угол между ними

// время событий, с
const T = { fire: [0.25, 0.6], pet: 0.95, step: 2.7 / (NP - 1), flare: 3.95, fall: 4.1, land: 4.72, title: 4.78, ready: 5.4, all: 10 };
const BASE = '#0B0713'; // цвет страницы, строки состояния и низа сцены
const r1 = (n) => +n.toFixed(1);
const mirror = (s) => `<g>${s}</g><g transform="scale(-1 1)">${s}</g>`;

// ---------- задняя стена и круглое окно (незажжённое) ----------
const RX = 0, RY = 205; // середина окна
const petal = 'M-8 -52C-16 -66-23 -92-21 -112A21 21 0 0 1 21 -112C23 -92 16 -66 8 -52Q0 -47-8 -52Z';
const bricks = () => {
  let s = '';
  for (let y = -200, k = 0; y < 660; y += 34, k++) {
    s += `M-300 ${y}H300`;
    for (let x = -300 + (k % 2 ? 34 : 0); x < 300; x += 68) s += `M${x} ${y}v34`;
  }
  return s;
};
const back = `<defs>
<linearGradient id="za" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120C22"/><stop offset=".45" stop-color="#2C2147"/><stop offset="1" stop-color="#3B2A4C"/></linearGradient>
<radialGradient id="zb" gradientUnits="userSpaceOnUse" cx="0" cy="640" r="430"><stop offset="0" stop-color="#FF9A45" stop-opacity=".5"/><stop offset=".5" stop-color="#C25A2A" stop-opacity=".2"/><stop offset="1" stop-color="#C25A2A" stop-opacity="0"/></radialGradient>
<linearGradient id="zc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E7FA8"/><stop offset=".5" stop-color="#54476F"/><stop offset="1" stop-color="#2B2142"/></linearGradient>
<linearGradient id="zd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1C132E"/><stop offset=".32" stop-color="#6E5C86"/><stop offset=".55" stop-color="#4B3C66"/><stop offset="1" stop-color="#150D25"/></linearGradient>
</defs>
<rect x="-1100" y="-200" width="2200" height="1400" fill="${BASE}"/>
<path d="M-300 660V20Q-290 -150 0 -200Q290 -150 300 20V660z" fill="url(#za)"/>
<path d="${bricks()}" stroke="#0E0819" stroke-width="1.6" opacity=".55" fill="none"/>
<rect x="-300" y="-200" width="600" height="860" fill="url(#zb)"/>
${mirror('<path d="M300 20Q290 -150 0 -200L0 -178Q262 -128 270 24V660H300z" fill="#1B1230"/><path d="M270 24Q262 -128 0 -178" stroke="#6E5C86" stroke-width="3" fill="none" opacity=".7"/>')}
<circle cx="0" cy="${RY}" r="176" fill="#120B20"/><circle cx="0" cy="${RY}" r="166" fill="none" stroke="url(#zc)" stroke-width="16"/><circle cx="0" cy="${RY}" r="156" fill="none" stroke="#160D26" stroke-width="3"/>
${Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return `<circle cx="${r1(Math.sin(a) * 166)}" cy="${r1(RY - Math.cos(a) * 166)}" r="3.4" fill="#A393BD"/>`; }).join('')}
<g transform="translate(0 ${RY})">${Array.from({ length: NP }, (_, i) => `<g transform="rotate(${r1(i * PA)})"><path d="${petal}" fill="#1E1533" stroke="#5B4C78" stroke-width="5"/><path d="${petal}" fill="none" stroke="#8E7FA8" stroke-width="1.4"/><circle cx="0" cy="-146" r="0"/></g>`).join('')}
<circle r="46" fill="#241A3C" stroke="#6E5C86" stroke-width="7"/><circle r="38" fill="none" stroke="#B8923F" stroke-width="2.4"/>
<path d="M-22 13L-26 -10L-12 0L0 -20L12 0L26 -10L22 13Z" fill="#E9B949" stroke="#5A3A0E" stroke-width="2" stroke-linejoin="round"/><path d="M-22 19H22" stroke="#E9B949" stroke-width="5" stroke-linecap="round"/><circle cy="-22" r="3.5" fill="#FFF0B8"/><circle cx="-27" cy="-12" r="3" fill="#FFF0B8"/><circle cx="27" cy="-12" r="3" fill="#FFF0B8"/></g>
`;

// ---------- колонны, арки, знамёна, пол ----------
const column = (x, w, top, base) => `<g transform="translate(${x} 0)">
<rect x="${-w / 2}" y="${top}" width="${w}" height="${base - top}" fill="url(#zd)"/>
<path d="M${-w * 0.2} ${top}V${base}M${w * 0.06} ${top}V${base}M${w * 0.28} ${top}V${base}" stroke="#120B20" stroke-width="${r1(w * 0.045)}" opacity=".5"/>
<path d="M${-w * 0.27} ${top}V${base}" stroke="#B7A4CF" stroke-width="${r1(w * 0.03)}" opacity=".5"/>
<path d="M${-w * 0.72} ${top}h${w * 1.44}l${-w * 0.12} ${w * 0.2}h${-w * 1.2}z" fill="#5E4E7A"/><path d="M${-w * 0.6} ${top + w * 0.2}h${w * 1.2}l${-w * 0.1} ${w * 0.22}h${-w}z" fill="#372A50"/>
<path d="M${-w * 0.62} ${base - w * 0.42}h${w * 1.24}v${w * 0.18}h${-w * 1.24}z" fill="#5E4E7A"/><path d="M${-w * 0.74} ${base - w * 0.24}h${w * 1.48}v${w * 0.26}h${-w * 1.48}z" fill="#3B2D55"/></g>`;
const COLS = [[262, 58, 40, 770], [474, 74, 0, 812], [716, 92, -50, 866], [990, 114, -110, 934]];
const arch = (a, b, y) => `<path d="M${a} ${y}Q${a} ${y - 190} ${(a + b) / 2} ${y - 230}Q${b} ${y - 190} ${b} ${y}" stroke="#3B2D55" stroke-width="26" fill="none"/><path d="M${a} ${y}Q${a} ${y - 190} ${(a + b) / 2} ${y - 230}Q${b} ${y - 190} ${b} ${y}" stroke="#6E5C86" stroke-width="2.5" fill="none" opacity=".6" transform="translate(0 12)"/>`;
// боковые окна в пролётах — лунный свет
const lancet = (x, w, y0, y1) => `<path d="M${x - w} ${y1}V${y0 + w}Q${x - w} ${y0} ${x} ${y0 - w * 0.6}Q${x + w} ${y0} ${x + w} ${y0 + w}V${y1}z" fill="url(#ze)" stroke="#2B2142" stroke-width="7"/><path d="M${x} ${y0 - w * 0.6}V${y1}M${x - w} ${(y0 + y1) / 2}H${x + w}M${x - w} ${(y0 * 0.4 + y1 * 0.6)}H${x + w}" stroke="#1B1230" stroke-width="4"/>`;
const floor = () => {
  let s = '';
  for (let i = -26; i <= 26; i++) s += `M${i * 26} 700L${i * 150} 1240`;
  for (let k = 0, y = 716, d = 13; y < 1230; k++, y += d, d *= 1.24) s += `M-1100 ${r1(y)}H1100`;
  return s;
};
const hall = `<defs>
<linearGradient id="ze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E7BC8"/><stop offset="1" stop-color="#1B2B5E"/></linearGradient>
<linearGradient id="zf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2A47"/><stop offset=".3" stop-color="#261A35"/><stop offset="1" stop-color="${BASE}"/></linearGradient>
<radialGradient id="zg" gradientUnits="userSpaceOnUse" cx="0" cy="770" r="420" gradientTransform="matrix(1 0 0 .36 0 493)"><stop offset="0" stop-color="#FFB060" stop-opacity=".55"/><stop offset="1" stop-color="#FF8A3A" stop-opacity="0"/></radialGradient>
<linearGradient id="zh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C22A34"/><stop offset=".5" stop-color="#8E1522"/><stop offset="1" stop-color="#3C0810"/></linearGradient>
</defs>
${mirror(`<path d="M300 -200H1100V900H300z" fill="#150E24"/>${lancet(368, 38, 170, 560)}${lancet(595, 50, 150, 590)}${lancet(853, 64, 120, 630)}`)}
<path d="M-1100 1210V700H1100V1210z" fill="url(#zf)"/><path d="${floor()}" stroke="#0D0818" stroke-width="2.2" fill="none" opacity=".75"/><path d="M-1100 700H1100" stroke="#7A5E72" stroke-width="2" opacity=".6"/>
<rect x="-600" y="600" width="1200" height="420" fill="url(#zg)"/>
${mirror(arch(290, 440, 60) + arch(508, 674, 20) + arch(760, 936, -30) + COLS.map((c) => column(...c)).join(''))}`;

const banner = (x, y, w, h, c1, c2) => ({ x, y, w, h, svg: `<svg viewBox="0 0 60 150"><defs><linearGradient id="zi${c1.slice(1)}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c2}"/><stop offset=".3" stop-color="${c1}"/><stop offset=".62" stop-color="${c2}"/><stop offset=".82" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><path d="M3 4H57V132L30 148L3 132Z" fill="url(#zi${c1.slice(1)})"/><path d="M7 4V130L30 143L53 130V4" stroke="#E9B949" stroke-width="2" fill="none"/><path d="M14 74L11 56L22 64L30 50L38 64L49 56L46 74Z" fill="#F0C65A"/><path d="M14 80H46" stroke="#F0C65A" stroke-width="4"/><path d="M0 4H60" stroke="#C9973A" stroke-width="7" stroke-linecap="round"/></svg>` });
const BANNERS = [[262, 190, 62, 178, '#B3202C', '#6E0F1B'], [474, 160, 78, 224, '#24509E', '#122C62'], [716, 130, 96, 276, '#B3202C', '#6E0F1B'], [990, 90, 118, 340, '#24509E', '#122C62']];

// ---------- престол и ступени ----------
const tufts = () => { let s = ''; for (let k = 0; k < 6; k++) for (let i = -2; i <= 2; i++) { const x = i * 22 + (k % 2 ? 11 : 0), y = 466 + k * 27; if (Math.abs(x) < 46 && !(k === 0 && Math.abs(x) > 24)) s += `<circle cx="${x}" cy="${y}" r="2.6" fill="#F0C65A"/>`; } return s; };
const quilt = () => { let s = ''; for (let i = -6; i <= 6; i++) s += `M${i * 22 - 90} 666L${i * 22 + 90} 445M${i * 22 + 90} 666L${i * 22 - 90} 445`; return s; };
const throne = `<defs>
<linearGradient id="zj" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1B0"/><stop offset=".3" stop-color="#EDBB4A"/><stop offset=".62" stop-color="#A86E1C"/><stop offset="1" stop-color="#5E390C"/></linearGradient>
<radialGradient id="zk" gradientUnits="userSpaceOnUse" cx="0" cy="560" r="130"><stop offset="0" stop-color="#D83444"/><stop offset=".55" stop-color="#9C1526"/><stop offset="1" stop-color="#4E0914"/></radialGradient>
<linearGradient id="zl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0566A"/><stop offset=".45" stop-color="#B71D30"/><stop offset="1" stop-color="#5E0B18"/></linearGradient>
<linearGradient id="zm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C7A9C"/><stop offset="1" stop-color="#4A3A5E"/></linearGradient>
<clipPath id="zn"><path d="M-50 660V486Q-46 442 0 424Q46 442 50 486V660z"/></clipPath></defs>
<ellipse cx="0" cy="806" rx="250" ry="22" fill="#05030A" opacity=".6"/>
<path d="M-206 776H206L216 808H-216z" fill="#2A1E3A"/><path d="M-196 762H196L206 778H-206z" fill="url(#zm)"/>
<path d="M-166 742H166L172 764H-172z" fill="#31243F"/><path d="M-157 730H157L166 744H-166z" fill="url(#zm)"/>
<path d="M-128 710H128L134 732H-134z" fill="#382A48"/><path d="M-119 698H119L128 712H-128z" fill="url(#zm)"/>
<path d="M-48 698H48L56 732L66 764L76 808L170 1240H-170L-76 808L-66 764L-56 732z" fill="url(#zh)"/><path d="M-43 698L-51 732L-60 764L-69 808L-154 1240M43 698L51 732L60 764L69 808L154 1240" stroke="#F0C65A" stroke-width="3.5" fill="none"/><path d="M-53 712H53M-62 744H62M-72 778H72" stroke="#5A0A14" stroke-width="3" opacity=".7"/>
<path d="M-64 700V480Q-60 424 0 400Q60 424 64 480V700z" fill="url(#zj)" stroke="#3A2208" stroke-width="2.5"/>
<path d="M-50 660V486Q-46 442 0 424Q46 442 50 486V660z" fill="url(#zk)"/>
<g clip-path="url(#zn)"><path d="${quilt()}" stroke="#4E0914" stroke-width="2.2" opacity=".75"/><path d="${quilt()}" stroke="#F0647A" stroke-width=".9" opacity=".4" transform="translate(0 -2)"/>${tufts()}<path d="M-50 486Q-46 442 0 424Q46 442 50 486L50 500Q44 458 0 440Q-44 458 -50 500z" fill="#2E0409" opacity=".55"/></g>
<path d="M-50 660V486Q-46 442 0 424Q46 442 50 486V660" stroke="#FFF1B0" stroke-width="1.6" fill="none" opacity=".8"/>
${mirror(`<path d="M58 700V462L66 430L74 462V700z" fill="url(#zj)" stroke="#3A2208" stroke-width="2"/><circle cx="66" cy="424" r="7.5" fill="url(#zj)" stroke="#3A2208" stroke-width="2"/><path d="M61 480V690M71 480V690" stroke="#5E390C" stroke-width="1.4" opacity=".7"/><circle cx="66" cy="474" r="4" fill="#E0394A" stroke="#5E390C" stroke-width="1.5"/>
<path d="M44 414Q58 404 52 392Q42 390 38 402Q26 396 28 410z" fill="url(#zj)" stroke="#3A2208" stroke-width="1.6"/>
<path d="M56 612Q92 600 98 612Q104 626 90 630H56z" fill="url(#zj)" stroke="#3A2208" stroke-width="2"/><path d="M58 612Q80 604 90 610Q92 616 86 618H58z" fill="url(#zl)"/><circle cx="93" cy="620" r="9" fill="url(#zj)" stroke="#3A2208" stroke-width="2"/><circle cx="93" cy="620" r="3.6" fill="#4FA8F5"/>
<path d="M78 630Q88 652 80 672Q76 688 86 702H70V630z" fill="url(#zj)" stroke="#3A2208" stroke-width="2"/>`)}
<path d="M0 372L8 392L28 398L10 408L0 430L-10 408L-28 398L-8 392z" fill="url(#zj)" stroke="#3A2208" stroke-width="2"/><circle cx="0" cy="400" r="7" fill="#E0394A" stroke="#FFF1B0" stroke-width="1.6"/>
<path d="M-72 660H72V704H-72z" fill="url(#zj)" stroke="#3A2208" stroke-width="2.5"/><path d="M-62 700V680Q-52 666 -42 680V700M-36 700V680Q-26 666 -16 680V700M-10 700V680Q0 666 10 680V700M16 700V680Q26 666 36 680V700M42 700V680Q52 666 62 680V700" fill="#5A0A14" stroke="#5E390C" stroke-width="1.6"/>
<path d="M-62 640Q-66 640 -66 650Q-66 664 -58 664H58Q66 664 66 650Q66 640 62 640Q0 630 -62 640z" fill="url(#zl)" stroke="#3A050D" stroke-width="2"/><path d="M-56 643Q0 635 56 643" stroke="#FF9AA8" stroke-width="2" fill="none" opacity=".7"/><path d="M-66 654q-5 5 0 12M66 654q5 5 0 12" stroke="#F0C65A" stroke-width="3" fill="none"/>`;

// страж: латы, шлем с плюмажем, алебарда (рисуется один раз, второй — зеркально)
const guard = `<g transform="translate(212 0)">
<ellipse cx="0" cy="838" rx="44" ry="8" fill="#05030A" opacity=".6"/>
<path d="M30 566V836" stroke="#4A2E18" stroke-width="5.5"/><path d="M28.5 566V836" stroke="#9A6A3A" stroke-width="1.4"/><path d="M30 512L36 556L30 574L24 556z" fill="#D8E0EC" stroke="#2A2F3E" stroke-width="1.8"/><path d="M34 566Q56 560 60 582Q50 592 34 590z" fill="#AEBACB" stroke="#2A2F3E" stroke-width="1.8"/><path d="M26 570L12 578L26 588z" fill="#8D99AB" stroke="#2A2F3E" stroke-width="1.8"/>
<path d="M-20 760L-22 832H-4L0 772L4 832H22L20 760z" fill="url(#zo)" stroke="#1A1E2A" stroke-width="2"/><path d="M-24 826H-2V838H-30Q-30 828 -24 826zM24 826H2V838H30Q30 828 24 826z" fill="#58637A" stroke="#1A1E2A" stroke-width="2"/><path d="M-21 796H-4M4 796H21" stroke="#1A1E2A" stroke-width="2"/>
<path d="M-24 660Q0 646 24 660L28 716L22 772H-22L-28 716z" fill="#9C1526" stroke="#3A050D" stroke-width="2"/><path d="M-22 772L-10 772L-12 716M10 772L12 716" stroke="#5E0B18" stroke-width="2" fill="none"/><path d="M-23 662Q0 648 23 662L22 706Q0 716 -22 706z" fill="url(#zo)" stroke="#1A1E2A" stroke-width="2"/><path d="M0 654V710" stroke="#1A1E2A" stroke-width="1.5"/><path d="M-26 716H26" stroke="#D9A83E" stroke-width="6"/>
<path d="M-24 662Q-42 660 -42 680Q-40 688 -28 686zM24 662Q42 660 42 680Q40 688 28 686z" fill="#A9B5C8" stroke="#1A1E2A" stroke-width="2"/><path d="M-38 686L-36 726L-26 730L-26 688zM38 684L36 716L28 722L27 688z" fill="url(#zo)" stroke="#1A1E2A" stroke-width="2"/>
<path d="M-54 700H-14V734Q-16 760 -34 770Q-52 760 -54 734z" fill="#24509E" stroke="#D9A83E" stroke-width="3.5"/><path d="M-42 736L-45 722L-38 728L-34 718L-30 728L-23 722L-26 736z" fill="#F0C65A"/>
<path d="M-17 652V628Q-17 602 0 602Q17 602 17 628V652Q0 662 -17 652z" fill="url(#zo)" stroke="#1A1E2A" stroke-width="2"/><path d="M-14 630H14" stroke="#0A0C14" stroke-width="4.5"/><path d="M0 634V654M-7 640V652M7 640V652" stroke="#1A1E2A" stroke-width="1.6"/><path d="M0 606Q-2 584 18 578Q36 576 34 604Q24 594 4 608z" fill="#D8313F" stroke="#5E0B18" stroke-width="2"/></g>`;
const guards = `<defs><linearGradient id="zo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F3D9B4"/><stop offset=".25" stop-color="#B4BECF"/><stop offset=".7" stop-color="#6A768C"/><stop offset="1" stop-color="#343C50"/></linearGradient></defs>${mirror(guard)}`;

// ---------- огонь ----------
const bowl = `<svg viewBox="-40 -20 80 130"><defs><linearGradient id="zp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A6A4A"/><stop offset="1" stop-color="#1E1420"/></linearGradient></defs><path d="M-14 26L-26 104M14 26L26 104M0 26V98" stroke="#2A1D24" stroke-width="6" stroke-linecap="round"/><path d="M-16 72H16" stroke="#4A3430" stroke-width="4"/><path d="M-36 -4H36Q32 30 0 32Q-32 30 -36 -4z" fill="url(#zp)" stroke="#120A12" stroke-width="2.5"/><path d="M-38 -6H38" stroke="#C08A4A" stroke-width="6" stroke-linecap="round"/></svg>`;
const tongue = (id, a, b, c) => `<svg viewBox="-40 -104 80 132"><defs><radialGradient id="${id}" cx=".5" cy=".82" r=".8"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}" stop-opacity=".25"/></radialGradient></defs><path d="M2 -100C12 -68 38 -48 36 -10C34 16 16 26 0 26C-16 26 -35 16 -36 -8C-37 -30 -20 -40 -16 -58C-8 -50 -6 -44 -5 -36C2 -52 6 -76 2 -100Z" fill="url(#${id})"/></svg>`;
const fire = (k) => `<div class="z-fire" style="--x:${k ? 146 : -146};--d:${T.fire[k]}s"><i class="z-halo"></i><div class="z-bowl">${bowl}</div><div class="z-fl"><b class="a">${tongue('zq' + k, '#FFB13A', '#F0561C', '#B0200E')}</b><b class="b">${tongue('zr' + k, '#FFE27A', '#FF9A2A', '#F0561C')}</b><b class="c">${tongue('zs' + k, '#FFFFF0', '#FFE88A', '#FFB13A')}</b></div>${Array.from({ length: 7 }, (_, i) => `<i class="z-sp" style="--sx:${[-16, 12, -4, 20, -24, 6, -10][i]};--sd:${(T.fire[k] + 0.5 + i * 0.53).toFixed(2)}s;--sm:${[2.3, 2.9, 2.6, 3.3, 2.5, 3.1, 2.8][i]}s"></i>`).join('')}</div>`;

// ---------- витражи: 12 лепестков, свет, лучи ----------
const petals = A.TRIBE_IDS.map((t, i) => `<svg class="z-pt" viewBox="-160 -160 320 320" style="--d:${(T.pet + i * T.step).toFixed(2)}s;color:${COL[t]}"><g transform="rotate(${r1(i * PA)})"><path d="${petal}" fill="currentColor"/><path d="${petal}" fill="url(#zt)"/><g transform="translate(0 -101) rotate(${r1(-i * PA)}) scale(.72) translate(-24 -24)" class="z-gl">${A.GLYPH['t_' + t]}</g></g></svg>`).join('');
const beams = `<svg class="L" viewBox="-1100 -200 2200 1400"><defs><linearGradient id="zu" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2="860"><stop offset=".1" stop-color="#FFF3CF" stop-opacity="0"/><stop offset=".34" stop-color="#FFF3CF" stop-opacity=".5"/><stop offset=".62" stop-color="#FFE2A0" stop-opacity=".24"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></linearGradient><clipPath id="zw"><path d="M-1100 330H1100V1200H-1100z"/></clipPath></defs>${[[-120, -330, -210, COL.no], [-70, -190, -90, COL.jp], [-30, -84, 84, '#FFF3CF'], [28, 90, 190, COL.eg], [80, 210, 330, COL.pe]].map(([x, a, b, c], i) => `<path d="M${x} ${RY}L${x + 46} ${RY}L${b} 860H${a}z" fill="url(#zu)" opacity="${i === 2 ? 0.95 : 0.6}"/><path d="M${x} ${RY}L${x + 46} ${RY}L${b} 860H${a}z" fill="${c}" opacity=".07" clip-path="url(#zw)"/>`).join('')}</svg>`;

// ---------- корона ----------
const crown = `<svg viewBox="-50 -52 100 80"><defs><linearGradient id="zv" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#FFF6C4"/><stop offset=".35" stop-color="#F6C74E"/><stop offset=".7" stop-color="#C98A24"/><stop offset="1" stop-color="#FFE08A"/></linearGradient></defs>
<path d="M-34 14Q0 4 34 14L30 6Q0 -4 -30 6z" fill="#7A1020"/><path d="M-36 16L-43 -20L-22 -4L-15 -34L0 -8L15 -34L22 -4L43 -20L36 16Q0 26 -36 16z" fill="url(#zv)" stroke="#5A360A" stroke-width="2.6" stroke-linejoin="round"/><path d="M-36 16Q0 26 36 16L35 6Q0 16 -35 6z" fill="#F6D57A" stroke="#5A360A" stroke-width="2.2"/>
<circle cx="-43" cy="-23" r="5" fill="#FFF0B8" stroke="#5A360A" stroke-width="2"/><circle cx="-15" cy="-38" r="5.5" fill="#FFF0B8" stroke="#5A360A" stroke-width="2"/><circle cx="15" cy="-38" r="5.5" fill="#FFF0B8" stroke="#5A360A" stroke-width="2"/><circle cx="43" cy="-23" r="5" fill="#FFF0B8" stroke="#5A360A" stroke-width="2"/>
<circle cx="0" cy="15.5" r="4.8" fill="#E8394A" stroke="#5A360A" stroke-width="1.6"/><circle cx="-19" cy="14" r="3.8" fill="#4FA8F5" stroke="#5A360A" stroke-width="1.6"/><circle cx="19" cy="14" r="3.8" fill="#35CB70" stroke="#5A360A" stroke-width="1.6"/><path d="M-30 -4L-33 6M-13 -22L-18 0" stroke="#FFFDF0" stroke-width="2.6" stroke-linecap="round" opacity=".9"/></svg>`;
const DUST = Array.from({ length: 16 }, (_, i) => { const a = Math.PI * (1.06 + 0.88 * (i / 15)), k = 90 + ((i * 53) % 70); return `<i style="--dx:${r1(Math.cos(a) * k * 1.4)};--dy:${r1(Math.sin(a) * k * 0.8)};--s:${4 + (i % 3) * 2}"></i>`; }).join('');

const STEPS = [[0.35, 1.35, 'В тронном зале зажигают огни'], [1.35, T.flare, 'Двадцать фракций идут на зов'], [T.flare, T.ready + 0.5, 'Корона ждёт того, кто её поднимет'], [T.ready + 0.5, 0, 'Соберите войско — престол свободен']];
const css = `
html.spl-on, html.spl-on body { background: ${BASE} !important; overflow: hidden; }
#splash { --u: min(.1vh, max(.1613vw, .0758vh)); position: fixed; inset: 0; z-index: 9999; overflow: hidden; background: ${BASE}; color: #F6E7BF; font-family: -apple-system, system-ui, "Segoe UI", Roboto, sans-serif;
  transition: opacity .55s ease; -webkit-user-select: none; user-select: none; touch-action: none; -webkit-tap-highlight-color: transparent; }
@supports (height: 1dvh) { #splash { --u: min(.1dvh, max(.1613vw, .0758dvh)); } }
#splash.out { opacity: 0; pointer-events: none; }
#splash * { box-sizing: border-box; }
/* слои: каждый размером с экран, камера медленно подъезжает — ближние растут быстрее дальних */
.z-lay { position: absolute; inset: 0; overflow: hidden; transform-origin: 50% calc(50% + var(--u) * 90); transform: scale(var(--z)); animation: zCam ${T.all}s cubic-bezier(.16, .5, .3, 1) both; will-change: transform; }
@keyframes zCam { from { transform: scale(1); } to { transform: scale(var(--z)); } }
.L { position: absolute; left: 50%; top: 50%; width: calc(var(--u) * 2200); height: calc(var(--u) * 1400); margin: calc(var(--u) * -700) 0 0 calc(var(--u) * -1100); }
.z-pt { position: absolute; left: 50%; top: 50%; width: calc(var(--u) * 320); height: calc(var(--u) * 320); margin: calc(var(--u) * ${RY - 660}) 0 0 calc(var(--u) * -160); animation: zPet .5s ease-out var(--d) both; }
@keyframes zPet { from { opacity: 0; } 45% { opacity: 1; } 70% { opacity: .82; } to { opacity: 1; } }
.z-gl * { stroke: #fff; stroke-width: 3.6; fill: none; stroke-linecap: round; stroke-linejoin: round; } .z-gl .f { fill: #fff; stroke: none; } .z-gl .fo { fill: rgba(255,255,255,.35); }
.z-rose { position: absolute; left: 50%; top: 50%; width: calc(var(--u) * 640); height: calc(var(--u) * 640); margin: calc(var(--u) * ${RY - 820}) 0 0 calc(var(--u) * -320); border-radius: 50%; opacity: .26;
  background: radial-gradient(closest-side, rgba(255,240,200,.75), rgba(255,205,130,.3) 38%, rgba(190,120,255,.12) 66%, rgba(190,120,255,0)); animation: zRose 1.6s ease-out ${T.flare}s both; }
@keyframes zRose { from { opacity: 0; transform: scale(.55); } 28% { opacity: 1; transform: scale(1.1); } to { opacity: .26; transform: scale(1); } }
.z-beam { position: absolute; inset: 0; opacity: .85; animation: zBeam 1.2s ease-out ${T.flare + 0.05}s both; }
@keyframes zBeam { from { opacity: 0; } to { opacity: .85; } }
.z-dark { position: absolute; inset: 0; background: #04020A; opacity: 0; animation: zDark ${T.flare + 1}s linear both; }
@keyframes zDark { 0% { opacity: .96; } 5% { opacity: .92; } 9% { opacity: .66; } 13% { opacity: .62; } 19% { opacity: .42; } 80% { opacity: .22; } 86%, 100% { opacity: 0; } }
.z-ban { position: absolute; left: calc(50% + var(--u) * var(--x)); top: calc(50% + var(--u) * (var(--y) - 500)); width: calc(var(--u) * var(--w)); height: calc(var(--u) * var(--h)); margin-left: calc(var(--u) * var(--w) / -2); transform-origin: 50% 2%; animation: zBan 1.5s cubic-bezier(.3, 1.3, .5, 1) var(--d) both; }
.z-ban svg { width: 100%; height: 100%; display: block; }
@keyframes zBan { from { transform: scaleY(.04); opacity: 0; } 12% { opacity: 1; } to { transform: none; opacity: 1; } }
.z-fire { position: absolute; left: calc(50% + var(--u) * var(--x)); top: calc(50% + var(--u) * 182); width: 0; height: 0; }
.z-bowl { position: absolute; left: calc(var(--u) * -34); top: calc(var(--u) * -17); width: calc(var(--u) * 68); height: calc(var(--u) * 110.5); }
.z-bowl svg { width: 100%; height: 100%; display: block; }
.z-halo { position: absolute; left: calc(var(--u) * -230); top: calc(var(--u) * -270); width: calc(var(--u) * 460); height: calc(var(--u) * 460); border-radius: 50%; background: radial-gradient(closest-side, rgba(255,190,95,.62), rgba(255,130,45,.22) 42%, rgba(255,110,30,0)); animation: zHalo .7s ease-out var(--d) both, zFlick 1.7s ease-in-out calc(var(--d) + .7s) infinite alternate; }
@keyframes zHalo { from { opacity: 0; transform: scale(.2); } 40% { opacity: 1; transform: scale(1.15); } to { opacity: .9; transform: none; } }
@keyframes zFlick { 0% { opacity: .9; } 22% { opacity: .74; } 41% { opacity: .95; } 63% { opacity: .8; } 100% { opacity: 1; } }
.z-fl { position: absolute; left: 0; top: calc(var(--u) * -10); width: 0; height: 0; animation: zIgn .8s cubic-bezier(.2, 1.7, .4, 1) var(--d) both; transform-origin: 0 0; }
@keyframes zIgn { from { transform: scale(0); } to { transform: none; } }
.z-fl b { position: absolute; left: calc(var(--u) * var(--fw) / -2); bottom: 0; width: calc(var(--u) * var(--fw)); height: calc(var(--u) * var(--fw) * 1.65); transform-origin: 50% 92%; }
.z-fl b svg { width: 100%; height: 100%; display: block; }
.z-fl .a { --fw: 70; animation: zFa .93s ease-in-out infinite alternate; } .z-fl .b { --fw: 50; animation: zFb .71s ease-in-out infinite alternate; } .z-fl .c { --fw: 28; animation: zFc .57s ease-in-out infinite alternate; }
@keyframes zFa { 0% { transform: scale(1, .94) skewX(-3deg); } 45% { transform: scale(.93, 1.08) skewX(4deg); } 100% { transform: scale(1.04, 1) skewX(-5deg); } }
@keyframes zFb { 0% { transform: scale(.95, 1.05) skewX(5deg); } 55% { transform: scale(1.06, .9) skewX(-4deg); } 100% { transform: scale(.92, 1.12) skewX(3deg); } }
@keyframes zFc { 0% { transform: scale(1, .9) skewX(-4deg); } 100% { transform: scale(.9, 1.18) skewX(5deg); } }
.z-sp { position: absolute; left: calc(var(--u) * var(--sx)); top: calc(var(--u) * -40); width: calc(var(--u) * 5); height: calc(var(--u) * 5); border-radius: 50%; background: radial-gradient(#FFF3B8, #FF9A2A); opacity: 0; animation: zSp var(--sm) cubic-bezier(.2, .5, .6, 1) var(--sd) infinite; }
@keyframes zSp { 0% { opacity: 0; transform: none; } 12% { opacity: 1; } 60% { opacity: .8; transform: translate(calc(var(--u) * var(--sx) * .9), calc(var(--u) * -130)); } 100% { opacity: 0; transform: translate(calc(var(--u) * var(--sx) * -.4), calc(var(--u) * -235)) scale(.3); } }
/* корона падает с ускорением, ударяется о подушку, дважды подпрыгивает */
.z-cr { position: absolute; left: 50%; top: 50%; width: calc(var(--u) * 92); height: calc(var(--u) * 73.6); margin: calc(var(--u) * 77) 0 0 calc(var(--u) * -46); animation: zFall 1.5s linear ${T.fall}s both; }
.z-cr svg { width: 100%; height: 100%; display: block; animation: zTilt 1.5s ease-out ${T.fall}s both; transform-origin: 50% 88%; }
@keyframes zFall {
  0% { transform: translateY(calc(var(--u) * -760)); opacity: 0; animation-timing-function: cubic-bezier(.45, 0, 1, .55); } 4% { opacity: 1; }
  41% { transform: none; opacity: 1; animation-timing-function: cubic-bezier(0, .45, .55, 1); }
  56% { transform: translateY(calc(var(--u) * -46)); animation-timing-function: cubic-bezier(.45, 0, 1, .55); }
  71% { transform: none; animation-timing-function: cubic-bezier(0, .45, .55, 1); }
  79% { transform: translateY(calc(var(--u) * -13)); animation-timing-function: cubic-bezier(.45, 0, 1, .55); } 87%, 100% { transform: none; } }
@keyframes zTilt { 0% { transform: rotate(-26deg); } 41% { transform: rotate(9deg); } 56% { transform: rotate(-7deg); } 71% { transform: rotate(5deg); } 82% { transform: rotate(-2deg); } 100% { transform: none; } }
.z-hit { position: absolute; left: 50%; top: calc(50% + var(--u) * 136); width: 0; height: 0; }
.z-hit u { position: absolute; left: calc(var(--u) * -190); top: calc(var(--u) * -190); width: calc(var(--u) * 380); height: calc(var(--u) * 380); border-radius: 50%; opacity: 0; background: radial-gradient(closest-side, rgba(255,248,214,.95), rgba(255,205,100,.5) 34%, rgba(255,170,60,0)); animation: zHit .9s ease-out ${T.land}s both; }
.z-hit s { position: absolute; left: calc(var(--u) * -170); top: calc(var(--u) * -58); width: calc(var(--u) * 340); height: calc(var(--u) * 116); border-radius: 50%; border: calc(var(--u) * 5) solid #FFE7A0; opacity: 0; animation: zWave .8s cubic-bezier(.1, .6, .3, 1) ${T.land}s both; }
.z-hit i { position: absolute; width: calc(var(--u) * var(--s)); height: calc(var(--u) * var(--s)); border-radius: 50%; background: #FFE08A; opacity: 0; animation: zDust 1.1s cubic-bezier(.1, .7, .4, 1) ${T.land}s both; }
@keyframes zHit { 0% { opacity: 0; transform: scale(.2); } 12% { opacity: 1; } 100% { opacity: 0; transform: scale(1.25); } }
@keyframes zWave { 0% { opacity: 0; transform: scale(.15); } 10% { opacity: 1; } 100% { opacity: 0; transform: scale(1.3); } }
@keyframes zDust { 0% { opacity: 0; transform: none; } 8% { opacity: 1; } 60% { opacity: .9; } 100% { opacity: 0; transform: translate(calc(var(--u) * var(--dx)), calc(var(--u) * var(--dy))) scale(.4); } }
.z-vig { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(11,7,19,.75) 0, rgba(11,7,19,0) 18%, rgba(11,7,19,0) 62%, rgba(11,7,19,.82) 84%, ${BASE} 100%), radial-gradient(130% 90% at 50% 48%, rgba(4,2,8,0) 45%, rgba(4,2,8,.7) 100%); }
.z-txt { position: absolute; left: env(safe-area-inset-left, 0px); right: env(safe-area-inset-right, 0px); bottom: calc(var(--sab, env(safe-area-inset-bottom, 0px)) + max(12px, 2.4vh)); display: grid; justify-items: center; }
.z-h1 { margin: 0; font: 700 clamp(46px, min(19vw, 11.5vh), 116px)/1.05 "Philosopher", "Iowan Old Style", Palatino, Georgia, serif; letter-spacing: .02em; display: flex; filter: drop-shadow(0 3px 2px rgba(20,8,2,.9)) drop-shadow(0 0 22px rgba(0,0,0,.7)); }
.z-h1 span { display: block; padding: 0 .015em .08em; background: linear-gradient(180deg, #FFFBE4 6%, #FFE08A 38%, #D2932A 70%, #FFE9A8 96%); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; animation: zLet .62s cubic-bezier(.2, 1.5, .4, 1) calc(${T.title}s + var(--n) * 70ms) both; }
@keyframes zLet { from { opacity: 0; transform: translateY(-.34em) scale(1.7); } 35% { opacity: 1; } to { opacity: 1; transform: none; } }
.z-cap { position: relative; height: 24px; margin: max(4px, .9vh) 0 max(8px, 1.3vh); width: 100%; font: 600 16px/24px -apple-system, system-ui, sans-serif; color: #F6E4B8; text-align: center; text-shadow: 0 1px 3px #000, 0 0 12px rgba(0,0,0,.9); }
.z-cap span { position: absolute; inset: 0; opacity: 0; animation: zCap var(--l) ease var(--d) both; } .z-cap span:last-child { opacity: 1; animation: zCapL .5s ease var(--d) both; }
@keyframes zCap { 0%, 100% { opacity: 0; } 18%, 84% { opacity: 1; } }
@keyframes zCapL { from { opacity: 0; } to { opacity: 1; } }
.spl-foot { position: relative; width: 100%; display: grid; justify-items: center; }
.spl-tap { position: absolute; left: 0; right: 0; top: -7px; opacity: 0; visibility: hidden; font: 700 16px/24px -apple-system, system-ui, sans-serif; color: #FFE9A8; text-align: center; text-shadow: 0 1px 3px #000, 0 0 12px rgba(0,0,0,.9); }
#splash.ready { cursor: pointer; } #splash.ready .spl-bar { visibility: hidden; }
#splash.ready .spl-tap { visibility: visible; opacity: 1; animation: zTap 1.6s ease-in-out infinite alternate; }
@keyframes zTap { 0% { opacity: 0; } 25%, 70% { opacity: 1; } 100% { opacity: .62; } }
.spl-bar { position: relative; width: min(64vw, 300px); height: 5px; border-radius: 5px; overflow: hidden; background: rgba(255,235,190,.16); box-shadow: 0 0 0 1px rgba(232,195,116,.4); }
.spl-bar i { position: absolute; inset: 0; border-radius: 5px; transform-origin: 0 50%; background: linear-gradient(90deg, #B07A22, #F0C65A 70%, #FFF6D0); animation: zBar var(--dur, 10s) linear both; }
@keyframes zBar { from { transform: translateX(-100%); } to { transform: none; } }
#splash.wait .spl-bar i { animation: zTap .7s ease-in-out infinite alternate; }
@media (orientation: landscape) and (max-height: 520px) { .z-h1 { font-size: 52px; } .z-cap { margin: 0 0 4px; font-size: 15px; } }
@media (prefers-reduced-motion: reduce) { #splash, #splash * { animation: none !important; transition: none !important; } .z-sp { display: none; } }`;

/* eslint-disable no-var */
// ---------- управление (выполняется в браузере сразу после разметки) ----------
function control(C) {
  var el = document.getElementById('splash'), de = document.documentElement, L = location.search;
  var S = window.__SPLASH = { on: false, held: [], booted: false };
  S.after = function (fn) { if (!S.on) { fn(); return false; } if (S.held.indexOf(fn) < 0) S.held.push(fn); return true; };
  S.load = function () { S.booted = true; };
  var q = /[?&]splash=(\d+)/.exec(L);
  var upd = !q && /[?&]v=/.test(L); // перезагрузка от автообновления — без заставки
  if (!el || (navigator.webdriver && !q) || upd) { if (el) el.remove(); S.skip = upd ? 'upd' : 'auto'; return; }
  var ms = q && +q[1] > 1 ? +q[1] : C.ms;
  S.on = true; S.scene = 1; S.ms = ms;
  el.style.setProperty('--dur', ms + 'ms');
  de.classList.add('spl-on');
  var metas = document.querySelectorAll('meta[name="theme-color"]'), was = [], i;
  for (i = 0; i < metas.length; i++) { was.push(metas[i].getAttribute('content')); metas[i].setAttribute('content', C.base); }
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var now = function () { return window.performance && performance.now ? performance.now() : 0; };
  var t0 = now(); // часы сцены идут с появления заставки, а не с начала загрузки страницы
  var loaded = false, gone = false;
  function finish(fast) {
    if (gone) return;
    gone = true; S.on = false;
    el.classList.remove('ready', 'wait');
    el.classList.add('out');
    de.classList.remove('spl-on');
    for (var j = 0; j < metas.length; j++) metas[j].setAttribute('content', was[j]);
    document.removeEventListener('keydown', onKey, true);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, fast || rm ? 0 : 600);
    var h = S.held; S.held = [];
    for (j = 0; j < h.length; j++) { try { h[j](); } catch (e) { setTimeout((function (x) { return function () { throw x; }; })(e)); } }
    try { window.dispatchEvent(new Event('splashdone')); } catch (e) { /* старый браузер */ }
  }
  S.finish = finish;
  function tick() {
    if (gone) return;
    var t = now() - t0;
    if (loaded) el.classList.add('ready'); // всё загружено: вместо полосы — «Коснитесь», касание открывает игру
    if (t >= ms - 30) { if (loaded) finish(); else el.classList.add('wait'); }
  }
  // касание открывает игру, как только всё загружено (в тот же миг появляется «Коснитесь, чтобы начать»); до этого — ничего
  // (click, а не pointerdown: касание целиком достаётся заставке и не «проваливается» в кнопку под ней)
  el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (el.classList.contains('ready')) finish(); });
  function onKey(e) { if (!el.classList.contains('ready') || ['Enter', ' ', 'Escape'].indexOf(e.key) < 0) return; e.preventDefault(); e.stopPropagation(); finish(); }
  document.addEventListener('keydown', onKey, true);
  setTimeout(tick, ms);
  S.load = function (p) {
    S.booted = true;
    var ok = function () { if (!loaded) { loaded = true; tick(); } };
    Promise.resolve(p).then(ok, ok);
  };
  setTimeout(function () { loaded = true; tick(); }, C.capMs); // что бы ни случилось — не дольше
  // ошибка при запуске игры не должна прятаться под заставкой
  window.addEventListener('error', function () { if (!S.booted) finish(true); });
}
/* eslint-enable no-var */

const ban = BANNERS.flatMap(([x, y, w, h, a, b], i) => [-1, 1].map((s) => `<div class="z-ban" style="--x:${s * x};--y:${y};--w:${w};--h:${h};--d:${(1.2 + i * 0.22 + (s > 0 ? 0.08 : 0)).toFixed(2)}s">${banner(x, y, w, h, a, b).svg}</div>`)).join('');
const L = (s) => `<svg class="L" viewBox="-1100 -200 2200 1400">${s}</svg>`;
const cfg = { ms: T.all * 1000, capMs: 45000, base: BASE };
const clean = (s) => s.replace(/(\d\.\d)00\b/g, '$1').replace(/\n\s*/g, '');
const html = `<style>${css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, ' ').trim()}</style>
<div id="splash" role="img" aria-label="Престол — загрузка">${clean(`
<div class="z-lay" style="--z:1.05">${L(back)}<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="zt" gradientUnits="userSpaceOnUse" cx="0" cy="-70" r="80"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient></defs></svg>${petals}<i class="z-rose"></i></div>
<div class="z-lay" style="--z:1.09">${L(hall)}${ban}</div>
<div class="z-lay" style="--z:1.12">${L(throne)}<div class="z-cr">${crown}</div><div class="z-hit"><u></u><s></s>${DUST}</div>${fire(0)}${fire(1)}</div>
<div class="z-lay" style="--z:1.17">${L(guards)}</div>
<div class="z-beam">${beams}</div><i class="z-dark"></i><i class="z-vig"></i>`)}
<div class="z-txt"><h1 class="z-h1" aria-label="Престол">${[...'Престол'].map((c, i) => `<span style="--n:${i}">${c}</span>`).join('')}</h1><div class="z-cap">${STEPS.map(([a, b, t]) => `<span style="--d:${a}s;--l:${(b - a).toFixed(2)}s">${t}</span>`).join('')}</div><div class="spl-foot"><div class="spl-bar"><i></i></div><div class="spl-tap">Коснитесь, чтобы начать</div></div></div></div>
<script>(${control.toString()})(${JSON.stringify(cfg)});</script>
`;
if (/<\/script/i.test(html.replace(/<\/script>\n$/, ''))) throw new Error('заставка: «</script» внутри фрагмента');

if (require.main === module) process.stdout.write(html);
module.exports = { html, T };
