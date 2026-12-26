// ===================== ИСПЫТАНИЕ ДНЯ: экран (версия 38) =====================
// Расчёты — 33-daily.js. Партия дня идёт как обычная партия с ботами (то же место хранения pan:solo), у неё G.daily — дата.
// Итог записывается один раз — когда партия закончилась или её бросили (тогда худшее из возможных мест).

const DAY_MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const dayName = (d) => { const [, m, x] = d.split('-'); return `${+x} ${DAY_MON[m - 1]}`; };
const dailyList = () => store.get('daily', []).filter(dailyOk);
const dailyOf = (d) => dailyList().find((x) => x.d === d) || null;
const today = () => dayKey(Date.now());
// партия дня, которую начали и не закончили
const dailyLive = () => { const G = store.get('solo', null); return gameOk(G) && G.phase !== 'over' && G.daily ? G : null; };

function dailyFinish(G) {
  if (!G || !G.daily || dailyOf(G.daily)) return;
  const me = G.players.find(isMe);
  if (!me || !me.place) return;
  store.set('daily', mergeDaily(dailyList(), [{ d: G.daily, p: me.place, h: me.hero, n: G.round, t: Date.now() }]));
}
// бросили партию дня (начали другую): худшее из возможных мест. Герой ещё не выбран — попытка не потрачена
function dailyAbandon(G) {
  if (!G || !G.daily || G.phase === 'over' || G.phase === 'heroes') return;
  abandonPlace(G);
  dailyFinish(G);
}

function startDaily() {
  soloDrop();
  const G = dailyGame(today(), SET.name);
  G.mt = Date.now();
  App.ctrl = soloCtrl(G);
  App.ctrl.save();
  App.update();
}

// строка итога, которую отправляют друг другу: без имён
const dailyText = (x) => `Престол · Испытание дня, ${dayName(x.d)}\n${x.p}-е место из 8 · ${HERO[x.h] ? HERO[x.h].name : 'герой'} · ${x.n} ${plural(x.n, 'ход', 'хода', 'ходов')}`;
function dailyShare(x) {
  const text = dailyText(x);
  if (navigator.share) { navigator.share({ text }).catch(() => {}); return; }
  const done = () => toast('Итог скопирован — вставьте его в сообщение');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast(text, 6000)); else toast(text, 6000);
}

// отметить место второго игрока
function dailyRival(d, back) {
  const x = dailyOf(d);
  if (!x) return;
  const s = openSheet(`<h2>Место второго игрока</h2><p class="muted">Испытание дня, ${dayName(d)}. У вас — ${x.p}-е место. Какое у того, с кем вы соревнуетесь?</p>
    <div class="places">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<button type="button" class="btn${x.o === n ? '' : ' sec'}" data-n="${n}">${n}</button>`).join('')}</div>
    <div class="acts">${x.o ? '<button class="btn sec" id="drClear">Убрать</button>' : ''}<button class="btn sec" id="drBack">Назад</button></div>`);
  const put = (n) => { store.set('daily', dailyList().map((y) => (y.d === d ? Object.assign({}, y, { o: n, ot: Date.now() }) : y))); s.close(); back(); };
  $$('.places .btn', s.el).forEach((b) => b.addEventListener('click', () => put(+b.dataset.n)));
  if ($('#drClear')) $('#drClear').onclick = () => put(0);
  $('#drBack').onclick = () => { s.close(); back(); };
}

const dailyRow = (x) => `<div class="stand dday"><span class="pl">${x.p}</span>${heroPortrait(x.h)}<span class="nmx"><b>${dayName(x.d)}</b><span>${HERO[x.h] ? esc(HERO[x.h].name) + ' · ' : ''}${x.n} ${plural(x.n, 'ход', 'хода', 'ходов')}</span></span><button type="button" class="btn sec drv${x.o ? (x.p < x.o ? ' win' : x.p > x.o ? ' lose' : '') : ''}" data-d="${x.d}">${x.o ? `у второго ${x.o}-е` : 'место второго'}</button></div>`;

function dailySheet() {
  const d = today(), list = dailyList(), x = dailyOf(d), live = dailyLive(), own = live && live.daily === d;
  const set = dailySetup(d, ''), G0 = dailyGame(d, ''), sc = dailyScore(list), any = sc[0] + sc[1] + sc[2];
  // сыграли на другом устройстве, но итога здесь ещё нет
  const gone = !x && !own && store.get('done', []).some((y) => y[0] === set.seed);
  const mods = MOD_CHOICE.filter(([k]) => set.mods[k]).map(([, t]) => t.toLowerCase());
  const s = openSheet(`<h2>Испытание дня · ${dayName(d)}</h2>
    <p class="muted">Одна партия в день, одинаковая для всех: те же фракции, герои на выбор, соперники и правила. Попытка одна, рейтинг не меняется.</p>
    ${x ? `<div class="dres"><b class="serif">${x.p}-е место</b><span>${HERO[x.h] ? esc(HERO[x.h].name) + ' · ' : ''}${x.n} ${plural(x.n, 'ход', 'хода', 'ходов')}</span></div><p class="muted">Следующее испытание — завтра.</p>`
    : `<p><b>Фракции:</b> ${G0.tribes.map(tribeName).join(', ')}.</p><p><b>Дополнительно:</b> ${mods.join(', ')}.</p>${gone ? '<p class="hint">Сегодняшнее испытание уже сыграно на другом устройстве.</p>' : ''}`}
    ${list.length ? `<h3 class="modh">Итоги</h3>${any ? `<p class="dscore">Счёт: вы <b>${sc[0]}</b> : <b>${sc[2]}</b>${sc[1] ? `, вничью — ${sc[1]}` : ''}</p>` : '<p class="muted">Отправьте свой итог второму игроку, а его место отметьте здесь — появится счёт.</p>'}<div class="standings">${list.slice(-10).reverse().map(dailyRow).join('')}</div>` : ''}
    <div class="acts stick"><button class="btn sec" data-close>Закрыть</button>${x ? '<button class="btn" id="dyShare">Отправить итог</button>' : gone ? '' : `<button class="btn" id="dyGo">${own ? 'Продолжить · ход ' + live.round : 'Начать'}</button>`}</div>`);
  $$('.drv', s.el).forEach((b) => b.addEventListener('click', () => { s.close(); dailyRival(b.dataset.d, dailySheet); }));
  if ($('#dyShare')) $('#dyShare').onclick = () => dailyShare(x);
  if ($('#dyGo')) $('#dyGo').onclick = () => {
    s.close();
    if (own) { if (!resumeSolo()) showMenu(); return; }
    const old = store.get('solo', null);
    if (old && gameOk(old) && old.phase !== 'over') confirmSheet('Начать испытание?', dropText(old), 'Начать', startDaily, true); else startDaily();
  };
  return s;
}
// кнопка в меню: что сегодня с испытанием
function dailyBtn() {
  const x = dailyOf(today()), live = dailyLive(), own = live && live.daily === today();
  return `<button class="btn sec dayb" id="mDay">Испытание дня<small>${x ? `${x.p}-е место` : own ? `ход ${live.round}` : dayName(today())}</small></button>`;
}
