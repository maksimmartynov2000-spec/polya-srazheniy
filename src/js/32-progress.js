// ===================== ПРОГРЕСС С ДВУХ УСТРОЙСТВ (версия 37) =====================
// Здесь только расчёты, без экрана и сети (их проверяет tests/engine.js). Прогресс — { rating, rbots, solo, done }:
//   rating — как в pan:rating; у записи истории g — номер партии (зерно), z у рейтинга — когда его сбросили;
//   solo — незаконченная партия с ботами без имени игрока, G.mt — время последнего хода;
//   done — [номер, время] партий, которые доиграли или бросили: с другого устройства они не возвращаются.
// Рейтинг = начальный + изменения всех партий. Поэтому партии, сыгранные порознь без связи, складываются в одну цепочку,
// а одна и та же партия, доигранная на двух устройствах, считается один раз (та, что закончена раньше).

const HIST_MAX = 100, DONE_MAX = 30, TREK_HIST = 40;
const gameKey = (h) => (h.g != null ? 'g' + h.g : 't' + h.t);
const histSort = (l) => l.sort((x, y) => x.t - y.t || (gameKey(x) < gameKey(y) ? -1 : 1));

function mergeRating(a, b) {
  const norm = (s) => Object.assign({ r: RATING_START, n: 0, best: RATING_START, hist: [], z: 0 }, s || {});
  let A = norm(a), B = norm(b);
  const last = (s) => (s.hist.length ? s.hist[s.hist.length - 1].t : 0);
  // основа — позже сброшенный рейтинг, иначе тот, где больше партий
  if ((B.z - A.z || B.n - A.n || last(B) - last(A) || B.r - A.r) > 0) [A, B] = [B, A];
  const mine = new Map(A.hist.map((h) => [gameKey(h), h]));
  const cut = A.n > A.hist.length && A.hist.length ? A.hist[0].t : 0; // раньше этого история основы уже обрезана
  let r = A.r, n = A.n;
  for (const h of B.hist) {
    const k = gameKey(h), m = mine.get(k);
    if (m) { if (h.t < m.t) { r += h.d - m.d; mine.set(k, h); } continue; }
    if (h.t < cut || h.t <= A.z) continue;
    mine.set(k, h); r += h.d; n++;
  }
  const hist = histSort([...mine.values()]).map((h) => Object.assign({}, h));
  r = Math.max(0, r);
  let x = r, best = Math.max(A.best || 0, B.z === A.z ? B.best || 0 : 0, r);
  for (let i = hist.length - 1; i >= 0; i--) { const h = hist[i]; h.r = x; best = Math.max(best, x); x = Math.max(0, x - h.d); h.before = x; }
  const out = { r, n, best, hist: hist.slice(-HIST_MAX) };
  if (A.z) out.z = A.z;
  return { st: out, first: A === a || JSON.stringify(A) === JSON.stringify(norm(a)) };
}

const isMe = (p) => !p.bot && p.rid == null; // в партии с ботами человек один
// партия для отправки: без имени игрока; и обратно — с именем, как на этом устройстве
function soloStrip(G) {
  if (!G) return null;
  const c = clone(G), me = c.players.find(isMe);
  if (!me) return null; // не партия одного игрока с ботами
  const was = me.name;
  me.name = '';
  if (was && !c.players.some((p) => p !== me && p.name === was)) for (const x of [c.ghost].concat((c.fights || []).map((f) => f.ghost), c.players.map((p) => p.fight && p.fight.ghost))) if (x && x.name === was) x.name = '';
  return c;
}
function soloNamed(G, name) {
  if (!G) return null;
  const c = clone(G);
  for (const p of c.players) if (isMe(p)) p.name = name || 'Вы';
  return c;
}

function mergeProgress(a, b) {
  a = a || {}; b = b || {};
  const m = mergeRating(a.rating, b.rating);
  const done = new Map();
  for (const [g, t] of (a.done || []).concat(b.done || [])) done.set(g, Math.max(done.get(g) || 0, t));
  const over = (G) => done.has(G.seed) || m.st.hist.some((h) => h.g === G.seed);
  // партия цельная: остаётся та, в которой ходили последней. Одно и то же испытание дня: начатое важнее открытого заново
  const live = [a.solo, b.solo].filter((G) => G && G.phase !== 'over' && !over(G));
  live.sort((x, y) => (x.seed === y.seed ? dailyFresh(x) - dailyFresh(y) : 0) || (y.mt || 0) - (x.mt || 0) || y.round - x.round || (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
  return {
    rating: m.st, rbots: (m.first ? a.rbots || b.rbots : b.rbots || a.rbots) || null, // пул ботов — от того рейтинга, что взят за основу
    solo: live[0] || null,
    done: [...done].sort((x, y) => x[1] - y[1] || x[0] - y[0]).slice(-DONE_MAX),
  };
}

// ---------- Поход (версия 47) ----------
// прогресс двух устройств складывается: все побеждённые боссы, лучшая трудность каждого отряда, все законченные походы (по номеру)
const trekpOk = (p) => !!p && typeof p === 'object' && Array.isArray(p.boss) && !!p.best && typeof p.best === 'object' && Array.isArray(p.hist);
function mergeTrekp(a, b) {
  const l = [a, b].filter(trekpOk), best = {}, hist = new Map();
  if (!l.length) return null;
  for (const p of l) {
    for (const k of Object.keys(p.best)) best[k] = Math.max(best[k] || 0, +p.best[k] || 0);
    for (const h of p.hist) if (h && Number.isFinite(h.g) && !hist.has(h.g)) hist.set(h.g, h);
  }
  return {
    boss: [...new Set([].concat(...l.map((p) => p.boss)).filter((x) => typeof x === 'string'))].sort(),
    best: Object.fromEntries(Object.keys(best).sort().map((k) => [k, best[k]])),
    hist: [...hist.values()].sort((x, y) => (x.t || 0) - (y.t || 0) || x.g - y.g).slice(-TREK_HIST),
  };
}
// незаконченный поход: остаётся тот, в котором ходили последним; законченный (done) не возвращается
function mergeTrek(a, b, done) {
  return [a, b].filter((G) => G && G.trek && G.phase !== 'over' && !(done || []).some((x) => x[0] === G.seed))
    .sort((x, y) => (y.mt || 0) - (x.mt || 0) || y.round - x.round || (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1))[0] || null;
}
