// ===================== УПРАВЛЕНИЕ ПАРТИЕЙ =====================
// Экран не трогает состояние партии напрямую: у него есть «пульт» App.ctrl с одинаковым видом
// для игры с ботами (партия на этом устройстве), для хозяина сетевой игры и для гостя.
//   ctrl.view() — что видит этот игрок; ctrl.act(действие) — сделать ход; ctrl.leave() — выйти.
// После каждого изменения пульт зовёт App.update().

function soloCtrl(G) {
  const c = {
    kind: 'solo', me: 0, G, gid: 'solo-' + G.seed,
    view: () => viewFor(G, 0),
    act(a) {
      const r = act(G, 0, a);
      if (r.ok && a.t === 'ready' && allReady(G)) {
        resolveRound(G);
        const P = playerOf(G, 0);
        if (!P.alive && G.phase !== 'over') finishGame(G);
      }
      if (r.ok) G.mt = Date.now(); // время последнего хода: по нему выбирается партия с двух устройств
      c.save();
      App.update(r);
      return r;
    },
    // рейтинговая партия: итог считается один раз, когда партия закончилась (G.rateRes)
    save() { if (G.phase === 'over') { if (G.rated) rateFinish(G); dailyFinish(G); soloDone(G); store.del('solo'); } else store.set('solo', G); },
    leave() { c.save(); App.ctrl = null; },
  };
  return c;
}

// партию доиграли или бросили: с другого устройства она уже не вернётся.
// Испытание дня без выбранного героя не отмечаем: его ещё можно сыграть
function soloDone(G) {
  if (!G || G.seed == null || dailyFresh(G)) return;
  const l = store.get('done', []);
  if (!l.some((x) => x[0] === G.seed)) store.set('done', l.concat([[G.seed, Date.now()]]).slice(-DONE_MAX));
}

// начинается новая партия — прежняя с ботами брошена: рейтинговой и «Испытанию дня» засчитывается худшее из возможных мест
function soloDrop() {
  const old = store.get('solo', null);
  if (old && gameOk(old)) { rateAbandon(old); dailyAbandon(old); }
  soloDone(old);
}
// что пропадёт, если начать новую партию
const dropText = (old) => `Сохранённая партия (ход ${old.round}) пропадёт.${old.rated ? ' Она рейтинговая: засчитается худшее из возможных мест.' : old.daily && !dailyFresh(old) ? ' Это «Испытание дня»: засчитается худшее из возможных мест.' : ''}`;

function startSolo() {
  soloDrop();
  const lvl = SET.bots;
  const names = BOT_NAMES.slice();
  const r = rngFrom({ s: newSeed() }, 's');
  r.shuffle(names);
  const players = [{ name: SET.name || 'Вы', bot: 0 }];
  for (let i = 0; i < 7; i++) players.push({ name: names[i], bot: lvl === 4 ? 1 + (i % 3) : lvl });
  const G = newGame({ players, mods: modsOpt(), pick: tribesOpt() });
  G.mt = Date.now();
  App.ctrl = soloCtrl(G);
  App.ctrl.save();
  App.update();
}

// незаконченные партии по правилам до версии 12 не продолжаются (решение владельца от 22.12.2026):
// убираем при запуске, рейтинг за них не меняется; в меню — одна строка, почему партии больше нет
function dropOldGames() {
  const old = (G) => !!G && (G.v || 1) < GAME_V;
  const was = [];
  if (old(store.get('trek', null))) { store.del('trek'); was.push('Поход'); }
  const s = store.get('solo', null);
  if (old(s)) { store.del('solo'); if (s.phase !== 'over') was.push(s.rated ? 'рейтинговая партия' : 'партия'); }
  const net = store.get('net', null);
  if (net && (old(net.G) || old(net.v))) store.del('net');
  // одной строкой — почему партии больше нет (рейтинг и открытое в Походе не тронуты)
  if (was.length) { const l = was.join(' и '); store.set('note', `${upFirst(l)} ${was.length > 1 ? 'закрыты' : was[0] === 'Поход' ? 'закрыт' : 'закрыта'}: в игре новые правила. Рейтинг не изменился${was.includes('Поход') ? ', открытое в Походе осталось' : ''}.`); }
}

function resumeSolo() {
  const G = store.get('solo', null);
  if (!gameOk(G) || G.phase === 'over') { store.del('solo'); return false; }
  App.ctrl = soloCtrl(G);
  App.update();
  return true;
}

// какой бой уже показан (чтобы после перезапуска не показывать его снова)
function seenFight(gid) { return store.get('seen', {})[gid] || 0; }
function markFight(gid, round) {
  const s = store.get('seen', {});
  s[gid] = round;
  const keys = Object.keys(s);
  if (keys.length > 20) delete s[keys[0]];
  store.set('seen', s);
}

// главный распределитель экранов: что показать по свежему виду партии
App.update = function (res) {
  const c = App.ctrl;
  if (!c) { showMenu(); return; }
  const v = c.view();
  if (!v || !v.me) { if (c.waitScreen) c.waitScreen(); return; }
  App.view = v;
  if (res && !res.ok && res.err) toast(res.err);
  if (App.screen === 'fight' && App.fightBusy) return; // бой ещё идёт — обновим экран после него
  if (v.phase === 'heroes') {
    if (!v.me.hero) showHeroPick(v); else showWaitHeroes(v);
    return;
  }
  if (App.eotBusy) return; // идёт показ «В конце хода» — бой покажем после него
  if (v.fight && v.fight.round > seenFight(c.gid)) {
    // идёт заставка при запуске — бой и «В конце хода» покажем, когда она уйдёт (иначе они прошли бы под ней)
    if (window.__SPLASH && window.__SPLASH.on) { window.__SPLASH.after(App.update); return; }
    const e = v.me.eot;
    if (e && e.round === v.fight.round && e.log && e.log.length && App.eotDone !== c.gid + ':' + e.round) { showEot(v); return; }
    showFight(v);
    return;
  }
  if (v.trek && v.phase !== 'recruit') { if (v.phase === 'over') showTrekEnd(v); else showTrek(v); return; } // Поход: карта между боями (68-trek)
  if (v.phase === 'over' || !v.me.alive) { showEnd(v); return; }
  showGame(v, res);
};
