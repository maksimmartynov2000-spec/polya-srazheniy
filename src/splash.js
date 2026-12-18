// ===================== ЗАСТАВКА ПРИ ЗАПУСКЕ =====================
// Задание владельца (17.12.2026, через штаб): при каждом запуске — заставка 15 с и до конца загрузки; шесть сцен из мира игры,
// у каждой своя маленькая история и подписи под полосой загрузки; каждый запуск — случайная, но не та, что в прошлый раз
// (номер прошлой — в localStorage «pan:splash»), ?scene=1…6 — показать нужную. Сцены — src/splash-scenes.js.
//
// Как устроено:
//   • tools/build.py запускает этот файл (node src/splash.js) и вставляет фрагмент в самое начало <body>: заставка видна сразу,
//     пока браузер разбирает остальной файл. Карточки и портреты — настоящие, из кода игры (src/js/00–44), собираются здесь же.
//   • Маленький скрипт фрагмента сам ведёт заставку: выбор сцены, 15 с, «Коснитесь, чтобы начать» (не раньше ~7 с, когда
//     проявится название, и только когда игра загрузилась), касание — сразу в игру, без касания — сама через 15 с.
//     Игра сообщает «загрузилась» вызовом window.__SPLASH.load(обещание) из 95-boot: рисунки карточек раскодированы заранее.
//   • После перезагрузки от автообновления (адрес …?v=сборка) и в автотестах (navigator.webdriver) заставки нет;
//     ?splash=1 — показать как обычно, ?splash=3000 — показать с длительностью 3 с (для tools/check.js).
//   • Пока заставка на экране, бой и показ «В конце хода» не начинаются, а найденное обновление ждёт (window.__SPLASH.after).
//   • Вся анимация — CSS, только transform и opacity: её ведёт видеокарта, и она идёт, даже когда основной поток занят.
//     «Уменьшение движения» — без анимации: базовый вид каждого элемента = конечное состояние сцены.
// Запуск: node src/splash.js → фрагмент HTML в stdout.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// ---------- рисунки игры: настоящие карточки и портреты ----------
function gameArt() {
  const dir = path.join(__dirname, 'js');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '45').sort();
  const code = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const logo = (fs.readFileSync(path.join(dir, '65-screens.js'), 'utf8').match(/^GLYPH\.logo = .*$/m) || [''])[0];
  const ctx = vm.createContext({ console, crypto: require('crypto').webcrypto });
  return vm.runInContext(code + '\n' + logo + '\n;({ cardHTML, heroArt, glyph, artURL, sceneURL, CARD, TRIBES, TRIBE_IDS, GLYPH })', ctx);
}
const A = gameArt();

// рисунок карточки — один раз на всю заставку (одно существо бывает в нескольких сценах): класс с фоном вместо <img src>
const ART = new Map();
function artClass(url) {
  if (!ART.has(url)) ART.set(url, 'spa' + ART.size);
  return ART.get(url);
}
// SVG в data:-адресе — короче, чем у encodeURIComponent: кавычки одинарные, кодируются только % # < > (для url("…") в CSS)
const mini = (svg) => 'data:image/svg+xml,' + svg.replace(/"/g, "'").replace(/\s+/g, ' ').replace(/[%#<>]/g, (c) => encodeURIComponent(c));
const reURL = (u) => mini(decodeURIComponent(u.replace(/^data:image\/svg\+xml,/, '')));
// карточка: id, по желанию { g: золотая, kw: свойства, cls }
function card(id, o) {
  o = o || {};
  const c = A.CARD[id];
  if (!c) throw new Error('заставка: нет карты ' + id);
  const m = { id, u: 0, atk: c.atk * (o.g ? 2 : 1), hp: c.hp * (o.g ? 2 : 1), kw: Object.assign({}, c.kw || {}, o.kw || {}), g: o.g ? 1 : 0 };
  return A.cardHTML(m, { cls: o.cls }).replace(/<img class="gl cg ci" src="([^"]+)"[^>]*>/, (s, u) => `<i class="ci ${artClass(reURL(u))}"></i>`);
}
const H = {
  card,
  hero: (id) => A.heroArt(id),
  glyph: (k, cls) => A.glyph(k, cls),
  sceneBg: (t) => A.sceneURL(t),
  tribes: A.TRIBE_IDS,
};

const { SCENES, common } = require('./splash-scenes.js')(H);
const NSTEP = 4; // подписей у каждой сцены
for (const sc of SCENES) {
  if (sc.steps.length !== NSTEP) throw new Error(`заставка «${sc.name}»: подписей должно быть ${NSTEP}`);
  if (!/^#[0-9a-f]{6}$/i.test(sc.base)) throw new Error(`заставка «${sc.name}»: base — цвет #rrggbb`);
}

const css = `
html.spl-on, html.spl-on body { background: var(--splbg, #0b0f1d) !important; overflow: hidden; }
#splash { position: fixed; inset: 0; z-index: 9999; overflow: hidden; background: var(--splbg, #0b0f1d); color: #F6E7BF;
  font-family: -apple-system, system-ui, "Segoe UI", Roboto, sans-serif; transition: opacity .7s ease;
  -webkit-user-select: none; user-select: none; touch-action: none; -webkit-tap-highlight-color: transparent; }
#splash.out { opacity: 0; pointer-events: none; }
#splash .spl-sc { position: absolute; inset: 0; }
#splash .spl-fd { position: absolute; left: calc(50% - 100vw); width: 200vw; top: calc(var(--u) * 92); height: 200vh; pointer-events: none;
  background: linear-gradient(180deg, transparent, var(--splbg, #0b0f1d) calc(var(--u) * 20)); }
#splash .spl-vig { position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background: radial-gradient(140% 110% at 50% 42%, rgba(0,0,0,0) 52%, rgba(0,0,0,.5) 100%); }
.spl-in { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) calc(env(safe-area-inset-bottom, 0px) + 58px) env(safe-area-inset-left, 0px); }
.spl-stage { --vh: 1vh; --sh: min(calc(var(--vh) * 100 - 250px), 80vw, 560px); --u: calc(var(--sh) / 100);
  position: relative; z-index: 0; flex: 0 0 auto; width: min(100vw, calc(var(--sh) * 1.75)); height: var(--sh); }
@supports (height: 1dvh) { .spl-stage { --vh: 1dvh; } }
.spl-ttl { position: relative; z-index: 2; display: grid; justify-items: center; margin-top: max(8px, 1.4vh); }
.spl-eb { font: 650 12px/1 -apple-system, system-ui, sans-serif; letter-spacing: .38em; margin-right: -.38em; text-transform: uppercase;
  color: #F0CF84; text-shadow: 0 1px 3px rgba(0,0,0,.8); animation: splFadeIn 1s ease 5.2s both; }
.spl-h1 { position: relative; margin: 6px 0 0; font: 600 clamp(36px, min(12vw, 8vh), 72px)/1.08 "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif;
  letter-spacing: .04em; animation: splTitle 1.5s cubic-bezier(.2,.8,.3,1) 5.6s both; }
.spl-h1 b { font-weight: inherit; background: linear-gradient(180deg, #FFF6D6 0%, #F6D782 42%, #D29A34 78%, #A8741C 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 2px 0 rgba(40,20,5,.7)) drop-shadow(0 0 14px rgba(0,0,0,.6)); }
.spl-h1 i { position: absolute; right: -.18em; top: .02em; width: .36em; height: .36em; opacity: 0; animation: splGlint 4.2s ease-in-out 7.4s infinite; }
.spl-h1 i::before, .spl-h1 i::after { content: ""; position: absolute; left: 50%; top: 50%; width: 100%; height: 12%; margin: -6% 0 0 -50%; border-radius: 50%;
  background: radial-gradient(closest-side, #fff, rgba(255,240,200,0)); }
.spl-h1 i::after { transform: rotate(90deg); }
@keyframes splGlint { 0%, 70%, 100% { opacity: 0; transform: scale(.3) rotate(0deg); } 80% { opacity: 1; transform: scale(1) rotate(45deg); } 90% { opacity: 0; transform: scale(.5) rotate(90deg); } }
@keyframes splTitle { from { opacity: 0; transform: translateY(8px) scale(1.1); } to { opacity: 1; transform: none; } }
.spl-rule { width: min(60vw, 250px); height: 10px; margin-top: 4px; opacity: .95; animation: splFadeIn 1s ease 6.5s both;
  background: linear-gradient(90deg, transparent, #D9AD55 22%, #D9AD55 78%, transparent) center / 100% 1px no-repeat,
    radial-gradient(circle, #F3D27A 2.6px, rgba(243,210,122,0) 3.2px) center / 10px 10px no-repeat; }
.spl-load { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 9px; margin-top: max(10px, 1.6vh); width: min(72vw, 300px); }
.spl-bar { position: relative; width: 100%; height: 6px; border-radius: 6px; overflow: hidden; background: rgba(0,0,0,.5); box-shadow: inset 0 0 0 1px rgba(232,195,116,.55); }
.spl-bar i { position: absolute; inset: 0; transform-origin: 0 50%; transform: scaleX(0); background: linear-gradient(90deg, #A87A22, #E8C374 70%, #FFF4CF);
  animation: splBar var(--dur, 15s) linear forwards; }
@keyframes splBar { to { transform: scaleX(1); } }
#splash.wait .spl-bar i { animation: none; transform: scaleX(1); }
#splash.wait .spl-bar::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.6), transparent);
  transform: translateX(-100%); animation: splShine 1.2s ease-in-out infinite; }
@keyframes splShine { to { transform: translateX(100%); } }
.spl-steps { position: relative; flex: none; height: 20px; width: 100vw; font: 600 14px/20px -apple-system, system-ui, sans-serif; color: #F1E2BA; text-align: center;
  text-shadow: 0 1px 3px rgba(0,0,0,.9), 0 0 10px rgba(0,0,0,.6); }
.spl-steps span { position: absolute; inset: 0; opacity: 0; animation: splStep var(--step, 3.75s) ease both; }
.spl-steps span:last-child { animation-name: splStepLast; }
@keyframes splStep { 0% { opacity: 0; transform: translateY(5px); } 12%, 88% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(-5px); } }
@keyframes splStepLast { 0% { opacity: 0; transform: translateY(5px); } 12%, 100% { opacity: 1; transform: none; } }
.spl-tap { position: absolute; z-index: 3; left: 0; right: 0; bottom: calc(env(safe-area-inset-bottom, 0px) + max(14px, 3.5vh)); margin: 0 auto; width: max-content; max-width: 90vw;
  padding: 8px 20px; border-radius: 999px; font: 600 15px/20px -apple-system, system-ui, sans-serif; letter-spacing: .03em; color: #FBEBC0;
  background: rgba(10,8,4,.45); box-shadow: inset 0 0 0 1px rgba(232,195,116,.55), 0 4px 14px rgba(0,0,0,.35);
  opacity: 0; visibility: hidden; transform: translateY(8px); transition: opacity .9s ease, transform .9s ease, visibility 0s linear .9s; pointer-events: none; }
#splash.ready { cursor: pointer; }
#splash.ready .spl-tap { opacity: 1; visibility: visible; transform: none; transition: opacity .9s ease, transform .9s ease; animation: splTap 2.6s ease-in-out 1s infinite; }
@keyframes splTap { 50% { opacity: .62; } }
/* карточки игры в сценах: свой размер (--cw), без переходов; маленькие — все надписи и кружки пропорционально, без имени */
#splash .card { transition: none; cursor: inherit; box-shadow: 0 3px 10px rgba(0,0,0,.45); }
#splash .card .art i.ci { display: block; width: 100%; height: 100%; flex: 0 0 auto; background-position: center; background-size: contain; background-repeat: no-repeat; }
/* размеры — от ширины карточки, без нижних порогов игры (на карточках мелкий текст разрешён); совсем маленькие — без имени */
#splash .card .nm { font-size: calc(var(--cw) * .14); }
#splash .card .st, #splash .card .scost { width: calc(var(--cw) * .34); height: calc(var(--cw) * .34); font-size: calc(var(--cw) * .19); border-width: max(1px, calc(var(--cw) * .025)); }
#splash .card .trb { width: calc(var(--cw) * .25); height: calc(var(--cw) * .25); }
#splash .card .pips { gap: calc(var(--cw) * .025); padding: calc(var(--cw) * .02) calc(var(--cw) * .05); border-radius: calc(var(--cw) * .1); }
#splash .card .pips i { width: calc(var(--cw) * .055); height: calc(var(--cw) * .055); }
#splash .card .kws .gl { width: calc(var(--cw) * .18); height: calc(var(--cw) * .18); padding: calc(var(--cw) * .02); }
#splash .cq { container-type: inline-size; width: var(--cw); height: calc(var(--cw) * 1.28); }
@container (max-width: 44px) { #splash .card .nm { display: none; } }
@media (max-height: 520px) {
  .spl-stage { --sh: min(calc(var(--vh) * 100 - 182px), 80vw); }
  .spl-in { padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 46px); }
  .spl-ttl { margin-top: 4px; } .spl-eb { font-size: 12px; letter-spacing: .3em; }
  .spl-h1 { margin-top: 2px; font-size: clamp(30px, 8.6vh, 44px); }
  .spl-rule { display: none; }
  .spl-load { margin-top: 6px; gap: 6px; }
  .spl-tap { padding: 6px 16px; font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) {
  #splash, #splash *, #splash *::before, #splash *::after { animation: none !important; transition: none !important; }
  .spl-steps span { opacity: 0; } .spl-steps span:last-child { opacity: 1; }
  .spl-bar i { transform: scaleX(1); opacity: .6; }
  .spl-h1 i { display: none; }
  .spl-tap { transform: none; }
}`;

// подписи: у каждой сцены свои, по --step (15 с / 4); последняя остаётся
const steps = (sc) => `<div class="spl-steps">${sc.steps.map((t, i) => `<span style="animation-delay:calc(var(--step, 3.75s) * ${i})">${t}</span>`).join('')}</div>`;

// ---------- управление (выполняется в браузере сразу после разметки) ----------
/* eslint-disable no-var */
function control(C) {
  var el = document.getElementById('splash'), de = document.documentElement, L = location.search;
  var S = window.__SPLASH = { on: false, held: [], booted: false };
  S.after = function (fn) { if (!S.on) { fn(); return false; } if (S.held.indexOf(fn) < 0) S.held.push(fn); return true; };
  S.load = function () { S.booted = true; };
  var q = /[?&]splash=(\d+)/.exec(L);
  var upd = !q && /[?&]v=/.test(L); // перезагрузка от автообновления — без заставки
  if (!el || (navigator.webdriver && !q) || upd) { if (el) el.remove(); S.skip = upd ? 'upd' : 'auto'; return; }
  var n = C.bases.length, k, w = /[?&]scene=(\d+)/.exec(L);
  if (w) k = (Math.max(1, +w[1]) - 1) % n;
  else {
    var last = -1;
    try { last = parseInt(localStorage.getItem(C.key), 10); } catch (e) { /* нет хранилища */ }
    if (last >= 0 && last < n) { k = Math.floor(Math.random() * (n - 1)); if (k >= last) k++; } else k = Math.floor(Math.random() * n);
    try { localStorage.setItem(C.key, String(k)); } catch (e) { /* нет хранилища */ }
  }
  // остальные сцены — убрать сразу, до первой отрисовки
  var all = el.querySelectorAll('[data-sc]');
  for (var i = 0; i < all.length; i++) if (all[i].getAttribute('data-sc') !== String(k + 1)) all[i].parentNode.removeChild(all[i]);
  var ms = q && +q[1] > 1 ? +q[1] : 15000;
  S.on = true; S.scene = k + 1; S.ms = ms;
  el.setAttribute('data-sc', String(k + 1));
  el.style.setProperty('--dur', ms + 'ms');
  el.style.setProperty('--step', (ms / C.nstep).toFixed(0) + 'ms');
  de.classList.add('spl-on');
  de.style.setProperty('--splbg', C.bases[k]);
  el.style.background = C.bgs[k];
  var metas = document.querySelectorAll('meta[name="theme-color"]'), was = [];
  for (i = 0; i < metas.length; i++) { was.push(metas[i].getAttribute('content')); metas[i].setAttribute('content', C.bases[k]); }
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var now = function () { return window.performance && performance.now ? performance.now() : 0; };
  var loaded = false, gone = false, readyAt = Math.min(C.readyMs, ms);
  function finish(fast) {
    if (gone) return;
    gone = true; S.on = false;
    el.classList.remove('ready', 'wait');
    el.classList.add('out');
    de.classList.remove('spl-on');
    de.style.removeProperty('--splbg');
    for (var j = 0; j < metas.length; j++) metas[j].setAttribute('content', was[j]);
    document.removeEventListener('keydown', onKey, true);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, fast || rm ? 0 : 760);
    var h = S.held; S.held = [];
    for (j = 0; j < h.length; j++) { try { h[j](); } catch (e) { setTimeout((function (x) { return function () { throw x; }; })(e)); } }
    try { window.dispatchEvent(new Event('splashdone')); } catch (e) { /* старый браузер */ }
  }
  S.finish = finish;
  function tick() {
    if (gone) return;
    var t = now();
    if (loaded && t >= readyAt - 30) el.classList.add('ready');
    if (t >= ms - 30) { if (loaded) finish(); else el.classList.add('wait'); }
  }
  // касание открывает игру, только когда внизу появилось «Коснитесь, чтобы начать»; до этого — ничего
  // (click, а не pointerdown: касание целиком достаётся заставке и не «проваливается» в кнопку под ней)
  el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (el.classList.contains('ready')) finish(); });
  function onKey(e) { if (!el.classList.contains('ready') || ['Enter', ' ', 'Escape'].indexOf(e.key) < 0) return; e.preventDefault(); e.stopPropagation(); finish(); }
  document.addEventListener('keydown', onKey, true);
  setTimeout(tick, Math.max(0, readyAt - now()));
  setTimeout(tick, Math.max(0, ms - now()));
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

const cfg = {
  key: 'pan:splash', nstep: NSTEP, readyMs: 7000, capMs: 45000,
  bases: SCENES.map((sc) => sc.base), bgs: SCENES.map((sc) => sc.bg),
};
const allCss = (css + common + SCENES.map((sc) => sc.css).join('')
  + [...ART].map(([u, c]) => `\n#splash .${c} { background-image: url("${u}"); }`).join(''))
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, ' ').trim();
const html = `<style>${allCss}</style>
<div id="splash" role="img" aria-label="Престол — загрузка"><div class="spl-vig"></div><div class="spl-in">
<div class="spl-stage">${SCENES.map((sc, k) => `<div class="spl-sc s${k + 1}" data-sc="${k + 1}">${sc.html.replace(/\n\s*/g, '')}<i class="spl-fd"></i></div>`).join('\n')}</div>
<div class="spl-ttl"><div class="spl-eb">Таверна двенадцати фракций</div><h1 class="spl-h1"><b>Престол</b><i></i></h1><div class="spl-rule"></div></div>
<div class="spl-load"><div class="spl-bar"><i></i></div>${SCENES.map((sc, k) => steps(sc).replace('<div class="spl-steps">', `<div class="spl-steps" data-sc="${k + 1}">`)).join('')}</div>
</div><div class="spl-tap">Коснитесь, чтобы начать</div></div>
<script>(${control.toString()})(${JSON.stringify(cfg)});</script>
`;
if (/<\/script/i.test(html.replace(/<\/script>\n$/, ''))) throw new Error('заставка: «</script» внутри фрагмента');

if (require.main === module) process.stdout.write(html);
module.exports = { html, scenes: SCENES.map((sc) => sc.name), nstep: NSTEP };
