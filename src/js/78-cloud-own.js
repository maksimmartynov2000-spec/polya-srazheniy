// ===================== ОБЛАКО «ПРЕСТОЛА»: что хранить и как объединять (версия 37) =====================
// Связь, очередь, состояния и окно кода — 57-cloud.js (общий файл всех игр владельца), расчёты объединения — 32-progress.js.
// Запись — JSON:
//   v: 1
//   r: рейтинг, как в pan:rating (последние 100 партий с номерами — по ним две цепочки складываются в одну)
//   q: пул ботов { v: версия пула, r: [[рейтинг, партий], …] по номеру бота } — от того же рейтинга, что взят за основу
//      (до версии 48 — поле b без версии: там прежние 48 ботов, его больше не читаем)
//   s: незаконченная партия с ботами, mt — время последнего хода; имя игрока вычищено (soloStrip)
//   w: [показанный бой, знамение, второе знамение] — что из партии s уже показывали
//   e: [[номер, время], …] партии, которые доиграли или бросили
//   n: закрытые подсказки
//   k: незаконченный Поход (как s, без имени), kw — какой бой в нём уже показан; p: прогресс Похода (pan:trekp) — версия 47
//   y: итоги «Испытания дня» — дата, место, герой, ходы, место второго игрока (33-daily, версия 38)
// Не отправляется никогда: имя игрока, сетевая партия, настройки, тема, звук, номер устройства из сетевой игры
// (у облака свой случайный номер — pan:cldev). Незнакомые поля (из новой версии игры) остаются в записи как были.
const CL_V = 1, CL_MAX = 40000, CL_HINTS = ['hinted', 'hintMin'];
// в Престоле нет сохранения в файл — тексты без него
CLOUD_TXT.size = 'Прогресс не помещается в облако. Он остался на устройстве.';
CLOUD_IN.old = 'Этот браузер слишком старый для облака. Прогресс остаётся на устройстве.';

const clObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const clKey = (G) => G.seed + ':' + (G.mt || 0);
const clGid = (G) => 'solo-' + G.seed;
const clLive = (G) => !!G && G.phase !== 'over';

function clParse(text) {
  const d = JSON.parse(text);
  if (!clObj(d) || !(d.v >= 1)) return null;
  if (d.v > CL_V) return 'new';
  const num = Number.isFinite;
  if (clObj(d.r) && num(d.r.r) && num(d.r.n)) d.r = Object.assign({}, d.r, { hist: (Array.isArray(d.r.hist) ? d.r.hist : []).filter((h) => clObj(h) && num(h.t) && num(h.d)) }); else d.r = null;
  if (!clObj(d.q) || !num(d.q.v) || !Array.isArray(d.q.r) || !d.q.r.every((x) => Array.isArray(x) && num(x[0]) && num(x[1]))) d.q = null;
  if (!clObj(d.s) || !num(d.s.seed) || !num(d.s.round) || !Array.isArray(d.s.players) || !d.s.players.some(isMe)) d.s = null;
  d.w = Array.isArray(d.w) ? [0, 1, 2].map((i) => +d.w[i] || 0) : [0, 0, 0];
  d.e = (Array.isArray(d.e) ? d.e : []).filter((x) => Array.isArray(x) && num(x[0]) && num(x[1]));
  d.n = (Array.isArray(d.n) ? d.n : []).filter((x) => typeof x === 'string');
  d.y = (Array.isArray(d.y) ? d.y : []).filter(dailyOk);
  if (!clObj(d.k) || !num(d.k.seed) || !num(d.k.round) || !clObj(d.k.trek) || !Array.isArray(d.k.players) || !d.k.players.some(isMe)) d.k = null;
  if (!trekpOk(d.p)) d.p = null;
  return d;
}

const clPool = (b) => (b ? makeBotPool().map((p, i) => (b[i] ? Object.assign(p, { r: b[i][0], n: b[i][1] }) : p)) : null);
const clRead = (d) => ({ rating: d ? d.r : null, rbots: d && d.q && d.q.v === POOL_V ? d.q.r : null, solo: d ? d.s : null, done: d ? d.e : [] });
function clLocal() {
  const r = store.get('rating', null), b = store.get('rbots', null), G = store.get('solo', null), has = !!r && (r.n > 0 || r.z > 0);
  return {
    rating: has ? r : null, rbots: has && r.n && Array.isArray(b) && b.length && b[0].v === POOL_V ? b.map((x) => [x.r, x.n || 0]) : null,
    solo: gameOk(G) && clLive(G) ? soloStrip(G) : null, done: store.get('done', []),
  };
}
const clTrek = () => { const G = trekLive(); return G ? soloStrip(G) : null; };
const clShown = (G) => { const o = store.get('omenSeen', {}), id = clGid(G); return [seenFight(id), +!!o[id], +!!o[id + ':2']]; };

// партия, про которую надо спросить: { k: 'ask', solo } — какую продолжить; { k: 'done', solo } — открытую уже закончили
// (или то же испытание дня уже начали) на другом устройстве
let clPend = null, clQuiet = false, clTm = 0;
const clSplash = () => !!(window.__SPLASH && window.__SPLASH.on);
// партия «под руками»: открыта и заставка уже ушла
const clOpen = () => !!App.ctrl && App.ctrl.kind === 'solo' && !App.ctrl.trek && App.ctrl.G.phase !== 'over' && !clSplash();
// какие партии записи уже знакомы этому устройству: видели или отправили сами
const clKnow = (G) => { const l = store.get('clkeys', []), k = clKey(G); if (!l.includes(k)) store.set('clkeys', l.concat(k).slice(-12)); };

// запись + всё, что есть на устройстве
function clJoin(was) {
  const c = clRead(was), l = clLocal(), m = mergeProgress(c, l), d = Object.assign({ v: CL_V }, was);
  // игрок ещё не выбрал — партия в облаке остаётся на месте
  const s = clPend && clPend.k === 'ask' && l.solo && c.solo && !m.done.some((x) => x[0] === c.solo.seed) ? c.solo : m.solo;
  d.r = m.rating.n || m.rating.z ? m.rating : null;
  delete d.b;
  if (!d.q || d.q.v <= POOL_V) d.q = d.r && m.rbots ? { v: POOL_V, r: m.rbots } : null;
  d.s = s;
  d.w = [0, 0, 0];
  if (s) {
    const own = l.solo && l.solo.seed === s.seed ? clShown(s) : [0, 0, 0], old = c.solo && c.solo.seed === s.seed ? was.w : [0, 0, 0];
    d.w = own.map((x, i) => Math.max(x, old[i]));
    clKnow(s);
  }
  d.e = m.done;
  d.y = mergeDaily(was ? was.y : [], dailyList());
  // Поход: последний, в котором ходили; у прогресса ничего не теряется
  const tk = clTrek(), k = mergeTrek(was && was.k, tk, m.done), own = !!k && !!tk && k.seed === tk.seed;
  d.kw = k ? Math.max(own ? seenFight('trek-' + k.seed) : 0, was && was.k && was.k.seed === k.seed ? +was.kw || 0 : 0) : 0;
  d.k = k;
  d.p = mergeTrekp(was && was.p, store.get('trekp', null));
  d.n = [...new Set((was ? was.n : []).concat(CL_HINTS.filter((k) => store.get(k, false))))].sort();
  return d;
}

// добавить на устройство то, чего здесь нет
function clTake(d) {
  clPend = null;
  if (!d) { store.del('cljoin'); return { any: false, full: false }; }
  const c = clRead(d), l = clLocal(), m = mergeProgress(c, l), set = {}, del = [];
  const over = (G) => m.done.some((x) => x[0] === G.seed) || m.rating.hist.some((h) => h.g != null && h.g === G.seed);
  if (m.rating.n || m.rating.z) {
    const st = store.get('rating', null);
    if (JSON.stringify(st) !== JSON.stringify(m.rating)) set.rating = m.rating;
    if (JSON.stringify(l.rbots) !== JSON.stringify(m.rbots)) { if (m.rbots) set.rbots = clPool(m.rbots); else if (m.rating.z) del.push('rbots'); }
  }
  if (JSON.stringify(l.done) !== JSON.stringify(m.done)) set.done = m.done;
  { const y = mergeDaily(d.y, dailyList()); if (JSON.stringify(y) !== JSON.stringify(dailyList())) set.daily = y; }
  { const p = mergeTrekp(d.p, store.get('trekp', null)); if (p && JSON.stringify(p) !== JSON.stringify(store.get('trekp', null))) set.trekp = p; }
  // Поход: открытый под руками не трогаем; иначе ставим тот, в котором ходили последним
  let trekSwap = false;
  if (!(App.ctrl && App.ctrl.trek && !clSplash())) {
    const tk = clTrek(), rk = d.k && gameOk(d.k) ? d.k : null, k = mergeTrek(rk, tk, m.done);
    if (k && (!tk || clKey(k) !== clKey(tk))) { set.trek = soloNamed(k, SET.name); trekSwap = true; if (+d.kw > seenFight('trek-' + k.seed)) markFight('trek-' + k.seed, +d.kw); } else if (!k && tk) { del.push('trek'); trekSwap = true; }
  }
  for (const k of CL_HINTS) if (d.n.includes(k) && !store.get(k, false)) set[k] = true;

  // партия: другой версии правил — не берём, свою ею не затираем
  const mine = l.solo, rec = c.solo && gameOk(c.solo) && clLive(c.solo) && !over(c.solo) ? c.solo : null, open = clOpen();
  const news = !!rec && !!mine && clKey(rec) !== clKey(mine), foreign = !!rec && !store.get('clkeys', []).includes(clKey(rec));
  // то же испытание дня, но на одном из устройств герой ещё не выбран: выбирать не из чего, начатое важнее
  const day = news && rec.seed === mine.seed && (dailyFresh(mine) || dailyFresh(rec));
  let swap = false;
  if (mine && open && (over(mine) || (day && !dailyFresh(rec)))) clPend = { k: 'done', solo: rec, w: d.w };
  else if (news && !day && !over(mine) && ((store.get('cljoin', 0) && rec.seed !== mine.seed) || (open && foreign))) clPend = { k: 'ask', solo: rec, w: d.w };
  else {
    const bad = mine && over(mine);
    if (rec && (!mine || bad || (m.solo && news && clKey(m.solo) === clKey(rec)))) { set.solo = soloNamed(rec, SET.name); swap = true; } else if (bad) { del.push('solo'); swap = true; }
    if (rec) clKnow(rec);
    store.del('cljoin');
  }
  let ok = true;
  clQuiet = true;
  try {
    if (set.solo) clMarks(rec, d.w);
    for (const k in set) ok = store.set(k, set[k]) && ok;
    for (const k of del) store.del(k);
  } finally { clQuiet = false; }
  // партия открылась сама под заставкой, игрок её ещё не видел — ставим свежую
  if (swap && ok && App.ctrl && App.ctrl.kind === 'solo' && !App.ctrl.trek && clSplash()) { App.ctrl = null; if (!resumeSolo()) showMenu(); }
  if (trekSwap && ok && App.ctrl && App.ctrl.trek) { App.ctrl = null; if (!resumeTrek()) showMenu(); }
  if (clPend) clAskSoon(300);
  return { any: ok && (Object.keys(set).length + del.length > 0), full: !ok };
}
// что в этой партии уже показывали на другом устройстве — здесь не повторяем
function clMarks(G, w) {
  const id = clGid(G);
  if (w[0] > seenFight(id)) markFight(id, w[0]);
  const o = store.get('omenSeen', {});
  if (w[1]) o[id] = 1;
  if (w[2]) o[id + ':2'] = 1;
  if (w[1] || w[2]) store.set('omenSeen', o);
}

// ---------- вопрос о партии ----------
function clAskSoon(ms) { clearTimeout(clTm); clTm = setTimeout(clAsk, ms); }
const clBusy = () => App.screen === 'fight' || !!App.eotBusy || !!drag;
function clAsk() {
  const p = clPend;
  if (!p) return;
  // окно кода уступает место вопросу, остальные окна, бой и заставка — нет
  if (clBusy() || clSplash() || document.hidden || (sheetOpen() && !$('#clBox'))) { clAskSoon(700); return; }
  const mine = App.ctrl && App.ctrl.kind === 'solo' && !App.ctrl.trek ? App.ctrl.G : store.get('solo', null), rec = p.solo;
  const line = (G) => { const me = G.players.find(isMe), h = me && HERO[me.hero]; return `ход ${G.round}${h ? ' · ' + esc(h.name) : ''}${G.rated ? ' · рейтинговая' : G.daily ? ' · испытание дня' : ''}`; };
  if (p.k === 'ask' && !clLive(mine)) { clPend = null; cloud.sync({ read: 1 }); return; }
  if (p.k === 'done') {
    const day = !!rec && !!mine && rec.seed === mine.seed;
    const s = openSheet(`${day ? '<h2>Испытание уже начато</h2><p>Вы уже играете его на другом устройстве. Попытка одна, поэтому продолжить можно только ту партию.</p>' : '<h2>Партия уже закончена</h2><p>Её доиграли или начали новую на другом устройстве.</p>'}
      <div class="acts">${rec ? '<button class="btn sec" id="clMenu">В меню</button><button class="btn" id="clGo">' + (day ? 'Продолжить' : 'Продолжить новую') + '</button>' : '<button class="btn" id="clMenu">В меню</button>'}</div>`, { modal: true });
    const go = (on) => { s.close(); clPend = null; if (rec) clPut(rec, p.w); else store.del('solo'); App.ctrl = null; if (!on || !resumeSolo()) showMenu(); cloud.sync({}); };
    $('#clMenu').onclick = () => go(false);
    if (rec) $('#clGo').onclick = () => go(true);
    return;
  }
  const same = rec.seed === mine.seed;
  const s = openSheet(`<h2>Какую партию продолжить?</h2><p>${same ? 'В эту партию играли и на другом устройстве.' : 'Незаконченная партия есть и здесь, и в облаке. Останется одна.'}</p>
    <div class="clpick"><button class="btn sec" id="clHere"><b>На этом устройстве</b><span>${line(mine)}</span></button><button class="btn sec" id="clThere"><b>Из облака</b><span>${line(rec)}</span></button></div>`, { modal: true });
  const end = () => { clPend = null; store.del('cljoin'); clKnow(rec); cloud.touch(); cloud.sync({}); };
  $('#clHere').onclick = () => {
    s.close();
    mine.mt = Math.max(Date.now(), (rec.mt || 0) + 1);
    store.set('solo', mine);
    if (!same) { dailyAbandon(rec); soloDone(rec); }
    end();
    if (App.ctrl) App.update();
  };
  $('#clThere').onclick = () => {
    const was = !!App.ctrl;
    s.close();
    if (!same) { dailyAbandon(mine); soloDone(mine); }
    clPut(rec, p.w);
    App.ctrl = null;
    end();
    if (!was || !resumeSolo()) showMenu();
  };
}
function clPut(rec, w) { clMarks(rec, w); store.set('solo', soloNamed(rec, SET.name)); }

// палец на экране — перерисуем после касания, чтобы кнопка из-под него не ушла
let clDown = false, clLate = false;
for (const [ev, on] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) document.addEventListener(ev, () => { clDown = on; if (!on && clLate) setTimeout(clFresh, 80); }, true);
function clFresh() {
  if (clDown) { clLate = true; return; }
  clLate = false;
  if (App.screen === 'menu') showMenu(); else if (App.screen === 'rating') showRating();
}

const cloud = cloudMake({
  app: 'pan', max: CL_MAX,
  // номер устройства у облака свой, не тот, что в сетевой игре
  get: (k, def) => store.get(k === 'dev' ? 'cldev' : k, def),
  set: (k, v) => {
    // вошли по коду (или сменили его): есть партия и здесь, и в облаке — спросим
    if (k === 'cloud' && v.code && v.code !== (store.get('cloud', null) || {}).code) { store.set('cljoin', 1); store.del('clkeys'); }
    store.set(k === 'dev' ? 'cldev' : k, v);
  },
  del: (k) => store.del(k === 'dev' ? 'cldev' : k),
  parse: clParse, text: (d) => JSON.stringify(d), join: clJoin, take: clTake,
  count: () => 0, less: (d) => d, // жертвовать нечем: самая большая партия с полной историей занимает меньше половины места
  busy: clBusy, fresh: clFresh,
  empty: () => { const l = clLocal(); return !l.solo && !(l.rating && l.rating.n) && !dailyList().length && !trekLive() && !store.get('trekp', null); },
});
const CL_KEYS = /^(rating|rbots|solo|done|daily|trek|trekp|hinted|hintMin)$/;
storeWatch = (k) => { if (!clQuiet && CL_KEYS.test(k) && cloud.on()) { cloud.touch(); cloud.save(); } };

// ---------- «Прогресс в облаке»: кнопка в меню и окно ----------
const cloudBtn = () => `<button class="btn ghost" id="mCloud">Прогресс в облаке${cloud.on() && cloud.state[1] === 'bad' ? ' <i class="clbad">!</i>' : ''}</button>`;
function cloudSheet() {
  const s = openSheet('<h2>Прогресс в облаке</h2><div class="cl" id="clBox"></div><p class="muted">Сохраняются рейтинг, незаконченные партия с ботами и Поход, открытые в нём отряды и итоги «Испытания дня». Имя и настройки остаются на устройстве.</p><div class="acts"><button class="btn sec" data-close>Закрыть</button></div>', { onClose: () => { if (App.screen === 'menu') showMenu(); } });
  cloudBox($('#clBox'), cloud, { ico: glyph('i_cloud'), done: () => { if ($('#clBox')) cloudSheet(); } });
  return s;
}
