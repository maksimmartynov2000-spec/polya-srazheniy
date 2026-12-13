// ===================== ОЖИВЛЕНИЕ: общие эффекты и таверна =====================
// Эффекты рисуются в отдельном слое поверх экрана (#fxl, сквозь него можно нажимать) через Web Animations API.
// «Уменьшение движения» в настройках устройства: анимации короче, без тряски, осколков и искр.

const RM = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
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

// всплывающее число или слово: «−3», «+2/+2», «Эгида»
function fxFloat(x, y, text, cls, ms) {
  const d = fxEl('dmg ' + (cls || ''), x, y);
  d.textContent = text;
  return fxRun(d, [
    { transform: 'translate(-50%, -30%) scale(.6)', opacity: 0 },
    { transform: 'translate(-50%, -70%) scale(1.25)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%, -80%) scale(1)', opacity: 1, offset: 0.5 },
    { transform: 'translate(-50%, -160%) scale(.95)', opacity: 0 },
  ], { duration: ms || 1100, easing: 'ease-out' });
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
// искры во все стороны
function fxBurst(x, y, color, n, dist, ms) {
  if (RM()) return;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6, r = dist * (0.55 + Math.random() * 0.6);
    const s = 4 + Math.random() * 5;
    const d = fxEl('spark', x, y);
    d.style.width = d.style.height = s + 'px';
    d.style.background = color;
    fxRun(d, [
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(.3)`, opacity: 0 },
    ], { duration: (ms || 650) * (0.75 + Math.random() * 0.5), easing: 'cubic-bezier(.15,.7,.35,1)' });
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
// вспышка-подсветка элемента
function fxGlow(el, color, ms) {
  if (!el) return;
  el.animate([
    { filter: 'brightness(1)' },
    { filter: `brightness(1.45) drop-shadow(0 0 12px ${color})`, offset: 0.3 },
    { filter: 'brightness(1)' },
  ], { duration: ms || 700, easing: 'ease-out' });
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

// ---------- таверна ----------
// Перед перерисовкой запоминаем, где были карточки; после — показываем, что изменилось:
// куплено/выставлено/переставлено — карточка плавно переезжает; продано — улетает в таверну;
// новая витрина — карточки выкладываются по одной; усиление — «+1/+1»; тройка — три карточки слетаются в золотую.
function tableSnap() {
  if (!App.tbl) return null;
  if (App.screen !== 'game') return Object.assign({ cards: new Map(), other: true }, App.tbl); // после боя, правил и т. п.
  const cards = new Map();
  for (const el of $$('#game .zone .card')) {
    cards.set(el.dataset.u, { el, r: el.getBoundingClientRect(), zone: zoneOf(el), id: el.dataset.id, g: el.classList.contains('gold'), atk: +($('.st.atk', el) || {}).textContent, hp: +($('.st.hp', el) || {}).textContent });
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
    if (prev && prev.round !== v.round) $$('#zShop .card').forEach((el, i) => dealIn(el, i, rm));
    return;
  }
  const seen = new Set();
  const born = [];
  for (const el of els) {
    const u = el.dataset.u, p = prev.cards.get(u), z = zoneOf(el);
    seen.add(u);
    if (p) {
      const from = drop && String(drop.u) === u ? drop.r : p.r;
      const r = el.getBoundingClientRect();
      const dx = from.left - r.left, dy = from.top - r.top;
      if (Math.hypot(dx, dy) > 2) {
        el.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(${drop && String(drop.u) === u ? 1.08 : 1})` },
          { transform: 'translate(0,0) scale(1.04)', offset: 0.8 },
          { transform: 'none' },
        ], { duration: rm ? 200 : 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
        if (p.zone === 'shop' && z === 'board' && !rm) setTimeout(() => { const c = ctr(el); fxRing(c.x, c.y + c.r.height * 0.3, c.r.width * 1.1, 'rgba(255,215,120,.85)', 520); }, 380);
      }
      const atk = +($('.st.atk', el) || {}).textContent, hp = +($('.st.hp', el) || {}).textContent;
      if (p.id === el.dataset.id && (atk > p.atk || hp > p.hp)) {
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
    parts.forEach((p) => { p.used = true; fxFly(p.el, p.r, to, rm ? 250 : 650, 0.9); });
    el.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(.4)', offset: 0.55 }, { opacity: 1, transform: 'scale(1.25)', offset: 0.8 }, { opacity: 1, transform: 'none' }], { duration: rm ? 350 : 1100, easing: 'ease-out' });
    setTimeout(() => {
      fxRing(to.x, to.y, to.r.width * 2.4, 'rgba(255,214,102,.95)', 900, 5);
      fxBurst(to.x, to.y, '#FFD66B', 22, to.r.width * 1.6, 1000);
      fxFloat(to.x, to.y - to.r.height * 0.3, 'Золотое!', 'gold', 1500);
    }, rm ? 200 : 650);
    el.dataset.done = '1';
  }
  // остальные новые: витрина — выкладывается, в руке — появляется со вспышкой
  let k = 0;
  for (const el of born) {
    if (el.dataset.done) continue;
    if (zoneOf(el) === 'shop') dealIn(el, k++, rm);
    else {
      el.animate([{ opacity: 0, transform: 'translateY(-24px) scale(.7)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: rm ? 200 : 520, easing: 'ease-out' });
      const c = ctr(el);
      fxRing(c.x, c.y, c.r.width * 1.3, 'rgba(255,215,120,.8)', 600);
    }
  }
  // проданные улетают в таверну, старая витрина уходит вниз
  for (const p of gone) {
    if (p.used) continue;
    if (p.zone === 'board' && prev.shopC) {
      fxFly(p.el, p.r, prev.shopC, rm ? 250 : 600, 0.35);
      if (!rm) setTimeout(() => fxBurst(prev.shopC.x, prev.shopC.y, 'rgba(255,214,102,.9)', 10, 50, 600), 550);
    } else if (p.zone === 'shop') {
      const c = cardClone(p.el, p.r);
      fxRun(c, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px) scale(.85)', opacity: 0 }], { duration: rm ? 150 : 300, easing: 'ease-in' });
    }
  }
  // золото
  const dg = me.gold - prev.gold, gb = $('#game .goldb');
  if (dg && gb) {
    const c = ctr(gb);
    fxFloat(c.x, c.y + 6, (dg > 0 ? '+' : '−') + Math.abs(dg), dg > 0 ? 'coin' : 'spend', 1000);
    gb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    if (dg > 0) fxBurst(c.x - 12, c.y, '#F2C14E', 8, 36, 550);
  }
  // улучшение таверны
  if (me.tier > prev.tier) {
    const b = $('#bUp'), z = $('#zShop');
    if (b) { const c = ctr(b); fxBurst(c.x, c.y, '#FFD66B', 16, 70, 900); fxRing(c.x, c.y, 120, 'rgba(255,214,102,.9)', 800, 4); fxGlow(b, 'rgba(255,214,102,.9)', 900); }
    if (z) {
      const c = ctr(z);
      fxEl('tierup', c.x, c.y, `<span class="stars">${'★'.repeat(me.tier)}</span><span>Таверна ${me.tier}-го уровня</span>`);
      fxRun(fxLayer().lastChild, [
        { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1.08)', opacity: 1, offset: 0.2 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.75 },
        { transform: 'translate(-50%, -60%) scale(1)', opacity: 0 },
      ], { duration: rm ? 800 : 1300, easing: 'ease-out' });
    }
  }
  // заморозка
  if (me.frozen && !prev.frozen) {
    const z = $('#zShop');
    if (z) { z.classList.remove('freezing'); void z.offsetWidth; z.classList.add('freezing'); setTimeout(() => z.classList.remove('freezing'), 900); }
  }
  // сила героя
  if (prev.pcan && me.power && me.power.active && !me.power.can) {
    const b = $('#bPow');
    if (b) { const c = ctr(b); fxGlow(b, 'rgba(255,214,102,.9)', 800); fxRing(c.x, c.y, 90, 'rgba(255,214,102,.9)', 700, 4); fxBurst(c.x, c.y, '#FFE6A0', 12, 60, 700); }
  }
}
function dealIn(el, i, rm) {
  el.animate([
    { opacity: 0, transform: rm ? 'none' : 'translateY(-36px) rotate(-7deg) scale(.6)' },
    { opacity: 1, transform: rm ? 'none' : 'translateY(4px) rotate(1deg) scale(1.04)', offset: 0.7 },
    { opacity: 1, transform: 'none' },
  ], { duration: rm ? 180 : 460, delay: (rm ? 30 : 90) * i, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
}
