// ===================== РЕЙТИНГ: хранение, партия, экран =====================
// Расчёты — в 31-rating.js. Здесь: pan:rating (рейтинг, число партий, лучший, история), pan:rbots (пул ботов).
// Рейтинг меняют только рейтинговые партии с ботами; сетевые и обычные партии его не трогают.

function ratingState() { return Object.assign({ r: RATING_START, n: 0, best: RATING_START, hist: [] }, store.get('rating', {})); }
function ratingPool() {
  let p = store.get('rbots', null);
  if (!Array.isArray(p) || p.length !== POOL_N || p[0].v !== POOL_V) { p = makeBotPool(); store.set('rbots', p); }
  // имена — из кода, рейтинги и число партий — сохранённые; любимая фракция, которой больше нет, — заменяется
  const fresh = makeBotPool();
  let ch = false;
  for (const b of p) { const f = fresh[b.id]; if (f && b.name !== f.name) { b.name = f.name; ch = true; } if (f && b.fav && !TRIBES[b.fav]) { b.fav = f.fav || TRIBE_IDS[b.id % TRIBE_IDS.length]; ch = true; } }
  if (ch) store.set('rbots', p);
  return p;
}
const leagueTag = (r) => `<span class="lg lg-${leagueOf(r).id}">${leagueOf(r).name}</span>`;

// итог рейтинговой партии — один раз (G.rateRes)
function rateFinish(G) {
  if (!G || !G.rated || G.rateRes) return G && G.rateRes;
  const st = ratingState(), pool = ratingPool();
  // эту же партию уже доиграли на другом устройстве — второй раз не считаем
  const was = (st.hist || []).find((h) => h.g != null && h.g === G.seed);
  if (was) return (G.rateRes = Object.assign({ up: 0 }, was));
  const lg0 = leagueOf(st.r).id;
  const h = rateGame(G, st, pool, Date.now());
  store.set('rating', st); store.set('rbots', pool);
  G.rateRes = Object.assign({ up: leagueOf(st.r).id !== lg0 ? (st.r > h.before ? 1 : -1) : 0 }, h);
  return G.rateRes;
}
// незаконченная рейтинговая партия, которую бросили: худшее из возможных мест
function rateAbandon(G) {
  if (!G || !G.rated || G.rateRes || G.phase === 'over') return;
  abandonPlace(G);
  rateFinish(G);
}

function startRated() {
  soloDrop();
  const st = ratingState(), pool = ratingPool();
  const r = rngFrom({ s: newSeed() }, 's');
  const opps = pickOpponents(pool, st.r + matchShift(st).sh, r);
  const players = [{ name: SET.name || 'Вы', bot: 0, rating: st.r }];
  for (const b of opps) players.push({ name: b.name, bot: skLevel(b.sk), botSk: formSk(b, r), botStyle: b.st, botFav: b.fav, rid: b.id, rating: b.r });
  const G = newGame({ players, mods: modsOpt(), rated: true });
  G.mt = Date.now();
  App.ctrl = soloCtrl(G);
  App.ctrl.save();
  App.update();
}

function ratedSheet() {
  const st = ratingState();
  const cal = st.n < RATING_CALIB, sh = matchShift(st).sh;
  const s = openSheet(`<h2>Рейтинговая партия</h2>
    <p>Ваш рейтинг: <b>${st.r}</b> ${leagueTag(st.r)}${cal ? ` · калибровка ${st.n} из ${RATING_CALIB}` : ''}</p>
    <p>${sh ? `Соперники в среднем на <b>${sh}</b> сильнее вас.` : 'Соперники — вашей силы.'} Места 1–4 поднимают рейтинг, 5–8 — опускают.</p>
    <details class="more"><summary>Подробнее</summary>
      <p class="muted">7 ботов из постоянного пула: пятеро близки к этой силе, один заметно сильнее, один слабее. Каждые ${SHIFT.block} партий планка меняется: играете хорошо — поднимается, тяжело — опускается.</p>
      <p class="muted">Сколько рейтинга дадут или отнимут — зависит от рейтингов соперников.${cal ? ' В калибровке изменения вдвое больше.' : ''} Если бросить партию, засчитается худшее из возможных мест. Фракции здесь всегда случайные.</p></details>
    <div class="field"><label for="rnIn">Ваше имя</label><input type="text" id="rnIn" maxlength="16" placeholder="Вы" value="${esc(SET.name)}" autocomplete="off"></div>
    <div class="field"><label>Дополнительно</label>${modsHTML('rgMods')}</div>
    <div class="acts stick"><button class="btn sec" data-close>Отмена</button><button class="btn" id="rgGo">Начать</button></div>`);
  bindMods('rgMods');
  $('#rnIn').addEventListener('input', (e) => { SET.name = e.target.value.trim().slice(0, 16); saveSettings(); });
  $('#rgGo').onclick = () => {
    $('#rnIn').blur();
    const old = store.get('solo', null);
    if (old && gameOk(old) && old.phase !== 'over') {
      s.close();
      confirmSheet('Начать заново?', dropText(old), 'Начать', startRated, true);
    } else { s.close(); startRated(); }
  };
}

// плашка в меню
function ratingPlaque() {
  const st = ratingState();
  const sub = st.n === 0 ? 'ещё не играли' : st.n < RATING_CALIB ? `калибровка ${st.n} из ${RATING_CALIB}` : `${st.n} ${plural(st.n, 'партия', 'партии', 'партий')}`;
  return `<button type="button" class="rplq" id="mRate"><span class="rnum serif">${st.r}</span>${leagueTag(st.r)}<span class="rsub">${sub}</span></button>`;
}

// график последних 20 партий
function ratingChart(hist) {
  const h = hist.slice(-20);
  if (!h.length) return '<p class="muted">Здесь появится график после первой рейтинговой партии.</p>';
  const pts = [h[0].before].concat(h.map((x) => x.r));
  const lo = Math.min(...pts) - 20, hi = Math.max(...pts) + 20;
  const W = 600, H = 180, px = (i) => 24 + (i * (W - 48)) / Math.max(1, pts.length - 1), py = (v) => H - 20 - ((v - lo) * (H - 40)) / (hi - lo);
  const lines = LEAGUES.filter((L) => L.from > lo && L.from < hi).map((L) => `<line x1="0" x2="${W}" y1="${py(L.from).toFixed(1)}" y2="${py(L.from).toFixed(1)}" class="rcl"/><text x="${W - 4}" y="${(py(L.from) - 4).toFixed(1)}" class="rct" text-anchor="end">${L.name}</text>`).join('');
  const path = pts.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
  const dots = h.map((x, i) => `<circle cx="${px(i + 1).toFixed(1)}" cy="${py(x.r).toFixed(1)}" r="5" class="${x.d >= 0 ? 'rcu' : 'rcd'}"/>`).join('');
  return `<svg class="rchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Рейтинг за последние ${h.length} ${plural(h.length, 'партию', 'партии', 'партий')}">${lines}<path d="${path}" class="rcp"/>${dots}</svg>`;
}

const fmtDay = (t) => { if (!t) return ''; const d = new Date(t); return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`; };

function showRating(back) {
  const st = ratingState(), pool = ratingPool();
  const L = leagueOf(st.r), next = LEAGUES[LEAGUES.indexOf(L) + 1];
  const rows = pool.map((b) => ({ name: b.name, r: b.r, st: b.st, n: b.n || 0 })).concat([{ me: 1, name: SET.name || 'Вы', r: st.r }]).sort((a, b) => b.r - a.r);
  const myPos = rows.findIndex((x) => x.me) + 1;
  const hist = st.hist.slice().reverse().slice(0, 20);
  const el = show('rating', `<div class="page"><div class="wrap" style="max-width:760px">
    <div class="topbar">${BACK}<h1 class="serif">Рейтинг</h1></div>
    <div class="panel rtop"><div class="rbig serif">${st.r}</div><div>${leagueTag(st.r)}</div>
      <p class="muted">${st.n < RATING_CALIB ? `Калибровка: ${st.n} из ${RATING_CALIB} партий (изменения вдвое больше). ` : ''}${next ? `До лиги «${next.name}» — ${next.from - st.r}. ` : 'Высшая лига. '}Лучший: ${st.best}. Место среди ботов пула: ${myPos} из ${rows.length}.</p>
      <div class="acts"><button class="btn" id="rtPlay">Рейтинговая партия</button></div></div>
    <div class="panel"><h2>Последние партии</h2>${ratingChart(st.hist)}
      ${hist.length ? `<div class="rhist">${hist.map((x) => `<div class="rh"><span class="pl">${x.place}</span><span class="nmx"><b>${x.d >= 0 ? '+' : ''}${x.d} → ${x.r}</b><span>${HERO[x.hero] ? esc(HERO[x.hero].name) + ' · ' : ''}соперники ~${x.opp}${x.calib ? ' · калибровка' : ''}</span></span><span class="muted">${fmtDay(x.t)}</span></div>`).join('')}</div>` : ''}</div>
    <div class="panel"><h2>Лиги</h2><div class="lgs">${LEAGUES.map((x, i) => `<span>${leagueTag(x.from)} ${x.from}${LEAGUES[i + 1] ? '–' + (LEAGUES[i + 1].from - 1) : '+'}</span>`).join('')}</div></div>
    <div class="panel"><h2>Таблица</h2><p class="muted">${POOL_N} ботов со своим рейтингом: начальный им выставил турнир между собой, дальше он меняется в партиях с вами. Стиль — как бот играет.</p>
      <div class="rtab">${rows.map((x, i) => `<div class="rt${x.me ? ' me' : ''}"><span class="pl">${i + 1}</span><span class="nmx"><b>${esc(x.name)}</b><span>${x.me ? 'вы' : esc(BOT_STYLES[x.st] || '') + (x.n ? ' · ' + x.n + ' ' + plural(x.n, 'партия', 'партии', 'партий') + ' с вами' : '')}</span></span><span class="rv">${x.r}</span>${leagueTag(x.r)}</div>`).join('')}</div></div>
    <div class="panel"><button class="btn ghost" id="rtReset">Сбросить рейтинг</button></div>
  </div></div>`);
  onBack(el, back || showMenu);
  $('#rtPlay').onclick = ratedSheet;
  $('#rtReset').onclick = () => confirmSheet('Сбросить рейтинг?', 'Рейтинг вернётся к 1000, история и рейтинги ботов — к началу. Партия, если идёт, не пропадёт.', 'Сбросить', () => { store.set('rating', { z: Date.now() }); store.del('rbots'); showRating(back); }, true);
  return el;
}
