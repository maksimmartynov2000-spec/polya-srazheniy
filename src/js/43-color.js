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
  // Сначала — то, без чего не начать: сцены и карты 1-го уровня (их ждёт заставка). Следом, в фоне, по одной —
  // портреты героев, карты 2-го уровня и остальные: пока картинка не растрирована, показывается её SVG.
  const cards = Object.keys(CARD).filter((id) => FIGS[id]);
  const pic = (id) => () => bake(artSrc(id), ART_PX, ART_PX, 'image/png', (u) => { ART_URL.set(id, u); return warm(u); });
  const first = Object.keys(CSC).map((t) => () => bake(cscURL(t), 300, 252, 'image/jpeg', (u) => { CSC_URL[t] = u; }))
    .concat([() => cscStyles()])
    .concat(cards.filter((id) => CARD[id].tier <= 1).map(pic));
  const rest = HERO_LIST.map((h) => pic('h:' + h.id))
    .concat(cards.filter((id) => !(CARD[id].tier <= 1)).sort((a, b) => (CARD[a].tier || 9) - (CARD[b].tier || 9)).map(pic));
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // очередь берёт следующую работу и между работами отдаёт кадр анимациям
  const queue = (jobs, n, ms) => {
    let i = 0;
    const run = async () => { while (i < jobs.length) { const j = jobs[i++]; try { await j(); } catch (e) { /* останется SVG */ } await pause(ms); } };
    return Promise.all(Array.from({ length: n }, run));
  };
  const p1 = queue(first, 3, 0);
  p1.then(() => queue(rest, 1, 30));
  return (preloadArt.p = p1.then(() => {}));
}
