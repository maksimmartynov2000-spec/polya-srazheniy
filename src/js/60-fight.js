// ===================== ЭКРАН БОЯ =====================
// Бой уже посчитан (журнал событий в view.fight.log) — здесь его только показываем шаг за шагом.
// Сверху — соперник, снизу — вы. «×1 / ×2 / ×3» — скорость (выбор запоминается), «Пропустить» — сразу к итогу.
// Поле боя — арена этой партии (44f-arena).

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const htmlEl = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const sigOf = (m) => [m.atk, m.hp, m.g, Object.keys(m.kw || {}).sort().join(), (m.dr || []).length, m.burn || 0, m.jl || 0, m.stu || 0, m.fl || 0, m.rd ? m.rd.u : 0].join('|');

let FX = null; // текущий показ боя

function showFight(v) {
  const f = v.fight, s = f.side, c = App.ctrl;
  const me = v.me;
  const oppP = f.ghost ? null : v.players.find((p) => p.pid === (s === 0 ? f.b : f.a));
  const opp = f.ghost ? { name: 'Тень: ' + f.ghost.name, hero: f.ghost.hero, hp: null } : { name: oppP ? oppP.name : '—', hero: oppP && oppP.hero, hp: oppP ? oppP.hp : null };
  // здоровье до боя: если проиграл — прибавить полученный урон
  const lostMe = f.w === 1 - s, lostOpp = f.w === s;
  // до боя: здоровье и броня
  const pre = f.pre || {};
  const oppId = s === 0 ? f.b : f.a;
  const hpMeBefore = pre[me.pid] ? pre[me.pid][0] : me.hp + (lostMe ? f.dmg : 0);
  const hpOppBefore = opp.hp == null ? null : pre[oppId] ? pre[oppId][0] : opp.hp + (lostOpp ? f.dmg : 0);
  const arMe = pre[me.pid] ? pre[me.pid][1] : 0, arOpp = pre[oppId] ? pre[oppId][1] : 0;
  const arm = (n, id) => `<span class="farm${n ? '' : ' none'}" id="${id}">${glyph('i_armor')}<b>${n}</b></span>`;
  // арена: у партии с местами боя — та, где шёл этот бой (ход уже мог смениться)
  const ar = f.place ? ARENAS.find((a) => a.id === f.place) : arenaOf(v);
  bakeArena(ar.id);
  show('fight', `<div class="fight" id="fight">
    <div class="fh top" id="fhOpp">${heroPortrait(opp.hero)}<div class="fn">${esc(opp.name)}</div>${opp.hp == null ? '' : `<div class="fhp">${glyph('i_heart')}<span id="hpOpp">${hpShow(hpOppBefore)}</span>${arm(arOpp, 'arOpp')}</div>`}${cloudHud(1 - s)}</div>
    <div class="frow opp" id="fOpp"></div>
    <div class="frow mine" id="fMine"></div>
    <div class="fh bot" id="fhMe">${heroPortrait(me.hero)}<div class="fn">${esc(me.name)}</div><div class="fhp">${glyph('i_heart')}<span id="hpMe">${hpShow(hpMeBefore)}</span>${arm(arMe, 'arMe')}</div>${cloudHud(s)}</div>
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
  FX.first = {};
  FX.ids = {}; FX.pos = {}; FX.src = null; FX.lastAtt = null;
  for (const row of init.b) for (const m of row) FX.ids[m.u] = m.id;
  syncRow(0); syncRow(1);
  FX.out = true;
  for (const k of [0, 1]) if (init.b[k].some((m) => isTribe(m, 'bu') || (m.rd && CARD[m.rd.id].tribe === 'bu'))) cloudSet(k, 0, STORM_NEED);
  $('#fSpeed').onclick = () => {
    SET.speed = (SET.speed || 1) % 3 + 1; saveSettings(); // ×1 → ×2 → ×3 → ×1
    const b = $('#fSpeed');
    b.textContent = '×' + SET.speed;
    b.classList.toggle('on', SET.speed > 1);
    b.setAttribute('aria-label', 'Скорость боя: ×' + SET.speed);
  };
  $('#fSkip').onclick = () => { if (FX) FX.skip = true; };
  App.fightBusy = true;
  if (f.place ? (f.round - 1) % PLACE_TURNS === 0 : f.round === 1) { const a = fxFloat(innerWidth / 2, innerHeight / 2, f.place ? placeTitle(f.place) : 'Арена: ' + ar.name, 'hero', 2600); if (a) a.effect.target.style.setProperty('--c', '#FFE07A'); }
  runFight(FX).catch((e) => { console.error(e); finishFight(FX); });
}

// туча стороны: сколько зарядов накопилось до молнии. Видна у того, у кого в бою есть Повелители бури
const cloudHud = (side) => `<span class="fcl" id="cl${side}" hidden title="Туча: каждая гибель в бою — заряд">${glyph('t_bu')}<span class="cp"></span></span>`;
function cloudSet(side, n, need) {
  const el = $('#cl' + side);
  if (!el) return;
  el.hidden = false;
  $('.cp', el).innerHTML = Array.from({ length: Math.max(need, Math.min(n, 9)) }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('');
}
// точка над полем стороны, откуда бьёт её молния
function skyPoint(side) { const r = rowEl(1 - side).getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.max(8, r.top - 26), r }; }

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
  const byW = (W - 6 * gap) / 7.2; // кружки атаки и здоровья чуть выступают за край карточки
  const byH = (H / 2 - 30) / 1.28;
  const cw = Math.max(48, Math.min(140, byW, byH));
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
const fms = (ms) => ms * FSLOW * (RM() ? 0.6 : 1) / (SET.speed || 1);
const W8 = (ms) => (FX.skip ? Promise.resolve() : sleep(fms(ms)));

function floatText(el, text, cls) {
  if (!el || FX.skip) return;
  const c = ctr(el);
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

// атака: замах назад, рывок, удар с отдачей, возврат
async function lunge(u, t) {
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
  // удар
  const c = ctr(b);
  const px = c.x + (ra.left + ra.width / 2 - c.x) * 0.35, py = c.y + (ra.top + ra.height / 2 - c.y) * 0.35;
  fxBurst(px, py, '#FFE3A0', 12, rb.width * 0.7, fms(180));
  fxRing(px, py, rb.width * 0.9, 'rgba(255,240,200,.9)', fms(160), 4);
  if (RM()) fxShake(b, 8, fms(140));
  else {
    const len = Math.hypot(dx, dy) || 1, kx = (dx / len) * rb.width * 0.17, ky = (dy / len) * rb.width * 0.17;
    b.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${kx}px ${ky}px`, rotate: `${-sx * 5}deg` }], { duration: fms(24), easing: 'ease-out' })
      .finished.then(() => b.animate([{ translate: `${kx}px ${ky}px`, rotate: `${-sx * 5}deg` }, { translate: '0 0', rotate: '0deg' }], { duration: fms(170), easing: SPRING }), () => {});
  }
  await sleep(fms(18)); // удар «застывает» на пару кадров — так он чувствуется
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
  gr_centaur: ['arrow', '#F3E3B5', 'arrow'], nv_archer: ['arrow', '#D8ECFF', 'arrow'],
  gr_cyclops: ['rock', '#B08A5E', 'rock'], gb_sling: ['rock', '#9FA08A', 'rock'], gb_catapult: ['rock', '#A08A5A', 'rock'], po_taniwha: ['rock', '#6A7078', 'rock'],
  gb_cracker: ['fire', '#FF8A2E', 'fire'], gb_rocket: ['fire', '#FF6A2E', 'fire'], ne_dragon: ['fire', '#FF6A2E', 'fire'], ce_firemage: ['fire', '#FF7A2E', 'fire'], po_volcano: ['fire', '#FFB04A', 'rock'],
  eg_apep: ['ray', '#FFE9A8', 'sun'], rp_inquis: ['ray', '#FFD66B', 'sun'], rp_siren: ['sleep', '#7FD8E8', 'sleep'],
  rb_archer: ['arrow', '#D9E8A8', 'arrow'], gi_slinger: ['rock', '#B9A48A', 'rock'], dd_ambgob: ['dice', '#E8D23A', 'zap'],
  zo_watch: ['arrow', '#F3E3B5', 'arrow'], zo_ballista: ['arrow', '#FFF0C0', 'arrow'], zo_engineer: ['rock', '#B9A48A', 'rock'], na_archer: ['arrow', '#CFF3FA', 'arrow'],
  bu_petrel: ['lightning', '#A9C2FF', 'zap'], og_torch: ['fire', '#FF8A2E', 'fire'], og_ash: ['fire', '#FF8A2E', 'fire'], dd_beacon: ['fire', '#FFB04A', 'fire'],
  az_xolotl: ['dark', '#8A4A3A', 'sac'], az_tezcat: ['dark', '#40405A', 'sac'], ne_kraken: ['dark', '#4FA3D9', 'rock'], ne_manticore: ['venom', '#7BE08A', 'venom'],
};
const portEl = (side) => $(side === FX.s ? '#fhMe .hp-port' : '#fhOpp .hp-port');
function srcPoint(src) {
  if (!src) return null;
  if (src.hero) { const p = portEl(src.s); return p ? ctr(p) : null; }
  const el = cardEl(src.u);
  return el ? ctr(el) : FX.pos[src.u] || null;
}
function srcStyle(src) {
  if (src && src.hero) { const h = hfx(src.hero); return [h.beam, h.c, h.snd]; }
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

const KW_FX = { last: ['k_last', '#FF6A4A'], grow: ['k_grow', '#6FD36A'], build: ['k_build', '#E8B27A'], ride: ['k_ride', '#3FC4DC'], fire: ['k_fire', '#FF7A2E'], hunt: ['k_hunt', '#E0603A'], stone: ['k_stone', '#B8AE9C'], shield: ['k_shield', '#FFD66B'], poison: ['k_poison', '#5FD27A'], reborn: ['k_reborn', '#FFE9A8'], taunt: ['k_taunt', '#C9CCD6'], wind: ['k_wind', '#9FD8FF'], thorns: ['k_thorns', '#D98A5A'], split: ['k_split', '#8FD3FF'], stealth: ['k_stealth', '#AEB4CC'], regen: ['k_regen', '#6FE08A'], amb: ['k_amb', '#8FBF5A'], big: ['k_big', '#D8B78A'], thirst: ['k_thirst', '#E0405A'] };

async function stepFight(e) {
  const at = (u) => findM(u);
  switch (e.e) {
    case 'att': {
      FX.src = null;
      if (FX.lastAtt === e.u) await windFx(e.u); // Ярость: тот же атакует ещё раз
      FX.lastAtt = e.u;
      sfx('whoosh');
      await lunge(e.u, e.t);
      // «Первый удар» (Турнирное поле): первая атака стороны — вдвое сильнее
      { const a = at(e.u); if (a && FX.f.place === 'joust' && !FX.first[a.side]) { FX.first[a.side] = 1; floatText(cardEl(e.u), 'Двойной урон', 'gold'); } }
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
      if (!FX.skip) sfx(e.poison ? 'poison' : 'hit');
      if (e.poison) floatText(el, 'Яд', 'poison');
      else if (e.d > 0) { floatText(el, '−' + e.d); popStat(e.u, 'hp', 'rgba(255,90,70,.8)'); }
      // Каменная кожа: часть удара ушла в камень — серый знак
      if (e.st && el && !FX.skip) { const c = ctr(el); fxBadge(c.x, c.y, 'k_stone', '#B8AE9C', fms(220)); fxRing(c.x, c.y, c.r.width * 1.2, 'rgba(184,174,156,.95)', fms(200), 4); }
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
        const sleepy = FX.src && FX.ids[FX.src.u] === 'sl_bayun';
        floatText(el, sleepy ? 'Сон  −' + Math.abs(da) : (da >= 0 ? '+' : '−') + Math.abs(da) + '/' + (dh >= 0 ? '+' : '−') + Math.abs(dh), sleepy ? 'sleep' : da < 0 || dh < 0 ? '' : 'buf');
        if (!FX.skip && !sleepy) sfx(da < 0 || dh < 0 ? 'venom' : 'buff');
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
      const x = at(e.u);
      if (!x) break;
      const el = cardEl(e.u);
      if (el) FX.pos[e.u] = ctr(el);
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
      // Темница разрушена — пленник свободен
      if (FX.jail && FX.jail[e.u] != null) { const p = at(FX.jail[e.u]); delete FX.jail[e.u]; if (p) { delete p.m.jl; syncRow(p.side); if (!FX.skip) floatText(cardEl(p.m.u), 'Свободен', 'buf'); } }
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
      if (!FX.skip) sfx(e.reborn ? 'reborn' : e.amb ? 'whoosh' : 'summon');
      FX.rows[e.s].splice(Math.min(e.i, FX.rows[e.s].length), 0, clone(e.m));
      syncRow(e.s);
      if (e.reborn && !FX.skip) {
        const el = cardEl(e.m.u);
        if (el) {
          const c = ctr(el);
          fxRing(c.x, c.y, c.r.width * 2, 'rgba(255,240,190,.95)', fms(300), 5);
          fxBurst(c.x, c.y, '#FFF1C2', 16, c.r.width * 1.2, fms(300));
          fxGlow(el, 'rgba(255,233,168,.95)', fms(300));
          floatText(el, 'Возрождение', 'gold');
        }
      }
      if (e.amb && !FX.skip) {
        // Засада: выскакивает из руки — от своего героя на место погибшего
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
      // лечение (Регенерация, целители): здоровье растёт, но не выше начального
      if (!at(e.u)) break;
      if (FX.src && String(FX.src.u) !== String(e.u)) await beamFrom(FX.src, e.u);
      const x = at(e.u);
      if (!x) break;
      x.m.hp = e.hp;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) {
        const c = ctr(el);
        fxRing(c.x, c.y, c.r.width * 1.25, 'rgba(111,224,138,.9)', fms(220), 3);
        fxBurst(c.x, c.y, 'rgba(170,250,190,.95)', 6, c.r.width * 0.6, fms(220));
        floatText(el, '+' + e.n, 'buf');
        popStat(e.u, 'hp', 'rgba(90,210,120,.85)');
        sfx('buff');
      }
      await W8(140);
      break;
    }
    case 'zap': {
      // размах Громадины (и Великого мечника): удар достаётся и соседу цели — без снаряда
      if (!e.k && e.f != null && e.f === FX.lastAtt && FX.src == null) {
        const el = cardEl(e.t);
        if (el && !FX.skip) { const c = ctr(el); fxShake(el, 9, fms(150)); fxRing(c.x, c.y, c.r.width * 1.1, 'rgba(255,214,150,.95)', fms(180), 5); fxBurst(c.x, c.y, '#FFE3A0', 10, c.r.width * 0.7, fms(180)); }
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
      const [style, color, snd] = last ? ['icon', '#FF6A4A', 'whoosh'] : srcStyle(src);
      if (!to || FX.skip) break;
      sfx(snd);
      if (style === 'orb' && from) await bolt(from, to); // обычный снаряд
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
      // усиление останется и после боя (Охота, закалка, Вождь павших)
      const el = cardEl(e.u);
      if (el && !FX.skip) { const c = ctr(el); fxFloat(c.x, c.y - c.r.height * 0.42, 'навсегда', 'gold', fms(520)); fxRing(c.x, c.y, c.r.width * 1.35, 'rgba(255,214,102,.9)', fms(220), 3); }
      else { const p = FX.pos[e.u]; if (p && !FX.skip) fxFloat(p.x, p.y, 'навсегда +' + e.a + '/+' + e.h, 'gold', fms(520)); }
      await W8(90);
      break;
    }
    case 'dice': {
      // кубик Гоблинов: над тем, кто бросает (или над портретом)
      const el = e.u != null ? cardEl(e.u) : portEl(e.s);
      const p = el ? ctr(el) : e.u != null ? FX.pos[e.u] : null;
      if (p && !FX.skip) { sfx('dice'); await fxDice(p.x, p.y, e.n, fms(300)); }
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
      // Жажда: здоровье возвращается герою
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
    case 'cloud': {
      // заряд туче: искра от погибшего (или от того, кто зарядил) летит к туче своей стороны
      const el = $('#cl' + e.s), was = el && !el.hidden ? $$('.cp > i.on', el).length : 0;
      cloudSet(e.s, e.n, e.need);
      if (el && !FX.skip && e.n > was) {
        const to = ctr(el), p = e.u != null ? (cardEl(e.u) ? ctr(cardEl(e.u)) : FX.pos[e.u]) : null;
        if (p) fxBeam(p, to, { style: 'icon', icon: 'k_bolt', color: '#A9B6FF', ms: fms(130) });
        el.animate([{ transform: 'none' }, { transform: 'scale(1.25)', offset: 0.4 }, { transform: 'none' }], { duration: fms(200), easing: 'ease-out' });
        await W8(e.u != null ? 60 : 30);
      }
      break;
    }
    case 'volt': {
      const el = $('#cl' + e.s);
      if (el && !el.hidden && !FX.skip) { const c = ctr(el); fxRing(c.x, c.y, 70, 'rgba(169,182,255,.95)', fms(260), 4); fxFloat(c.x, c.y + 14, `Молния +${e.n}`, 'coin', fms(420)); sfx('zap'); await W8(90); }
      break;
    }
    case 'bolt': {
      // молния: вспышка и по разряду в каждую цель разом. Урон придёт следом отдельными шагами
      FX.src = null;
      if (FX.skip) break;
      const a = skyPoint(e.s), rm = RM();
      if (!rm) { const fl = fxEl('fxflash', 0, 0); fxRun(fl, [{ opacity: 0 }, { opacity: 0.5, offset: 0.12 }, { opacity: 0.1, offset: 0.3 }, { opacity: 0.4, offset: 0.4 }, { opacity: 0 }], { duration: fms(260) }); }
      sfx('storm');
      const f1 = fxFloat(a.r.left + a.r.width / 2, a.r.top + a.r.height / 2, `Молния: ${e.n}`, 'hero', fms(620));
      if (f1) f1.effect.target.style.setProperty('--c', '#CFE0FF');
      await Promise.all(e.t.map((u, i) => {
        const el = cardEl(u);
        if (!el) return null;
        const b = ctr(el);
        return sleep(fms(16) * i).then(() => fxLightning({ x: b.x + (i % 2 ? 1 : -1) * b.r.width * 0.4, y: Math.max(0, b.y - b.r.height * 1.7) }, b, '#A9C2FF', fms(170))).then(() => fxShake(el, 11, fms(140)));
      }));
      await W8(80);
      break;
    }
    case 'burn': {
      const x = at(e.u);
      if (!x) break;
      const src = e.f != null && String(e.f) !== String(e.u) ? (cardEl(e.f) ? ctr(cardEl(e.f)) : FX.pos[e.f]) : null, el0 = cardEl(e.u);
      if (e.n && src && el0 && !FX.skip) { sfx('fire'); await fxBeam(src, ctr(el0), { style: 'fire', color: '#FF8A2E', ms: fms(e.sp ? 95 : 120) }); }
      const y = at(e.u);
      if (!y) break;
      if (e.n) y.m.burn = e.n; else delete y.m.burn;
      syncRow(y.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) {
        const c = ctr(el);
        if (e.n) { fxGlow(el, 'rgba(255,138,46,.95)', fms(230)); floatText(el, e.sp ? 'Пожар' : 'Горит', 'gold'); } else { fxBurst(c.x, c.y, '#D6E2EA', 12, c.r.width * 0.7, fms(240)); floatText(el, 'Потушено', 'buf'); }
      }
      await W8(e.sp ? 70 : 100);
      break;
    }
    case 'scorch': {
      const el = cardEl(e.u);
      if (el && !FX.skip) { const c = ctr(el); fxBurst(c.x, c.y, '#FF8A2E', 10, c.r.width * 0.7, fms(200)); sfx('crackle'); }
      await W8(40);
      break;
    }
    case 'jail': {
      const x = at(e.u);
      if (!x) break;
      if (cardEl(e.by)) await beamFrom({ u: e.by }, e.u);
      const y = at(e.u);
      if (!y) break;
      y.m.jl = 1; FX.jail = FX.jail || {}; FX.jail[e.by] = e.u;
      syncRow(y.side);
      const el = cardEl(e.u), b = el && $('.bars', el);
      if (b && !FX.skip) { b.animate([{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: fms(130), easing: 'cubic-bezier(.5,0,.9,.6)' }); floatText(el, 'В темнице', 'gold'); sfx('cage'); }
      await W8(200);
      break;
    }
    case 'save': {
      // Собор: сосед остался с 1 здоровьем
      const x = at(e.u);
      if (!x) break;
      x.m.hp = 1;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) { const c = ctr(el); fxWings(c.x, c.y, c.r.width * 1.7, '#FFE9A8', fms(380)); fxRing(c.x, c.y, c.r.width * 1.7, 'rgba(255,233,168,.95)', fms(300), 5); floatText(el, 'Спасение', 'gold'); sfx('reborn'); }
      await W8(230);
      break;
    }
    case 'mount': {
      // всадник пересел: пара — новой карточкой; сам он уже убран своим событием или придёт следующим
      const x = at(e.u);
      if (!x || !e.m) break;
      const jl = x.m.jl;
      FX.rows[x.side][x.i] = Object.assign(clone(e.m), jl ? { jl } : null);
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) { const c = ctr(el); fxBadge(c.x, c.y, 'k_ride', '#3FC4DC', fms(300)); fxRing(c.x, c.y, c.r.width * 1.5, 'rgba(63,196,220,.95)', fms(260), 5); floatText(el, 'Верхом', 'buf'); sfx('hoof'); }
      await W8(200);
      break;
    }
    case 'stun': {
      const x = at(e.u);
      if (!x) break;
      if (e.v) { if (FX.src) await beamFrom(FX.src, e.u); x.m.stu = 1; } else delete x.m.stu;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (el && !FX.skip) { if (e.v) sfx('bellt'); floatText(el, e.v ? 'Оглушён' : 'Пропускает атаку', 'sleep'); fxShake(el, 6, fms(150)); }
      await W8(e.v ? 130 : 220);
      break;
    }
    case 'miss': {
      const el = cardEl(e.t);
      if (el && !FX.skip) { floatText(el, 'Мимо', 'wind'); sfx('whoosh'); }
      await W8(160);
      break;
    }
    case 'mute': {
      // Король волков: убитое охотником не срабатывает
      const p = FX.pos[e.u];
      if (p && !FX.skip) { fxBadge(p.x, p.y, 'k_hunt', '#E0603A', fms(260)); fxFloat(p.x, p.y - p.r.height * 0.2, 'Без Посмертия', 'dr', fms(480)); }
      await W8(140);
      break;
    }
    case 'xf': {
      // превращение (Двойник, Гоблин-фокусник, Медвежонок…): карточка становится другой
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
        const c = ctr(p), t = e.t === 'omen' ? 'Знамение' : e.t === 'place' ? 'Место: ' + PLACE[FX.f.place].rule : 'Дары';
        fxRing(c.x, c.y, c.r.width * 1.4, 'rgba(255,214,102,.95)', fms(500), 4);
        fxFloat(c.x, c.y + c.r.height * 0.6, t, 'coin', fms(900));
      }
      FX.src = null;
      await W8(e.t === 'place' ? 300 : 200);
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
  const shooters = $$('.card', rowEl(f.w)).slice(0, 7);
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
  const text = win ? (f.ghost ? 'Тень не получает урона.' : `${esc(opp)} получает ${f.dmg} урона.`) + capNote(f) : lose ? `Вы получаете ${f.dmg} урона.` + capNote(f) : 'Никто не получает урона.';
  const dead = F.v.me.hp <= 0 || !F.v.me.alive;
  // здоровье, которое вернули ваши существа, и спасение Лукреции
  const back = f.heal && f.heal[s] ? `<br><span class="good">Ваш герой вернул ${f.heal[s]} здоровья.</span>` : '';
  const safe = f.saved != null ? `<br><b>${f.saved === s ? 'Ваш герой должен был погибнуть' : 'Герой соперника должен был погибнуть'} — и остался с 5 здоровья.</b>` : '';
  const box = htmlEl(`<div class="result ${win ? 'win' : lose ? 'lose' : ''}"><div class="box"><h2 class="serif">${title}</h2><p>${text}${back}${safe}${dead ? '<br><b>Ваш герой выбыл.</b>' : ''}</p><button class="btn wide" id="fNext">${dead ? 'Итоги' : 'В таверну'}</button></div></div>`);
  $('#fight').appendChild(box);
  const bx = $('.box', box);
  bx.animate([{ transform: 'scale(.6) translateY(20px)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: RM() ? 200 : 520, easing: 'cubic-bezier(.2,.8,.3,1)' });
  sfx(win ? 'win' : lose ? 'lose' : 'tick');
  if (win && !RM()) setTimeout(() => { const c = ctr(bx); fxBurst(c.x, c.y - c.r.height * 0.3, '#FFD66B', 26, c.r.width * 0.7, 1100); }, 250);
  const next = () => {
    if (FX !== F) return;
    FX = null;
    markFight(App.ctrl ? App.ctrl.gid : '', f.round);
    App.fightBusy = false;
    App.update();
  };
  $('#fNext').onclick = next;
}
