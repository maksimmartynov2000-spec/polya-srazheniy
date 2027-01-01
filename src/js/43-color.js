// ===================== КАРТИНКИ КАРТ И ГЕРОЕВ =====================
// Рисунки (существа, заклинания, вещи, портреты героев) собирает из частей «кукольный» рисовальщик — 44-figure….
// Здесь — превращение их в готовые картинки: SVG → PNG ART_PX × ART_PX. Каждая рисуется на устройстве один раз и хранится
// там же (artKeep, кэш ART_STORE): при следующих запусках её достают готовой. Изменился рисунок — нарисуется заново.
// Готовим только нужное: карты и героев этой партии и то, что сейчас на экране (bakeNeed) — раньше при каждом запуске
// рисовались все триста, и телефон от этого грелся.
// На экране — обычный <img>, а не живой SVG: так легче перерисовка и полёты карточек.
const ART_URL = new Map(), ART_PX = 264;
const artSrc = (id) => { const s = id.startsWith('h:') ? figSVG(id.slice(2), ART_PX, true) : figSVG(id, ART_PX); return s ? 'data:image/svg+xml,' + encodeURIComponent(s) : ''; };
// id карты или «h:id» — портрет героя
function artURL(id) {
  let u = ART_URL.get(id);
  if (!u) { u = artSrc(id); if (u) ART_URL.set(id, u); }
  return u || '';
}
function cardArt(id) { const u = artURL(id); return u ? `<img class="ci" data-art="${id}" src="${u}" alt="" draggable="false" decoding="async">` : ''; }
function heroArt(id) { const u = artURL('h:' + id); return u ? `<img class="hart" data-art="h:${id}" src="${u}" alt="" draggable="false" decoding="async">` : glyph('i_hero'); }

// чей это рисунок: сама карта или её звериный облик («iw_pup_b»)
const artCard = (id) => CARD[id] || CARD[id.replace(/_b$/, '')];

// Заранее: рисунки и сцены фракций растрировать в готовые картинки, понемногу, пока идёт заставка или меню.
// Возвращает обещание «готово нужное для начала» (его ждёт заставка, 95-boot). Не вышло растрировать — остаётся SVG, вид тот же.
// Раскодированными держим последние ART_WARM_MAX рисунков (каждый — около 0,3 МБ памяти): они появляются без мигания.
const ART_WARM = new Map(), ART_WARM_MAX = 64;
function artWarm(id, im) {
  ART_WARM.delete(id); ART_WARM.set(id, im);
  if (ART_WARM.size > ART_WARM_MAX) ART_WARM.delete(ART_WARM.keys().next().value);
}
// готовые картинки на устройстве: один адрес на рисунок, в заголовке — отпечаток его SVG
const ART_STORE = 'pan-art';
const artPath = (id) => location.pathname.replace(/[^/]*$/, '') + 'pan-art/' + encodeURIComponent(id);
function artSum(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + ART_PX;
}
const artStore = () => (artStore.p = artStore.p || (typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(ART_STORE).catch(() => null)));
async function artSaved(id, src) {
  try { const c = await artStore(), h = c && await c.match(artPath(id)); return h && h.headers.get('X-Art') === artSum(src) ? await h.blob() : null; } catch (e) { return null; }
}
async function artKeep(id, src, b) {
  try { const c = await artStore(); if (c) await c.put(artPath(id), new Response(b, { headers: { 'Content-Type': 'image/png', 'X-Art': artSum(src) } })); } catch (e) { /* места нет — нарисуем в следующий раз */ }
}
// картинка готова: новые карточки берут её сразу, а уже показанным живой SVG заменяем на месте
function artReady(id, b) {
  const u = URL.createObjectURL(b); ART_URL.set(id, u);
  for (const el of $$(`img[data-art="${id}"]`)) if (el.getAttribute('src').startsWith('data:')) el.src = u;
  return u;
}
// рисунки прошлых партий отпускаем: в памяти остаются нынешние, остальные при надобности достанутся с устройства
const ART_LIVE_MAX = 170;
const artTier = (id) => (id.startsWith('h:') ? 9 : artCard(id).tier || 9);
function artTrim(todo) {
  const l = [...ART_URL].filter(([, u]) => u.startsWith('blob:'));
  if (l.length <= ART_LIVE_MAX) return;
  for (const [id, u] of l) {
    if (bakeNeed(id) < 3 || artTier(id) <= 1 || $(`img[data-art="${id}"]`)) continue;
    URL.revokeObjectURL(u); ART_URL.delete(id); ART_WARM.delete(id); todo.push(id);
  }
}
// холст отдаёт память сразу, а не когда до него дойдёт сборщик: на iPhone память холстов ограничена
const freeCanvas = (c) => { c.width = c.height = 0; };
function preloadArt() {
  if (preloadArt.p) return preloadArt.p;
  if (typeof Image !== 'function') return (preloadArt.p = Promise.resolve());
  const load = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; return (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => im); };
  const warm = (id, src) => load(src).then((im) => { artWarm(id, im); }, () => {});
  const bake = (src, w, h, type, done) => load(src).then((im) => new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(im, 0, 0, w, h);
    c.toBlob((b) => { freeCanvas(c); if (b) done(b); ok(); }, type, 0.92);
  })).catch(() => {});
  // Сначала — то, без чего не начать: сцены и карты 1-го уровня (их ждёт заставка). Остальные — потом, в паузах (bakeRest):
  // пока картинка не растрирована, показывается её SVG.
  const cards = Object.keys(FIGS).filter(artCard);
  // сначала — готовая с прошлого запуска; нет — рисуем и откладываем
  const saved = async (id, src) => { const b = await artSaved(id, src); if (b) await warm(id, artReady(id, b)); return !!b; };
  const pic = (id) => async () => { const src = artSrc(id); if (!await saved(id, src)) await bake(src, ART_PX, ART_PX, 'image/png', (b) => { artKeep(id, src, b); return warm(id, artReady(id, b)); }); };
  const first = Object.keys(CSC).map((t) => () => bake(cscURL(t), 300, 252, 'image/jpeg', (b) => { CSC_URL[t] = URL.createObjectURL(b); }))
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
  // продолжаем партию — её рисунки, если они уже есть на устройстве, достаём под заставкой
  const back = () => queue(rest.filter((id) => bakeNeed(id) < 3).map((id) => async () => { if (await saved(id, artSrc(id))) rest.splice(rest.indexOf(id), 1); }), 3, 0, under);
  const p1 = queue(first, 3, 0).then(() => queue(one, 3, 0, under)).then(back);
  p1.then(() => bakeRest(one.map((j) => j.id).concat(rest), load, warm, saved)).catch(() => {});
  return (preloadArt.p = p1.then(() => {}));
}

// Остальные рисунки — в фоне и только в паузах: не во время боя, показа «В конце хода», перетаскивания, эффектов
// и сразу после касания. Сначала — то, что на экране, герои и карты этой партии (ближние уровни таверны раньше);
// прочие не трогаем, пока не понадобятся.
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
// насколько рисунок нужен сейчас: 0 — уже на экране или вот-вот, 3 — не из этой партии (такой не готовим)
function bakeNeed(id, shown) {
  if (shown && shown.has(id)) return 0;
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
async function bakeRest(todo, load, warm, saved) {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let cost = 0;
  for (;;) {
    if (ART_MORE.size) { todo.push(...ART_MORE); ART_MORE.clear(); }
    if (!todo.length) { await wait(1500); continue; }
    if (!bakeCalm()) { await wait(400); continue; }
    // живые SVG на экране (справочник, окно героя) — первыми
    const shown = new Set($$('img[data-art][src^="data:"]').map((el) => el.dataset.art));
    let at = 0, need = 9;
    for (let i = 0; i < todo.length && need; i++) { const n = bakeNeed(todo[i], shown); if (n < need) { need = n; at = i; } }
    if (need === 3) { artTrim(todo); await wait(1500); continue; }
    const id = todo.splice(at, 1)[0];
    try {
      const src = artSrc(id);
      if (await saved(id, src)) { await wait(16); continue; }
      const im = await load(src);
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
      freeCanvas(c);
      if (b) { artKeep(id, src, b); await warm(id, artReady(id, b)); }
    } catch (e) { /* останется SVG */ }
    await wait(60);
  }
}
