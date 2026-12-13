// ===================== ЭКРАН БОЯ =====================
// Бой уже посчитан (журнал событий в view.fight.log) — здесь его только показываем шаг за шагом.
// Сверху — соперник, снизу — вы. «×2» — быстрее, «Пропустить» — сразу к итогу.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const htmlEl = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const sigOf = (m) => [m.atk, m.hp, m.g, Object.keys(m.kw || {}).sort().join(), (m.dr || []).length].join('|');

let FX = null; // текущий показ боя

function showFight(v) {
  const f = v.fight, s = f.side, c = App.ctrl;
  const me = v.me;
  const oppP = f.ghost ? null : v.players.find((p) => p.pid === (s === 0 ? f.b : f.a));
  const opp = f.ghost ? { name: 'Тень: ' + f.ghost.name, hero: f.ghost.hero, hp: null } : { name: oppP ? oppP.name : '—', hero: oppP && oppP.hero, hp: oppP ? oppP.hp : null };
  // здоровье до боя: если проиграл — прибавить полученный урон
  const lostMe = f.w === 1 - s, lostOpp = f.w === s;
  const hpMeBefore = me.hp + (lostMe ? f.dmg : 0);
  const hpOppBefore = opp.hp == null ? null : opp.hp + (lostOpp ? f.dmg : 0);
  const portrait = window.innerWidth < window.innerHeight;
  show('fight', `<div class="fight${portrait ? ' portrait' : ''}" id="fight">
    <div class="fh top" id="fhOpp">${heroPortrait(opp.hero)}<div class="fn">${esc(opp.name)}</div>${opp.hp == null ? '' : `<div class="fhp">${glyph('i_heart')}<span id="hpOpp">${hpOppBefore}</span></div>`}</div>
    <div class="frow opp" id="fOpp"></div>
    <div class="frow mine" id="fMine"></div>
    <div class="fh bot" id="fhMe">${heroPortrait(me.hero)}<div class="fn">${esc(me.name)}</div><div class="fhp">${glyph('i_heart')}<span id="hpMe">${hpMeBefore}</span></div></div>
    <div class="fctl"><button type="button" class="tb${SET.speed > 1 ? ' on' : ''}" id="fSpeed" aria-pressed="${SET.speed > 1}">×2</button><button type="button" class="tb" id="fSkip">Пропустить</button></div>
  </div>`);
  closeSheet();
  $('#toast').hidden = true;
  layoutFight();
  const init = f.log[0];
  FX = { v, f, s, rows: [init.b[0].map((m) => clone(m)), init.b[1].map((m) => clone(m))], i: 1, skip: false, done: false, after: { me: me.hp, opp: opp.hp } };
  syncRow(0); syncRow(1);
  $('#fSpeed').onclick = () => {
    SET.speed = SET.speed > 1 ? 1 : 2; saveSettings();
    $('#fSpeed').classList.toggle('on', SET.speed > 1);
    $('#fSpeed').setAttribute('aria-pressed', String(SET.speed > 1));
  };
  $('#fSkip').onclick = () => { if (FX) FX.skip = true; };
  App.fightBusy = true;
  runFight(FX).catch((e) => { console.error(e); finishFight(FX); });
}

function layoutFight() {
  const el = $('#fight');
  if (!el) return;
  const portrait = el.classList.contains('portrait');
  const W = el.clientWidth - (portrait ? 24 : 80 + 110 + 20), H = el.clientHeight - (portrait ? 200 : 30);
  const gap = H < 430 ? 6 : 10;
  const byW = (W - 6 * gap) / 7;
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

// перерисовать ряд, переиспользуя карточки (и плавно сдвинуть их на новые места)
function syncRow(side) {
  const row = rowEl(side);
  if (!row) return;
  const list = FX.rows[side];
  const old = new Map($$('.card', row).map((el) => [el.dataset.u, el]));
  const first = new Map();
  old.forEach((el, u) => first.set(u, el.getBoundingClientRect()));
  const out = [];
  for (const m of list) {
    const key = String(m.u);
    let el = old.get(key);
    if (!el || el.dataset.sig !== sigOf(m)) {
      const n = htmlEl(cardHTML(m));
      n.dataset.sig = sigOf(m);
      if (!el && !FX.skip) n.classList.add('born');
      el = n;
    }
    old.delete(key);
    out.push(el);
  }
  row.replaceChildren(...out);
  if (FX.skip) return;
  for (const el of out) {
    const fr = first.get(el.dataset.u);
    if (!fr) continue;
    const r = el.getBoundingClientRect();
    const dx = fr.left - r.left;
    if (Math.abs(dx) > 1) {
      el.style.transition = 'none';
      el.style.transform = `translateX(${dx}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = ''; el.style.transform = ''; }));
    }
  }
}

function floatText(el, text, cls) {
  if (!el || FX.skip) return;
  const r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'dmg ' + (cls || '');
  d.textContent = text;
  d.style.left = r.left + r.width / 2 + 'px';
  d.style.top = r.top + r.height / 2 + 'px';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 850);
}

const W8 = (ms) => (FX.skip ? Promise.resolve() : sleep(ms / (SET.speed || 1)));

async function bolt(fromEl, toEl) {
  if (!fromEl || !toEl || FX.skip) return;
  const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'bolt';
  d.style.left = a.left + a.width / 2 + 'px';
  d.style.top = a.top + a.height / 2 + 'px';
  d.style.transitionDuration = (0.28 / (SET.speed || 1)) + 's';
  document.body.appendChild(d);
  await sleep(20);
  d.style.left = b.left + b.width / 2 + 'px';
  d.style.top = b.top + b.height / 2 + 'px';
  await W8(290);
  d.remove();
}

async function lunge(u, t) {
  const a = cardEl(u), b = cardEl(t);
  if (!a || !b || FX.skip) return;
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const dx = (rb.left - ra.left) * 0.82, dy = (rb.top - ra.top) * 0.82;
  const dur = 0.17 / (SET.speed || 1);
  a.style.zIndex = 5;
  a.style.transition = `transform ${dur}s ease-in`;
  a.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
  await sleep(dur * 1000);
  a.style.transition = `transform ${dur * 1.2}s ease-out`;
  a.style.transform = '';
  setTimeout(() => { a.style.zIndex = ''; a.style.transition = ''; }, dur * 1200 + 20);
}

async function stepFight(e) {
  const at = (u) => findM(u);
  switch (e.e) {
    case 'att': await lunge(e.u, e.t); break;
    case 'hit': {
      const x = at(e.u);
      if (!x) break;
      x.m.hp = e.hp;
      syncRow(x.side);
      const el = cardEl(e.u);
      if (e.poison) floatText(el, 'Яд');
      else if (e.d > 0) floatText(el, '−' + e.d);
      if (el && !FX.skip) { el.classList.add('hitme'); setTimeout(() => el.classList.remove('hitme'), 320); }
      await W8(90);
      break;
    }
    case 'kw': {
      const x = at(e.u);
      if (!x) break;
      if (e.v) x.m.kw[e.k] = 1; else delete x.m.kw[e.k];
      syncRow(x.side);
      if (!e.v && e.k === 'shield') floatText(cardEl(e.u), 'Эгида', 'buf');
      await W8(140);
      break;
    }
    case 'buf': {
      const x = at(e.u);
      if (!x) break;
      const da = e.atk - x.m.atk, dh = e.hp - x.m.hp;
      x.m.atk = e.atk; x.m.hp = e.hp;
      syncRow(x.side);
      if (da || dh) floatText(cardEl(e.u), (da >= 0 ? '+' : '−') + Math.abs(da) + '/' + (dh >= 0 ? '+' : '−') + Math.abs(dh), 'buf');
      await W8(140);
      break;
    }
    case 'die': {
      const x = at(e.u);
      if (!x) break;
      const el = cardEl(e.u);
      if (el && !FX.skip) { el.classList.add('dying'); await W8(260); }
      const y = at(e.u);
      if (y) { FX.rows[y.side].splice(y.i, 1); syncRow(y.side); }
      break;
    }
    case 'sum': {
      FX.rows[e.s].splice(Math.min(e.i, FX.rows[e.s].length), 0, clone(e.m));
      syncRow(e.s);
      await W8(230);
      break;
    }
    case 'zap': {
      const from = e.f != null ? cardEl(e.f) : null;
      const src = from || $(e.s === FX.s ? '#fhMe .hp-port' : '#fhOpp .hp-port');
      await bolt(src, cardEl(e.t));
      break;
    }
    case 'trig': {
      const el = cardEl(e.u);
      if (el && !FX.skip) { el.classList.remove('trig'); void el.offsetWidth; el.classList.add('trig'); }
      await W8(160);
      break;
    }
    case 'hero': {
      const h = $(e.s === FX.s ? '#fhMe' : '#fhOpp');
      if (h && !FX.skip) { h.classList.add('glow'); setTimeout(() => h.classList.remove('glow'), 600); }
      await W8(260);
      break;
    }
    default: break;
  }
}

async function runFight(F) {
  await W8(650);
  const log = F.f.log;
  for (; F.i < log.length; F.i++) {
    if (FX !== F) return;
    const e = log[F.i];
    if (e.e === 'end') break;
    await stepFight(e);
  }
  if (FX !== F) return;
  if (F.skip) { syncRow(0); syncRow(1); }
  await W8(350);
  finishFight(F);
}

function finishFight(F) {
  if (F.done) return;
  F.done = true;
  const f = F.f, s = F.s;
  const win = f.w === s, lose = f.w === 1 - s;
  const hm = $('#hpMe'), ho = $('#hpOpp');
  if (hm) hm.textContent = F.after.me;
  if (ho && F.after.opp != null) ho.textContent = F.after.opp;
  const opp = $('#fhOpp .fn') ? $('#fhOpp .fn').textContent : 'Соперник';
  const title = win ? 'Победа!' : lose ? 'Поражение' : 'Ничья';
  const text = win ? (f.ghost ? 'Тень не получает урона.' : `${esc(opp)} получает ${f.dmg} урона.`) : lose ? `Вы получаете ${f.dmg} урона.` : 'Никто не получает урона.';
  const dead = F.v.me.hp <= 0 || !F.v.me.alive;
  const box = htmlEl(`<div class="result ${win ? 'win' : lose ? 'lose' : ''}"><div class="box"><h2 class="serif">${title}</h2><p>${text}${dead ? '<br><b>Ваш герой выбыл.</b>' : ''}</p><button class="btn wide" id="fNext">${dead ? 'Итоги' : 'В таверну'}</button></div></div>`);
  $('#fight').appendChild(box);
  const next = () => {
    if (FX !== F) return;
    FX = null;
    markFight(App.ctrl ? App.ctrl.gid : '', f.round);
    App.fightBusy = false;
    App.update();
  };
  $('#fNext').onclick = next;
}
