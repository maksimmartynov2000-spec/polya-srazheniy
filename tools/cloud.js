// Проверки облака (57-cloud.js, 78-cloud-own.js) на подставном сервере (tools/cloud-mock.js): два устройства по очереди, порознь и сразу,
// партия на другом устройстве, рейтинг, части, обрыв связи, отключение и повторный вход, другая версия правил, прежние сохранения,
// обновление, вид. Настоящий сервер не трогает, коды вымышленные.
//   node tools/cloud.js [only=2,5] [-v]     снимки — в .work/cloud/
const { chromium } = require('playwright');
const { mock } = require('./cloud-mock.js');
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.resolve(__dirname, '..'), WORK = path.join(ROOT, '.work', 'cloud');
fs.mkdirSync(WORK, { recursive: true });
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let HTML10 = HTML; // своя страница части 10: она подменяет сборку, и страницы соседних частей не должны из-за этого обновиться
const server = http.createServer((q, r) => { const p = q.url.split('?')[0]; const t = p === '/' ? HTML : p === '/upd/' ? HTML10 : ''; r.writeHead(t ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); r.end(t); });
let fails = 0, oks = 0;
const { AsyncLocalStorage } = require('async_hooks'), CUR = new AsyncLocalStorage();
const ok = (c, t) => { if (c) { oks++; if (process.argv.includes('-v')) console.log('  ✓ ' + t); } else { fails++; const c = CUR.getStore(); if (c) c.bad++; console.log(`  ✗ ${c ? c.n + ': ' : ''}${t}`); } return !!c; };
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const A = 'TEST-2222', B = 'TEST-3333', OFF = 'TEST-4444', NAME = 'Щукарь'; // такого имени нет ни у ботов, ни у героев
const J = JSON.stringify;

(async () => {
  await new Promise((a) => server.listen(0, '127.0.0.1', a));
  const url = `http://127.0.0.1:${server.address().port}/`, br = await chromium.launch();
  const srv = (o) => mock(Object.assign({ codes: [A, B], off: [OFF], apps: ['pan'], max: 40000 }, o));
  // новое устройство: своё хранилище; S — сервер облака
  const dev = async (S, o = {}) => {
    const ctx = await br.newContext({ viewport: { width: o.w || 393, height: o.h || 852 }, hasTouch: true, colorScheme: o.dark ? 'dark' : 'light', locale: 'ru-RU', serviceWorkers: 'block' });
    await S.route(ctx); ctx.setDefaultTimeout(12000);
    await ctx.addInitScript((name) => {
      if (!localStorage.getItem('pan:settings')) localStorage.setItem('pan:settings', JSON.stringify({ name }));
      let hid = false;
      Object.defineProperty(document, 'hidden', { get: () => hid }); Object.defineProperty(document, 'visibilityState', { get: () => (hid ? 'hidden' : 'visible') });
      window.__hide = (v) => { hid = v; document.dispatchEvent(new Event('visibilitychange')); };
      window.__skip = (ms) => { const n = Date.now; Date.now = () => n() + ms; }; // часы вперёд
    }, o.name === undefined ? NAME : o.name);
    const p = await ctx.newPage(); p.errs = []; p.home = url + (o.upd ? 'upd/' : ''); p.on('pageerror', (e) => p.errs.push(String(e && e.stack || e)));
    if (o.init) await ctx.addInitScript(o.init);
    await load(p, o.splash); return p;
  };
  const load = async (p, splash) => { await p.goto(p.home + (splash ? '?splash=1' : '?v=1')); await p.waitForFunction(() => typeof App !== 'undefined' && App.screen); };
  const close = async (...ps) => { for (const p of ps) { ok(!p.errs.length, 'без ошибок JS ' + p.errs.slice(0, 2).join(' | ')); await p.context().close(); } };
  const login = (p, code, sure) => p.evaluate(([c, s]) => cloud.login(c, s), [code, sure]);
  const sync = (p, o) => p.evaluate(async (o) => { window.__skip(61000); await Promise.race([cloud.sync(o), new Promise((r, no) => setTimeout(() => no(new Error('облако ждёт: ' + App.screen + ' ' + !!App.eotBusy)), 12000))]); await new Promise((r) => setTimeout(r, 30)); }, o);
  const push = (p) => sync(p, {}), pull = (p) => sync(p, { read: 1 });
  const rec = (S, code) => { const d = S.db[(code || A) + '/pan']; return d && d.data ? JSON.parse(zlib.inflateSync(Buffer.from(d.data, 'base64url')).toString()) : null; };
  const get = (p, k) => p.evaluate((k) => store.get(k, null), k);
  const menu = (p) => p.evaluate(() => { closeSheet(); if (App.ctrl) App.ctrl.leave(); showMenu(); });
  // новая партия: герой выбран, стоим в таверне
  const start = (p, rated) => p.evaluate((rated) => {
    closeSheet(); (rated ? startRated : startSolo)();
    App.ctrl.act({ t: 'hero', id: App.ctrl.view().me.heroOpts[0], pw: 0 }); closeSheet(); return App.ctrl.G.seed;
  }, rated);
  // ход: купить и в бой; показ боя пропускаем
  const turn = (p, n) => p.evaluate(async (n) => {
    for (let k = 0; k < (n || 1) && App.ctrl.G.phase !== 'over'; k++) {
      const c = App.ctrl; c.G.players[0].hp = 60; // не выбыть случайно посреди проверки
      const pick = () => { for (let i = 0; i < 6; i++) { const me = c.view().me; if (!me.disc) break; c.act({ t: 'pick', u: me.disc[0].u }); } };
      pick(); const me = c.view().me; const m = (me.shop || []).find((x) => !x.sp); if (m) c.act({ t: 'buy', u: m.u }); pick();
      const h = c.view().me.hand[0]; if (h && !h.sp) c.act({ t: 'play', u: h.u }); pick();
      markFight(c.gid, c.G.round); c.act({ t: 'ready' }); closeSheet();
    }
    return App.ctrl.G.round;
  }, n);
  const finish = (p) => p.evaluate(() => { const G = App.ctrl.G; G.players[0].hp = 1; for (let i = 0; i < 40 && G.phase !== 'over'; i++) { const me = App.ctrl.view().me; if (me.disc) App.ctrl.act({ t: 'pick', u: me.disc[0].u }); markFight(App.ctrl.gid, G.round); App.ctrl.act({ t: 'ready' }); closeSheet(); } return { over: G.phase, res: G.rateRes }; });
  const sheet = (p, re, ms) => p.waitForFunction((re) => { const s = document.querySelector('#sheet'); return !s.hidden && new RegExp(re).test(s.textContent); }, re, { timeout: ms || 5000 }).then(() => true, () => false);
  // вопроса облака нет: ни окна, ни отложенного (clPend ждёт, пока закроют другое окно). Прочие окна игры не в счёт
  const noSheet = async (p) => { await nap(900); return p.evaluate(() => !clPend && !document.querySelector('#clHere, #clThere, #clGo, #clMenu')); };
  const solo = async (p) => { const G = await get(p, 'solo'); return G && [G.seed, G.round].join(); };
  const clean = (S) => Object.values(S.db).every((d) => !zlib.inflateSync(Buffer.from(d.data, 'base64url')).toString().includes(NAME));

  const ONLY = (process.argv.find((a) => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
  const jobs = [];
  const part = (name, fn) => { if (!ONLY.length || ONLY.includes(name.split('.')[0])) jobs.push([name, fn]); };

  part('1. Без кода — как раньше', async () => {
    const S = srv(), p = await dev(S);
    await start(p); await turn(p, 2);
    await p.evaluate(async () => { window.__hide(true); window.__hide(false); window.dispatchEvent(new Event('online')); await new Promise((r) => setTimeout(r, 400)); });
    ok(!S.log.length, 'в сеть ничего не уходит');
    ok(await p.evaluate(() => ['cloud', 'cldev', 'cljoin', 'clkeys'].every((k) => store.get(k, null) === null)), 'на устройстве ничего лишнего');
    await close(p);
  });

  part('2. Вход: код, ошибки, окно', async () => {
    const S = srv(), p = await dev(S);
    ok(await login(p, 'TEST-22') === 'form' && !S.log.length, 'неполный код в сеть не уходит');
    ok(await login(p, 'TEST-9999') === 'code' && await login(p, OFF) === 'off' && !await p.evaluate(() => cloud.on()), 'чужой и отключённый код не подходят');
    S.fail = 'net'; ok(await login(p, A) === 'net' && !await p.evaluate(() => cloud.on()), 'нет связи — не вошли'); S.fail = null;
    await p.click('#mCloud'); await p.fill('.cl-in', 'test 2222'); await p.click('.cl-f button');
    ok(await sheet(p, 'Сохранено в облаке'), 'вошли из окна в меню');
    await p.click('[data-cl=code]'); ok(await sheet(p, A), 'код можно посмотреть');
    await p.click('[data-cl=form]'); ok(await p.isVisible('.cl-in'), 'другой код можно ввести'); await p.click('[data-cl=back]');
    await p.click('[data-cl=out]'); await p.click('[data-cl=yes]'); ok(await p.isVisible('.cl-in') && !await p.evaluate(() => cloud.on()), 'отключили');
    const net = await get(p, 'dev');
    ok(S.log.every((x) => x.method === 'POST' && x.type.startsWith('text/plain') && x.device !== net) && new Set(S.log.map((x) => x.device)).size === 1, 'номер устройства у облака свой, не из сетевой игры');
    await close(p);
  });

  part('3. Продолжили на другом устройстве', async () => {
    const S = srv(), a = await dev(S), b = await dev(S, { name: 'Чижик' });
    await start(a); await turn(a, 2); await menu(a);
    await a.evaluate(() => { store.set('hintMin', true); store.set('net', { code: 'СЕТЬ' }); });
    ok(await login(a, A) === '' && await login(b, A) === '', 'оба вошли');
    ok(await solo(b) === await solo(a) && await b.evaluate(() => !!document.querySelector('#mCont')), 'партия есть на втором, в меню — «Продолжить»');
    ok(await b.evaluate(() => store.get('solo').players[0].name) === 'Чижик', 'имя в партии — здешнее');
    ok(await get(b, 'hintMin') === true && await get(b, 'net') === null, 'подсказки пришли, сетевая партия — нет');
    await b.click('#mCont'); await turn(b, 2); await push(b);
    ok(await noSheet(b), 'своя же партия вопросов не вызывает');
    await pull(a); ok(await solo(a) === await solo(b) && await noSheet(a), 'на первом (в меню) — свежая, без вопросов');
    ok(!/Чижик/.test(J(rec(S))) && clean(S) && !/СЕТЬ|theme|sound/.test(J(rec(S))), 'имён, настроек и сетевой партии в отправленном нет');
    // партия открыта на обоих: под руками не меняется, спрашиваем
    await a.click('#mCont'); await turn(b, 1); await push(b);
    const was = await solo(a); await a.evaluate(() => window.__hide(true)); await nap(200); await a.evaluate(() => { window.__skip(61000); window.__hide(false); });
    ok(await sheet(a, 'Какую партию продолжить') && await solo(a) === was, 'открытая партия не поменялась сама — вопрос');
    await a.screenshot({ path: path.join(WORK, 'ask.png') });
    await a.click('#clThere'); ok(await solo(a) === await solo(b) && await a.evaluate(() => App.screen === 'game' && App.ctrl.G.players[0].name) === NAME, 'выбрали из облака — играем её');
    // успели сходить раньше, чем облако ответило: чужое не затираем молча
    await turn(b, 1); await push(b); const far = await solo(b);
    await a.evaluate(() => { App.ctrl.act({ t: 'freeze' }); App.ctrl.G.mt += 9e6; App.ctrl.save(); }); await pull(a);
    ok(await sheet(a, 'Какую партию продолжить') && [rec(S).s.seed, rec(S).s.round].join() === far, 'и после поспешного хода — вопрос, в облаке партия цела');
    await a.click('#clHere'); await push(a); const now = await solo(a); await menu(b); await pull(b);
    ok(await solo(b) === now, 'выбрали здешнюю — она и на втором');
    ok(clean(S), 'имени в облаке нет'); await close(a, b);
  });

  part('4. Доиграли на одном: рейтинг одинаковый, партия не возвращается', async () => {
    const S = srv(), a = await dev(S), b = await dev(S);
    await start(a, true); await turn(a, 2); await login(a, A); await login(b, A);
    await b.click('#mCont'); await turn(b, 1); await push(b);
    const f = await finish(b); ok(f.over === 'over' && f.res, 'доиграли на втором'); await push(b);
    await pull(a);
    ok(await sheet(a, 'Партия уже закончена'), 'на первом она открыта — объяснили'); await a.screenshot({ path: path.join(WORK, 'done.png') });
    await a.click('#clMenu'); ok(await get(a, 'solo') === null && await a.evaluate(() => App.screen) === 'menu', 'и убрали');
    const [ra, rb] = [await get(a, 'rating'), await get(b, 'rating')];
    ok(J(ra) === J(rb) && ra.n === 1, `рейтинг одинаковый (${ra && ra.r})`);
    ok(J(await a.evaluate(() => ratingPool())) === J(await b.evaluate(() => ratingPool())), 'рейтинги ботов тоже');
    await pull(b); await pull(a); await push(a); ok(rec(S).s === null && await get(a, 'solo') === null, 'партия не вернулась');
    // бросили и начали новую — прежняя не возвращается
    const s1 = await start(a, true); await push(a); await menu(b); await pull(b); ok((await solo(b)).startsWith(s1 + ','), 'новая партия дошла');
    const s2 = await start(b, true); await push(b); await menu(a); await pull(a);
    ok((await solo(a)).startsWith(s2 + ',') && (await get(a, 'rating')).n === 2, 'начали новую — прежняя засчитана один раз и не вернулась');
    ok(J(await get(a, 'rating')) === J(await get(b, 'rating')), 'рейтинг снова одинаковый'); await close(a, b);
  });

  part('5. По партии на двух устройствах без связи', async () => {
    const S = srv(), a = await dev(S), b = await dev(S); await login(a, A); await login(b, A);
    S.fail = 'net';
    await start(a, true); await finish(a); await start(b, true); await finish(b);
    // на обоих доиграли одну и ту же партию
    const [x, y] = [await get(a, 'rating'), await get(b, 'rating')], want = 1000 + x.hist[0].d + y.hist[0].d;
    ok(x.n === 1 && y.n === 1, 'без связи каждый считает у себя'); await push(a); await push(b);
    ok(await a.evaluate(() => cloud.state[1]) === 'wait', 'видно, что ещё не отправлено');
    S.fail = null; await pull(a); await pull(b); await pull(a);
    const [ra, rb] = [await get(a, 'rating'), await get(b, 'rating')];
    ok(ra.n === 2 && ra.r === want && J(ra) === J(rb), `обе партии засчитаны: ${ra.r} = 1000 ${x.hist[0].d} ${y.hist[0].d}`);
    const w = S.writes().length; for (let i = 0; i < 3; i++) { await pull(a); await pull(b); }
    ok(S.writes().length === w, 'повторные чтения ничего не переписывают');
    // одна партия, доигранная на двух устройствах порознь
    await start(a, true); await turn(a, 1); await push(a); await pull(b); S.fail = 'net';
    await b.evaluate(() => resumeSolo()); await finish(a); await finish(b); S.fail = null; await pull(a); await pull(b); await pull(a);
    const [q, z] = [await get(a, 'rating'), await get(b, 'rating')]; ok(q.n === 3 && J(q) === J(z), 'одна партия, доигранная дважды, засчитана один раз');
    await close(a, b);
  });

  part('6. Первый вход: партия и здесь, и в облаке', async () => {
    for (const side of ['here', 'there']) {
      const S = srv(), a = await dev(S), b = await dev(S);
      const sa = await start(a); await turn(a, 1); await menu(a); await login(a, A); const sb = await start(b, side === 'there'); await turn(b, 2); await menu(b);
      await b.click('#mCloud'); await b.fill('.cl-in', A); await b.click('.cl-f button');
      ok(await sheet(b, 'Какую партию продолжить'), 'вопрос при входе'); ok(rec(S).s.seed === sa && (await solo(b)).startsWith(sb + ','), 'до ответа обе целы');
      if (side === 'here') await b.screenshot({ path: path.join(WORK, 'first.png') });
      await b.reload(); await b.waitForFunction(() => typeof App !== 'undefined' && App.screen); await b.evaluate(() => { if (window.__SPLASH && window.__SPLASH.on) window.__SPLASH.finish(); });
      ok(await sheet(b, 'Какую партию продолжить', 25000) && rec(S).s.seed === sa, 'перезапустили, не ответив, — спросит снова');
      await b.click(side === 'here' ? '#clHere' : '#clThere'); await push(b); await pull(a);
      if (await a.evaluate(() => sheetOpen())) await a.evaluate(() => (document.querySelector('#clGo') || document.querySelector('#clThere') || document.querySelector('#clMenu')).click());
      const win = side === 'here' ? sb : sa; ok((await solo(a)).startsWith(win + ',') && (await solo(b)).startsWith(win + ',') && rec(S).s.seed === win, 'осталась выбранная — везде: ' + side);
      ok(((await get(b, 'rating')) || { n: 0 }).n === 0 || !(await get(b, 'rating')).n, 'рейтинг выбором не меняется'); await close(a, b);
    }
  });

  part('7. Запись частями, одновременно, потерянный ответ', async () => {
    const S = srv({ part: 1000 }), a = await dev(S), b = await dev(S);
    await start(a, true); await turn(a, 6); await login(a, A); await login(b, A);
    ok(S.log.some((x) => x.part > 1) && await solo(a) === await solo(b), 'большая запись прочитана частями');
    await menu(a); await menu(b);
    const hist = (n, t) => ({ r: 1000 + n, n: 1, best: 1000 + n, hist: [{ t, g: t, place: 1, d: n, before: 1000, r: 1000 + n, opp: 1000, hero: 'zeus' }] });
    S.delay = 120; await a.evaluate((x) => store.set('rating', x), hist(10, 1000)); await b.evaluate((x) => store.set('rating', x), hist(20, 2000));
    await Promise.all([push(a), push(b)]); ok(S.log.some((x) => x.out === 'rev'), 'столкнулись'); S.delay = 0; await pull(a); await pull(b);
    ok((await get(a, 'rating')).r === 1030 && J(await get(a, 'rating')) === J(await get(b, 'rating')), 'обе записи сложились');
    S.fail = (x) => (x.write ? 'lost' : null); /* прежняя рейтинговая брошена + эта: 4 */ await start(a, true); await finish(a); await push(a); S.fail = null; await pull(a); await pull(a); await pull(b);
    ok((await get(a, 'rating')).n === 4 && J(await get(a, 'rating')) === J(await get(b, 'rating')) && await noSheet(a), 'ответ потерялся — ничего не задвоилось ' + J([(await get(a, 'rating')).n, (await get(b, 'rating')).n, await a.evaluate(() => [cloud.state, App.screen, document.querySelector('#sheet').textContent])]));
    // свои записи с потерянными ответами — не «чужая партия»
    await start(a); S.fail = (x) => (x.write ? 'lost' : null); await turn(a, 1); await push(a); await turn(a, 1); await push(a); S.fail = null; await turn(a, 1); await pull(a);
    ok(await noSheet(a) && await a.evaluate(() => cloud.state[0]) === 'ok', 'и вопросов о своей партии нет'); await close(a, b);
  });

  part('8. Отключили и вошли снова, другой код, свернули', async () => {
    const S = srv(), a = await dev(S); await start(a, true); await finish(a); await start(a); await turn(a, 1); await menu(a); await login(a, A);
    const was = J(S.db); await a.evaluate(() => cloud.out()); await turnIn(a); const n = S.log.length; await nap(200); ok(S.log.length === n, 'отключили — в сеть не ходит');
    await menu(a); ok(await login(a, A) === '' && J(S.db) !== was && (await get(a, 'rating')).n === 1 && await noSheet(a), 'вошли снова — ничего не удвоилось, своя партия без вопроса');
    ok(await login(a, B) === 'other' && await login(a, B, true) === '', 'другой код — переспрашивает'); ok(rec(S, B).r.n === 1, 'и прогресс добавился к нему');
    await a.evaluate(() => { store.set('rating', { z: Date.now() }); store.del('rbots'); }); await push(a); await pull(a);
    ok(!(await get(a, 'rating')).n && !rec(S, B).r.n, 'сброшенный рейтинг из облака не возвращается');
    await a.click('#mCont'); await turn(a, 1); const w = S.writes().length; await a.evaluate(() => window.__hide(true)); await nap(500);
    ok(S.writes().length > w && rec(S, B).s.round === (await get(a, 'solo')).round, 'свернули игру — записано сразу'); await close(a);
    async function turnIn(p) { await p.evaluate(() => resumeSolo()); await turn(p, 1); }
  });

  part('9. Партия другой версии правил', async () => {
    const S = srv(), a = await dev(S), b = await dev(S), c = await dev(S);
    await start(a, true); await finish(a); await start(a); await turn(a, 1); await menu(a);
    await a.evaluate(() => { const G = store.get('solo'); G.v = GAME_V + 1; G.mt = Date.now() + 5e6; window.__G = G; });
    await login(a, A);
    // запись, как её сделала бы следующая версия игры
    const d = rec(S); d.s = await a.evaluate(() => soloStrip(window.__G)); d.zz = { x: 1 }; S.db[A + '/pan'] = { rev: S.db[A + '/pan'].rev + 1, data: zlib.deflateSync(J(d)).toString('base64url') };
    await login(b, A); ok(await get(b, 'solo') === null && (await get(b, 'rating')).n === 1, 'партию не взяли, рейтинг пришёл');
    await start(c); await turn(c, 1); await menu(c); const mine = await solo(c); await login(c, A);
    ok(await solo(c) === mine && await noSheet(c), 'своя партия цела, вопроса нет'); await push(c); ok(rec(S).s.v === d.s.v && rec(S).zz, 'партия новой версии и незнакомые поля в облаке целы');
    d.v = 2; S.db[A + '/pan'] = { rev: 99, data: zlib.deflateSync(J(d)).toString('base64url') }; await pull(b); ok(await b.evaluate(() => cloud.state.join()) === 'new,bad', 'запись новой версии не трогаем, просим обновить игру');
    await b.evaluate(() => showMenu()); ok(await b.isVisible('#mCloud .clbad'), 'в меню — «!»');
    S.db[A + '/pan'] = { rev: 100, data: 'AAAA' }; await pull(b); ok(await b.evaluate(() => cloud.state[0]) === 'bad' && S.db[A + '/pan'].data === 'AAAA' && (await get(b, 'rating')).n === 1, 'испорченная запись: прогресс на месте');
    // пул ботов: прежний (поле b) не берём и убираем, свой — с номером версии, более новый не трогаем
    const e = await dev(S), q = await e.evaluate(() => [POOL_N, POOL_V]); S.db[A + '/pan'] = { rev: 101, data: zlib.deflateSync(J({ v: d.v - 1, r: d.r, e: d.e || [], s: null, b: Array(48).fill([777, 3]) })).toString('base64url') };
    await login(e, A); await start(e, true); await finish(e); await push(e);
    ok(rec(S).b === undefined && rec(S).q.v === q[1] && rec(S).q.r.length === q[0] && !rec(S).q.r.some((x) => x[0] === 777), 'пул ботов: прежний из облака не взят, записан нынешний'); 
    const nq = Object.assign(rec(S), { q: { v: q[1] + 1, r: [[900, 1]] } }); S.db[A + '/pan'] = { rev: 200, data: zlib.deflateSync(J(nq)).toString('base64url') };
    await pull(e); await start(e, true); await finish(e); await push(e); ok(rec(S).q.v === q[1] + 1 && rec(S).q.r.length === 1 && (await get(e, 'rbots')).length === q[0], 'пул более новой версии в облаке цел, здесь — свой');
    await close(a, b, c, e);
  });

  part('10. Прежние сохранения, заставка, обновление', async () => {
    const S = srv(), a = await dev(S, { upd: 1 }); await start(a, true); await finish(a); await start(a); await turn(a, 3); await menu(a);
    // как их писала версия 36: без времени хода и номеров партий
    const old = await a.evaluate(() => { const G = store.get('solo'), r = store.get('rating'); delete G.mt; r.hist.forEach((h) => delete h.g); localStorage.removeItem('pan:done'); store.set('solo', G); store.set('rating', r); return { G, r }; });
    await a.reload(); await a.waitForFunction(() => typeof App !== 'undefined' && App.screen);
    ok(await a.evaluate(() => App.screen !== 'menu' && App.ctrl.G.round) === old.G.round && J(await get(a, 'rating')) === J(old.r), 'сохранения версии 36 открываются'); await a.evaluate(() => window.__SPLASH && window.__SPLASH.on && window.__SPLASH.finish());
    await menu(a); await login(a, A); const b = await dev(S); await login(b, A); ok(await solo(b) === await solo(a) && J(await get(b, 'rating')) === J(await get(a, 'rating')), 'и переезжают');
    // под заставкой ставится свежая партия — без вопроса; на устройстве лежит прежняя
    await b.evaluate(() => resumeSolo()); await turn(b, 2); await push(b);
    await load(a, true); const sp = await a.evaluate(() => !!(window.__SPLASH && window.__SPLASH.on));
    await a.waitForFunction((r) => App.ctrl && App.ctrl.G.round === r, (await get(b, 'solo')).round, { timeout: 8000 }).catch(() => {});
    ok(sp && await a.evaluate(() => App.ctrl && App.ctrl.G.round) === (await get(b, 'solo')).round, 'при запуске под заставкой открывается свежая ' + J([sp, await solo(a), await solo(b), await a.evaluate(() => [App.screen, cloud.state, App.ctrl && App.ctrl.G.round, document.querySelector('#sheet').textContent])])); await a.evaluate(() => window.__SPLASH.on && window.__SPLASH.finish()); await nap(900); ok(await a.evaluate(() => { const s = document.querySelector('#sheet'); return s.hidden || !/Какую|законч/.test(s.textContent); }), 'вопроса нет');
    // обновление посреди отправки: неотправленное уйдёт после перезагрузки
    S.fail = 'net'; await turn(a, 1); await push(a); const r = await solo(a); S.fail = null;
    HTML10 = HTML10.replace(/(name="app-build" content=")[^"]*/, '$1' + '2030-01-01·bbbbbbbb');
    await a.evaluate(() => window.__upd.check()); await nap(300); await menu(a); await a.waitForFunction(() => window.__BUILD === '2030-01-01·bbbbbbbb', null, { timeout: 10000 }).catch(() => {}); await nap(1500);
    ok(await a.evaluate(() => window.__BUILD) === '2030-01-01·bbbbbbbb' && await solo(a) === r && [rec(S).s.seed, rec(S).s.round].join() === r && await a.evaluate(() => cloud.on()), 'обновилось само, вход на месте, неотправленное ушло'); await close(a, b);
  });

  part('11. Размер', async () => {
    const S = srv(), a = await dev(S); await start(a, true);
    const n = await a.evaluate(async () => {
      // самая большая партия: последние ходы, полный модуль; история — 100 партий
      const c = App.ctrl; for (let i = 0; i < 25 && c.G.phase !== 'over'; i++) { c.G.players.forEach((p) => { p.hp = 30; }); const me = c.view().me; if (me.disc) c.act({ t: 'pick', u: me.disc[0].u }); markFight(c.gid, c.G.round); c.act({ t: 'ready' }); closeSheet(); }
      const h = []; for (let i = 0; i < 100; i++) h.push({ t: 1.7e12 + i * 7654321, g: (Math.random() * 4e9) | 0, place: 1 + (i % 8), d: (i * 37) % 90 - 40, before: 1000 + i, r: 1001 + i, opp: 900 + i * 3, hero: Object.keys(HERO)[i % 50] });
      clQuiet = true; store.set('rating', { r: 1100, n: 100, best: 1200, hist: h }); ratingPool(); store.set('done', h.slice(0, 30).map((x) => [x.g, x.t])); store.set('daily', h.slice(0, 60).map((x, i) => ({ d: dayKey(x.t + i * 864e5), p: x.place, h: x.hero, n: 14, t: x.t, o: 3, ot: x.t + 5 }))); clQuiet = false; const t = performance.now(), d = clJoin(null), ms = performance.now() - t; return [(await cloudPack(JSON.stringify(d))).length, c.G.round, Math.round(ms)];
    });
    ok(n[0] < 32000, `поздняя партия (ход ${n[1]}) и 100 партий истории — ${n[0]} знаков из 40 000, сборка записи ${n[2]} мс`); console.log(`   размер: ${n.join(' / ')}`); await login(a, A); ok(rec(S).r.n === 100, 'и сохраняется'); await close(a);
  });

  part('12. Вид', async () => {
    for (const [nm, w, h, dark] of [['iphone', 393, 852, 0], ['iphone-dark', 393, 852, 1], ['se-land', 667, 375, 0], ['ipad', 834, 1194, 0]]) {
      const S = srv(), p = await dev(S, { w, h, dark }); await p.click('#mCloud'); await nap(500); await p.screenshot({ path: path.join(WORK, nm + '-form.png') });
      await p.fill('.cl-in', 'TEST-9999'); await p.click('.cl-f button'); await sheet(p, 'кода нет'); await p.fill('.cl-in', A); await p.click('.cl-f button'); await sheet(p, 'Сохранено'); await nap(300);
      const small = await p.evaluate(() => [...document.querySelectorAll('#sheet button, #sheet input')].filter((b) => b.getBoundingClientRect().height < 43.5).map((b) => b.textContent)); ok(!small.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#sheet').scrollWidth <= document.querySelector('#sheet').clientWidth), nm + ': помещается, кнопки не меньше 44 px ' + small);
      await p.screenshot({ path: path.join(WORK, nm + '-ok.png') }); await p.click('[data-cl=out]'); await p.screenshot({ path: path.join(WORK, nm + '-out.png') }); await p.evaluate(() => closeSheet()); await nap(400); await p.screenshot({ path: path.join(WORK, nm + '-menu.png') }); await close(p);
    }
  });

  part('13. Испытание дня', async () => {
    const S = srv(), a = await dev(S), b = await dev(S); await login(a, A); await login(b, A);
    await a.evaluate(() => { startDaily(); App.ctrl.act({ t: 'hero', id: App.ctrl.view().me.heroOpts[0], pw: 0 }); closeSheet(); }); await turn(a, 2); await menu(a); await push(a); await pull(b);
    ok(await b.evaluate(() => { const G = store.get('solo'); showMenu(); return G && G.daily === today() && /ход 3/.test(document.querySelector('#mDay').textContent); }), 'начатое испытание продолжается на другом устройстве');
    await b.evaluate(() => resumeSolo()); await finish(b); await menu(b); const x = (await get(b, 'daily'))[0]; await push(b); await pull(a);
    ok(x && J(await get(a, 'daily')) === J([x]) && !await get(a, 'solo'), `итог виден на обоих, партия не возвращается (${x && x.p}-е место)`);
    await a.evaluate((d) => { dailyRival(d, dailySheet); document.querySelector('.places [data-n="4"]').click(); closeSheet(); }, x.d); await push(a); await pull(b);
    ok((await get(b, 'daily'))[0].o === 4 && rec(S).y.length === 1, 'место второго игрока — тоже');
    ok(clean(S) && !J(rec(S).y).includes(NAME), 'имени игрока в облаке нет');
    await close(a, b);
  });

  // открыли испытание, но героя не выбрали: попытка не потрачена, чем бы ни кончился вопрос о партии
  const day = (p, hero) => p.evaluate((hero) => { closeSheet(); startDaily(); if (hero) { App.ctrl.act({ t: 'hero', id: App.ctrl.view().me.heroOpts[0], pw: 0 }); closeSheet(); } return App.ctrl.G.seed; }, hero);
  const canDay = (p) => p.evaluate(() => { closeSheet(); showMenu(); dailySheet(); const b = document.querySelector('#dyGo'), r = !!b && !/уже сыграно/.test(document.querySelector('#sheet').textContent) && !dailyList().length; closeSheet(); return r && b.textContent; });
  part('14. Испытание открыто, но не начато — обычная партия вместо него', async () => {
    for (const side of ['here', 'there']) {
      // here — испытание в облаке, обычная здесь; there — наоборот. Выбираем обычную
      const S = srv(), a = await dev(S), b = await dev(S);
      let so;
      if (side === 'here') { await day(a); so = await start(b); await turn(b, 1); } else { so = await start(a); await turn(a, 1); await day(b); }
      await menu(a); await login(a, A); await menu(b); await login(b, A);
      ok(await sheet(b, 'Какую партию продолжить'), side + ': вопрос'); await b.click(side === 'here' ? '#clHere' : '#clThere'); await push(b); await pull(a);
      ok(await noSheet(a) && await noSheet(b), side + ': повторно не спрашивает');
      ok((await solo(a) || '').startsWith(so + ',') && (await solo(b) || '').startsWith(so + ',') && rec(S).s.seed === so, side + ': обычная партия — везде');
      ok(await canDay(a) === 'Начать' && await canDay(b) === 'Начать', side + ': испытание можно начать на обоих устройствах');
      await pull(b); await push(a); ok(await noSheet(b) && await noSheet(a) && rec(S).s.seed === so && !rec(S).y.length, side + ': и потом не вернулось само');
      await close(a, b);
    }
  });
  part('16. Поход', async () => {
    const S = srv(), a = await dev(S), b = await dev(S); await login(a, A); await login(b, A);
    const go = (p, n) => p.evaluate(([n, now]) => { // часы страниц переводит sync, поэтому время хода — настоящее
      closeSheet(); if (!App.ctrl) startTrek('no', 1); const G = App.ctrl.G, r = rngFrom({ s: 5 }, 's').next; G.players[0].hp = 60; for (let i = 0; i < n && G.phase !== 'over'; i++) trekStep(G, r); G.mt = now; store.set('seen', { [App.ctrl.gid]: 999 }); App.ctrl.save(); App.update(); return G.seed; }, [n, Date.now()]);
    const tk = async (p) => { const G = await get(p, 'trek'); return G && [G.seed, G.round, G.trek.st, G.trek.coins].join(); };
    const sd = await go(a, 9), so = await a.evaluate(() => { App.ctrl.leave(); startSolo(); App.ctrl.act({ t: 'hero', id: App.ctrl.view().me.heroOpts[0], pw: 0 }); closeSheet(); return App.ctrl.G.seed; }); await menu(a); await push(a); await pull(b);
    ok(await tk(b) && await tk(a) === await tk(b) && (await solo(b)).startsWith(so + ','), 'на другом устройстве и поход, и партия — не мешают друг другу');
    ok(await b.evaluate((n) => { showMenu(); const t = document.querySelector('#mTrek').textContent; return /глава/.test(t) && resumeTrek() && App.ctrl.G.players[0].name === n; }, NAME), 'поход продолжается, имя — здешнее');
    // на b ушли дальше, a об этом узнаёт; у a поход открыт — под руками не меняется
    await go(b, 8); await menu(b); await push(b); await a.evaluate(() => resumeTrek()); const x = await tk(a); await pull(a); ok(await a.evaluate(() => [App.ctrl.G.seed, App.ctrl.G.round, App.ctrl.G.trek.st, App.ctrl.G.trek.coins].join()) === x, 'открытый поход облако не меняет');
    await a.evaluate(() => { App.ctrl = null; showMenu(); }); await pull(a); ok(await tk(a) === await tk(b), 'вышли в меню — поход тот, в котором ходили последним');
    // боссы и законченный поход
    await b.evaluate(() => { resumeTrek(); const T = App.ctrl.G.trek; T.boss = ['b_hag', 'b_moon']; App.ctrl.save(); trekGiveUp(); }); await menu(b); await push(b); await pull(a);
    ok(!await get(a, 'trek') && J(await get(a, 'trekp')) === J(await get(b, 'trekp')) && ['b_hag', 'b_moon'].every((x) => rec(S).p.boss.includes(x)), 'законченный поход не возвращается, побеждённые боссы — на обоих');
    await push(a); await pull(b); ok(!await get(b, 'trek') && !rec(S).k && rec(S).p.hist.length === 1 && rec(S).p.hist[0].g === sd, 'и потом тоже'); ok(clean(S), 'имени игрока в облаке нет');
    // по походу на двух устройствах без связи: остаётся последний, прогресс складывается
    const s1 = await go(a, 5); await a.evaluate(() => { App.ctrl.G.trek.boss = ['b_king']; App.ctrl.save(); }); await menu(a); await nap(30); const s2 = await go(b, 7); await menu(b); await push(a); await push(b); await pull(a);
    ok(s1 !== s2 && (await tk(a)).startsWith(s2 + ',') && await tk(a) === await tk(b) && await b.evaluate(() => ['b_hag', 'b_moon', 'b_king'].every((x) => trekProg().boss.includes(x))), 'два похода порознь: остаётся последний, боссы — все'); await close(a, b);
  });
  part('15. Начатое испытание не сменить на такое же с начала', async () => {
    // на втором устройстве без связи открыли то же испытание, героя не выбрали: начатое важнее, хотя оно и раньше
    for (const open of [false, true]) {
      const S = srv(), a = await dev(S), b = await dev(S), w = open ? 'открыто' : 'в меню'; await login(a, A); await login(b, A);
      const sd = await day(a, 1); await turn(a, 2); await menu(a);
      await day(b); if (!open) await menu(b);
      await push(a); await pull(b);
      if (open) { ok(await sheet(b, 'уже начато'), 'открыто: сказано, что испытание уже начато'); await nap(500); await b.screenshot({ path: path.join(WORK, 'day.png') }); await b.click('#clGo'); }
      await push(b); await pull(a);
      ok(await solo(a) === sd + ',3' && await solo(b) === sd + ',3' && rec(S).s.round === 3, w + ': начатое испытание цело на обоих');
      // то же с другой стороны: не начатое ушло в облако первым, начатое открыто
      const S2 = srv(), c = await dev(S2), d = await dev(S2); await login(c, A); await login(d, A);
      await day(c, 1); await turn(c, 2); if (!open) await menu(c);
      await day(d); await menu(d); await push(d); await pull(c); ok(await noSheet(c), w + ': про не начатое не спрашивает'); await push(c); await pull(d);
      ok(await solo(c) === sd + ',3' && await solo(d) === sd + ',3' && rec(S2).s.round === 3, w + ': начатое берут оба');
      await close(a, b, c, d);
    }
  });

  // части независимы — по четыре рядом
  const t0 = Date.now(), todo = jobs.slice();
  await Promise.all([0, 1, 2, 3].map(async () => { for (;;) { const j = todo.shift(); if (!j) return; const c = { n: j[0].split('.')[0], bad: 0 }; await CUR.run(c, async () => { try { await j[1](); } catch (e) { ok(false, `${j[0]}: ${String(e.stack || e).split('\n').slice(0, 4).join(' ')}`); } }); console.log(`${j[0]} — ${c.bad ? 'есть ошибки' : 'хорошо'}`); } }));
  await br.close(); server.close();
  console.log(`\n${fails ? 'Не прошло: ' + fails : 'Всё прошло'}: ${oks} проверок · ${Math.round((Date.now() - t0) / 1000)} с`); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
