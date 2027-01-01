// ===================== ЗАПУСК, ОБНОВЛЕНИЕ В ФОНЕ, РАБОТА БЕЗ ИНТЕРНЕТА =====================
// В начале index.html лежит метка сборки <meta name="app-build">. При открытии, при возврате в приложение и раз в 10 минут
// скачиваем начало свежего index.html и сравниваем метки. Нашлась новая сборка — молча скачиваем её целиком и кладём
// в офлайн-копию (кэш, который отдаёт sw.js). Включается она сама, когда это не мешает: в меню, при возврате в приложение
// или при следующем запуске. Во время партии игра о ней молчит (решение владельца от 22.12.2026).
// Партия сохраняется после каждого действия, так что обновление ничего не теряет.

(() => {
  'use strict';
  const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
  window.__BUILD = BUILD;
  const UPD_ON = !!BUILD && BUILD !== 'dev' && /^https?:$/.test(location.protocol);
  const UPD_KEY = 'pan:upd';
  const UPD_CACHE = 'pan-v1'; // тот же, что в sw.js
  let updNew = null, updReady = null, updAt = 0, updBusy = false, updGoing = false, updLoading = null, hiddenAt = 0;

  // «занят»: идёт партия или бой, открыто окно, курсор в поле ввода
  window.appBusy = () => App.screen === 'game' || App.screen === 'fight' || App.screen === 'lobby' || App.screen === 'trekend' || sheetOpen() || !!App.ctrl && App.ctrl.kind !== 'solo';
  function isBusy() {
    const a = document.activeElement;
    if (a && (a.matches('input, textarea, select') || a.isContentEditable)) return true;
    try { return !!window.appBusy(); } catch (e) { return false; }
  }
  const updGet = () => { try { return JSON.parse(sessionStorage.getItem(UPD_KEY) || 'null'); } catch (e) { return null; } };
  const updPut = (v) => { try { if (v) sessionStorage.setItem(UPD_KEY, JSON.stringify(v)); else sessionStorage.removeItem(UPD_KEY); } catch (e) { /* нет хранилища */ } };

  async function updCheck(force) {
    if (!UPD_ON || updBusy || updGoing || (!force && Date.now() - updAt < 60000) || navigator.onLine === false) return null;
    updBusy = true; updAt = Date.now();
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const tm = setTimeout(() => ctl && ctl.abort(), 9000);
    let found = null;
    try {
      const r = await fetch(location.pathname + '?upd=' + Date.now(), { cache: 'no-store', headers: { Range: 'bytes=0-4095' }, signal: ctl ? ctl.signal : undefined });
      let txt = '';
      if (r.body && r.body.getReader && typeof TextDecoder === 'function') {
        const rd = r.body.getReader(), dec = new TextDecoder();
        while (txt.length < 16384) {
          const x = await rd.read();
          if (x.done) break;
          txt += dec.decode(x.value, { stream: true });
          if (/name="app-build" content="[^"]*"/.test(txt)) break;
        }
        try { rd.cancel(); } catch (e) { /* уже закрыт */ }
      } else txt = (await r.text()).slice(0, 16384);
      const m = (r.ok || r.status === 206) && txt.match(/name="app-build" content="([^"]+)"/);
      if (m && m[1] !== BUILD && m[1] !== 'dev') { found = updNew = m[1]; updLoad(m[1]).then((ok) => { if (ok) updTick(); }); }
    } catch (e) { /* нет связи — проверим в следующий раз */ }
    clearTimeout(tm); updBusy = false;
    return found;
  }
  // скачать сборку целиком и положить в офлайн-копию; повторно не качаем (её мог уже обновить и sw.js)
  function updLoad(build) {
    if (updReady === build) return Promise.resolve(true);
    if (updLoading) return updLoading;
    const good = (s) => s.slice(0, 16384).includes(`name="app-build" content="${build}"`) && /<\/html>\s*$/.test(s);
    updLoading = (async () => {
      const cache = typeof caches !== 'undefined' ? await caches.open(UPD_CACHE).catch(() => null) : null;
      const hit = cache && await cache.match('./');
      let txt = hit ? await hit.text() : '';
      if (!good(txt)) {
        const r = await fetch(location.pathname + '?upd=full' + Date.now(), { cache: 'no-store' });
        txt = r.ok ? await r.text() : '';
        if (!good(txt)) return false; // оборвалось или на сайте уже другая сборка — попробуем в следующий раз
      }
      if (cache) await cache.put('./', new Response(txt, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Pan-Build': encodeURIComponent(build) } }));
      updReady = build;
      return true;
    })().catch(() => false).then((ok) => { updLoading = null; return ok; });
    return updLoading;
  }
  // включить скачанную сборку, если это никому не помешает. back — человек только что вернулся в приложение
  function updTick(back) {
    if (!updReady || updGoing || drag) return;
    // идёт заставка — обновимся, когда она закончится (после перезагрузки с ?v= заставки нет)
    if (window.__SPLASH && window.__SPLASH.on) { window.__SPLASH.after(() => updTick()); return; }
    const tried = updGet();
    if (tried && tried.to === updReady && tried.n >= 2 && Date.now() - tried.at < 600000) return; // не вышло дважды — ждём следующего запуска
    const solo = !App.ctrl || App.ctrl.kind === 'solo';
    if (!isBusy() || (back && solo && App.screen === 'game' && !sheetOpen())) updGo();
  }
  function updGo() {
    if (!updReady || updGoing) return;
    updGoing = true;
    const tried = updGet();
    updPut({ to: updReady, at: Date.now(), n: tried && tried.to === updReady ? (tried.n || 0) + 1 : 1 });
    if (App.ctrl && App.ctrl.save) App.ctrl.save();
    const app = $('#app');
    if (app.animate) app.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
    setTimeout(() => location.replace(location.pathname + '?v=' + encodeURIComponent(updReady) + location.hash), 190);
  }
  window.__upd = {
    get build() { return BUILD; }, get on() { return UPD_ON; }, get found() { return updNew; }, get ready() { return updReady; },
    check: () => updCheck(true), busy: isBusy, tick: updTick,
    async manual() {
      if (!UPD_ON) { toast('Проверка работает только на сайте'); return; }
      toast('Проверяю…', 1200);
      const f = await updCheck(true);
      if (!f) { toast(navigator.onLine === false ? 'Нет интернета' : 'Это последняя версия'); return; }
      toast('Загружаю новую версию…', 6000);
      if (!await updLoad(f)) toast('Не получилось скачать — попробуйте позже');
    },
  };

  if (UPD_ON) {
    const was = updGet();
    if (was && was.to === BUILD) { updPut(null); setTimeout(() => toast('Приложение обновлено'), 500); }
    if (/[?&]v=/.test(location.search) && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* не страшно */ } }
    setTimeout(() => updCheck(true), 1500);
    setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') { hiddenAt = Date.now(); return; }
      // отлучались больше минуты, а сборка уже скачана — включаем её до того, как человек вернулся к игре
      if (hiddenAt && Date.now() - hiddenAt > 60000) updTick(true);
      updCheck(true);
    });
    window.addEventListener('pageshow', (e) => { if (e.persisted) updCheck(true); });
    window.addEventListener('online', () => updCheck(true));
    // работа без интернета
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // уходим из приложения — сохранить партию
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && App.ctrl && App.ctrl.save) App.ctrl.save(); });
  window.addEventListener('pagehide', () => { if (App.ctrl && App.ctrl.save) App.ctrl.save(); });

  // Закрылась ли игра сама (на iPhone — когда кончилась память): пока она на экране, в хранилище лежит отметка «живу»;
  // свернули или закрыли — отметку убираем. Нашлась при запуске — прошлый раз оборвался. Видно в «О приложении»; никуда не отправляется.
  const live = () => { if (document.visibilityState === 'visible') store.set('live', { t: LIVE_AT, at: Date.now(), s: App.screen, r: App.ctrl && App.view ? App.view.round : 0 }); };
  const LIVE_AT = Date.now(), cut = store.get('live', null);
  if (cut && cut.at) store.set('falls', store.get('falls', []).concat([{ at: cut.at, s: cut.s, r: cut.r || 0, m: Math.round((cut.at - cut.t) / 60000) }]).slice(-20));
  store.del('live');
  setInterval(live, 10000); setTimeout(live, 3000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) store.del('live'); else live(); });
  window.addEventListener('pagehide', () => store.del('live'));

  applyTheme();
  // рисунки карточек — заранее, в фоне (под заставкой, пока меню или первые секунды партии)
  const art = new Promise((ok) => setTimeout(() => { let p = null; try { p = preloadArt(); } catch (e) { /* не страшно */ } ok(p); }, 300)).then((p) => p);
  dropOldGames();
  // запоминаем, куда вернуться: незаконченная партия с ботами открывается сразу
  const solo = store.get('solo', null), trek = trekLive();
  if (trek && store.get('autoResume', true) && !location.hash.includes('menu') && !(gameOk(solo) && solo.phase !== 'over' && (solo.mt || 0) > (trek.mt || 0))) { if (!resumeTrek()) showMenu(); }
  else if (gameOk(solo) && solo.phase !== 'over' && store.get('autoResume', true) && !location.hash.includes('menu')) { if (!resumeSolo()) showMenu(); }
  else showMenu();
  cloud.start(); // прогресс по личному коду (78-cloud-own); без кода в сеть не ходит
  // заставка (src/splash.js) ждёт, пока игра запустилась и всё подготовлено под ней: рисунки раскодированы, шрифты готовы;
  // рисунки ждём не дольше 8 с: карта без готовой картинки показывается своим SVG
  if (window.__SPLASH && window.__SPLASH.load) {
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => null) : null;
    window.__SPLASH.load(Promise.race([Promise.all([art, fonts]), new Promise((ok) => setTimeout(ok, 8000))]));
  }
})();
