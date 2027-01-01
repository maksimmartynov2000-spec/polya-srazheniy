// Нагрев и память: сколько процессора и памяти берёт страница, когда игрок ничего не делает, в бою и за долгую партию.
// Запуск: node tools/heat.js [idle|long] ; PAGE=путь/к/index.html — другая версия (сравнить «до» и «после»).
//   idle — меню после запуска, таверна в покое, бой: процессорные секунды на 10 секунд жизни страницы;
//   long — партия до 16-го хода: растут ли память, узлы и обработчики.
// Это Chromium с программной графикой, не iPhone: сравнивать можно версии между собой, а не с телефоном.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PAGE = process.env.PAGE || path.join(ROOT, 'index.html'), MODE = process.argv[2] || 'idle';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// процессы этого браузера — всё дерево от главного (у остальных папки профиля в командной строке нет)
function tree(dir) {
  const kids = {}, root = [];
  for (const d of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue;
    try {
      const pp = fs.readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' ')[1];
      (kids[pp] = kids[pp] || []).push(d);
      if (fs.readFileSync(`/proc/${d}/cmdline`, 'utf8').includes(dir)) root.push(d);
    } catch (e) { /* процесс уже закрылся */ }
  }
  const all = new Set(); const go = (d) => { if (!all.has(d)) { all.add(d); (kids[d] || []).forEach(go); } }; root.forEach(go);
  return [...all];
}
const each = (dir, fn) => tree(dir).reduce((s, d) => { try { return s + fn(d); } catch (e) { return s; } }, 0);
// память (PSS), МБ, и процессорное время, с
const pss = (dir) => Math.round(each(dir, (d) => +(/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${d}/smaps_rollup`, 'utf8')) || [0, 0])[1]) / 1024);
const cpuOf = (dir) => each(dir, (d) => { const s = fs.readFileSync(`/proc/${d}/stat`, 'utf8').split(') ')[1].split(' '); return (+s[11] + +s[12]) / 100; });
(async () => {
  const srv = http.createServer((q, r) => {
    const f = q.url.split('?')[0] === '/' ? PAGE : path.join(ROOT, path.basename(q.url.split('?')[0]));
    if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'image/png', 'Cache-Control': 'no-store' }); r.end(fs.readFileSync(f));
  });
  await new Promise((ok) => srv.listen(0, ok));
  const dir = fs.mkdtempSync('/tmp/heat-'), ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 852, height: 393 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = ctx.pages()[0], errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem('pan:hinted', 'true'); } catch (e) { /* */ } });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const cpu = () => cpuOf(dir);
  const m = async () => { await cdp.send('HeapProfiler.collectGarbage'); const o = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) o[x.name] = x.value; return o; };
  const arts = () => page.evaluate(() => ({ baked: [...ART_URL.values()].filter((u) => u.startsWith('blob:')).length, warm: typeof ART_WARM !== 'undefined' ? (ART_WARM.size ?? ART_WARM.length) : 0, anim: document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length, snd: SND.ctx ? SND.ctx.state : '—' }));
  const span = async (name, sec) => { const a = cpu(), t = Date.now(); await sleep(sec * 1000); const k = (Date.now() - t) / 1000, q = await arts(); console.log(`${name.padEnd(34)} процессор ${((cpu() - a) / k * 100).toFixed(0).padStart(4)} % · память ${pss(dir)} МБ · рисунков готово ${q.baked}, держим распакованными ${q.warm}, вечных анимаций ${q.anim}, звук ${q.snd}`); };
  await page.goto(`http://localhost:${srv.address().port}/`);
  await page.waitForFunction(() => typeof App !== 'undefined' && App.screen);
  await sleep(4000); await page.mouse.click(400, 200); await sleep(1500); await page.mouse.click(400, 200); await sleep(700);
  await page.evaluate(() => { newSeed = () => 20270101; }); // одна и та же партия у обеих версий
  const late = () => page.evaluate(() => {
    const G = App.ctrl.G, P = G.players[0]; P.disc = null; P.discQ = []; P.choice = null; closeSheet(); P.tier = 6; P.hp = 60; P.gold = 10;
    P.board = CARD_LIST.filter((c) => !c.token && c.tier >= 3 && G.tribes.some((t) => cardIs(c, t))).slice(0, 7).map((c, i) => { const x = mkMinion(G, c.id, i < 3 ? 1 : 0); x.kw.shield = i % 2; x.kw.poison = i === 1 ? 1 : 0; x.atk += 40; x.hp += 60; return x; }); App.update();
  });
  if (MODE === 'idle') {
    await span('меню сразу после запуска', 12);
    await page.evaluate(() => { startSolo(); const v = App.view; App.ctrl.act({ t: 'hero', id: v.me.heroOpts[0], pw: 0 }); });
    await sleep(2500); await late(); await sleep(1500);
    await span('таверна, игрок думает', 12);
    await span('таверна, ещё 12 с', 12);
    if (process.argv.includes('why')) { // кто тратит: выключаем по одному
      await page.evaluate(() => { bakeCalm = () => false; }); await sleep(1500); await span('  без подготовки рисунков', 10);
      await page.evaluate(() => SND.ctx && SND.ctx.suspend()); await sleep(300); await span('  и без звука', 10);
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important}' }); await sleep(300); await span('  и без вечных анимаций', 10);
    }
    await page.evaluate(() => App.ctrl.act({ t: 'ready' })); await sleep(3000);
    const m0 = await m(); await span('бой', 10); const m1 = await m(), d = (k) => (m1[k] - m0[k]).toFixed(2);
    console.log(`  главный поток за 10 с боя: всего ${d('TaskDuration')} с, скрипт ${d('ScriptDuration')}, стили ${d('RecalcStyleDuration')}, раскладка ${d('LayoutDuration')}; раскладок ${d('LayoutCount')}, пересчётов стилей ${d('RecalcStyleCount')}`);
  } else if (MODE === 'layers') { // слои, под которые браузер берёт видеопамять: сумма площадей × 4 байта × плотность экрана
    let top = { mb: 0, l: [] }, now = 0;
    cdp.on('LayerTree.layerTreeDidChange', ({ layers }) => { if (!layers) return; const l = layers.filter((x) => x.drawsContent), mb = l.reduce((q, x) => q + x.width * x.height * 36 / 1e6, 0); now = mb; if (mb > top.mb) top = { mb, l }; });
    await cdp.send('DOM.enable'); await cdp.send('LayerTree.enable');
    const nm = async (id) => { try { const o = await cdp.send('DOM.describeNode', { backendNodeId: id }); const A = o.node.attributes || [], g = (k) => { const i = A.indexOf(k); return i < 0 ? '' : A[i + 1]; }; return o.node.nodeName.toLowerCase() + (g('id') ? '#' + g('id') : '') + (g('class') ? '.' + g('class').split(' ').slice(0, 3).join('.') : ''); } catch (e) { return '?'; } };
    const say = async (w) => { const big = top.l.slice().sort((x, y) => y.width * y.height - x.width * x.height).slice(0, 7), t = []; for (const x of big) t.push(`${await nm(x.backendNodeId)} ${x.width}×${x.height}`); console.log(`${w.padEnd(26)} слоёв ${String(top.l.length).padStart(3)}, больше всего ${top.mb.toFixed(0)} МБ, в конце ${now.toFixed(0)} МБ\n    ${t.join('; ')}`); top = { mb: 0, l: [] }; };
    await page.evaluate(() => { document.documentElement; startSolo(); App.ctrl.act({ t: 'hero', id: App.view.me.heroOpts[0], pw: 0 }); }); await sleep(2500); await late(); await sleep(1500); top = { mb: 0, l: [] };
    await page.evaluate(() => App.update()); await sleep(5000); await say('таверна');
    await page.evaluate(() => { const G = App.ctrl.G; for (const p of G.players.slice(1)) p.board = G.players[0].board.slice(0, 6).map((x) => Object.assign({}, x, { u: G.uid++, atk: 30, hp: 50, kw: Object.assign({}, x.kw) })); App.ctrl.act({ t: 'ready' }); });
    await page.waitForFunction(() => App.screen === 'fight', null, { timeout: 20000 }); await sleep(25000); await say('бой, 25 с');
    await page.evaluate(() => { const b = document.querySelector('#fSkip'); if (b) b.click(); }); await sleep(4000); await say('итог боя');
  } else if (MODE === 'mem') {
    const game = async (w) => { await page.evaluate(() => { App.ctrl = null; startSolo(); App.ctrl.act({ t: 'hero', id: App.view.me.heroOpts[0], pw: 0 }); }); await sleep(2000); await late(); await page.evaluate(() => { bakeTouch = -1e9; }); await span(w, 20); };
    await game('первая партия, 20 с');
    await page.evaluate(() => { App.ctrl.leave(); showCatalog(); });
    const tabs = await page.evaluate(() => document.querySelectorAll('.cat-tabs button').length);
    for (let k = 0; k < tabs; k++) { await page.evaluate((n) => document.querySelectorAll('.cat-tabs button')[n].click(), k); await sleep(900); }
    await span(`справочник, пролистали ${tabs} вкладок`, 3);
    await game('вторая партия, 20 с');
    await page.goto('about:blank'); await sleep(1000); await page.goto(`http://localhost:${srv.address().port}/`); await page.waitForFunction(() => typeof App !== 'undefined' && App.screen);
    await span('второй запуск, сразу в таверну', 15);
  } else {
    await page.evaluate(() => { startSolo(); App.ctrl.act({ t: 'hero', id: App.view.me.heroOpts[0], pw: 0 }); });
    for (let r = 1; r <= 16; r++) {
      await page.evaluate(() => { const G = App.ctrl.G, P = G.players[0]; for (const p of G.players) if (p.alive) p.hp = 60; P.disc = null; P.discQ = []; P.choice = null; P.relq = []; closeSheet(); App.update(); });
      await late(); await sleep(300); await page.evaluate(() => App.ctrl.act({ t: 'ready' }));
      for (let k = 0; k < 40; k++) { await sleep(150); const s = await page.evaluate(() => { const b = document.querySelector('#fSkip'); if (b) b.click(); const c = document.querySelector('.result button'); if (c) c.click(); return App.screen + (App.eotShow || App.eotBusy ? '+' : ''); }); if (s === 'game' && k > 3) break; }
      if (r % 4 === 0 || r === 1) { const x = await m(), q = await arts(); console.log(`ход ${String(r).padStart(2)} (${await page.evaluate(() => App.screen)}, ${await page.evaluate(() => App.view.round)}): память ${pss(dir)} МБ · куча ${(x.JSHeapUsedSize / 1e6).toFixed(1)} МБ · узлов ${x.Nodes} · обработчиков ${x.JSEventListeners} · рисунков ${q.baked}/${q.warm}`); }
    }
  }
  if (errs.length) console.log('ошибки:', errs.slice(0, 3).join(' | '));
  await ctx.close(); srv.close();
})();
