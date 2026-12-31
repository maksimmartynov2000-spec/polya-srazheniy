// ===================== ЭКРАН БОЯ =====================
// Бой уже посчитан (журнал событий в view.fight.log) — здесь его только показываем шаг за шагом.
// Сверху — соперник, снизу — вы. «×1 / ×2 / ×3» — скорость (выбор запоминается), «Пропустить» — сразу к итогу.
// Поле боя — арена этой партии (44f-arena).

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const htmlEl = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const sigOf = (m) => [m.atk, m.hp, m.g, Object.keys(m.kw || {}).sort().join(), (m.dr || []).length, m.stu || 0, m.rec || 0, m.beast || 0, m.und || 0, m.fed || 0, (m.sc || []).length, (m.eq || []).map((x) => x.id + (x.lv || 0)).join()].join('|');

let FX = null; // текущий показ боя

function showFight(v) {
  const f = v.fight, s = f.side, c = App.ctrl;
  const me = v.me;
  const oppP = f.ghost ? null : v.players.find((p) => p.pid === (s === 0 ? f.b : f.a));
  const opp = f.ghost ? { name: 'Тень: ' + f.ghost.name, hero: f.ghost.hero, hp: null } : { name: oppP ? oppP.name : '—', hero: oppP && oppP.hero, hp: oppP && !oppP.foe ? oppP.hp : null, foe: oppP && oppP.foe ? oppP : null };
  // здоровье до боя: если проиграл — прибавить полученный урон
  const lostMe = f.w === 1 - s, lostOpp = f.w === s;
  // до боя: здоровье и броня
  const pre = f.pre || {};
  const oppId = s === 0 ? f.b : f.a;
  const hpMeBefore = pre[me.pid] ? pre[me.pid][0] : me.hp + (lostMe ? f.dmg : 0);
  const hpOppBefore = opp.hp == null ? null : pre[oppId] ? pre[oppId][0] : opp.hp + (lostOpp ? f.dmg : 0);
  const arMe = pre[me.pid] ? pre[me.pid][1] : 0, arOpp = pre[oppId] ? pre[oppId][1] : 0;
  const arm = (n, id) => `<span class="farm${n ? '' : ' none'}" id="${id}">${glyph('i_armor')}<b>${n}</b></span>`;
  const ar = arenaOf(v);
  bakeArena(ar.id);
  show('fight', `<div class="fight" id="fight">
    <div class="fh top" id="fhOpp">${opp.foe ? foePort(opp.foe) : heroPortrait(opp.hero)}<div class="fn">${esc(opp.name)}</div>${opp.hp == null ? '' : `<div class="fhp">${glyph('i_heart')}<span id="hpOpp">${hpShow(hpOppBefore)}</span>${arm(arOpp, 'arOpp')}</div>`}</div>
    <div class="frow opp" id="fOpp"></div>
    <div class="frow mine" id="fMine"></div>
    <div class="fh bot" id="fhMe">${heroPortrait(me.hero)}<div class="fn">${esc(me.name)}</div><div class="fhp">${glyph('i_heart')}<span id="hpMe">${hpShow(hpMeBefore)}</span>${arm(arMe, 'arMe')}</div></div>
    <div class="fctl"><button type="button" class="tb${SET.speed > 1 ? ' on' : ''}" id="fSpeed" aria-label="Скорость боя: ×${SET.speed || 1}">×${SET.speed || 1}</button><button type="button" class="tb" id="fSkip" aria-label="Пропустить"><span>Пропустить</span><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 11l14 13L7 37zM22 11l14 13-14 13zM37 11h4v26h-4z" fill="currentColor"/></svg></button></div>
  </div>`);
  closeSheet();
  $('#toast').hidden = true;
  layoutFight();
  const init = f.log[0];
  FX = { v, f, s, rows: [init.b[0].map((m) => clone(m)), init.b[1].map((m) => clone(m))], i: 1, skip: false, done: false, after: { me: me.hp, opp: opp.hp, arMe: me.armor || 0, arOpp: oppP ? oppP.armor || 0 : 0 } };
  // кто есть кто: герои сторон, номера существ → карты (снаряд по карте), где погибли (откуда летит Посмертие)
  FX.heroes = { [s]: me.hero, [1 - s]: opp.hero };
  FX.pws = { [s]: me.pw || 0, [1 - s]: oppP ? oppP.pw || 0 : (v.ghost && v.ghost.pw) || 0 }; // какая сила героя выбрана
  // «вторая сила» (рост героя): какая из двух сработала, бой не говорит — подписываем именем героя
  FX.sec = { [s]: me.grow === 'sec', [1 - s]: !!(oppP && oppP.grow === 'sec') };
  FX.ids = {}; FX.pos = {}; FX.src = null; FX.lastAtt = null;
  for (const row of init.b) for (const m of row) FX.ids[m.u] = m.id;
  syncRow(0); syncRow(1);
  FX.out = true;
  if (init.moon && init.moon.some(Boolean)) $('#fight').classList.add('moon'); // полнолуние: лунный свет над полем
  $('#fSpeed').onclick = () => {
    SET.speed = (SET.speed || 1) % 3 + 1; saveSettings(); // ×1 → ×2 → ×3 → ×1
    const b = $('#fSpeed');
    b.textContent = '×' + SET.speed;
    b.classList.toggle('on', SET.speed > 1);
    b.setAttribute('aria-label', 'Скорость боя: ×' + SET.speed);
  };
  $('#fSkip').onclick = () => { if (FX) FX.skip = true; };
  fxLayer().replaceChildren(); // улучшили таверну и сразу в бой: эффекты таверны не остаются поверх боя
  App.fightBusy = true;
  runFight(FX).catch((e) => { console.error(e); finishFight(FX); });
}

function layoutFight() {
  const el = $('#fight');
  if (!el) return;
  // вид — под нынешний экран: телефон могли повернуть посреди боя
  const portrait = innerWidth < innerHeight;
  el.classList.toggle('portrait', portrait);
  el.classList.toggle('two', portrait);
  el.classList.toggle('pp', portrait && innerWidth <= 600); // телефон стоя: ряды по 4
  if (portrait) {
    // экран стоя: у каждой стороны два ряда по 4; первые четыре — ближе к середине
    const W = el.clientWidth - 16;
    const hd = $$('.fh, .fctl', el).reduce((a, x) => a + x.offsetHeight, 0);
    const H = el.clientHeight - hd - 40;
    const byW = W / (4 + 3 * 0.12);
    const byH = H / (4 * 1.42 + 0.4);
    const cw = Math.max(48, Math.min(160, byW, byH));
    const gap = Math.max(8, Math.round(cw * 0.12));
    el.style.setProperty('--cw', cw.toFixed(1) + 'px');
    el.style.setProperty('--gap', gap + 'px');
    el.style.setProperty('--pi', Math.max(4, Math.floor((el.clientWidth - (4 * cw + 3 * gap)) / 2) - 2) + 'px');
    return;
  }
  el.style.removeProperty('--pi');
  // ширина ряда — что осталось между героями слева и кнопками справа (и без полей под вырез экрана)
  const cs = getComputedStyle(el), px = (x) => parseFloat(x) || 0, wide = (s) => Math.max(0, ...$$(s, el).map((x) => x.offsetWidth));
  const W = el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight) - 2 * px(cs.columnGap) - Math.max(76, wide('.fh')) - wide('.fctl') - 8;
  const H = el.clientHeight - 30;
  const gap = H < 430 ? 6 : 10;
  const init = App.view && App.view.fight && App.view.fight.log[0], seats = Math.max(7, ...((init && init.max) || [])); // с Даром «Длинный стол» — 8
  const byW = (W - (seats - 1) * gap) / (seats + 0.2); // кружки атаки и здоровья чуть выступают за край карточки
  const byH = (H / 2 - 30) / 1.28;
  const cw = Math.max(48, Math.min(168, byW, byH));
  el.style.setProperty('--cw', cw.toFixed(1) + 'px');
  el.style.setProperty('--gap', gap + 'px');
}

const rowEl = (side) => (side === FX.s ? $('#fMine') : $('#fOpp'));
function findM(u) {
  for (let side = 0; side < 2; side++) { const i = FX.rows[side].findIndex((m) => m.u === u); if (i >= 0) return { side, i, m: FX.rows[side][i] }; }
  return null;
}
function cardEl(u) { return $(`#fight .card[data-u="${u}"]`); }

// перерисовать ряд, переиспользуя карточки (и плавно сдвинуть их на новые места).
// Изменившуюся карточку обновляем на месте — чтобы не обрывать её анимацию (удар, возврат после атаки).
function syncRow(side) {
  const row = rowEl(side);
  if (!row) return;
  const list = FX.rows[side];
  const old = new Map($$('.card', row).map((el) => [el.dataset.u, el]));
  const first = new Map();
  old.forEach((el, u) => first.set(u, el.getBoundingClientRect()));
  const out = [];
  const fresh = [];
  for (const m of list) {
    const key = String(m.u);
    let el = old.get(key);
    if (!el) {
      el = htmlEl(cardHTML(m));
      el.dataset.sig = sigOf(m);
      fresh.push(el);
    } else if (el.dataset.sig !== sigOf(m)) {
      const n = htmlEl(cardHTML(m));
      el.className = n.className;
      el.innerHTML = n.innerHTML;
      el.dataset.sig = sigOf(m);
    }
    old.delete(key);
    out.push(el);
  }
  row.replaceChildren(...out);
  if (FX.skip) return;
  // начало боя: стороны выходят навстречу друг другу, по карточке; дальше новые существа — призванные
  if (!FX.out) fresh.forEach((el, i) => marchIn(el, side === FX.s ? 1 : -1, i));
  else for (const el of fresh) bornFx(el);
  for (const el of out) {
    const fr = first.get(el.dataset.u);
    if (!fr) continue;
    const r = el.getBoundingClientRect();
    const dx = fr.left - r.left, dy = fr.top - r.top; // в два ряда карточка может перейти и в другой ряд
    if (Math.hypot(dx, dy) > 1) el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: fms(200), easing: SPRING });
  }
}
// Каменная кожа: крошка отскакивает
function fxChips(x, y, w, ms) {
  if (RM()) return;
  for (let i = 0; i < 6; i++) {
    const d = fxEl('chip', x, y), a = -Math.PI * (0.12 + 0.152 * i), r = w * (0.62 + 0.09 * (i % 3)), s = 5 + (i % 3) * 3;
    d.style.width = d.style.height = s + 'px';
    const tx = Math.cos(a) * r, ty = Math.sin(a) * r;
    fxRun(d, [{ transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 }, { transform: `translate(calc(-50% + ${tx * 0.8}px), calc(-50% + ${ty}px)) rotate(${120 + i * 40}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty * 0.45}px)) rotate(${230 + i * 50}deg)`, opacity: 0 }], { duration: ms * 1.4, easing: 'cubic-bezier(.2,.6,.6,1)' });
  }
}
// Вампиризм: кровь струйкой течёт от того, кого ранили, к Вампиру
function fxDrain(u, to) {
  // раненый — последний, кого ударили с другой стороны: в схватке ранен и сам Вампир
  const x = findM(u), f = x && FX.lastHit && FX.lastHit[1 - x.side];
  if (RM() || !f) return;
  const dx = to.x - f.x, dy = to.y - f.y, n = Math.hypot(dx, dy) || 1;
  for (let i = 0; i < 5; i++) {
    const d = fxEl('blood', f.x, f.y), sw = (i - 2) * 9, px = (-dy / n) * sw, py = (dx / n) * sw;
    fxRun(d, [{ transform: 'translate(-50%, -50%) scale(.5)', opacity: 0.2 }, { transform: `translate(calc(-50% + ${dx * 0.45 + px}px), calc(-50% + ${dy * 0.45 + py}px)) scale(1.15)`, opacity: 1, offset: 0.5 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6)`, opacity: 0.9 }], { duration: fms(120), delay: i * fms(14), easing: 'cubic-bezier(.5,0,.7,1)', fill: 'both' });
  }
}
// дыхание дракона: язык пламени тянется от него к цели
function fxFlame(a, b, ms) {
  if (RM()) return;
  const len = Math.hypot(b.x - a.x, b.y - a.y), d = fxEl('flame', a.x, a.y), h = Math.max(46, b.r.width * 0.8);
  d.style.width = len + 'px'; d.style.height = h + 'px';
  const t = `translate(0, -50%) rotate(${((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI).toFixed(1)}deg)`;
  fxRun(d, [{ transform: t + ' scale(.05, .3)', opacity: 0.4 }, { transform: t + ' scale(1, 1)', opacity: 1, offset: 0.45 }, { transform: t + ' scale(1, .9)', opacity: 0.95, offset: 0.72 }, { transform: t + ' scale(1.04, .35)', opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.3,.6,.4,1)' });
}
// Последний удар: тень погибшего сама бросается на врага
async function fxGhost(u, p, to, ms) {
  const m = FX.gone && FX.gone[u];
  if (!m || RM()) return fxBeam(p, to, { style: 'icon', color: '#FF6A4A', icon: 'k_last', ms });
  const c = cardClone(m, p.r), dx = to.x - p.x, dy = to.y - p.y, s = dx > 0 ? 1 : -1;
  c.classList.add('ghostc');
  await fxRun(c, [
    { transform: 'none', opacity: 0 },
    { transform: `translate(${-dx * 0.06}px, ${-dy * 0.06 - 8}px) scale(1.08) rotate(${-s * 5}deg)`, opacity: 0.85, offset: 0.4, easing: 'cubic-bezier(.6,0,.9,.6)' },
    { transform: `translate(${dx * 0.86}px, ${dy * 0.86}px) scale(1.05) rotate(${s * 4}deg)`, opacity: 0.9, offset: 0.9 },
    { transform: `translate(${dx * 0.9}px, ${dy * 0.9}px) scale(1.15)`, opacity: 0 },
  ], { duration: ms * 1.45, easing: 'ease-out' }).finished.catch(() => {});
  fxBurst(to.x, to.y, '#FF9A7A', 14, to.r.width * 0.9, fms(180));
  fxSlash(to.x, to.y, to.r.width * 1.4, dx, dy, fms(120));
}
// начало боя: портреты героев сшибаются в середине поля, пока выходят отряды. Время боя от этого не растёт
async function fxClash() {
  if (RM()) return;
  const a = portEl(FX.s), b = portEl(1 - FX.s);
  if (!a || !b) return;
  const x = innerWidth / 2, y = innerHeight / 2, w = Math.min(120, Math.max(78, innerHeight * 0.13)), ms = Math.min(1150, Math.max(620, fms(400)));
  const runs = [];
  for (const [p, s] of [[a, -1], [b, 1]]) {
    const c = p.cloneNode(true), d = fxEl('clash', x, y);
    d.style.width = d.style.height = w + 'px';
    d.appendChild(c);
    const at = (k, r, z) => `translate(calc(-50% + ${s * w * k}px), -50%) rotate(${s * r}deg) scale(${z})`;
    runs.push(fxRun(d, [
      { transform: at(3.4, 10, 0.8), opacity: 0 },
      { transform: at(1.25, 6, 1.05), opacity: 1, offset: 0.26, easing: 'cubic-bezier(.7,0,1,.5)' },
      { transform: at(0.5, -5, 1.12), opacity: 1, offset: 0.42 },
      { transform: at(0.78, 3, 1.02), opacity: 1, offset: 0.54 },
      { transform: at(0.76, 0, 1), opacity: 1, offset: 0.78 },
      { transform: at(1.1, 0, 0.9), opacity: 0 },
    ], { duration: ms, easing: 'cubic-bezier(.2,.7,.4,1)' }));
  }
  setTimeout(() => {
    if (!$('#fight')) return;
    fxBadge(x, y, 'k_last', '#FFE7A3', ms * 0.55);
    fxRing(x, y, w * 2.4, 'rgba(255,230,160,.95)', 420, 5);
    fxBurst(x, y, '#FFE3A0', 16, w * 1.2, 520);
    sfx('hit');
  }, ms * 0.42);
  await Promise.all(runs.map((x) => x.finished.catch(() => {})));
}
// название арены в первом бою — когда портреты героев уже разошлись; над рядом соперника, если там есть место, иначе между рядами
function arenaName(F) {
  if (FX !== F || F.skip || !$('#fight')) return;
  const o = $('#fOpp').getBoundingClientRect(), n = $('#fMine').getBoundingClientRect();
  const a = fxFloat(innerWidth / 2, o.top > 100 ? o.top - 24 : (o.bottom + n.top) / 2, 'Арена: ' + arenaOf(F.v).name, 'hero', 2400);
  if (a) a.effect.target.style.setProperty('--c', '#FFE07A');
}
function marchIn(el, dir, i) {
  const rm = RM();
  if (!rm) el.animate([{ transform: `translateY(${dir * 120}px) scale(.86)` }, { transform: 'none' }], { duration: 620, delay: i * 45, easing: SPRING, fill: 'backwards' });
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: rm ? 0 : i * 45, fill: 'backwards' });
}
function bornFx(el) {
  el.animate([
    { opacity: 0, transform: 'scale(.3)' },
    { opacity: 1, transform: 'scale(1.12)', offset: 0.65 },
    { opacity: 1, transform: 'none' },
  ], { duration: fms(200), easing: 'cubic-bezier(.2,.8,.3,1)' });
  requestAnimationFrame(() => {
    if (!el.isConnected) return;
    const c = ctr(el);
    fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(255,230,160,.9)', fms(220), 4);
    fxBurst(c.x, c.y, 'rgba(255,236,180,.95)', 10, c.r.width * 0.9, fms(220));
  });
}

// замедление показа боя: 1 — самый быстрый показ; ×2 и ×3 ускоряют вдвое и втрое; «Уменьшение движения» — короче
const FSLOW = 2.6;
// долго никто не гибнет (два Вампира лечат себя) — показ сам ускоряется, до первой гибели
const CALM_X = 6;
const fms = (ms) => ms * FSLOW * (RM() ? 0.6 : 1) / (FX && FX.calm >= RULES.tireAt ? CALM_X : SET.speed || 1);
const W8 = (ms) => (FX.skip ? Promise.resolve() : sleep(fms(ms)));

function floatText(el, text, cls) {
  if (!el || FX.skip) return;
  // число — над местом карточки в ряду: сама она в этот миг может ещё возвращаться после удара
  const p = el.offsetParent, r = p && p.getBoundingClientRect(), c = r ? { x: r.left + p.clientLeft + el.offsetLeft + el.offsetWidth / 2, y: r.top + p.clientTop + el.offsetTop + el.offsetHeight / 2 } : ctr(el);
  fxFloat(c.x, c.y, text, cls, fms(400));
}

// снаряд: светящийся шар с хвостом искр
async function bolt(fromEl, toEl, color) {
  if (!fromEl || !toEl || FX.skip) return;
  const a = ctr(fromEl), b = ctr(toEl);
  const d = fxEl('bolt', a.x, a.y);
  if (color) d.style.background = color;
  const dur = fms(150);
  const dx = b.x - a.x, dy = b.y - a.y;
  const an = d.animate([
    { transform: 'translate(-50%, -50%) scale(.6)' },
    { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 40}px)) scale(1.3)`, offset: 0.5 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)` },
  ], { duration: dur, easing: 'cubic-bezier(.4,0,.8,1)', fill: 'forwards' });
  const trail = setInterval(() => {
    const r = d.getBoundingClientRect();
    fxBurst(r.left + r.width / 2, r.top + r.height / 2, 'rgba(255,200,90,.8)', 2, 14, 300);
  }, 40);
  await an.finished.catch(() => {});
  clearInterval(trail);
  d.remove();
  fxBurst(b.x, b.y, '#FFD27A', 12, b.r.width * 0.8, fms(200));
  fxShake(toEl, 5, fms(130));
}

// сила удара — какую долю здоровья цели он снимает (смотрим на следующий урон этой цели в журнале): ход боя виден без чисел
function blowOf(e) {
  const x = findM(e.t), log = FX.f.log;
  if (!x) return 1;
  for (let i = FX.i + 1; i < log.length && i < FX.i + 12 && log[i].e !== 'att'; i++) {
    const h = log[i];
    if (h.e !== 'hit' || h.u !== e.t) continue;
    const part = h.d / Math.max(1, x.m.hp);
    return h.d <= 0 ? 0 : h.hp <= 0 && part > 1.5 ? 3 : part >= 0.6 ? 2 : part >= 0.2 ? 1 : 0;
  }
  return 0; // Щит или мимо
}
// след клинка поперёк удара
function fxSlash(x, y, size, dx, dy, ms) {
  if (RM()) return;
  const d = fxEl('slash', x, y), a = (Math.atan2(dy, dx) * 180) / Math.PI + 62;
  d.style.width = size + 'px'; d.style.height = size * 0.16 + 'px';
  const t = `translate(-50%, -50%) rotate(${a.toFixed(0)}deg)`;
  fxRun(d, [{ transform: t + ' scaleX(.1)', opacity: 1 }, { transform: t + ' scaleX(1.05)', opacity: 1, offset: 0.4 }, { transform: t + ' scale(1.15, .1)', opacity: 0 }], { duration: ms, easing: 'cubic-bezier(.2,.8,.4,1)' });
}
// сокрушительный удар: вздрагивает всё поле
function fxQuake(ms) {
  if (RM()) return;
  for (const r of [$('#fOpp'), $('#fMine')]) if (r) r.animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 -4px' }, { translate: '0 2px' }, { translate: '0 0' }], { duration: ms, easing: 'ease-out' });
}
// атака: замах назад, рывок, удар с отдачей, возврат
async function lunge(u, t, k = 1) {
  const a = cardEl(u), b = cardEl(t);
  if (!a || !b || FX.skip) return;
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const dx = (rb.left - ra.left) * 0.8, dy = (rb.top - ra.top) * 0.8;
  const sx = dx === 0 ? 0 : dx > 0 ? -1 : 1, sy = dy > 0 ? -1 : 1;
  const wind = `translate(${sx * 10}px, ${sy * 20}px) scale(1.13) rotate(${sx * 7}deg)`;
  const hit = `translate(${dx}px, ${dy}px) scale(1.06) rotate(${-sx * 4}deg)`;
  a.style.zIndex = 5;
  const tgt = findM(t);
  if (tgt && tgt.m.kw && tgt.m.kw.taunt) { const c = ctr(b); fxBadge(c.x, c.y, 'k_taunt', '#C9CCD6', fms(260)); }
  const k1 = a.animate([{ transform: 'none' }, { transform: wind }], { duration: fms(135), easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
  await k1.finished.catch(() => {});
  const mid = `translate(${dx * 0.42 + sx * dy * -0.06}px, ${dy * 0.42}px) scale(1.12) rotate(${-sx * 2}deg)`;
  const k2 = a.animate([{ transform: wind }, { transform: mid, offset: 0.62 }, { transform: hit }], { duration: fms(82), easing: 'cubic-bezier(.55,0,.9,.6)', fill: 'forwards' });
  await k2.finished.catch(() => {});
  // удар: k — сила (0 — слабый, 1 — обычный, 2 — сильный, 3 — сокрушительный)
  const c = ctr(b);
  const px = c.x + (ra.left + ra.width / 2 - c.x) * 0.35, py = c.y + (ra.top + ra.height / 2 - c.y) * 0.35;
  fxBurst(px, py, '#FFE3A0', [6, 10, 14, 18][k], rb.width * [0.5, 0.7, 0.9, 1.15][k], fms(180));
  if (k) fxRing(px, py, rb.width * [0, 0.9, 1.15, 1.6][k], 'rgba(255,240,200,.9)', fms(160), 3 + k);
  if (k > 1) fxSlash(c.x, c.y, rb.width * (k > 2 ? 1.75 : 1.35), dx, dy, fms(k > 2 ? 150 : 120));
  if (k > 2) fxQuake(fms(120));
  if (RM()) fxShake(b, 8, fms(140));
  else {
    const len = Math.hypot(dx, dy) || 1, pw = [0.09, 0.15, 0.23, 0.33][k], kx = (dx / len) * rb.width * pw, ky = (dy / len) * rb.width * pw;
    b.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${kx}px ${ky}px`, rotate: `${-sx * 5}deg` }], { duration: fms(24), easing: 'ease-out' })
      .finished.then(() => b.animate([{ translate: `${kx}px ${ky}px`, rotate: `${-sx * 5}deg` }, { translate: '0 0', rotate: '0deg' }], { duration: fms(170), easing: SPRING }), () => {});
  }
  await sleep(fms([10, 16, 24, 38][k])); // чем сильнее «застывает» на пару кадров — так он чувствуется
  const k3 = a.animate([{ transform: hit }, { transform: 'none' }], { duration: fms(200), easing: RM() ? 'ease-out' : SPRING });
  k1.cancel(); k2.cancel();
  k3.finished.then(() => { a.style.zIndex = ''; }, () => { a.style.zIndex = ''; });
}

// стат-кружок: подпрыгнуть
function popStat(u, which, color) {
  const el = cardEl(u);
  const st = el && $('.st.' + which, el);
  if (!st || FX.skip) return;
  st.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)', boxShadow: `0 0 12px 3px ${color}`, offset: 0.3 }, { transform: 'scale(1)' }], { duration: fms(160), easing: 'ease-out' });
}

// снаряды существ «В начале боя» и «Посмертие»: [вид, цвет, звук]
const SRC_FX = {
  nv_archer: ['arrow', '#D8ECFF', 'arrow'], rb_archer: ['arrow', '#D9E8A8', 'arrow'],
  ce_firemage: ['fire', '#FF7A2E', 'fire'], jp_raiju: ['dark', '#9FD8C0', 'dark'], pe_ash: ['fire', '#FF9A4A', 'fire'], dw_thrower: ['rock', '#B8AE9C', 'rock'], va_first: ['dark', '#D8304A', 'leech'],
  az_xolotl: ['dark', '#8A4A3A', 'sac'], az_tezcat: ['dark', '#40405A', 'sac'], ne_kraken: ['dark', '#4FA3D9', 'rock'],
};
// снаряд боевого свитка — пока его читают (FX.read)
const ZAP_FX = { fall: ['rock', '#C9A070', 'rock'], mirror: ['ray', '#CFEFFF', 'shield'], spill: ['dark', '#D8304A', 'leech'] }; // отражённый урон и излишек Вампиризма
const READ_FX = { sc_fire: ['fire', '#FF8A2E', 'fire'], sc_ice: ['ray', '#BFE6FF', 'freeze'], sc_ward: ['orb', '#FFD66B', 'kw'], sc_storm: ['lightning', '#9FD8FF', 'thunder'], sc_void: ['dark', '#8A6BE0', 'dark'], sc_flip: ['dark', '#E08A4A', 'leech'], sc_star: ['orb', '#FFE9A0', 'kw'], sc_mirror: ['ray', '#CFEFFF', 'kw'] };
const portEl = (side) => $(side === FX.s ? '#fhMe .hp-port' : '#fhOpp .hp-port');
function srcPoint(src) {
  if (!src) return null;
  if (src.hero) { const p = portEl(src.s); return p ? ctr(p) : null; }
  const el = cardEl(src.u);
  return el ? ctr(el) : FX.pos[src.u] || null;
}
function srcStyle(src) {
  if (src && src.hero) { const h = hfx(src.hero); return [h.beam, h.c, h.snd]; }
  if (src && FX.read && FX.read.u === src.u && READ_FX[FX.read.id]) return READ_FX[FX.read.id];
  return (src && SRC_FX[FX.ids[src.u]]) || ['orb', '#FFE07A', 'zap'];
}
// луч от источника (существо, погибшее существо, герой) к существу u
async function beamFrom(src, u) {
  if (FX.skip || !src) return;
  const el = cardEl(u);
  if (!el || (!src.hero && String(src.u) === el.dataset.u)) return;
  const a = srcPoint(src);
  if (!a) return;
  const [style, color, snd] = srcStyle(src);
  sfx(snd);
  await fxBeam(a, ctr(el), { style, color, ms: fms(130) });
}
// Ярость: вторая атака подряд — ветер и рывок
async function windFx(u) {
  const el = cardEl(u);
  if (!el || FX.skip) return;
  const c = ctr(el);
  fxBadge(c.x, c.y, 'k_wind', '#9FD8FF', fms(260));
  floatText(el, 'Ярость', 'wind');
  sfx('wind');
  if (!RM()) {
    for (let i = 0; i < 5; i++) {
      const d = fxEl('streak', c.x - c.r.width * 0.9, c.y - c.r.height * 0.4 + i * c.r.height * 0.2);
      d.style.width = c.r.width * 1.8 + 'px';
      fxRun(d, [{ transform: 'translateX(-30px) scaleX(.2)', opacity: 0 }, { transform: 'translateX(0) scaleX(1)', opacity: 0.9, offset: 0.4 }, { transform: 'translateX(50px) scaleX(.4)', opacity: 0 }], { duration: fms(200), delay: i * fms(20), fill: 'both' });
    }
  }
  el.animate([{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.08)', offset: 0.5 }, { transform: 'none' }], { duration: fms(200), easing: 'ease-out' });
  await W8(210);
}

const KW_FX = { last: ['k_last', '#FF6A4A'], were: ['k_were', '#C9D6FF'], leech: ['k_leech', '#E0405A'], stone: ['k_stone', '#B8AE9C'], shield: ['k_shield', '#FFD66B'], poison: ['k_poison', '#5FD27A'], reborn: ['k_reborn', '#FFE9A8'], taunt: ['k_taunt', '#C9CCD6'], wind: ['k_wind', '#9FD8FF'], thorns: ['k_thorns', '#D98A5A'], split: ['k_split', '#8FD3FF'], stealth: ['k_stealth', '#AEB4CC'], regen: ['k_regen', '#6FE08A'], amb: ['k_amb', '#8FBF5A'] };

async function stepFight(e) {
  const at = (u) => findM(u);
  switch (e.e) {
    case 'att': {
      FX.calm = (FX.calm || 0) + 1;
      FX.src = null; FX.read = null;
      if (FX.lastAtt === e.u) await windFx(e.u); // Ярость: тот же атакует ещё раз
      FX.lastAtt = e.u;
      sfx('whoosh');
      await lunge(e.u, e.t, blowOf(e));
      break;
    }
    case 'hit': {
      const x = at(e.u);
      if (!x) break;
      const el = cardEl(e.u);
      if (e.poison && el && !FX.skip) {
        // ядовитая капля падает на существо
        const c = ctr(el);
        const d = fxEl('fxdrop', c.x, c.y - c.r.height * 0.9);
        await d.animate([{ transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.3 }, { transform: `translate(-50%, calc(-50% + ${c.r.height * 0.9}px)) scale(1)`, opacity: 1 }], { duration: fms(110), easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
        d.remove();
        fxBurst(c.x, c.y, '#5FD27A', 14, c.r.width * 0.8, fms(200));
        fxGlow(el, 'rgba(95,210,122,.9)', fms(220));
      }
      x.m.hp = e.hp;
      syncRow(x.side);
      if (el && !FX.skip && e.d > 0) (FX.lastHit = FX.lastHit || [])[x.side] = ctr(el); // отсюда потечёт кровь к Вампиру
      if (!FX.skip) sfx(e.poison ? 'poison' : 'hit');
      if (e.poison) floatText(el, 'Яд', 'poison');
      else if (e.d > 0) { floatText(el, '−' + e.d, e.hp <= 0 && e.d > 9 ? 'heavy' : ''); popStat(e.u, 'hp', 'rgba(255,90,70,.8)'); }
      // Каменная кожа: часть удара ушла в камень — серый знак
      if (e.st && el && !FX.skip) { const c = ctr(el); fxBadge(c.x, c.y, 'k_stone', '#B8AE9C', fms(220)); fxChips(c.x, c.y, c.r.width, fms(210)); }
      await W8(110);
      break;
    }
    case 'kw': {
      if (!at(e.u)) break;
      if (FX.src) await beamFrom(FX.src, e.u);
      const x = at(e.u);
      if (!x) break;
      const el = cardEl(e.u);
      const c = el && ctr(el);
      const prev = x.m.kw[e.k] || 0;
      if (e.v) x.m.kw[e.k] = e.v; else delete x.m.kw[e.k];
      // двойной Щит (Небесный паладин): удар снял один слой
      if (e.k === 'shield' && e.v && prev > e.v) {
        if (c && !FX.skip) { fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(255,214,102,.95)', fms(200), 5); floatText(el, 'Щит', 'gold'); sfx('shield'); }
        syncRow(x.side);
        await W8(150);
        break;
      }
      if (!FX.skip) sfx(!e.v && e.k === 'shield' ? 'shield' : 'kw');
      if (c && !FX.skip && e.v && e.k === 'reborn') fxWings(c.x, c.y, c.r.width * 1.7, '#FFE9A8', fms(380));
      syncRow(x.side);
      if (c && !FX.skip) {
        const [g, col] = KW_FX[e.k] || ['k_fx', '#FFD66B'];
        if (!e.v && e.k === 'shield') {
          // Щит лопается: золотое кольцо и осколки
          fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(255,214,102,.95)', fms(230), 6);
          fxBurst(c.x, c.y, '#FFE07A', 18, c.r.width * 1.1, fms(230));
          floatText(el, 'Щит', 'gold');
        } else if (e.v) {
          fxBadge(c.x, c.y, g, col, fms(260));
          fxRing(c.x, c.y, c.r.width * 1.3, col, fms(220), 4);
          if (KW[e.k]) floatText(el, e.k === 'shield' && e.v > 1 ? 'Щит ×2' : KW[e.k].name, 'buf');
        }
      }
      await W8(170);
      break;
    }
    case 'buf': {
      if (!at(e.u)) break;
      if (FX.src) await beamFrom(FX.src, e.u);
      const x = at(e.u);
      if (!x) break;
      const da = e.atk - x.m.atk, dh = e.hp - x.m.hp;
      x.m.atk = e.atk; x.m.hp = e.hp;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (da || dh) {
        floatText(el, (da >= 0 ? '+' : '−') + Math.abs(da) + '/' + (dh >= 0 ? '+' : '−') + Math.abs(dh), da < 0 || dh < 0 ? '' : 'buf');
        if (!FX.skip) sfx(da < 0 || dh < 0 ? 'venom' : 'buff');
        if (el && !FX.skip) {
          const c = ctr(el);
          const good = da >= 0 && dh >= 0;
          fxGlow(el, good ? 'rgba(120,230,150,.9)' : 'rgba(255,110,90,.9)', fms(220));
          fxBurst(c.x, c.y, good ? 'rgba(150,240,170,.95)' : 'rgba(255,140,120,.95)', 8, c.r.width * 0.7, fms(200));
          if (da) popStat(e.u, 'atk', 'rgba(255,214,102,.8)');
          if (dh) popStat(e.u, 'hp', 'rgba(150,240,170,.8)');
        }
      }
      await W8(150);
      break;
    }
    case 'die': {
      FX.calm = 0;
      const x = at(e.u);
      if (!x) break;
      const el = cardEl(e.u);
      if (el) { FX.pos[e.u] = ctr(el); if (x.m.kw && x.m.kw.last && !FX.skip) (FX.gone = FX.gone || {})[e.u] = el.cloneNode(true); }
      if (el && !FX.skip) {
        sfx('die');
        fxCrack(el);
        await W8(80);
        fxShatter(el, fms(260));
        el.style.visibility = 'hidden';
        await W8(140);
      }
      const y = at(e.u);
      if (y) { FX.rows[y.side].splice(y.i, 1); syncRow(y.side); }
      // поднятое с Кладбища второй раз не возвращается — рассыпается прахом
      if (e.dust && FX.pos[e.u] && !FX.skip) { const p = FX.pos[e.u]; fxBurst(p.x, p.y, 'rgba(190,198,205,.9)', 16, p.r.width * 0.8, fms(300)); fxFloat(p.x, p.y, 'Прах', 'dr', fms(420)); }
      break;
    }
    case 'dr': {
      // Посмертие: знак над местом, где стояло существо; дальше лучи летят отсюда
      FX.src = { u: e.u };
      const p = FX.pos[e.u];
      if (p && !FX.skip) {
        fxBadge(p.x, p.y, 'k_dr', '#C9A2FF', fms(260));
        fxFloat(p.x, p.y - p.r.height * 0.2, 'Посмертие', 'dr', fms(420));
        sfx('dark');
      }
      await W8(150);
      break;
    }
    case 'sum': {
      FX.ids[e.m.u] = e.m.id;
      if (!FX.skip) sfx(e.reborn ? 'reborn' : e.amb ? 'whoosh' : e.m.und ? 'dirge1' : 'summon');
      FX.rows[e.s].splice(Math.min(e.i, FX.rows[e.s].length), 0, clone(e.m));
      syncRow(e.s);
      if (e.reborn && !FX.skip) {
        const el = cardEl(e.m.u);
        if (el) {
          const c = ctr(el);
          fxRing(c.x, c.y, c.r.width * 2, 'rgba(255,240,190,.95)', fms(300), 5);
          fxBurst(c.x, c.y, '#FFF1C2', 16, c.r.width * 1.2, fms(300));
          fxGlow(el, 'rgba(255,233,168,.95)', fms(300));
          floatText(el, FX.valh === e.s ? 'Из Вальгаллы' : 'Возрождение', 'gold');
        }
      }
      if (e.m.und && !FX.skip) {
        // Кладбище: встаёт из-под земли
        const el = cardEl(e.m.u);
        if (el) {
          const c = ctr(el);
          if (!RM()) el.animate([{ translate: `0 ${c.r.height * 0.55}px`, scale: '.8', opacity: 0 }, { translate: '0 0', scale: '1', opacity: 1 }], { duration: fms(260), easing: 'cubic-bezier(.2,.7,.3,1)' });
          fxBurst(c.x, c.y + c.r.height * 0.45, '#7FA890', 14, c.r.width * 0.9, fms(280));
          fxBadge(c.x, c.y, 'i_grave', '#CFE8DA', fms(320));
          fxFloat(c.x, c.y - c.r.height * 0.25, 'С Кладбища', 'dr', fms(460));
        }
      }
      if (e.amb && !FX.skip) {
        // Засада: выскакивает из руки — от своего героя на место погибшего; кража следом придёт своим событием
        const el = cardEl(e.m.u), p = portEl(e.s);
        if (el && p) {
          const c = ctr(el), a = ctr(p);
          el.animate([{ translate: `${a.x - c.x}px ${a.y - c.y}px`, scale: '.4', opacity: 0.2 }, { translate: '0 -14px', scale: '1.12', opacity: 1, offset: 0.7 }, { translate: '0 0', scale: '1', opacity: 1 }], { duration: fms(260), easing: 'cubic-bezier(.3,.7,.4,1)' });
          fxBadge(c.x, c.y, 'k_amb', '#8FBF5A', fms(320));
          fxFloat(c.x, c.y - c.r.height * 0.25, 'Засада', 'buf', fms(460));
          fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(143,191,90,.95)', fms(300), 5);
        }
        await W8(90);
      }
      await W8(e.reborn ? 260 : 200);
      break;
    }
    case 'heal': {
      // лечение (Регенерация, Вампиризм, целители). lc — Вампиризм; ov — излишек сверх полного здоровья
      if (!at(e.u)) break;
      if (FX.src && String(FX.src.u) !== String(e.u)) await beamFrom(FX.src, e.u);
      const x = at(e.u);
      if (!x) break;
      x.m.hp = e.hp;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) {
        const c = ctr(el);
        if (e.lc) { fxDrain(e.u, c); fxBadge(c.x, c.y, 'k_leech', '#E0405A', fms(220)); fxBurst(c.x, c.y, '#E0405A', 9, c.r.width * 0.7, fms(220)); } else fxBurst(c.x, c.y, 'rgba(170,250,190,.95)', 6, c.r.width * 0.6, fms(220));
        fxRing(c.x, c.y, c.r.width * 1.25, e.lc ? 'rgba(224,64,90,.9)' : 'rgba(111,224,138,.9)', fms(220), e.ov ? 5 : 3);
        floatText(el, '+' + e.n + (e.ov ? ' сверх' : ''), 'buf');
        popStat(e.u, 'hp', 'rgba(90,210,120,.85)');
        sfx(e.lc ? 'leech' : 'buff');
      }
      await W8(140);
      break;
    }
    case 'zap': {
      // размах: удар достаётся и соседям цели — без снаряда
      if (!e.k && e.f != null && e.f === FX.lastAtt && FX.src == null) {
        const el = cardEl(e.t);
        if (el && !FX.skip) { const c = ctr(el); fxShake(el, 9, fms(150)); fxRing(c.x, c.y, c.r.width * 1.1, 'rgba(255,214,150,.95)', fms(180), 5); fxBurst(c.x, c.y, '#FFE3A0', 10, c.r.width * 0.7, fms(180)); }
        break;
      }
      if (e.k === 'steal') {
        // кража: рука тянется к жертве; что украдено — следующими событиями
        const to = cardEl(e.t), a = srcPoint({ u: e.f });
        if (to && a && !FX.skip) { sfx('steal'); await fxBeam(a, ctr(to), { style: 'icon', icon: 'rl_hook', color: '#A5D06A', ms: fms(130) }); fxShake(to, 6, fms(130)); }
        FX.src = null;
        break;
      }
      if (e.k === 'thorns' && !FX.skip) {
        // Шипы: колючки летят от того, кого атаковали, в атакующего
        const fe = cardEl(e.f);
        if (fe) { const c = ctr(fe); fxBadge(c.x, c.y, 'k_thorns', '#D98A5A', fms(200)); floatText(fe, 'Шипы', 'buf'); }
      }
      const src = e.f != null ? { u: e.f } : { hero: FX.heroes[e.s], s: e.s };
      const last = e.k === 'last' || e.k === 'lasts';
      if (e.k === 'last' && !FX.skip) {
        // Последний удар: погибший поднимается тенью и бьёт
        const p = srcPoint(src);
        if (p) { fxBadge(p.x, p.y, 'k_last', '#FF6A4A', fms(300)); fxFloat(p.x, p.y - p.r.height * 0.25, 'Последний удар', 'last', fms(420)); fxRing(p.x, p.y, p.r.width * 1.4, 'rgba(255,106,74,.9)', fms(240), 4); }
        await W8(120);
      }
      const to = cardEl(e.t), from = e.f != null ? cardEl(e.f) : null;
      const [style, color, snd] = last ? ['icon', '#FF6A4A', 'whoosh'] : ZAP_FX[e.k] || srcStyle(src);
      if (!to || FX.skip) break;
      sfx(snd);
      if (last && e.f != null) { const p = srcPoint(src); if (p) await fxGhost(e.f, p, ctr(to), fms(150)); fxShake(to, 9, fms(140)); } else if (style === 'orb' && from) await bolt(from, to); // обычный снаряд
      else {
        const a = srcPoint(src);
        if (a) await fxBeam(a, ctr(to), { style, color, icon: 'k_last', ms: fms(style === 'arrow' ? 95 : style === 'lightning' ? 120 : 150) });
        fxShake(to, style === 'rock' || style === 'lightning' ? 11 : 5, fms(140));
      }
      FX.src = null;
      break;
    }
    case 'trig': {
      FX.src = { u: e.u };
      const el = cardEl(e.u);
      if (el && !FX.skip) {
        const id = FX.ids[e.u], st = SRC_FX[id];
        const col = st ? st[1] : 'rgba(255,214,102,.95)';
        fxGlow(el, col, fms(200));
        const c = ctr(el);
        fxBurst(c.x, c.y - c.r.height * 0.2, st ? col : '#FFE6A0', 8, c.r.width * 0.6, fms(180));
        // «В начале боя»: карта приподнимается, над ней — её имя в цвете её снаряда
        if (FX.lastAtt == null && CARD[id] && CARD[id].fx.soc) {
          el.animate([{ transform: 'none' }, { transform: 'translateY(-12px) scale(1.1)', offset: 0.4 }, { transform: 'none' }], { duration: fms(260), easing: 'ease-out' });
          fxRing(c.x, c.y, c.r.width * 1.6, col, fms(240), 4);
          const a = fxFloat(c.x, c.y - c.r.height * 0.45, CARD[id].name, 'hero', fms(480));
          a.effect.target.style.setProperty('--c', col);
          sfx('power');
        }
      }
      await W8(160);
      break;
    }
    case 'perm': {
      // усиление останется и после боя
      const el = cardEl(e.u);
      if (el && !FX.skip) { const c = ctr(el); fxFloat(c.x, c.y - c.r.height * 0.42, 'навсегда', 'gold', fms(520)); fxRing(c.x, c.y, c.r.width * 1.35, 'rgba(255,214,102,.9)', fms(220), 3); }
      else { const p = FX.pos[e.u]; if (p && !FX.skip) fxFloat(p.x, p.y, 'навсегда +' + e.a + '/+' + e.h, 'gold', fms(520)); }
      await W8(90);
      break;
    }
    case 'loot': {
      // грабёж: золото хозяину в следующем ходу
      const p = e.u != null && cardEl(e.u) ? ctr(cardEl(e.u)) : FX.pos[e.u], to = portEl(e.s);
      if (to && !FX.skip) {
        if (p) await fxBeam(p, ctr(to), { style: 'icon', icon: 'i_gold', color: '#F2C14E', ms: fms(150) });
        const c = ctr(to);
        sfx('coin');
        fxBurst(c.x, c.y, '#F2C14E', 10, 40, fms(240));
        fxFloat(c.x, c.y + c.r.height * 0.5, `+${e.n} в следующем ходу`, 'coin', fms(480));
      }
      await W8(110);
      break;
    }
    case 'hhp': {
      // здоровье возвращается герою
      const p = e.u != null && cardEl(e.u) ? ctr(cardEl(e.u)) : FX.pos[e.u], to = portEl(e.s), num = $(e.s === FX.s ? '#hpMe' : '#hpOpp');
      if (to && !FX.skip) {
        if (p) await fxBeam(p, ctr(to), { style: 'icon', icon: 'i_heart', color: '#E0405A', ms: fms(150) });
        const c = ctr(to);
        sfx('buff');
        fxGlow(to, 'rgba(111,224,138,.95)', fms(260));
        fxFloat(c.x, c.y + c.r.height * 0.5, `+${e.n} здоровья`, 'buf', fms(480));
      }
      if (num && !Number.isNaN(+num.textContent)) num.textContent = Math.min(RULES.hp, +num.textContent + e.n);
      await W8(110);
      break;
    }
    case 'nf': {
      // заклинания «в этом бою» — под героем, который их применил
      const p = portEl(e.s);
      if (p && !FX.skip) {
        const c = ctr(p);
        fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(224,124,196,.95)', fms(300), 5);
        e.l.forEach((k, i) => fxFloat(c.x, c.y + c.r.height * (0.4 + 0.45 * i), SPELL[NF_SPELL[k]].name, 'hero', fms(620)));
        sfx('spell');
      }
      await W8(230);
      break;
    }
    case 'moon': {
      // полнолуние: луна всходит над стороной, следом её существа обращаются
      FX.src = null;
      const r = rowEl(e.s).getBoundingClientRect();
      if (!FX.skip) { fxMoon(r.left + r.width / 2, r.top + r.height / 2, Math.min(190, r.height * 0.95), fms(520)); fxFloat(r.left + r.width / 2, r.top + r.height / 2, 'Полнолуние', 'hero', fms(560)); sfx('howl'); }
      await W8(300);
      break;
    }
    case 'beast': {
      // Обращение: карточка становится зверем
      const x = at(e.u);
      if (!x) break;
      FX.rows[x.side][x.i] = Object.assign(clone(e.m), x.m.stu ? { stu: 1 } : null);
      const el0 = cardEl(e.u);
      if (el0 && !FX.skip && !RM()) await el0.animate([{ transform: 'none' }, { transform: 'scale(1.1) rotate(-3deg)', offset: 0.3 }, { transform: 'scale(1.16) rotate(3deg)', offset: 0.6 }, { transform: 'scale(1.2) scaleX(.1)' }], { duration: fms(90), easing: 'ease-in' }).finished.catch(() => {});
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) {
        const c = ctr(el);
        if (!RM()) el.animate([{ transform: 'scale(1.2) scaleX(.1)' }, { transform: 'scale(1.18)', offset: 0.45 }, { transform: 'none' }], { duration: fms(170), easing: 'ease-out' });
        fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(201,214,255,.95)', fms(280), 6);
        fxBurst(c.x, c.y, '#C9D6FF', 16, c.r.width * 1.1, fms(280));
        fxGlow(el, 'rgba(201,214,255,.95)', fms(300));
        fxFloat(c.x, c.y - c.r.height * 0.3, 'Обращение', 'hero', fms(460));
        popStat(e.u, 'atk', 'rgba(255,214,102,.8)');
        sfx('growl');
      }
      await W8(200);
      break;
    }
    case 'rec': {
      // Отдача: накоплена (число у знака камня) или ушла с ударом
      const x = at(e.u);
      if (!x) break;
      const was = x.m.rec || 0;
      x.m.rec = e.n;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) {
        const c = ctr(el);
        if (e.hit) { fxRing(c.x, c.y, c.r.width * 1.4, 'rgba(232,190,138,.95)', fms(200), 5); fxFloat(c.x, c.y - c.r.height * 0.3, 'Отдача +' + was, 'last', fms(420)); sfx('rock'); } else {
          floatText(el, `Отдача +${e.n - was}`, 'buf');
          const b = $('.rcb', el);
          if (b) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: fms(150), easing: 'ease-out' });
        }
      }
      await W8(e.hit ? 120 : 80);
      break;
    }
    case 'steal': {
      // что украдено: вещь, свойство или часть атаки
      const w = e.w, it = ITEM[w], a = cardEl(e.t), b = cardEl(e.u), x = at(e.u), y = at(e.t);
      if (it && x && y) { // вещь переходит на карточку вора
        const i = (y.m.eq || []).map((z) => z.id).lastIndexOf(w);
        if (i >= 0) (x.m.eq = x.m.eq || []).push(y.m.eq.splice(i, 1)[0]);
        syncRow(x.side); syncRow(y.side);
      }
      if (a && b && !FX.skip) {
        sfx('steal');
        await fxBeam(ctr(a), ctr(b), { style: 'icon', icon: it ? 'i_item' : KW_FX[w] ? KW_FX[w][0] : 'i_up', color: '#A5D06A', ms: fms(120) });
        floatText(cardEl(e.u), 'Кража: ' + (it ? it.name : KW[w] ? KW[w].name : 'атака'), 'gold');
      }
      await W8(140);
      break;
    }
    case 'valh': {
      // Вальгалла открылась: герои возвращаются — каждый придёт своим событием
      FX.valh = e.s; FX.src = null;
      const r = rowEl(e.s).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (!FX.skip) {
        sfx('horn');
        fxSun(x, y, Math.min(220, r.height * 1.1), '#FFD66B', fms(520));
        fxWings(x, y, Math.min(240, r.height * 1.2), '#FFE9A8', fms(560));
        fxFloat(x, y, 'Вальгалла', 'hero', fms(620));
      }
      await W8(380);
      break;
    }
    case 'read': {
      // боевой свиток: разворачивается над тем, кто читает
      const x = at(e.u);
      if (x && x.m.sc) { const i = x.m.sc.indexOf(e.id); if (i >= 0) x.m.sc.splice(i, 1); syncRow(x.side); }
      FX.src = { u: e.u }; FX.read = { u: e.u, id: e.id };
      const el = cardEl(e.u);
      if (el && !FX.skip) {
        const c = ctr(el);
        fxBadge(c.x, c.y - c.r.height * 0.1, 'i_scroll', '#CFE0FF', fms(420));
        fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(111,168,255,.95)', fms(260), 5);
        fxFloat(c.x, c.y - c.r.height * 0.45, SCROLL[e.id] ? SCROLL[e.id].name : 'Свиток', 'hero', fms(540)).effect.target.style.setProperty('--c', '#CFE0FF');
        sfx('spell');
      }
      await W8(230);
      break;
    }
    case 'breath': {
      // дыхание сытого дракона: по струе огня в каждую цель. Урон придёт следом отдельными шагами
      FX.src = null;
      const x = at(e.u), el = cardEl(e.u);
      if (el && !FX.skip) {
        const a = ctr(el);
        fxGlow(el, 'rgba(255,138,46,.95)', fms(300));
        fxFloat(a.x, a.y - a.r.height * 0.35, 'Дыхание', 'hero', fms(500)).effect.target.style.setProperty('--c', '#FFB04A');
        if (!RM()) el.animate([{ transform: 'none' }, { transform: 'scale(1.14)', offset: 0.4 }, { transform: 'none' }], { duration: fms(260), easing: 'ease-out' });
        sfx('fire');
        e.t.forEach((u) => { const b = cardEl(u); if (b) fxFlame(a, ctr(b), fms(210)); });
        await Promise.all(e.t.map((u, i) => { const b = cardEl(u); return b ? sleep(fms(26) * i).then(() => fxBeam(a, ctr(b), { style: 'fire', color: '#FF8A2E', ms: fms(130) })).then(() => fxShake(b, 8, fms(140))) : null; }));
      }
      if (x && x.m.fed) { x.m.fed = 0; syncRow(x.side); }
      await W8(70);
      break;
    }
    case 'stun': {
      const x = at(e.u);
      if (!x) break;
      if (e.v) { if (FX.src) await beamFrom(FX.src, e.u); x.m.stu = 1; } else delete x.m.stu;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) { if (e.v) sfx('freeze'); floatText(el, e.v ? 'Заморожен' : 'Пропускает атаку', 'sleep'); fxShake(el, 6, fms(150)); }
      await W8(e.v ? 130 : 220);
      break;
    }
    case 'note': {
      // приём вещи: «Удар из тени ×2», «Пробивает Щит»
      const el = cardEl(e.u);
      if (el && !FX.skip) { const c = ctr(el); fxBadge(c.x, c.y, e.t === 'Отражено' ? 'rl_mirror' : CARD[FX.ids[e.u]] && CARD[FX.ids[e.u]].boss ? 'i_tboss' : 'i_item', '#D9934A', fms(220)); fxFloat(c.x, c.y - c.r.height * 0.42, e.t, 'gold', fms(420)); sfx('kw'); }
      await W8(110);
      break;
    }
    case 'heir': {
      // Фамильный перстень: вещи погибшего по одной перелетают к наследнику; числа придут следом
      const y = at(e.t), p = FX.pos[e.u];
      FX.src = null;
      if (p && !FX.skip) { fxBadge(p.x, p.y, 'i_item', '#D9934A', fms(300)); fxFloat(p.x, p.y - p.r.height * 0.25, 'Наследство', 'gold', fms(460)); sfx('forge'); }
      await W8(120);
      if (p && !FX.skip) await Promise.all(e.l.map((x, i) => { const el = cardEl(e.t); return el ? sleep(fms(34) * i).then(() => fxBeam(p, ctr(el), { style: 'icon', icon: 'i_item', color: '#D9934A', ms: fms(140) })) : null; }));
      if (y) { y.m.eq = (y.m.eq || []).concat(e.l.map((x) => ({ id: x.id, lv: x.lv }))); syncRow(y.side); }
      await W8(80);
      break;
    }
    case 'miss': {
      const el = cardEl(e.t);
      if (el && !FX.skip) { floatText(el, 'Мимо', 'wind'); sfx('whoosh'); }
      await W8(160);
      break;
    }
    case 'xf': {
      // превращение (Двойник, Свиток жабы…): карточка становится другой
      const x = at(e.u);
      if (!x) break;
      FX.ids[e.u] = e.m.id;
      FX.rows[x.side][x.i] = clone(e.m);
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) { const c = ctr(el); fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(200,170,255,.95)', fms(300), 5); fxGlow(el, 'rgba(200,170,255,.95)', fms(300)); fxBurst(c.x, c.y, '#D9C2FF', 14, c.r.width, fms(280)); floatText(el, CARD[e.m.id].name, 'gold'); sfx('summon'); }
      await W8(240);
      break;
    }
    case 'perk': {
      // Дары игрока в начале боя (модуль)
      const p = portEl(e.s);
      if (p && !FX.skip) {
        const c = ctr(p), t = e.t === 'omen' ? 'Знамение' : 'Дары';
        fxRing(c.x, c.y, c.r.width * 1.4, 'rgba(255,214,102,.95)', fms(500), 4);
        fxFloat(c.x, c.y + c.r.height * 0.6, t, 'coin', fms(900));
      }
      FX.src = null;
      await W8(200);
      break;
    }
    case 'hero': {
      const hero = FX.heroes[e.s];
      FX.src = { hero, s: e.s };
      const p = portEl(e.s);
      if (p && !FX.skip) heroFx(hero, p, FX.sec[e.s] ? HERO[hero].name : (powerOf(hero, FX.pws[e.s]) || {}).name || '');
      await W8(260);
      break;
    }
    case 'tired': {
      // усталость: с этого удара Вампиризм лечит слабее, потом — не лечит
      if (!FX.skip) {
        const o = $('#fOpp').getBoundingClientRect(), n = $('#fMine').getBoundingClientRect();
        const a = fxFloat(innerWidth / 2, (o.bottom + n.top) / 2, e.n > 1 ? 'Вампиризм иссяк' : 'Вампиризм слабеет', 'hero', 1900);
        if (a) a.effect.target.style.setProperty('--c', '#FF9AA8');
      }
      break;
    }
    default: break;
  }
}

// урон ограничен (5 / 10 / 15 по ходам, пока живых больше четырёх)
const capNote = (f) => (f.full ? `<br><span class="muted">Без ограничения было бы ${f.full}.</span>` : '');

// конец боя: уцелевшие бьют по герою проигравшего
async function heroStrike(F) {
  const f = F.f, s = F.s;
  if (f.w !== 0 && f.w !== 1) return;
  const loserMe = f.w !== s;
  if (!loserMe && f.ghost) return; // тень урона не получает
  const port = $(loserMe ? '#fhMe .hp-port' : '#fhOpp .hp-port');
  const hpEl = $(loserMe ? '#hpMe' : '#hpOpp');
  if (!port) return;
  const shooters = $$('.card', rowEl(f.w)).slice(0, 8);
  if (!shooters.length) return;
  await W8(160);
  sfx('whoosh');
  shooters.forEach((el, i) => setTimeout(() => { if (!F.skip) bolt(el, port, 'radial-gradient(#FFF6D0, #FF8A3D 55%, rgba(255,120,60,0))'); }, fms(45) * i));
  await sleep(fms(45) * (shooters.length - 1) + fms(150));
  if (F.skip || FX !== F) return;
  const c = ctr(port);
  sfx('boom');
  fxShake(port.parentElement, 10, fms(220));
  fxGlow(port, 'rgba(255,80,60,.95)', fms(300));
  fxRing(c.x, c.y, c.r.width * 2.4, 'rgba(255,110,80,.9)', fms(280), 6);
  fxFloat(c.x + c.r.width * 0.9, Math.max(c.y, 70), '−' + f.dmg, 'big', fms(500));
  // броня принимает урон первой
  const arEl = $(loserMe ? '#arMe' : '#arOpp');
  if (arEl) { const n = loserMe ? F.after.arMe : F.after.arOpp; $('b', arEl).textContent = n; arEl.classList.toggle('none', !n); }
  // здоровье уменьшается на глазах
  if (hpEl) {
    const to = loserMe ? hpShow(F.after.me) : F.after.opp == null ? null : hpShow(F.after.opp);
    const from = +hpEl.textContent;
    if (to != null && !Number.isNaN(from)) {
      const steps = Math.min(12, Math.max(1, from - to));
      for (let i = 1; i <= steps; i++) { await sleep(fms(220) / steps); if (FX !== F) return; hpEl.textContent = Math.round(from - ((from - to) * i) / steps); }
    }
  }
  await W8(220);
}

async function runFight(F) {
  if (!F.skip && F.i <= 1) sfx('horn');
  if (!F.skip && F.i <= 1) { const c = fxClash(); if (F.f.round === 1) c.then(() => arenaName(F)); }
  await W8(260);
  const log = F.f.log;
  for (; F.i < log.length; F.i++) {
    if (FX !== F) return;
    const e = log[F.i];
    if (e.e === 'end') break;
    await stepFight(e);
  }
  if (FX !== F) return;
  if (F.skip) { syncRow(0); syncRow(1); fxClear(); } else await heroStrike(F);
  if (FX !== F) return;
  await W8(120);
  finishFight(F);
}

// победа: лучи за окном, конфетти, уцелевшие подпрыгивают один за другим
function fxWin(box, bx) {
  if (RM()) return;
  const rays = document.createElement('i');
  rays.className = 'wrays';
  box.prepend(rays);
  $$('#fMine .card').forEach((el, i) => el.animate([{ translate: '0 0' }, { translate: '0 -16px', offset: 0.35 }, { translate: '0 0', offset: 0.7 }, { translate: '0 -5px', offset: 0.85 }, { translate: '0 0' }], { duration: 620, delay: 120 + i * 80, easing: 'ease-out' }));
  setTimeout(() => {
    if (!bx.isConnected) return;
    const c = ctr(bx), cols = ['#FFD66B', '#E0554A', '#5FB8E8', '#7FD07F', '#C99BF0'];
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1, d = fxEl('confet', c.x + s * c.r.width * 0.32, c.r.top + 14), vx = s * (20 + Math.random() * innerWidth * 0.32), up = 70 + Math.random() * 130, dn = 160 + Math.random() * 260, ro = 200 + Math.random() * 500;
      d.style.background = cols[i % 5];
      fxRun(d, [{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 1, easing: 'cubic-bezier(.1,.7,.5,1)' }, { transform: `translate(${vx * 0.7}px, ${-up}px) rotate(${ro * 0.5}deg)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.4,0,.9,.7)' }, { transform: `translate(${vx}px, ${dn}px) rotate(${ro}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 700 });
    }
  }, 220);
}

function finishFight(F) {
  if (F.done) return;
  F.done = true;
  const f = F.f, s = F.s;
  const win = f.w === s, lose = f.w === 1 - s;
  const hm = $('#hpMe'), ho = $('#hpOpp');
  if (hm) hm.textContent = hpShow(F.after.me);
  if (ho && F.after.opp != null) ho.textContent = hpShow(F.after.opp);
  for (const [id, n] of [['#arMe', F.after.arMe], ['#arOpp', F.after.arOpp]]) { const e = $(id); if (e) { $('b', e).textContent = n; e.classList.toggle('none', !n); } }
  const opp = $('#fhOpp .fn') ? $('#fhOpp .fn').textContent : 'Соперник';
  const title = win ? 'Победа!' : lose ? 'Поражение' : 'Ничья';
  const trek = F.v.trek;
  const text = trek && win ? 'Вражеский отряд разбит.' : win ? (f.ghost ? 'Тень не получает урона.' : `${esc(opp)} получает ${f.dmg} урона.`) + capNote(f) : lose ? `Вы получаете ${f.dmg} урона.` + capNote(f) : 'Никто не получает урона.';
  const dead = F.v.me.hp <= 0 || !F.v.me.alive;
  // здоровье, которое вернули ваши существа, и спасение Лукреции
  const back = f.heal && f.heal[s] ? `<br><span class="good">Ваш герой вернул ${f.heal[s]} здоровья.</span>` : '';
  const safe = f.saved != null ? `<br><b>${f.saved === s ? 'Ваш герой должен был погибнуть' : 'Герой соперника должен был погибнуть'} — и остался с 5 здоровья.</b>` : '';
  const box = htmlEl(`<div class="result ${win ? 'win' : lose ? 'lose' : ''}"><div class="box"><h2 class="serif">${title}</h2><p>${text}${back}${safe}${f.life ? '<br><b>Песочные часы судьбы перевернулись: у героя 15 здоровья.</b>' : ''}${dead ? `<br><b>${trek ? 'Ваш герой пал. Поход окончен.' : 'Ваш герой выбыл.'}</b>` : ''}</p><button class="btn wide" id="fNext">${dead ? 'Итоги' : trek ? (F.v.phase === 'over' ? 'К престолу' : 'Дальше') : 'В таверну'}</button></div></div>`);
  $('#fight').appendChild(box);
  const bx = $('.box', box);
  bx.animate([{ transform: 'scale(.6) translateY(20px)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: RM() ? 200 : 520, easing: 'cubic-bezier(.2,.8,.3,1)' });
  sfx(win ? 'win' : lose ? 'lose' : 'tick');
  if (win) fxWin(box, bx); else if (lose) box.classList.add('dusk');
  const next = () => {
    if (FX !== F) return;
    FX = null;
    markFight(App.ctrl ? App.ctrl.gid : '', f.round);
    App.fightBusy = false;
    App.update();
  };
  $('#fNext').onclick = next;
}
