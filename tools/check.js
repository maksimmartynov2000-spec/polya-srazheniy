// Проверка «Престола» в браузере (Playwright): вид на телефонах, планшетах и компьютере, светлая и тёмная тема;
// заставка (все сцены, касание, сама уходит, «Уменьшение движения»); партия целиком (нажатия и перетаскивание), сохранение, игра по сети (хозяин и гость), по Wi‑Fi (настоящий WebRTC
// между двумя страницами, обмен кодами — текстом), самообновление, работа без интернета.
// Запуск: node tools/check.js          — всё (около 3 минут)
//         node tools/check.js quick    — только iPhone 15 боком и iPad Pro 11, без Wi‑Fi
// Скриншоты — в .work/check/ (в git не попадают): посмотреть их глазами.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, '.work', 'check');
const ONLY = (process.argv.find((x) => x.startsWith('only=')) || '').slice(5).split(',').filter(Boolean); // только эти части
if (!ONLY.length) fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });
const QUICK = process.argv.includes('quick');
const DEV = (process.argv.find((x) => x.startsWith('dev=')) || '').slice(4).split(',').filter(Boolean); // views — только эти устройства: dev=iphone15,mac

// копия сайта: в ней меняем метку сборки, чтобы изобразить «вышла новая версия»
// (у каждого запуска своя папка: части проверки можно гонять рядом)
const SITE = fs.mkdtempSync(path.join(ROOT, '.work', 'site-'));
process.on('exit', () => { try { fs.rmSync(SITE, { recursive: true, force: true }); } catch (e) { /* */ } });
fs.mkdirSync(SITE, { recursive: true });
const FILES = ['sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'vendor-qr.js', 'vendor-jsqr.js'];
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(SITE, f));
const SRC = fs.readFileSync(process.env.PAGE || path.join(ROOT, 'index.html'), 'utf8');
const put = (build) => fs.writeFileSync(path.join(SITE, 'index.html'), SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + build));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(SITE) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(p));
});

let fails = 0;
const ok = (cond, what) => { console.log((cond ? '  ✓ ' : '  ✗ ') + what); if (!cond) fails++; return cond; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let url = '', browser = null;

// выбор героя: в карточке две кнопки — по одной на каждую силу
const HERO_BTN = '.hcard .pwb';
async function open(w, h, scheme, extra) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, colorScheme: scheme || 'light', deviceScaleFactor: 1, hasTouch: true }, extra || {}));
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|getUserMedia|Requested device not found|Permission/i.test(m.text())) errs.push('console: ' + m.text()); });
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('chk')) { localStorage.clear(); localStorage.setItem('pan:hinted', 'true'); sessionStorage.setItem('chk', '1'); } } catch (e) { /* */ } });
  await page.goto(url);
  await page.waitForFunction(() => typeof App !== 'undefined' && App.screen);
  return { ctx, page, errs };
}
const shot = (page, name) => page.screenshot({ path: path.join(WORK, name + '.png') });
const screen = (page) => page.evaluate(() => App.screen);
const until = (page, fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 8000 }).then(() => true, () => false);

// нагрев и память (версия 55): в покое экран неподвижен, рисунки готовятся один раз, звук засыпает, видеопамять не раздувается
async function heat() {
  console.log('Нагрев и память:');
  const { ctx, page, errs } = await open(852, 393, 'light', { deviceScaleFactor: 2 });
  const endless = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations === Infinity).length);
  ok(await endless() === 0, 'меню: вечных анимаций нет');
  await page.evaluate(() => {
    startSolo(); App.ctrl.act({ t: 'hero', id: App.view.me.heroOpts[0], pw: 0 });
    const G = App.ctrl.G, P = G.players[0]; P.disc = null; P.discQ = []; P.choice = null; closeSheet();
    P.board = ['ne_merchant', 'ne_merchant', 'ne_merchant', 'ne_merchant'].map((id, i) => { const x = mkMinion(G, id, i < 2 ? 1 : 0); x.kw.shield = 1; x.kw.poison = 1; x.kw.reborn = 1; x.hp += 60; return x; }); App.update();
  });
  await sleep(1500);
  ok(await endless() === 0, 'таверна с золотыми и Щитами: вечных анимаций нет');
  ok(await page.evaluate(() => { cardGlint(); return document.getAnimations().some((a) => a.effect.pseudoElement); }), 'блик пробегает по одной карте и не вечно');
  ok(await until(page, () => [...ART_URL.values()].filter((u) => u.startsWith('blob:')).length >= 25, null, 40000), 'рисунки партии готовятся в фоне');
  ok(await page.evaluate(() => [...document.querySelectorAll('#zBoard img[data-art]')].every((i) => i.src.startsWith('blob:'))) || await until(page, () => [...document.querySelectorAll('#zBoard img[data-art]')].every((i) => i.src.startsWith('blob:')), null, 20000), 'показанный рисунок заменился готовым на месте');
  ok(await page.evaluate(() => [...ART_URL].filter(([, u]) => u.startsWith('blob:')).every(([id]) => bakeNeed(id) < 3 || artTier(id) <= 1)), 'лишние рисунки — не из этой партии — не готовятся');
  // прошлые партии из памяти уходят, раскодированных — не больше предела
  ok(await page.evaluate(() => { for (let i = 0; i < 200; i++) artWarm('x' + i, {}); const n = ART_WARM.size; ART_WARM.clear(); return n === ART_WARM_MAX; }), 'раскодированных рисунков держим не больше предела');
  // молния — размером с себя, луч победы — не во весь экран
  const z = await page.evaluate(() => { fxLightning({ x: 100, y: 100 }, { x: 300, y: 200 }, '#9DE', 900); const s = document.querySelector('.zz svg').getBoundingClientRect(); return [s.left, s.top, s.width, s.height].map(Math.round).join(); });
  ok(z === '56,56,288,188', 'молния занимает только своё место: ' + z);
  await page.screenshot({ path: path.join(WORK, 'heat-lightning.png') });
  // звук засыпает и просыпается
  await page.mouse.click(426, 5); await page.evaluate(() => sndNap(0));
  ok(await until(page, () => SND.ctx && SND.ctx.state === 'suspended', null, 4000), 'в тишине звук засыпает');
  await page.evaluate(() => { SND.last = {}; sfx('coin'); });
  ok(await until(page, () => SND.ctx.state === 'running', null, 4000), 'и просыпается от первого звука');
  // второй запуск: рисунки берутся готовыми, а обрыв прошлого запуска отмечен
  await page.evaluate(() => { HTMLCanvasElement.prototype.__n = 0; store.set('live', { t: Date.now() - 600000, at: Date.now() - 1000, s: 'fight', r: 9 }); store.del = ((d) => (k) => { if (k !== 'live') d(k); })(store.del.bind(store)); });
  await page.addInitScript(() => { window.__baked = 0; const f = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb, type, q) { if (type === 'image/png') window.__baked++; return f.call(this, cb, type, q); }; });
  await page.reload(); await page.waitForFunction(() => typeof App !== 'undefined' && App.screen);
  ok(await until(page, () => [...ART_URL.values()].filter((u) => u.startsWith('blob:')).length >= 25, null, 15000), 'второй запуск: рисунки на месте');
  const b = await page.evaluate(() => [window.__baked, [...ART_URL.values()].filter((u) => u.startsWith('blob:')).length]);
  ok(b[0] <= b[1] * 0.4, `второй запуск: почти всё взято готовым (нарисовано ${b[0]} из ${b[1]})`);
  await page.evaluate(() => { App.ctrl.leave(); showSettings(); });
  ok(/закрылась сама: 1 раз\. Последний — в бою, ход 9, через 10 мин/.test(await page.evaluate(() => (document.querySelector('#falls') || {}).textContent || '')), '«О приложении»: видно, что игра закрылась сама');
  await layout(page, 'настройки со строкой о закрытиях'); await shot(page, 'heat-about');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  ok(errs.length === 0, 'нагрев: без ошибок JS ' + errs.join(' ; '));
  await ctx.close();
}

// общие проверки вида: нет прокрутки вбок, нет мелкого текста, кнопки не меньше 44 px
async function layout(page, label, opts) {
  opts = opts || {};
  const r = await page.evaluate(() => {
    const W = innerWidth;
    const vis = (el) => { const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none') return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const small = [], tiny = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!vis(el) || el.closest('#rotate[hidden], [hidden], svg')) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (own && parseFloat(getComputedStyle(el).fontSize) < 12) small.push((el.className || el.tagName) + (el.className ? '' : ' в ' + ((el.parentElement && (el.parentElement.id || el.parentElement.className)) || '?')) + ': ' + el.textContent.trim().slice(0, 16));
      if (el.matches('button, .btn') && !el.closest('.card, .lbi') && !el.classList.contains('lbi')) {
        const b = el.getBoundingClientRect();
        if (b.height < 43.5 || b.width < 43.5) tiny.push((el.id || el.className) + ` ${Math.round(b.width)}×${Math.round(b.height)}`);
      }
    }
    return { sw: document.documentElement.scrollWidth, W, small: [...new Set(small)].slice(0, 5), tiny: [...new Set(tiny)].slice(0, 5) };
  });
  ok(r.sw <= r.W, `${label}: нет прокрутки вбок (${r.sw} ≤ ${r.W})`);
  ok(!r.small.length, `${label}: нет текста мельче 12 px ${r.small.join('; ')}`);
  if (!opts.noButtons) ok(!r.tiny.length, `${label}: кнопки не меньше 44 px ${r.tiny.join('; ')}`);
}

// игровой стол: все ряды и карточки помещаются на экран
async function tableFits(page, label) {
  // карточки ещё раздаются (влетают справа) — смотрим, где они лягут
  await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* бесконечные */ } }));
  const r = await page.evaluate(() => {
    const H = innerHeight, W = innerWidth, bad = [];
    for (const z of document.querySelectorAll('#game .zone, #game .bar')) { const b = z.getBoundingClientRect(); if (b.bottom > H + 1 || b.right > W + 1 || b.left < -1) bad.push(z.id || z.className); }
    const strip = document.querySelector('#game.pp #zHand');
    for (const c of document.querySelectorAll('#game .card')) { if (strip && strip.contains(c)) continue; const b = c.getBoundingClientRect(); if (b.bottom > H + 1 || b.right > W + 1 || b.left < -1) bad.push('карта ' + c.dataset.id); }
    const nm = [...document.querySelectorAll('#game .card .nm')].filter((n) => getComputedStyle(n).display !== 'none' && n.scrollWidth > n.clientWidth + 1).map((n) => n.textContent);
    const cw = parseFloat(getComputedStyle(document.querySelector('#game')).getPropertyValue('--cw'));
    // содержимое кнопок верхней строки не вылезает из кнопок (иначе цена или счётчик обрезаны соседом)
    for (const t of document.querySelectorAll('#game .bar .tb')) { const b = t.getBoundingClientRect(); for (const k of t.children) { const q = k.getBoundingClientRect(); if (q.width && (q.right > b.right + 1.5 || q.left < b.left - 1.5)) { bad.push('в кнопке ' + (t.id || t.className) + ' тесно'); break; } } }
    return { bad, nm, cw };
  });
  ok(!r.bad.length, `${label}: всё помещается на экран ${r.bad.slice(0, 4).join(', ')}`);
  // на совсем маленьких экранах (iPhone SE боком) длинное имя может кончаться «…» — полное имя в окне существа.
  // Шрифт в Chromium здесь шире, чем системный шрифт iPhone, так что на устройстве запас больше.
  if (r.cw >= 72) ok(!r.nm.length, `${label}: имена на карточках не обрезаны ${r.nm.join(', ')}`);
  else if (r.nm.length) console.log(`  · ${label}: карточки ${Math.round(r.cw)} px — с «…»: ${r.nm.join(', ')}`);
  return r.cw;
}

let sawFinal = false; // показан бой, после которого герой выбыл («Итоги»)
// ход вперёд: готов → бой (пропустить) → в таверну
async function nextRound(page) {
  // открыт выбор (Раскопки, золотое) — берём первое, иначе «В бой» не примут
  await page.evaluate(() => { for (let i = 0; i < 5; i++) { const me = App.ctrl.view().me; if (!me.disc) break; App.ctrl.act({ t: 'pick', u: me.disc[0].u }); } closeSheet(); });
  await page.evaluate(() => App.ctrl.act({ t: 'ready' }));
  if (await until(page, () => App.screen === 'fight', null, 3000)) {
    await page.evaluate(() => { const s = document.querySelector('#fSkip'); if (s && !document.querySelector('.result')) s.click(); });
    await until(page, () => !!document.querySelector('#fNext'), null, 8000);
    if (await page.evaluate(() => /Итоги/.test(document.querySelector('#fNext').textContent))) sawFinal = true;
    await page.evaluate(() => document.querySelector('#fNext').click());
  }
  await sleep(120);
}
// заполнить стол: таверна 6-го уровня у Гермеса (в витрине 7 существ и заклинание), 7 существ на столе,
// 10 в руке, скидка и запас золота (самый тесный случай); на столе и в руке — самые длинные имена
async function stuff(page) {
  await page.evaluate(() => {
    const G = App.ctrl.G, P = G.players[0];
    G.tribes = TRIBE_IDS.slice();
    const ids = ['dd_icegolem', 'az_highpriest', 'dd_graverob', 'az_coatlicue', 'ne_carto', 'az_tzitzimitl', 'dd_spelldrake'];
    P.hero = 'hermes'; P.pw = 0; P.tier = 6; P.gold = 10; P.cheap = 1; P.bank = 2; P.freeRef = 2;
    for (const m of P.shop) poolReturn(G, m);
    P.shop = []; rollShop(G, P, true);
    if (!P.shop.some((x) => x.sp)) P.shop.push({ u: G.uid++, id: 'sp_horn', sp: 1 });
    P.board = ids.map((id, i) => mkMinion(G, id, i === 2 ? 1 : 0));
    P.board[0].kw.shield = 1; P.board[1].kw.taunt = 1; P.board[4].atk += 9;
    P.hand = ['iw_hound', 'nv_berserk', 'jp_tsukumo', 'az_huitzil', 'ne_seeker', 'ne_manticore', 'az_obsidian', 'dd_silver', 'az_mictlan', 'az_quetzal'].map((id) => mkMinion(G, id, 0));
    App.update();
  });
  await sleep(150);
}

async function views() {
  console.log('Вид:');
  const sizes = QUICK ? [['iphone15-land', 852, 393], ['ipadpro11', 834, 1194]]
    : [['iphone15-land', 852, 393], ['iphone15', 393, 852], ['ipadpro11', 834, 1194], ['ipadpro11-land', 1194, 834], ['ipadmini', 744, 1133], ['iphone-se-land', 667, 375], ['mac', 1440, 900]].filter((x) => !DEV.length || DEV.includes(x[0]));
  for (const [name, w, h] of sizes) {
    for (const scheme of ['light', 'dark']) {
      if (QUICK && scheme === 'dark' && name !== 'iphone15-land') continue;
      const L = `${name} ${scheme}`;
      const { ctx, page, errs } = await open(w, h, scheme);
      await shot(page, `${name}-${scheme}-1menu`);
      await layout(page, L + ' меню');
      await page.click('#mNew');
      await shot(page, `${name}-${scheme}-2new`);
      await page.click('#ngGo');
      await until(page, () => App.screen === 'heroes');
      await shot(page, `${name}-${scheme}-3heroes`);
      await layout(page, L + ' герои');
      ok(await page.evaluate(() => { const t = [...document.querySelectorAll('.ptribes .ptr')]; return t.length === 6 && t.every((e) => { const b = e.querySelector('b'); return b.scrollWidth <= b.clientWidth + 1; }); }), `${L}: фракции партии (5 + нейтральные) видны до начала`);
      // самые длинные имена в одной партии: полоса не должна зависеть от того, какие фракции выпали
      const long = await page.evaluate(() => {
        const w = document.createElement('div'), by = TRIBE_IDS.slice().sort((a, b) => TRIBES[b].name.length - TRIBES[a].name.length).slice(0, 5), was = document.querySelector('.ptribes');
        w.innerHTML = tribeStrip(by);
        const el = w.querySelector('.ptribes') || w.firstElementChild; was.replaceWith(el);
        const bad = [...el.querySelectorAll('.ptr b')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent), n = el.querySelectorAll('.ptr').length;
        const out = [...el.querySelectorAll('.ptr')].some((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth || r.left < 0; });
        el.replaceWith(was); return bad.concat(out ? ['вылезает за край'] : [], n === 6 ? [] : ['ячеек ' + n]);
      });
      ok(!long.length, `${L}: пять самых длинных имён фракций помещаются ${long.join(', ')}`);
      ok(await page.evaluate(() => document.querySelectorAll('.hcard .pwb').length === 2 * App.view.me.heroOpts.length), `${L}: у каждого героя две силы на выбор`);
      await page.click('.hcard .pwb[data-pw="1"]');
      await until(page, () => App.screen === 'game');
      ok(await page.evaluate(() => App.view.me.pw === 1 && document.querySelector('#bPow').title === powerOf(App.view.me.hero, 1).name), `${L}: выбрана вторая сила — она на кнопке героя`);
      const portrait = w < h && w < 600;
      if (portrait) ok(await page.evaluate(() => document.querySelector('#game').classList.contains('pp')), `${L}: телефон стоя — своя раскладка`);
      await shot(page, `${name}-${scheme}-4game`);
      await layout(page, L + ' таверна');
      await tableFits(page, L + ' таверна');
      await stuff(page);
      await shot(page, `${name}-${scheme}-5full`);
      const cw = await tableFits(page, L + ' полный стол');
      ok(cw >= (portrait ? 72 : h < 420 ? 68 : w < 800 ? 85 : 90), `${L}: карточки не мелкие (${Math.round(cw)} px)`);
      if (portrait) {
        await page.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* бесконечные */ } }));
        await sleep(300);
        const rows = await page.evaluate(() => ['#zShop', '#zBoard'].map((z) => new Set([...document.querySelectorAll(z + ' .card')].map((c) => Math.round(c.getBoundingClientRect().top))).size + ':' + document.querySelectorAll(z + ' .card').length));
        ok(rows[0] === '2:8' && rows[1] === '2:7', `${L}: витрина и стол — в два ряда по 4 (${rows.join(', ')})`);
        ok(await page.evaluate(() => { const h = document.querySelector('#zHand'); return h.scrollWidth > h.clientWidth + 20 && getComputedStyle(h).overflowX === 'auto'; }), `${L}: 10 карт в руке — лента листается`);
      }
      ok(await page.evaluate(() => document.querySelectorAll('#zShop .card').length === 8 && !!document.querySelector('#zShop .card.spell') && !!document.querySelector('#zShop .scost.cheap') && !!document.querySelector('.goldb .bank')),
        `${L}: в витрине Гермеса 8 карточек, заклинание, цена со скидкой, запас золота`);
      await layout(page, L + ' полный стол');
      // окно заклинания
      await page.evaluate(() => cardTap('shop', App.view.me.shop.find((x) => x.sp).u));
      await sleep(150);
      await shot(page, `${name}-${scheme}-6spell`);
      await layout(page, L + ' окно заклинания');
      await page.evaluate(() => closeSheet());
      // окно Раскопок
      const digOf = await page.evaluate(() => {
        const G = App.ctrl.G, P = G.players[0];
        const t = TRIBE_IDS.find((x) => POOL_IDS.filter((id) => cardIs(CARD[id], x) && CARD[id].tier <= P.tier && G.pool[id] > 0).length > 5); // фракция этой партии
        discover(G, P, { tribe: t }); App.update(); return TRIBES[t].of;
      });
      await sleep(900);
      await shot(page, `${name}-${scheme}-6disc`);
      await layout(page, L + ' Раскопки');
      ok(await page.evaluate((of) => [...document.querySelectorAll('h2')].some((x) => x.textContent === 'Раскопки: существо ' + of), digOf), `${L}: заголовок Раскопок — существо ${digOf}`);
      // свернуть: окна нет, стол виден, «К выбору» вместо «В бой» возвращает окно
      await page.click('#dMin');
      await sleep(300);
      ok(await page.evaluate(() => $('#sheet').hidden && $('#veil').hidden && /К выбору/.test($('#bGo').textContent)), `${L}: Раскопки свёрнуты, кнопка «К выбору»`);
      await shot(page, `${name}-${scheme}-6discmin`);
      await layout(page, L + ' Раскопки свёрнуты');
      await page.click('#bGo', { force: true }); // кнопка пульсирует
      await sleep(300);
      ok(await page.evaluate(() => !$('#sheet').hidden && !!$('#dTake') && /В бой/.test($('#bGo').textContent)), `${L}: «К выбору» вернула окно Раскопок`);
      await page.evaluate(() => { const P = App.ctrl.G.players[0]; App.ctrl.act({ t: 'pick', u: P.disc[0].u }); closeSheet(); });
      await sleep(150);
      // окно существа
      await page.click('#zBoard .card');
      await sleep(150);
      await shot(page, `${name}-${scheme}-6card`);
      await layout(page, L + ' окно существа');
      await page.evaluate(() => closeSheet());
      // бой
      await page.evaluate(() => App.ctrl.act({ t: 'ready' }));
      await until(page, () => App.screen === 'fight');
      await sleep(700);
      await shot(page, `${name}-${scheme}-7fight`);
      await layout(page, L + ' бой', { noButtons: false });
      // крайняя карта перед ударом «замахивается» и на миг выходит за край — ждём кадр без замаха; не помещается сама расстановка — такого кадра не будет
      const fits = await until(page, () => ![...document.querySelectorAll('#fight .card')].some((c) => { const b = c.getBoundingClientRect(); return b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < -1 || b.top < -1; }), null, 4000);
      ok(fits, `${L}: бой помещается на экран`);
      ok(await until(page, () => /blob:/.test(document.documentElement.style.getPropertyValue('--arena')) && getComputedStyle(document.querySelector('#table')).backgroundImage.includes('blob:'), null, 4000), `${L}: арена боя нарисована`);
      await page.evaluate(() => { document.querySelector('#fSkip').click(); });
      await until(page, () => !!document.querySelector('#fNext'));
      await shot(page, `${name}-${scheme}-8result`);
      await page.evaluate(() => document.querySelector('#fNext').click());
      await until(page, () => App.screen === 'game' || App.screen === 'end');
      // правила, справочник, настройки
      await page.evaluate(() => showRules(showMenu));
      await shot(page, `${name}-${scheme}-9rules`);
      await layout(page, L + ' правила');
      await page.evaluate(() => showCatalog(showMenu));
      await shot(page, `${name}-${scheme}-10catalog`);
      await layout(page, L + ' существа');
      for (const tab of ['jp', 'az', 'ce', 'cn', 'me', 'pe', 'in', 'rb', 'va', 'ne', 'sp', 'heroes', 'guests']) {
        await page.evaluate((t) => showCatalog(showMenu, t), tab);
        await sleep(60);
        if (['az', 'ce', 'me', 'sp', 'heroes', 'guests'].includes(tab)) await shot(page, `${name}-${scheme}-10catalog-${tab}`);
        await layout(page, L + ' существа: ' + tab);
      }
      const noArt = await page.evaluate(() => CARD_LIST.concat(SPELL_LIST).filter((c) => !FIGS[c.id]).map((c) => c.id).concat(HERO_LIST.filter((h) => !HERO_FIG[h.id]).map((h) => h.id), CARD_LIST.filter((c) => c.kw.includes('were') && !c.boss && !FIGS[c.id + '_b']).map((c) => c.id + ' зверь'), (Object.keys(FIGS).forEach((id) => figSVG(id, 60)), Object.keys(HERO_FIG).forEach((id) => figSVG(id, 60, 1)), [...FIG_LOST].map((x) => 'неизвестная часть ' + x))));
      ok(!noArt.length, `${L}: у каждой карты и героя есть рисунок ${noArt.join(', ')}`);
      await page.evaluate(() => showSettings(showMenu));
      await shot(page, `${name}-${scheme}-11settings`);
      await layout(page, L + ' настройки');
      await page.evaluate(() => netMenu('mqtt'));
      await shot(page, `${name}-${scheme}-12net`);
      await layout(page, L + ' игра по сети');
      ok(!errs.length, `${L}: без ошибок JS ${errs.join('; ')}`);
      await ctx.close();
    }
  }
}

async function wholeGame() {
  console.log('Партия с ботами (iPhone 15 боком):');
  const { ctx, page, errs } = await open(852, 393);
  await page.click('#mNew');
  await page.click('#ngGo');
  await until(page, () => App.screen === 'heroes');
  await page.click(HERO_BTN);
  await until(page, () => App.screen === 'game');
  const st = () => page.evaluate(() => { const m = App.ctrl.view().me; return { gold: m.gold, shop: m.shop.length, board: m.board.length, hand: m.hand.length, tier: m.tier, round: App.view.round, frozen: m.frozen }; });
  const center = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const dragTo = async (from, to) => {
    const [x0, y0] = await center(from), [x1, y1] = await center(to);
    await page.mouse.move(x0, y0); await page.mouse.down();
    await page.mouse.move(x0 + 5, y0 + 12, { steps: 3 });
    await page.mouse.move(x1, y1, { steps: 10 });
    await page.mouse.up();
    await sleep(150);
  };
  // карта с «Раскопками» или выбором открывает окно — берём первый вариант, чтобы окно не мешало дальше
  const settle = async () => { for (let k = 0; k < 3; k++) { await sleep(250); const d = await page.evaluate(() => !!(App.view.me.disc && App.view.me.disc.length)); if (!d) break; await page.evaluate(() => App.ctrl.act({ t: 'pick', u: App.view.me.disc[0].u })); await sleep(250); await page.evaluate(() => closeSheet && closeSheet()); } };
  let s0 = await st();
  const ids0 = await page.evaluate(() => App.view.me.shop.map((c) => c.id).join(',') + ' / ' + App.view.me.hero);
  const bc = await page.evaluate(() => App.view.me.buyCost);
  await dragTo('#zShop .card:not(.spell)', '#zBoard');
  await settle();
  let s1 = await st();
  ok(s1.board >= 1 && s1.gold === s0.gold - bc, `перетащил из таверны на стол — куплено и выставлено (${ids0})`);
  await nextRound(page);
  s0 = await st();
  ok(s0.round === 2 && s0.gold >= 4, `второй ход: золота не меньше 4 (${s0.gold}; Домовой даёт +1)`);
  const bc2 = await page.evaluate(() => App.view.me.buyCost);
  await dragTo('#zShop .card:not(.spell)', '#zHand');
  s1 = await st();
  ok(s1.hand === s0.hand + 1 && s1.gold === s0.gold - bc2, 'перетащил в руку — куплено в руку'); // в руке может уже лежать вещь (Подручный кузнеца)
  const hid = await page.evaluate(() => App.view.me.hand.map((c) => c.id).join(',') + ' / ' + App.view.me.board.map((c) => c.id).join(','));
  const noItems = () => page.evaluate(() => App.view.me.hand.filter((x) => !x.sp).length); // выставленный Подручный кузнеца сам кладёт в руку вещь
  const { board: b0 } = await st(), h0 = await noItems();
  await dragTo('#zHand .card:not(.spell):not(.item)', '#zBoard');
  await settle();
  s1 = await st();
  ok(s1.board >= b0 + 1 && await noItems() === h0 - 1, `из руки на стол — выставлено (${hid} → ${JSON.stringify(s1)} ${await page.evaluate(() => (document.querySelector('#sheet') || {}).textContent || '')})`);
  s0 = await st();
  await dragTo('#zBoard .card', '#zShop');
  s1 = await st();
  ok(s1.board === s0.board - 1 && s1.gold > s0.gold, `со стола в таверну — продано (+${s1.gold - s0.gold}; у Анубиса первая продажа +2)`);
  const rc = await page.evaluate(() => App.view.me.rollCost); // у Одина первое обновление бесплатно
  await page.click('#bRoll');
  ok((await st()).gold === s1.gold - rc, `кнопка «обновить» — минус ${rc} золотой`);
  await page.click('#bFreeze');
  ok((await st()).frozen, 'витрина заморожена');
  await shot(page, 'flow-frozen');
  // касание: окно с действиями
  await page.click('#zShop .card');
  ok(await page.isVisible('#sheet'), 'касание карточки — окно с действиями');
  await page.evaluate(() => closeSheet());
  await nextRound(page);
  s0 = await st();
  ok(s0.round === 3, 'третий ход');
  await page.click('#bUp');
  s1 = await st();
  ok(s1.tier === 2, `таверна улучшена до 2 (${s1.tier})`);
  // перезапуск: партия на месте
  const before = await page.evaluate(() => JSON.stringify(App.ctrl.view().me.board.map((m) => m.u)));
  await page.reload();
  await until(page, () => App.screen === 'game');
  const after = await page.evaluate(() => JSON.stringify(App.ctrl.view().me.board.map((m) => m.u)));
  ok(after === before && (await st()).round === 3, 'после перезапуска партия продолжается с того же места');
  // из руки — между вторым и третьим существом: стол не сжимается, существо встаёт ровно туда
  // герой — без Раскопок и прочего в начале хода (иначе окно выбора закрывает стол; герой в проверке случайный)
  await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.hero = 'athena'; P.disc = null; P.discQ = []; P.choice = null; closeSheet(); P.board = ['dw_miner', 'dw_hammer', 'rp_wallgnome', 'iw_pup'].map((id) => mkMinion(G, id, 0)); P.hand = [mkMinion(G, 'nv_viking', 0)]; App.update(); });
  await sleep(700);
  {
    const hu = await page.evaluate(() => App.view.me.hand[0].u);
    const w0 = await page.evaluate(() => document.querySelector('#zBoard').getBoundingClientRect().width);
    const [x0, y0] = await center('#zHand .card');
    const b1 = await page.locator('#zBoard .card').nth(1).boundingBox(), b2 = await page.locator('#zBoard .card').nth(2).boundingBox();
    const gx = (b1.x + b1.width + b2.x) / 2, gy = b1.y + b1.height / 2;
    await page.mouse.move(x0, y0); await page.mouse.down();
    await page.mouse.move(x0 + 5, y0 - 12, { steps: 3 });
    await page.mouse.move(gx - 30, gy, { steps: 8 });
    await page.mouse.move(gx, gy, { steps: 4 });
    const w1 = await page.evaluate(() => document.querySelector('#zBoard').getBoundingClientRect().width);
    const moved = await page.evaluate(() => Math.round(document.querySelectorAll('#zBoard .card')[2].getBoundingClientRect().left));
    await shot(page, 'flow-drag-between');
    await page.mouse.up();
    await sleep(200);
    ok(Math.abs(w1 - w0) < 2 && Math.abs(moved - Math.round(b2.x)) < 2, `перетаскивание: стол не сжимается и не сдвигается (${Math.round(w0)} → ${Math.round(w1)} px)`);
    ok(await page.evaluate((u) => App.view.me.board[2] && App.view.me.board[2].u === u, hu), 'из руки между вторым и третьим — встало третьим');
  }
  // Слияние (только со своей фракцией): Груда костей из руки — на середину существа на столе
  await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.board = ['dw_miner', 'jp_raiju'].map((id) => mkMinion(G, id, 0)); P.hand = [mkMinion(G, 'jp_tsukumo', 0)]; App.update(); });
  await sleep(600);
  {
    const [x0, y0] = await center('#zHand .card');
    const b = await page.locator('#zBoard .card').nth(1).boundingBox();
    await page.mouse.move(x0, y0); await page.mouse.down();
    await page.mouse.move(x0 + 5, y0 - 12, { steps: 3 });
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
    const lit = await page.evaluate(() => !!document.querySelector('#zBoard .card.merge-tgt'));
    await shot(page, 'flow-merge');
    await page.mouse.up();
    await sleep(250);
    const r = await page.evaluate(() => { const me = App.view.me; return { n: me.board.length, h: me.hand.length, atk: me.board[1].atk, mg: (me.board[1].mg || []).length, want: CARD.jp_raiju.atk + CARD.jp_tsukumo.atk }; });
    ok(lit && r.n === 2 && r.h === 0 && r.atk === r.want && r.mg === 1, `Слияние перетаскиванием: цель подсвечена, существо слито, место не занято (${JSON.stringify(r)})`);
  }
  // заклинание: из витрины на стол — сработало, золото списано
  await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.gold = 5; P.shop = P.shop.filter((x) => !x.sp); P.shop.push({ u: G.uid++, id: 'sp_feast', sp: 1 }); App.update(); });
  await sleep(600);
  {
    const a0 = await page.evaluate(() => App.view.me.board.map((m) => m.atk).join());
    await dragTo('#zShop .card.spell', '#zBoard');
    await sleep(300);
    const r = await page.evaluate(() => ({ gold: App.view.me.gold, sp: App.view.me.shop.some((x) => x.sp), atk: App.view.me.board.map((m) => m.atk).join() }));
    ok(r.gold === 2 && !r.sp && r.atk !== a0, `заклинание перетаскиванием: сработало (${a0} → ${r.atk}), −3 золотых`);
  }
  // «В конце хода»: Пивовар усиливает существо с Каменной кожей — перед боем показ эффектов, потом бой
  await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.board = [mkMinion(G, 'dw_brewer', 0), mkMinion(G, 'dw_miner', 0)]; App.update(); });
  await sleep(200);
  await page.evaluate(() => App.ctrl.act({ t: 'ready' }));
  ok(await until(page, () => App.eotBusy && !!document.querySelector('.eotl'), null, 2000), '«В конце хода»: перед боем показано, что сделали существа');
  await sleep(500);
  await shot(page, 'flow-eot');
  ok(await until(page, () => App.screen === 'fight', null, 8000), '«В конце хода»: после показа — бой');
  // скорость боя: ×1 → ×2 → ×3 → ×1, выбор запоминается; арена у партии одна и та же
  {
    const seen = [];
    for (let i = 0; i < 4; i++) { seen.push(await page.evaluate(() => { const b = document.querySelector('#fSpeed'), t = b.textContent; b.click(); return t + JSON.parse(localStorage.getItem('pan:settings')).speed; })); }
    ok(seen.join() === '×12,×23,×31,×12', `скорость боя по кругу и запоминается (${seen.join()})`);
    await page.evaluate(() => { SET.speed = 1; saveSettings(); });
    ok(await page.evaluate(() => arenaOf(App.view).id === arenaOf(App.ctrl.view()).id && ARENAS.every((a) => arenaSVG(a.id, 393, 852).length > 2000)), 'арена у партии одна, все семь рисуются');
  }
  // до конца
  let guard = 0, finalFight = false;
  while (guard++ < 80) {
    const sc = await screen(page);
    if (sc === 'end') break;
    if (sc === 'game') {
      await page.evaluate(() => { const v = App.ctrl.view(); const me = v.me; if (me.gold >= 3 && me.shop.length && me.board.length < 7) App.ctrl.act({ t: 'buy', u: me.shop[0].u, at: me.board.length }); });
      await nextRound(page);
    } else if (sc === 'fight') {
      await page.evaluate(() => { const s = document.querySelector('#fSkip'); if (s && !document.querySelector('.result')) s.click(); });
      await until(page, () => !!document.querySelector('#fNext'));
      if (await page.evaluate(() => /Итоги/.test(document.querySelector('#fNext').textContent))) finalFight = true;
      await page.evaluate(() => document.querySelector('#fNext').click());
    } else await sleep(200);
  }
  ok(await screen(page) === 'end', 'партия доиграна до итогов');
  const won = await page.evaluate(() => App.view.me.place === 1);
  ok(won || finalFight || sawFinal, 'выбыли — сначала показан последний бой, потом итоги');
  await shot(page, 'flow-end');
  await layout(page, 'итоги');
  await page.click('#eMenu');
  ok(await screen(page) === 'menu', 'из итогов — в меню');
  ok(!errs.length, `без ошибок JS ${errs.join('; ')}`);
  await ctx.close();
}

// ---------- сеть: вместо публичных брокеров — передача сообщений между страницами через проверку ----------
// iPhone стоя: перетаскивание в два ряда стола — место по пальцу
async function portraitDrag() {
  console.log('iPhone 15 стоя: перетаскивание:');
  const { ctx, page, errs } = await open(393, 852);
  await page.click('#mNew'); await page.click('#ngGo');
  await until(page, () => App.screen === 'heroes');
  await page.click(HERO_BTN);
  await until(page, () => App.screen === 'game');
  await page.evaluate(() => {
    const G = App.ctrl.G, P = G.players[0];
    P.gold = 10; P.hero = 'hermes';
    P.board = ['dw_miner', 'dw_hammer', 'rp_wallgnome', 'iw_pup', 'iw_stalker', 'nv_viking'].map((id) => mkMinion(G, id, 0));
    P.hand = ['pe_lion'].map((id) => mkMinion(G, id, 0));
    App.update();
  });
  await sleep(600);
  const center = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const drag = async (from, x1, y1) => {
    const [x0, y0] = await center(from);
    await page.mouse.move(x0, y0); await page.mouse.down();
    await page.mouse.move(x0, y0 - 14, { steps: 3 });
    await page.mouse.move(x1, y1, { steps: 10 });
    await sleep(80);
    const mark = await page.evaluate(() => { const m = document.querySelector('.slot-mark'); return m ? m.getBoundingClientRect().top : null; });
    await page.mouse.up(); await sleep(200);
    return mark;
  };
  // из руки — между 5-м и 6-м (второй ряд)
  const r5 = await page.evaluate(() => { const c = document.querySelectorAll('#zBoard .card'); const a = c[4].getBoundingClientRect(), b = c[5].getBoundingClientRect(); return [(a.right + b.left) / 2, a.top + a.height / 2, a.top]; });
  const mk = await drag('#zHand .card', r5[0], r5[1]);
  ok(mk != null && Math.abs(mk - r5[2]) < 6, 'отметка места — во втором ряду');
  ok(await page.evaluate(() => App.view.me.board[5].id === 'pe_lion' && App.view.me.board.length === 7), 'из руки во второй ряд — встало шестым');
  // со стола: последнее существо — в начало первого ряда
  const r0 = await page.evaluate(() => { const a = document.querySelector('#zBoard .card').getBoundingClientRect(); return [a.left + 4, a.top + a.height / 2]; });
  await drag('#zBoard .card:last-of-type', r0[0], r0[1]);
  ok(await page.evaluate(() => App.view.me.board[0].id === 'nv_viking'), 'последнее существо — в начало первого ряда');
  await shot(page, 'pp-drag');
  // продать: со стола в таверну
  const g0 = await page.evaluate(() => App.view.me.gold);
  const sh = await center('#zShop');
  await drag('#zBoard .card', sh[0], sh[1]);
  ok(await page.evaluate((g) => App.view.me.board.length === 6 && App.view.me.gold > g, g0), 'со стола в таверну — продано');
  ok(!errs.length, `без ошибок JS ${errs.slice(0, 2).join(' / ')}`);
  await ctx.close();
}

// модуль «Подвиги, Дары, Знамения»: переключатели, знамение, выбор Подвига и Дара, свёртывание, сводка
async function modules() {
  console.log('Подвиги, Дары, Знамения, Реликвии (iPhone 15 боком и iPhone SE боком):');
  for (const [w, h, nm] of [[852, 393, 'iphone15'], [667, 375, 'iphone-se']]) {
    const { ctx, page, errs } = await open(w, h);
    await page.click('#mNew');
    await page.click('#ngModsSet button[data-s="own"]');
    for (const k of ['q', 'b', 'o', 'r']) await page.click(`#ngMods button[data-k="${k}"]`);
    ok(await page.evaluate(() => SET.mods.q && SET.mods.b && SET.mods.o && SET.mods.r), `${nm}: четыре переключателя включаются`);
    await shot(page, `${nm}-mods-new`);
    await page.click('#ngGo');
    await until(page, () => App.screen === 'heroes');
    await page.click(HERO_BTN);
    await until(page, () => App.screen === 'game');
    ok(await page.evaluate(() => !!(App.view.mods && App.view.mods.q && App.view.omen)), `${nm}: модуль включён, знамение выбрано`);
    ok(await until(page, () => /Знамение партии/.test((document.querySelector('#sheet') || {}).textContent || ''), null, 3000), `${nm}: знамение показано в начале`);
    await shot(page, `${nm}-mods-omen`);
    await page.evaluate(() => closeSheet());
    // к 3-му ходу
    await page.evaluate(() => { const G = App.ctrl.G; G.omen = 'o_feast'; while (G.round < 3) { G.players[0].hp = 99; act(G, 0, { t: 'ready' }); resolveRound(G); } store.set('seen', { [App.ctrl.gid]: 99 }); App.update(); });
    ok(await until(page, () => document.querySelectorAll('#sheet .chopt').length === 3, null, 4000), `${nm}: 3-й ход — окно с тремя Подвигами`);
    await sleep(700); await shot(page, `${nm}-mods-quest`);
    await layout(page, `${nm}: окно Подвигов`);
    await page.click('#chMin');
    ok(await until(page, () => /К выбору/.test(document.querySelector('#bGo').textContent), null, 2000), `${nm}: окно свернулось — «К выбору»`);
    await layout(page, `${nm}: стол с кнопкой Подвига`);
    await shot(page, `${nm}-mods-bar`);
    await page.click('#bGo', { force: true });
    ok(await until(page, () => document.querySelectorAll('#sheet .chopt').length === 3, null, 2000), `${nm}: «К выбору» — окно снова открыто`);
    await page.click('#sheet .chopt');
    await page.click('#chTake');
    ok(await until(page, () => !!(App.view.me.quest && !App.view.me.choice), null, 2000), `${nm}: Подвиг взят`);
    ok(await page.evaluate(() => /0\/\d+/.test(document.querySelector('#bMods').textContent)), `${nm}: прогресс Подвига на кнопке`);
    // 4-й ход — Реликвия: выбрать, надеть на существо
    await page.evaluate(() => { const G = App.ctrl.G; while (G.round < 4) { G.players[0].hp = 99; act(G, 0, { t: 'ready' }); resolveRound(G); } const P = G.players[0]; P.hp = 99; P.board = ['dw_miner', 'dw_brewer'].map((id) => mkMinion(G, id, 0)); App.update(); });
    ok(await until(page, () => !!(App.view.me.choice && App.view.me.choice.k === 'relic') && document.querySelectorAll('#sheet .chopt').length === 3, null, 4000), `${nm}: 4-й ход — три Реликвии`);
    await sleep(700); await shot(page, `${nm}-mods-relic`);
    await layout(page, `${nm}: окно Реликвий`);
    await page.click('#sheet .chopt');
    await page.click('#chTake');
    ok(await until(page, () => document.querySelectorAll('#sheet .rlb .card').length === 2, null, 3000), `${nm}: реликвия взята — выбор существа`);
    await shot(page, `${nm}-mods-relic-pick`);
    await layout(page, `${nm}: выбор существа для Реликвии`);
    await page.click('#sheet .rlb .card:last-child');
    ok(await until(page, () => !App.view.me.relq.length && App.view.me.board.some((m) => m.rel && m.rel.length) && !!document.querySelector('#zBoard .card .rlc'), null, 3000), `${nm}: реликвия надета, значок на карточке`);
    await sleep(900); await shot(page, `${nm}-mods-relic-on`);
    // 6-й ход — Дары
    await page.evaluate(() => { const G = App.ctrl.G; while (G.round < 6) { G.players[0].hp = 99; act(G, 0, { t: 'ready' }); resolveRound(G); } G.players[0].hp = 99; App.update(); });
    ok(await until(page, () => document.querySelectorAll('#sheet .chopt').length === 4, null, 4000), `${nm}: 6-й ход — четыре малых Дара`);
    await sleep(700); await shot(page, `${nm}-mods-boon`);
    const pick = await page.evaluate(() => { const c = App.view.me.choice; return c.opts.findIndex((o) => o.cost <= App.view.me.gold); });
    const g0 = await page.evaluate(() => App.view.me.gold);
    await page.click(`#sheet .chopt[data-i="${pick}"]`);
    await page.click('#chTake');
    ok(await until(page, (g) => App.view.me.perks.length >= 1 && !App.view.me.choice && App.view.me.gold <= g, g0, 2000), `${nm}: Дар куплен`);
    await page.evaluate(() => closeSheet());
    await page.click('#bMods');
    ok(await until(page, () => document.querySelectorAll('#sheet .modrow').length >= 3, null, 2000), `${nm}: сводка — знамение, Подвиг, Дары`);
    await shot(page, `${nm}-mods-sheet`);
    await page.evaluate(() => closeSheet());
    // соперник: его Подвиг, Дары и реликвии — по нажатию на героя
    const opp = await page.evaluate(() => { const G = App.ctrl.G, i = G.players.findIndex((p, k) => k > 0 && p.hp > 0); const o = G.players[i]; o.perks = ['p_gold', 'f_no1']; o.quest = { id: 'q_buy', n: 3, need: 10, r: 'p_roll', d: 1 }; App.update(); closeSheet(); playerInfo(i); return i; });
    ok(await until(page, () => document.querySelectorAll('#sheet .modrow').length >= 3 && /Клятва мести/.test(document.querySelector('#sheet').textContent), null, 2000), `${nm}: у соперника видно Подвиг и Дары (игрок ${opp})`);
    await shot(page, `${nm}-mods-opp`);
    await layout(page, `${nm}: окно соперника с Дарами`);
    await page.evaluate(() => closeSheet());
    // 8-й ход — второе знамение
    await page.evaluate(() => { const G = App.ctrl.G; while (G.round < 8) { G.players[0].hp = 99; if (G.players[0].choice) takeChoice(G, G.players[0], -1); act(G, 0, { t: 'ready' }); resolveRound(G); } G.players[0].hp = 99; closeSheet(); App.update(); });
    // окно знамения открывается после «Ход N» и эффектов начала хода (App.sotWait) — ждём дольше
    const t8 = Date.now();
    const om2 = await until(page, () => !!App.view.omen2 && /Второе знамение/.test((document.querySelector('#sheet') || {}).textContent || ''), null, 12000);
    const om2s = om2 ? '' : await page.evaluate(() => JSON.stringify({ wait: App.sotWait, sheet: !!document.querySelector('#sheet'), omen2: App.view.omen2, round: App.view.round }));
    ok(om2, `${nm}: 8-й ход — второе знамение показано (${((Date.now() - t8) / 1000).toFixed(1)} с) ${om2s}`);
    await sleep(700); await shot(page, `${nm}-mods-omen2`);
    await page.evaluate(() => closeSheet());
    // «Дары небес» вторым знамением: сначала само знамение, после «Понятно» — его Раскопки
    await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; G.omen2 = 'o_gifts'; P.choice = null; P.disc = null; P.hand = []; recruitCtx(G, P, 'hero').discover({ tier: P.tier }); store.set('omenSeen', {}); closeSheet(); App.sotWait = 0; App.discMin = null; App.update(); });
    ok(await until(page, () => /Второе знамение/.test(document.querySelector('#sheet').textContent), null, 3000), `${nm}: знамение с подарком — сначала само знамение`);
    await page.click('#sheet [data-close]');
    ok(await until(page, () => sheetOpen() && !/знамение/i.test(document.querySelector('#sheet').textContent) && !!document.querySelector('#sheet .card'), null, 3000), `${nm}: …потом его Раскопки`);
    await page.evaluate(() => { App.ctrl.act({ t: 'pick', u: App.view.me.disc[0].u }); closeSheet(); });
    await sleep(300);
    // бой с Дарами — до конца без ошибок
    for (let i = 0; i < 2; i++) await nextRound(page);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.slice(0, 2).join(' / ')}`);
    await ctx.close();
  }
}

async function fakeNet(ctx, pages) {
  await ctx.exposeBinding('__relay', (src, s) => { for (const p of pages) if (p !== src.page && !p.isClosed()) p.evaluate((x) => window.__deliver && window.__deliver(x), s).catch(() => {}); });
}
const installFake = (page) => page.evaluate(() => {
  window.__rooms = [];
  Net.available = () => true;
  Net.room = (code, role, me, onMsg, onStatus) => {
    const r = { code, online: 1, total: 1, recheck() {}, close() { r.closed = true; },
      send(t, data) { const obj = Object.assign({}, data || {}, { t, from: me, mid: me + '.' + Math.random() }); if (!r.closed) window.__relay(JSON.stringify({ code, role, obj })); return Promise.resolve(); } };
    window.__rooms.push({ r, code, role, onMsg });
    setTimeout(() => onStatus && onStatus(1, 1), 10);
    return r;
  };
  window.__deliver = (s) => { const { code, role, obj } = JSON.parse(s); for (const x of window.__rooms) if (!x.r.closed && x.code === code && x.role !== role) x.onMsg(JSON.parse(JSON.stringify(obj))); };
});

async function spellsHand() {
  console.log('Заклинания в руке и показ «что сработало» (iPhone 15 боком и стоя):');
  for (const [w, h, nm] of [[852, 393, 'iphone15'], [393, 852, 'iphone15-p']]) {
    const { ctx, page, errs } = await open(w, h);
    await page.click('#mNew');
    await page.click('#ngGo');
    await until(page, () => App.screen === 'heroes');
    await page.click(HERO_BTN);
    await until(page, () => App.screen === 'game');
    // у Вивианы заклинаний в витрине два — так задумано
    ok(await page.evaluate(() => { const me = App.view.me; return me.shop.filter((x) => x.sp).length === (me.hero === 'morrigan' && !me.pw ? 2 : 1) && !!document.querySelector('#zShop .card.spell'); }), `${nm}: в витрине с начала партии есть заклинание`);
    // заклинание в витрине; на столе — Котёл изобилия (заклинание в конце хода) и Пожиратель-гуль (поглощение в конце хода)
    await page.evaluate(() => {
      const G = App.ctrl.G, P = G.players[0];
      P.tier = 4; P.gold = 10; P.hero = 'athena'; // герой без своих усилений — считаем только Пир
      P.board = [mkMinion(G, 'dw_brewer', 0), mkMinion(G, 'ce_cauldron', 0), mkMinion(G, 'pe_ghoul', 0)];
      P.shop = P.shop.filter((x) => !x.sp);
      P.shop.push({ u: G.uid++, id: 'sp_feast', sp: 1 });
      App.update();
    });
    await sleep(300);
    const su = await page.evaluate(() => App.view.me.shop.find((x) => x.sp).u);
    await page.evaluate((u) => cardTap('shop', u), su);
    ok(await until(page, () => /Купить в руку/.test(document.querySelector('#sheet').textContent), null, 2000), `${nm}: у заклинания в витрине — «Купить в руку»`);
    await page.click('#aBuy');
    ok(await until(page, (u) => App.view.me.hand.some((x) => x.u === u) && !!document.querySelector(`#zHand .card.spell[data-u="${u}"]`), su, 2000), `${nm}: заклинание лежит в руке`);
    ok(await page.evaluate(() => { const b = document.querySelector('#bBuys'), me = App.view.me; return !!b && b.textContent === `${me.buyMax - me.buys}/${me.buyMax}` && me.buys === 1; }), `${nm}: счётчик покупок под золотом: заклинание — тоже покупка`);
    ok(await page.evaluate(() => { const s = {}; for (const id of Object.keys(CARD)) { const n = SHORT_NAME[id] || CARD[id].name; if (s[n]) return false; s[n] = 1; } return true; }), `${nm}: короткие имена на карточках не повторяются`);
    ok(await page.evaluate(() => [...document.querySelectorAll('#zBoard .card')].every((el) => el.querySelector('.trb') && getComputedStyle(el).borderTopColor !== getComputedStyle(document.querySelector('#zBoard')).color)), `${nm}: у карточек — рамка и знак фракции`);
    await sleep(500); await shot(page, `${nm}-spell-hand`);
    const a0 = await page.evaluate(() => App.view.me.board[0].atk);
    await page.evaluate((u) => cardTap('hand', u), su);
    await page.click('#aCast');
    ok(await until(page, () => !!document.querySelector('#fxl .fxshow'), null, 2500), `${nm}: заклинание показано крупно`);
    ok(await until(page, (a) => App.view.me.board[0].atk === a + 1 && !App.view.me.hand.some((x) => x.sp), a0, 2000), `${nm}: «Применить» — Пир сработал, заклинание ушло из руки`);
    await shot(page, `${nm}-spell-cast`);
    await sleep(1500);
    // заклинание на существо: из руки — перетащить на нужное существо; из витрины — «Купить и применить» → выбрать
    await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.hand = [{ u: G.uid++, id: 'sp_rune', sp: 1 }]; P.keepB = P.board; P.board = ['nv_viking', 'dw_brewer', 'nv_viking', 'nv_valkyrie'].map((id) => mkMinion(G, id, 0)); P.shop.push({ u: G.uid++, id: 'sp_stonerune', sp: 1 }); App.update(); });
    await sleep(500);
    ok(await page.evaluate(() => { const c = document.querySelector('#zShop .card.spell[data-id="sp_stonerune"]'); return !!c && !!c.querySelector('.trb') && !!c.querySelector('.tgt'); }), `${nm}: у заклинания фракции — знак фракции и прицел`);
    {
      const s0 = await page.evaluate(() => App.view.me.board.map((m) => m.atk + '/' + m.hp));
      const fb = await page.evaluate(() => { const a = document.querySelector('#zHand .card.spell').getBoundingClientRect(), b = document.querySelectorAll('#zBoard .card')[2].getBoundingClientRect(); return [a.x + a.width / 2, a.y + a.height / 2, b.x + b.width / 2, b.y + b.height / 2]; });
      await page.mouse.move(fb[0], fb[1]); await page.mouse.down();
      await page.mouse.move(fb[0] + 5, fb[1] - 12, { steps: 3 });
      await page.mouse.move(fb[2], fb[3], { steps: 10 });
      const lit = await page.evaluate(() => !!document.querySelector('#zBoard .card.sp-tgt') && document.querySelectorAll('#zBoard .card.sp-ok').length === 2 && !document.querySelector('#zBoard .card[data-id="dw_brewer"].sp-ok'));
      await shot(page, `${nm}-spell-aim`);
      await page.mouse.up();
      const r = await until(page, (s0) => { const me = App.view.me, b = me.board.map((m) => m.atk + '/' + m.hp); return !me.hand.some((x) => x.sp) && b[0] === s0[0] && b[1] === s0[1] && b[2] !== s0[2]; }, s0, 2000);
      ok(lit && r, `${nm}: заклинание на существо перетаскиванием — светятся только Северяне, сработало на выбранном`);
      await sleep(2200);
    }
    {
      await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.board = ['dw_brewer', 'dw_brewer', 'nv_viking'].map((id) => mkMinion(G, id, 0)); App.update(); }); await sleep(300);
      const su2 = await page.evaluate(() => App.view.me.shop.find((x) => x.id === 'sp_stonerune').u);
      await page.evaluate((u) => cardTap('shop', u), su2);
      await page.click('#aBuyCast');
      ok(await until(page, () => document.querySelectorAll('#sheet .sp-pick .card').length === 2, null, 2000), `${nm}: «Купить и применить» — окно выбора: только Гномы`);
      await shot(page, `${nm}-spell-pick`);
      await page.evaluate(() => document.querySelectorAll('#sheet .sp-pick .card')[1].click());
      ok(await until(page, () => App.view.me.board[1].kw.stone && !App.view.me.board[0].kw.stone, null, 2000), `${nm}: заклинание — свойство выбранному существу`);
      await sleep(1200);
      await page.evaluate(() => { const P = App.ctrl.G.players[0]; P.board = P.keepB; delete P.keepB; App.update(); });
    }
    // лимит покупок: кончились — витрина тусклая, кнопки покупки неактивны
    await page.evaluate(() => { const P = App.ctrl.G.players[0]; P.buys = 99; App.update(); });
    await sleep(300);
    ok(await page.evaluate(() => document.querySelector('#zShop').classList.contains('nobuy') && document.querySelector('#bBuys').classList.contains('out')), `${nm}: покупки кончились — витрина тусклая, счётчик красный`);
    await page.evaluate(() => cardTap('shop', App.view.me.shop.find((x) => !x.sp).u));
    ok(await until(page, () => { const b = document.querySelector('#aBuy'); return !!b && b.disabled && /Покупки на этот ход кончились/.test(document.querySelector('#sheet').textContent); }, null, 2000), `${nm}: «Купить» неактивна, сказано почему`);
    await shot(page, `${nm}-buys-out`);
    await page.evaluate(() => { closeSheet(); const P = App.ctrl.G.players[0]; P.buys = 1; App.update(); });
    await sleep(300);
    // конец хода: Котёл применяет заклинание, гуль поглощает — оба показаны крупно с подписью
    await page.evaluate(() => App.ctrl.act({ t: 'ready' }));
    const lbl = (w) => until(page, (t) => [...document.querySelectorAll('#fxl .cardlbl')].some((l) => l.textContent.startsWith(t)), w, 15000);
    const sp = await lbl('Заклинание');
    if (sp) { await sleep(350); await shot(page, `${nm}-spell-eot1`); }
    const eat = await lbl('Поглощает');
    if (eat) { await sleep(350); await shot(page, `${nm}-spell-eot2`); }
    ok(sp && eat, `${nm}: в конце хода видно, какое заклинание сработало и кого поглотили`);
    if (nm === 'iphone15') {
      await page.evaluate(() => { App.sheetKeep = false; closeSheet(); showCatalog(() => {}, 'sp'); });
      ok(await until(page, () => document.querySelectorAll('.catgrid .card.spell').length === SPELL_LIST.filter((c) => !c.item && !c.hid).length, null, 3000), `справочник: все заклинания (${await page.evaluate(() => SPELL_LIST.filter((c) => !c.item && !c.hid).length)}), фракций — со знаком`);
    }
    ok(!errs.length, `${nm}: без ошибок JS ${errs.slice(0, 2).join(' / ')}`);
    await ctx.close();
  }
}

async function rating() {
  console.log('Рейтинг (iPhone 15 стоя и боком, iPad Pro 11, светлая и тёмная):');
  for (const [w, h, nm, sch] of [[393, 852, 'iphone15-p', 'light'], [852, 393, 'iphone15', 'dark'], [1194, 834, 'ipad11', 'light']]) {
    const { ctx, page, errs } = await open(w, h, sch);
    ok(await page.evaluate(() => !!document.querySelector('#mRate') && /1000/.test(document.querySelector('#mRate').textContent)), `${nm}: в меню плашка «1000 · Серебро»`);
    await layout(page, `${nm}: меню с рейтингом`);
    await shot(page, `${nm}-rate-menu`);
    await page.click('#mRated');
    await sleep(300); await shot(page, `${nm}-rate-sheet`);
    ok(await page.evaluate(() => { const d = document.querySelector('.sheet .more'); return !!d && !d.open && /в среднем на 70 сильнее вас/.test(document.querySelector('.sheet').textContent) && !d.querySelector('p').checkVisibility({ contentVisibilityAuto: true }); }), `${nm}: рейтинговая партия — сила соперников одной строкой, остальное свёрнуто`);
    await page.click('.sheet .more summary');
    ok(await page.evaluate(() => { const d = document.querySelector('.sheet .more'); return d.open && d.querySelector('p').checkVisibility({ contentVisibilityAuto: true }) && d.querySelector('summary').getBoundingClientRect().height >= 44; }), `${nm}: «Подробнее» раскрывается`);
    await layout(page, `${nm}: окно рейтинговой партии`);
    await page.click('#rgGo');
    await until(page, () => App.screen === 'heroes');
    await page.click(HERO_BTN);
    await until(page, () => App.screen === 'game');
    ok(await page.evaluate(() => App.ctrl.G.rated && App.view.players.filter((p) => p.rating != null).length === 8), `${nm}: рейтинговая партия, у всех рейтинг`);
    ok(await page.evaluate(() => { const r = App.view.players.slice(1).map((p) => p.rating); return r.filter((x) => Math.abs(x - 1070) <= 150).length >= 5; }), `${nm}: соперники рядом с 1070: рейтинг и сдвиг`);
    // доиграть за вас ботом и показать итог
    await page.evaluate(() => { const G = App.ctrl.G; G.players[0].bot = 3; finishGame(G); G.players[0].bot = 0; store.set('seen', { [App.ctrl.gid]: 999 }); App.ctrl.save(); App.update(); });
    ok(await until(page, () => App.screen === 'end' && !!document.querySelector('.rres'), null, 6000), `${nm}: итог — новый рейтинг и изменение`);
    ok(await page.evaluate(() => { const s = store.get('rating', {}); return s.n === 1 && s.hist.length === 1; }), `${nm}: рейтинг сохранён (1 партия)`);
    await layout(page, `${nm}: итог рейтинговой партии`);
    await shot(page, `${nm}-rate-end`);
    await page.click('#eMenu');
    await until(page, () => App.screen === 'menu');
    // брошенная рейтинговая партия: новая обычная поверх неё — засчитано худшее место
    await page.click('#mRated'); await page.click('#rgGo');
    await until(page, () => App.screen === 'heroes');
    await page.click(HERO_BTN);
    await until(page, () => App.screen === 'game');
    await page.evaluate(() => { App.ctrl.leave(); showMenu(); });
    ok(await page.evaluate(() => /рейтинговую/.test(document.querySelector('#mCont').textContent)), `${nm}: «Продолжить рейтинговую партию»`);
    await page.evaluate(() => { startSolo(); });
    ok(await page.evaluate(() => { const s = store.get('rating', {}); return s.n === 2 && s.hist[1].place === 8 && s.hist[1].d < 0; }), `${nm}: брошенная партия — 8-е место, рейтинг ниже`);
    await page.evaluate(() => { App.ctrl.leave(); showRating(showMenu); });
    await until(page, () => App.screen === 'rating');
    ok(await page.evaluate(() => document.querySelectorAll('.rtab .rt').length === 101 && !!document.querySelector('.rchart') && document.querySelectorAll('.rhist .rh').length === 2), `${nm}: экран «Рейтинг» — график, история, таблица из 101`);
    await layout(page, `${nm}: экран «Рейтинг»`);
    await shot(page, `${nm}-rate-screen`);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.slice(0, 2).join(' / ')}`);
    await ctx.close();
  }
}

async function network() {
  console.log('Игра по сети (хозяин — iPad, гость — iPhone боком):');
  const pages = [];
  const A = await open(1194, 834), B = await open(852, 393);
  pages.push(A.page, B.page);
  await fakeNet(A.ctx, pages); await fakeNet(B.ctx, pages);
  await installFake(A.page); await installFake(B.page);
  const H = A.page, G = B.page;
  await H.click('#mNet');
  await H.fill('#nName', 'Аня');
  await H.click('#nHost');
  await until(H, () => App.screen === 'lobby');
  const code = (await H.textContent('.code')).trim();
  ok(/^[A-Z0-9]{5}$/.test(code), `комната создана, код ${code}`);
  await G.click('#mNet');
  await G.fill('#nName', 'Боря');
  await G.fill('#nCode', code.toLowerCase());
  await G.click('#nJoin');
  ok(await until(H, () => document.querySelectorAll('.pli').length === 2), 'хозяин видит гостя в комнате');
  ok(await until(G, () => /Аня/.test(document.body.textContent)), 'гость видит хозяина');
  await shot(H, 'net-lobby-host'); await shot(G, 'net-lobby-guest');
  await layout(H, 'комната у хозяина'); await layout(G, 'комната у гостя');
  await H.click('#lbGo');
  ok(await until(H, () => App.screen === 'heroes') && await until(G, () => App.screen === 'heroes'), 'партия началась — оба выбирают героя');
  await H.click(HERO_BTN);
  ok(await until(H, () => App.screen === 'wait'), 'хозяин выбрал — ждёт гостя');
  await G.click(HERO_BTN);
  ok(await until(H, () => App.screen === 'game') && await until(G, () => App.screen === 'game'), 'оба героя выбраны — найм');
  const gb = await G.evaluate(() => { const me = App.view.me; const x = me.shop.find((y) => !y.sp); App.ctrl.act({ t: 'buy', u: x.u, at: 0 }); return x.id; });
  ok(await until(G, () => App.view.me.board.length === 1), 'гость купил существо — пришёл ответ хозяина');
  ok(await H.evaluate((id) => App.ctrl.G.players[1].board.some((m) => m.id === id), gb), 'у хозяина на столе гостя то же существо');
  await H.evaluate(() => { const G = App.ctrl.G, P = G.players[1]; P.board.push(mkMinion(G, 'dw_brewer', 0), mkMinion(G, 'dw_miner', 0)); });
  await G.click('#bGo');
  ok(await until(H, () => App.view.players[1].ready), 'хозяин видит, что гость готов');
  ok(await until(G, () => /Ждём/.test(document.querySelector('#bGo').textContent)), 'у гостя «Ждём…»');
  await shot(G, 'net-guest-wait');
  await H.click('#bGo');
  ok(await until(G, () => App.eotBusy, null, 4000), 'гость видит показ «В конце хода» перед боем');
  ok(await until(H, () => App.screen === 'fight') && await until(G, () => App.screen === 'fight'), 'оба готовы — бой у обоих');
  await sleep(600);
  await shot(H, 'net-fight-host'); await shot(G, 'net-fight-guest');
  for (const p of [H, G]) {
    await p.evaluate(() => { const s = document.querySelector('#fSkip'); if (s && !document.querySelector('.result')) s.click(); });
    await until(p, () => !!document.querySelector('#fNext'));
    await p.evaluate(() => document.querySelector('#fNext').click());
  }
  ok(await until(H, () => App.screen === 'game' && App.view.round === 2) && await until(G, () => App.screen === 'game' && App.view.round === 2), 'второй ход у обоих');
  // гость пропал → хозяин отдаёт его боту → гость вернулся
  await G.evaluate(() => { App.ctrl.leave(); showMenu(); });
  await H.click('#bMenu'); await H.click('#gmPlayers');
  await shot(H, 'net-players');
  await H.click('[data-bot="1"]');
  ok(await H.evaluate(() => App.ctrl.G.players[1].bot > 0 && App.ctrl.G.players[1].ready), 'хозяин отдал гостя боту — бот сходил');
  await H.click('#bGo');
  ok(await until(H, () => App.screen === 'fight'), 'хозяин играет дальше');
  await H.evaluate(() => { const s = document.querySelector('#fSkip'); if (s && !document.querySelector('.result')) s.click(); });
  await until(H, () => !!document.querySelector('#fNext'));
  await H.evaluate(() => document.querySelector('#fNext').click());
  ok(await G.isVisible('#mNetCont'), 'у гостя в меню — «Вернуться в сетевую игру»');
  await G.click('#mNetCont');
  ok(await until(H, () => App.ctrl.G.players[1].bot === 0), 'гость вернулся — снова играет сам');
  // за гостя сходил бот: гостю сначала показывают тот бой, потом — третий ход
  if (await until(G, () => App.screen === 'fight', null, 3000)) {
    await G.evaluate(() => { const s = document.querySelector('#fSkip'); if (s && !document.querySelector('.result')) s.click(); });
    await until(G, () => !!document.querySelector('#fNext'));
    await G.evaluate(() => document.querySelector('#fNext').click());
  }
  ok(await until(G, () => App.screen === 'game' && App.view.round === 3), 'у гостя — третий ход');
  await shot(G, 'net-guest-back');
  // хозяин выходит и возвращается: партия сохранена
  await H.evaluate(() => { App.ctrl.leave(); showMenu(); });
  await H.click('#mNetCont');
  ok(await until(H, () => App.screen === 'game' && App.view.round === 3), 'хозяин вернулся в партию');
  // у хозяина другая версия правил: гость не пытается её рисовать, а говорит об этом
  await until(G, () => App.screen === 'game' && !App.view.me.ready);
  await H.evaluate(() => { App.ctrl.G.v = GAME_V - 1; App.ctrl.act({ t: 'ready' }); });
  ok(await until(G, () => App.screen === 'menu' && /другая версия/.test(document.querySelector('#toast').textContent) && !store.get('net', null)), 'у хозяина другая версия игры — гость в меню, с объяснением');
  ok(!A.errs.length && !B.errs.length, `без ошибок JS ${A.errs.concat(B.errs).join('; ')}`);
  await A.ctx.close(); await B.ctx.close();
}

async function wifi() {
  console.log('Игра по Wi‑Fi (WebRTC, коды — текстом):');
  const A = await open(834, 1194), B = await open(852, 393);
  const H = A.page, G = B.page;
  await H.click('#mWifi');
  await H.fill('#nName', 'Аня');
  await H.click('#nHost');
  await until(H, () => App.screen === 'lobby');
  await H.click('#lbAdd');
  ok(await until(H, () => !!document.querySelector('#wTxt'), null, 15000), 'хозяин: QR-код приглашения готов');
  await shot(H, 'wifi-host-qr');
  await H.click('#wTxt');
  const offer = await H.inputValue('#wCam textarea.codein');
  await G.click('#mWifi');
  await G.fill('#nName', 'Боря');
  await G.click('#nJoinW');
  await G.click('#wjTxt');
  await G.fill('#wjIn', offer);
  await G.click('#wjOk');
  ok(await until(G, () => !!document.querySelector('.qrbox svg'), null, 15000), 'гость: QR-код ответа готов');
  await shot(G, 'wifi-guest-qr');
  const answer = await G.evaluate(() => App.ctrl.T.room.link.text);
  await H.fill('#wIn', answer);
  await H.click('#wOk');
  const linked = await until(H, () => App.ctrl.T.links.some((L) => L.open), null, 20000);
  ok(linked, 'соединились напрямую');
  if (linked) {
    ok(await until(H, () => document.querySelectorAll('.pli').length === 2, null, 10000), 'хозяин видит гостя');
    await H.click('#lbGo');
    ok(await until(G, () => App.screen === 'heroes', null, 10000), 'партия по Wi‑Fi началась у гостя');
    await G.click(HERO_BTN); await H.click(HERO_BTN);
    ok(await until(G, () => App.screen === 'game', null, 10000), 'гость в таверне');
  }
  ok(!A.errs.length && !B.errs.length, `без ошибок JS ${A.errs.concat(B.errs).join('; ')}`);
  await A.ctx.close(); await B.ctx.close();
}

// незаконченные партии по прежним правилам (до версии 12): убираются молча, рейтинг не меняется, ошибок нет
async function oldSaves() {
  console.log('Сохранённые партии прежних версий правил:');
  const { ctx, page, errs } = await open(393, 852);
  const put3 = (v) => page.evaluate((ver) => {
    const G = newGame({ players: Array.from({ length: 8 }, (_, i) => ({ name: 'И' + i, bot: i ? 2 : 0 })), rated: true, autoHeroes: true });
    if (ver) G.v = ver; else delete G.v;
    G.tribes = ['gr', 'zo', 'na', 'bu', 'og']; // фракции и карты, которых больше нет
    G.players[0].board = [{ u: 900, id: 'zo_dungeon', atk: 0, hp: 3, g: 0, kw: { build: 1 }, fl: 2, dr: [] }, { u: 902, id: 'gr_centaur', atk: 2, hp: 3, g: 0, kw: {}, rd: { u: 903, id: 'na_archer', atk: 1, hp: 1, kw: { ride: 1 }, dr: [] }, dr: [] }];
    G.players[0].hand = [{ u: 901, id: 'sp_samsara', sp: 1 }];
    store.set('solo', G);
    store.set('net', { role: 'host', mode: 'net', code: 'ABCDE', G, members: [], level: 2 });
  }, v);
  for (const v of [16, 11, 0]) {
    await put3(v);
    await page.reload();
    await until(page, () => typeof App !== 'undefined' && App.screen);
    ok(await page.evaluate(() => App.screen === 'menu' && !document.querySelector('#mCont') && !document.querySelector('#mNetCont') && !store.get('solo', null) && !store.get('net', null)), `партия версии ${v || 1}: меню, «Продолжить» нет, сохранение убрано`);
    ok(await page.evaluate(() => { const r = store.get('rating', null); return !r || (!r.n && !(r.hist || []).length); }), `партия версии ${v || 1}: рейтинг не изменился`);
    ok(await page.evaluate(() => { const n = document.querySelector('#mNote'); return !!n && /в игре новые правила/.test(n.textContent) && /Рейтинг не/.test(n.textContent); }), `партия версии ${v || 1}: в меню — строка, почему её нет`);
    if (v === 16) { await layout(page, 'меню со строкой о прежней партии'); await shot(page, 'old-note'); await page.click('#mNew'); await sleep(200); ok(await page.evaluate(() => { closeSheet(); showMenu(); return !document.querySelector('#mNote'); }), 'нажали кнопку — строки больше нет'); }
  }
  // гость сетевой партии прежней версии
  await page.evaluate(() => store.set('net', { role: 'guest', mode: 'net', code: 'ABCDE', name: 'И', v: { v: 15, phase: 'recruit', round: 4 }, gid: 'x' }));
  await page.reload();
  await until(page, () => typeof App !== 'undefined' && App.screen);
  ok(await page.evaluate(() => App.screen === 'menu' && !store.get('net', null)), 'гость сетевой партии прежней версии: сохранение убрано');
  // комната без партии (ещё не начали) и партия нынешней версии остаются
  await page.evaluate(() => {
    store.set('net', { role: 'host', mode: 'net', code: 'ABCDE', G: null, members: [], level: 2 });
    store.set('solo', newGame({ players: Array.from({ length: 8 }, (_, i) => ({ name: 'И' + i, bot: i ? 2 : 0 })), autoHeroes: true }));
  });
  await page.reload();
  ok(await until(page, () => typeof App !== 'undefined' && App.screen === 'game' && !!store.get('net', null)), 'партия нынешней версии продолжается, комната на месте');
  ok(!errs.length, `без ошибок JS ${errs.join('; ')}`);
  await ctx.close();
}

async function selfUpdate() {
  console.log('Самообновление и работа без интернета:');
  put('2026-01-01·aaaaaaaa');
  const { ctx, page, errs } = await open(852, 393);
  await sleep(2200); // первая проверка через 1,5 с
  ok(await page.evaluate(() => window.__upd.on && window.__upd.found === null), 'та же сборка — ничего не происходит');
  put('2026-01-02·bbbbbbbb');
  await page.evaluate(() => window.__upd.check());
  await until(page, () => window.__upd && window.__upd.build === '2026-01-02·bbbbbbbb', null, 6000);
  ok(await page.evaluate(() => window.__upd.build) === '2026-01-02·bbbbbbbb', 'новая сборка, в меню — обновилось само');
  ok(!/[?&]v=/.test(page.url()), 'адрес после обновления чистый');
  await page.click('#mNew'); await page.click('#ngGo');
  await until(page, () => App.screen === 'heroes');
  await page.click(HERO_BTN);
  await until(page, () => App.screen === 'game');
  await page.evaluate(() => { const me = App.view.me; App.ctrl.act({ t: 'buy', u: me.shop[0].u, at: 0 }); });
  put('2026-01-03·cccccccc');
  await page.evaluate(() => window.__upd.check());
  await sleep(600);
  ok(await until(page, () => window.__upd.ready === '2026-01-03·cccccccc', null, 6000), 'идёт партия — новая сборка скачалась в фоне');
  await sleep(700);
  ok(await page.evaluate(() => window.__upd.build) === '2026-01-02·bbbbbbbb', 'идёт партия — не перезагрузилось');
  ok(await page.evaluate(() => $('#toast').hidden && !document.getElementById('updbar')), 'идёт партия — никаких сообщений об обновлении');
  ok(await page.evaluate(async () => (await (await caches.open('pan-v1')).match('./')).text().then((s) => s.includes('content="2026-01-03·cccccccc"'))), 'новая сборка лежит в офлайн-копии — включится при следующем запуске');
  await page.evaluate(() => { App.ctrl.leave(); showMenu(); });
  await until(page, () => window.__upd && window.__upd.build === '2026-01-03·cccccccc', null, 6000);
  ok(await page.evaluate(() => window.__upd.build) === '2026-01-03·cccccccc', 'вышли в меню — включилась сама');
  ok(await until(page, () => App.screen === 'game' && App.view.me.board.length === 1), 'партия на месте');
  // без интернета
  await page.evaluate(() => navigator.serviceWorker.ready);
  await sleep(500);
  ok(await page.evaluate(async () => !!(await caches.match('vendor-jsqr.js')) && !!(await caches.match('./'))), 'страница и QR-библиотеки сохранены на устройстве');
  await ctx.setOffline(true);
  await page.reload();
  ok(await until(page, () => App.screen === 'game'), 'без интернета открывается, партия на месте');
  await page.evaluate(() => showMenu());
  await page.click('#mNew'); await page.click('#ngGo');
  await page.click('#cfYes'); // «Начать заново?» — прежняя партия пропадёт
  ok(await until(page, () => App.screen === 'heroes'), 'без интернета — новая партия с ботами');
  await ctx.setOffline(false);
  ok(!errs.length, `без ошибок JS ${errs.join('; ')}`);
  await ctx.close();
}

// ───────── заставка: в автотестах (navigator.webdriver) её нет, пока в адресе нет ?splash= ─────────
async function openSplash(w, h, q, extra) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true }, extra || {}));
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/i.test(m.text())) errs.push('console: ' + m.text()); });
  await page.goto(url + q);
  return { ctx, page, errs };
}
// кадр заставки в момент t (мс): все анимации на паузе
const splashAt = (page, t) => page.evaluate((t) => {
  document.getAnimations().forEach((a) => { try { a.pause(); a.currentTime = t; } catch (e) { /* */ } });
  const el = document.getElementById('splash');
  if (el) el.classList.add('ready');
  document.getAnimations().forEach((a) => { if (a.transitionProperty) a.finish(); }); // «Коснитесь» — сразу в конечном виде
}, t);

async function splash() {
  console.log('Заставка:');
  // анимируются только transform и opacity (их ведёт видеокарта)
  const css = (SRC.match(/<div id="splash"[\s\S]*?<\/script>/) ? SRC.slice(SRC.indexOf('<style>', SRC.indexOf('<body')), SRC.indexOf('<div id="splash"')) : '');
  const bad = [];
  let nkf = 0;
  for (let i = css.indexOf('@keyframes'); i >= 0; i = css.indexOf('@keyframes', i + 1)) {
    let j = css.indexOf('{', i), depth = 0, k = j;
    for (; k < css.length; k++) { if (css[k] === '{') depth++; else if (css[k] === '}' && --depth === 0) break; }
    const name = css.slice(i + 10, j).trim();
    nkf++;
    for (const m of css.slice(j + 1, k).matchAll(/([a-z-]+)\s*:/g)) if (!/^(transform|opacity|animation-timing-function)$/.test(m[1])) bad.push(name + ': ' + m[1]);
  }
  ok(nkf > 15 && !bad.length, `в ${nkf} анимациях заставки — только transform и opacity ${bad.join(', ')}`);

  let r = await openSplash(393, 852, '');
  await r.page.waitForFunction(() => typeof App !== 'undefined' && App.screen);
  ok(await r.page.evaluate(() => !document.getElementById('splash') && window.__SPLASH.skip === 'auto' && !window.__SPLASH.on), 'в автотестах без ?splash= — заставки нет (прежние проверки не ждут)');
  await r.ctx.close();
  r = await openSplash(393, 852, '?v=2026-01-01');
  await r.page.waitForFunction(() => typeof App !== 'undefined' && App.screen);
  ok(await r.page.evaluate(() => !document.getElementById('splash') && window.__SPLASH.skip === 'upd'), 'перезагрузка от автообновления (?v=) — без заставки');
  await r.ctx.close();

  // тронный зал на разных экранах: пока загораются витражи (3 с) и готовая сцена (9 с)
  const SIZES = QUICK ? [[393, 852], [852, 393]] : [[393, 852], [360, 640], [852, 393], [667, 375], [744, 1133], [834, 1194], [1194, 834], [1512, 900]];
  const res = await Promise.all(SIZES.map(async ([w, h]) => {
    const { ctx, page, errs } = await openSplash(w, h, '?splash=30000');
    await sleep(250);
    await splashAt(page, 3000);
    const mid = await page.evaluate(() => {
      const pt = [...document.querySelectorAll('#splash .z-pt')].map((e) => +getComputedStyle(e).opacity);
      return { n: pt.length, first: pt[0], last: pt[pt.length - 1] };
    });
    if (w === 393 && h === 852) await shot(page, 'splash-mid-393x852');
    await splashAt(page, 9000); // размеры — в конечном виде (название и «Коснитесь» появляются со сдвигом)
    const v = await page.evaluate(() => {
      const el = document.getElementById('splash'), de = document.documentElement, S = window.__SPLASH;
      const r = (s) => el.querySelector(s).getBoundingClientRect();
      const rgb = (c) => { const d = document.createElement('i'); d.style.color = c; document.body.appendChild(d); const x = getComputedStyle(d).color; d.remove(); return x; };
      const meta = document.querySelector('meta[name="theme-color"]');
      const h1 = r('.z-h1'), tap = r('.spl-tap'), cap = r('.z-cap'), bar = r('.spl-bar'), crown = r('.z-cr svg, .z-cr');
      const caps = [...el.querySelectorAll('.z-cap span')];
      return {
        on: S.on && S.scene === 1,
        noX: de.scrollWidth <= innerWidth + 1 && document.body.scrollWidth <= innerWidth + 1,
        bottom: el.getBoundingClientRect().bottom >= innerHeight && getComputedStyle(de).backgroundColor === rgb(meta.content),
        fits: h1.top > innerHeight * 0.5 && h1.left >= 0 && h1.right <= innerWidth && cap.top >= h1.bottom - 8 && tap.top >= cap.bottom - 7 && tap.bottom <= innerHeight + 2 && bar.top >= cap.bottom - 1 && bar.bottom <= innerHeight,
        text: caps.length === 4 && caps.every((s) => s.scrollWidth <= innerWidth),
        crown: Math.abs(crown.left + crown.width / 2 - innerWidth / 2) < 6 && crown.bottom < h1.top + 10,
      };
    });
    v.pet = mid.n === 10 && mid.first > 0.9 && mid.last < 0.1;
    if ([393, 1194].includes(w) || (w === 852 && h === 393)) { await sleep(150); await shot(page, `splash-${w}x${h}`); }
    await ctx.close();
    return [`${w}×${h}`, v, errs];
  }));
  const badAt = (key) => res.filter((x) => !x[1][key]).map((x) => x[0]).join(', ');
  ok(res.every((x) => x[1].on), `заставка показана ${badAt('on')}`);
  ok(res.every((x) => x[1].pet), `десять витражей загораются по очереди ${badAt('pet')}`);
  ok(res.every((x) => x[1].noX), `нет прокрутки вбок ${badAt('noX')}`);
  ok(res.every((x) => x[1].bottom), `фон до самого низа экрана, цвет строки состояния — как у сцены ${badAt('bottom')}`);
  ok(res.every((x) => x[1].fits && x[1].text), `название, подписи, полоса и «Коснитесь» на экране, не наезжают ${badAt('fits')} ${badAt('text')}`);
  ok(res.every((x) => x[1].crown), `корона легла на престол, над названием ${badAt('crown')}`);
  ok(res.every((x) => !x[2].length), `без ошибок JS ${res.map((x) => x[2].join('; ')).join('')}`);

  // касание: пока не загружено — ничего; загрузилось — сразу игра, даже посреди сцены; касание не проваливается в меню под заставкой
  const ctx0 = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true });
  let page = await ctx0.newPage(), errs = [];
  r = { ctx: ctx0 };
  page.on('pageerror', (e) => errs.push(String(e)));
  // «загрузку» держим сами: игра готова, а рисунки — когда скажем
  await page.addInitScript(() => {
    let S; const gate = new Promise((ok) => { window.__openGate = ok; });
    Object.defineProperty(window, '__SPLASH', { configurable: true, get: () => S, set: (v) => { S = v; let f; Object.defineProperty(S, 'load', { configurable: true, get: () => f && ((p) => f(Promise.all([p, gate]))), set: (g) => { f = g; } }); } });
  });
  await page.goto(url + '?splash=20000');
  await page.waitForFunction(() => typeof App !== 'undefined' && App.screen === 'menu');
  await sleep(300);
  const box = await page.evaluate(() => { const b = document.getElementById('mNew').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.mouse.click(box.x, box.y);
  await sleep(300);
  ok(await page.evaluate(() => window.__SPLASH.on && !document.getElementById('splash').classList.contains('ready')), 'не загружено: касание ничего не делает');
  ok(await page.evaluate(() => window.__SPLASH.booted) && await page.isVisible('.spl-bar') && !(await page.isVisible('.spl-tap')), 'не загружено: полоса есть, «Коснитесь» нет');
  await page.evaluate(() => window.__openGate());
  ok(await until(page, () => document.getElementById('splash').classList.contains('ready'), null, 9000), 'загрузилось — сразу «Коснитесь, чтобы начать»');
  ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#splash .z-cap span')]; return window.__SPLASH.on && c.length === 4 && c.every((e) => getComputedStyle(e).visibility === 'visible'); }), 'сцена идёт дальше, её подписи остаются');
  ok(await page.isVisible('.spl-tap'), 'надпись видна');
  await page.mouse.click(box.x, box.y);
  ok(await page.evaluate(() => !window.__SPLASH.on && !document.documentElement.classList.contains('spl-on')), 'касание — заставка уходит сразу');
  ok(await until(page, () => !document.getElementById('splash'), null, 2000), 'через долю секунды заставки нет в странице');
  ok(await page.evaluate(() => App.screen === 'menu' && !document.getElementById('ngGo')), 'касание не нажало кнопку меню под заставкой');
  ok(await page.evaluate(() => document.querySelector('meta[name="theme-color"]').content !== '#0B0713'), 'цвет строки состояния вернулся к игре');
  ok(!errs.length, `без ошибок JS ${errs.join('; ')}`);
  await r.ctx.close();

  // без касания — уходит сама (короткая заставка для проверки)
  r = await openSplash(852, 393, '?splash=2500');
  ({ page, errs } = r);
  ok(await page.evaluate(() => window.__SPLASH.on), 'короткая заставка показана');
  ok(await until(page, () => !document.getElementById('splash') && typeof App !== 'undefined' && App.screen === 'menu', null, 14000), 'без касания — сама уходит в игру');
  ok(!errs.length, `без ошибок JS ${errs.join('; ')}`);
  await r.ctx.close();

  // «Уменьшение движения» — без анимаций, сцена сразу готовая: витражи горят, корона на престоле, название на месте
  r = await openSplash(393, 852, '?splash=30000', { reducedMotion: 'reduce' });
  ({ page, errs } = r);
  await sleep(300);
  const rm = await page.evaluate(() => {
    const el = document.getElementById('splash');
    const anims = document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#splash'));
    return { n: anims.length, pet: [...el.querySelectorAll('.z-pt')].every((e) => getComputedStyle(e).opacity === '1'), h1: [...el.querySelectorAll('.z-h1 span')].every((e) => getComputedStyle(e).opacity === '1'),
      caps: [...el.querySelectorAll('.z-cap span')].filter((e) => getComputedStyle(e).opacity !== '0').length };
  });
  ok(rm.n === 0 && rm.pet && rm.h1 && rm.caps <= 1, `«Уменьшение движения» — без анимаций, готовая сцена (${JSON.stringify(rm)})`);
  await shot(page, 'splash-reduced');
  ok(!errs.length, `без ошибок JS ${errs.join('; ')}`);
  await r.ctx.close();
}

// Полировка (версия 35): поворот телефона посреди боя, здоровье без минуса, выбывшие в полосе соперников, перечень фракций,
// кнопка улучшения, выбор героя без прокрутки, подсказки мимо кнопок, закреплённые кнопки окон, итоги, докачка офлайн-копии.
// Против прежней страницы: PAGE=путь/к/index.html node tools/check.js only=polish
async function polish() {
  console.log('Полировка:');
  const start = async (w, h, extra) => {
    const r = await open(w, h, 'light', extra);
    // герой всегда один: силы некоторых меняют исход боя (Лукреция не даёт погибнуть)
    await r.page.evaluate(() => { startSolo(); App.ctrl.G.players[0].heroOpts[0] = 'athena'; App.ctrl.act({ t: 'hero', id: 'athena', pw: 0 }); });
    await until(r.page, () => App.screen === 'game');
    return r;
  };
  const part = (name, fn) => fn().catch((e) => ok(false, `${name}: ${String(e).split('\n')[0]}`));

  // А. поворот посреди боя: карты и кнопки на экране, карты не мельче, чем если бы бой начался уже так
  const rot = (name, w, h) => part('поворот ' + name, async () => {
    const { ctx, page, errs } = await start(w, h);
    await page.evaluate(() => {
      const G = App.ctrl.G; SET.speed = 1; G.players[0].disc = null; G.players[0].discQ = [];
      for (const Q of G.players) Q.board = ['dd_icegolem', 'dw_miner', 'dw_brewer', 'ne_carto', 'dd_spelldrake', 'iw_hound', 'nv_berserk'].map((id) => { const m = mkMinion(G, id, 0); m.hp += 90; return m; });
      closeSheet(); App.ctrl.act({ t: 'ready' });
    });
    await until(page, () => App.screen === 'fight', null, 20000);
    const state = () => page.evaluate(() => {
      const c = [...document.querySelectorAll('#fight .card')].map((e) => e.getBoundingClientRect());
      return { n: c.length, out: c.filter((b) => b.right > innerWidth + 1 || b.left < -1 || b.bottom > innerHeight + 1 || b.top < -1).length, cw: Math.round(document.querySelector('#fight .card').offsetWidth),
        btn: ['#fSpeed', '#fSkip'].every((s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.right <= innerWidth && b.bottom <= innerHeight && b.left >= 0 && b.top >= 0 && b.width > 43; }) };
    });
    for (const [a, b] of [[h, w], [w, h]]) {
      await page.setViewportSize({ width: a, height: b });
      const fits = await until(page, () => ![...document.querySelectorAll('#fight .card')].some((c) => { const r = c.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1; }), null, 4000);
      await sleep(500); // вход экрана (сдвиг на 14 px) закончился
      const s = await state();
      // эталон — та же раскладка с нуля: классы как у нового боя
      const want = await page.evaluate(() => { const p = innerWidth < innerHeight; return document.querySelector('#fight').className.includes('two') === p; });
      ok(fits && s.btn && want && s.n === 14 && s.cw >= 58, `${name}: повернули на ${a}×${b} — все карты и кнопки на экране (карта ${s.cw} px, за краем ${s.out}, карт ${s.n}, кнопки ${s.btn ? 'на месте' : 'за краем'}, раскладка ${want ? 'новая' : 'прежняя'})`);
    }
    await shot(page, 'polish-rot-' + name);
    ok(!errs.length, `${name}: без ошибок JS ${errs.join('; ')}`);
    await ctx.close();
  });

  // Б. здоровье в бою не уходит в минус: ни у существ, ни у героя
  const minus = () => part('здоровье', async () => {
    const { ctx, page, errs } = await start(852, 393);
    await page.evaluate(() => {
      const G = App.ctrl.G, P = G.players[0]; SET.speed = 3; P.disc = null; P.discQ = []; P.hp = 1; P.armor = 0;
      P.board = ['dw_miner', 'dw_brewer', 'ne_carto'].map((id) => { const m = mkMinion(G, id, 0); m.hp = 1; return m; });
      for (const Q of G.players.slice(1)) Q.board = ['dw_miner', 'dw_brewer', 'mg_client', 'ne_carto'].map((id) => { const m = mkMinion(G, id, 0); m.atk += 40; m.hp += 40; return m; });
      window.__neg = []; // каждое изменение чисел на экране
      new MutationObserver(() => { for (const e of document.querySelectorAll('#fight .st.hp, #hpMe, #hpOpp')) if (/^[-−]/.test(e.textContent)) window.__neg.push((e.id || 'существо') + ' ' + e.textContent); }).observe(document.body, { childList: true, subtree: true, characterData: true });
      closeSheet(); App.ctrl.act({ t: 'ready' });
    });
    await until(page, () => !!document.querySelector('#fNext'), null, 40000);
    const r = await page.evaluate(() => ({ neg: [...new Set(window.__neg)], me: document.querySelector('#hpMe').textContent, real: App.view.me.hp, low: App.view.fight.log.filter((e) => e.hp < 0).length }));
    ok(!r.neg.length && r.me === '0' && r.real < 0 && r.low > 0, `здоровье на экране не меньше нуля (герой ${r.me}, в партии ${r.real}; ударов в минус ${r.low}) ${r.neg.slice(0, 5).join(', ')}`);
    // место считается по прежним правилам, итоги — с портретом и последним столом
    await page.evaluate(() => document.querySelector('#fNext').click());
    await until(page, () => App.screen === 'end');
    await sleep(1800);
    const e = await page.evaluate(() => ({ port: !!document.querySelector('.place .hp-port img'), cards: document.querySelectorAll('.ecards .card').length, crown: !!document.querySelector('.pcrown'), place: App.view.me.place }));
    ok(e.port && e.cards === 3 && !e.crown && e.place > 1, `итоги: портрет героя, последний стол, без короны (${JSON.stringify(e)})`);
    await shot(page, 'polish-end');
    await layout(page, 'итоги');
    await page.evaluate(() => { const G = App.ctrl.G; for (const p of G.players) { p.place = p.pid + 1; p.alive = !p.pid; } G.phase = 'over'; showEnd(App.ctrl.view()); });
    ok(await page.evaluate(() => !!document.querySelector('.pcrown') && /Победа/.test(document.querySelector('.place').textContent)), 'итоги: за победу — корона');
    ok(!errs.length, `здоровье и итоги: без ошибок JS ${errs.join('; ')}`);
    await ctx.close();
  });

  // В. телефон стоя: у выбывших подписи не налезают ни друг на друга, ни на соседей. Кнопка улучшения: уровень и цена — порознь
  const strip = () => part('полоса соперников', async () => {
    const { ctx, page, errs } = await start(393, 852);
    const r = await page.evaluate(() => {
      const G = App.ctrl.G; G.players.slice(4).forEach((p, i) => { p.alive = false; p.hp = -4; p.place = 5 + i; }); App.update(); closeSheet();
      const bad = [], box = (e) => e.getBoundingClientRect();
      for (const l of document.querySelectorAll('#lb .lbi')) {
        const t = [...l.querySelectorAll('.lbh, .lbt')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
        if (t.some((b) => b.left < box(l).left - 0.5 || b.right > box(l).right + 0.5) || (t[1] && t[0].right > t[1].left && t[0].bottom > t[1].top + 2)) bad.push(l.textContent);
      }
      return { bad, dead: document.querySelectorAll('#lb .lbi.dead').length };
    });
    ok(!r.bad.length && r.dead === 4, `iPhone стоя: подписи выбывших не налезают ${r.bad.join(', ')}`);
    await shot(page, 'polish-strip');
    const lv = [];
    for (let t = 1; t <= 7; t++) lv.push(await page.evaluate((x) => { const G = App.ctrl.G, P = G.players[0]; P.tier = x; P.t7 = 1; P.upCost = 12; P.gold = 12; App.update(); closeSheet(); const b = document.querySelector('#bUp'), n = b.querySelector('.tnum').textContent, c = b.querySelector('.cost'); const bar = [...document.querySelectorAll('#game .bar .tb')].every((e) => { const q = e.getBoundingClientRect(); return q.right <= innerWidth && q.left >= 0; }); return n.startsWith('★' + x) && (x === App.view.me.upMax ? !c : (n.includes('→' + (x + 1)) || innerWidth <= 600) && !!c && parseFloat(getComputedStyle(c).borderLeftWidth) > 0) && bar ? '' : x + ': ' + b.textContent; }, t));
    ok(lv.every((x) => !x), `кнопка улучшения: уровни 1–7, цена 12 — отдельно от уровня ${lv.filter(Boolean).join('; ')}`);
    ok(!errs.length, `полоса соперников: без ошибок JS ${errs.join('; ')}`);
    await ctx.close();
  });

  // строка кнопок на телефоне боком: вырез, модуль, запас золота, цена 12 — ничего не обрезано
  const bar = (w, h, pad, mods) => part('строка кнопок', async () => {
    const { ctx, page } = await start(w, h);
    if (pad) await page.addStyleTag({ content: `.game{padding-left:${pad}px!important;padding-right:${pad}px!important}` });
    await page.evaluate((mods) => { const G = App.ctrl.G, P = G.players[0]; G.round = 12; P.tier = 5; P.upCost = 12; P.gold = 12; P.maxGold = 10; P.armor = 12; P.pw = 0; P.hero = (HERO_LIST.find((h) => h.power.cost) || {}).id; if (mods) { G.mods = { q: true, b: true, o: false, r: false }; } App.update(); closeSheet(); }, mods);
    ok(await page.evaluate(() => Math.abs(document.querySelector('#bGo').getBoundingClientRect().top - document.querySelector('#bMenu').getBoundingClientRect().top) < 8), `${w}×${h}${mods ? ' с модулем' : ''}: «В бой» — в первой строке`);
    await tableFits(page, `${w}×${h}${pad ? ' с вырезом' : ''}${mods ? ' с модулем' : ''}, строка кнопок`);
    await shot(page, `polish-bar-${w}${pad ? '-notch' : ''}${mods ? '-mods' : ''}`);
    await ctx.close();
  });

  // Г. «О приложении» называет все фракции; номер версии — целое число
  const about = () => part('о приложении', async () => {
    const { ctx, page } = await open(393, 852);
    const r = await page.evaluate(() => {
      const menu = document.querySelector('#ver').textContent;
      showSettings(showMenu);
      const t = [...document.querySelectorAll('.panel')].pop().textContent.toLowerCase();
      const by = { gr: 'рыцар', no: 'северян', eg: 'орден', sl: 'эльф', jp: 'нежит', az: 'ведьм', ce: 'маг', cn: 'гном', me: 'гильди', pe: 'дракон', in: 'оборотн', po: 'пират', gb: 'гоблин', rb: 'разбойник', gi: 'великан', va: 'вампир', zo: 'зодчи', na: 'наездник', bu: 'бури', og: 'огнепоклонник' };
      return { menu, lost: TRIBE_IDS.filter((x) => !by[x] || !t.includes(by[x])), rows: [...document.querySelectorAll('.seg')].filter((s) => { const y = [...s.children].map((b) => Math.round(b.getBoundingClientRect().top)), n = {}; y.forEach((v) => { n[v] = (n[v] || 0) + 1; }); return new Set(Object.values(n)).size > 1; }).length };
    });
    ok(!r.lost.length, `«О приложении»: названы все 20 фракций ${r.lost.join(', ')}`);
    ok(!/тринадцат|шестнадцат/i.test(SRC + fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8')), 'прежнего числа фракций нигде не осталось: ни на заставке, ни в описании приложения');
    ok(/^Версия \d+$/.test(r.menu), `в меню — номер версии (${r.menu})`);
    ok(!r.rows, 'iPhone стоя: переключатели — ровными строками');
    await page.evaluate(() => showCatalog(showMenu, 'rel'));
    ok(await page.evaluate(() => { const s = document.querySelector('#catSeg'), c = s.querySelector('[aria-pressed="true"]').getBoundingClientRect(), b = s.getBoundingClientRect(); return b.height < 60 && c.left >= b.left - 1 && c.right <= b.right + 1; }), 'справочник: вкладки — лентой, выбранная видна');
    await ctx.close();
  });

  // выбор героя: боком — все трое на экране без прокрутки, у любых героев; фракции — по нажатию подробно
  const heroes = (w, h) => part('герои', async () => {
    const { ctx, page } = await open(w, h);
    await page.evaluate(() => startSolo());
    const r = await page.evaluate(() => { const P = App.ctrl.G.players[0], bad = []; for (let i = 0; i < HERO_LIST.length; i += 3) { P.heroOpts = HERO_LIST.slice(i, i + 3).map((x) => x.id); App.update(); if (Math.max(...[...document.querySelectorAll('.hcard')].map((e) => e.getBoundingClientRect().bottom)) > innerHeight) bad.push(P.heroOpts.join('+')); } return bad; });
    ok(!r.length, `${w}×${h}: три героя видны без прокрутки ${r.join(', ')}`);
    await page.click('.ptribes');
    ok(await page.evaluate(() => !document.querySelector('#sheet').hidden && document.querySelectorAll('#sheet .ptrow').length === 6), `${w}×${h}: о фракциях — по нажатию`);
    await ctx.close();
  });

  // подсказки: шире, не на кнопках и золоте; уходят, когда открылось окно. Кнопки длинных окон закреплены внизу
  const tips = (w, h) => part('подсказки', async () => {
    const { ctx, page } = await start(w, h);
    const hit = () => page.evaluate(() => { const t = document.querySelector('#toast').getBoundingClientRect(); return [...document.querySelectorAll('#game .bar .tb, #lb .lbi')].filter((e) => { const b = e.getBoundingClientRect(); return b.right > t.left && b.left < t.right && b.bottom > t.top && b.top < t.bottom; }).map((e) => e.id || e.className).concat(t.left < 0 || t.right > innerWidth ? ['край'] : []); });
    await page.evaluate(() => { closeSheet(); toast('Окно свёрнуто. Вернуться — кнопка «К выбору» справа вверху', 9000); });
    await sleep(600);
    const bad = await hit();
    ok(!bad.length, `${w}×${h}: подсказка не закрывает кнопки и золото ${bad.join(', ')}`);
    await page.evaluate(() => openSheet('<h2>Окно</h2>'));
    ok(await page.evaluate(() => document.querySelector('#toast').hidden), `${w}×${h}: открылось окно — подсказка ушла`);
    await page.evaluate(() => { closeSheet(); App.ctrl.leave(); showMenu(); });
    for (const [name, sel] of [['newGameSheet', '#ngGo'], ['ratedSheet', '#rgGo']]) {
      await page.evaluate((n) => { closeSheet(); (n === 'ratedSheet' ? ratedSheet : newGameSheet)(); }, name);
      await sleep(550);
      const top = await page.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(), S = document.querySelector('#sheet'); const a = b.bottom <= innerHeight && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2).closest(s); S.scrollTop = 9999; const l = [...S.querySelectorAll('.modtg button')].pop().getBoundingClientRect(), c = document.querySelector(s).getBoundingClientRect(); return { top: !!a, end: l.bottom <= c.top + 1 }; }, sel);
      ok(top.top && top.end, `${w}×${h}: ${name === 'ratedSheet' ? '«Рейтинговая партия»' : '«Новая партия»'} — кнопки видны сразу, последний переключатель не закрыт`);
    }
    await ctx.close();
  });

  // офлайн-копия: файл пропал с устройства — при следующем открытии докачивается сам, страница та же
  const repair = () => part('офлайн-копия', async () => {
    const { ctx, page } = await open(852, 393);
    await until(page, () => navigator.serviceWorker.controller, null, 10000);
    const lost = await page.evaluate(async () => { const c = await caches.open('pan-v1'); await c.delete('vendor-qr.js'); await c.delete('icon-192.png'); return !(await c.match('vendor-qr.js')); });
    await page.reload();
    const back = await page.waitForFunction(async () => { const c = await caches.open('pan-v1'); return !!(await c.match('vendor-qr.js')) && !!(await c.match('icon-192.png')) && !!(await c.match('./')); }, null, { timeout: 8000, polling: 300 }).then(() => true, () => false);
    ok(lost && back, 'офлайн-копия: пропавшие файлы докачались при следующем открытии');
    await ctx.close();
  });

  // «Уменьшение движения»: итоги — сразу готовые, без анимаций
  const calm = () => part('без движения', async () => {
    const { ctx, page } = await start(393, 852, { reducedMotion: 'reduce' });
    const n = await page.evaluate(() => { const G = App.ctrl.G; for (const p of G.players) { p.place = p.pid + 1; p.alive = !p.pid; } G.phase = 'over'; App.endSnd = null; showEnd(App.ctrl.view()); return document.getAnimations().filter((a) => a.effect.target && a.effect.target.closest && a.effect.target.closest('.place, .elast, .standings')).length; });
    ok(n === 0, `«Уменьшение движения»: итоги без анимаций (${n})`);
    await ctx.close();
  });

  // подготовка рисунков: вне заставки ни один рисунок не рисуется целиком (это рывок до 0,1 с), только полосами
  const strips = () => part('рисунки полосами', async () => {
    const { ctx, page } = await open(834, 1194);
    await page.addInitScript(() => {
      window.__whole = 0; window.__done = 0;
      const n = new WeakMap(), gi = CanvasRenderingContext2D.prototype.getImageData, tb = HTMLCanvasElement.prototype.toBlob;
      CanvasRenderingContext2D.prototype.getImageData = function (...a) { n.set(this.canvas, (n.get(this.canvas) || 0) + 1); return gi.apply(this, a); };
      HTMLCanvasElement.prototype.toBlob = function (...a) { if (this.width === 264 && this.height === 264) { window.__done++; if ((n.get(this) || 0) < 8) window.__whole++; } return tb.apply(this, a); };
    });
    await page.reload();
    await until(page, () => window.__done >= 4, null, 15000);
    const r = await page.evaluate(() => [window.__done, window.__whole]);
    ok(r[0] >= 4 && !r[1], `в меню рисунки готовятся полосами: готово ${r[0]}, целиком ${r[1]}`);
    await ctx.close();
  });

  await Promise.all([rot('iphone15-land', 852, 393), rot('iphone15', 393, 852), rot('ipad', 834, 1194)]);
  await Promise.all([minus(), strip(), about(), strips()]);
  await Promise.all([bar(667, 375), bar(852, 393), bar(852, 393, 59), bar(852, 393, 59, true), bar(667, 375, 0, true), bar(393, 852, 0, true)]);
  // планшет: ни у одного героя подписи не вылезают из карточки
  const wide = (w, h) => part('герои на планшете', async () => {
    const { ctx, page } = await open(w, h);
    const bad = await page.evaluate(async () => {
      const out = [], ids = HERO_LIST.map((x) => x.id), sets = [];
      for (let i = 0; i < ids.length; i += 3) { const o = ids.slice(i, i + 3); while (o.length < 3) o.push(ids[o.length]); sets.push(o); }
      // самые широкие вместе: по самому длинному слову в имени, подписи и силах — все тройки из десяти первых; и пример, где страница ездила вбок
      const g = document.createElement('canvas').getContext('2d'); g.font = '16px sans-serif';
      const wd = (h) => Math.max(...JSON.stringify(h).replace(/[^А-Яа-яЁё-]+/g, ' ').split(/\s+/).map((x) => g.measureText(x).width));
      const top = HERO_LIST.slice().sort((a, b) => wd(b) - wd(a)).slice(0, 10).map((x) => x.id).concat('gretta', 'frederika', 'maui', 'hercules').filter((x, i, a) => HERO[x] && a.indexOf(x) === i);
      for (let a = 0; a < top.length; a++) for (let b = a + 1; b < top.length; b++) for (let c = b + 1; c < top.length; c++) sets.push([top[a], top[b], top[c]]);
      if (HERO.ranulf && HERO.thoth && HERO.maui) sets.push(['ranulf', 'thoth', 'maui']);
      for (const o of sets) {
        store.del('solo'); startSolo(); App.ctrl.G.players[0].heroOpts = o; showHeroPick(App.ctrl.view());
        await new Promise((r) => requestAnimationFrame(r));
        for (const c of document.querySelectorAll('.hcard')) if (c.scrollWidth > c.clientWidth + 1) out.push(c.querySelector('h3').textContent + ' ' + (c.scrollWidth - c.clientWidth));
        if (document.documentElement.scrollWidth > innerWidth) out.push('страница ' + document.documentElement.scrollWidth);
      }
      return out;
    });
    ok(!bad.length, `${w}×${h}, выбор героя: подписи всех героев — внутри карточек, страница не ездит вбок ${[...new Set(bad)].slice(0, 8).join(', ')}`);
    await ctx.close();
  });
  await Promise.all([heroes(852, 393), heroes(667, 375), wide(744, 1133), wide(834, 1194), wide(1133, 744), calm()]);
  await Promise.all([tips(393, 852), tips(852, 393), tips(667, 375)]);
  await repair();
}

// Единый вид (версия 36): под каждым экраном — деревянный стол, текст читается в обеих темах (контраст не ниже 4,5; крупный — 3)
// «Версия 38»: Громадины и Кровь на столе, Засада в бою, гость, рост героя
async function blood() {
  console.log('Кровь, Засада, гость, рост героя:');
  const one = async (w, h, scheme) => {
    const { ctx, page, errs } = await open(w, h, scheme);
    const L = `${w}×${h}`, name = `blood-${w}x${h}`;
    await page.evaluate(() => showMenu());
    await page.click('#mNew');
    await page.click('#ngModsSet button[data-s="own"]');
    for (const k of ['h', 'g']) await page.click(`#ngMods button[data-k="${k}"]`);
    ok(await page.evaluate(() => document.querySelectorAll('#ngMods button').length === 6 && !/Места боя/.test(document.querySelector('#sheet').textContent)), `${L}: переключателей шесть, мест боя нет`);
    await layout(page, `${L}: новая партия, шесть переключателей`);
    await shot(page, name + '-new');
    // партия с нужными фракциями: витрина с Кровью, Засада в руке
    await page.evaluate(() => {
      closeSheet();
      const G = newGame({ seed: 77, players: [{ name: 'Вы', bot: 0 }].concat(BOT_NAMES.slice(0, 7).map((name) => ({ name, bot: 2 }))), tribes: ['rb', 'va', 'no', 'cn', 'pe'], mods: modsOpt() });
      G.players[0].heroOpts[0] = 'marika';
      act(G, 0, { t: 'hero', id: 'marika', pw: 0 });
      const P = G.players[0];
      for (const m of P.shop) poolReturn(G, m);
      G.round = 5; P.tier = 5; P.gold = 9; P.hp = 25; P.choice = null;
      P.board = ['dw_miner', 'rb_purse', 'dd_wraith', 'va_count', 'rb_dog'].map((id) => mkMinion(G, id, 0));
      P.hand = ['rb_archer', 'va_queen', 'rb_cutthroat'].map((id) => mkMinion(G, id, 0));
      P.shop = ['va_ancient', 'va_knight', 'va_bat', 'nv_maid', 'rb_king'].map((id) => mkMinion(G, id, 0));
      App.ctrl = soloCtrl(G); App.ctrl.save(); App.update();
    });
    await sleep(2600);
    await page.evaluate(() => closeSheet());
    await tableFits(page, `${L}: стол и рука`);
    await layout(page, `${L}: стол и рука`);
    await shot(page, name + '-table');
    const t = await page.evaluate(() => {
      const cost = document.querySelector('#zShop .card[data-id="va_ancient"] .scost');
      return { cost: cost && cost.textContent.trim(), blood: String(CARD.va_ancient.blood) };
    });
    ok(t.cost && t.cost.startsWith(t.blood), `${L}: на карте — цена Кровью (${t.cost})`);
    // покупка за здоровье
    const hp = await page.evaluate(() => { const P = App.ctrl.G.players[0], u = P.shop.find((x) => x.id === 'va_ancient').u; cardTap('shop', u); return [P.hp, P.gold]; });
    // окно выезжает снизу — ждём, пока встанет на место
    ok(await until(page, () => { const s = document.querySelector('#sheet'), q = document.querySelector('#aBuy'), b = q && q.getBoundingClientRect(); return !!s && !!b && b.bottom <= innerHeight + 1 && b.top >= 0; }, null, 4000), `${L}: «Купить» видно без прокрутки`);
    await layout(page, `${L}: окно вампира`);
    await shot(page, name + '-blood');
    await page.click('#aBuy');
    ok(await page.evaluate(([h, g]) => { const P = App.ctrl.G.players[0]; return P.hp === h - CARD.va_ancient.blood && P.gold === g; }, hp), `${L}: заплатили здоровьем, золото цело`);
    // Засада: выйти первым
    await page.evaluate(() => { closeSheet(); cardTap('hand', App.ctrl.G.players[0].hand.find((x) => x.id === 'rb_cutthroat').u); });
    await sleep(300);
    const said = await page.evaluate(() => [...document.querySelectorAll('#sheet .kwx b')].map((b) => b.textContent));
    ok(new Set(said).size === said.length, `${L}: свойства в окне объяснены по одному разу (${said.join(', ')})`);
    await page.click('#aFirst');
    ok(await page.evaluate(() => App.ctrl.G.players[0].hand.find(isAmb).id === 'rb_cutthroat'), `${L}: «Выйти из Засады первым»`);
    // сводка: гость и рост героя, мест боя нет
    await page.evaluate(() => { closeSheet(); modsSheet(App.view); });
    await sleep(300);
    ok(await page.evaluate(() => { const s = document.querySelector('#sheet').textContent; return /Гость таверны/.test(s) && /Рост героя/.test(s) && !/Мест[оа] боя/.test(s); }), `${L}: сводка — гость и рост героя, мест боя нет`);
    await layout(page, `${L}: сводка`);
    await shot(page, name + '-mods');
    // гость и рост героя
    for (const k of ['guest', 'grow']) {
      await page.evaluate((kind) => { closeSheet(); const G = App.ctrl.G, P = G.players[0]; P.choice = null; if (kind === 'guest') { G.guest = 'smith'; offerGuest(G, P); } else offerGrow(G, P); App.discMin = false; App.sotWait = 0; App.update(); }, k);
      ok(await until(page, () => document.querySelectorAll('#sheet .chopt').length === 2, null, 3000), `${L}: ${k === 'guest' ? 'гость — два предложения' : 'рост героя — два улучшения'}`);
      await sleep(300);
      await layout(page, `${L}: ${k}`);
      await shot(page, name + '-' + k);
      await page.click('#sheet .chopt');
      await page.click('#chTake');
      ok(await page.evaluate(() => !App.ctrl.G.players[0].choice), `${L}: ${k} — выбор сделан`);
      await sleep(200);
    }
    ok(await page.evaluate(() => !!App.ctrl.G.players[0].grow), `${L}: герой вырос`);
    // бой: место и выход из Засады
    await page.evaluate(() => {
      closeSheet();
      const G = App.ctrl.G;
      for (const q of G.players) { q.choice = null; q.disc = null; q.discQ = []; q.board = ['dw_miner', 'rb_purse', 'rb_dog'].map((id) => mkMinion(G, id, 0)); q.hand = ['rb_archer', 'rb_lookout'].map((id) => mkMinion(G, id, 0)); }
      SET.speed = 3;
      App.update();
      App.ctrl.act({ t: 'ready' });
    });
    await until(page, () => App.screen === 'fight', null, 9000);
    ok(await page.evaluate(() => !('place' in App.view.fight) && /blob:/.test(document.documentElement.style.getPropertyValue('--arena'))), `${L}: у боя только арена, места с правилом нет`);
    ok(await until(page, () => [...document.querySelectorAll('#fight .frow .card')].some((c) => c.dataset.id === 'rb_archer' || c.dataset.id === 'rb_lookout'), null, 25000), `${L}: из Засады вышли на поле`);
    await shot(page, name + '-fight');
    await page.setViewportSize({ width: h, height: w });
    await sleep(500);
    ok(await page.evaluate(() => [...document.querySelectorAll('#fight .frow .card')].every((c) => { const b = c.getBoundingClientRect(); return b.left > -30 && b.right < innerWidth + 30; })), `${L}: поворот в бою — все на экране`);
    await shot(page, name + '-turn');
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => { const s = document.querySelector('#fSkip'); if (s) s.click(); });
    ok(await until(page, () => !!document.querySelector('#fNext'), null, 9000), `${L}: бой закончен`);
    ok(!errs.length, `${L}: без ошибок JS ${errs.join('; ')}`);
    await ctx.close();
  };
  await Promise.all([one(393, 852, 'light'), one(852, 393, 'dark'), one(667, 375, 'light')]);
}

// Десять фракций: готовые наборы правил, выбор героя по фракциям, Котёл и зелье, свитки, вещи и комплекты, бой в полнолуние, Кладбище, Вальгалла, кража, дыхание
async function mech() {
  console.log('Механики десяти фракций:');
  const one = async (w, h, scheme) => {
    const { ctx, page, errs } = await open(w, h, scheme);
    const L = `${w}×${h}`, name = `mech-${w}x${h}`;
    await page.evaluate(() => { delete SET.mset; SET.mods = {}; showMenu(); });
    await page.click('#mNew');
    // готовые наборы
    const sets = {};
    for (const k of ['none', 'all', 'rnd', 'own']) {
      await page.click(`#ngModsSet button[data-s="${k}"]`);
      sets[k] = await page.evaluate(() => { const m = modsOpt(); return [m ? MOD_KEYS.filter((x) => m[x]).length : 0, !document.querySelector('#ngMods').hidden]; });
    }
    ok(JSON.stringify(sets) === JSON.stringify({ none: [0, false], all: [6, false], rnd: [3, false], own: [0, true] }), `${L}: наборы правил — классика, всё, случайные три, свой ${JSON.stringify(sets)}`);
    await page.click('#ngMods button[data-k="q"]');
    ok(await page.evaluate(() => modsOpt().q && !modsOpt().b && /Подвиги/.test(document.querySelector('#ngModsSet [data-s="own"]').textContent)), `${L}: свой набор — выбранное видно в кнопке`);
    await page.click('#ngModsSet button[data-s="none"]');
    await sleep(250);
    await layout(page, `${L}: новая партия, наборы`);
    await shot(page, name + '-new');
    // выбор героя: двое из фракций партии, третий — полезен с любыми
    const heroes = await page.evaluate(() => {
      closeSheet();
      const bad = [];
      for (let s = 1; s < 60; s++) {
        const G = newGame({ seed: s, players: [{ name: 'Вы', bot: 0 }].concat(BOT_NAMES.slice(0, 7).map((name) => ({ name, bot: 2 }))) });
        const o = G.players[0].heroOpts, own = o.filter((id) => G.tribes.includes(HERO[id].tribe));
        if (o.length !== 3 || own.length < 2 || o.some((id) => HERO[id].needs && !G.tribes.includes(HERO[id].needs))) bad.push(s + ': ' + o.join());
      }
      return bad;
    });
    ok(!heroes.length, `${L}: двое из трёх героев — из фракций партии ${heroes.slice(0, 3).join('; ')}`);
    await page.evaluate(() => {
      const G = newGame({ seed: 91, players: [{ name: 'Вы', bot: 0 }].concat(BOT_NAMES.slice(0, 7).map((name) => ({ name, bot: 2 }))), tribes: ['in', 'az', 'jp', 'me', 'ce'] });
      G.players[0].heroOpts = ['lukan', 'jadwiga', 'severin'];
      App.ctrl = soloCtrl(G); App.update();
    });
    await sleep(500);
    await layout(page, `${L}: выбор героя`);
    await shot(page, name + '-heroes');
    await page.evaluate(() => {
      const G = App.ctrl.G, P = G.players[0];
      act(G, 0, { t: 'hero', id: 'severin', pw: 0 });
      G.round = 7; P.tier = 5; P.gold = 9; P.hp = 25; P.choice = null;
      P.board = ['az_xipe', 'dw_miner', 'nv_viking', 'va_bat', 'dd_hex', 'mg_fighter'].map((id) => mkMinion(G, id, 0));
      P.hand = [{ u: G.uid++, id: 'sc_fire', sp: 1 }, { u: G.uid++, id: 'it_sword', sp: 1 }, { u: G.uid++, id: 'it_mail', sp: 1 }, { u: G.uid++, id: 'it_banner', sp: 1 }, { u: G.uid++, id: 'it_sword', sp: 1 }];
      App.ctrl.save(); App.update();
    });
    await sleep(2600);
    await page.evaluate(() => closeSheet());
    await tableFits(page, `${L}: таверна с подписями`);
    await layout(page, `${L}: таверна с подписями`);
    await shot(page, name + '-table');
    const lbl = () => page.evaluate(() => [...document.querySelectorAll('.lbx')].map((e) => e.textContent.trim() + ':' + e.querySelectorAll('.tdp .on, .tdp i.on').length).join(' '));
    ok(await lbl() === 'Луна:1 Котёл:0 Кладбище 0:0', `${L}: подписи — Луна, Котёл, Кладбище (${await lbl()})`);
    await page.click('#bState');
    ok(await until(page, () => /Ваши запасы/.test(document.querySelector('#sheet').textContent) && /До полнолуния/.test(document.querySelector('#sheet').textContent), null, 2000), `${L}: нажатие на подписи — окно «Ваши запасы»`);
    await sleep(300); await layout(page, `${L}: окно запасов`); await shot(page, name + '-state');
    await page.evaluate(() => closeSheet());
    // обновление меняет и заклинание
    const sp = await page.evaluate(() => { const P = App.ctrl.G.players[0], seen = new Set(); let got = 0; for (let i = 0; i < 6; i++) { const u = P.shop.find((m) => m.sp).u; P.gold = 9; App.ctrl.act({ t: 'roll' }); const n = P.shop.find((m) => m.sp); if (n && n.u !== u) got++; if (n) seen.add(n.id); } P.gold = 9; return [got, seen.size]; });
    ok(sp[0] === 6 && sp[1] > 1, `${L}: новое заклинание при каждом обновлении (${sp.join(', ')})`);
    await sleep(700);
    // продать троих — в руке зелье; перетащить его на существо
    for (const id of ['dw_miner', 'nv_viking', 'va_bat']) { await page.evaluate((x) => App.ctrl.act({ t: 'sell', u: App.ctrl.G.players[0].board.find((m) => m.id === x).u }), id); await sleep(250); }
    const pt = await page.evaluate(() => { const P = App.ctrl.G.players[0], z = P.hand.find((x) => x.id === 'sp_potion'); return z ? { a: z.a, h: z.h, br: z.br, pot: P.pot.length } : null; });
    ok(pt && pt.br.length === 3 && pt.pot === 0 && await until(page, () => !!document.querySelector('#zHand .card[data-id="sp_potion"]'), null, 4000), `${L}: три жертвы — зелье в руке ${JSON.stringify(pt)}`);
    await until(page, () => !HOLD, null, 9000); await sleep(300); await shot(page, name + '-potion');
    const at = (z, id) => page.evaluate(([zz, i]) => { const c = document.querySelector(`#${zz} .card[data-id="${i}"]`); c.scrollIntoView({ inline: 'center', block: 'nearest' }); const b = c.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, [z, id]);
    const give = async (from, to, pic) => {
      await until(page, () => !HOLD, null, 9000); // карта ещё летит в руку — взять её рано
      const [x0, y0] = await at('zHand', from), [x1, y1] = await at('zBoard', to);
      await page.mouse.move(x0, y0); await page.mouse.down();
      await page.mouse.move(x0 + 5, y0 - 12, { steps: 3 }); await page.mouse.move(x1, y1, { steps: 10 });
      await sleep(120); const lit = await page.evaluate((i) => document.querySelector(`#zBoard .card[data-id="${i}"]`).classList.contains('sp-tgt'), to); if (pic) await shot(page, name + pic);
      await page.mouse.up(); await sleep(500); return lit;
    };
    const st = (id) => page.evaluate((id) => { const m = App.ctrl.G.players[0].board.find((x) => x.id === id); return { a: m.atk, h: m.hp, kw: Object.keys(m.kw).filter((k) => m.kw[k]), sc: (m.sc || []).length, eq: (m.eq || []).map((x) => x.id + (x.lv ? '+' : '')) }; }, id || 'mg_fighter');
    // бросили на чужого — не даётся, открывается выбор: только свои
    const alien = async (id, own) => { const l = await give(id, 'mg_fighter'), r = await page.evaluate((id) => ({ hand: App.ctrl.G.players[0].hand.some((x) => x.id === id), pick: [...document.querySelectorAll('#sheet .sp-pick .card')].map((c) => c.dataset.id).sort().join() }), id); await page.evaluate(() => closeSheet()); await sleep(350); return !l && r.hand && r.pick === own; };
    ok(await alien('sp_potion', 'az_xipe,dd_hex'), `${L}: чужому зелье не дать — предлагает только Ковен`);
    const s0 = await st('dd_hex'), lit = await give('sp_potion', 'dd_hex', '-drag'), s1 = await st('dd_hex');
    ok(lit && s1.a >= s0.a + pt.a && s1.h >= s0.h + pt.h && s1.kw.includes('regen') && !['stone', 'last', 'leech'].some((k) => s1.kw.includes(k)), `${L}: зелье перетащили — +${pt.a}/+${pt.h}, Регенерация и никаких чужих механик (${s1.kw.join()})`);
    await sleep(1200);
    // свиток и вещи: значки на карточке, два одинаковых меча — отличный, меч + кольчуга + знамя — комплект
    ok(await alien('sc_fire', 'dd_hex') && !(await st()).sc, `${L}: не Магу свиток не дать — предлагает только Мага`);
    await give('sc_fire', 'dd_hex'); await sleep(700);
    ok((await st('dd_hex')).sc === 1 && await page.evaluate(() => !!document.querySelector('#zBoard .card[data-id="dd_hex"] .scb')), `${L}: свиток у Мага, значок на карточке`);
    for (const x of ['it_sword', 'it_sword', 'it_mail', 'it_banner']) { await give(x, 'mg_fighter'); await sleep(500); }
    await until(page, () => !HOLD, null, 9000); const s2 = await st();
    ok(s2.eq.includes('it_sword+') && s2.eq.length === 3 && await page.evaluate(() => { const e = document.querySelector('#zBoard .card[data-id="mg_fighter"] .eqb'); return !!e && e.classList.contains('fine') && e.classList.contains('set'); }), `${L}: два меча — отличный, комплект собран (${s2.eq.join()})`);
    await tableFits(page, `${L}: значки на карточках`);
    await page.evaluate(() => cardTap('board', App.ctrl.G.players[0].board.find((m) => m.id === 'mg_fighter').u));
    await sleep(350);
    const win = await page.evaluate(() => { const t = document.querySelector('#sheet').textContent, k = [...document.querySelectorAll('#sheet .kwx b')].map((b) => b.textContent); return { t: /Рыцарский комплект/.test(t) && /отличн/.test(t), dup: k.length - new Set(k).size, steal: k.includes('Кража') }; });
    ok(win.t && !win.dup && !win.steal, `${L}: в окне — вещи и комплект; пояснения без повторов и лишних ${JSON.stringify(win)}`);
    await layout(page, `${L}: окно существа с вещами`); await shot(page, name + '-card');
    // бой в полнолуние: у обеих сторон — все новые механики
    await page.evaluate(() => {
      closeSheet();
      const G = App.ctrl.G, P = G.players[0]; G.round = 6;
      for (const q of G.players) {
        q.choice = null; q.disc = null; q.discQ = []; q.tier = 5; q.moon = 1; q.grave = ['ne_kraken', 'jp_raiju', 'pe_serpent'];
        q.board = ['iw_dire', 'nv_chief', 'jp_zashiki', 'va_fencer', 'pe_serpent', 'ce_hillgiant', 'dw_wall'].map((id) => mkMinion(G, id, 0));
        q.board[1].hp = 2; q.board[2].hp = 1; q.board[4].fed = 1; q.board[4].hp += 9; q.board[5].sc = ['sc_ice', 'sc_ward']; q.board[5].hp += 14; q.board[3].hp += 40;
        q.hand = [mkMinion(G, 'rb_archer', 0)];
        if (q !== P) { q.bot = 0; q.ready = true; q.board[3].atk = 2; } // соперники стол не меняют; равные Вампиры лечились бы до бесконечности
      }
      SET.speed = 3; App.update(); App.ctrl.act({ t: 'ready' });
    });
    ok(await until(page, () => App.screen === 'fight', null, 14000), `${L}: бой начался`);
    const kinds = await page.evaluate(() => { const o = {}; for (const e of App.view.fight.log) o[e.e] = (o[e.e] || 0) + 1; o.und = App.view.fight.log.filter((e) => e.e === 'sum' && e.m.und).length; o.lc = App.view.fight.log.filter((e) => e.e === 'heal' && e.lc).length; return o; });
    ok(['moon', 'beast', 'read', 'breath', 'steal', 'valh', 'rec', 'und', 'lc'].every((k) => kinds[k]), `${L}: в бою есть всё новое ${JSON.stringify(kinds)}`);
    const saw = { moon: 0, beast: 0, und: 0, over: [] };
    for (let i = 0; i < 110; i++) {
      const r = await page.evaluate(() => {
        if (App.screen !== 'fight') return null;
        const f = document.querySelector('#fight');
        return { moon: +f.classList.contains('moon'), beast: f.querySelectorAll('.card.beast').length, und: f.querySelectorAll('.card.und').length, arena: /blob:/.test(getComputedStyle(document.querySelector('#table')).backgroundImage), end: !!document.querySelector('#fNext') };
      });
      if (!r) break;
      for (const k of ['moon', 'beast', 'und']) saw[k] = Math.max(saw[k], r[k]);
      if (!r.arena) saw.over.push(i);
      if (i === 5 || i === 9) await shot(page, name + '-fight' + (i === 5 ? 1 : 2));
      if (i === 14) { await page.setViewportSize({ width: h, height: w }); await sleep(400); await shot(page, name + '-turn'); }
      if (i === 22) await page.setViewportSize({ width: w, height: h });
      if (r.end) break;
      await sleep(260);
    }
    ok(saw.moon && saw.beast && saw.und && !saw.over.length, `${L}: полная луна, звери и поднятые с Кладбища видны, арена на месте ${JSON.stringify(saw)}`);
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(() => { const s = document.querySelector('#fSkip'); if (s) s.click(); });
    ok(await until(page, () => !!document.querySelector('#fNext'), null, 9000), `${L}: бой закончен`);
    // справочник: зелья Ковена, комплекты Гильдии, облик зверя
    await page.evaluate(() => showCatalog(showMenu, 'az'));
    ok(await page.evaluate(() => document.querySelectorAll('.mounts .ptrow').length === TRIBE_IDS.length + 1), `${L}: в справочнике — что даёт зелью каждая фракция`);
    await page.evaluate(() => showCatalog(showMenu, 'me'));
    ok(await page.evaluate(() => document.querySelectorAll('.mounts .ptrow').length === SETS.length), `${L}: в справочнике — все комплекты вещей`);
    await page.evaluate(() => { showCatalog(showMenu, 'in'); document.querySelector('.catgrid .card[data-id="iw_packlead"]').click(); });
    await sleep(300); await page.click('#cBeast'); await sleep(200);
    ok(await page.evaluate(() => !!document.querySelector('#sheet .card.beast')), `${L}: у оборотня в справочнике — облик зверя`);
    await layout(page, `${L}: окно зверя`); await shot(page, name + '-beast');
    ok(!errs.length, `${L}: без ошибок JS ${errs.join('; ')}`);
    await ctx.close();
  };
  await Promise.all([one(393, 852, 'light'), one(852, 393, 'dark'), one(667, 375, 'light')]);
  await Promise.all([one(834, 1194, 'light'), one(1440, 900, 'dark')]);
}


// Свитки и вещи «Версии 45»: в бою каждый приём показан, числа карточек на экране — как в движке после каждого шага; окно вещи
async function gear() {
  console.log('Свитки и вещи:');
  const one = async (w, h, scheme) => {
    const L = `${w}×${h}`, { ctx, page, errs } = await open(w, h, scheme);
    await page.evaluate(() => { startSolo(); const G = App.ctrl.G; App.ctrl.act({ t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); closeSheet();
      const P = G.players[0]; P.tier = 5; P.board = [mkMinion(G, 'mg_fighter', 0)]; P.hand = ['it_sword', 'it_purse', 'it_ring', 'it_hammer', 'sc_star', 'sc_dash'].map((id) => ({ u: G.uid++, id, sp: 1 })); App.update(); });
    await sleep(900);
    ok(await page.evaluate(() => document.querySelector('#zHand .card[data-id="it_sword"] .ibon').textContent) === '+7/+0', `${L}: Меч на 5-й таверне — «+7/+0» на карточке`);
    await shot(page, `gear-${L}-hand`);
    await page.evaluate(() => { const m = App.ctrl.G.players[0].hand[0]; cardTap('hand', m.u); }); await sleep(350);
    const tx = await page.evaluate(() => document.querySelector('#sheet').textContent); ok(/Сейчас: \+7\/\+0/.test(tx) && /Рыцарский комплект/.test(tx), `${L}: в окне Меча — сколько он даст сейчас`);
    await layout(page, `${L}: окно вещи`); await shot(page, `gear-${L}-item`);
    await page.evaluate(() => {
      closeSheet(); const G = App.ctrl.G; G.round = 9;
      for (const q of G.players) {
        q.choice = null; q.disc = null; q.discQ = []; q.tier = 3; q.hand = []; q.grave = [];
        q.board = ['ne_kraken', 'mg_fighter', 'dw_wall', 'va_fencer', 'ce_kelpie', 'ce_hillgiant'].map((id) => mkMinion(G, id, 0));
        const [a, b, c, d, e, f] = q.board; const it = (m, ...l) => { m.eq = l.map((id) => ({ id, a: 2, h: 2 })); for (const id of l) if (ITEM[id].kw) m.kw[ITEM[id].kw] = 1; };
        it(a, 'it_ring', 'it_sword', 'it_amulet'); a.kw.taunt = 1; a.kw.shield = 0; a.atk = 9; a.hp = 1; it(b, 'it_cloak'); b.hp = 40; it(c, 'it_hammer', 'it_purse'); c.hp = 30; c.atk = 9;
        a.sc = ['sc_void']; b.sc = ['sc_rage', 'sc_dash']; c.sc = ['sc_flip', 'sc_dash']; d.sc = ['sc_star']; d.hp = 25; e.sc = ['sc_storm', 'sc_ice']; e.hp = 25; f.sc = ['sc_life', 'sc_ward']; f.hp = 22;
        if (q !== G.players[0]) { q.bot = 0; q.ready = true; for (const m of q.board) m.kw.shield = 1; e.sc = ['sc_storm']; } else { e.sc = ['sc_ice']; a.sc = null; b.sc = ['sc_rage']; } // у врага Щиты — Молоту есть что пробить
      }
      // не дуэль двух Вампиров, которые лечат друг друга до предела в 400 атак (такой бой — один из тысячи, но здесь столы одинаковые)
      // бой, в котором видны сразу все приёмы: примеряем зёрна на копии партии (кого и когда атаковать — дело случая)
      const all = (l) => l && l.some((e) => e.t === 'Удар из тени ×1,5') && l.some((e) => e.t === 'Пробивает Щит') && l.some((e) => e.e === 'heir');
      for (let i = 1; i < 60; i++) { const c = JSON.parse(JSON.stringify(G)); c.rs = i * 7919; c.players[0].ready = true; act(c, 0, { t: 'ready' }); if (c.phase !== 'fight') resolveRound(c); const f = viewFor(c, 0).fight; if (all(f && f.log) && f.log.filter((e) => e.e === 'att').length < 40) { G.rs = i * 7919; break; } }
      SET.speed = 3; App.update(); App.ctrl.act({ t: 'ready' });
    });
    ok(await until(page, () => App.screen === 'fight', null, 14000), `${L}: бой начался`);
    const log = await page.evaluate(() => { const l = App.view.fight.log, rd = {}; for (const e of l) if (e.e === 'read') rd[e.id] = 1; return { read: Object.keys(rd).length, dark: l.some((e) => e.t === 'Удар из тени ×1,5'), ham: l.some((e) => e.t === 'Пробивает Щит'), heir: l.some((e) => e.e === 'heir') }; });
    ok(log.read === 9 && log.dark && log.ham && log.heir, `${L}: в бою прочитано девять разных свитков, сработали Плащ, Молот и Перстень ${JSON.stringify(log)}`);
    for (let i = 0; i < 4; i++) { await sleep(900); await shot(page, `gear-${L}-f${i}`); }
    ok(await until(page, () => !!document.querySelector('#fNext'), null, 45000), `${L}: бой доигран`);
    // итог на экране — по журналу боя: последнее, что он сказал о каждом выжившем
    const bad = await page.evaluate(() => {
      const f = App.view.fight, out = [], st = {}, dead = {}; let n = 0;
      for (const l of f.log[0].b) for (const m of l) st[m.u] = { atk: m.atk, hp: m.hp };
      for (const e of f.log) { if (e.m && e.m.atk != null) st[e.m.u] = { atk: e.m.atk, hp: e.m.hp }; const o = st[e.u]; if (o && e.hp != null) o.hp = e.hp; if (o && e.atk != null) o.atk = e.atk; if (e.e === 'die') dead[e.u] = 1; }
      for (const c of document.querySelectorAll('#fight .card[data-u]')) { const o = st[c.dataset.u], a = c.querySelector('.atk'), h = c.querySelector('.hp'); if (!o || !a) continue; n++; if (dead[c.dataset.u] || +a.textContent !== o.atk || +h.textContent !== o.hp) out.push([c.dataset.id, a.textContent, h.textContent, o.atk, o.hp]); }
      return { out, n, live: Object.keys(st).filter((u) => !dead[u]).length };
    });
    ok(!bad.out.length && bad.n === bad.live, `${L}: числа выживших на экране — как в журнале боя ${JSON.stringify(bad)}`);
    await shot(page, `gear-${L}-end`); ok(!errs.length, `${L}: без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  await Promise.all([one(393, 852, 'light'), one(852, 393, 'dark'), one(834, 1194, 'dark')]);
}

// Луна, Котёл и Кладбище сразу (Оборотни, Ковен и Нежить в одной партии): подписи не выходят за таверну и не ложатся на карточки
async function counters() {
  console.log('Подписи таверны и вкладки справочника:');
  const one = async (sizes) => {
    const { ctx, page, errs } = await open(...sizes[0]);
    await page.evaluate(() => { startSolo(); const G = App.ctrl.G; G.tribes = ['in', 'az', 'jp', 'cn', 'no']; App.ctrl.act({ t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); closeSheet(); });
    for (const [w, h] of sizes) for (const n of [4, 7, 8]) {
      await page.setViewportSize({ width: w, height: h });
      const bad = await page.evaluate(async (n) => {
        const G = App.ctrl.G, P = G.players[0]; P.grave = Array(10).fill('ne_kraken'); P.pot = [{ id: 'va_bat', a: 3, h: 4 }, { id: 'iw_pup', a: 2, h: 3 }]; P.board = [mkMinion(G, 'az_xipe', 0)]; P.tier = 6;
        P.shop = Array.from({ length: n - 1 }, () => mkMinion(G, 'dw_brewer', 0)).concat({ u: G.uid++, id: 'sp_coin', sp: 1 }); App.update();
        const B = (e) => e.getBoundingClientRect(), pause = (ms) => new Promise((r) => setTimeout(r, ms));
        // карточки долетели: ни одной незаконченной анимации (по неподвижности судить нельзя — перед вылетом карточка тоже стоит)
        await pause(150); for (let i = 0; i < 80 && [...document.querySelectorAll('#zShop .card')].some((e) => e.getAnimations().some((a) => a.playState !== 'finished' && a.effect.getComputedTiming().iterations !== Infinity)); i++) await pause(100);
        const z = B(document.querySelector('#zShop')), cards = [...document.querySelectorAll('#zShop .card')].map(B), out = [], l = [...document.querySelectorAll('#zShop .lbx')];
        if (l.length !== 3) out.push('подписей ' + l.length);
        for (const e of l) {
          const b = B(e), nm = e.textContent.slice(0, 7);
          if (b.left < z.left - 1 || b.right > z.right + 1 || b.top < z.top - 1 || b.bottom > z.bottom + 1) out.push(nm + ' за краем ' + [b.left, z.left, b.right, z.right, b.top, z.top, b.bottom, z.bottom].map(Math.round));
          if (cards.some((c) => c.left < b.right - 1 && c.right > b.left + 1 && c.top < b.bottom - 3 && c.bottom > b.top + 1)) out.push(nm + ' под карточкой');
        }
        if (cards.some((c) => c.right > z.right + 2)) out.push('карточка за краем ' + [z.right, ...cards.map((c) => c.right)].map(Math.round));
        return out;
      }, n);
      ok(!bad.length, `${w}×${h}, Луна, Котёл и Кладбище сразу, в витрине ${n}: подписи на месте ${bad.join('; ')}`);
      if (n === 8) await shot(page, `lbl-${w}x${h}`);
    }
    if (sizes[0][0] === 1440) { // ни одна вкладка не растянута на весь ряд
      await page.setViewportSize({ width: 1440, height: 900 }); await page.evaluate(() => { App.ctrl.leave(); showMenu(); showCatalog(showMenu, 'guests'); }); await sleep(700);
      const tab = await page.evaluate(() => { const b = [...document.querySelectorAll('.cat-tabs button')].map((e) => e.getBoundingClientRect()); return [Math.round(Math.max(...b.map((r) => r.width))), new Set(b.map((r) => Math.round(r.top))).size, b.every((r) => r.height >= 43.5)]; });
      ok(tab[0] < 220 && tab[2], `вкладки справочника не растянуты (самая широкая ${tab[0]} px, рядов ${tab[1]})`); await shot(page, 'lbl-tabs');
    }
    ok(!errs.length, `без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  await Promise.all([one([[1440, 900], [1194, 834], [834, 1194]]), one([[852, 393], [667, 375], [744, 1133]]), one([[393, 852], [375, 667], [360, 780]])]);
}

// «Версия 49»: анимации таверны и боя — появились там, где надо, и ничего после себя не оставили; подпись «Чары»
async function anim() {
  console.log('Анимации и заклинания «в этом бою»:');
  const SIZES = [[393, 852], [852, 393], [1194, 834]];
  const prep = (page) => page.evaluate(() => {
    startSolo(); const G = App.ctrl.G; App.ctrl.act({ t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); closeSheet(); G.omen = null; G.mods = {}; G.tribes = ['va', 'no', 'cn', 'pe', 'in'];
    // что появлялось в слое эффектов и какими свойствами двигалось
    window.SEEN = {}; window.PROPS = new Set();
    const an = Element.prototype.animate; Element.prototype.animate = function (fr, o) { if (this.closest('#fxl')) for (const f of fr) for (const k in f) PROPS.add(k); return an.call(this, fr, o); };
    new MutationObserver((l) => { for (const x of l) for (const e of x.addedNodes) if (e.nodeType === 1) for (const c of e.classList) SEEN[c] = (SEEN[c] || 0) + 1; }).observe(document.body, { childList: true, subtree: true });
    window.set = (o) => { const P = G.players[0], mk = (l) => (l || []).map((x) => (typeof x === 'string' ? mkMinion(G, x, 0) : Object.assign(mkMinion(G, x[0], 0), x[1]))); Object.assign(P, { gold: 10, tier: 2, hero: 'gretta', pw: 1, choice: null, disc: null, discQ: [], fxl: [], armor: 0 }, o, { board: mk(o.board), hand: mk(o.hand), shop: mk(o.shop) }); App.update(); };
  });
  const quiet = (page) => until(page, () => !HOLD && ![...document.querySelectorAll('#fxl > *')].some((e) => !e.matches('.toast')), null, 9000);
  const act = async (page, o, a) => { await page.evaluate((o) => set(o), o); await sleep(700); await quiet(page); await page.evaluate((a) => { SEEN = {}; const P = App.ctrl.G.players[0]; App.ctrl.act(Function('P', 'return ' + a)(P)); }, a); };
  const same = (page) => page.evaluate(() => { const P = App.ctrl.G.players[0], g = parseInt(document.querySelector('#game .gtop').textContent, 10); return g === P.gold && document.querySelectorAll('#zBoard .card').length === P.board.length && document.querySelectorAll('#zHand .card').length === P.hand.length && [...document.querySelectorAll('#game .card')].every((e) => +getComputedStyle(e).opacity > 0.98 && !e.style.zIndex); });
  const tavern = async ([w, h]) => {
    const { ctx, page, errs } = await open(w, h), nm = `${w}×${h}`; await prep(page);
    await act(page, { shop: ['va_bat', 'dw_miner'], board: ['nv_viking'] }, '({ t: "buy", u: P.shop[0].u })');
    ok(await until(page, () => SEEN.coinfx === 3, null, 2000), `${nm}: покупка за 3 — к карте летят три монеты`);
    await quiet(page); await sleep(700); ok(await same(page), `${nm}: после покупки экран совпадает с партией`);
    await act(page, { hand: ['va_bat'], board: ['nv_viking', 'dw_miner'] }, '({ t: "play", u: P.hand[0].u, at: 1 })');
    ok(await until(page, () => SEEN.dustp >= 6, null, 2500), `${nm}: карта легла на стол — пыль`); await quiet(page); await sleep(400); ok(await same(page), `${nm}: после выставления экран совпадает с партией`);
    // продажа: золота становится больше, когда монеты долетели
    await act(page, { gold: 4, board: ['nv_viking', 'dw_miner'] }, '({ t: "sell", u: P.board[0].u })');
    const early = await page.evaluate(() => parseInt(document.querySelector('#game .gtop').textContent, 10));
    ok(early === 4 && await until(page, () => parseInt(document.querySelector('#game .gtop').textContent, 10) === App.ctrl.G.players[0].gold && App.ctrl.G.players[0].gold > 4, null, 3000), `${nm}: продажа — золото прибавилось, когда монеты долетели`);
    await quiet(page); ok(await same(page), `${nm}: после продажи экран совпадает с партией`);
    // продали и тут же продали ещё: число не застряло
    await page.evaluate(() => { set({ gold: 1, board: ['nv_viking', 'dw_miner', 'va_bat'] }); }); await sleep(500);
    await page.evaluate(async () => { const P = App.ctrl.G.players[0]; for (let i = 0; i < 3; i++) { App.ctrl.act({ t: 'sell', u: P.board[0].u }); await new Promise((r) => setTimeout(r, 130)); } }); await sleep(1500); await quiet(page);
    ok(await same(page), `${nm}: три продажи подряд — золото верное`);
    await act(page, { gold: 10, shop: ['va_bat', 'dw_miner'], board: ['nv_viking'] }, '({ t: "up" })');
    ok(await until(page, () => document.querySelectorAll('#fxl .tierup .stars > i').length === App.ctrl.G.players[0].tier && SEEN.sweep, null, 2000), `${nm}: улучшение таверны — звёзд столько, какой уровень`); await quiet(page); ok(await same(page), `${nm}: после улучшения всё на месте`);
    await act(page, { gold: 10, shop: ['va_bat'], hand: ['va_bat'], board: ['nv_viking', 'va_bat'] }, '({ t: "buy", u: P.shop[0].u })');
    ok(await until(page, () => SEEN.raysfx, null, 3000), `${nm}: тройка — лучи за золотой картой`); await sleep(250); await shot(page, `anim-triple-${w}x${h}`);
    await quiet(page); await sleep(300); await page.evaluate(() => { const P = App.ctrl.G.players[0]; P.disc = null; P.discQ = []; closeSheet(); });
    ok(await page.evaluate(() => App.ctrl.G.players[0].hand.some((m) => m.g) && !!document.querySelector('#zHand .card.gold')) && await same(page), `${nm}: золотая — в руке`);
    // подпись «Чары»: внутри стола, не под карточками, открывает «Ваши запасы»
    const lb = await page.evaluate(async () => {
      set({ tier: 4, board: ['nv_viking', 'dw_miner', 'va_bat', 'iw_pup', 'dw_wall', 'nv_dog', 'pe_lion'] }); App.ctrl.G.players[0].nf = { valh: 1, thirst: 1 }; App.update(); await new Promise((r) => setTimeout(r, 1200));
      const B = (e) => e.getBoundingClientRect(), z = B(document.querySelector('#zBoard')), e = document.querySelector('#bNf'); if (!e) return 'нет подписи';
      const b = B(e); if (b.left < z.left - 1 || b.right > z.right + 1 || b.top < z.top - 1 || b.bottom > z.bottom + 1) return 'за краем';
      if ([...document.querySelectorAll('#zBoard .card')].map(B).some((c) => c.left < b.right - 1 && c.right > b.left + 1 && c.top < b.bottom - 3 && c.bottom > b.top + 1)) return 'под карточкой';
      e.click(); await new Promise((r) => setTimeout(r, 300)); const t = (document.querySelector('.sheet') || {}).textContent || ''; closeSheet(); return /Тризна/.test(t) && /Ночная трапеза/.test(t) ? '' : 'в окне нет заклинаний';
    });
    ok(!lb, `${nm}: подпись «Чары» на месте и открывает список ${lb}`); await shot(page, `anim-nf-${w}x${h}`);
    const odd = await page.evaluate(() => [...PROPS].filter((k) => !/^(transform|translate|rotate|scale|opacity|offset|easing|transformOrigin|composite)$/.test(k)));
    ok(!odd.length, `${nm}: эффекты таверны двигаются только transform и opacity ${odd}`);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  const fight = async ([w, h], speed, rm) => {
    const { ctx, page, errs } = await open(w, h, 'light', rm ? { reducedMotion: 'reduce' } : undefined), nm = `${w}×${h}${rm ? ', меньше движения' : ''}`; await prep(page);
    await page.evaluate((speed) => {
      SET.speed = speed; const G = App.ctrl.G, o = G.players[nextOpp(G, 0)];
      set({ tier: 4, board: [['pe_lion', { fed: 1, atk: 6, hp: 14 }], ['nv_viking', { atk: 9, hp: 4, kw: { last: 1, taunt: 1 } }], ['va_bat', { atk: 9, hp: 30, kw: { leech: 1, taunt: 1 } }], ['dw_wall', { atk: 4, hp: 22, kw: { stone: 1, taunt: 1 } }], ['nv_dog', { atk: 40, hp: 30 }]] });
      o.tier = 4; o.board = [['iw_pup', { atk: 6, hp: 15, kw: { were: 1 } }], ['nv_viking', { atk: 5, hp: 14 }], ['dw_miner', { atk: 3, hp: 18, kw: { stone: 1 } }], ['va_bat', { atk: 4, hp: 12 }]].map(([id, x]) => Object.assign(mkMinion(G, id, 0), x));
      G.players[0].nf = { valh: 1 }; for (const x of G.players) if (x !== G.players[0]) x.ready = true;
      SEEN = {}; window.OVER = 0; window.FAR = 0; window.MAXFX = 0;
      const f = () => { const l = document.querySelector('#fxl'); if (l) { MAXFX = Math.max(MAXFX, l.children.length); const t = [...l.children].find((e) => /^Арена:/.test(e.textContent)); if (t && l.querySelector('.clash')) OVER = 1; } if (!window.STOP) requestAnimationFrame(f); }; f();
      App.ctrl.act({ t: 'ready' });
    }, speed);
    await until(page, () => App.screen === 'fight', null, 15000); await sleep(500); ok(await page.evaluate(() => !document.querySelector('#fxl .tierup, #fxl .sweep')), `${nm}: улучшили таверну и сразу в бой — надпись таверны не висит поверх боя`); if (!rm) await shot(page, `anim-clash-${w}x${h}`);
    ok(await until(page, () => !!document.querySelector('.result'), null, 70000), `${nm}: бой показан до конца`); await sleep(700); await shot(page, `anim-win-${w}x${h}${rm ? '-rm' : ''}`);
    const r = await page.evaluate(() => { STOP = 1; return { s: SEEN, over: OVER, mx: MAXFX, win: !!document.querySelector('.result.win'), sc: document.documentElement.scrollWidth - innerWidth }; });
    if (rm) ok(!r.s.clash && !r.s.slash && !r.s.confet && !r.s.wrays && !r.s.blood && !r.s.chip && !r.s.flame && !r.s.ghostc, `${nm}: без столкновения, следов, конфетти и лучей`);
    else {
      ok(r.s.clash === 2 && !r.over, `${nm}: герои сходятся в середине, название арены — после них`);
      const no = ['flame', 'slash', 'chip', 'blood', 'ghostc'].filter((k) => !r.s[k]); ok(!no.length, `${nm}: приёмы фракций видны — дыхание, след удара, крошка камня, кровь к Вампиру, тень погибшего ${no.length ? 'нет: ' + no : ''}`);
      ok(r.win && r.s.wrays === 1 && r.s.confet === 26, `${nm}: победа — лучи и конфетти`);
    }
    ok(r.mx <= 110 && r.sc <= 0, `${nm}: эффектов сразу не больше 110 (${r.mx}), страница не шире экрана`);
    await sleep(2400); ok(await page.evaluate(() => !document.querySelector('#fxl') || !document.querySelector('#fxl').querySelector('.confet, .slash, .clash, .blood, .chip, .flame, .ghostc')), `${nm}: эффекты убраны`);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  // дуэль двух Вампиров, которые лечат друг друга: усталость объявлена, показ после 40 атак сам ускоряется
  const duel = async ([w, h]) => {
    const { ctx, page, errs } = await open(w, h), nm = `${w}×${h}: дуэль Вампиров`; await prep(page);
    await page.evaluate(() => {
      SET.speed = 3; const G = App.ctrl.G, o = G.players[nextOpp(G, 0)], one = () => [Object.assign(mkMinion(G, 'va_fencer', 0), { atk: 4, hp: 60 })]; set({ tier: 4, board: [['va_fencer', { atk: 4, hp: 60 }]] }); o.board = one(); o.hero = 'gretta'; o.pw = 1; // соперник — всегда один: сила случайного героя могла закончить дуэль раньше
      for (const x of G.players) { x.hand = []; if (x !== G.players[0]) x.ready = true; }
      window.DU = { t: [], x: [] }; let last = 0; const f = () => { if (FX && FX.calm !== last) { last = FX.calm; if (last) DU.t[last] = performance.now(); } const l = document.querySelector('#fxl'); for (const e of l ? l.children : []) if (/Вампиризм/.test(e.textContent) && !DU.x.includes(e.textContent)) { DU.x.push(e.textContent); const b = e.getBoundingClientRect(); if (b.left < 0 || b.right > innerWidth) DU.out = [b.left, b.right]; } if (!window.STOP) requestAnimationFrame(f); }; f();
      App.ctrl.act({ t: 'ready' });
    });
    const seen = await until(page, () => DU.x.length, null, 70000); if (seen) await sleep(150); await shot(page, `anim-duel-${w}x${h}`);
    ok(await until(page, () => !!document.querySelector('.result'), null, 45000), `${nm}: бой показан до конца`);
    const r = await page.evaluate(() => { STOP = 1; const g = (a, b) => (DU.t[b] - DU.t[a]) / (b - a); return { x: DU.x, out: DU.out, slow: Math.round(g(10, 38)), fast: Math.round(g(42, 58)), n: DU.t.length - 1 }; });
    ok(r.x.length === 2 && !r.out, `${nm}: обе ступени усталости объявлены и помещаются ${JSON.stringify(r)}`);
    ok(r.fast < 0.7 * r.slow, `${nm}: после 40 атак без гибели показ быстрее (${r.slow} → ${r.fast} мс на атаку)`);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  await Promise.all([...SIZES.map((s) => tavern(s)), fight([393, 852], 3), fight([852, 393], 3), fight([393, 852], 3, true)]);
  await Promise.all([duel([393, 852]), duel([852, 393])]);
}

// свой выбор фракций: окно «Новая партия», рейтинговая партия, комната
// «Версия 44»: восемь мест на столе (таверна и бой), тексты наград, окно на iPhone с экрана «Домой», новые знаки
async function bonus() {
  console.log('Новые Дары и Подвиги на экране:');
  const SIZES = [[852, 393], [667, 375], [393, 852], [375, 667], [1194, 834], [834, 1194], [1440, 900]];
  const one = async ([w, h]) => {
    const { ctx, page, errs } = await open(w, h), nm = `${w}×${h}`;
    await page.evaluate(() => { startSolo(); const G = App.ctrl.G; G.mods = { q: 1, b: 1, o: 1, r: 1, h: 1, g: 1 }; App.ctrl.act({ t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); closeSheet();
      const P = G.players[0]; G.omen = null; P.choice = null; P.disc = null; P.perks = ['g_board', 'g_soc']; P.tier = 6; P.hp = 30; G.round = 9;
      const ids = ['ne_veteran', 'ne_trumpet', 'ne_chron', 'ne_kraken', 'ne_briar', 'nv_giant', 'dw_wall', 'va_bat'];
      P.board = ids.map((id) => { const m = mkMinion(G, id, 0); m.atk = 24; m.hp = 38; return m; }); P.hand = ids.slice(0, 5).map((id) => mkMinion(G, id, 0));
      const o = G.players[nextOpp(G, 0)] || G.players[1]; o.perks = ['g_board']; o.board = ids.map((id) => { const m = mkMinion(G, id, 0); m.atk = 20; m.hp = 45; return m; });
      closeSheet(); App.update(); });
    await sleep(1500); await page.evaluate(() => { closeSheet(); }); await sleep(400);
    const inRow = (sel) => page.evaluate((sel) => {
      const c = [...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()), out = [];
      c.forEach((a, i) => { if (a.left < -1 || a.right > innerWidth + 1 || a.top < -1 || a.bottom > innerHeight + 1) out.push('за краем ' + i); c.forEach((b, j) => { if (j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`${i} и ${j} друг на друге`); }); });
      return [c.length, out.slice(0, 4), Math.round(Math.min(...c.map((x) => x.width)))];
    }, sel);
    const t = await inRow('#zBoard .card'); ok(t[0] === 8 && !t[1].length, `${nm}: восемь существ на столе помещаются (${t[2]} px) ${t[1].join('; ')}`); await shot(page, `bn-tav-${w}x${h}`);
    // окно Подвига: награды с золотом, без «. и +4»
    await page.evaluate(() => { const P = App.ctrl.G.players[0]; P.choice = { k: 'quest', opts: [{ id: 'q_zero', n: 4, r: 'p_res', d: 1 }, { id: 'q_kws', n: 6, r: 'g_two', d: 2 }, { id: 'q_t6', n: 6, r: 'g_war', d: 3, g: 4 }] }; App.choiceMin = null; App.update(); });
    await until(page, () => document.querySelectorAll('#sheet .chopt').length === 3, null, 3000); await sleep(700);
    const tx = await page.evaluate(() => document.querySelector('#sheet').textContent);
    ok(!/[.)]\s*и\s*\+?\d/.test(tx) && /Знамя войны и 4/.test(tx), `${nm}: золото за трудный Подвиг — рядом с названием награды`); await layout(page, `${nm}: окно Подвига`); await shot(page, `bn-quest-${w}x${h}`);
    if (w === 393) { // iPhone с экрана «Домой»: страница короче экрана, окно лежит отдельным листом
      const g = await page.evaluate(() => { document.documentElement.classList.add('sgap'); const s = document.querySelector('#sheet'), b = s.getBoundingClientRect(), c = getComputedStyle(s); const r = [innerHeight - b.bottom, b.left, innerWidth - b.right, parseFloat(c.borderBottomLeftRadius)]; return r; });
      ok(g[0] >= 4 && g[1] >= 4 && g[2] >= 4 && g[3] > 10, `${nm}: окно на iPhone с экрана «Домой» не обрезается о нижнюю полоску (${g.map(Math.round)})`); await shot(page, 'bn-sgap'); await page.evaluate(() => document.documentElement.classList.remove('sgap'));
    }
    await page.evaluate(() => { const P = App.ctrl.G.players[0]; P.choice = null; P.relq = []; closeSheet(); App.update(); App.ctrl.act({ t: 'ready' }); });
    const f = await until(page, () => App.screen === 'fight' && document.querySelectorAll('#fMine .card').length >= 8, null, 20000); await page.evaluate(() => document.getAnimations().forEach((x) => { try { x.finish(); } catch (e) { /* бесконечные */ } })); await sleep(60);
    const a = await inRow('#fMine .card, #fOpp .card'); ok(f && a[0] >= 15 && !a[1].length, `${nm}: в бою ряды по восемь помещаются (${a[0]}, ${a[2]} px) ${a[1].join('; ')}`); await shot(page, `bn-fight-${w}x${h}`);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map(one));
  // «Ключ от сокровищницы»: после него улучшение дешевле, 7-й уровень покупается сразу; кнопка, которая не работает, говорит почему
  const key = async ([w, h]) => {
    const { ctx, page, errs } = await open(w, h), nm = `${w}×${h}`;
    await page.evaluate(() => { startSolo(); const G = App.ctrl.G; App.ctrl.act({ t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); closeSheet();
      const P = G.players[0]; G.omen = null; G.mods = { q: 0, b: 1, o: 0, r: 0, h: 0, g: 0 }; P.hero = 'gretta'; P.pw = 0; P.disc = null; P.tier = 5; P.upDisc = 0; G.round = 9; P.gold = 1; P.freeRef = 0; /* у случайного героя обновление могло быть бесплатным */
      P.choice = { k: 'boon', lv: 2, opts: [{ id: 'g_t7', cost: PERK.g_t7.cost }, { id: 'g_roll', cost: 2 }] }; App.choiceMin = null; App.update(); });
    await until(page, () => document.querySelectorAll('#sheet .chopt').length === 2, null, 4000); await sleep(500); await shot(page, `key-pick-${w}x${h}`);
    await page.click('#sheet .chopt'); await page.click('#chTake'); const said = await until(page, () => !document.querySelector('#toast').hidden && /7-й уровень открыт\. Осталось улучшений: 2, сейчас — 6 золотых/.test(document.querySelector('#toast').textContent), null, 5000);
    ok(said, `${nm}: взяли Ключ — игра говорит, сколько улучшений осталось и почём`); await shot(page, `key-took-${w}x${h}`); await sleep(1500);
    const say = async (sel) => { await page.click(sel, { force: true }); await sleep(250); return page.evaluate(() => (document.querySelector('#toast').hidden ? '' : document.querySelector('#toast').textContent)); };
    const t1 = await say('#bUp'); ok(/Не хватает золота: нужно 6, у вас 0/.test(t1), `${nm}: улучшение без золота: «${t1}»`);
    const t2 = await say('#bRoll'); ok(/Не хватает золота: нужно 1, у вас 0/.test(t2), `${nm}: «Обновить» без золота: «${t2}»`);
    await page.click('#bMods'); await sleep(500); ok(await page.evaluate(() => /Осталось улучшений: 2/.test(document.querySelector('#sheet').textContent)), `${nm}: в «Ваших Дарах» видно, сколько осталось`); await shot(page, `key-mods-${w}x${h}`); await page.evaluate(() => closeSheet());
    for (const t of [6, 7]) { await page.evaluate(() => { App.ctrl.G.players[0].gold = 9; App.update(); }); await page.click('#bUp'); await until(page, (t) => document.querySelectorAll('#fxl .tierup .stars i').length === t, t, 3000); ok(await page.evaluate((t) => App.ctrl.G.players[0].tier === t && document.querySelector('#bUp .tnum').textContent.startsWith('★' + t), t), `${nm}: улучшили до ${t}-го`); await sleep(1600); }
    const t3 = await say('#bUp'); ok(/высший уровень/.test(t3), `${nm}: на высшем уровне кнопка говорит об этом`); await shot(page, `key-seven-${w}x${h}`);
    ok(!errs.length, `${nm}: ключ — без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  await Promise.all([[393, 852], [667, 375], [1194, 834]].map(key));
  // рука полна: выбранное в Раскопках не пропадает, а ждёт места — и это видно
  const wait = async ([w, h]) => {
    const { ctx, page, errs } = await open(w, h), nm = `${w}×${h}`;
    await page.evaluate(() => { startSolo(); const G = App.ctrl.G; App.ctrl.act({ t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); closeSheet();
      const P = G.players[0]; G.omen = null; G.mods = {}; P.hero = 'gretta'; P.pw = 0; P.choice = null; P.disc = null; P.tier = 4; P.gold = 1; P.board = [];
      P.hand = ['ne_kraken', 'ne_briar', 'nv_giant', 'dw_wall', 'va_bat', 'ne_veteran', 'ne_trumpet', 'ne_chron', 'nv_dog', 'nv_jarl'].map((id) => mkMinion(G, id, 0)); discover(G, P, { tier: 4 }); App.update(); });
    await until(page, () => document.querySelectorAll('#sheet .card').length === 3, null, 5000); await sleep(600);
    const id = await page.evaluate(() => App.ctrl.G.players[0].disc[0].id); await page.click('#sheet .card'); await page.click('#dTake'); const fx = await until(page, () => /Карта ждёт/.test((document.querySelector('#fxl') || {}).textContent || ''), null, 4000); await sleep(400); const fit = await page.evaluate(() => [...document.querySelectorAll('#fxl .dmg')].filter((e) => /Карта ждёт/.test(e.textContent)).every((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; })); await shot(page, `wait-${w}x${h}`);
    const r = await page.evaluate(() => { const b = document.querySelector('#zHand .lbl .lbx'), q = b && b.getBoundingClientRect(); return { t: b && b.textContent, vis: !!q && Math.max(q.width, q.height) > 40 && q.top >= document.querySelector('#zHand').getBoundingClientRect().top - 2 && q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, n: App.ctrl.G.players[0].hand.length }; });
    ok(r.t === 'ждут: 1' && r.vis && fx && fit && r.n === 10, `${nm}: рука полна — «${r.t}» у руки, надпись об этом`);
    await page.evaluate(() => { const P = App.ctrl.G.players[0]; App.ctrl.act({ t: 'play', u: P.hand[0].u, at: 0 }); }); await sleep(1200);
    ok(await page.evaluate((id) => { const P = App.ctrl.G.players[0]; return P.hand.length === 10 && P.hand[9].id === id && !document.querySelector('#zHand .lbl .lbx') && !!document.querySelector(`#zHand .card[data-u="${P.hand[9].u}"]`); }, id), `${nm}: место появилось — карта пришла в руку`);
    await page.evaluate(() => { const P = App.ctrl.G.players[0]; P.hand.length = 3; P.gold = 0; App.update(); cardTap('shop', P.shop.find((m) => !m.sp).u); }); await sleep(500);
    ok(await page.evaluate(() => /Не хватает золота: нужно \d+, у вас 0/.test(document.querySelector('#sheet').textContent)), `${nm}: «Купить» не работает — окно говорит почему`);
    ok(!errs.length, `${nm}: ожидание карт — без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  await Promise.all([[393, 852], [667, 375], [1194, 834]].map(wait));
  // у каждого Дара, реликвии и Подвига есть знак и текст; справочник их показывает
  const { ctx, page, errs } = await open(1194, 834);
  const no = await page.evaluate(() => PERK_LIST.filter((p) => !p.tr && !PERK_GLYPH[p.id]).map((p) => p.id).concat(Object.values(PERK_GLYPH).filter((g) => !GLYPH[g]), RELIC_LIST.filter((x) => !GLYPH['rl_' + x.id.slice(2)]).map((x) => x.id)));
  ok(!no.length, `у каждого Дара и реликвии свой знак ${no.join(', ')}`); ok(!errs.length, `без ошибок JS ${errs.join('; ')}`); await ctx.close();
}

// «Версия 45»: число на экране меняется, когда долетел эффект; окна выбора ждут, пока закончится показ
async function sync() {
  console.log('Показ и итог вместе:');
  const start = (page) => page.evaluate(() => {
    startSolo(); const G = App.ctrl.G; App.ctrl.act({ t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); closeSheet();
    G.omen = null; G.mods = {}; G.tribes = ['va', 'az', 'ce', 'me', 'pe'];
    // записывать каждые 16 мс: здоровье и золото в шапке, атаку карточек, надписи эффектов, окно
    window.rec = () => { const l = [], t0 = performance.now(); const f = () => { const q = (s) => (document.querySelector(s) || {}).textContent; l.push({ t: Math.round(performance.now() - t0), hp: parseInt(q('#game .hpb'), 10), gold: parseInt(q('#game .gtop'), 10), pot: document.querySelectorAll('.tdp.pt i.on').length, hand: [...document.querySelectorAll('#zHand .card')].filter((e) => e.style.visibility !== 'hidden').length, atk: [...document.querySelectorAll('#zBoard .card')].map((e) => +e.querySelector('.st.atk').textContent), fx: [...document.querySelectorAll('#fxl > .dmg')].map((e) => e.textContent).join('|'), fly: document.querySelectorAll('#fxl > .beam, #fxl > .fxshow').length, sheet: sheetOpen(), hold: !!HOLD }); if (window.recOn) requestAnimationFrame(f); }; window.recOn = true; f(); return l; };
    window.set = (o) => { const P = App.ctrl.G.players[0]; P.hero = 'kazimir'; P.pw = 1; P.choice = null; P.disc = null; P.discQ = []; P.fxl = []; P.pot = []; P.gold = 10; P.tier = 4; P.hand = []; P.shop = []; Object.assign(P, o); P.board = (o.board || []).map((id) => (typeof id === 'string' ? mkMinion(App.ctrl.G, id, 0) : id)); P.hand = (o.hand || []).map((id) => (CARD[id].tier && !SPELL[id] ? mkMinion(App.ctrl.G, id, 0) : { u: App.ctrl.G.uid++, id, sp: 1 })); App.sotWait = 0; App.fxlSig = ''; App.update(); return P; };
  });
  const run = async (page, o, act, ms) => { await page.evaluate((o) => { set(o); }, o); await sleep(900); await page.evaluate((a) => { window.L = rec(); const P = App.ctrl.G.players[0]; App.ctrl.act(typeof a === 'string' ? Function('P', 'return ' + a)(P) : a); }, act); await until(page, () => !HOLD && !App.sotWait, null, 12000); await sleep(ms || 250); return page.evaluate(() => { window.recOn = false; return L; }); };
  const one = async ([w, h]) => {
    const { ctx, page, errs } = await open(w, h), nm = `${w}×${h}`; await start(page);
    // Кровавая ведьма: продали Ковена — жертва, +1 здоровье
    let l = await run(page, { hp: 20, armor: 0, board: ['dd_bloodwitch', 'az_highpriest'] }, '({ t: "sell", u: P.board[1].u })');
    let i = l.findIndex((x) => x.hp === 21), j = l.findIndex((x) => /\+1 здоров/.test(x.fx));
    ok(l[0].hp === 20 && i > 0 && j > 0 && Math.abs(l[i].t - l[j].t) <= 60, `${nm}: здоровье растёт вместе с «+1 здоровья» (${i > 0 && l[i].t} и ${j > 0 && l[j].t} мс)`);
    i = l.findIndex((x) => x.pot > 0); j = l.findIndex((x) => /В Котле/.test(x.fx)); ok(i > 0 && j > 0 && Math.abs(l[i].t - l[j].t) <= 60, `${nm}: Котёл наполняется, когда жертва в него попала`);
    l = await run(page, { hp: 30, armor: 0, board: ['dd_bloodwitch', 'az_highpriest'] }, '({ t: "sell", u: P.board[1].u })'); ok(l.some((x) => /Здоровье полное/.test(x.fx)) && l.every((x) => x.hp === 30), `${nm}: лечить нечего — так и сказано`);
    await page.evaluate(() => { set({ hp: 10, armor: 0, board: ['dd_bloodwitch', 'az_highpriest', 'az_highpriest', 'az_highpriest'] }); for (let k = 0; k < 2; k++) App.ctrl.act({ t: 'sell', u: App.ctrl.G.players[0].board[1].u }); }); await until(page, () => !HOLD, null, 9000); await sleep(200);
    await page.evaluate(() => { window.L = rec(); App.ctrl.act({ t: 'sell', u: App.ctrl.G.players[0].board[1].u }); }); await until(page, () => !HOLD, null, 9000); await sleep(200);
    l = await page.evaluate(() => { window.recOn = false; return L; }); ok(l[l.length - 1].hp === 13, `${nm}: третий раз за ход — тоже лечит, предела нет`);
    // вещь: атака растёт, когда надели; Раскопки открываются после показа
    l = await run(page, { board: ['mg_tailor', 'mg_fighter'], hand: ['it_sword'] }, '({ t: "play", u: P.hand[0].u, tg: P.board[1].u })'); const a0 = l[0].atk[1], a1 = l[l.length - 1].atk[1]; i = l.findIndex((x) => x.atk[1] > a0); const sw = `+${await page.evaluate(() => itemAH('it_sword', App.ctrl.G.players[0].tier)[0])}/+0`; j = l.findIndex((x) => x.fx.includes(sw)); // Меч даёт по уровню таверны
    ok(a1 >= a0 + 8 && j > 0 && Math.abs(l[i].t - l[j].t) <= 60 && new Set(l.map((x) => x.atk[1])).size >= 3, `${nm}: атака растёт по шагам — вещь, мастера (${[...new Set(l.map((x) => x.atk[1]))]})`);
    l = await run(page, { board: ['ce_sprite'], hand: ['mg_bladesmith'] }, '({ t: "play", u: P.hand[0].u, at: 1 })', 500); i = l.findIndex((x) => x.sheet); ok(i > 0 && !l[i].hold && !l[i].fly && l.some((x) => x.fly), `${nm}: Раскопки — после показа Клича (${i > 0 && l[i].t} мс)`);
    await page.evaluate(() => { closeSheet(); });
    // новая карта появляется в руке, когда долетела
    l = await run(page, { board: [], hand: ['mg_helper'] }, '({ t: "play", u: P.hand[0].u, at: 0 })'); i = l.findIndex((x) => x.hand === 1 && x.t > 60); j = l.findIndex((x) => x.fly); ok(j > 0 && i > j && l[l.length - 1].hand === 1, `${nm}: выкованный Меч появляется, когда долетел`);
    // пустое место стола — окно сразу
    await page.evaluate(() => { set({ board: ['ce_sprite'], hand: ['mg_bladesmith'] }); const P = App.ctrl.G.players[0]; App.ctrl.act({ t: 'play', u: P.hand[0].u, at: 1 }); const z = document.querySelector('#zBoard'); z.click(); });
    ok(await page.evaluate(() => sheetOpen()), `${nm}: касание пустого места — окно сразу`); await page.evaluate(() => { App.ctrl.G.players[0].disc = null; App.ctrl.G.players[0].discQ = []; closeSheet(); });
    // «В конце хода»: вещь показана крупно, запас растёт в шапке
    await page.evaluate(() => { set({ board: ['mg_smith', 'mg_treasurer'], gold: 3 }); window.S = []; window.recOn = true; const f = () => { const e = document.querySelector('#fxl .fxshow'), g = document.querySelector('#game .bank'); if (e) S.push('card:' + e.dataset.id); if (g && App.eotBusy) S.push('bank' + g.textContent); if (App.screen === 'game') requestAnimationFrame(f); }; f(); App.ctrl.act({ t: 'ready' }); });
    await until(page, () => App.screen === 'fight', null, 15000); const S = await page.evaluate(() => [...new Set(window.S)]); ok(S.some((x) => /^card:it_/.test(x)) && S.includes('bank+3'), `${nm}: «В конце хода» видно выкованную вещь и запас золота (${S})`);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  // случайная игра: после каждого действия, когда показ закончился, экран совпадает с партией; окна не открываются посреди показа
  const fuzz = async ([w, h], seed) => {
    const { ctx, page, errs } = await open(w, h), nm = `${w}×${h}`; await start(page);
    const r = await page.evaluate(async (seed) => {
      const rnd = rngFrom({ s: seed }, 's'), wait = (ms) => new Promise((f) => setTimeout(f, ms)), bad = [], G = App.ctrl.G, P = G.players[0]; let n = 0, early = 0, sheets = 0; P.armor = 0; App.update();
      const os = openSheet; openSheet = function (...a) { if (HOLD && !/id="aSell|id="aPlay/.test(a[0])) early++; sheets++; return os.apply(this, a); };
      const bare = (e) => e.innerHTML.replace(/src="[^"]*"/g, ''); const cmp = (what) => { const me = viewFor(G, 0).me, q = (s) => parseInt((document.querySelector(s) || {}).textContent, 10); if (q('#game .hpb') !== me.hp || q('#game .gtop') !== me.gold) bad.push(what + ': шапка');
        for (const m of me.board.concat(me.hand, me.shop)) { const e = tavCard(m.u); if (!e || e.style.visibility === 'hidden') { bad.push(`${what}: нет карточки ${m.id}`); continue; } if (m.sp) continue; if (stOf(e, 'atk') !== m.atk || stOf(e, 'hp') !== m.hp || e.querySelector('.st.atk').textContent !== stShow(m.atk)) bad.push(`${what}: ${m.id} ${m.atk}/${m.hp}`); if (zoneOf(e) !== 'shop' && bare(e) !== bare(htmlEl(cardHTML(m)))) bad.push(`${what}: вид ${m.id}`); }
        if (document.querySelectorAll('#fxl > .fxcard').length) bad.push(what + ': осталась карточка в слое эффектов'); };
      const t0 = performance.now();
      while (performance.now() - t0 < 38000 && bad.length < 4) {
        P.gold = 10; P.armor = 0; P.hp = Math.max(P.hp, 12); P.tier = Math.max(P.tier, 5); P.buys = 0;
        let a = null; const x = rnd.int(10);
        if (rnd.int(3) === 0 && P.hand.length < 7) P.hand.push(mkMinion(G, rnd.int(3) ? rnd.pick(POOL_IDS) : rnd.pick(['mg_bladesmith', 'ce_hound', 'rp_book']), rnd.int(6) ? 0 : 1)); // любые карты всех фракций
        if (P.disc) a = { t: 'pick', u: rnd.pick(P.disc).u }; else if (P.choice) a = { t: 'choose', i: 0 };
        else if (P.hand.length && x < 6) { const m = rnd.pick(P.hand); a = { t: 'play', u: m.u, at: rnd.int(P.board.length + 1), ...(m.sp && P.board.length ? { tg: rnd.pick(P.board).u } : {}) }; if (!m.sp && P.board.length >= 7) a = { t: 'sell', u: rnd.pick(P.board).u }; }
        else if (x < 9 && P.shop.length && P.hand.length < 9) a = { t: 'buy', u: rnd.pick(P.shop).u };
        else if (P.board.length && x === 9 && rnd.int(2)) a = { t: 'sell', u: rnd.pick(P.board).u }; else a = { t: 'roll' };
        closeSheet(); const res = App.ctrl.act(a); n++;
        if (rnd.int(4) === 0) { await wait(rnd.int(500)); continue; } // следующий ход прямо посреди показа
        for (let i = 0; i < 90 && (HOLD || App.sotWait); i++) await wait(80);
        if (HOLD) bad.push(a.t + ': показ не закончился'); await wait(700);
        for (let i = 0; i < 20 && document.querySelectorAll('#fxl > .fxcard').length; i++) await wait(100); // проданная карта летит 600 мс, на загруженной машине — чуть дольше; застрявшая так и останется
        if (P.disc && !sheetOpen() && !App.discMin) bad.push(a.t + ': Раскопки не открылись'); cmp(a.t + (res.ok ? '' : ' (нет)'));
      }
      return { n, bad, early, sheets };
    }, seed);
    ok(!r.bad.length && r.n > 15, `${nm}: ${r.n} случайных действий — экран совпадает с партией ${r.bad.join('; ')}`); ok(!r.early, `${nm}: ни одно окно не открылось посреди показа (${r.sheets})`);
    ok(!errs.length, `${nm}: без ошибок JS ${errs.join('; ')}`); await ctx.close(); return r.sheets;
  };
  const [, , w1, w2] = await Promise.all([one([852, 393]), one([393, 852]), fuzz([1194, 834], 7), fuzz([393, 852], 21)]);
  ok(w1 + w2 > 0, `в случайных играх открывались окна выбора (${w1} и ${w2})`);
}

async function pick() {
  console.log('Свой выбор фракций:');
  const one = async (w, h, scheme) => {
    const { ctx, page, errs } = await open(w, h, scheme);
    const L = `${w}×${h}`, name = `pick-${w}x${h}`;
    await page.click('#mNew');
    ok(await page.evaluate(() => document.querySelector('#ngTr').hidden && !tribesOpt().length), `${L}: сначала — случайные`);
    await page.click('#ngTrSet button[data-s="own"]');
    await sleep(500);
    ok(await page.evaluate(() => !document.querySelector('#ngTr').hidden && document.querySelectorAll('#ngTr .trg button').length === TRIBE_IDS.length && /случайными/.test(document.querySelector('.trn').textContent)), `${L}: «Свой выбор» — все десять фракций, пока не отмечено — случайные`);
    const want = ['pe', 'no', 'az', 'me', 'va'];
    for (const x of want.slice(0, 3)) await page.click(`#ngTr button[data-t="${x}"]`);
    ok(await page.evaluate(() => /Отмечено 3 из 5/.test(document.querySelector('.trn').textContent) && /Ковен/.test(document.querySelector('.trn').textContent)), `${L}: счёт и о чём фракция`);
    for (const x of want.slice(3)) await page.click(`#ngTr button[data-t="${x}"]`);
    await page.click('#ngTr button[data-t="rb"]');
    ok(await page.evaluate((w) => tribesOpt().join() === w.join() && /Уже пять/.test(document.querySelector('.trn').textContent) && document.querySelector('[data-a="fill"]').disabled, want), `${L}: шестая не добавляется и сказано почему`);
    await layout(page, `${L}: выбор фракций`);
    const cut = await page.evaluate(() => [...document.querySelectorAll('.trg button')].filter((b) => { const n = b.querySelector('b').getBoundingClientRect(), r = b.getBoundingClientRect(); return n.left < r.left + 1 || n.right > r.right - 1; }).map((b) => b.textContent));
    ok(!cut.length, `${L}: имена помещаются ${cut.join()}`);
    await page.evaluate(() => document.querySelector('#ngTr').scrollIntoView({ block: 'center' })); await sleep(300);
    await shot(page, name);
    // снять, дополнить, убрать все
    await page.click('#ngTr button[data-t="me"]');
    ok(await page.evaluate(() => tribesOpt().join() === 'pe,no,az,va'), `${L}: повторное нажатие снимает`);
    await page.click('#ngTr [data-a="fill"]');
    ok(await page.evaluate(() => { const l = tribesOpt(); return l.length === 5 && ['pe', 'no', 'az', 'va'].every((t) => l.includes(t)); }), `${L}: «Дополнить случайными» — пять, отмеченные на месте`);
    await page.click('#ngTr [data-a="clear"]');
    ok(await page.evaluate(() => !tribesOpt().length && document.querySelector('[data-a="clear"]').disabled), `${L}: «Снять все»`);
    for (const x of want) await page.click(`#ngTr button[data-t="${x}"]`);
    // запоминается
    await page.reload(); await until(page, () => typeof App !== 'undefined' && App.screen === 'menu');
    await page.click('#mNew');
    ok(await page.evaluate((w) => tribesOpt().join() === w.join() && !document.querySelector('#ngTr').hidden, want), `${L}: выбор запомнился`);
    await page.click('#ngGo');
    await until(page, () => App.screen === 'heroes'); await sleep(400);
    const G = await page.evaluate(() => ({ t: App.ctrl.G.tribes, n: document.querySelector('.ptribes').getAttribute('aria-label') }));
    ok(G.t.slice().sort().join() === want.slice().sort().join() && ['Северяне', 'Драконы', 'Ковен', 'Гильдия', 'Вампиры'].every((x) => G.n.includes(x)), `${L}: в партии — выбранные пять (${G.t.join()})`);
    await shot(page, name + '-heroes');
    await page.click(HERO_BTN); await until(page, () => App.screen === 'game');
    ok(await page.evaluate(() => App.view.me.shop.filter((m) => !m.sp).every((m) => tribesOf(CARD[m.id]).some((t) => t === 'ne' || App.ctrl.G.tribes.includes(t)))), `${L}: в таверне — существа этих фракций`);
    // рейтинговая и испытание дня — по-прежнему случайные
    const rnd = await page.evaluate(() => { const out = []; for (let i = 0; i < 4; i++) { App.ctrl.leave(); store.del('solo'); startRated(); out.push(App.ctrl.G.tribes.join()); } App.ctrl.leave(); store.del('solo'); const D = dailyGame(today(), '').tribes.join(); startDaily(); const same = App.ctrl.G.tribes.join() === D; App.ctrl.leave(); store.del('solo'); showMenu(); return [new Set(out).size, same]; });
    ok(rnd[0] > 1 && rnd[1], `${L}: рейтинговая партия и испытание дня выбор не слушают ${JSON.stringify(rnd)}`);
    ok(!errs.length, `${L}: без ошибок JS ${errs.join('; ')}`); await ctx.close();
  };
  // комната: выбирает хозяин, гость видит
  const room = async () => {
    const A = await open(393, 852), B = await open(852, 393), pages = [A.page, B.page];
    await fakeNet(A.ctx, pages); await fakeNet(B.ctx, pages); await installFake(A.page); await installFake(B.page);
    const H = A.page, G = B.page;
    await H.click('#mNet'); await H.fill('#nName', 'Аня'); await H.click('#nHost'); await until(H, () => App.screen === 'lobby');
    const code = (await H.textContent('.code')).trim();
    await G.click('#mNet'); await G.fill('#nName', 'Боря'); await G.fill('#nCode', code); await G.click('#nJoin'); await until(H, () => document.querySelectorAll('.pli').length === 2);
    await H.click('#lbTrSet button[data-s="own"]'); for (const x of ['pe', 'in', 'jp']) await H.click(`#lbTr button[data-t="${x}"]`);
    ok(await until(G, () => /Фракции: Драконы, Оборотни, Нежить, остальные — случайные/.test(document.body.textContent), null, 6000), 'комната: гость видит, какие фракции выбрал хозяин');
    await layout(H, 'комната: выбор фракций'); await shot(H, 'pick-room');
    await H.click('#lbGo');
    ok(await until(G, () => App.screen === 'heroes', null, 9000) && await G.evaluate(() => ['pe', 'in', 'jp'].every((t) => App.view.tribes.includes(t)) && App.view.tribes.length === 5), 'комната: выбранные фракции — в партии у гостя');
    ok(!A.errs.length && !B.errs.length, `комната: без ошибок JS ${A.errs.concat(B.errs).join('; ')}`); await A.ctx.close(); await B.ctx.close();
  };
  await Promise.all([one(393, 852, 'light'), one(852, 393, 'dark'), one(1440, 900, 'light')]);
  await Promise.all([one(667, 375, 'light'), one(834, 1194, 'dark'), room()]);
}

// «Испытание дня»: одна попытка, итог, второй игрок, брошенная партия
async function daily() {
  console.log('Испытание дня:');
  const one = async (w, h, scheme) => {
    const { ctx, page, errs } = await open(w, h, scheme);
    const L = `${w}×${h}`, name = `daily-${w}x${h}`;
    await page.evaluate(() => { showMenu(); window.__said = []; navigator.share = (x) => { window.__said.push(x.text); return Promise.resolve(); }; });
    await layout(page, `${L}: меню`);
    await shot(page, name + '-menu');
    await page.click('#mDay');
    await sleep(300);
    await layout(page, `${L}: окно испытания`);
    await shot(page, name + '-sheet');
    const r0 = await page.evaluate(() => store.get('rating', null));
    await page.click('#dyGo');
    await until(page, () => App.screen === 'heroes');
    ok(await page.evaluate(() => { const G = App.ctrl.G, D = dailyGame(today(), ''); return G.daily === today() && G.seed === D.seed && G.players[0].heroOpts.join() === D.players[0].heroOpts.join() && !G.rated; }), `${L}: партия — та самая, что у всех сегодня`);
    // герой ещё не выбран — попытка не потрачена
    await page.evaluate(() => { App.ctrl.leave(); showMenu(); startSolo(); App.ctrl.leave(); store.del('solo'); showMenu(); });
    ok(await page.evaluate(() => !dailyOf(today())), `${L}: вышли до выбора героя — попытка цела`);
    await page.click('#mDay'); await page.click('#dyGo');
    await until(page, () => App.screen === 'heroes');
    await page.click(HERO_BTN);
    await until(page, () => App.screen === 'game');
    await page.evaluate(() => { closeSheet(); App.ctrl.leave(); showMenu(); }); // в испытании со знамением его окно уже открыто
    ok(await page.evaluate(() => /ход 1/.test(document.querySelector('#mDay').textContent) && /испытание дня/.test(document.querySelector('#mCont').textContent)), `${L}: в меню — «Продолжить испытание дня»`);
    await page.click('#mDay'); await page.click('#dyGo');
    await until(page, () => App.screen === 'game');
    await page.evaluate(() => { const G = App.ctrl.G; G.players[0].bot = 3; finishGame(G); G.players[0].bot = 0; store.set('seen', { [App.ctrl.gid]: 999 }); App.ctrl.save(); App.update(); });
    ok(await until(page, () => App.screen === 'end' && !!document.querySelector('#eShare'), null, 6000), `${L}: итог испытания`);
    await layout(page, `${L}: итог испытания`);
    await shot(page, name + '-end');
    const x = await page.evaluate(() => dailyOf(today()));
    ok(x && x.p >= 1 && x.p <= 8 && await page.evaluate(() => store.get('daily', []).length === 1), `${L}: итог записан один раз (${x && x.p}-е место)`);
    ok(await page.evaluate((r) => JSON.stringify(store.get('rating', null)) === JSON.stringify(r), r0), `${L}: рейтинг не изменился`);
    await page.click('#eShare');
    const said = await page.evaluate(() => window.__said[0] || '');
    ok(said.includes(`${x.p}-е место`) && said.includes('Испытание дня'), `${L}: «Отправить итог» — ${said.replace('\n', ' / ')}`);
    await page.click('#eDay');
    await until(page, () => !!document.querySelector('.drv'));
    ok(await page.evaluate(() => !document.querySelector('#dyGo') && !!document.querySelector('#dyShare')), `${L}: второй раз сегодня не сыграть`);
    await page.click('.drv');
    await sleep(200);
    await layout(page, `${L}: место второго игрока`);
    await shot(page, name + '-rival');
    await page.click(`.places .btn[data-n="${x.p === 8 ? 7 : x.p + 1}"]`);
    await until(page, () => !!document.querySelector('.dscore'));
    ok(await page.evaluate((p) => { const s = document.querySelector('.dscore').textContent; return p === 8 ? /0 : 1/.test(s) : /1 : 0/.test(s); }, x.p), `${L}: счёт ведётся`);
    await sleep(200);
    await layout(page, `${L}: итоги испытаний`);
    await shot(page, name + '-list');
    // брошенная партия дня — худшее из возможных мест
    await page.evaluate(() => { closeSheet(); store.del('daily'); store.set('done', []); startDaily(); const G = App.ctrl.G; act(G, 0, { t: 'hero', id: G.players[0].heroOpts[0], pw: 0 }); App.ctrl.save(); App.ctrl.leave(); startSolo(); });
    ok(await page.evaluate(() => (dailyOf(today()) || {}).p === 8), `${L}: бросили — 8-е место`);
    // сыграли на другом устройстве, а итог ещё не пришёл
    await page.evaluate(() => { App.ctrl.leave(); store.del('solo'); store.del('daily'); store.set('done', [[dailySeed(today()), 1]]); showMenu(); dailySheet(); });
    ok(await page.evaluate(() => !document.querySelector('#dyGo')), `${L}: сыгранное на другом устройстве не начать снова`);
    ok(!errs.length, `${L}: без ошибок JS ${errs.join('; ')}`);
    await ctx.close();
  };
  await Promise.all([one(393, 852, 'light'), one(852, 393, 'dark'), one(834, 1194, 'light')]);
}

// читается ли текст и лежит ли экран на дереве (выполняется на странице)
const LOOK = () => {
  const rgb = (c) => { const m = c.match(/[\d.]+/g); if (!m) return null; const v = m.map(Number); if (/^color\(srgb/.test(c)) return [v[0] * 255, v[1] * 255, v[2] * 255, v[3] == null ? 1 : v[3]]; return [v[0], v[1], v[2], v[3] == null ? 1 : v[3]]; };
  const lum = (c) => { const f = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const over = (a, b) => a.slice(0, 3).map((x, i) => x * a[3] + b[i] * (1 - a[3]));
  // на чём лежит текст: ближайший сплошной фон или все цвета сплошного градиента; ничего нет — самое светлое место дерева
  const under = (el) => {
    const veil = [];
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e), stops = (s.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(rgb).filter(Boolean), c = rgb(s.backgroundColor);
      let base = null;
      if (stops.length && stops.every((x) => x[3] === 1)) base = stops; else if (c && c[3] === 1) base = [c]; else if (c && c[3] > 0) veil.push(c);
      if (!base && stops.length) veil.push(stops.reduce((m, x) => (x[3] < m[3] ? x : m))); // полупрозрачный градиент — по самому прозрачному месту
      if (base) return base.map((b) => veil.reduceRight((acc, v) => over(v, acc), b));
    }
    return [veil.reduceRight((acc, v) => over(v, acc), [122, 80, 46])];
  };
  const bad = [];
  for (const el of document.querySelectorAll('#app *, #sheet *')) {
    if (el.closest('.card, svg, .hp-port, [disabled], [hidden]') || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const b = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (!b.width || !b.height || s.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || +s.opacity < 0.5) continue;
    const px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.5 && +s.fontWeight >= 700), col = rgb(s.color);
    const k = Math.min(...under(el).map((u) => con(col, u)));
    if (k < (big ? 3 : 4.5) - 0.02) bad.push(`${(el.className || el.tagName).toString().slice(0, 14)} «${el.textContent.trim().slice(0, 14)}» ${k.toFixed(1)}`);
  }
  const pg = document.querySelector('.page'), t = getComputedStyle(document.querySelector('#table'));
  return { bad: [...new Set(bad)], wood: t.display !== 'none' && /blob:/.test(t.backgroundImage) && (!pg || (getComputedStyle(pg).backgroundImage === 'none' && rgb(getComputedStyle(pg).backgroundColor)[3] === 0)), body: rgb(getComputedStyle(document.body).backgroundColor)[3] === 0 };
};

// Поход (версия 47): карта, развилки, бой с капитаном, награды, события, торговец, сохранение, итог; карточки со всеми значками; облик зверя
async function trek() {
  console.log('Поход:');
  const one = async (w, h, scheme) => {
    const { ctx, page, errs } = await open(w, h, scheme), L = `${w}×${h}`, nm = `trek-${w}x${h}`;
    let shots = 0;
    const see = async (name, opts, dim) => { await page.evaluate(() => { hideToast(); }); await sleep(420); await layout(page, `${L}, поход, ${name}`, opts); const bad = await page.evaluate(LOOK); if (!dim) ok(!bad.bad.length, `${L}, поход, ${name}: текст читается ${bad.bad.slice(0, 5).join('; ')}`); await shot(page, `${nm}-${String(++shots).padStart(2, '0')}`); };
    const st = () => page.evaluate(() => App.ctrl && App.ctrl.G.trek ? [App.screen, App.ctrl.G.trek.st, App.ctrl.G.phase] : [App.screen]);
    await page.evaluate(() => { SET.mods = {}; showMenu(); });
    await see('меню'); await page.click('#mTrek'); await see('отряд и трудность');
    ok(await page.evaluate(() => document.querySelectorAll('#tkSq .chopt:not(.lock)').length === 3 && document.querySelectorAll('#tkSq .chopt').length === 10), `${L}: открыты три отряда из десяти`);
    await page.evaluate(() => document.querySelector('#tkSq .lock').click()); ok(await page.evaluate(() => document.querySelector('#tkSq [aria-pressed=true]').dataset.t) === 'no', `${L}: закрытый отряд не выбрать`);
    await page.click('#tkGo'); await until(page, () => App.screen === 'heroes'); await see('выбор героя'); await page.click(HERO_BTN);
    await until(page, () => App.screen === 'trek'); await see('развилка земель'); await page.click('.tland'); await until(page, () => !!document.querySelector('.tnode')); await sleep(900); await see('карта');
    // узлы не налезают друг на друга и не выходят за карту — на разных картах
    const over = await page.evaluate(() => { const G = App.ctrl.G, keep = JSON.stringify(G.trek), bad = []; for (let i = 0; i < 25; i++) { const t = Object.keys(TREK_LANDS)[i % 11]; G.trek.t = t; G.trek.at = null; G.trek.map = trekMap(rngFrom({ s: 100 + i }, 's'), t); trekScout(G); App.update();
      const M = document.querySelector('.tmap').getBoundingClientRect(), l = [...document.querySelectorAll('.tnode')].map((e) => { const a = [e.querySelector('i'), e.querySelector('span')].map((x) => x.getBoundingClientRect()); return { x: Math.min(a[0].left, a[1].left), r: Math.max(a[0].right, a[1].right), y: a[0].top, b: a[1].bottom, n: e.textContent, w: a[0].width, h: a[0].height }; });
      l.forEach((a, j) => { if (a.x < M.left - 1 || a.r > M.right + 1 || a.y < M.top - 1 || a.b > M.bottom + 1) bad.push(i + ' за краем ' + a.n); if (Math.abs(a.w - a.h) > 1) bad.push(i + ' не круглый'); l.forEach((c, k) => { if (k > j && Math.min(a.r, c.r) - Math.max(a.x, c.x) > 3 && Math.min(a.b, c.b) - Math.max(a.y, c.y) > 3) bad.push(i + ' ' + a.n + ' на ' + c.n); }); }); }
      G.trek = JSON.parse(keep); App.update(); return bad; });
    ok(!over.length, `${L}: узлы карты не налезают (25 карт) ${over.length} ${over.slice(0, 4).join('; ')}`);
    await page.click('.tnode.k-boss'); await see('босс'); ok(await page.evaluate(() => /Правило босса/.test(document.querySelector('#sheet').textContent) && !document.querySelector('#tkStep')), `${L}: правило босса видно заранее, сразу к нему не попасть`); await page.evaluate(() => closeSheet()); await sleep(350);
    // капитан на пути: герой, две особенности, отряд виден до боя
    await page.evaluate(() => { const G = App.ctrl.G, T = G.trek; G.round = 9; G.players[0].tier = 4; T.map[0][0].k = 'elite'; delete T.map[0][0].foe; trekScout(G); App.update(); }); await page.click('.tnode.next'); await see('капитан'); await page.click('#tkStep');
    await until(page, () => App.screen === 'game'); await sleep(1900); await page.evaluate(() => { closeSheet(); }); await see('таверна', { noButtons: 1 }); await tableFits(page, `${L}: таверна в походе`);
    ok(await page.evaluate(() => document.querySelectorAll('#lb .lbi').length === 2), `${L}: в списке — вы и враг`); await page.click('#lb .lbi.opp'); await see('враг'); await page.evaluate(() => closeSheet()); await sleep(300);
    await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.board = ['va_bat', 'iw_pup', 'dw_wall', 'nv_giant', 'ne_kraken'].map((id) => Object.assign(mkMinion(G, id, 0), { atk: 400, hp: 900 })); P.board[1].kw.were = 1; App.update(); }); await page.click('#bGo');
    await until(page, () => App.screen === 'fight', null, 12000); await sleep(900); await see('бой', { noButtons: 1 }, 1); ok(await page.evaluate(() => { const t = document.querySelector('.fight').textContent; return !/undefined|NaN|null/.test(t); }), `${L}: в бою нет пустых подписей`);
    const thru = async () => { for (let i = 0; i < 60 && (await st())[0] !== 'trek' && (await st())[0] !== 'trekend'; i++) { await page.evaluate(() => { for (const s of ['#fSkip', '#fNext', '#fGo']) { const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } }); await sleep(250); } };
    await thru(); ok((await st()).slice(0, 2).join() === 'trek,gift', `${L}: победа — выбор награды (${await st()})`); await see('награда'); await page.click('.tgift'); await page.click('#tkTake'); await until(page, () => App.ctrl.G.trek.st === 'map'); ok(await page.evaluate(() => App.ctrl.G.trek.coins >= 6 && document.querySelectorAll('.tnode.done').length === 1), `${L}: награда взята, узел пройден`);
    // перезагрузка: поход продолжается с того же места
    const was = await page.evaluate(() => JSON.stringify(App.ctrl.G)); await page.evaluate(() => { App.ctrl.leave(); showMenu(); }); ok(await page.evaluate(() => /глава|Продолж/i.test(document.querySelector('#mTrek').textContent + document.querySelector('.mbtns').textContent)), `${L}: в меню видно, что поход не закончен`); await see('меню, поход идёт');
    await page.goto(url + '?x=1'); await page.waitForFunction(() => typeof App !== 'undefined' && App.screen); await page.evaluate(() => { App.ctrl = null; trekMenu(); }); await see('продолжить'); await page.click('#tkCont'); ok(await page.evaluate((x) => { const a = JSON.parse(x), b = JSON.parse(JSON.stringify(App.ctrl.G)); delete a.mt; delete b.mt; return JSON.stringify(a) === JSON.stringify(b); }, was), `${L}: после перезагрузки поход тот же`);
    // узлы без боя: событие, торговец, привал, сокровищница
    for (const [k, name] of [['event', 'событие'], ['shop', 'торговец'], ['rest', 'привал'], ['chest', 'сокровищница']]) {
      await page.evaluate((k) => { const G = App.ctrl.G, T = G.trek; T.at = [0, 0]; T.map = trekMap(rngFrom({ s: 7 }, 's'), T.t); T.map[1].forEach((n) => { n.k = k; delete n.foe; }); T.coins = 12; trekScout(G); App.update(); }, k); await page.click('.tnode.next'); if (await page.$('#tkStep')) { await sleep(300); await page.click('#tkStep'); } await until(page, () => App.ctrl.G.trek.st !== 'map'); await see(name);
      if (k === 'shop') { const c0 = await page.evaluate(() => App.ctrl.G.trek.coins); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-buy]')].find((x) => !x.disabled); b.click(); }); await sleep(250); ok(await page.evaluate((c) => App.ctrl.G.trek.coins < c && App.ctrl.G.trek.goods.filter((x) => x.sold).length === 1, c0), `${L}: покупка за трофеи`); await page.click('#tkLeave'); } else { await page.click('.tgift'); await page.click('#tkTake'); }
      ok(await until(page, () => App.ctrl.G.trek.st === 'map', null, 4000), `${L}: ${name} — и снова карта`);
    }
    await page.evaluate(() => { const T = App.ctrl.G.trek; T.at = [1, 0]; App.update(); }); await page.click('#tkSquad'); await see('ваш отряд'); await page.evaluate(() => closeSheet()); await sleep(300); await page.click('#tkMods'); await see('Дары и сокровища'); await page.evaluate(() => closeSheet()); await sleep(300); await page.click('#tkMenu'); await see('меню похода'); await page.evaluate(() => closeSheet());
    // дальше поход проходит бот — на каждом шаге экран рисуется без ошибок
    const steps = await page.evaluate(async () => { const G = App.ctrl.G, rnd = rngFrom({ s: 9 }, 's').next; let n = 0; G.players[0].botSk = 0.95; G.players[0].botStyle = 'bal'; G.players[0].hp = 60; const bad = []; while (n < 250 && G.phase !== 'over' && trekStep(G, rnd)) { n++; store.set('seen', { [App.ctrl.gid]: 999 }); App.ctrl.save(); App.update(); closeSheet(); if (/undefined|NaN|\[object/.test(document.querySelector('#app').textContent)) bad.push(App.screen + ' ' + (G.trek.st || '')); if (n % 4 === 0) await new Promise((r) => setTimeout(r, 16)); } return [n, G.phase, bad.slice(0, 3)]; });
    ok(steps[1] === 'over' && !steps[2].length, `${L}: поход пройден до конца, шагов ${steps[0]} ${steps[2].join('; ')}`); ok(await until(page, () => App.screen === 'trekend', null, 5000), `${L}: итог похода`); await see('итог'); ok(await page.evaluate(() => !store.get('trek', null) && trekProg().hist.length === 1), `${L}: законченный поход записан и не возвращается`);
    // победа: корона, что открылось
    await page.evaluate(() => { startTrek('no', 1); const G = App.ctrl.G, T = G.trek, P = G.players[0]; App.ctrl.act({ t: 'hero', id: P.heroOpts[0], pw: 0 }); T.boss = ['b_lich', 'b_hag', 'b_moon', 'b_king']; T.ch = 3; T.win = 1; T.been = ['jp', 'az', 'in', 'ne']; P.place = 1; P.perks.push('l_moon', 'l_echo', 'l_mint'); G.round = 19; T.n.w = 15; G.phase = 'over'; store.set('seen', { [App.ctrl.gid]: 999 }); App.ctrl.save(); App.update(); }); await see('победа');
    ok(await page.evaluate(() => /Престол ваш/.test(document.querySelector('#app').textContent) && trekOpened('jp') && trekOpened('az') && trekTop(trekProg()) === 1), `${L}: победа открывает отряды и трудность`); await page.evaluate(() => { App.ctrl = null; trekMenu(); }); await see('отряды открыты');
    await page.evaluate(() => { startTrek('jp', 2); App.ctrl.act({ t: 'hero', id: App.ctrl.G.players[0].heroOpts[0], pw: 0 }); trekGiveUp(); }); ok(await page.evaluate(() => App.screen === 'trekend' && trekProg().hist.length === 3), `${L}: поход можно закончить раньше`); await see('поход закончен');
    await page.evaluate(() => { App.ctrl = null; showCatalog(showMenu, 'trek'); }); await see('справочник'); await page.evaluate(() => showRules(showMenu)); await see('правила');
    ok(!errs.length, `${L}: без ошибок JS ${errs.slice(0, 3).join('; ')}`); await ctx.close();
  };
  // карточки: сколько бы ни было свойств, все значки видны, не налезают ни друг на друга, ни на имя и числа
  const cards = async () => {
    const { ctx, page, errs } = await open(1440, 900);
    const r = await page.evaluate(async () => { const KS = KW_IDS.filter((k) => !['amb', 'taunt', 'shield', 'stealth'].includes(k)), bad = []; const box = document.createElement('div'); box.className = 'game'; box.style.cssText = 'position:fixed;inset:0;z-index:99;background:#345;display:block'; document.body.appendChild(box); let n = 0, mn = 99;
      for (const w of [58, 66, 80, 100, 130]) for (const k of [1, 2, 3, 4, 5, 6, 7, KS.length]) for (const x of [0, 1]) { const m = { u: 1, id: 'nv_viking', g: x, atk: 1234, hp: 5678, kw: {}, dr: [] }; KS.slice(0, k).forEach((q) => { m.kw[q] = 1; }); if (x) Object.assign(m, { eq: [{ id: 'it_sword', a: 1, h: 1, lv: 1 }], sc: ['sc_fire', 'sc_ice'], rel: [{ id: 'r_sword', lv: 1 }], fed: 1 });
        box.innerHTML = `<div style="position:absolute;left:200px;top:200px;--cw:${w}px;--w:${w}px;--h:${Math.round(w * 1.28)}px">${cardHTML(m)}</div>`; const c = box.querySelector('.card'); c.style.width = w + 'px'; c.style.height = w * 1.28 + 'px'; const C = c.getBoundingClientRect(), l = [...c.querySelectorAll('.kws > *')].map((e) => e.getBoundingClientRect()).filter((b) => b.width); n++;
        if (l.length < k) bad.push(`${w}/${k}/${x}: видно ${l.length}`); const nmB = c.querySelector('.nm').getBoundingClientRect();
        l.forEach((a, i) => { mn = Math.min(mn, a.width); if (a.left < C.left - 8 || a.right > C.right + 8 || a.top < C.top - 8 || a.bottom > nmB.top + 3) bad.push(`${w}/${k}/${x}: значок ${i} вне рисунка`); l.forEach((b, j) => { if (j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) bad.push(`${w}/${k}/${x}: ${i} на ${j}`); }); }); }
      box.remove(); return [n, bad, Math.round(mn)]; });
    ok(!r[1].length, `Карточки (${r[0]} видов): видны все значки, самый мелкий ${r[2]} px ${r[1].length} ${r[1].slice(0, 5).join('; ')}`);
    // облик зверя — у каждого существа свой рисунок, не такой, как обычный
    const b = await page.evaluate(() => { const l = CARD_LIST.filter((c) => !c.spell && !c.item && !c.scroll && !c.sp && FIGS[c.id] && c.atk != null), bad = []; for (const c of l) { let a, z; try { a = figSVG(c.id, 100); z = figSVG(c.id + '_b', 100); } catch (e) { bad.push(c.id + ': ' + e.message); continue; } if (!c.boss && (a === z || !/<svg/.test(z) || /undefined|NaN/.test(z))) bad.push(c.id); } return [l.length, bad]; });
    ok(b[0] > 150 && !b[1].length, `Облик зверя у каждого существа (${b[0]}) ${b[1].slice(0, 5).join('; ')}`); ok(!errs.length, `Карточки: без ошибок JS ${errs.slice(0, 3).join('; ')}`); await ctx.close();
  };
  await Promise.all([cards(), one(393, 852, 'light'), one(852, 393, 'dark'), one(667, 375, 'light')]);
  await Promise.all([one(375, 667, 'dark'), one(834, 1194, 'light'), one(1440, 900, 'dark')]);
}

async function look() {
  console.log('Единый вид:');
  const one = async (scheme, w, h) => {
    const { ctx, page, errs } = await open(w, h, scheme);
    const L = `${w}×${h} ${scheme}`;
    const see = async (name) => {
      await sleep(450);
      await shot(page, `look-${w}-${scheme}-${name}`);
      const r = await page.evaluate(LOOK);
      ok(r.wood && r.body, `${L}, ${name}: под экраном — деревянный стол`);
      ok(!r.bad.length, `${L}, ${name}: текст читается ${r.bad.slice(0, 6).join('; ')}`);
    };
    await until(page, () => /blob:/.test(getComputedStyle(document.querySelector('#table')).backgroundImage));
    await see('меню');
    const go = async (name, fn, arg) => { await page.evaluate(fn, arg); await see(name); };
    await go('рейтинг', () => showRating(showMenu));
    await go('правила', () => showRules(showMenu));
    await go('существа', () => showCatalog(showMenu, 'az'));
    await go('герои', () => showCatalog(showMenu, 'heroes'));
    await go('реликвии', () => showCatalog(showMenu, 'rel'));
    await go('гости', () => showCatalog(showMenu, 'guests'));
    await go('Гильдия', () => showCatalog(showMenu, 'me'));
    await go('испытание', () => { store.set('daily', [{ d: '2026-12-01', p: 2, h: 'marika', n: 13, t: 1, o: 5, ot: 2 }, { d: '2026-12-02', p: 7, h: 'hercules', n: 9, t: 3, o: 3, ot: 4 }, { d: '2026-12-03', p: 4, h: 'kazimir', n: 12, t: 5 }]); showMenu(); dailySheet(); });
    await go('испытание, место второго', () => { closeSheet(); dailyRival('2026-12-02', dailySheet); });
    await go('испытание сыграно', () => { closeSheet(); store.set('daily', [{ d: today(), p: 1, h: 'marika', n: 13, t: 1 }]); dailySheet(); });
    await page.evaluate(() => { store.del('daily'); closeSheet(); });
    await go('настройки', () => showSettings(showMenu));
    await go('сеть', () => netMenu('mqtt'));
    await go('новая партия', () => { showMenu(); SET.mods = { q: true, b: true }; SET.mset = 'own'; SET.tset = 'own'; SET.tpick = ['no', 'ce', 'rb']; newGameSheet(); });
    await go('рейтинговая', () => { closeSheet(); ratedSheet(); });
    await go('вопрос', () => { closeSheet(); confirmSheet('Сбросить рейтинг?', 'Рейтинг вернётся к 1000.', 'Сбросить', () => {}, true); });
    await go('облако', () => { closeSheet(); showMenu(); cloudSheet(); });
    await go('облако, ошибка', () => { document.querySelector('.cl-in').value = 'TEST-22'; document.querySelector('.cl-f button').click(); });
    await go('облако, вошли', () => { store.set('cloud', { code: 'TEST-2222', e: 'code' }); cloudSheet(); });
    await go('облако, отключить', () => document.querySelector('[data-cl=out]').click());
    await go('облако, в меню', () => { closeSheet(); showMenu(); });
    await go('две партии', () => { store.del('cloud'); startSolo(); const G = JSON.parse(JSON.stringify(App.ctrl.G)); G.seed++; clPend = { k: 'ask', solo: G, w: [0, 0, 0] }; clAsk(); });
    await go('выбор героя', () => { clPend = null; closeSheet(); startSolo(); });
    await go('фракции', () => document.querySelector('.ptribes').click());
    await page.evaluate(() => { closeSheet(); App.ctrl.act({ t: 'hero', id: App.ctrl.view().me.heroOpts[0], pw: 0 }); });
    await until(page, () => App.screen === 'game');
    await go('существо', () => { const G = App.ctrl.G, P = G.players[0]; P.disc = null; P.discQ = []; P.board = [mkMinion(G, 'iw_dire', 0)]; App.update(); closeSheet(); cardTap('board', P.board[0].u); });
    await go('соперник', () => { closeSheet(); playerInfo(1); });
    await go('новые карты', () => { closeSheet(); const G = App.ctrl.G, P = G.players[0]; P.board = ['dd_graverob', 'rb_king'].map((id) => mkMinion(G, id, 0)); P.hand = ['rb_archer', 'rb_cutthroat'].map((id) => mkMinion(G, id, 0)); P.shop = [mkMinion(G, 'va_ancient', 0)]; P.hp = 20; App.update(); closeSheet(); cardTap('shop', P.shop[0].u); });
    await go('Луна, Котёл, Кладбище', () => { closeSheet(); const G = App.ctrl.G, P = G.players[0]; G.tribes = ['in', 'az', 'jp', 'me', 'ce']; P.hp = 30;
      P.board = [mkMinion(G, 'az_xipe', 0), mkMinion(G, 'pe_ghoul', 0)]; P.board[0].sc = ['sc_fire']; P.board[1].fed = 1; P.board[1].eq = [{ id: 'it_sword', a: 3, h: 0, lv: 1 }, { id: 'it_mail', a: 0, h: 3 }, { id: 'it_banner', a: 1, h: 1 }];
      P.pot = [{ id: 'va_bat', a: 3, h: 4 }, { id: 'iw_pup', a: 2, h: 3 }]; P.grave = ['ne_kraken', 'jp_raiju', 'pe_ash'];
      P.hand = [{ u: G.uid++, id: 'sp_potion', sp: 1, a: 9, h: 12, br: ['va', 'in'], kx: ['shield'] }, { u: G.uid++, id: 'sc_mirror', sp: 1 }, { u: G.uid++, id: 'it_dagger', sp: 1 }]; App.update(); closeSheet(); });
    await go('запасы', () => stateSheet(App.view));
    await go('вещи и сытость', () => { closeSheet(); cardTap('board', App.ctrl.G.players[0].board[1].u); });
    for (const k of [0, 1, 2]) await go(['зелье', 'свиток', 'вещь'][k], (i) => { closeSheet(); cardTap('hand', App.ctrl.G.players[0].hand[i].u); }, k);
    await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; P.hand = ['rb_archer', 'rb_cutthroat'].map((id) => mkMinion(G, id, 0)); App.update(); });
    await go('Засада в руке', () => { closeSheet(); cardTap('hand', App.ctrl.G.players[0].hand[1].u); });
    await go('сводка', () => { closeSheet(); App.ctrl.G.mods = { h: true, g: true, q: true }; App.update(); closeSheet(); modsSheet(App.view); });
    await go('гость', () => { closeSheet(); const G = App.ctrl.G, P = G.players[0]; P.choice = null; G.guest = 'taxman'; offerGuest(G, P); App.sotWait = 0; App.update(); });
    await go('рост героя', () => { closeSheet(); const G = App.ctrl.G, P = G.players[0]; P.choice = null; offerGrow(G, P); App.sotWait = 0; App.update(); });
    await go('Подвиг', () => { closeSheet(); const G = App.ctrl.G; G.players[0].choice = null; offerQuests(G, G.players[0]); App.sotWait = 0; App.update(); });
    await go('итоги', () => { closeSheet(); const G = App.ctrl.G; for (const p of G.players) { p.place = p.pid + 1; p.alive = !p.pid; } G.phase = 'over'; showEnd(App.ctrl.view()); });
    ok(!errs.length, `${L}: без ошибок JS ${errs.join('; ')}`);
    await ctx.close();
  };
  await Promise.all([one('light', 393, 852), one('dark', 393, 852), one('light', 1440, 900)]);
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/`;
  put('2026-01-01·aaaaaaaa');
  browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const t0 = Date.now();
  // только часть проверок: node tools/check.js only=splash,views — так их можно запускать рядом в нескольких окнах
  const PARTS = { splash, views, wholeGame, modules, rating, spellsHand, portraitDrag, network, wifi, oldSaves, selfUpdate, polish, look, blood, mech, counters, pick, bonus, sync, anim, gear, daily, trek, heat };
  for (const x of ONLY) if (!PARTS[x]) throw new Error('нет такой части: ' + x + '. Есть: ' + Object.keys(PARTS).join(', '));
  for (const [k, fn] of Object.entries(PARTS)) if (ONLY.length ? ONLY.includes(k) : !(QUICK && k === 'wifi')) await fn();
  await browser.close();
  server.close();
  console.log(`\n${fails ? 'Не прошло: ' + fails : 'Всё прошло'} · ${Math.round((Date.now() - t0) / 1000)} с. Скриншоты — в .work/check/`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
