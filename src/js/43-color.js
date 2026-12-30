// ===================== КАРТИНКИ КАРТ И ГЕРОЕВ =====================
// Рисунки (существа, заклинания, вещи, портреты героев) собирает из частей «кукольный» рисовальщик — 44-figure….
// Здесь — превращение их в готовые картинки: SVG → PNG ART_PX × ART_PX, один раз при запуске (preloadArt в 95-boot).
// На экране — обычный <img>, а не живой SVG: так легче перерисовка и полёты карточек.
const ART_URL = new Map(), ART_PX = 264;
const artSrc = (id) => { const s = id.startsWith('h:') ? figSVG(id.slice(2), ART_PX, true) : figSVG(id, ART_PX); return s ? 'data:image/svg+xml,' + encodeURIComponent(s) : ''; };
// id карты или «h:id» — портрет героя
function artURL(id) {
  let u = ART_URL.get(id);
  if (!u) { u = artSrc(id); if (u) ART_URL.set(id, u); }
  return u || '';
}
function cardArt(id) { const u = artURL(id); return u ? `<img class="ci" src="${u}" alt="" draggable="false" decoding="async">` : ''; }
function heroArt(id) { const u = artURL('h:' + id); return u ? `<img class="hart" src="${u}" alt="" draggable="false" decoding="async">` : glyph('i_hero'); }

// чей это рисунок: сама карта или её звериный облик («iw_pup_b»)
const artCard = (id) => CARD[id] || CARD[id.replace(/_b$/, '')];

// Заранее: рисунки и сцены фракций растрировать в готовые картинки, понемногу, пока идёт заставка или меню.
// Возвращает обещание «готово нужное для начала» (его ждёт заставка, 95-boot). Не вышло растрировать — остаётся SVG, вид тот же.
const ART_WARM = [];
function preloadArt() {
  if (preloadArt.p) return preloadArt.p;
  if (typeof Image !== 'function') return (preloadArt.p = Promise.resolve());
  const load = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; return (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => im); };
  const warm = (src) => load(src).then((im) => { ART_WARM.push(im); }, () => {});
  const bake = (src, w, h, type, done) => load(src).then((im) => new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(im, 0, 0, w, h);
    c.toBlob((b) => { if (b) done(URL.createObjectURL(b)); ok(); }, type, 0.92);
  })).catch(() => {});
  // Сначала — то, без чего не начать: сцены и карты 1-го уровня (их ждёт заставка). Остальные — потом, в паузах (bakeRest):
  // пока картинка не растрирована, показывается её SVG.
  const cards = Object.keys(FIGS).filter(artCard);
  const pic = (id) => () => bake(artSrc(id), ART_PX, ART_PX, 'image/png', (u) => { ART_URL.set(id, u); return warm(u); });
  const first = Object.keys(CSC).map((t) => () => bake(cscURL(t), 300, 252, 'image/jpeg', (u) => { CSC_URL[t] = u; }))
    .concat([() => cscStyles()]);
  const tier1 = cards.filter((id) => artCard(id).tier <= 1);
  // целиком (60–80 мс за рисунок на слабом устройстве) — только под заставкой; открылось меню — остаток спокойно, полосами
  const under = () => !!(window.__SPLASH && window.__SPLASH.on);
  const rest = HERO_LIST.map((h) => 'h:' + h.id).concat(cards.filter((id) => !(artCard(id).tier <= 1)).sort((a, b) => (artCard(a).tier || 9) - (artCard(b).tier || 9)));
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // очередь берёт следующую работу и между работами отдаёт кадр анимациям
  const queue = (jobs, n, ms, go) => {
    const run = async () => { while (jobs.length && (!go || go())) { const j = jobs.shift(); try { await j(); } catch (e) { /* останется SVG */ } await pause(ms); } };
    return Promise.all(Array.from({ length: n }, run));
  };
  const one = tier1.map((id) => { const j = pic(id); j.id = id; return j; });
  const p1 = queue(first, 3, 0).then(() => queue(one, 3, 0, under));
  p1.then(() => bakeRest(one.map((j) => j.id).concat(rest), load, warm)).catch(() => {});
  return (preloadArt.p = p1.then(() => {}));
}

// Остальные рисунки — в фоне и только в паузах: не во время боя, показа «В конце хода», перетаскивания, эффектов
// и сразу после касания. Сначала — герои и карты этой партии (ближние уровни таверны раньше), прочие — совсем редко.
// Один рисунок целиком — это до 0,1 с на слабом устройстве (фильтр каймы), поэтому рисуем его полосами по одной за кадр.
const BAKE_STRIPS = 8;
let bakeTouch = 0;
if (typeof window !== 'undefined' && window.addEventListener) for (const e of ['pointerdown', 'pointerup', 'keydown', 'wheel', 'scroll', 'touchmove']) window.addEventListener(e, () => { bakeTouch = performance.now(); }, { passive: true, capture: true });
function bakeCalm() {
  if (document.visibilityState !== 'visible' || performance.now() - bakeTouch < 700) return false;
  if (App.screen === 'fight' || App.eotBusy || App.eotShow || drag) return false;
  const fx = $('#fxl');
  return !(fx && fx.childElementCount);
}
// насколько рисунок нужен сейчас: 0 — уже на экране или вот-вот, 3 — не из этой партии
function bakeNeed(id) {
  const v = App.ctrl && App.view;
  if (!v || !v.me || !v.tribes) return 3;
  if (id.startsWith('h:')) { const h = id.slice(2); return (v.me.heroOpts || []).includes(h) || v.players.some((p) => p.hero === h) ? 0 : 3; }
  const c = artCard(id);
  if (id.endsWith('_b') && !FIGS[id]) return 0;
  if (!(c.spell ? !c.tr || v.tribes.includes(c.tr) : cardIs(c, 'ne') || v.tribes.some((t) => cardIs(c, t)))) return 3;
  return (c.tier || 9) <= (v.me.tier || 1) + 1 ? 1 : 2;
}
// рисунки, которых заранее не готовим, а сейчас понадобятся: звериный облик ваших существ и соперника с Обращением, боссы Похода
const ART_MORE = new Set();
function bakeBeasts(v) {
  const l = v.me.board.concat(v.me.hand, ((v.boards || {})[v.opp] || {}).board || []);
  for (const m of l) if (m.kw && m.kw.were && !CARD[m.id].spell) { const k = m.id + '_b'; if (!FIGS[k] && !/^blob:/.test(ART_URL.get(k) || '')) ART_MORE.add(k); }
}
async function bakeRest(todo, load, warm) {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let cost = 0;
  for (;;) {
    if (ART_MORE.size) { todo.push(...ART_MORE); ART_MORE.clear(); }
    if (!todo.length) { await wait(1500); continue; }
    while (!bakeCalm()) await wait(200);
    let at = 0, need = 9;
    for (let i = 0; i < todo.length && need; i++) { const n = bakeNeed(todo[i]); if (n < need) { need = n; at = i; } }
    const id = todo.splice(at, 1)[0];
    try {
      const im = await load(artSrc(id));
      const c = document.createElement('canvas'); c.width = c.height = ART_PX;
      const g = c.getContext('2d', { willReadFrequently: true }), h = ART_PX / BAKE_STRIPS;
      for (let k = 0; k < BAKE_STRIPS; k++) {
        await wait(Math.max(24, cost * 1.5)); // слабое устройство — передышка длиннее
        while (!bakeCalm()) await wait(120);
        const t = performance.now();
        g.save(); g.beginPath(); g.rect(0, k * h, ART_PX, h); g.clip();
        g.drawImage(im, 0, 0, ART_PX, ART_PX);
        g.restore();
        g.getImageData(0, 0, 1, 1); // полоса рисуется сейчас, а не копится до конца
        cost = performance.now() - t;
      }
      await wait(24);
      const b = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      if (b) { const u = URL.createObjectURL(b); ART_URL.set(id, u); await warm(u); }
    } catch (e) { /* останется SVG */ }
    await wait(need < 3 ? 60 : 400);
  }
}
