// ===================== ОЖИВЛЕНИЕ: общие эффекты и таверна =====================
// Эффекты рисуются в отдельном слое поверх экрана (#fxl, сквозь него можно нажимать) через Web Animations API.
// «Уменьшение движения» в настройках устройства: анимации короче, без тряски, осколков и искр.

const RM = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
// пружина: лёгкий перелёт и затухание; где браузер не умеет linear() (iOS до 17.2) — похожая кривая
const SPRING = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)')
  ? 'linear(0, .042 3%, .37 11%, .64 18%, .86 26%, 1.02 35%, 1.062 43%, 1.055 51%, 1.012 68%, .998 80%, 1)' : 'cubic-bezier(.25, 1.25, .4, 1)';
function fxLayer() {
  let l = document.getElementById('fxl');
  if (!l) { l = document.createElement('div'); l.id = 'fxl'; document.body.appendChild(l); }
  return l;
}
function fxClear() { const l = document.getElementById('fxl'); if (l) l.replaceChildren(); }
const ctr = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; };
function fxEl(cls, x, y, html) {
  const d = document.createElement('div');
  d.className = cls;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  if (html) d.innerHTML = html;
  fxLayer().appendChild(d);
  return d;
}
function fxRun(d, frames, opts) {
  const a = d.animate(frames, Object.assign({ fill: 'forwards' }, opts));
  a.finished.then(() => d.remove(), () => d.remove());
  return a;
}

// Блик: раз в GLINT_MS по одной случайной карте на столе — по золотой пробегает свет, у Щита и сияний мягкая вспышка.
// Это вместо вечных анимаций на каждой карте: пока игрок думает, экран почти всё время неподвижен и телефон не греется.
// Не трогали экран минуту — бликов нет совсем.
const GLINT_MS = 6000;
function cardGlint() {
  if (document.visibilityState !== 'visible' || (App.screen !== 'game' && App.screen !== 'fight') || sheetOpen() || RM() || performance.now() - bakeTouch > 60000) return;
  const l = $$('#app .card.gold, #app .card.shield, #app .card.rb, #app .card.ps, #app .card.wd'), el = l[Math.floor(Math.random() * l.length)];
  if (!el || !el.animate) return;
  const gold = el.classList.contains('gold') && $('.scn', el);
  try {
    if (gold) gold.animate([{ transform: 'translateX(-40%)' }, { transform: 'translateX(40%)' }], { duration: 1500, easing: 'ease-in-out', pseudoElement: '::after' });
    else el.animate([{}, { opacity: 1, offset: 0.4 }, {}], { duration: 1600, easing: 'ease-in-out', pseudoElement: '::before' });
  } catch (e) { /* старый Safari: без блика */ }
}
if (typeof window !== 'undefined' && window.addEventListener) setInterval(cardGlint, GLINT_MS);

// всплывающее число или слово: «−3», «+2/+2», «Щит»
function fxFloat(x, y, text, cls, ms) {
  const d = fxEl('dmg ' + (cls || ''), x, y);
  d.textContent = text;
  if (text.length > 6) { const w = d.offsetWidth * 0.66 + 4; d.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; } // длинная подпись — не за край экрана
  return fxRun(d, [
    { transform: 'translate(-50%, -30%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%, -70%) scale(1.25)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%, -80%) scale(1)', opacity: 1, offset: 0.5 },
    { transform: 'translate(-50%, -160%) scale(.95)', opacity: 0 },
  ], { duration: ms || 1100, easing: 'ease-out' });
}
// «Ход N» крупно посередине в начале хода (решение владельца от 19.12.2026), без звука; номер хода всё время виден на кнопке меню
function fxTurn(n, rm) {
  const t = $('#tav'), r = t ? t.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
  const d = fxEl('turnb', r.left + r.width / 2, r.top + r.height * 0.42);
  d.textContent = 'Ход ' + n;
  const c = 'translate(-50%, -50%)';
  return fxRun(d, rm ? [{ transform: c, opacity: 0 }, { transform: c, opacity: 1, offset: 0.2 }, { transform: c, opacity: 1, offset: 0.75 }, { transform: c, opacity: 0 }] : [
    { transform: c + ' scale(.7)', opacity: 0 },
    { transform: c + ' scale(1.06)', opacity: 1, offset: 0.2 },
    { transform: c + ' scale(1)', opacity: 1, offset: 0.7 },
    { transform: 'translate(-50%, -60%) scale(1)', opacity: 0 },
  ], { duration: rm ? 1000 : 1400, easing: 'ease-out' });
}
// расходящееся кольцо
function fxRing(x, y, size, color, ms, width) {
  const d = fxEl('ring', x, y);
  d.style.width = d.style.height = size + 'px';
  d.style.borderColor = color;
  if (width) d.style.borderWidth = width + 'px';
  return fxRun(d, [
    { transform: 'translate(-50%, -50%) scale(.25)', opacity: 1 },
    { transform: 'translate(-50%, -50%) scale(1.35)', opacity: 0 },
  ], { duration: ms || 600, easing: 'cubic-bezier(.2,.7,.3,1)' });
}
// искры во все стороны (не больше SPARK_MAX на экране сразу — иначе на телефоне проседают кадры)
let SPARKS = 0;
const SPARK_MAX = 70;
function fxBurst(x, y, color, n, dist, ms) {
  if (RM()) return;
  for (let i = 0; i < n && SPARKS < SPARK_MAX; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6, r = dist * (0.55 + Math.random() * 0.6);
    const s = 4 + Math.random() * 5;
    const d = fxEl('spark', x, y);
    d.style.width = d.style.height = s + 'px';
    d.style.background = color;
    SPARKS++;
    fxRun(d, [
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(.3)`, opacity: 0 },
    ], { duration: (ms || 650) * (0.75 + Math.random() * 0.5), easing: 'cubic-bezier(.15,.7,.35,1)' }).finished.then(() => SPARKS--, () => SPARKS--);
  }
}
// тряска элемента
function fxShake(el, px, ms) {
  if (!el || RM()) return;
  el.animate([
    { translate: '0 0' }, { translate: `${-px}px ${px * 0.3}px` }, { translate: `${px}px ${-px * 0.3}px` },
    { translate: `${-px * 0.6}px 0` }, { translate: `${px * 0.4}px 0` }, { translate: '0 0' },
  ], { duration: ms || 380, easing: 'ease-out' });
}
// вспышка-подсветка элемента: светящаяся рамка в слое эффектов поверх него
// (раньше — фильтр яркости на самой карточке: на iPhone он перерисовывал её в каждом кадре)
function fxGlow(el, color, ms) {
  if (!el || !el.isConnected) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const d = fxEl('glow', r.left + r.width / 2, r.top + r.height / 2);
  d.style.width = r.width + 'px'; d.style.height = r.height + 'px';
  d.style.borderRadius = getComputedStyle(el).borderTopLeftRadius;
  d.style.setProperty('--c', color);
  return fxRun(d, [
    { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.06)', opacity: 1, offset: 0.3 },
    { transform: 'translate(-50%, -50%) scale(1.02)', opacity: 0 },
  ], { duration: ms || 700, easing: 'ease-out' });
}
// у каждого вида эффекта — свой цвет и значок снаряда: усиление, свойство, золото, призыв, поглощение, заклинание
function fxKind(x) {
  switch (x.k) {
    case 'buff': return { c: '#4FCB6E', icon: 'i_up' };
    case 'give': { const f = (typeof KW_FX !== 'undefined' && KW_FX[x.kw]) || ['k_fx', '#FFD66B']; return { c: f[1], icon: f[0] }; }
    case 'dr': return { c: '#B07CFF', icon: 'k_dr' };
    case 'gold': case 'free': case 'roll': case 'disc': return { c: '#F2B92E', icon: 'i_gold' };
    case 'bank': return { c: '#F2B92E', icon: 'i_bank' };
    case 'lost': case 'full': return { c: '#E0603A', icon: 'k_fx' };
    case 'cheap': return { c: '#5FD3A0', icon: 'i_cheap' };
    case 'sum': return { c: '#B48BFF', icon: 'k_fx' };
    case 'eat': return { c: '#5B8DFF', icon: 't_pe' };
    case 'merge': return { c: '#4FCB6E', icon: 'k_merge' };
    case 'spell': case 'nf': return { c: '#E07CC4', icon: 't_sp' };
    case 'fed': return { c: '#FF9A4A', icon: 't_pe' };
    case 'off': return { c: '#D9934A', icon: 'i_item' };
    case 'relic': return { c: '#F2B92E', icon: 'i_relic' };
    case 'pot': case 'brew': case 'drink': return { c: '#A46BE0', icon: 'i_pot' };
    case 'scroll': return { c: '#6FA8FF', icon: 'i_scroll' };
    case 'bury': return { c: '#A9B4C9', icon: 'i_grave' };
    case 'moon': return { c: '#DCE6FF', icon: 'i_moon' };
    case 'equip': case 'fine': case 'set': return { c: '#D9934A', icon: 'i_item' };
    case 'bleed': return { c: '#D23A4C', icon: 'i_heart' };
    case 'hheal': return { c: '#6FE08A', icon: 'i_heart' };
    case 'card': return { c: '#7FD07F', icon: 'i_up' };
    case 'egg': return { c: '#FF9A5A', icon: 't_pe' };
    case 'turn': case 'mirror': return { c: '#C8A2FF', icon: 'k_fx' };
    default: return { c: '#FFD24A', icon: 'k_fx' };
  }
}
// значок поверх существа (щит Провокации и т. п.)
function fxBadge(x, y, key, color, ms) {
  const d = fxEl('fxbadge', x, y, glyph(key));
  d.style.color = color;
  return fxRun(d, [
    { transform: 'translate(-50%, -50%) scale(1.8)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.95, offset: 0.3 },
    { transform: 'translate(-50%, -50%) scale(1.05)', opacity: 0.95, offset: 0.7 },
    { transform: 'translate(-50%, -50%) scale(1.3)', opacity: 0 },
  ], { duration: ms || 800, easing: 'ease-out' });
}
// копия карточки в слое эффектов (для полётов и осколков)
function cardClone(el, r) {
  const c = el.cloneNode(true);
  c.removeAttribute('id');
  c.classList.add('fxcard');
  const cs = getComputedStyle(el);
  c.style.setProperty('--cw', cs.getPropertyValue('--cw') || r.width + 'px');
  c.style.setProperty('--cr', cs.getPropertyValue('--cr') || '1.28');
  c.style.left = r.left + 'px'; c.style.top = r.top + 'px';
  c.style.width = r.width + 'px'; c.style.height = r.height + 'px';
  fxLayer().appendChild(c);
  return c;
}
// смерть: трещины, потом карточка разлетается на осколки
function fxShatter(el, ms) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  ms = ms || 700;
  if (RM()) {
    const c = cardClone(el, r);
    fxRun(c, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.85)' }], { duration: ms * 0.6 });
    return;
  }
  // куски: сетка 3×2 со сдвинутыми узлами
  const jx = () => 8 + Math.random() * 14, jy = () => 8 + Math.random() * 14;
  const X = [0, 33 + (Math.random() * 10 - 5), 66 + (Math.random() * 10 - 5), 100], Y = [0, 50 + (Math.random() * 16 - 8), 100];
  const cx = r.width / 2, cy = r.height / 2;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const p = [[X[i], Y[j]], [X[i + 1], Y[j]], [X[i + 1], Y[j + 1]], [X[i], Y[j + 1]]];
      const c = cardClone(el, r);
      c.style.clipPath = `polygon(${p.map(([a, b]) => `${a}% ${b}%`).join(',')})`;
      const mx = ((X[i] + X[i + 1]) / 200) * r.width - cx, my = ((Y[j] + Y[j + 1]) / 200) * r.height - cy;
      const k = 0.9 + Math.random() * 0.5;
      fxRun(c, [
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${mx * 0.12}px, ${my * 0.12}px) rotate(0)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${mx * k + (mx > 0 ? jx() : -jx())}px, ${my * k + jy() + 30}px) rotate(${(Math.random() * 70 - 35).toFixed(0)}deg) scale(.85)`, opacity: 0 },
      ], { duration: ms * (0.85 + Math.random() * 0.3), easing: 'cubic-bezier(.3,.1,.6,1)' });
    }
  }
  fxBurst(r.left + cx, r.top + cy, 'rgba(255,245,220,.9)', 10, r.width * 0.8, ms);
}
// трещины на карточке перед смертью
function fxCrack(el) {
  if (!el || RM()) return;
  const d = document.createElement('div');
  d.className = 'crack';
  d.innerHTML = '<svg viewBox="0 0 100 128" preserveAspectRatio="none"><path d="M52 0L46 30L58 46L40 70L52 92L44 128M46 30L20 40M58 46L86 38M40 70L14 84M52 92L80 104"/></svg>';
  el.appendChild(d);
}
// полёт копии карточки из одного места в другое
function fxFly(el, from, to, ms, end) {
  const c = cardClone(el, from);
  const dx = to.x - (from.left + from.width / 2), dy = to.y - (from.top + from.height / 2);
  return fxRun(c, [
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 30}px) scale(${(1 + (end || 0.3)) / 2 + 0.08})`, opacity: 1, offset: 0.5 },
    { transform: `translate(${dx}px, ${dy}px) scale(${end || 0.3})`, opacity: 0 },
  ], { duration: ms, easing: 'cubic-bezier(.4,0,.6,1)' });
}

// монеты летят из кошелька к покупке (или обратно): n монет дугой, одна за другой
function fxCoins(a, b, n, ms, end) {
  if (RM() || !a || !b) { if (end) end(); return; }
  n = Math.min(6, Math.max(1, n));
  const dx = b.x - a.x, dy = b.y - a.y, arc = 26 + Math.hypot(dx, dy) * 0.1;
  for (let i = 0; i < n; i++) {
    const d = fxEl('coinfx', a.x, a.y), sw = (i % 2 ? 1 : -1) * (6 + i * 3), fr = [];
    for (let j = 0; j <= 6; j++) { const k = j / 6, up = 4 * k * (1 - k); fr.push({ transform: `translate(calc(-50% + ${(dx * k + sw * up).toFixed(1)}px), calc(-50% + ${(dy * k - arc * up).toFixed(1)}px)) scaleX(${j % 2 ? 0.45 : 1})`, opacity: j ? 1 : 0.4 }); }
    const an = fxRun(d, fr, { duration: ms || 420, delay: i * 55, easing: 'cubic-bezier(.4,0,.75,1)', fill: 'both' });
    if (i === n - 1 && end) an.finished.then(end, () => {});
  }
}
// карта легла на стол: пыль в стороны по низу, соседи вздрагивают
function fxLand(el) {
  if (RM() || !el.isConnected) return;
  const c = ctr(el), y = c.y + c.r.height * 0.46, w = c.r.width;
  const s = fxEl('dustline', c.x, y);
  s.style.width = w * 1.5 + 'px';
  fxRun(s, [{ transform: 'translate(-50%, -50%) scaleX(.4)', opacity: 0.9 }, { transform: 'translate(-50%, -50%) scaleX(1.2)', opacity: 0 }], { duration: 420, easing: 'ease-out' });
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, k = 0.35 + 0.22 * (i >> 1), d = fxEl('dustp', c.x + side * w * 0.38, y);
    d.style.width = d.style.height = w * (0.16 + 0.05 * (i >> 1)) + 'px';
    fxRun(d, [{ transform: 'translate(-50%, -50%) scale(.6)', opacity: 0.75 }, { transform: `translate(calc(-50% + ${side * w * k}px), calc(-50% - ${6 + i * 3}px)) scale(1.7)`, opacity: 0 }], { duration: 460 + i * 40, easing: 'cubic-bezier(.15,.7,.4,1)' });
  }
  for (const [nb, sd] of [[el.previousElementSibling, -1], [el.nextElementSibling, 1]]) {
    if (nb && nb.classList.contains('card')) nb.animate([{ translate: '0 0' }, { translate: `${sd * 5}px -3px`, offset: 0.35 }, { translate: '0 0' }], { duration: 260, easing: 'ease-out' });
  }
}
// лучи за золотой картой, за победой: медленно поворачиваются
function fxRays(x, y, size, ms, col) {
  const d = fxEl('raysfx', x, y);
  d.style.width = d.style.height = size + 'px';
  d.style.setProperty('--c', col || '#FFD66B');
  return fxRun(d, [
    { transform: 'translate(-50%, -50%) scale(.3) rotate(0deg)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1) rotate(14deg)', opacity: 0.9, offset: 0.25 },
    { transform: 'translate(-50%, -50%) scale(1.04) rotate(34deg)', opacity: 0.9, offset: 0.75 },
    { transform: 'translate(-50%, -50%) scale(1.1) rotate(46deg)', opacity: 0 },
  ], { duration: ms, easing: 'linear' });
}
// тройка: три карты сходятся в середине стола, вспышка, золотая — крупно, потом летит в руку. Всего T3 мс
const T3 = 1650;
function fxTriple(parts, el) {
  const to = ctr(el), tv = $('#tav').getBoundingClientRect(), w = to.r.width, big = Math.min(2, Math.max(1.35, (tv.height * 0.34) / to.r.height));
  const x = tv.left + tv.width / 2, y = tv.top + tv.height * 0.46;
  parts.forEach((p, i) => {
    const c = cardClone(p.el, p.r), dx = x - (p.r.left + p.r.width / 2), dy = y - (p.r.top + p.r.height / 2), n = parts.length, off = (i - (n - 1) / 2);
    fxRun(c, [
      { transform: 'none' },
      { transform: `translate(${dx + off * w * 1.15}px, ${dy}px) scale(1.12) rotate(${off * 8}deg)`, offset: 0.52, easing: 'cubic-bezier(.5,0,.9,.4)' },
      { transform: `translate(${dx + off * w * 1.3}px, ${dy}px) scale(1.12) rotate(${off * 12}deg)`, offset: 0.68, easing: 'cubic-bezier(.7,0,1,.6)' },
      { transform: `translate(${dx}px, ${dy}px) scale(1.05) rotate(0deg)`, opacity: 1, offset: 0.98 },
      { transform: `translate(${dx}px, ${dy}px) scale(1.05)`, opacity: 0 },
    ], { duration: 640, easing: 'cubic-bezier(.25,.7,.35,1)' });
  });
  el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: T3 - 40 });
  setTimeout(() => {
    if (!el.isConnected) return;
    fxRays(x, y, w * big * 3.1, 900);
    fxRing(x, y, w * big * 2.2, 'rgba(255,234,170,.95)', 700, 6);
    fxBurst(x, y, '#FFD66B', 24, w * big * 1.5, 900);
    fxFloat(x, y - to.r.height * big * 0.62, 'Золотое!', 'gold', 1000);
    const c = cardClone(el, to.r), dx = x - to.x, dy = y - to.y;
    c.style.zIndex = 3;
    fxRun(c, [
      { transform: `translate(${dx}px, ${dy}px) scale(${big * 0.5})`, opacity: 0 },
      { transform: `translate(${dx}px, ${dy}px) scale(${big * 1.08})`, opacity: 1, offset: 0.18 },
      { transform: `translate(${dx}px, ${dy}px) scale(${big})`, opacity: 1, offset: 0.28 },
      { transform: `translate(${dx}px, ${dy}px) scale(${big})`, opacity: 1, offset: 0.62, easing: 'cubic-bezier(.45,0,.7,1)' },
      { transform: 'none', opacity: 1 },
    ], { duration: T3 - 600, easing: 'ease-out' });
  }, 600);
  setTimeout(() => { if (el.isConnected) { const c = ctr(el); fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(255,214,102,.95)', 600, 4); } }, T3);
}
// улучшение таверны: звёзды зажигаются по одной, по сукну проходит свет, витрина подпрыгивает
function fxTierUp(tier, rm) {
  const b = $('#bUp'), z = $('#zShop');
  if (b) { const c = ctr(b); fxBurst(c.x, c.y, '#FFD66B', 12, 60, 800); fxGlow(b, 'rgba(255,214,102,.9)', 900); }
  if (!z) return;
  const c = ctr(z), d = fxEl('tierup', c.x, c.y, `<span class="stars">${Array(tier).fill('<i>★</i>').join('')}</span><span>Таверна ${tier}-го уровня</span>`);
  fxRun(d, [
    { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.06)', opacity: 1, offset: 0.16 },
    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.78 },
    { transform: 'translate(-50%, -60%) scale(1)', opacity: 0 },
  ], { duration: rm ? 800 : 1450, easing: 'ease-out' });
  if (rm) return;
  $$('.stars > i', d).forEach((s, i) => {
    const last = i === tier - 1, at = last ? 90 + i * 55 + 150 : 90 + i * 55;
    s.animate([{ transform: `scale(${last ? 3.2 : 0.2}) rotate(${last ? -40 : 0}deg)`, opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: last ? 340 : 200, delay: at, easing: 'ease-in', fill: 'backwards' });
    if (last) setTimeout(() => { if (!s.isConnected) return; const q = ctr(s); fxRing(q.x, q.y, 90, 'rgba(255,224,130,.95)', 520, 4); fxBurst(q.x, q.y, '#FFE9A0', 14, 60, 650); }, at + 240);
  });
  const t = $('#tav').getBoundingClientRect(), g = fxEl('sweep', t.left, t.top);
  g.style.width = t.width + 'px'; g.style.height = t.height + 'px';
  const l = document.createElement('i');
  g.appendChild(l);
  l.animate([{ transform: 'translateX(-90%) skewX(-10deg)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7 }, { transform: 'translateX(240%) skewX(-10deg)', opacity: 0 }], { duration: 900, delay: 120, easing: 'ease-in-out', fill: 'both' }).finished.then(() => g.remove(), () => g.remove());
  $$('#zShop .card').forEach((el, i) => el.animate([{ translate: '0 0' }, { translate: '0 -9px', offset: 0.4 }, { translate: '0 0' }], { duration: 340, delay: 180 + i * 70, easing: 'ease-out' }));
}

// ---------- таверна ----------
// Перед перерисовкой запоминаем, где были карточки; после — показываем, что изменилось:
// куплено/выставлено/переставлено — карточка плавно переезжает; продано — улетает в таверну;
// новая витрина — карточки выкладываются по одной; усиление — «+1/+1»; тройка — три карточки слетаются в золотую.
function tableSnap() {
  if (!App.tbl) return null;
  if (App.screen !== 'game') return Object.assign({ cards: new Map(), other: true }, App.tbl); // после боя, правил и т. п.
  const cards = new Map();
  for (const el of $$('#game .zone .card')) {
    cards.set(el.dataset.u, { el, r: el.getBoundingClientRect(), zone: zoneOf(el), id: el.dataset.id, g: el.classList.contains('gold'), atk: stOf(el, 'atk'), hp: stOf(el, 'hp') });
  }
  const shop = $('#zShop');
  return Object.assign({ cards, shopC: shop ? ctr(shop) : null }, App.tbl);
}

function animateTable(prev, v) {
  const me = v.me, rm = RM();
  const drop = App.dropFrom;
  App.dropFrom = null;
  App.tbl = { gold: me.gold, tier: me.tier, round: v.round, frozen: !!me.frozen, pcan: !!(me.power && me.power.can) };
  const els = $$('#game .zone .card');
  // новый ход (или первый показ): витрина выкладывается по одной
  if (!prev || prev.round !== v.round || prev.other) {
    const turn = !!(prev && prev.round !== v.round);
    if (turn) { $$('#zShop .card').forEach((el, i) => dealIn(el, i, rm)); sfx('roll'); fxTurn(v.round, rm); }
    // таверну подняла награда за Подвиг, выполненный в бою: звёзды — после «Ход N»
    const up = turn && me.tier > prev.tier;
    if (up) setTimeout(() => { if ($('#game') && App.view && App.view.round === v.round) { fxTierUp(me.tier, rm); sfx('up'); } }, rm ? 300 : 1000);
    // окна выбора ждут конца показа (gameSheets): сначала «Ход N» и эффекты начала хода, потом окно
    const r0 = FXL_RUN, end = sheetsWait(turn ? (rm ? 700 : 1250) + (up ? 1300 : 0) : 0, rm ? 5000 : 9000);
    playFxl(me, null, (rm ? 300 : 950) + (up ? 1100 : 0), end); // «В начале хода» и сила героя — после того, как выложится витрина
    if (FXL_RUN === r0) end(); // показывать нечего
    return;
  }
  const r1 = FXL_RUN;
  // окно выбора (Раскопки, Подвиг, Дар…) откроется, когда закончится показ этого действия; снова нарисовали тот же вид — ждём прежнего показа
  let end = null;
  const tgt = playFxl(me, prev, rm ? 150 : 320, () => end && end()); // лучи: кто кого усилил
  const same = FXL_RUN === r1 && HOLD;
  const snd = {};
  const seen = new Set();
  const born = [];
  let nMove = 0, buy = null;
  for (const el of els) {
    const u = el.dataset.u, p = prev.cards.get(u), z = zoneOf(el);
    seen.add(u);
    if (p) {
      const from = drop && String(drop.u) === u ? drop.r : p.r;
      const r = el.getBoundingClientRect();
      const dx = from.left - r.left, dy = from.top - r.top;
      if (Math.hypot(dx, dy) > 2) {
        // соседи расступаются пружиной, каждый чуть позже предыдущего; отпущенная карточка садится на место
        const dropped = drop && String(drop.u) === u;
        const bought = p.zone === 'shop' && z !== 'shop', played = z === 'board' && p.zone !== 'board';
        if (!rm && played) {
          // на стол карта падает: приподнята, потом стук, пыль и вздрогнувшие соседи
          const far = Math.min(1, Math.hypot(dx, dy) / 260), ms = dropped ? 250 : 300 + 120 * far;
          el.style.zIndex = 4;
          el.animate([
            { transform: `translate(${dx}px, ${dy}px) scale(1.1)` },
            { transform: 'translate(0, -16px) scale(1.17)', offset: 0.62, easing: 'cubic-bezier(.6,0,1,.7)' },
            { transform: 'none' },
          ], { duration: ms, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' }).finished.then(() => {
            el.style.zIndex = '';
            fxLand(el);
            el.animate([{ transform: 'scale(1.05, .93)', transformOrigin: '50% 100%' }, { transform: 'scale(.985, 1.03)', transformOrigin: '50% 100%', offset: 0.5 }, { transform: 'none', transformOrigin: '50% 100%' }], { duration: 230, easing: 'ease-out' });
          }, () => { el.style.zIndex = ''; });
        } else if (!rm && bought && !dropped) {
          // купленная карта летит в руку дугой
          const up = 24 + Math.abs(dy) * 0.12;
          el.animate([
            { transform: `translate(${dx}px, ${dy}px) scale(1)` },
            { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - up}px) scale(1.14) rotate(${dx > 0 ? -4 : 4}deg)`, offset: 0.45 },
            { transform: 'translate(0, 5px) scale(1.03)', offset: 0.86 },
            { transform: 'none' },
          ], { duration: 520, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'backwards' });
        } else el.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(${dropped ? 1.1 : 1})` },
          { transform: 'none' },
        ], { duration: rm ? 200 : dropped ? 460 : 560, delay: rm || dropped ? 0 : Math.min(90, (nMove++) * 14), easing: rm ? 'ease-out' : SPRING, fill: 'backwards' });
        if (z === 'board' && p.zone !== 'board') snd.play = 1;
        if (bought) buy = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
      }
      const atk = stOf(el, 'atk'), hp = stOf(el, 'hp');
      if (p.id === el.dataset.id && (atk > p.atk || hp > p.hp) && !tgt.has(u) && !same) {
        const c = ctr(el);
        setTimeout(() => {
          fxFloat(c.x, c.y, `+${atk - p.atk}/+${hp - p.hp}`, 'buf', 1100);
          fxGlow(el, 'rgba(120,230,150,.9)', 800);
          fxBurst(c.x, c.y, 'rgba(150,240,170,.95)', 8, c.r.width * 0.7, 650);
        }, 260);
      }
    } else born.push(el);
  }
  // пропавшие карточки
  const gone = [...prev.cards.entries()].filter(([u]) => !seen.has(u)).map(([, p]) => p);
  // тройка: новая золотая в руке, а три такие же пропали
  for (const el of born) {
    if (!el.classList.contains('gold') || zoneOf(el) !== 'hand') continue;
    const parts = gone.filter((p) => !p.g && p.id === el.dataset.id && !p.used);
    if (!parts.length) continue;
    const to = ctr(el);
    parts.forEach((p) => { p.used = true; if (rm) fxFly(p.el, p.r, to, 250, 0.9); });
    el.dataset.done = '1';
    snd.golden = 1;
    if (!rm) { fxTriple(parts, el); continue; }
    el.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(.4)', offset: 0.55 }, { opacity: 1, transform: 'scale(1.25)', offset: 0.8 }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
    setTimeout(() => {
      fxRing(to.x, to.y, to.r.width * 2.4, 'rgba(255,214,102,.95)', 900, 5);
      fxBurst(to.x, to.y, '#FFD66B', 22, to.r.width * 1.6, 1000);
      fxFloat(to.x, to.y - to.r.height * 0.3, 'Золотое!', 'gold', 1500);
    }, 200);
  }
  // остальные новые: витрина — выкладывается, в руке — появляется со вспышкой
  let k = 0;
  for (const el of born) {
    if (el.dataset.done || el.style.visibility === 'hidden') continue; // ещё летит — появится, когда долетит (fxHold)
    if (zoneOf(el) === 'shop') { dealIn(el, k++, rm); snd.deal = (snd.deal || 0) + 1; }
    else {
      if (zoneOf(el) === 'board') snd.play = 1; else snd.hand = 1;
      el.animate([{ transform: 'translateY(-26px) scale(.6)' }, { transform: 'none' }], { duration: rm ? 200 : 620, easing: rm ? 'ease-out' : SPRING });
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      const c = ctr(el);
      fxRing(c.x, c.y, c.r.width * 1.3, 'rgba(255,215,120,.8)', 600);
    }
  }
  // проданные улетают в таверну, старая витрина уходит вниз
  let sold = false;
  const fresh = FXL_RUN !== r1;
  const sacd = new Set((me.fxl || []).filter((x) => x.k === 'sac').map((x) => String(x.t)));
  const spells = new Set((me.fxl || []).filter((x) => x.k === 'spell').map((x) => String(x.s)));
  const merged = new Map((me.fxl || []).filter((x) => x.k === 'merge').map((x) => [String(x.s), x.t]));
  for (const x of me.fxl || []) if (x.k === 'eat') sacd.add(String(x.e)); // поглощённое ждёт на своём месте, пока до него дойдёт показ
  for (const [u, p] of prev.cards) {
    if (seen.has(u)) continue;
    if (sacd.has(u) || spells.has(u)) { p.used = true; if (fresh && sacd.has(u) && HOLD) HOLD.ghost.set(u, cardClone(p.el, p.r)); } // их показывает журнал эффектов
    else if (merged.has(u)) { const t = tavCard(merged.get(u)); if (t) { p.used = true; fxFly(p.el, p.r, ctr(t), rm ? 220 : 520, 0.5); } }
  }
  for (const p of gone) {
    if (p.used) continue;
    if (p.zone === 'board' && prev.shopC) {
      snd.sell = 1;
      fxFly(p.el, p.r, prev.shopC, rm ? 250 : 600, 0.35);
      sold = true;
    } else if (p.zone === 'shop') {
      const c = cardClone(p.el, p.r);
      fxRun(c, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px) scale(.85)', opacity: 0 }], { duration: rm ? 150 : 300, easing: 'ease-in' });
    }
  }
  // золото
  const dg = me.gold - (HOLD ? holdSum(HOLD, 'gold') : 0) - prev.gold, gb = $('#game .goldb');
  if (dg && gb) {
    const c = ctr(gb), purse = { x: c.x - 12, y: c.y }, gt = $('.gtop', gb), wait = dg > 0 && sold && !rm;
    const show = () => {
      fxFloat(c.x, c.y + 6, (dg > 0 ? '+' : '−') + Math.abs(dg), dg > 0 ? 'coin' : 'spend', 1000);
      gb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      if (dg > 0) fxBurst(purse.x, purse.y, '#F2C14E', 8, 36, 550);
    };
    // за покупку монеты улетают к карте; за продажу — прилетают в кошелёк, и только тогда золота становится больше
    if (dg < 0 && buy) fxCoins(purse, buy, -dg, 340);
    if (!wait) show(); else {
      if (gt) gt.innerHTML = goldHTML(Object.assign({}, me, { gold: prev.gold }));
      setTimeout(() => { if (gb.isConnected) fxCoins(prev.shopC, purse, dg + 1, 320, () => { if (!gb.isConnected) return; if (HOLD) holdDraw(HOLD); else if (gt) gt.innerHTML = goldHTML(App.view.me); show(); }); }, 300);
    }
  }
  // улучшение таверны
  if (me.tier > prev.tier) fxTierUp(me.tier, rm);
  // заморозка
  if (me.frozen && !prev.frozen) {
    const z = $('#zShop');
    if (z) { z.classList.remove('freezing'); void z.offsetWidth; z.classList.add('freezing'); setTimeout(() => z.classList.remove('freezing'), 900); }
  }
  // сила героя (если её действие не попало в журнал — просто вспышка у портрета)
  if (prev.pcan && me.power && me.power.active && !me.power.can && !(me.fxl || []).some((x) => x.s === 'hero')) heroFx(me.hero, $('#bPow .hp-port') || $('#bPow'));
  // окна ждут: сколько длится само действие (переезд карточки, золотая тройка, улучшение таверны) и показ эффектов
  if (!same) {
    const busy = rm ? (born.length || gone.length ? 250 : 0) : snd.golden ? T3 + 150 : me.tier > prev.tier ? 1300 : snd.deal > 1 ? 750 : born.length || gone.length || nMove ? 520 : 0;
    if (busy || fresh) { end = sheetsWait(busy, rm ? 3500 : 7000); if (!fresh) end(); }
  }
  // звук: самое заметное из случившегося
  if (snd.golden) sfx('golden');
  else if (me.tier > prev.tier) sfx('up');
  else if (snd.sell) sfx('sell');
  else if (snd.play) sfx('play');
  else if (snd.hand) sfx(dg < 0 ? 'spend' : 'pick');
  else if (snd.deal > 1) sfx('roll');
  else if (snd.deal) sfx('deal');
  if (me.frozen && !prev.frozen) sfx('freeze');
}
// окна выбора ждут, пока закончится показ: least — самое меньшее, most — дольше не ждём, даже если показ затянулся.
// Возвращает «показ закончился». Новое действие ставит своё ожидание вместо прежнего
function sheetsWait(least, most) {
  const k = ++SOT_N, t0 = performance.now();
  App.sotWait = k;
  const open = () => {
    if (App.sotWait !== k) return;
    if (App.screen !== 'game') { App.sotWait = 0; return; }
    if (sheetOpen() || drag) { setTimeout(open, 400); return; } // человек сам открыл окно или тащит карточку — подождём
    App.sotWait = 0;
    gameSheets(App.view);
  };
  setTimeout(open, most);
  return () => setTimeout(open, Math.max(RM() ? 150 : 250, least - (performance.now() - t0)));
}
function dealIn(el, i, rm) {
  const delay = (rm ? 30 : 75) * i;
  if (!rm) el.animate([{ transform: `translate(${40 + i * 6}px, -58px) rotate(${9 - i * 2}deg) scale(.72)` }, { transform: 'none' }], { duration: 640, delay, easing: SPRING, fill: 'backwards' });
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, delay, fill: 'backwards' });
}

// ---------- лучи и эффекты героев ----------
// у каждого героя свой цвет, снаряд и звук силы
const HERO_FX = {
  // Северяне
  odin: { c: '#B9A7FF', beam: 'raven', snd: 'raven' },
  thor: { c: '#9FE0FF', beam: 'lightning', snd: 'thunder' },
  hel: { c: '#B07CFF', beam: 'dark', snd: 'dark' },
  freya: { c: '#FFC94A', beam: 'orb', snd: 'bank' },
  // Нежить
  amaterasu: { c: '#8FE0B0', beam: 'dark', snd: 'dirge1' },
  susanoo: { c: '#C08BFF', beam: 'dark', snd: 'dark' },
  izanami: { c: '#9FD8C0', beam: 'dark', snd: 'dirge1' },
  gretta: { c: '#A8E89A', beam: 'dark', snd: 'dark' },
  // Ковен
  tonatiuh: { c: '#C77BFF', beam: 'dark', snd: 'brew' },
  tlaloc: { c: '#6FD3FF', beam: 'orb', snd: 'rain' },
  xochiquetzal: { c: '#FF8FC8', beam: 'leaf', snd: 'flower' },
  jadwiga: { c: '#B08CFF', beam: 'dark', snd: 'venom' },
  // Маги
  morrigan: { c: '#8FB8FF', beam: 'raven', snd: 'raven' },
  dagda: { c: '#FFD86B', beam: 'orb', snd: 'spell' },
  selina: { c: '#BFE6FF', beam: 'ray', snd: 'discover' },
  thoth: { c: '#9FE6D0', beam: 'orb', snd: 'discover' },
  // Гномы
  hilda: { c: '#A9C4DA', beam: 'orb', snd: 'kw' },
  grimbold: { c: '#C9D2DA', beam: 'rock', snd: 'rock' },
  torvald: { c: '#FFC94A', beam: 'orb', snd: 'forge' },
  brigitta: { c: '#D9C2A0', beam: 'rock', snd: 'build' },
  // Гильдия
  konrad: { c: '#FFB347', beam: 'orb', snd: 'forge' },
  matias: { c: '#F2C14E', beam: 'orb', snd: 'forge' },
  frederika: { c: '#FF8FC8', beam: 'orb', snd: 'forge' },
  hermes: { c: '#FFD86B', beam: 'orb', snd: 'coin' },
  // Драконы
  rostam: { c: '#FF7A4A', beam: 'fire', snd: 'fire' },
  scheherazade: { c: '#FF9FB4', beam: 'orb', snd: 'spell' },
  darina: { c: '#FF9A6A', beam: 'fire', snd: 'fire' },
  athena: { c: '#8FB8FF', beam: 'orb', snd: 'kw' },
  // Оборотни
  ranulf: { c: '#E05A47', beam: 'dark', snd: 'howl' },
  rowena: { c: '#8FD86B', beam: 'leaf', snd: 'power' },
  lukan: { c: '#DCE6FF', beam: 'ray', snd: 'howl' },
  veles: { c: '#8FD86B', beam: 'leaf', snd: 'buff' },
  // Разбойники
  reynar: { c: '#A5D06A', beam: 'leaf', snd: 'arrow' },
  marika: { c: '#F2C14E', beam: 'orb', snd: 'coin' },
  zhil: { c: '#A5D06A', beam: 'arrow', snd: 'arrow' },
  maui: { c: '#FF8A5A', beam: 'orb', snd: 'steal' },
  // Вампиры
  kazimir: { c: '#F0607A', beam: 'dark', snd: 'dark' },
  lucrezia: { c: '#E8508A', beam: 'dark', snd: 'venom' },
  severin: { c: '#E8A0B4', beam: 'dark', snd: 'leech' },
  hercules: { c: '#FF9F43', beam: 'orb', snd: 'power' },
};
const hfx = (h) => HERO_FX[h] || { c: '#FFE07A', beam: 'orb', snd: 'power' };

// снаряд от точки a к точке b; обещание сбывается в момент попадания
function fxBeam(a, b, o) {
  o = o || {};
  const ms = o.ms || 450, style = o.style || 'orb', col = o.color || '#FFE07A';
  if (!a || !b) return Promise.resolve();
  if (style === 'lightning') return fxLightning(a, b, col, ms);
  if (style === 'ray') return fxRay(a, b, col, ms);
  if (style === 'raven') return fxRaven(a, b, ms);
  const d = fxEl('beam ' + style, a.x, a.y, style === 'icon' && o.icon ? glyph(o.icon) : '');
  d.style.setProperty('--c', col);
  const dx = b.x - a.x, dy = b.y - a.y;
  const arc = style === 'arrow' ? 0 : style === 'rock' ? 120 : style === 'fire' ? 55 : Math.min(60, 20 + Math.hypot(dx, dy) * 0.12);
  const rot = style === 'arrow' ? (Math.atan2(dy, dx) * 180) / Math.PI : 0;
  const frames = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    const s = (style === 'rock' ? 1.5 : style === 'fire' ? 1.25 : 1) * (k === 0 ? 0.55 : 1);
    frames.push({ transform: `translate(calc(-50% + ${(dx * k).toFixed(1)}px), calc(-50% + ${(dy * k - arc * 4 * k * (1 - k)).toFixed(1)}px)) rotate(${rot.toFixed(1)}deg) scale(${s})`, offset: k });
  }
  const an = d.animate(frames, { duration: ms, easing: style === 'arrow' ? 'cubic-bezier(.5,0,1,1)' : 'cubic-bezier(.35,0,.7,1)', fill: 'forwards' });
  const tc = style === 'fire' ? '#FF8A3D' : style === 'rock' ? 'rgba(170,140,100,.8)' : col;
  // хвост: место снаряда считаем по той же дуге, что и сам полёт (без замеров страницы)
  const t0 = performance.now();
  const trail = RM() ? 0 : setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    const x = a.x + dx * k, y = a.y + dy * k - arc * 4 * k * (1 - k);
    fxBurst(x, y, tc, style === 'fire' ? 2 : 1, style === 'fire' ? 20 : 12, 360);
    if (style === 'sleep' && Math.random() < 0.3) fxFloat(x, y, 'z', 'sleep', 600);
  }, 70);
  return an.finished.catch(() => {}).then(() => {
    clearInterval(trail);
    d.remove();
    fxBurst(b.x, b.y, col, style === 'fire' || style === 'rock' ? 16 : 10, style === 'rock' ? 50 : 36, 420);
    if (style === 'fire' || style === 'rock') fxRing(b.x, b.y, 80, col, 380, 5);
    if (style === 'icon') fxRing(b.x, b.y, 64, col, 420, 4);
  });
}
// молния зигзагом. Рисунок — размером с саму молнию, сияние — широкой линией: во весь экран и с размытием
// три молнии сразу занимали на телефоне больше 100 МБ видеопамяти
function fxLightning(a, b, col, ms) {
  const n = 9, pts = [], pad = 44, x0 = Math.min(a.x, b.x) - pad, y0 = Math.min(a.y, b.y) - pad, W = Math.ceil(Math.abs(a.x - b.x) + 2 * pad), H = Math.ceil(Math.abs(a.y - b.y) + 2 * pad);
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  for (let i = 0; i <= n; i++) {
    const k = i / n, j = i === 0 || i === n ? 0 : (Math.random() * 2 - 1) * Math.min(26, len * 0.08);
    pts.push(`${(a.x - x0 + dx * k + nx * j).toFixed(1)},${(a.y - y0 + dy * k + ny * j).toFixed(1)}`);
  }
  const d = fxEl('zz', x0, y0, `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts.join(' ')}" stroke="#BFEFFF" stroke-width="20" opacity=".28"/><polyline points="${pts.join(' ')}" stroke="${col}" stroke-width="9" opacity=".55"/><polyline points="${pts.join(' ')}" stroke="#fff" stroke-width="3"/></svg>`);
  fxRun(d, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0.25, offset: 0.2 }, { opacity: 1, offset: 0.32 }, { opacity: 0.8, offset: 0.6 }, { opacity: 0 }], { duration: ms * 1.3 });
  if (!RM()) {
    const fl = fxEl('fxflash', 0, 0);
    fxRun(fl, [{ opacity: 0.35 }, { opacity: 0 }], { duration: ms * 0.6 });
  }
  return sleep(ms * 0.35).then(() => { fxBurst(b.x, b.y, col, 14, 46, 420); fxRing(b.x, b.y, 90, col, 400, 5); });
}
// луч света: прямая полоса вырастает от героя к цели
function fxRay(a, b, col, ms) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const d = fxEl('ray', a.x, a.y);
  d.style.width = len + 'px';
  d.style.setProperty('--c', col);
  const rot = (Math.atan2(dy, dx) * 180) / Math.PI;
  fxRun(d, [
    { transform: `translateY(-50%) rotate(${rot}deg) scaleX(0)`, opacity: 1 },
    { transform: `translateY(-50%) rotate(${rot}deg) scaleX(1)`, opacity: 1, offset: 0.45 },
    { transform: `translateY(-50%) rotate(${rot}deg) scaleX(1)`, opacity: 0 },
  ], { duration: ms * 1.4, easing: 'ease-out' });
  return sleep(ms * 0.6).then(() => fxSun(b.x, b.y, 70, col, 600));
}
// солнце с лучами
function fxSun(x, y, size, col, ms) {
  const d = fxEl('sun', x, y);
  d.style.width = d.style.height = size + 'px';
  d.style.setProperty('--c', col);
  return fxRun(d, [
    { transform: 'translate(-50%, -50%) scale(.3) rotate(0)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1.1) rotate(25deg)', opacity: 1, offset: 0.35 },
    { transform: 'translate(-50%, -50%) scale(1.4) rotate(60deg)', opacity: 0 },
  ], { duration: ms || 700, easing: 'ease-out' });
}
// ворон летит дугой, взмахивая крыльями
const RAVEN_SVG = '<svg viewBox="0 0 64 40"><path d="M2 14c10-2 18 2 24 9 2-6 6-9 12-9l6-6 2 5 8 1-8 4c-1 7-6 12-14 14l6 8-10-6c-8 1-14-2-18-7-2-6 0-9-8-13z"/></svg>';
function fxRaven(a, b, ms) {
  const d = fxEl('raven', a.x, a.y, RAVEN_SVG);
  const dx = b.x - a.x, dy = b.y - a.y, flip = dx < 0 ? -1 : 1;
  const frames = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    frames.push({ transform: `translate(calc(-50% + ${dx * k}px), calc(-50% + ${dy * k - 70 * 4 * k * (1 - k)}px)) scaleX(${flip}) scale(${0.6 + 0.6 * Math.sin(Math.PI * k)})`, offset: k, opacity: k === 1 ? 0 : 1 });
  }
  fxRun(d, frames, { duration: ms * 1.3, easing: 'ease-in-out' });
  const svg = d.firstChild;
  if (!RM()) svg.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.35)' }, { transform: 'scaleY(1)' }], { duration: 220, iterations: Math.ceil((ms * 1.3) / 220) });
  return sleep(ms * 1.1).then(() => fxBurst(b.x, b.y, '#B9A7FF', 10, 34, 420));
}
// полная луна: диск с ореолом всплывает и гаснет
function fxMoon(x, y, size, ms) {
  const d = fxEl('moonfx', x, y);
  d.style.width = d.style.height = size + 'px';
  return fxRun(d, [
    { transform: 'translate(-50%, -30%) scale(.5)', opacity: 0 },
    { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.35 },
    { transform: 'translate(-50%, -52%) scale(1.03)', opacity: 1, offset: 0.7 },
    { transform: 'translate(-50%, -60%) scale(1.1)', opacity: 0 },
  ], { duration: ms || 1100, easing: 'ease-out' });
}
// крылья (Возрождение, Спасение)
function fxWings(x, y, size, col, ms) {
  const wing = (s) => `<svg viewBox="0 0 60 50" style="transform:scaleX(${s})"><path d="M58 44C40 40 18 30 4 6c10 4 18 6 24 6-4 2-6 4-6 6 8 0 14 2 18 6-4 1-6 3-6 5 8 1 16 6 24 15z"/></svg>`;
  const d = fxEl('wings', x, y, wing(1) + wing(-1));
  d.style.width = size + 'px';
  d.style.setProperty('--c', col);
  return fxRun(d, [
    { transform: 'translate(-50%, -60%) scale(.3)', opacity: 0 },
    { transform: 'translate(-50%, -60%) scale(1.05)', opacity: 1, offset: 0.35 },
    { transform: 'translate(-50%, -75%) scale(1.2)', opacity: 0 },
  ], { duration: ms || 900, easing: 'ease-out' });
}
// сила героя у портрета: вспышка его цвета и особый знак
function heroFx(hero, el, label) {
  if (!el) return;
  const h = hfx(hero), c = ctr(el), w = Math.max(40, c.r.width);
  fxGlow(el, h.c, 800);
  fxRing(c.x, c.y, w * 2.2, h.c, 700, 4);
  fxBurst(c.x, c.y, h.c, 12, w * 1.2, 700);
  if (hero === 'lukan') fxMoon(c.x, c.y, w * 2.2, 1100);
  if (hero === 'xochiquetzal') fxBurst(c.x, c.y, '#FFC4E1', 16, w * 1.7, 1000);
  if (['izanami', 'hel', 'amaterasu', 'susanoo'].includes(hero)) fxBurst(c.x, c.y, 'rgba(60,30,90,.85)', 14, w * 1.6, 1100);
  if (hero === 'thor' && !RM()) for (let i = 0; i < 3; i++) setTimeout(() => fxLightning({ x: c.x + (Math.random() * 2 - 1) * w, y: c.y - w * 1.3 }, { x: c.x, y: c.y }, h.c, 220), i * 120);
  if (label) {
    // надпись — рядом с портретом, но не у самого края экрана (там её обрезает)
    const lx = Math.min(Math.max(c.x, 80 + w * 0.6), window.innerWidth - 80), ly = c.y < 90 ? c.y + c.r.height * 0.95 : c.y - c.r.height * 0.55;
    fxFloat(lx, ly, label, 'hero', 1400).effect.target.style.setProperty('--c', h.c);
  }
  sfx(h.snd);
}

// ---------- журнал «кто кого усилил» в таверне ----------
function tavCard(u) { return u == null ? null : $(`#game .zone .card[data-u="${u}"]`); }
function fxlSource(me, s, prev) {
  if (s === 'hero') { const b = $('#bPow'); return b ? ctr(b) : null; }
  if (s === 'guest') { const b = $('#bMods'); return b ? ctr(b) : null; } // гость таверны
  const el = tavCard(s);
  if (el) return Object.assign(ctr(el), { el });
  const p = prev && prev.cards && prev.cards.get(String(s));
  return p ? { x: p.r.left + p.r.width / 2, y: p.r.top + p.r.height / 2, r: p.r } : null;
}
// попадание: число над карточкой, вспышка, звук
function fxlHit(x, el, opt) {
  const c = el ? ctr(el) : null;
  if (x.k === 'buff') {
    if (!c) return;
    fxFloat(c.x, c.y, `+${x.a}/+${x.h}`, 'buf', 1200);
    fxGlow(el, 'rgba(90,210,120,.9)', 750);
    fxRing(c.x, c.y, c.r.width * 1.3, 'rgba(90,210,120,.9)', 600, 3);
    fxBurst(c.x, c.y, 'rgba(150,240,170,.95)', 8, c.r.width * 0.7, 600);
    for (const w of ['atk', 'hp']) { const st = $('.st.' + w, el); if (st && (w === 'atk' ? x.a : x.h)) st.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 420 }); }
    sfx('buff');
  } else if (x.k === 'give' || x.k === 'dr') {
    if (!c) return;
    const key = x.k === 'dr' ? 'k_dr' : 'k_' + x.kw;
    const col = x.k === 'dr' ? '#B07CFF' : (KW_FX[x.kw] || [0, '#FFD66B'])[1];
    fxBadge(c.x, c.y, key, col, 800);
    fxRing(c.x, c.y, c.r.width * 1.3, col, 600, 4);
    fxFloat(c.x, c.y - c.r.height * 0.2, x.k === 'dr' ? 'Посмертие' : KW[x.kw] ? KW[x.kw].name : '', 'buf', 1200);
    if (x.kw === 'reborn') fxWings(c.x, c.y, c.r.width * 1.6, col, 900);
    sfx('kw');
  } else if (x.k === 'gold' || x.k === 'free' || x.k === 'roll' || x.k === 'disc') {
    if (c) fxBurst(c.x, c.y, '#F2C14E', 10, 40, 600);
    if (x.k === 'gold' && c) fxFloat(c.x, c.y + 14, '+' + x.n, 'coin', 1100);
    if (x.k === 'free' && c) fxFloat(c.x, c.y + 14, 'Бесплатно', 'coin', 1100);
    if (x.k === 'disc' && c) fxFloat(c.x, c.y + 14, '−1', 'coin', 1100);
    sfx(x.k === 'roll' ? 'roll' : 'coin');
  } else if (x.k === 'card' && c) {
    fxRing(c.x, c.y, c.r.width * 1.6, opt && opt.color || '#7FD07F', 600, 4);
  } else if (x.k === 'sum' && c) {
    // призыв: существо появляется из вспышки
    fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(200,170,255,.95)', 650, 5);
    fxBurst(c.x, c.y, '#E6D4FF', 12, c.r.width, 650);
    fxFloat(c.x, c.y - c.r.height * 0.25, 'Призыв', 'buf', 1000);
    sfx('summon');
  } else if (x.k === 'quest' && c) {
    fxRing(c.x, c.y, 90, 'rgba(176,124,255,.95)', 800, 6);
    fxBurst(c.x, c.y, '#E6D4FF', 16, 70, 800);
    fxFloat(c.x, c.y + 24, 'Подвиг выполнен!', 'hero', 1800);
    sfx('discover');
  } else if (x.k === 'perk' && c) {
    fxRing(c.x, c.y, 60, 'rgba(255,214,102,.95)', 650, 4);
    if (x.id !== 'g_t7') fxFloat(c.x, c.y + 24, PERK[x.id] ? PERK[x.id].name : 'Дар', 'coin', 1500);
    else if (App.view) { const b = $('#bUp'); if (b) fxGlow(b, 'rgba(255,214,102,.9)', 1400); toast(`7-й уровень открыт. ${keyNote(App.view.me)}`, 4000); }
    sfx('coin');
  } else if (x.k === 'eat' && c) {
    fxFloat(c.x, c.y, `+${x.a}/+${x.h}`, 'buf', 1200);
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(110,160,255,.95)', 700, 5);
    fxGlow(el, 'rgba(110,160,255,.95)', 800);
    fxFloat(c.x, c.y - c.r.height * 0.35, 'Поглощает', 'hero', 1200);
    sfx('merge');
  } else if (x.k === 'merge' && c) {
    fxFloat(c.x, c.y, `+${x.a}/+${x.h}`, 'buf', 1200);
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(120,230,150,.95)', 700, 5);
    fxGlow(el, 'rgba(120,230,150,.95)', 800);
    fxFloat(c.x, c.y - c.r.height * 0.35, 'Слияние', 'hero', 1200);
    sfx('merge');
  } else if (x.k === 'bank' && c) {
    fxBurst(c.x, c.y, '#F2C14E', 10, 40, 600);
    fxFloat(c.x, c.y + 14, `+${x.n} в след. ход`, 'coin', 1300);
    sfx('bank');
  } else if (x.k === 'cheap' && c) {
    fxRing(c.x, c.y, Math.min(260, c.r.width * 0.5), 'rgba(120,230,150,.8)', 600, 4);
    fxFloat(c.x, c.y, `Скидка −${x.n}`, 'coin', 1200);
    sfx('coin');
  } else if (x.k === 'relic' && c) {
    fxBadge(c.x, c.y, 'i_relic', '#F2B92E', 900);
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(255,214,102,.95)', 700, 5);
    fxGlow(el, 'rgba(255,214,102,.95)', 850);
    fxFloat(c.x, c.y - c.r.height * 0.3, RELIC[x.id] ? RELIC[x.id].name : 'Реликвия', 'hero', 1500);
    sfx('discover');
  } else if (x.k === 'equip' && c) {
    // вещь надета
    fxBadge(c.x, c.y, 'i_item', '#D9934A', 900);
    fxRing(c.x, c.y, c.r.width * 1.4, 'rgba(217,147,74,.95)', 650, 5);
    fxGlow(el, 'rgba(255,190,110,.95)', 800);
    fxFloat(c.x, c.y - c.r.height * 0.3, ITEM[x.id] ? ITEM[x.id].name : 'Вещь', 'hero', 1300);
    sfx('forge');
  } else if (x.k === 'fine' && c) {
    // вторая такая же вещь — отличная
    fxBadge(c.x, c.y, 'i_star', '#FFD24A', 900);
    fxRing(c.x, c.y, c.r.width * 1.6, 'rgba(255,210,74,.95)', 700, 6);
    fxBurst(c.x, c.y, '#FFE9A0', 16, c.r.width, 750);
    fxGlow(el, 'rgba(255,214,102,.95)', 850);
    fxFloat(c.x, c.y - c.r.height * 0.3, `${ITEM[x.id] ? SHORT_NAME[x.id] || ITEM[x.id].name : 'Вещь'} — отличная`, 'hero', 1500);
    sfx('golden');
  } else if (x.k === 'set' && c) {
    // собран комплект вещей
    fxRing(c.x, c.y, c.r.width * 1.8, 'rgba(255,190,110,.95)', 800, 6);
    fxGlow(el, 'rgba(255,214,102,.95)', 950);
    fxFloat(c.x, c.y - c.r.height * 0.12, 'Комплект: ' + SETS[x.id].name, 'hero', 1800);
    sfx('up');
  } else if (x.k === 'scroll' && c) {
    fxBadge(c.x, c.y, 'i_scroll', '#6FA8FF', 900);
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(111,168,255,.95)', 700, 5);
    fxGlow(el, 'rgba(150,190,255,.95)', 850);
    fxFloat(c.x, c.y - c.r.height * 0.3, SCROLL[x.id] ? SCROLL[x.id].name : 'Свиток', 'hero', 1500);
    sfx('spell');
  } else if (x.k === 'drink' && c) {
    fxBadge(c.x, c.y, 'i_pot', '#A46BE0', 900);
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(164,107,224,.95)', 700, 5);
    fxBurst(c.x, c.y, '#D9B8FF', 14, c.r.width * 0.9, 750);
    fxGlow(el, 'rgba(190,140,255,.95)', 850);
    sfx('brew');
  } else if (x.k === 'brew' && c) {
    // Котёл закипел: зелье в руке
    fxRing(c.x, c.y, c.r.width * 1.9, 'rgba(164,107,224,.95)', 850, 6);
    fxBurst(c.x, c.y, '#D9B8FF', 20, c.r.width * 1.3, 900);
    fxFloat(c.x, c.y - c.r.height * 0.3, 'Зелье готово!', 'hero', 1700);
    sfx('brew');
  } else if (x.k === 'pot' && c) {
    fxRing(c.x, c.y, 60, 'rgba(164,107,224,.95)', 650, 4);
    fxBurst(c.x, c.y, '#D9B8FF', 8, 36, 600);
    fxFloat(c.x, c.y + 16, `В Котле ${x.n} из ${x.need}`, 'buf', 1300);
    sfx('kw');
  } else if (x.k === 'bury' && c) {
    fxRing(c.x, c.y, 60, 'rgba(169,180,201,.95)', 650, 4);
    fxFloat(c.x, c.y + 16, 'На Кладбище: ' + (CARD[x.id] ? SHORT_NAME[x.id] || CARD[x.id].name : x.n), 'buf', 1500);
    sfx('dark');
  } else if (x.k === 'moon' && c) {
    fxMoon(c.x, c.y + 26, 96, 1300);
    fxFloat(c.x, c.y + 20, 'Полнолуние', 'hero', 1600);
    sfx('howl');
  } else if (x.k === 'nf' && c) {
    // заклинание «в этом бою»: стол запомнил его до конца боя
    fxRing(c.x, c.y, 80, 'rgba(224,124,196,.95)', 700, 5);
    fxGlow($('#zBoard'), 'rgba(224,124,196,.9)', 1000);
    fxFloat(innerWidth / 2, ctr($('#zBoard')).y, 'В этом бою', 'hero', 1500);
    sfx('spell');
  } else if (x.k === 'fed' && c) {
    fxBadge(c.x, c.y, 't_pe', '#FF9A4A', 800);
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(255,138,46,.95)', 650, 5);
    fxGlow(el, 'rgba(255,154,74,.95)', 800);
    fxFloat(c.x, c.y - c.r.height * 0.3, 'Сыт', 'hero', 1200);
    sfx('fire');
  } else if (x.k === 'off' && c) {
    fxRing(c.x, c.y, c.r.width * 1.4, 'rgba(217,147,74,.95)', 600, 4);
    fxFloat(c.x, c.y - c.r.height * 0.3, 'Снято: ' + (SHORT_NAME[x.id] || ITEM[x.id].name), 'hero', 1400);
    sfx('forge');
  } else if (x.k === 'turn' && c) {
    fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(200,162,255,.95)', 750, 6);
    fxBurst(c.x, c.y, '#D9C2FF', 16, c.r.width, 750);
    fxFloat(c.x, c.y - c.r.height * 0.35, 'Превращение: ' + (SHORT_NAME[x.id] || (CARD[x.id] ? CARD[x.id].name : '')), 'hero', 1500);
    sfx('summon');
  } else if (x.k === 'egg' && c) {
    fxFloat(c.x, c.y + 16, 'Яйцо съело: ' + (CARD[x.id] ? CARD[x.id].name : ''), 'hero', 1700);
    sfx('merge');
  } else if (x.k === 'deal' && c) {
    fxRing(c.x, c.y, Math.min(260, c.r.width * 0.5), 'rgba(224,64,90,.9)', 700, 5);
    fxFloat(c.x, c.y, 'Существа — за здоровье', 'hero', 1600);
    sfx('dark');
  } else if (x.k === 'mirror' && c) {
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(200,162,255,.95)', 700, 5);
    fxFloat(c.x, c.y - c.r.height * 0.3, 'Отражение', 'hero', 1300);
    sfx('spell');
  } else if (x.k === 'cry' && c) {
    fxRing(c.x, c.y, c.r.width * 1.4, 'rgba(255,214,102,.95)', 650, 4);
    fxFloat(c.x, c.y - c.r.height * 0.3, 'Клич ещё раз', 'hero', 1300);
    sfx('power');
  } else if ((x.k === 'bleed' || x.k === 'hheal') && c) {
    // здоровье героя: заплатили или вернули
    const good = x.k === 'hheal';
    fxRing(c.x, c.y, 70, good ? 'rgba(111,224,138,.95)' : 'rgba(224,64,90,.95)', 600, 4);
    fxFloat(c.x, c.y + 14, `${good ? '+' : '−'}${x.n} здоровья`, good ? 'buf' : '', 1300);
    if (!good) fxShake(el, 5, 260);
    sfx(good ? 'buff' : 'sac');
  } else if (x.k === 'full' && c) {
    // лечить нечего — так и скажем, а не молчим
    fxFloat(c.x, c.y + 14, 'Здоровье полное', '', 1400);
  } else if (x.k === 'lost' && c) {
    // карта не поместилась в руку
    fxFloat(c.x, c.y, 'Карта ждёт', '', 1800);
    fxShake(el, 5, 260);
    sfx('sac');
  } else if (x.k === 'grow2' && c) {
    fxRing(c.x, c.y, c.r.width * 2, 'rgba(255,224,122,.95)', 800, 5);
    fxBurst(c.x, c.y, '#FFE07A', 18, c.r.width * 1.3, 900);
    sfx('golden');
  } else if (x.k === 'find' && c) {
    fxRing(c.x, c.y, Math.min(240, c.r.width * 0.4), 'rgba(255,214,102,.9)', 600, 4);
    sfx('discover');
  }
}
// показать карту крупно: какое заклинание сработало, кого поглотили. Появляется у (x, y), висит и гаснет
// (или улетает к to — например, поглощённое влетает в того, кто поглотил). Возвращает обещание конца.
function fxShowCard(m, x, y, label, ms, to) {
  ms = ms || 1300;
  const ref = $('#game .zone .card');
  const rw = ref ? ref.getBoundingClientRect().width : 90;
  const w = Math.round(Math.min(150, Math.max(84, rw * 1.3)));
  const el = htmlEl(cardHTML(m));
  el.removeAttribute('id');
  el.classList.add('fxcard', 'fxshow');
  el.style.setProperty('--cw', w + 'px');
  if (ref) el.style.setProperty('--cr', getComputedStyle(ref).getPropertyValue('--cr') || '1.28');
  el.style.width = w + 'px';
  fxLayer().appendChild(el);
  const h = el.getBoundingClientRect().height || w * 1.3;
  const L = Math.max(6, Math.min(window.innerWidth - w - 6, x - w / 2)), T = Math.max(30, Math.min(window.innerHeight - h - 6, y - h / 2));
  el.style.left = L + 'px'; el.style.top = T + 'px';
  if (label) {
    const t = fxEl('cardlbl', L + w / 2, T - 4);
    t.textContent = label;
    fxRun(t, [{ opacity: 0, transform: 'translate(-50%, -100%) scale(.8)' }, { opacity: 1, transform: 'translate(-50%, -100%) scale(1)', offset: 0.12 }, { opacity: 1, transform: 'translate(-50%, -100%) scale(1)', offset: 0.82 }, { opacity: 0, transform: 'translate(-50%, -100%) scale(1)' }], { duration: ms });
  }
  const end = to
    ? { transform: `translate(${(to.x - (L + w / 2)).toFixed(0)}px, ${(to.y - (T + h / 2)).toFixed(0)}px) scale(.25)`, opacity: 0.2 }
    : { transform: 'scale(.92)', opacity: 0 };
  return fxRun(el, [
    { transform: 'scale(.35)', opacity: 0 },
    { transform: 'scale(1.08)', opacity: 1, offset: 0.12 },
    { transform: 'scale(1)', opacity: 1, offset: 0.22 },
    { transform: 'scale(1)', opacity: 1, offset: 0.8 },
    end,
  ], { duration: ms, easing: 'ease-out' }).finished.catch(() => {});
}
// эффект в месте, где карточки уже нет (жертва, сыгранное заклинание): берём её прежнее место.
// Заклинание показывается крупно; повтор (Верховный друид) — «ещё раз». Возвращает обещание конца показа.
function fxlGone(x, prev, sp) {
  const u = x.k === 'sac' ? x.t : x.s;
  const p = prev && prev.cards && prev.cards.get(String(u));
  const cur = !p && tavCard(u); // заклинание из «В начале хода»: источник — существо, оно на месте
  const r = p ? p.r : cur ? cur.getBoundingClientRect() : null;
  if (!r) return Promise.resolve();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (x.k === 'sac') {
    const g = HOLD && HOLD.ghost.get(String(u));
    if (p && !RM()) { const c0 = g || cardClone(p.el, p.r); fxShatter(c0, 650); c0.remove(); } else if (g) g.remove();
    if (g) HOLD.ghost.delete(String(u));
    fxBurst(cx, cy, 'rgba(200,40,40,.9)', 14, r.width, 700);
    fxFloat(cx, cy - r.height * 0.2, 'Жертва', 'spend', 1100);
    sfx('sac');
    return Promise.resolve();
  }
  const col = fxKind(x).c;
  fxRing(cx, cy, r.width * 1.8, col, 800, 5);
  fxBurst(cx, cy, col, 14, r.width * 1.3, 800);
  sfx('spell');
  // заклинание на существо: после показа — кольцо на выбранном существе
  const ring = () => { const t = x.t != null && tavCard(x.t); if (t) { const c = ctr(t); fxRing(c.x, c.y, c.r.width * 1.5, col, 650, 4); } };
  if (CARD[x.id]) return fxShowCard({ u: -1, id: x.id, sp: 1 }, cx, cy - r.height * 0.6, (x.rep ? 'Ещё раз: ' : '') + CARD[x.id].name, (RM() ? 900 : 1500) * Math.max(0.6, sp || 1)).then(ring);
  fxFloat(cx, cy - r.height * 0.3, 'Заклинание', 'hero', 1300).effect.target.style.setProperty('--c', col);
  return sleep(600);
}
// куда летит луч
function fxlTarget(x) {
  if (x.k === 'egg') return $('#bPow');
  if (x.t != null) return tavCard(x.t);
  if (x.k === 'deal') return $('#zShop');
  if (x.k === 'gold') return $('#game .goldb');
  if (x.k === 'free' || x.k === 'roll') return $('#bRoll');
  if (x.k === 'disc') return $('#bUp');
  if (x.k === 'bank') return $('#game .goldb');
  if (x.k === 'cheap') return $('#zShop');
  if (x.k === 'find' || x.k === 'lost') return $('#zHand');
  if (x.k === 'pot') return $('#zShop .lbx.pt') || $('#zShop .lbl');
  if (x.k === 'bury') return $('#zShop .lbx.gr') || $('#zShop .lbl');
  if (x.k === 'nf') return $('#bNf') || $('#zBoard > .lbl');
  if (x.k === 'moon') return $('#zShop .lbx.mn') || $('#zShop .lbl');
  if (x.k === 'bleed' || x.k === 'hheal' || x.k === 'full') return $('#game .hpb');
  if (x.k === 'grow2') return $('#bPow');
  if (x.k === 'perk' || x.k === 'quest') return $('#bMods') || $('#bPow');
  return null;
}
// ---------- экран ждёт показа ----------
// Движок отвечает сразу всем итогом, а показ идёт по очереди. Поэтому на экране — итог минус то, что ещё не показано:
// число меняется в тот миг, когда долетел эффект (решение владельца от 30.12.2026: «анимация прошла, а здоровье не увеличилось»).
// HOLD: pend — ещё не показанные записи журнала, prev — снимок стола до действия, ghost — жертвы, которые ждут на своих местах
let HOLD = null;
const holdSum = (h, k) => sum(h.pend.filter((x) => x.k === k), (x) => x.n || 0);
// существо m без того, что ему ещё не показали
function holdCard(h, m) {
  const l = h.pend.filter((x) => x.t === m.u);
  if (!l.length || m.sp) return m;
  const o = clone(m), cut = (f, n) => { if (n && o[f]) o[f] = o[f].slice(0, Math.max(0, o[f].length - n)); };
  const n = { equip: 0, scroll: 0, dr: 0, relic: 0 };
  for (const x of l) {
    if (x.k === 'buff' || x.k === 'eat' || x.k === 'merge' || x.k === 'turn' || x.k === 'off') { o.atk -= x.a || 0; o.hp -= x.h || 0; }
    if (x.k === 'give') delete o.kw[x.kw];
    if (x.k === 'fed') o.fed = 0;
    if (x.k === 'fine' && o.eq) { const e = o.eq.find((y) => y.id === x.id && y.lv); if (e) e.lv = 0; }
    if (n[x.k] != null) n[x.k]++;
  }
  cut('eq', n.equip); cut('sc', n.scroll); cut('dr', n.dr); cut('rel', n.relic);
  return o;
}
// карточка на экране — по нынешнему m (подсветки и отметки перетаскивания остаются)
const KEEP_CLS = ['flash', 'drag-src', 'merge-tgt', 'sp-ok', 'sp-no', 'sp-tgt'];
function drawCard(el, m, old) {
  const n = old || htmlEl(cardHTML(m)), keep = KEEP_CLS.filter((k) => el.classList.contains(k));
  if (zoneOf(el) === 'shop') { for (const w of ['atk', 'hp']) { setSt(el, w, m[w]); } return; } // в витрине на карточке ещё и цена
  el.className = [n.className].concat(keep.filter((k) => !n.classList.contains(k))).join(' ');
  // рисунок тот же — оставляем прежнюю картинку: новая на миг мигнула бы пустой
  const art = !old && !el.oldArt && $('.art', el), n2 = art && $('.art', n);
  if (art && n2) { n2.replaceWith(art); el.replaceChildren(...n.childNodes); } else el.innerHTML = n.innerHTML;
  el.oldArt = !!old;
  if (old) for (const w of ['atk', 'hp']) { setSt(el, w, m[w]); }
}
// здоровье, броня, золото, Луна, Котёл и Кладбище в шапке — по виду игрока me
function drawPlayer(v, me) {
  const h = $('#game .hpb'), g = $('#game .gtop'), l = $('#game #lb .lbi.me .lbh'), z = $('#zShop > .lbl');
  if (h) h.innerHTML = hpbHTML(me);
  if (g) g.innerHTML = goldHTML(me);
  if (l && me.alive !== false) l.textContent = me.hp;
  const chips = stateChips(Object.assign({}, v, { me }));
  if (z && chips.length === $$('.lbx', z).length) z.innerHTML = '<span class="lbw">Таверна</span>' + chips.map((x) => ' ' + x).join('');
}
const PERK_ARMOR = { p_armor: 5, g_armor: 8 };
function holdDraw(h, u) {
  const v = App.view, me = v && v.me;
  if (!me || App.screen !== 'game') return;
  const old = new Map(h.pend.filter((x) => x.k === 'turn').map((x) => [x.t, 1])), fly = new Set(h.pend.filter((x) => FLY[x.k]).map((x) => x.t));
  for (const m of me.board.concat(me.hand, me.shop)) {
    if (!h.us.has(m.u) || (u != null && m.u !== u)) continue;
    const el = tavCard(m.u);
    if (!el) continue;
    const was = old.get(m.u) && h.prev && h.prev.cards && h.prev.cards.get(String(m.u));
    if (!m.sp) drawCard(el, holdCard(h, m), was ? was.el : null);
    el.style.visibility = fly.has(m.u) && h.born.has(m.u) ? 'hidden' : '';
  }
  if (u != null) return;
  const p = h.pend, pots = p.filter((x) => x.k === 'pot'), brew = p.some((x) => x.k === 'brew'), nPot = pots.length ? pots[0].n - (pots[0].d || 1) : brew ? me.potNeed || POT_NEED : -1;
  const nGr = sum(p.filter((x) => x.k === 'bury'), (x) => x.d || 0);
  drawPlayer(v, Object.assign({}, me, {
    hp: me.hp - holdSum(h, 'hheal') + holdSum(h, 'bleed'), gold: me.gold - holdSum(h, 'gold'), bank: Math.max(0, (me.bank || 0) - holdSum(h, 'bank')),
    armor: Math.max(0, (me.armor || 0) - sum(p, (x) => (x.k === 'perk' && PERK_ARMOR[x.id]) || 0)),
    pot: nPot >= 0 ? Array(nPot).fill(0) : me.pot, grave: nGr ? (me.grave || []).slice(nGr) : me.grave, moon: p.some((x) => x.k === 'moon') ? 0 : me.moon,
  }));
}
// карты, которые прилетают: в руку, в витрину, на стол
const FLY = { card: 1, brew: 1, sum: 1 };
function holdStart(me, prev, list) {
  if (HOLD) for (const g of HOLD.ghost.values()) g.remove();
  const h = { pend: list.slice(), prev, ghost: new Map(), us: new Set(list.filter((x) => x.t != null).map((x) => x.t)), born: new Set() };
  for (const x of list) if (FLY[x.k] && x.t != null && !(prev && prev.cards && prev.cards.has(String(x.t)))) h.born.add(x.t);
  HOLD = h;
  holdDraw(h);
  return h;
}
// запись показана: число на экране меняется сейчас
function holdHit(h, x) {
  const i = h.pend.indexOf(x);
  if (i < 0 || HOLD !== h) return;
  h.pend.splice(i, 1);
  holdDraw(h, x.t);
  if (x.t == null || x.k === 'brew') holdDraw(h);
  const el = FLY[x.k] && h.born.has(x.t) && tavCard(x.t);
  if (el && !RM()) el.animate([{ transform: 'scale(.4)', opacity: 0.2 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'ease-out' });
}
function holdEnd(h) {
  for (const g of h.ghost.values()) g.remove();
  if (HOLD !== h) return;
  h.pend = [];
  holdDraw(h);
  HOLD = null;
}
// карточка за краем ленты руки (телефон стоя) — подвинуть ленту, чтобы эффект был виден
function intoView(el) {
  const z = el && el.closest('.zone.hand');
  if (!z || z.scrollWidth <= z.clientWidth + 2) return;
  const a = el.getBoundingClientRect(), b = z.getBoundingClientRect();
  if (a.right > b.right) z.scrollLeft += a.right - b.right + 12; else if (a.left < b.left) z.scrollLeft -= b.left - a.left + 12;
}

// проиграть журнал: по источникам, по очереди. Источник вспыхивает, к каждой цели летит снаряд своего вида
// (значок и цвет — fxKind), заклинание показывается крупно и только потом действует; число меняется, когда снаряд долетел (holdHit).
// Новое действие обрывает прежний показ (FXL_RUN): итог сразу весь на экране. Длинный журнал идёт быстрее (sp).
let FXL_RUN = 0, SOT_N = 0;
function playFxl(me, prev, delay, onEnd) {
  const list = me.fxl || [];
  const sig = list.length ? JSON.stringify([App.ctrl && App.ctrl.gid, App.view && App.view.round, me.gold, me.hand.length, me.board.length, me.shop.length, list]) : '';
  if (!list.length || sig === App.fxlSig) { if (HOLD) holdDraw(HOLD); return new Set(); }
  App.fxlSig = sig;
  const tgt = new Set(list.filter((x) => x.k === 'buff').map((x) => String(x.t)));
  const groups = [];
  for (const x of list) { const g = groups[groups.length - 1]; if (g && g.s === x.s) g.list.push(x); else groups.push({ s: x.s, list: [x] }); }
  const rm = RM(), run = ++FXL_RUN;
  const live = () => run === FXL_RUN && App.screen === 'game';
  const sp = Math.max(0.35, Math.min(1, 4200 / (groups.length * 900 + list.length * 130)));
  const per = Math.max(rm ? 200 : 420, Math.min(rm ? 360 : 700, 2800 / groups.length)) * sp;
  const bms = (rm ? 240 : 560) * Math.max(0.6, sp);
  const h = hfx(me.hero);
  const hold = holdStart(me, prev, list);
  const hit = (x, el, opt) => { holdHit(hold, x); const e = el && el.isConnected ? el : fxlTarget(x); if (e) fxlHit(x, e, opt); };
  (async () => { try {
    await sleep(delay);
    for (const g of groups) {
      if (!live()) return;
      // реликвия летит от кнопки модуля, а не от героя
      const relicG = g.list.every((x) => x.k === 'relic');
      const src = relicG ? ($('#bMods') ? ctr($('#bMods')) : null) : fxlSource(me, g.s, prev);
      const hero = g.s === 'hero' && !relicG;
      const grew = hero && g.list.find((x) => x.k === 'grow2');
      // Дар, Подвиг и прочее «от героя», что не его сила, — без её названия
      const power = hero && !g.list.every((x) => x.k === 'quest' || x.k === 'perk' || x.k === 'gold');
      if (hero && (grew || power)) heroFx(me.hero, $('#bPow .hp-port') || $('#bPow'), grew ? GROW_LIST[grew.id].name : me.grow === 'sec' ? HERO[me.hero].name : (powerOf(me.hero, me.pw) || {}).name || '');
      else if (src && src.el) {
        fxGlow(src.el, 'rgba(255,214,102,.95)', 700);
        fxRing(src.x, src.y, src.r.width * 1.25, 'rgba(255,214,102,.85)', 600, 3);
        if (!rm) src.el.animate([{ transform: 'none' }, { transform: 'translateY(-6px) scale(1.06)', offset: 0.4 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
      }
      await sleep((hero ? 260 : 160) * sp);
      const hits = [];
      for (const x of g.list) {
        if (!live()) return;
        if (x.k === 'spell') { await Promise.all(hits.splice(0)); if (!live()) return; await fxlGone(x, prev, sp); holdHit(hold, x); continue; }
        if (x.k === 'sac') { await Promise.all(hits.splice(0)); if (!live()) return; fxlGone(x, prev); holdHit(hold, x); await sleep(220 * sp); continue; }
        if (x.k === 'sum' && !prev) {
          const sel = tavCard(x.t), m = sel && me.board.find((y) => y.u === x.t);
          if (sel && m) { await Promise.all(hits.splice(0)); if (!live()) return; await fxSummon(m, src || ctr(sel), sel, rm ? 700 : 1000 * Math.max(0.6, sp)); holdHit(hold, x); continue; }
        }
        const el = fxlTarget(x);
        if (!el) { holdHit(hold, x); continue; }
        intoView(el);
        if (x.k === 'eat') {
          // поглощённое влетает в того, кто поглотил, — и только тогда растут числа
          await Promise.all(hits.splice(0));
          if (!live()) return;
          const gh = hold.ghost.get(String(x.e)), p = prev && prev.cards && prev.cards.get(String(x.e));
          if (gh) { gh.remove(); hold.ghost.delete(String(x.e)); }
          if (p) { fxFly(p.el, p.r, ctr(el), rm ? 220 : 520, 0.5); await sleep(rm ? 180 : 430); if (!live()) return; }
          hit(x, el); await sleep(140 * sp); continue;
        }
        if (!src || (src.el && src.el === el)) { hit(x, el); await sleep(120 * sp); continue; }
        const k = fxKind(x);
        const o = hero && power ? { style: h.beam, color: h.c, ms: bms } : { style: 'icon', icon: k.icon, color: k.c, ms: bms };
        hits.push(fxBeam(src, ctr(el), o).then(() => { if (live()) hit(x, el, { color: o.color }); }));
        await sleep((hero ? 120 : 150) * sp);
      }
      await Promise.all(hits);
      await sleep(per * 0.35);
    }
  } finally { if (run === FXL_RUN) holdEnd(hold); if (onEnd) onEnd(); } })().catch((e) => console.error(e));
  return tgt;
}

// ---------- «В конце хода»: перед боем ----------
// Стол показываем таким, каким он был до конца хода, и по очереди проигрываем, что сделало каждое существо.
// Потом — бой. Касание экрана ускоряет.
function showEot(v) {
  const c = App.ctrl, e = v.me.eot;
  App.eotBusy = true;
  const key = c.gid + ':' + e.round;
  const base = App.lastGv && App.lastGv.round === e.round && App.lastGv.me ? App.lastGv : v;
  const pv = Object.assign({}, base, { round: e.round, phase: 'recruit', me: Object.assign({}, base.me, { board: clone(e.board), ready: false, flash: [], fxl: [], disc: null }) });
  const same = App.screen === 'game' && sameBoard(e.board);
  if (!same) { App.eotShow = true; showGame(pv); App.eotShow = false; }
  const game = $('#game');
  if (game) game.classList.add('busy');
  const wn = $('#game .wait-note');
  if (wn) wn.hidden = true;
  closeSheet();
  const board = clone(e.board);
  const E = Object.assign({}, pv.me, { pot: (pv.me.pot || []).slice(), grave: (pv.me.grave || []).slice() }); // шапка: меняется вместе с показом
  const groups = [];
  for (const x of e.log) { const g = groups[groups.length - 1]; if (g && g.s === x.s) g.list.push(x); else groups.push({ s: x.s, list: [x] }); }
  let fast = false;
  const tap = () => { fast = true; };
  if (game) game.addEventListener('pointerdown', tap);
  const rm = RM();
  const spd = (SET.speed || 1) * (rm ? 1.6 : 1);
  // темп показа: спокойный (решение от 15.12.2026 — медленнее и плавнее); скорость боя (×2, ×3) ускоряет и его
  const per = Math.max(480, Math.min(950, 3600 / groups.length)) / spd;
  const wait = (ms) => (fast ? Promise.resolve() : sleep(ms));
  const zb = $('#zBoard');
  const done = () => {
    if (game) game.removeEventListener('pointerdown', tap);
    App.eotBusy = false;
    App.eotDone = key;
    App.update();
  };
  (async () => {
    if (zb) {
      const z = ctr(zb);
      // в правом верхнем углу стола: карточки стоят посередине и почти никогда туда не доходят
      const lbl = fxEl('eotl', z.r.right - 10, z.r.top + 2, `${glyph('k_fx')}<span>В конце хода</span>`);
      fxRun(lbl, [
        { transform: 'translate(-100%, -50%) scale(.7)', opacity: 0 },
        { transform: 'translate(-100%, -50%) scale(1)', opacity: 1, offset: 0.08 },
        { transform: 'translate(-100%, -50%) scale(1)', opacity: 1, offset: 0.9 },
        { transform: 'translate(-100%, -50%) scale(.9)', opacity: 0 },
      ], { duration: per * groups.length + 900 / spd });
    }
    await wait(380 / spd);
    for (const g of groups) {
      if (App.ctrl !== c) { App.eotBusy = false; return; }
      const sEl = tavCard(g.s);
      const src = sEl ? Object.assign(ctr(sEl), { el: sEl }) : null;
      if (src && !fast) {
        fxGlow(sEl, 'rgba(255,214,102,.95)', per * 1.1);
        fxRing(src.x, src.y, src.r.width * 1.35, 'rgba(255,214,102,.9)', per * 0.9, 4);
        sEl.animate([{ transform: 'none' }, { transform: 'translateY(-8px) scale(1.07)', offset: 0.4 }, { transform: 'none' }], { duration: per * 0.9, easing: 'ease-out' });
        sfx('eot');
      }
      await wait(per * 0.3);
      // заклинание и поглощение показываем крупно и по очереди: сначала что сработало, потом его действие
      const hits = [];
      const reveal = async (x) => {
        await Promise.all(hits.splice(0));
        if (fast) return;
        const zb2 = $('#zBoard'), zs = $('#zShop');
        const at = src || (zb2 ? ctr(zb2) : { x: innerWidth / 2, y: innerHeight / 2, r: { height: 0 } });
        if (x.k === 'spell') {
          sfx('spell');
          if (src) fxRing(src.x, src.y, src.r.width * 1.6, '#E39AD0', per, 5);
          await fxShowCard({ u: -1, id: x.id, sp: 1 }, at.x, at.y - (at.r.height || 0) * 0.9, (x.rep ? 'Ещё раз: ' : 'Заклинание: ') + (CARD[x.id] ? CARD[x.id].name : ''), Math.max(x.rep ? 1000 : 1200, per * (x.rep ? 1.6 : 2.2)));
        } else {
          const tEl = tavCard(x.t);
          const from = zs ? ctr(zs) : at;
          const to = tEl ? ctr(tEl) : at;
          const eaten = { u: -1, id: x.eid, atk: x.ta != null ? x.ta : CARD[x.eid].atk, hp: x.th != null ? x.th : CARD[x.eid].hp, kw: {}, g: 0 };
          await fxShowCard(eaten, from.x, from.y, 'Поглощает: ' + CARD[x.eid].name, Math.max(1000, per * 2.2), to);
        }
      };
      const eotHit = (x) => {
        if (x.k === 'spell') return Promise.resolve();
        if (x.t == null) {
          // золото, запас, здоровье, Котёл, скидка — луч к кнопке или полю; число в шапке меняется, когда луч долетел
          const el = fxlTarget(x), land = () => { eotPlayer(E, x); drawPlayer(pv, E); if (!fast && el) fxlHit(x, el.isConnected ? el : fxlTarget(x)); };
          if (!el || fast || !src) { land(); return Promise.resolve(); }
          { const k = fxKind(x); return fxBeam(src, ctr(el), { style: 'icon', icon: k.icon, color: k.c, ms: per * 0.6 }).then(land); }
        }
        // новая карта (вещь, свиток, зелье): показываем крупно, и она улетает в руку
        if ((x.k === 'card' || x.k === 'brew') && !tavCard(x.t)) {
          if (x.k === 'brew') { E.pot = []; drawPlayer(pv, E); }
          const m = (v.me.hand || []).find((y) => y.u === x.t), zh = $('#zHand');
          if (!m || !zh || fast) return Promise.resolve();
          const at = src || ctr(zh);
          sfx(x.k === 'brew' ? 'brew' : CARD[m.id].item ? 'forge' : 'pick');
          return fxShowCard(m, at.x, at.y - (at.r.height || 0) * 0.9, (x.k === 'brew' ? 'Зелье готово' : CARD[m.id].item ? 'Куёт: ' + CARD[m.id].name : 'В руку: ' + CARD[m.id].name), Math.max(900, per * 1.7), ctr(zh));
        }
        if (x.k === 'sac') {
          const i = board.findIndex((y) => y.u === x.t), el = tavCard(x.t);
          if (i >= 0) board.splice(i, 1);
          if (el) {
            if (!fast) { const c0 = ctr(el); fxShatter(el, 650); fxBurst(c0.x, c0.y, 'rgba(200,40,40,.9)', 14, c0.r.width, 700); fxFloat(c0.x, c0.y - c0.r.height * 0.2, 'Жертва', 'spend', 1100); sfx('sac'); }
            el.remove();
          }
          return Promise.resolve();
        }
        const apply = () => {
          const m = board.find((y) => y.u === x.t);
          if (!m) { const hEl = tavCard(x.t); if (hEl && !fast) fxlHit(x, hEl); } // существо в руке
          if (m) {
            if (x.k === 'buff' || x.k === 'eat') { m.atk += x.a; m.hp += x.h; } else if (x.k === 'give') m.kw[x.kw] = 1; else if (x.k === 'dr') (m.dr = m.dr || []).push('x');
            else if (x.k === 'equip') (m.eq = m.eq || []).push({ id: x.id }); else if (x.k === 'scroll') (m.sc = m.sc || []).push(x.id);
            else if (x.k === 'fine') { const e1 = (m.eq || []).find((y) => y.id === x.id && !y.lv); if (e1) e1.lv = 1; }
            else if (x.k === 'turn') { m.id = x.id; m.atk += x.a || 0; m.hp += x.h || 0; const fin = (v.me.board || []).find((y) => y.u === x.t); if (fin && fin.id === x.id) { m.kw = clone(fin.kw); m.g = fin.g; } }
            if (x.k === 'eat' && isTribe(m, 'pe')) m.fed = 1;
            const el = tavCard(x.t);
            if (el) { const n = htmlEl(cardHTML(m)); el.className = n.className; el.innerHTML = n.innerHTML; if (!fast) fxlHit(x, el); }
          }
        };
        const tEl = tavCard(x.t);
        if (fast || !src || !tEl || tEl === sEl) { apply(); return Promise.resolve(); }
        if (x.k === 'eat') { apply(); return Promise.resolve(); }
        { const k = fxKind(x); return fxBeam(src, ctr(tEl), { style: 'icon', icon: k.icon, color: k.c, ms: per * 0.6 }).then(apply); }
      };
      for (const x of g.list) {
        // призыв — по одному: крупно, потом на место
        if (x.k === 'sum') { await Promise.all(hits.splice(0)); await eotSummon(v, x, board, src, fast, Math.max(1000, per * 1.7)); continue; }
        if ((x.k === 'spell' && CARD[x.id]) || (x.k === 'eat' && x.eid && CARD[x.eid])) await reveal(x);
        hits.push(eotHit(x));
        if (x.k !== 'spell') await wait(Math.min(170, per * 0.22)); // снаряды — друг за другом, а не пачкой
      }
      await Promise.all(hits);
      await wait(per * 0.4);
    }
    await wait(520 / spd);
    if (App.ctrl === c) done(); else App.eotBusy = false;
  })().catch((err) => { console.error(err); App.eotBusy = false; App.eotDone = key; App.update(); });
}
// что запись журнала меняет в шапке (показ «В конце хода»)
function eotPlayer(E, x) {
  if (x.k === 'hheal') E.hp += x.n; else if (x.k === 'bleed') E.hp -= x.n;
  else if (x.k === 'gold') E.gold += x.n; else if (x.k === 'bank') E.bank = (E.bank || 0) + x.n;
  else if (x.k === 'pot') E.pot = Array(x.n).fill(0); else if (x.k === 'bury') E.grave = E.grave.concat(Array(x.d || 0).fill(0));
  else if (x.k === 'moon') E.moon = 1; else if (x.k === 'perk') E.armor = (E.armor || 0) + (PERK_ARMOR[x.id] || 0);
}
// призыв в конце хода: на «прежнем» столе призванного ещё нет — ставим его туда, где он будет стоять после хода,
// и показываем крупно над тем, кто призвал (решение от 19.12.2026: «кто призван — не видно»)
function eotSummon(v, x, board, src, fast, ms) {
  const fin = (v.me.board || []).find((y) => y.u === x.t);
  const zb = $('#zBoard');
  if (!fin || !zb || board.some((y) => y.u === x.t)) return Promise.resolve();
  const c = CARD[fin.id], k = fin.g ? 2 : 1;
  const m = Object.assign(clone(fin), { atk: c.atk * k, hp: c.hp * k, kw: Object.fromEntries(cardKw(fin.id, fin.g).map((q) => [q, 1])), dr: [], rel: [], eq: [] });
  // место — как на столе после хода: перед первым из тех, кто там стоит правее
  const order = v.me.board.map((y) => y.u), pos = order.indexOf(x.t);
  const nextU = board.map((y) => y.u).find((u) => order.indexOf(u) > pos);
  const bi = nextU == null ? board.length : board.findIndex((y) => y.u === nextU);
  board.splice(bi, 0, m);
  const el = htmlEl(cardHTML(m));
  const nEl = nextU == null ? null : tavCard(nextU);
  if (nEl && nEl.parentNode === zb) zb.insertBefore(el, nEl); else zb.appendChild(el);
  if (fast) return Promise.resolve();
  return fxSummon(m, src || ctr(zb), el, ms);
}
// призыв: существо крупно над тем, кто призвал, с подписью «Призыв: имя», потом летит на своё место и появляется там
function fxSummon(m, from, el, ms) {
  if (!el || !el.isConnected) return Promise.resolve();
  const to = ctr(el);
  el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ms + 40 }); // само уходит — карточка не останется невидимой
  sfx('summon');
  fxRing(from.x, from.y, (from.r ? from.r.width : 60) * 1.4, 'rgba(200,170,255,.95)', 600, 4);
  const y = from.y - (from.r ? from.r.height * 0.95 : 0);
  return fxShowCard(m, from.x, y, 'Призыв: ' + (CARD[m.id] ? CARD[m.id].name : ''), ms, to).then(() => {
    if (!el.isConnected) return;
    el.style.opacity = '';
    const t = ctr(el);
    if (!RM()) el.animate([{ transform: 'scale(.45)', opacity: 0.3 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'ease-out' });
    fxRing(t.x, t.y, t.r.width * 1.6, 'rgba(200,170,255,.95)', 600, 5);
    fxBurst(t.x, t.y, '#E6D4FF', 12, t.r.width, 600);
  });
}
// на экране уже этот стол (тот же состав и числа)?
function sameBoard(board) {
  const els = $$('#zBoard .card');
  if (els.length !== board.length) return false;
  return board.every((m, i) => els[i].dataset.u === String(m.u) && stOf(els[i], 'atk') === m.atk && stOf(els[i], 'hp') === m.hp);
}

// ---------- список героев слева ----------
// здоровье убывает на глазах, выбывший тускнеет и «падает», следующий соперник подсвечен
function lbSnap() {
  const rects = new Map();
  if (App.screen === 'game') for (const el of $$('#lb .lbi')) rects.set(el.dataset.pl, el.getBoundingClientRect());
  return { prev: App.lbPrev, gid: App.lbGid, round: App.lbRound, rects };
}
function animateLb(v, s) {
  const gid = App.ctrl && App.ctrl.gid;
  App.lbPrev = {};
  for (const p of v.players) App.lbPrev[p.pid] = { hp: p.hp, alive: p.alive };
  App.lbGid = gid; App.lbRound = v.round;
  if (!s || !s.prev || s.gid !== gid) return;
  const rm = RM();
  for (const p of v.players) {
    const el = $(`#lb .lbi[data-pl="${p.pid}"]`), was = s.prev[p.pid];
    if (!el || !was) continue;
    const r0 = s.rects.get(String(p.pid));
    if (r0) {
      const r = el.getBoundingClientRect(), dx = r0.left - r.left, dy = r0.top - r.top;
      if (Math.hypot(dx, dy) > 2) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: rm ? 150 : 500, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
    const port = $('.hp-port', el), hpEl = $('.lbh', el);
    if (was.alive && !p.alive) {
      // выбыл: дрожит, сереет, оседает
      el.animate([
        { opacity: 1, transform: 'none', filter: 'none' },
        { opacity: 1, transform: 'translateX(-3px) rotate(-3deg)', offset: 0.15 },
        { opacity: 1, transform: 'translateX(3px) rotate(3deg)', offset: 0.3 },
        { opacity: 0.7, transform: 'translateY(4px) rotate(-2deg)', filter: 'grayscale(.6)', offset: 0.6 },
        { opacity: 0.38, transform: 'none', filter: 'none' },
      ], { duration: rm ? 300 : 1300, delay: 300, easing: 'ease-in', fill: 'backwards' });
      if (port && !rm) setTimeout(() => { const c = ctr(port); fxBurst(c.x, c.y, 'rgba(90,80,70,.9)', 12, 40, 800); fxRing(c.x, c.y, 70, 'rgba(200,60,50,.8)', 600, 3); }, 500);
      setTimeout(() => sfx('out'), 400);
    } else if (p.alive && p.hp < was.hp && hpEl) {
      const from = was.hp, to = p.hp, steps = Math.min(10, from - to);
      hpEl.textContent = from;
      for (let i = 1; i <= steps; i++) setTimeout(() => { if (hpEl.isConnected) hpEl.textContent = Math.round(from - ((from - to) * i) / steps); }, 350 + (i * (rm ? 200 : 700)) / steps);
      if (port) setTimeout(() => {
        if (!port.isConnected) return;
        const c = ctr(port);
        fxGlow(port, 'rgba(255,80,60,.95)', 700);
        fxShake(el, 4, 350);
        fxFloat(c.x + c.r.width * 0.9, c.y, '−' + (from - to), 'lbd', 1100);
      }, 300);
    }
  }
  // новый раунд: кольцо на следующем сопернике
  if (s.round !== v.round) {
    const o = $('#lb .lbi.opp .hp-port');
    if (o) setTimeout(() => { if (o.isConnected) { const c = ctr(o); fxRing(c.x, c.y, 80, 'rgba(230,70,60,.9)', 800, 4); } }, 700);
  }
}
