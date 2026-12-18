// Сцены заставки (17.12.2026): шесть сцен из мира игры, у каждой — маленькая история из четырёх «тактов» под четыре подписи
// (0–3,75 с, 3,75–7,5, 7,5–11,25, 11,25–15). Общие у всех — рамка, «Таверна двенадцати фракций», название (5,6 с), полоса загрузки,
// «Коснитесь, чтобы начать» (src/splash.js).
// Правила:
//   • анимируются только transform и opacity — их ведёт видеокарта (у элементов внутри SVG анимаций нет: двигаются обёртки-div);
//   • базовый стиль элемента = конечное состояние: при «уменьшении движения» анимации выключены, и сцена стоит готовой;
//   • координаты — в единицах u (сотая высоты окна сцены): x — от середины экрана, y — от верха окна; ширина окна сцены —
//     от 120u (iPhone стоя) до 175u, поэтому главное — в пределах ±58u, а небо, море и земля — «полосами» на весь экран.
// Карточки — настоящие, из кода игры (H.card), портреты — H.hero.
'use strict';
module.exports = function (H) {
  const at = (x, y, w, h) => `left:calc(50% + var(--u)*${x});top:calc(var(--u)*${y});width:calc(var(--u)*${w});height:calc(var(--u)*${h})`;
  // полосы на всю ширину экрана: от верха экрана до y, от y до низа экрана, между y0 и y1
  const W = 'left:calc(50% - 100vw);width:200vw';
  const up = (y) => `${W};top:calc(var(--u) * ${y} - 200vh);height:200vh`;
  const down = (y) => `${W};top:calc(var(--u) * ${y});height:200vh`;
  const mid = (y0, y1) => `${W};top:calc(var(--u) * ${y0});height:calc(var(--u) * ${y1 - y0})`;
  const sv = (vb, body, par) => `<svg viewBox="${vb}" preserveAspectRatio="${par || 'none'}" aria-hidden="true">${body}</svg>`;
  const svgURL = (vb, body) => `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}' preserveAspectRatio='none'>${body.replace(/"/g, "'")}</svg>`.replace(/[%#<>]/g, (c) => encodeURIComponent(c))}")`;
  const f = (x) => +x.toFixed(2);
  // псевдослучайные, но одинаковые при каждой сборке числа
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // звёзды: n штук в прямоугольнике (x0..x1, y0..y1); skip(x, y) — где звёзд быть не должно (тучи, горы)
  const stars = (cls, n, x0, x1, y0, y1, t0, skip) => Array.from({ length: n }, () => {
    let x, y, k = 0;
    do { x = f(x0 + rnd() * (x1 - x0)); y = f(y0 + rnd() * (y1 - y0)); } while (skip && skip(x, y) && ++k < 60);
    const s = f(0.5 + rnd() * 0.7);
    return `<i class="a sx ${cls}" style="--x:${x};--y:${y};--s:${s};--d:${f((t0 || 0) + rnd() * 3)}s;--t:${f(2 + rnd() * 2.5)}s"></i>`;
  }).join('');
  // вспышка: кольцо и восемь лучей
  const burst = (x, y, d, t, col) => `<div class="a burst" style="${at(x - d / 2, y - d / 2, d, d)};--d:${t}s;--c:${col || '#FFE9A6'}"><b></b>${
    Array.from({ length: 8 }, (_, i) => `<i style="--r:${i * 45 + 22}deg"></i>`).join('')}</div>`;
  // всплывающее число урона
  const dmg = (x, y, txt, t) => `<div class="a dmg" style="${at(x - 8, y - 4, 16, 8)};--d:${t}s">${txt}</div>`;
  const flame = (cls, x, y, w, h, t) => `<div class="a ${cls}" style="${at(x - w / 2, y - h, w, h)};--d:${t}s"><div class="halo"></div><div class="fl"></div></div>`;
  const cardAt = (cls, id, o, x, y, cw) => `<div class="a ${cls}" style="${at(x, y, cw, cw * 1.28)};--cw:calc(var(--u) * ${cw})">`;

  // ───────────── 1. Таверна: вывеска, свечи, витрина, монета, найм, обновление, золотое ─────────────
  const s1 = (() => {
    const CW = 21, Y = 65.5 - CW * 1.28, X = [-36, -10.5, 15];
    const shop = (id, i, t, out) => `${cardAt('s1-in', id, null, X[i], Y, CW).replace('style="', `style="--d:${t}s;`)}${out ? `<div class="s1-out" style="--d:${out}s">` : '<div>'}<div class="cq">${H.card(id)}</div></div></div>`;
    const win = sv('0 0 26 34', '<defs><linearGradient id="sp1w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E1638"/><stop offset="1" stop-color="#2B3F78"/></linearGradient></defs>'
      + '<path d="M1 34V13a12 12 0 0 1 24 0v21z" fill="#2A160A"/><path d="M3.5 33V13.4a9.5 9.5 0 0 1 19 0V33z" fill="url(#sp1w)"/>'
      + '<path d="M17.6 6.6a4 4 0 1 0 1.4 6.8 3.3 3.3 0 1 1-1.4-6.8z" fill="#FBEFC6"/>'
      + '<circle cx="7.5" cy="10" r=".45" fill="#fff"/><circle cx="10" cy="22" r=".35" fill="#fff"/><circle cx="19.5" cy="25" r=".4" fill="#fff"/><circle cx="6.5" cy="27" r=".3" fill="#fff"/>'
      + '<path d="M13 4v29M3.5 19.5h19" stroke="#2A160A" stroke-width="1.5"/><rect x="0" y="32.4" width="26" height="1.8" rx=".6" fill="#6B3F1C"/>');
    const shelf = sv('0 0 30 24', '<rect x="0" y="20" width="30" height="1.8" rx=".5" fill="#6B3F1C"/><path d="M2 21.8l1 2M28 21.8l-1 2" stroke="#4A2A12" stroke-width="1"/>'
      + '<path d="M4 20c-2-1-2.6-4-1.8-7 .5-1.6 1-2.6 1-3.8h3.6c0 1.2.5 2.2 1 3.8.8 3 .2 6-1.8 7z" fill="#A0522D"/><path d="M4 9.2h3.6" stroke="#5A2E14" stroke-width="1.2"/><path d="M3.4 14c1.4.8 3.4.8 4.8 0" stroke="#E8B070" stroke-width=".6" fill="none"/>'
      + '<rect x="11" y="13.5" width="5" height="6.5" rx="1" fill="#C9973A"/><path d="M16 15c2 0 2 3.6 0 3.6" stroke="#C9973A" stroke-width="1" fill="none"/><path d="M11 14.6h5" stroke="#F3D27A" stroke-width=".6"/>'
      + '<path d="M20.5 20v-7.5c0-1.2 1-1.6 1-3v-3h1.6v3c0 1.4 1 1.8 1 3V20z" fill="#2E6B4E"/><path d="M21.3 6.5h2" stroke="#1C3F2E" stroke-width="1"/>'
      + '<circle cx="27" cy="18.2" r="1.9" fill="#B23A3A"/><circle cx="25.2" cy="18.8" r="1.4" fill="#D9564A"/>');
    const coin = sv('0 0 10 10', '<defs><radialGradient id="sp1c" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFF4C2"/><stop offset=".55" stop-color="#F2C24C"/><stop offset="1" stop-color="#9A6410"/></radialGradient></defs>'
      + '<circle cx="5" cy="5" r="4.7" fill="url(#sp1c)" stroke="#7A4E0C" stroke-width=".4"/><circle cx="5" cy="5" r="3.4" fill="none" stroke="#B8821E" stroke-width=".45"/>'
      + '<path d="M5 2.6l.7 1.6 1.7.1-1.3 1.1.4 1.7L5 6.2l-1.5.9.4-1.7-1.3-1.1 1.7-.1z" fill="#FFF0B0"/>');
    const roll = H.glyph('i_roll');
    return {
      name: 'Таверна',
      steps: ['Таверна открывает двери', 'Монета на стойку — существо ваше', 'Обновим витрину?', 'Три одинаковых — и золотое!'],
      base: '#120904',
      bg: 'radial-gradient(120% 90% at 50% 40%, #3B2210 0%, #24140A 55%, #120904 100%)',
      css: `
.s1-wall { ${up(64)}; background: repeating-linear-gradient(90deg, rgba(0,0,0,.24) 0 2px, rgba(255,214,150,.05) 2px 3px, rgba(0,0,0,0) 3px calc(var(--u) * 13)),
  linear-gradient(180deg, #24130A 0%, #3E2412 calc(100% - var(--u) * 30), #5A3418 100%); }
.s1-beam { ${mid(-46, -40)}; background: linear-gradient(180deg, #5E3818, #3A200D); box-shadow: 0 6px 14px rgba(0,0,0,.5); }
.s1-glw { border-radius: 50%; background: radial-gradient(closest-side, rgba(255,170,80,.42), rgba(255,170,80,0)); opacity: 1;
  animation: splFadeIn 1s ease var(--d) both, s1Glow 2.2s ease-in-out calc(var(--d) + 1s) infinite alternate; }
@keyframes s1Glow { to { opacity: .72; transform: scale(.95); } }
.s1-hang { transform-origin: 50% 0; animation: s1Swing 3.8s ease-out .1s both; }
.s1-hang > div { position: absolute; inset: 0; transform-origin: 50% 0; animation: s1Sway 4.4s ease-in-out 3.9s infinite alternate; }
@keyframes s1Swing { 0% { transform: rotate(8deg); } 18% { transform: rotate(-5.5deg); } 36% { transform: rotate(3.4deg); } 54% { transform: rotate(-2deg); } 72% { transform: rotate(1deg); } 100% { transform: rotate(0deg); } }
@keyframes s1Sway { from { transform: rotate(-.9deg); } to { transform: rotate(.9deg); } }
.s1-hang svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.s1-board { position: absolute; left: 4%; right: 4%; bottom: 0; height: calc(var(--u) * 14); display: flex; align-items: center; justify-content: center;
  border-radius: calc(var(--u) * 2); background: linear-gradient(180deg, #8A5426 0%, #6A3C18 55%, #4E2A10 100%);
  box-shadow: inset 0 0 0 calc(var(--u) * .6) #3A1E0A, inset 0 0 0 calc(var(--u) * 1) #C9973A, 0 calc(var(--u) * 1.5) calc(var(--u) * 3) rgba(0,0,0,.55);
  font: 600 calc(var(--u) * 6.4)/1 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif; letter-spacing: .14em; text-indent: .14em; color: #F6D782;
  text-shadow: 0 calc(var(--u) * .3) 0 #2A1406; }
.s1-top { ${mid(64, 68.5)}; background: linear-gradient(180deg, #9A6230 0%, #6E4019 60%, #4E2A10 100%); box-shadow: 0 -1px 0 rgba(255,220,160,.35); }
.s1-front { ${down(68.5)}; background: repeating-linear-gradient(90deg, rgba(0,0,0,.28) 0 2px, rgba(0,0,0,0) 2px calc(var(--u) * 18)),
  linear-gradient(180deg, #3A200E 0%, #2A160A calc(var(--u) * 12), #170B04 calc(var(--u) * 40)); box-shadow: inset 0 calc(var(--u) * 5) 0 -1px rgba(0,0,0,.25); }
.s1-in { animation: s1In .8s cubic-bezier(.2,.9,.3,1.12) var(--d) both; }
@keyframes s1In { from { transform: translateX(calc(50vw + var(--u) * 70)) rotate(12deg); } }
.s1-out { opacity: 0; transform: translateY(calc(var(--u) * 30)) rotate(-9deg); animation: s1Out .7s cubic-bezier(.5,0,.8,.5) var(--d) both; }
@keyframes s1Out { from { opacity: 1; transform: none; } 30% { opacity: 1; transform: translateY(calc(var(--u) * -3)) rotate(2deg); } }
#splash .s1-cd .fl { animation: s1Lit .5s cubic-bezier(.2,.9,.3,1.4) var(--d) both, splFlick 1.3s ease-in-out calc(var(--d) + .5s) infinite alternate; }
#splash .s1-cd .halo { animation: splFadeIn .6s ease var(--d) both, splHalo 1.9s ease-in-out calc(var(--d) + .6s) infinite alternate; }
@keyframes s1Lit { from { transform: scale(0); } }
.s1-cd .body { position: absolute; left: -8%; right: -8%; top: 100%; height: calc(var(--u) * 11); border-radius: calc(var(--u) * .6) calc(var(--u) * .6) calc(var(--u) * .3) calc(var(--u) * .3);
  background: linear-gradient(90deg, #CDB78F, #FFF6DC 40%, #E7D4A8 70%, #A68E63); box-shadow: 0 calc(var(--u) * 1) calc(var(--u) * 1.6) rgba(0,0,0,.5); }
.s1-shop .cq, .s1-hire .cq { position: absolute; inset: 0; }
.s1-hire { transform: translateY(calc(var(--u) * -11)) scale(1.14); animation: s1Hire .9s cubic-bezier(.2,.8,.3,1.25) 5.2s both; }
@keyframes s1Hire { from { transform: none; } }
.s1-hire > .bob { position: absolute; inset: 0; animation: splBob 3s ease-in-out 6.2s infinite; }
.s1-hire .gl0 { position: absolute; inset: -45%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,214,110,.7), rgba(255,214,110,0));
  animation: splFadeIn .8s ease 5.3s both, splPulse 2.8s ease-in-out 6.2s infinite; }
.s1-hire .nrm { position: absolute; inset: 0; opacity: 0; animation: s1Gone .6s ease 11.6s both; }
@keyframes s1Gone { from { opacity: 1; } }
.s1-hire .gld { position: absolute; inset: 0; animation: splFadeIn .6s ease 11.6s both; }
.s1-coin { opacity: 0; transform: translateY(calc(var(--u) * -7)) scale(.2); animation: s1Pay .45s ease-in 5.05s both; }
@keyframes s1Pay { from { opacity: 1; transform: none; } }
.s1-coin > div { position: absolute; inset: 0; animation: s1Roll 1s cubic-bezier(.25,.8,.3,1) 3.9s both; }
.s1-coin > div > div { position: absolute; inset: 0; animation: s1Spin 1s cubic-bezier(.25,.8,.3,1) 3.9s both; }
@keyframes s1Roll { from { transform: translateX(calc(-50vw - var(--u) * 12)); } }
@keyframes s1Spin { from { transform: rotate(-1080deg); } }
.s1-rl { color: #F6D782; opacity: 0; animation: s1Rl 1s ease 7.8s both; }
.s1-rl svg { display: block; width: 100%; height: 100%; }
@keyframes s1Rl { 0% { opacity: 0; transform: scale(.4) rotate(-90deg); } 30% { opacity: 1; transform: scale(1.1) rotate(0deg); } 70% { opacity: 1; transform: scale(1) rotate(180deg); } 100% { opacity: 0; transform: scale(.8) rotate(300deg); } }`,
      html: `<div class="a s1-wall"></div>
<div class="a" style="${at(-57, 3, 26, 34)}">${win}</div>
<div class="a" style="${at(29, 9, 30, 24)}">${shelf}</div>
<div class="a s1-glw" style="${at(-80, 22, 56, 56)};--d:.6s"></div><div class="a s1-glw" style="${at(19, 22, 56, 56)};--d:1s"></div>
<div class="a s1-beam"></div>
<div class="a s1-hang" style="${at(-21, -42, 42, 58)}"><div>${sv('0 0 42 58', '<path d="M8 0V45M34 0V45" stroke="#2A1A0E" stroke-width=".9" stroke-dasharray="1.6 .7"/><circle cx="8" cy="45" r=".9" fill="#C9973A"/><circle cx="34" cy="45" r=".9" fill="#C9973A"/>')}<div class="s1-board">Таверна</div></div></div>
<div class="a s1-top"></div>
${shop('jp_kitsune', 0, 1.2, 8.0)}${shop('gr_pegasus', 2, 1.8, 8.15)}
${shop('eg_sphinx', 0, 8.45)}${shop('no_valkyrie', 2, 8.75)}
<div class="a s1-in" style="${at(X[1], Y, CW, CW * 1.28)};--cw:calc(var(--u) * ${CW});--d:1.5s"><div class="a s1-hire" style="inset:0"><div class="bob"><div class="gl0"></div>
<div class="nrm"><div class="cq">${H.card('sl_firebird')}</div></div><div class="gld"><div class="cq">${H.card('sl_firebird', { g: 1 })}</div></div></div></div></div>
<div class="a s1-front"></div>
${flame('s1-cd', -51.5, 55, 3.4, 5.6, 0.6).replace('<div class="fl"></div>', '<div class="fl"></div><div class="body"></div>')}
${flame('s1-cd', 47.5, 55, 3.4, 5.6, 1.0).replace('<div class="fl"></div>', '<div class="fl"></div><div class="body"></div>')}
<div class="a s1-coin" style="${at(-4, 61.5, 8, 8)}"><div><div>${coin}</div></div></div>
${burst(0, 65.5, 18, 4.85)}
<div class="a s1-rl" style="${at(-5, 26, 10, 10)}">${roll}</div>
${burst(0, Y + CW * 0.64 - 11, 46, 11.6)}`,
    };
  })();

  // ───────────── 2. Бой: столы сходятся, Щит держит удар, ответ насмерть, Возрождение, удар по герою ─────────────
  const s2 = (() => {
    const CW = 21, H1 = CW * 1.28, YE = 21, YY = 57.5, X = [-36, -10.5, 15];
    const cx = (i) => X[i] + CW / 2;
    // карточка: обёртки — вход, смерть/возрождение, выпад; o.top — соперник
    const unit = (id, i, top, d, extra, o) => `<div class="a s2-in${top ? ' top' : ''}" style="${at(X[i], top ? YE : YY, CW, H1)};--cw:calc(var(--u) * ${CW});--d:${d}s">`
      + `<div class="a ${extra.die || ''}" style="inset:0;--d:${extra.dieT || 0}s"><div class="a ${extra.lunge || ''}" style="inset:0;--d:${extra.lungeT || 0}s"><div class="a ${extra.shake ? 'shk' : ''}" style="inset:0;--d:${extra.shake || 0}s">`
      + `<div class="cq">${H.card(id, o)}</div>${extra.add || ''}</div></div></div></div>`;
    const shards = Array.from({ length: 7 }, (_, i) => `<i style="--r:${i * 51 + 10}deg"></i>`).join('');
    return {
      name: 'Бой',
      steps: ['Столы сошлись — бой начался', 'Щит держит удар — ответ насмерть', 'Павший встаёт снова: Возрождение', 'Удар по герою!'],
      base: '#090C18',
      bg: 'radial-gradient(120% 90% at 50% 45%, #26335E 0%, #151B33 55%, #090C18 100%)',
      css: `
.s2-st { border-radius: 50%; background: #FFF6D8; box-shadow: 0 0 calc(var(--u) * 1) rgba(255,240,200,.8); animation: splTw var(--t) ease-in-out var(--d) infinite; }
.s2-floor { animation: splFadeIn 1.2s ease .1s both; }
.s2-cone { opacity: .55; background: linear-gradient(180deg, rgba(255,226,160,.28), rgba(255,226,160,0)); clip-path: polygon(42% 0, 58% 0, 100% 100%, 0 100%);
  animation: splFadeIn 1.4s ease .2s both, s2Cone 5s ease-in-out 1.6s infinite alternate; }
@keyframes s2Cone { to { opacity: .35; } }
.s2-hero { animation: s2Hero .8s cubic-bezier(.2,.9,.3,1.2) .2s both; }
@keyframes s2Hero { from { opacity: 0; transform: scale(.4); } }
.s2-hero .pt { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; box-shadow: 0 0 0 calc(var(--u) * .7) #E8C374, 0 0 0 calc(var(--u) * 1.2) #3A271B, 0 calc(var(--u) * 1) calc(var(--u) * 3) rgba(0,0,0,.6); }
.s2-hero .pt svg { width: 100%; height: 100%; display: block; }
.s2-hero .shk { position: absolute; inset: 0; }
.s2-hero .red { position: absolute; inset: 0; border-radius: 50%; background: rgba(230,60,50,.65); opacity: 0; animation: s2Red .7s ease 11.75s both; }
@keyframes s2Red { 20% { opacity: 1; } }
.s2-hp { position: absolute; left: 50%; bottom: calc(var(--u) * -3); width: calc(var(--u) * 9); height: calc(var(--u) * 5); margin-left: calc(var(--u) * -4.5); border-radius: calc(var(--u) * 2.5);
  background: #A8352F; box-shadow: 0 0 0 calc(var(--u) * .4) rgba(255,255,255,.85), 0 calc(var(--u) * .5) calc(var(--u) * 1) rgba(0,0,0,.5); }
.s2-hp b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font: 800 calc(var(--u) * 3.4)/1 -apple-system, system-ui, sans-serif; color: #fff; }
.s2-hp b:first-child { opacity: 0; animation: s1Gone .3s ease 11.8s both; }
.s2-hp b:last-child { animation: splFadeIn .3s ease 11.8s both; }
.s2-in { animation: s2InB .75s cubic-bezier(.2,.9,.3,1.1) var(--d) both; }
.s2-in.top { animation-name: s2InT; }
@keyframes s2InB { from { transform: translateY(calc(50vh + var(--u) * 40)); } }
@keyframes s2InT { from { transform: translateY(calc(-50vh - var(--u) * 40)); } }
.s2-dn { animation: s2Dn .7s ease-in-out var(--d) both; }
@keyframes s2Dn { 40% { transform: translateY(calc(var(--u) * 29)) scale(1.06); } 52% { transform: translateY(calc(var(--u) * 26)); } }
.s2-upa { animation: s2Up .7s ease-in-out var(--d) both; }
@keyframes s2Up { 40% { transform: translateY(calc(var(--u) * -29)) scale(1.06); } 52% { transform: translateY(calc(var(--u) * -26)); } }
.s2-cast { animation: s2Cast .7s ease-in-out var(--d) both; }
@keyframes s2Cast { 40% { transform: translateY(calc(var(--u) * -4)) scale(1.06); } }
.shk { animation: s2Shake .45s ease-in-out var(--d) both; }
@keyframes s2Shake { 15% { transform: translateX(calc(var(--u) * -1.4)) rotate(-2deg); } 35% { transform: translateX(calc(var(--u) * 1.2)) rotate(1.6deg); } 55% { transform: translateX(calc(var(--u) * -.8)); } 75% { transform: translateX(calc(var(--u) * .4)); } }
.s2-die { opacity: 0; transform: translateY(calc(var(--u) * 5)) rotate(-10deg) scale(.84); animation: s2Die .65s ease-in var(--d) both; }
@keyframes s2Die { from { opacity: 1; transform: none; } 25% { opacity: 1; } }
.s2-rb { animation: s2Rb 1.6s ease var(--d) both; }
@keyframes s2Rb { 18% { opacity: 0; transform: translateY(calc(var(--u) * 3)) scale(.9); } 50% { opacity: 0; transform: translateY(calc(var(--u) * 3)) scale(.9); } 100% { opacity: 1; transform: none; } }
.s2-aeg { position: absolute; inset: calc(var(--u) * -1.2); border-radius: calc(var(--u) * 3.6); box-shadow: 0 0 0 calc(var(--u) * .7) #FFE07A, 0 0 calc(var(--u) * 3) calc(var(--u) * 1) rgba(255,210,90,.75);
  opacity: 0; transform: scale(1.3); animation: s2Aeg .5s ease-out 4.2s both; }
@keyframes s2Aeg { from { opacity: 1; transform: none; } }
.s2-shd { position: absolute; left: 50%; top: 50%; width: 0; height: 0; }
.s2-shd i { position: absolute; left: calc(var(--u) * -1.2); top: calc(var(--u) * -1.2); width: calc(var(--u) * 2.4); height: calc(var(--u) * 2.4);
  background: linear-gradient(135deg, #FFF4C2, #F2C24C); clip-path: polygon(50% 0, 100% 60%, 30% 100%); opacity: 0;
  transform: rotate(var(--r)) translateY(calc(var(--u) * -22)) rotate(200deg); animation: s2Shd .7s ease-out 4.2s both; }
@keyframes s2Shd { from { opacity: 1; transform: rotate(var(--r)) translateY(calc(var(--u) * -6)) rotate(0deg); } 60% { opacity: 1; } }
.s2-col { opacity: 0; border-radius: calc(var(--u) * 4); background: linear-gradient(0deg, rgba(255,240,180,.9), rgba(160,255,200,.55) 55%, rgba(160,255,200,0));
  transform-origin: 50% 100%; animation: s2Col 1.3s ease-out 8.65s both; }
@keyframes s2Col { from { opacity: 0; transform: scaleY(0); } 30% { opacity: 1; transform: none; } }
.s2-ring { border-radius: 50%; box-shadow: 0 0 0 calc(var(--u) * .6) rgba(170,255,200,.9), 0 0 calc(var(--u) * 3) rgba(170,255,200,.7); opacity: 0; transform: scale(1.6);
  animation: s2Ring .9s ease-out 9.4s both; }
@keyframes s2Ring { from { opacity: 1; transform: scale(.4); } }
.s2-beam { opacity: 0; border-radius: calc(var(--u) * 2); background: linear-gradient(0deg, rgba(255,214,110,.2), #FFF4C2 40%, #FFFFFF);
  box-shadow: 0 0 calc(var(--u) * 3) calc(var(--u) * 1) rgba(255,214,110,.7); transform-origin: 50% 100%; animation: s2Beam 1s ease-out 11.45s both; }
@keyframes s2Beam { from { opacity: 1; transform: scaleY(0); } 32% { opacity: 1; transform: none; } }`,
      html: `${stars('s2-st', 34, -210, 210, -60, 16)}
<div class="a s2-floor" style="${at(-64, 14, 128, 88)}">${sv('0 0 128 88', '<defs><radialGradient id="sp2f" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2E3D72" stop-opacity=".55"/><stop offset="1" stop-color="#2E3D72" stop-opacity="0"/></radialGradient></defs>'
        + '<ellipse cx="64" cy="44" rx="63" ry="43" fill="url(#sp2f)"/><ellipse cx="64" cy="44" rx="60" ry="40" fill="none" stroke="#D9AD55" stroke-opacity=".32" stroke-width=".5"/>'
        + '<ellipse cx="64" cy="44" rx="56" ry="36.5" fill="none" stroke="#D9AD55" stroke-opacity=".18" stroke-width=".35" stroke-dasharray="1.5 1.5"/><path d="M6 44h116" stroke="#D9AD55" stroke-opacity=".22" stroke-width=".4" stroke-dasharray="2 1.6"/>')}</div>
<div class="a s2-cone" style="${at(-70, -30, 70, 118)}"></div><div class="a s2-cone" style="${at(0, -30, 70, 118)}"></div>
<div class="a s2-hero" style="${at(-9, 0, 18, 18)}"><div class="shk" style="--d:11.75s"><div class="pt" style="background:${H.sceneBg('no')} center / cover">${H.hero('odin')}</div><div class="red"></div>
<div class="s2-hp"><b>30</b><b>25</b></div></div></div>
${unit('no_ratatosk', 0, true, 0.3, { die: 's2-die', dieT: 5.62, lunge: 's2-dn', lungeT: 3.9 })}
${unit('no_fenrir', 1, true, 0.45, {})}
${unit('jp_raiju', 2, true, 0.6, { lunge: 's2-dn', lungeT: 7.8 })}
${unit('gr_hoplite', 0, false, 0.75, { lunge: 's2-upa', lungeT: 5.3, shake: 4.2, add: `<div class="s2-aeg"></div><div class="s2-shd">${shards}</div>` }, { kw: { shield: false } })}
${unit('az_jaguar', 1, false, 0.9, { lunge: 's2-cast', lungeT: 11.3 })}
${unit('eg_scarab', 2, false, 1.05, { die: 's2-rb', dieT: 8.1 })}
${burst(cx(0), YY + 3, 20, 4.2, '#FFE07A')}${burst(cx(0), YE + H1 - 4, 22, 5.58, '#FFB08A')}${dmg(cx(0), YE + 6, '−2', 5.6)}
${burst(cx(2), YY + 4, 22, 8.08, '#FFB08A')}${dmg(cx(2), YY + 2, '−6', 8.1)}
<div class="a s2-col" style="${at(cx(2) - 5, YY - 26, 10, H1 + 26)}"></div><div class="a s2-ring" style="${at(cx(2) - 14, YY + H1 / 2 - 14, 28, 28)}"></div>
<div class="a s2-beam" style="${at(-1.3, 9, 2.6, YY - 9)}"></div>
${burst(0, 9, 30, 11.75, '#FFE9A6')}${dmg(0, 22, '−5', 11.8)}`,
    };
  })();

  // ───────────── 3. Замок: закат над морем, тучи над горами, молния зажигает сигнальный огонь у замка, ночь ─────────────
  const s3 = (() => {
    const wave = (c, o) => svgURL('0 0 24 4', `<path d="M0 2.4c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0 4 1.6 6 0" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width=".55"/>`);
    const cloud = (id, c1, c2) => sv('0 0 40 16', `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>`
      + `<path d="M3 15c-3 0-3.6-4.4-.4-5.4C2 6.4 5.4 4.8 8 6.4 9.2 2.6 13.6 1.2 16.6 3.6 19-.4 25.4-.2 27.4 4.4c3-1.4 6.6.6 6.6 4 3.4-.4 6 2 5.4 4.6-.4 1.4-1.6 2-3 2z" fill="url(#${id})"/>`
      + '<path d="M8 6.4c1 .4 1.8 1.2 2.2 2.2M16.6 3.6c.8.8 1.2 1.8 1.2 2.8M27.4 4.4c.6.6.9 1.4.9 2.2" stroke="#C9A6C9" stroke-opacity=".55" stroke-width=".5" fill="none"/>', 'xMidYMid meet');
    return {
      name: 'Замок',
      steps: ['Солнце садится над морем', 'Над горами сгущаются тучи', 'Молния зажигает сигнальный огонь', 'Замок ждёт своих героев'],
      base: '#0A1030',
      bg: '#0A1030',
      css: `
.s3-sky { ${up(64)}; background: linear-gradient(180deg, #121535 0%, #2A2A62 calc(100% - var(--u) * 70), #7B4A86 calc(100% - var(--u) * 42), #D9667A calc(100% - var(--u) * 24), #F59A5F calc(100% - var(--u) * 10), #FBCD7E 100%); }
.s3-sun { transform: translateY(calc(var(--u) * 9)); animation: s3Sink 15s linear both; }
@keyframes s3Sink { from { transform: none; } }
.s3-sun .g { position: absolute; inset: -110%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,200,120,.55), rgba(255,170,100,0)); }
.s3-sun .d { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 50% 45%, #FFF8DA 0%, #FFE08A 45%, #FF9E4E 100%); box-shadow: 0 0 calc(var(--u) * 4) rgba(255,190,110,.8); }
.s3-cl1 { animation: s3C1 1.9s cubic-bezier(.2,.8,.3,1) 3.8s both; }
.s3-cl2 { animation: s3C2 1.9s cubic-bezier(.2,.8,.3,1) 4.1s both; }
.s3-cl3 { animation: s3C3 1.9s cubic-bezier(.2,.8,.3,1) 4.4s both; }
@keyframes s3C1 { from { opacity: 0; transform: translateX(calc(-50vw - var(--u) * 20)); } }
@keyframes s3C2 { from { opacity: 0; transform: translateY(calc(var(--u) * -24)); } }
@keyframes s3C3 { from { opacity: 0; transform: translateX(calc(50vw + var(--u) * 30)); } }
.s3-rum { opacity: 0; border-radius: 50%; background: radial-gradient(closest-side, rgba(235,225,255,.75), rgba(200,180,255,0)); animation: s3Rum 3.2s linear 5.2s both; }
@keyframes s3Rum { 0%, 9%, 16%, 42%, 48%, 76%, 82%, 100% { opacity: 0; } 5%, 45%, 79% { opacity: .9; } }
.s3-sea { ${down(64)}; background: linear-gradient(180deg, #4A3F7E 0%, #27306A calc(var(--u) * 8), #141D48 calc(var(--u) * 22), #0A1030 calc(var(--u) * 42)); }
.s3-hz { ${mid(63.4, 64.6)}; background: linear-gradient(90deg, rgba(255,207,138,0), rgba(255,207,138,.75) 40%, rgba(255,207,138,.75) 60%, rgba(255,207,138,0)); }
.s3-ref { animation: s3Shim 2.4s ease-in-out infinite alternate; }
@keyframes s3Shim { from { opacity: .55; transform: scaleX(.9); } to { opacity: 1; transform: scaleX(1.06); } }
.s3-w { left: calc(50% - 100vw - var(--u) * 24); width: calc(200vw + var(--u) * 48); background-size: calc(var(--u) * 24) 100%; background-repeat: repeat-x; animation: s3Wave 7s linear infinite; }
.s3-w.b { animation-duration: 11s; animation-direction: reverse; }
@keyframes s3Wave { to { transform: translateX(calc(var(--u) * 24)); } }
.s3-bolt { opacity: 0; animation: s3Bolt .55s linear 8s both; }
@keyframes s3Bolt { 0% { opacity: 0; } 6% { opacity: 1; } 18% { opacity: .15; } 28% { opacity: 1; } 46% { opacity: .3; } 60% { opacity: 1; } 100% { opacity: 0; } }
.s3-flash { left: calc(50% - 100vw); width: 200vw; top: -150vh; height: 300vh; background: #F4F0FF; opacity: 0; animation: s3Flash .7s ease-out 8.02s both; }
@keyframes s3Flash { 0% { opacity: 0; } 10% { opacity: .5; } 30% { opacity: .08; } 40% { opacity: .32; } 100% { opacity: 0; } }
.s3-fire { animation: s3Ign .4s cubic-bezier(.2,.9,.3,1.4) 8.2s both; transform-origin: 50% 100%; }
@keyframes s3Ign { from { opacity: 0; transform: scale(0); } }
.s3-lit { animation: splFadeIn 1s ease 8.6s both; }
.s3-tg { border-radius: 50%; background: radial-gradient(closest-side, rgba(255,160,70,.5), rgba(255,160,70,0)); animation: splFadeIn .8s ease 8.2s both, splPulse 2.4s ease-in-out 9s infinite; }
.s3-night { ${up(64)}; background: linear-gradient(180deg, rgba(6,8,30,.82) 0%, rgba(6,8,30,.6) calc(100% - var(--u) * 40), rgba(6,8,30,.15) 100%); animation: splFadeIn 2.6s ease 11.2s both; }
.s3-nsea { ${down(64)}; background: rgba(4,6,22,.45); animation: splFadeIn 2.6s ease 11.2s both; }
.s3-st { border-radius: 50%; background: #FFF6D8; box-shadow: 0 0 calc(var(--u) * 1) rgba(255,240,200,.8); animation: splFadeIn 1.5s ease calc(11.8s + var(--d) * .4) both, splTw var(--t) ease-in-out calc(13s + var(--d)) infinite; }
.s3-gull { transform: translateX(calc(50vw + var(--u) * 14)); animation: s3Gull var(--t) linear var(--d) both; }
@keyframes s3Gull { from { transform: translateX(calc(-50vw - var(--u) * 14)); } }
.s3-gull svg { animation: s3Flap 1.4s ease-in-out infinite alternate; transform-origin: 50% 60%; }
@keyframes s3Flap { to { transform: scaleY(.55) translateY(calc(var(--u) * .5)); } }`,
      html: `<div class="a s3-sky"></div>
<div class="a s3-sun" style="${at(8, 40, 20, 20)}"><div class="g"></div><div class="d"></div></div>
<div class="a" style="${at(-244, 14, 254, 50)}">${sv('0 0 254 50', '<defs><linearGradient id="sp3m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2B2457"/><stop offset=".6" stop-color="#3C3170"/><stop offset="1" stop-color="#6A4A86"/></linearGradient></defs>'
        + '<path d="M0 50V40l22-3 18 2 24-5 20 3 20-6 18 1 18-4 14-5 12 4 8-3 10 5V50z" fill="#4A3D78" opacity=".75"/>'
        + '<path d="M118 50L156 34l10 4 14-18 10-8 8-8 8 7 8 7 10 10 12 8 18 8V50z" fill="url(#sp3m)"/>'
        + '<path d="M190 12l8-8 8 7-3 2-3-3-3 4-3-3-3 3z" fill="#EADFF5"/><path d="M198 4l8 7-3 2-3-3z" fill="#F7C9CF"/>'
        + '<path d="M198 4l8 7 8 7 10 10 12 8 18 8V50H212z" fill="#C2708A" opacity=".28"/>')}</div>
<div class="a s3-rum" style="${at(-70, -8, 56, 36)}"></div>
<div class="a s3-cl2" style="${at(-62, -6, 40, 16)}">${cloud('sp3a', '#5A4A7A', '#2A2244')}</div>
<div class="a s3-cl1" style="${at(-84, 4, 40, 16)}">${cloud('sp3b', '#4E406E', '#231C3A')}</div>
<div class="a s3-cl3" style="${at(-40, 7, 36, 14.4)}">${cloud('sp3c', '#55457A', '#261F40')}</div>
<div class="a s3-sea"></div><div class="a s3-hz"></div>
<div class="a s3-ref" style="${at(9, 64.6, 18, 22)}">${sv('0 0 18 22', '<g stroke="#FFD08A" stroke-linecap="round"><path d="M5 1h8" stroke-width="1"/><path d="M3 4h12" stroke-width=".9" opacity=".9"/><path d="M6 7h6" stroke-width=".8" opacity=".8"/><path d="M2 10h9M12 10h3" stroke-width=".7" opacity=".7"/><path d="M5 13.5h7" stroke-width=".6" opacity=".55"/><path d="M3 17h4M9 17h5" stroke-width=".5" opacity=".45"/><path d="M6 20.5h5" stroke-width=".45" opacity=".35"/></g>')}</div>
<div class="a s3-w" style="top:calc(var(--u) * 69);height:calc(var(--u) * 4);background-image:${wave('#8C9AE0', 0.55)}"></div>
<div class="a s3-w b" style="top:calc(var(--u) * 78);height:calc(var(--u) * 5);background-image:${wave('#6F80C8', 0.45)}"></div>
<div class="a s3-w" style="top:calc(var(--u) * 90);height:calc(var(--u) * 6);background-image:${wave('#5568B0', 0.4)}"></div>
<div class="a s3-tg" style="${at(12, 20, 54, 46)}"></div>
<div class="a" style="${at(19, 49, 230, 66)}">${sv('0 0 230 66', '<defs><linearGradient id="sp3r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B87080"/><stop offset=".28" stop-color="#7A4462"/><stop offset=".8" stop-color="#2A1834"/></linearGradient></defs>'
        + '<path d="M1 66L0 52 3 40 1 30 4 18 2 9 7 4 9 2.6h36l14 1.4 22-.8 29 .8 30-.6 40 .8 50-.4V66z" fill="url(#sp3r)"/><path d="M7 4L9 2.6h36l14 1.4 22-.8 29 .8 30-.6 40 .8 50-.4" stroke="#F2B89A" stroke-width=".7" fill="none" opacity=".8"/>'
        + '<path d="M4 18l6 3M1 30l7 2M3 40l6 1" stroke="#2A1834" stroke-width=".6" opacity=".6"/>')}</div>
<div class="a" style="${at(28, 28, 32, 24)}">${sv('0 0 32 24', '<path d="M3 24V12.6h26V24z" fill="#D9BFA8"/>'
        + '<g fill="#D9BFA8"><rect x="7.4" y="11" width="1.6" height="1.8"/><rect x="10.2" y="11" width="1.6" height="1.8"/><rect x="20.2" y="11" width="1.6" height="1.8"/><rect x="23" y="11" width="1.6" height="1.8"/></g>'
        + '<path d="M0 24V8h7v16zM25 24V8h7v16z" fill="#E9D2BC"/><g fill="#E9D2BC"><rect x="0" y="6.4" width="1.8" height="1.8"/><rect x="2.6" y="6.4" width="1.8" height="1.8"/><rect x="5.2" y="6.4" width="1.8" height="1.8"/><rect x="25" y="6.4" width="1.8" height="1.8"/><rect x="27.6" y="6.4" width="1.8" height="1.8"/><rect x="30.2" y="6.4" width="1.8" height="1.8"/></g>'
        + '<path d="M12 24V5h8v19z" fill="#F2DEC6"/><g fill="#F2DEC6"><rect x="12" y="3.4" width="1.7" height="1.8"/><rect x="14.1" y="3.4" width="1.7" height="1.8"/><rect x="16.2" y="3.4" width="1.7" height="1.8"/><rect x="18.3" y="3.4" width="1.7" height="1.8"/></g>'
        + '<g fill="#C9A090" opacity=".55"><rect x="5.6" y="8" width="1.4" height="16"/><rect x="30.6" y="8" width="1.4" height="16"/><rect x="18.6" y="5" width="1.4" height="19"/></g>'
        + '<path d="M16 3.4V.3" stroke="#6B4220" stroke-width=".4"/><path d="M16 .3h4l-1.2 1 1.2 1h-4z" fill="#C0392B"/><path d="M13.6 24v-4a2.4 2.4 0 0 1 4.8 0v4z" fill="#4A2A3A"/>'
        + '<g fill="#3A2238"><rect x="2.8" y="11" width="1.2" height="2.4" rx=".6"/><rect x="28" y="11" width="1.2" height="2.4" rx=".6"/><rect x="15.4" y="9" width="1.2" height="2.6" rx=".6"/><rect x="8.4" y="16" width="1.2" height="2.2" rx=".6"/><rect x="22.4" y="16" width="1.2" height="2.2" rx=".6"/></g>')}</div>
<div class="a s3-lit" style="${at(28, 28, 32, 24)}">${sv('0 0 32 24', '<g fill="#FFC86A"><rect x="2.8" y="11" width="1.2" height="2.4" rx=".6"/><rect x="28" y="11" width="1.2" height="2.4" rx=".6"/><rect x="15.4" y="9" width="1.2" height="2.6" rx=".6"/><rect x="8.4" y="16" width="1.2" height="2.2" rx=".6"/><rect x="22.4" y="16" width="1.2" height="2.2" rx=".6"/></g>')}</div>
<div class="a" style="${at(20.5, 43, 6, 9)}">${sv('0 0 6 9', '<path d="M3 3v6M3 3.4L.8 9M3 3.4L5.2 9" stroke="#8A5A2B" stroke-width=".55"/><path d="M.4 1.4h5.2L4.6 3.6H1.4z" fill="#B8823A" stroke="#6B4220" stroke-width=".3"/>')}</div>
${flame('s3-fire', 23.5, 44.6, 3.6, 6, 8.2)}
<div class="a s3-bolt" style="${at(-40, 8, 64, 36)}">${sv('0 0 64 36', '<path d="M2 1L10 7 7 9 18 14 15 16 28 20 25 22 40 26 37 28 52 31 49 32 63.5 35" fill="none" stroke="#C8CCFF" stroke-opacity=".5" stroke-width="2.4" stroke-linejoin="round"/><path d="M2 1L10 7 7 9 18 14 15 16 28 20 25 22 40 26 37 28 52 31 49 32 63.5 35" fill="none" stroke="#FFFFFF" stroke-width=".8" stroke-linejoin="round"/>')}</div>
<div class="a s3-night"></div><div class="a s3-nsea"></div>
${stars('s3-st', 30, -210, 210, -60, 12, 0, (x, y) => x > -92 && x < 2 && y > -10)}
<div class="a s3-gull" style="${at(-30, 18, 6, 2.4)};--d:.4s;--t:14s">${sv('0 0 10 4', '<path d="M0 1.6C2 .2 4 .6 5 2.8 6-.4 8 .2 10 1.6" fill="none" stroke="#2A1F3A" stroke-width=".7" stroke-linecap="round"/>')}</div>
<div class="a s3-gull" style="${at(-18, 24, 4.4, 1.8)};--d:1.6s;--t:16s">${sv('0 0 10 4', '<path d="M0 1.6C2 .2 4 .6 5 2.8 6-.4 8 .2 10 1.6" fill="none" stroke="#2A1F3A" stroke-width=".8" stroke-linecap="round"/>')}</div>
<div class="a s3-flash"></div>`,
    };
  })();

  // ───────────── 4. Север: сияние над фьордом, драккар входит в гавань, руны пробуждаются, ворон на камне ─────────────
  const s4 = (() => {
    const ribbon = (id, c, o, d) => sv('0 0 220 40', `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".35" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`
      + `<filter id="${id}f" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="1.4"/></filter></defs><path d="${d}" fill="url(#${id}g)" filter="url(#${id}f)"/>`);
    const RUNES = ['M3 1v8M3 1.6l4 1.8M3 4.2l4 1.8', 'M5 1v8M5 4L2 1M5 4l3-3', 'M5 1v8M5 1L2 4M5 1l3 3', 'M5 1l3 3-3 3-3-3zM5 7L2 9.6M5 7l3 2.6'];
    const runes = RUNES.map((d, i) => `<div class="a s4-rn" style="${at(32.6, 41.5 + i * 5, 5.6, 5.6)};--d:${f(7.8 + i * 0.35)}s">${sv('0 0 10 10', `<path d="${d}" fill="none" stroke="#9FF6FF" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`)}</div>`).join('');
    return {
      name: 'Север',
      steps: ['Над фьордом разгорается сияние', 'Драккар входит в гавань', 'Руны пробуждаются', 'Ворон приносит весть'],
      base: '#050D18',
      bg: '#050D18',
      css: `
.s4-sky { ${up(62)}; background: linear-gradient(180deg, #02060F 0%, #071331 calc(100% - var(--u) * 60), #0D2747 calc(100% - var(--u) * 25), #18405C 100%); }
.s4-st { border-radius: 50%; background: #F2F8FF; box-shadow: 0 0 calc(var(--u) * 1) rgba(220,240,255,.8); animation: splTw var(--t) ease-in-out var(--d) infinite; }
.s4-au { transform-origin: 50% 100%; animation: splFadeIn 2.6s ease var(--d) both;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); mask-image: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); }
.s4-far { left: calc(50% - 100vw - var(--u) * 240); width: calc(200vw + var(--u) * 480); background-size: calc(var(--u) * 240) 100%; background-repeat: repeat-x; background-position: center top; }
.s4-au > div { position: absolute; inset: 0; transform-origin: 50% 100%; animation: s4Au var(--t) ease-in-out var(--d) infinite alternate; }
@keyframes s4Au { from { transform: translateX(calc(var(--u) * -6)) scaleY(.88); opacity: .75; } to { transform: translateX(calc(var(--u) * 6)) scaleY(1.08); opacity: 1; } }
.s4-water { ${down(62)}; background: linear-gradient(180deg, #12324A 0%, #0A1B2C calc(var(--u) * 8), #050D18 calc(var(--u) * 35)); }
.s4-ref { border-radius: 50%; background: radial-gradient(closest-side, rgba(80,255,170,.4), rgba(80,255,170,0)); animation: splFadeIn 2.6s ease .6s both, s4Ref 4s ease-in-out 3s infinite alternate; }
@keyframes s4Ref { to { opacity: .5; transform: scaleX(.85); } }
.s4-ship { animation: s4Sail 3.2s cubic-bezier(.25,.7,.35,1) 3.8s both; }
@keyframes s4Sail { from { transform: translateX(calc(-50vw - var(--u) * 30)); } }
.s4-ship > div { position: absolute; inset: 0; transform-origin: 50% 88%; animation: s4Bob 3.4s ease-in-out infinite alternate; }
@keyframes s4Bob { from { transform: rotate(-1.6deg) translateY(calc(var(--u) * .4)); } to { transform: rotate(1.6deg) translateY(calc(var(--u) * -.4)); } }
.s4-rn { animation: s4Rune .6s ease var(--d) both, s4Glow 2.4s ease-in-out calc(var(--d) + 1s) infinite alternate; }
.s4-rn svg { filter: drop-shadow(0 0 calc(var(--u) * .6) #5FE8FF); }
@keyframes s4Rune { from { opacity: 0; transform: scale(1.6); } }
@keyframes s4Glow { to { opacity: .6; } }
.s4-sg { border-radius: 50%; background: radial-gradient(closest-side, rgba(110,230,255,.45), rgba(110,230,255,0)); animation: splFadeIn 1s ease 9.2s both, splPulse 3s ease-in-out 10.2s infinite; }
.s4-rv { animation: s4Fly 2.6s cubic-bezier(.3,.15,.3,1) 11.3s both; }
@keyframes s4Fly { from { transform: translate(calc(50vw + var(--u) * 20), calc(var(--u) * -48)) scale(1.3); } }
.s4-rv .wg { position: absolute; inset: 0; transform-origin: 41% 50%; animation: s4Flap .3s ease-in-out 11.3s 8 alternate; }
@keyframes s4Flap { to { transform: rotate(-58deg) scaleY(1.1); } }`,
      html: `<div class="a s4-sky"></div>
${stars('s4-st', 40, -210, 210, -70, 40)}
<div class="a s4-au" style="${at(-150, -8, 300, 40)};--d:.2s;--t:8s"><div>${ribbon('sp4a', '#5DFFB0', 0.7, 'M0 34C20 26 34 32 52 24s34-10 50-4 30 8 46 0 30-14 48-10 18 8 24 6V40H0z')}</div></div>
<div class="a s4-au" style="${at(-150, -16, 300, 40)};--d:.8s;--t:10s"><div>${ribbon('sp4b', '#3FD0E0', 0.55, 'M0 30c16-4 30 4 46-2s28-12 46-6 26 10 44 4 30-12 50-8 24 6 34 4V40H0z')}</div></div>
<div class="a s4-au" style="${at(-150, -22, 300, 40)};--d:1.4s;--t:12s"><div>${ribbon('sp4c', '#A070FF', 0.45, 'M0 32c22-8 40 0 60-6s30-8 48-2 34 6 52-2 40-8 60-4V40H0z')}</div></div>
<div class="a s4-far" style="top:calc(var(--u) * 34);height:calc(var(--u) * 28);background-image:${svgURL('0 0 240 28', '<path d="M0 28V18l20-6 18 5 22-9 20 8 26-7 22 6 20-8 24 9 22-5 22 7 12-5 12 5V28z" fill="#1B3452"/><path d="M60 8l6 2.4-4 .4zM106 9l5 2-3.5.4zM150 8l6 3-4 .2z" fill="#9FB8D0" fill-opacity=".6"/>')}"></div>
<div class="a" style="${at(-234, 14, 216, 49)}">${sv('0 0 216 49', '<path d="M0 49V16l24-5 22 4 26-9 22 3 16-5 12-4 14 10 10-3 16 12 12 4 14 10 12 4 16 12z" fill="#0B1A2E"/><path d="M72 6l-9 3.1 3-.3 2.6 1.4 3-1.8 3 1.2 4.4-1.3zM122 0l14 10-5-1-4 3-3-5-4 2zM146 7l16 12-6-2-4 2-3-5z" fill="#D6E4F2" opacity=".9"/><path d="M162 19l12 4 14 10 12 4 16 12" stroke="#3A7A6A" stroke-width=".6" fill="none" opacity=".7"/>')}</div>
<div class="a" style="${at(12, 24, 212, 39)}">${sv('0 0 212 39', '<path d="M0 39l14-10 12-3 14-12 10 3 16-14 12 6 14-4 20 8 24 6 30-4 26 5 20-2V39z" fill="#0D1F35"/><path d="M50 3l16-3-5 4-4-1-4 3zM80 2l12 3-5 1-3-1z" fill="#D6E4F2" opacity=".85"/><path d="M0 39l14-10 12-3 14-12" stroke="#3A7A6A" stroke-width=".6" fill="none" opacity=".7"/>')}</div>
<div class="a s4-water"></div>
<div class="a s4-ref" style="${at(-70, 62, 140, 16)}"></div>
<div class="a" style="${at(20, 57, 64, 9)}">${sv('0 0 64 9', '<path d="M0 9c4-4 8-6 14-6 4-2 10-3 16-1 6-1 14 0 20 2 6 0 10 2 14 5z" fill="#0A1626"/><path d="M14 3c4-2 10-3 16-1" stroke="#2C5468" stroke-width=".5" fill="none"/>')}</div>
<div class="a s4-sg" style="${at(23, 30, 26, 40)}"></div>
<div class="a" style="${at(30.4, 37, 10, 25)}">${sv('0 0 10 25', '<defs><linearGradient id="sp4s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8994A0"/><stop offset="1" stop-color="#454D58"/></linearGradient></defs>'
        + '<path d="M1 25L.6 7.6C.6 3.2 2.8.6 5.2.6S9.6 3 9.6 7.4L9.2 25z" fill="url(#sp4s)" stroke="#2C323A" stroke-width=".4"/><path d="M2 20c1 .6 2 .4 2.6 1.2M7 12c.6.8 1.6.6 1.8 1.4" stroke="#5E7A52" stroke-width=".9" opacity=".7"/>'
        + '<g fill="none" stroke="#2E343C" stroke-width=".55" stroke-linecap="round"><path d="M3.4 5.2v4M3.4 5.5l2 .9M3.4 6.8l2 .9M5.4 10.4v4M5.4 11.9l-1.5-1.5M5.4 11.9l1.5-1.5M5.4 15.2v4M5.4 15.2l-1.5 1.5M5.4 15.2l1.5 1.5M5.4 20.2l1.5 1.5-1.5 1.5-1.5-1.5z"/></g>')}</div>
${runes}
<div class="a s4-ship" style="${at(-36, 35, 42, 30)}"><div>${sv('0 0 42 30', '<defs><pattern id="sp4p" width="5.6" height="20" patternUnits="userSpaceOnUse"><rect width="2.8" height="20" fill="#C0392B"/><rect x="2.8" width="2.8" height="20" fill="#F1E3C8"/></pattern></defs>'
        + '<ellipse cx="21" cy="28.4" rx="17" ry="1.4" fill="#02070E" opacity=".5"/>'
        + '<path d="M21 20.4V2.4" stroke="#3A2210" stroke-width="1"/><path d="M11.6 4h18.8" stroke="#3A2210" stroke-width=".8" stroke-linecap="round"/>'
        + '<path d="M12.4 4.6h17.2c1 5.4.8 10-.4 14.4H12.8c-1.2-4.4-1.4-9-.4-14.4z" fill="url(#sp4p)" stroke="#5A2A16" stroke-width=".4"/><path d="M23 4.6h6.6c1 5.4.8 10-.4 14.4H23z" fill="#000" opacity=".16"/>'
        + '<path d="M3.4 20.6C6.4 25 12 27.4 21 27.4s14.6-2.4 17.6-6.8L36.8 20.2H5.2z" fill="#4A2C16" stroke="#24140A" stroke-width=".4"/><path d="M5.6 22.8c4 3 26.8 3 30.8 0" stroke="#7A4A26" stroke-width=".5" fill="none"/>'
        + '<path d="M36.8 20.4c1.6-3 2.4-7 2-10.6.6-2.4 3-2.6 3.4-.8.3 1.4-.8 2.4-2 2" fill="none" stroke="#4A2C16" stroke-width="1.6" stroke-linecap="round"/><circle cx="41" cy="9.6" r=".35" fill="#F2C24C"/>'
        + '<path d="M5.2 20.4c-1.6-2.6-2.2-6-1.6-8.6.8-1.6 2.6-1.2 2.4.4" fill="none" stroke="#4A2C16" stroke-width="1.5" stroke-linecap="round"/>'
        + '<g stroke="#24140A" stroke-width=".3"><circle cx="8.4" cy="20.6" r="1.5" fill="#D9A63A"/><circle cx="12" cy="20.8" r="1.5" fill="#2F6FB0"/><circle cx="15.6" cy="20.9" r="1.5" fill="#D9A63A"/><circle cx="19.2" cy="21" r="1.5" fill="#2F6FB0"/><circle cx="22.8" cy="21" r="1.5" fill="#D9A63A"/><circle cx="26.4" cy="20.9" r="1.5" fill="#2F6FB0"/><circle cx="30" cy="20.8" r="1.5" fill="#D9A63A"/><circle cx="33.6" cy="20.6" r="1.5" fill="#2F6FB0"/></g>'
        + '<path d="M6 28.6h4M30 28.8h5M15 29.2h3" stroke="#BFE6F2" stroke-width=".4" opacity=".6"/>')}</div></div>
<div class="a s4-rv" style="${at(30, 30.2, 9, 7)}">${sv('0 0 18 14', '<path d="M4 8C4 5.6 7 4.4 10 5c3 .6 5 2 7.6 4.6l-3 .3C12 10.6 8 10.7 5.4 9.7z" fill="#15151F"/><circle cx="4.4" cy="6.4" r="2.2" fill="#15151F"/><path d="M2.4 5.8L0 6.9l2.5.5z" fill="#3A3A44"/><circle cx="3.9" cy="5.9" r=".35" fill="#D8E6FF"/><path d="M8 10v2.6M10.2 10.2v2.4" stroke="#3A3A44" stroke-width=".5"/>', 'xMidYMid meet')}
<div class="wg">${sv('0 0 18 14', '<path d="M7.2 6.6c2-2.4 6-2.2 8.8 1.2-3 .4-6 .4-8.8-.2z" fill="#22222E" stroke="#3A3A4C" stroke-width=".3"/>', 'xMidYMid meet')}</div></div>`,
    };
  })();

  // ───────────── 5. Сумерки: солнце над полями и мельницей → ночь у горы, луна, листопад, блуждающие огни у склепа ─────────────
  const s5 = (() => {
    const leaves = Array.from({ length: 14 }, (_, i) => {
      const x = f(-45 + rnd() * 110), y = f(-14 + rnd() * 26), s = f(1.3 + rnd() * 1.1);
      return `<i class="a s5-pt" style="${at(x, y, s, s * 0.7)};--d:${f(6.8 + i * 0.55)}s;--t:${f(6 + rnd() * 3)}s;--dx:${f(-20 - rnd() * 30)};--rt:${Math.round(240 + rnd() * 360)}deg"></i>`;
    }).join('');
    const WISP = [[-44, 47, -60, -30], [-36, 45, 60, -20], [-40.5, 40.5, 10, -60], [-42, 56, -70, 20], [-34, 57, 70, 30]];
    const wisps = WISP.map(([x, y, fx, fy], i) => `<div class="a s5-ws" style="${at(x - 1.6, y - 2.4, 3.2, 4.8)};--d:${f(11.3 + i * 0.32)}s;--fx:${fx};--fy:${fy}"><div><div class="wh"></div><div class="wf"></div></div></div>`).join('');
    return {
      name: 'Сумерки',
      steps: ['Солнце катится над полями', 'День уходит за холмы', 'Над горой восходит луна', 'Блуждающие огни собираются у склепа'],
      base: '#0B0B22',
      bg: '#0B0B22',
      css: `
.s5-day { position: absolute; inset: 0; opacity: 0; animation: s5Out 1.6s ease 6.8s both; }
@keyframes s5Out { from { opacity: 1; } }
.s5-esky { ${up(66)}; background: linear-gradient(180deg, #3E5AA0 0%, #7F86C0 calc(100% - var(--u) * 62), #EFA56A calc(100% - var(--u) * 24), #FBD78F 100%); }
.s5-dusk { ${up(66)}; background: linear-gradient(180deg, rgba(40,26,90,.7) 0%, rgba(150,60,90,.45) calc(100% - var(--u) * 20), rgba(230,110,70,.3) 100%); animation: splFadeIn 2.2s ease 4.8s both; }
.s5-bx { transform: translateX(calc(var(--u) * 55)); animation: s5X 6.6s linear .2s both; }
@keyframes s5X { from { transform: translateX(calc(var(--u) * -75)); } }
.s5-by { position: absolute; inset: 0; transform: translateY(calc(var(--u) * 56)); animation: s5Y 6.6s linear .2s both; }
@keyframes s5Y { 0% { transform: translateY(calc(var(--u) * 42)); animation-timing-function: cubic-bezier(.3,.6,.6,1); } 48% { transform: translateY(0); animation-timing-function: cubic-bezier(.4,0,.7,.4); } 100% { transform: translateY(calc(var(--u) * 56)); } }
.s5-by .g { position: absolute; left: 50%; top: 36%; width: calc(var(--u) * 34); height: calc(var(--u) * 34); margin: calc(var(--u) * -17) 0 0 calc(var(--u) * -17); border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255,226,140,.65), rgba(255,200,110,0)); }
.s5-field { ${down(60)}; background: linear-gradient(180deg, #C9C46E 0%, #A8B25A calc(var(--u) * 8), #7E9448 calc(var(--u) * 20), #4E5A36 calc(var(--u) * 32), #22202A calc(var(--u) * 46)); }
.s5-river { ${mid(70, 75.5)}; background: linear-gradient(180deg, #4E86B8, #2F5F90); box-shadow: 0 -1px 0 rgba(255,240,200,.5); }
.s5-night { position: absolute; inset: 0; animation: splFadeIn 1.6s ease 6.8s both; }
.s5-jsky { ${up(66)}; background: linear-gradient(180deg, #070B24 0%, #151A45 calc(100% - var(--u) * 55), #3B2C64 calc(100% - var(--u) * 22), #6B4570 100%); }
.s5-st { border-radius: 50%; background: #FFF6E8; box-shadow: 0 0 calc(var(--u) * 1) rgba(255,240,220,.8); animation: splTw var(--t) ease-in-out var(--d) infinite; }
.s5-moon { animation: s5Moon 3.2s cubic-bezier(.2,.7,.3,1) 7.4s both; }
@keyframes s5Moon { from { transform: translateY(calc(var(--u) * 48)); } }
.s5-moon .g { position: absolute; inset: -90%; border-radius: 50%; background: radial-gradient(closest-side, rgba(250,240,210,.4), rgba(250,240,210,0)); animation: splPulse 4s ease-in-out 10.6s infinite; }
.s5-moon .d { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 40% 38%, #FFFBEA 0%, #F6EBC6 60%, #E3D29E 100%); box-shadow: 0 0 calc(var(--u) * 3) rgba(255,245,210,.7); }
.s5-ground { ${down(66)}; background: linear-gradient(180deg, #241D44 0%, #14122E calc(var(--u) * 10), #0B0B22 calc(var(--u) * 34)); }
.s5-mist { border-radius: 50%; background: radial-gradient(closest-side, rgba(220,210,255,.2), rgba(220,210,255,0)); animation: s5Mist 9s ease-in-out infinite alternate; }
@keyframes s5Mist { to { transform: translateX(calc(var(--u) * 14)); } }
.s5-br { transform-origin: calc(var(--u) * 72) 30%; animation: s5Sway 6s ease-in-out infinite alternate; }
@keyframes s5Sway { from { transform: rotate(-1.2deg); } to { transform: rotate(1.2deg); } }
.s5-pt { border-radius: 60% 10% 60% 10%; background: linear-gradient(135deg, #F7C06A, #C8562A); opacity: 0; animation: s5Fall var(--t) linear var(--d) infinite; }
@keyframes s5Fall { 0% { opacity: 0; transform: none; } 10% { opacity: .95; } 85% { opacity: .9; } 100% { opacity: 0; transform: translate(calc(var(--u) * var(--dx)), calc(var(--u) * 85)) rotate(var(--rt)); } }
.s5-ws { animation: s5Wisp 2.2s cubic-bezier(.3,.6,.3,1) var(--d) both; }
@keyframes s5Wisp { from { opacity: 0; transform: translate(calc(var(--u) * var(--fx)), calc(var(--u) * var(--fy))) scale(.4); } }
.s5-ws > div { position: absolute; inset: 0; animation: splBob 2.4s ease-in-out var(--d) infinite; }
.s5-ws .wh { position: absolute; inset: -110%; border-radius: 50%; background: radial-gradient(closest-side, rgba(140,220,255,.55), rgba(140,220,255,0)); animation: splHalo 1.6s ease-in-out infinite alternate; }
.s5-ws .wf { position: absolute; inset: 0; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; transform-origin: 50% 90%;
  background: radial-gradient(circle at 50% 70%, #FFFFFF 0%, #CFF4FF 35%, #6FD0FF 65%, rgba(80,170,255,0) 74%); animation: splFlick 1.1s ease-in-out infinite alternate; }`,
      html: `<div class="s5-day"><div class="a s5-esky"></div>
<div class="a s5-bx" style="${at(-11, 6, 22, 14)}"><div class="s5-by"><div class="g"></div>${sv('0 0 22 14', '<defs><radialGradient id="sp5s" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#FFF6C8"/><stop offset=".6" stop-color="#FFB43A"/><stop offset="1" stop-color="#E0661A"/></radialGradient></defs>'
        + '<circle cx="11" cy="5" r="4.3" fill="url(#sp5s)"/><path d="M11 .2v-.8M15.4 1.6l.6-.6M6.6 1.6L6 1" stroke="#FFE08A" stroke-width=".5" stroke-linecap="round"/>'
        + '<path d="M2 10.6c1-.8 2-.6 2.6.4.6-1 1.6-1.2 2.6-.4M15 12c.8-.6 1.6-.5 2 .3.5-.8 1.3-.9 2-.3" fill="none" stroke="#4A3050" stroke-width=".45" stroke-linecap="round"/>', 'xMidYMid meet')}</div></div>
<div class="a" style="${at(-62, 28, 102, 38)}">${sv('0 0 102 38', '<path d="M0 38c8-12 22-18 36-15s22 7 32 2c12-6 24-4 34 13z" fill="#8FB25E"/><path d="M0 38c14-8 30-11 46-7s40 6 56 7z" fill="#7FA352"/>'
        + '<path d="M70 24l1.8-12h4.4L78 24z" fill="#EADCC0" stroke="#8A6A44" stroke-width=".4"/><path d="M71 12.6l3-3 3 3z" fill="#A0522D"/><path d="M73 24v-3.4a1 1 0 0 1 2 0V24z" fill="#5A3A20"/>'
        + '<g stroke="#6A4A2A" stroke-width=".9" stroke-linecap="round"><path d="M74 10.4L66 5M74 10.4l5.6-8M74 10.4l8 5.6M74 10.4l-5.6 8"/></g><circle cx="74" cy="10.4" r=".9" fill="#6A4A2A"/>'
        + '<path d="M22 31h9v-5.4h-9z" fill="#F2E2C2"/><path d="M21 25.8l5.5-4.4 5.5 4.4z" fill="#B5452E"/><path d="M33 32h7v-4.4h-7z" fill="#EAD6B2"/><path d="M32.2 27.8l4.3-3.6 4.3 3.6z" fill="#8A3A2A"/>'
        + '<path d="M25 31v-2.4h1.6V31z" fill="#5A3A20"/><path d="M28 27.4h1.4v1.4H28zM35 29h1.2v1.2H35z" fill="#F2C86A"/>')}</div>
<div class="a s5-field"></div><div class="a s5-river"></div>
<div class="a" style="${at(-78, 44, 22, 28)}">${sv('0 0 22 28', '<path d="M10 28c.4-6 .2-10-.6-14h3.2c-.8 4-1 8-.6 14z" fill="#5A3A1A"/><path d="M10.4 17c-2-1-3.4-2.6-4-4.4M11.8 16c1.6-.8 3-2.2 3.6-4" stroke="#5A3A1A" stroke-width=".9" fill="none"/>'
        + '<path d="M11 15C4 16 0 12 1.6 8 1 4 5 1 9 2.4 11-.6 16 0 17.6 3c4-.2 5.6 4.4 3.6 7.6.6 3.6-4 5.6-10.2 4.4z" fill="#4C7A3A"/><path d="M5 7c2-2 5-2.4 7-1M13 4.6c2 .2 4 1.6 4.6 3.6" stroke="#6C9A4A" stroke-width=".7" fill="none"/>')}</div>
<div class="a s5-dusk"></div></div>
<div class="s5-night"><div class="a s5-jsky"></div>
${stars('s5-st', 34, -210, 210, -62, 40, 7)}
<div class="a s5-moon" style="${at(17, 10, 15, 15)}"><div class="g"></div><div class="d"></div></div>
<div class="a" style="${at(-56, 20, 100, 46)}">${sv('0 0 100 46', '<defs><linearGradient id="sp5f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#36407A"/><stop offset="1" stop-color="#181C44"/></linearGradient></defs>'
        + '<path d="M0 46L30 18C36 12 40 6 44 4h12c4 2 8 8 14 14l30 28z" fill="url(#sp5f)"/>'
        + '<path d="M44 4h12c4 2 7 6 10 10l-4-1-3 3-4-3-4 3-4-3-4 3-4-3-4 2c3-5 6-9 9-11z" fill="#E6ECFF"/><path d="M50 4h6c4 2 7 6 10 10l-4-1-3 3-4-3-2 1.4z" fill="#B9C4EC"/>')}</div>
<div class="a s5-ground"></div>
<div class="a s5-mist" style="${at(-90, 56, 120, 14)}"></div>
<div class="a" style="${at(-56, 30, 32, 42)}">${sv('0 0 32 42', '<path d="M3 42V14h26v28z" fill="#4A4664"/><path d="M1 15C1 7 8 2 16 2s15 5 15 13z" fill="#5C5878"/><path d="M1 15h30v2.2H1z" fill="#3A3654"/>'
        + '<path d="M16 2V-3M13.6-.6h4.8" stroke="#8A86A6" stroke-width="1.3"/><path d="M10 42V24a6 6 0 0 1 12 0v18z" fill="#12101E"/><path d="M16 18v24M10 30h12" stroke="#2A2640" stroke-width=".6"/>'
        + '<path d="M3 42V17h3v25zM26 42V17h3v25z" fill="#5C5878"/><path d="M6 22h4M6 29h4M6 36h4M22 22h4M22 29h4M22 36h4" stroke="#3A3654" stroke-width=".5"/>')}</div>
<div class="a s5-br" style="${at(20, -20, 200, 40)}">${sv('0 0 200 40', '<path d="M200 0C150 1 104 3 72 6C60 6 48 10 38 16 30 20 22 22 12 22M48 11c-4 5-6 10-6 16M30 19c-2 4-6 7-10 8" stroke="#3A2228" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
        + '<g fill="#D9813A"><circle cx="14" cy="21" r="2.6"/><circle cx="20" cy="27" r="2.4"/><circle cx="26" cy="19" r="2.6"/><circle cx="34" cy="17" r="2.2"/><circle cx="42" cy="26" r="2.6"/><circle cx="44" cy="13" r="2.4"/><circle cx="52" cy="9" r="2.6"/><circle cx="60" cy="7" r="2.2"/><circle cx="41" cy="20" r="2"/></g>'
        + '<g fill="#F2B45A"><circle cx="15" cy="20" r="1.4"/><circle cx="27" cy="18" r="1.4"/><circle cx="45" cy="12" r="1.3"/><circle cx="53" cy="8" r="1.4"/><circle cx="43" cy="25" r="1.3"/></g>'
        + '<g fill="#B5452E"><circle cx="18" cy="24" r="1.4"/><circle cx="31" cy="21" r="1.2"/><circle cx="48" cy="15" r="1.3"/><circle cx="57" cy="10" r="1.2"/></g>')}</div>
${leaves}
${wisps}</div>`,
    };
  })();

  // ───────────── 6. Раскладка: двенадцать карт фракций в кольцо, знаки сходятся к короне, пять из двенадцати ─────────────
  const s6 = (() => {
    const IDS = ['gr_pegasus', 'no_valkyrie', 'eg_sphinx', 'sl_firebird', 'jp_kitsune', 'az_quetzal', 'ce_selkie', 'cn_fenghuang', 'me_lamassu', 'pe_simurgh', 'in_garuda', 'po_whale'];
    const LIT = [0, 3, 5, 8, 10]; // пять фракций «этой партии»
    const R = 37, CW = 15;
    const items = IDS.map((id, i) => {
      const tr = id.slice(0, 2), a = i * 30, lit = LIT.indexOf(i);
      return `<div class="s6-at" style="--a:${a}deg;--r:${Math.round((rnd() - 0.5) * 60)}deg;--d:${f(0.3 + i * 0.27)}s"><div class="s6-cs">`
        + `<div class="s6-c" style="--cw:calc(var(--u) * ${CW})"><div class="cq">${H.card(id)}</div>`
        + (lit < 0 ? '<div class="s6-dim"></div>' : `<div class="s6-lit" style="--d:${f(11.3 + lit * 0.28)}s"></div>`) + '</div></div>'
        + `<div class="s6-sg tr-${tr}" style="--d:${f(4 + i * 0.06)}s">${H.glyph('t_' + tr)}</div></div>`;
    }).join('');
    const ticks = Array.from({ length: 36 }, (_, i) => { const t = i * Math.PI / 18; return `<circle cx="${f(52 + 50 * Math.sin(t))}" cy="${f(52 - 50 * Math.cos(t))}" r="${i % 3 ? 0.35 : 0.7}" fill="#E8C374"/>`; }).join('');
    return {
      name: 'Раскладка',
      steps: ['Двенадцать фракций за одним столом', 'Знаки сходятся к короне', 'В каждой партии — пять из двенадцати', 'Чья фракция возьмёт престол?'],
      base: '#070A15',
      bg: 'radial-gradient(110% 90% at 50% 46%, #1E2A52 0%, #111832 55%, #070A15 100%)',
      css: `
.s6-tab { animation: s6Tab 1s cubic-bezier(.2,.8,.3,1) .05s both; }
@keyframes s6Tab { from { opacity: 0; transform: scale(.85); } }
.s6-ring { position: absolute; left: 50%; top: calc(var(--u) * 50); width: 0; height: 0; animation: splSpin 96s linear 7.5s infinite; }
.s6-at { position: absolute; left: 0; top: 0; transform: rotate(var(--a)) translateY(calc(var(--u) * -${R})) rotate(calc(var(--a) * -1));
  animation: s6Fall .8s cubic-bezier(.2,.85,.3,1.08) var(--d) both; }
@keyframes s6Fall { from { opacity: 0; transform: rotate(var(--a)) translateY(calc(var(--u) * -${R})) rotate(calc(var(--a) * -1)) translateY(-80vh) rotate(var(--r)) scale(1.35); } 40% { opacity: 1; } }
.s6-cs { position: absolute; left: 0; top: 0; animation: splSpin 96s linear 7.5s infinite reverse; }
.s6-c { position: absolute; left: calc(var(--u) * ${-CW / 2}); top: calc(var(--u) * ${-CW * 0.64}); width: calc(var(--u) * ${CW}); height: calc(var(--u) * ${f(CW * 1.28)}); }
.s6-dim { position: absolute; inset: -2px; border-radius: calc(var(--u) * 2.2); background: rgba(7,10,21,.62); animation: splFadeIn 1s ease 8.1s both; }
.s6-lit { position: absolute; inset: calc(var(--u) * -1); border-radius: calc(var(--u) * 2.8); box-shadow: 0 0 0 calc(var(--u) * .5) #FFE07A, 0 0 calc(var(--u) * 3) calc(var(--u) * .8) rgba(255,214,110,.8);
  animation: splFadeIn .8s ease 8.1s both, s6Lit 1.4s ease-in-out var(--d) 2; }
@keyframes s6Lit { 50% { transform: scale(1.1); opacity: .4; } }
.s6-sg { position: absolute; left: calc(var(--u) * -3); top: calc(var(--u) * -3); width: calc(var(--u) * 6); height: calc(var(--u) * 6); border-radius: 50%; background: #fff;
  box-shadow: 0 0 0 calc(var(--u) * .4) var(--tc2), 0 0 calc(var(--u) * 2) rgba(255,255,255,.8); display: flex; align-items: center; justify-content: center; color: var(--tc2);
  opacity: 0; transform: rotate(var(--a)) translateY(calc(var(--u) * ${R})) rotate(calc(var(--a) * -1)) translateY(0) scale(.4); animation: s6Sign 1.3s ease-in var(--d) both; }
.s6-sg svg { width: 72%; height: 72%; stroke-width: 3.2; }
@keyframes s6Sign { 0% { opacity: 0; transform: rotate(var(--a)) translateY(0) rotate(calc(var(--a) * -1)) translateY(calc(var(--u) * 8)) scale(0); }
  22% { opacity: 1; transform: rotate(var(--a)) translateY(0) rotate(calc(var(--a) * -1)) translateY(calc(var(--u) * 8)) scale(1.25); }
  38% { opacity: 1; transform: rotate(var(--a)) translateY(0) rotate(calc(var(--a) * -1)) translateY(calc(var(--u) * 8)) scale(1); }
  92% { opacity: 1; } }
.s6-rays { border-radius: 50%; background: repeating-conic-gradient(from 0deg, rgba(255,214,110,.32) 0 5deg, rgba(255,214,110,0) 5deg 22.5deg);
  -webkit-mask: radial-gradient(closest-side, #000 25%, rgba(0,0,0,0) 100%); mask: radial-gradient(closest-side, #000 25%, rgba(0,0,0,0) 100%);
  animation: splFadeIn 1.2s ease 5.3s both, splSpin 60s linear 5.3s infinite; }
.s6-core { animation: s6Core .9s cubic-bezier(.2,.9,.3,1.35) 5.05s both; }
@keyframes s6Core { from { opacity: 0; transform: scale(.2); } }
.s6-core .m { position: absolute; inset: 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #3A2408;
  background: radial-gradient(circle at 40% 35%, #FFF4C8 0%, #F2CB64 45%, #B8841F 100%); box-shadow: 0 0 0 calc(var(--u) * .7) #3A271B, 0 0 0 calc(var(--u) * 1.2) #E8C374, 0 0 calc(var(--u) * 6) rgba(255,214,110,.6); }
.s6-core .m svg { width: 62%; height: 62%; stroke-width: 2.6; }
.s6-core .p { position: absolute; inset: -40%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,214,110,.55), rgba(255,214,110,0)); animation: splPulse 3s ease-in-out 6.2s infinite; }`,
      html: `<div class="a s6-tab" style="${at(-52, -2, 104, 104)}">${sv('0 0 104 104', '<defs><radialGradient id="sp6t" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#22325E"/><stop offset=".85" stop-color="#151F40"/><stop offset="1" stop-color="#0E1530"/></radialGradient></defs>'
        + `<circle cx="52" cy="52" r="51" fill="url(#sp6t)" stroke="#C9993C" stroke-width=".8"/><circle cx="52" cy="52" r="47.5" fill="none" stroke="#C9993C" stroke-opacity=".35" stroke-width=".4"/>${ticks}`)}</div>
<div class="a s6-rays" style="${at(-34, 16, 68, 68)}"></div>
<div class="s6-ring">${items}</div>
<div class="a s6-core" style="${at(-11, 39, 22, 22)}"><div class="p"></div><div class="m">${H.glyph('logo')}</div></div>
${burst(0, 50, 46, 5.1)}`,
    };
  })();

  const SCENES = [s1, s2, s3, s4, s5, s6];
  // общее для сцен
  const common = `
#splash .spl-sc .a { position: absolute; }
#splash .spl-sc .sx { left: calc(50% + var(--u) * var(--x)); top: calc(var(--u) * var(--y)); width: calc(var(--u) * var(--s)); height: calc(var(--u) * var(--s)); }
#splash .spl-sc svg:not(.gl) { display: block; width: 100%; height: 100%; overflow: visible; }
@keyframes splFadeIn { from { opacity: 0; } }
@keyframes splTw { 50% { opacity: .2; transform: scale(.55); } }
@keyframes splPulse { 50% { opacity: .55; transform: scale(.9); } }
@keyframes splBob { 50% { transform: translateY(calc(var(--u) * -1.1)); } }
@keyframes splSpin { to { transform: rotate(360deg); } }
@keyframes splHalo { from { opacity: .7; transform: scale(.92); } to { opacity: 1; transform: scale(1.06); } }
@keyframes splFlick { 0% { transform: scale(1, 1) rotate(-2deg); } 35% { transform: scale(.92, 1.1) rotate(2deg); } 70% { transform: scale(1.06, .94) rotate(-1deg); } 100% { transform: scale(.96, 1.06) rotate(1.5deg); } }
#splash .halo { position: absolute; left: 50%; top: 40%; width: 700%; height: 450%; margin: -225% 0 0 -350%; border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255,190,90,.5), rgba(255,190,90,0)); animation: splHalo 1.9s ease-in-out infinite alternate; }
#splash .fl { position: absolute; inset: 0; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; transform-origin: 50% 90%;
  background: radial-gradient(circle at 50% 72%, #FFFFFF 0%, #FFE28A 30%, #FF9A2A 62%, rgba(255,90,20,0) 72%); animation: splFlick 1.3s ease-in-out infinite alternate; }
#splash .burst { opacity: 0; }
#splash .burst > * { position: absolute; left: 50%; top: 50%; }
#splash .burst b { width: 100%; height: 100%; margin: -50% 0 0 -50%; border-radius: 50%; box-shadow: 0 0 0 calc(var(--u) * .6) var(--c), 0 0 calc(var(--u) * 3) var(--c);
  transform: scale(1); opacity: 0; animation: splRing .7s ease-out var(--d) both; }
#splash .burst i { width: calc(var(--u) * .9); height: 22%; margin: -11% 0 0 calc(var(--u) * -.45); border-radius: 99px; background: linear-gradient(0deg, rgba(255,255,255,0), var(--c));
  opacity: 0; transform: rotate(var(--r)) translateY(-210%); animation: splRay .6s ease-out var(--d) both; }
#splash .burst { animation: splShow 0s linear var(--d) both; }
@keyframes splShow { from { opacity: 0; } to { opacity: 1; } }
@keyframes splRing { from { opacity: 1; transform: scale(.2); } }
@keyframes splRay { from { opacity: 1; transform: rotate(var(--r)) translateY(-40%) scaleY(.4); } 40% { opacity: 1; } }
#splash .dmg { display: flex; align-items: center; justify-content: center; font: 900 calc(var(--u) * 6)/1 -apple-system, system-ui, sans-serif; color: #FFE4DC;
  text-shadow: 0 0 calc(var(--u) * 1) #C0392B, 0 calc(var(--u) * .3) 0 #6A1410; opacity: 0; transform: translateY(calc(var(--u) * -7)); animation: splDmg 1.3s ease-out var(--d) both; }
@keyframes splDmg { 0% { opacity: 0; transform: scale(.5); } 15% { opacity: 1; transform: scale(1.15); } 30% { transform: scale(1); } 70% { opacity: 1; } }`;
  return { SCENES, common };
};
