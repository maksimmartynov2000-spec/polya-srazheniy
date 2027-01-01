// ===================== МЕНЮ, ГЕРОИ, ИТОГИ, ПРАВИЛА, СПРАВОЧНИК, НАСТРОЙКИ =====================

GLYPH.logo = '<path d="M8 36L5 14l10 8 9-14 9 14 10-8-3 22z" class="fo"/><path d="M8 36h32v6H8z"/><circle cx="24" cy="7" r="2" class="f"/><circle cx="5" cy="13" r="2" class="f"/><circle cx="43" cy="13" r="2" class="f"/><circle cx="24" cy="28" r="3" class="f"/>';

// веер в меню: пять сильных карт разных фракций — новые при каждом запуске игры, пока игра открыта — одни и те же
function menuFan() {
  if (!App.fan) {
    const r = rngFrom({ s: newSeed() }, 's');
    const tr = r.shuffle(TRIBE_IDS.slice()).slice(0, 5);
    App.fan = tr.map((t) => r.pick(POOL_IDS.filter((id) => CARD[id].tribe === t && CARD[id].tier >= 4)));
  }
  return `<div class="fan">${App.fan.map((id, i) => cardHTML({ id, u: 0, atk: CARD[id].atk, hp: CARD[id].hp, g: 0, kw: {} }, { plain: 1 }).replace('<div class="card', `<div style="--i:${i - 2};--n:${i}" class="card`)).join('')}</div>`;
}

function showMenu() {
  App.ctrl = null;
  const solo = store.get('solo', null);
  const hasSolo = !!(gameOk(solo) && solo.phase !== 'over');
  const net = store.get('net', null);
  const note = store.get('note', ''); // почему закрыта прежняя партия (dropOldGames) — пока не нажмёте любую кнопку
  const el = show('menu', `<div class="page menu"><div class="wrap">
    <div class="logo">${menuFan()}${glyph('logo', 'mark')}<h1 class="serif">Престол</h1><p>Таверна десяти фракций: собери войско — и в бой за престол</p>${ratingPlaque()}</div>
    <div class="mbtns">
      ${note ? `<p class="mnote" id="mNote">${esc(note)}</p>` : ''}
      ${hasSolo ? `<button class="btn" id="mCont">Продолжить ${solo.daily ? 'испытание дня' : solo.rated ? 'рейтинговую партию' : 'партию'} · ход ${solo.round}</button>` : ''}
      ${net ? `<button class="btn" id="mNetCont">Вернуться в сетевую игру · ${esc(net.code || '')}</button>` : ''}
      <div class="row2"><button class="btn${hasSolo || net ? ' sec' : ''}" id="mRated">Рейтинговая партия</button><button class="btn sec" id="mNew">Партия с ботами</button></div>
      <div class="row2">${trekBtn()}${dailyBtn()}</div>
      <div class="row2"><button class="btn sec" id="mNet">Игра по сети</button><button class="btn sec" id="mWifi">По Wi‑Fi</button></div>
      <div class="row2"><button class="btn sec" id="mRules">Как играть</button><button class="btn sec" id="mCat">Существа</button></div>
      <div class="row2"><button class="btn ghost" id="mSet">Настройки</button>${cloudBtn()}</div>
    </div>
    <div class="ver"><span id="ver">Версия ${APP_VER}</span> <button class="btn ghost" id="mUpd">проверить обновление</button></div>
  </div></div>`);
  if (note) $('.mbtns', el).addEventListener('click', (e) => { if (e.target.closest('button')) store.del('note'); });
  if ($('#mCont')) $('#mCont').onclick = () => { if (!resumeSolo()) showMenu(); };
  if ($('#mNetCont')) $('#mNetCont').onclick = () => netResume();
  $('#mNew').onclick = newGameSheet;
  $('#mRated').onclick = ratedSheet;
  $('#mDay').onclick = dailySheet;
  $('#mTrek').onclick = trekMenu;
  $('#mRate').onclick = () => showRating(showMenu);
  $('#mNet').onclick = () => netMenu('mqtt');
  $('#mWifi').onclick = () => netMenu('wifi');
  $('#mRules').onclick = () => showRules(showMenu);
  $('#mCat').onclick = () => showCatalog(showMenu);
  $('#mCloud').onclick = cloudSheet;
  $('#mSet').onclick = () => showSettings(showMenu);
  $('#mUpd').onclick = () => { if (window.__upd) window.__upd.manual(); };
  return el;
}

const BOT_CHOICE = [[1, 'Лёгкие'], [2, 'Средние'], [3, 'Сильные'], [4, 'Вперемешку']];
function segHTML(id, opts, cur) {
  return `<div class="seg n${opts.length}" id="${id}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
}
// дополнительные правила: шесть переключателей (SET.mods) и готовые наборы (SET.mset): без правил, все шесть, случайные три, свой набор
const MOD_CHOICE = [['q', 'Подвиги', 'на 3-м ходу — задача с наградой: лёгкая, средняя или трудная'], ['b', 'Дары', 'на 6-м и 9-м ходу — бонус за золото'], ['o', 'Знамения', 'особое правило для всех; второе — на 8-м ходу'], ['r', 'Реликвии', 'на 4, 7 и 10-м ходу — предмет на существо'],
  ['h', 'Рост героя', `на ${GROW_ROUND}-м ходу — одно из двух улучшений силы героя`], ['g', 'Гость таверны', `с ${GUEST_FROM}-го хода каждые ${GUEST_EVERY} хода — предложение от проезжего`]];
const setMods = () => (SET.mods = Object.fromEntries(MOD_KEYS.map((k) => [k, !!(SET.mods && SET.mods[k])])));
const MOD_SETS = [['none', 'Классика', 'Только таверна и бой'], ['all', 'Всё включено', 'Все шесть правил'], ['rnd', 'Случайные три', 'Каждую партию — другие'], ['own', 'Свой набор', '']];
// какой набор выбран; у прежних настроек набора нет — определяем по переключателям
function modSet() {
  if (!SET.mset) { const m = setMods(), n = MOD_KEYS.filter((k) => m[k]).length; SET.mset = !n ? 'none' : n === MOD_KEYS.length ? 'all' : 'own'; }
  return SET.mset;
}
const ownNote = () => { const m = setMods(), l = MOD_CHOICE.filter(([k]) => m[k]).map(([, t]) => t); return !l.length ? 'Выберите правила ниже' : l.length > 3 ? `${l.slice(0, 2).join(', ')} и ещё ${l.length - 2}` : l.join(', '); };
function modsHTML(id) {
  const m = setMods(), cur = modSet();
  return `<div class="modset" id="${id}Set">${MOD_SETS.map(([k, t, h]) => `<button type="button" data-s="${k}" aria-pressed="${k === cur}"><b>${t}</b><span>${h || ownNote()}</span></button>`).join('')}</div>`
    + `<div class="modtg" id="${id}"${cur === 'own' ? '' : ' hidden'}>${MOD_CHOICE.map(([k, t, h]) => `<button type="button" data-k="${k}" aria-pressed="${!!m[k]}"><i></i><b>${t}</b><span>${h}</span></button>`).join('')}</div>`;
}
function bindMods(id, fn) {
  const box = $('#' + id), sets = $$('#' + id + 'Set button');
  sets.forEach((b) => b.addEventListener('click', () => {
    SET.mset = b.dataset.s;
    sets.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    box.hidden = SET.mset !== 'own';
    if (SET.mset === 'own' && box.scrollIntoView) box.scrollIntoView({ block: 'nearest', behavior: RM() ? 'auto' : 'smooth' });
    saveSettings();
    if (fn) fn();
  }));
  $$('#' + id + ' button').forEach((b) => b.addEventListener('click', () => {
    const m = setMods();
    m[b.dataset.k] = !m[b.dataset.k];
    b.setAttribute('aria-pressed', String(m[b.dataset.k]));
    $('[data-s="own"] span', $('#' + id + 'Set')).textContent = ownNote();
    saveSettings();
    if (fn) fn(m);
  }));
}
// какие правила включить в новой партии («Случайные три» — каждый раз другие)
function modsOpt() {
  const cur = modSet(), m = setMods();
  const on = cur === 'none' ? [] : cur === 'all' ? MOD_KEYS : cur === 'rnd' ? rngFrom({ s: newSeed() }, 's').shuffle(MOD_KEYS.slice()).slice(0, 3) : MOD_KEYS.filter((k) => m[k]);
  return on.length ? Object.fromEntries(MOD_KEYS.map((k) => [k, on.includes(k)])) : null;
}
// для комнаты: чем играем, словами
const modsLine = () => { const c = modSet(); return c === 'none' ? '' : c === 'rnd' ? 'три случайных правила' : c === 'all' ? 'все шесть правил' : MOD_CHOICE.filter(([k]) => setMods()[k]).map(([, t]) => t).join(', '); };

// фракции новой партии: случайные или свой выбор (SET.tset — 'own', SET.tpick — до пяти; недостающие — случайные).
// Для партии с ботами и комнаты; в рейтинговой и в испытании дня фракции всегда случайные
const TR_MAX = RULES.tribesPerGame;
const setPick = () => (SET.tpick = [...new Set(Array.isArray(SET.tpick) ? SET.tpick : [])].filter((t) => TRIBE_IDS.includes(t)).slice(0, TR_MAX));
const tribesOpt = () => (SET.tset === 'own' ? setPick().slice() : []);
const pickNote = () => { const l = setPick().map((t) => TRIBES[t].name); return !l.length ? 'Отметьте до пяти ниже' : l.length > 3 ? `${l.slice(0, 2).join(', ')} и ещё ${l.length - 2}` : l.join(', '); };
const pickCount = () => { const n = setPick().length; return !n ? 'Пока не отмечена ни одна — все пять будут случайными.' : n === TR_MAX ? 'Отмечены все пять.' : `Отмечено ${n} из ${TR_MAX}, остальные — случайные.`; };
function pickHTML(id) {
  const own = SET.tset === 'own', l = setPick();
  return `<div class="modset" id="${id}Set">${[['rnd', 'Случайные', 'Каждую партию — другие пять'], ['own', 'Свой выбор', pickNote()]].map(([k, t, h]) => `<button type="button" data-s="${k}" aria-pressed="${(k === 'own') === own}"><b>${t}</b><span>${h}</span></button>`).join('')}</div>`
    + `<div class="trpick" id="${id}"${own ? '' : ' hidden'}><div class="trg">${TRIBE_IDS.map((t) => `<button type="button" class="tr-${t}" data-t="${t}" aria-pressed="${l.includes(t)}" aria-label="${TRIBES[t].name}: ${esc(TRIBES[t].hint)}"><span class="pti">${glyph('t_' + t)}</span><b>${tribeShort(t)}</b></button>`).join('')}</div>`
    + `<p class="hint trn" aria-live="polite">${pickCount()}</p><div class="tracts"><button type="button" class="btn sec" data-a="fill">Дополнить случайными</button><button type="button" class="btn sec" data-a="clear">Снять все</button></div></div>`;
}
function bindPick(id, fn) {
  const box = $('#' + id), sets = $$('#' + id + 'Set button'), note = $('.trn', box), fill = $('[data-a="fill"]', box), clear = $('[data-a="clear"]', box);
  const draw = (say, only) => {
    const l = setPick();
    $$('.trg button', box).forEach((b) => b.setAttribute('aria-pressed', String(l.includes(b.dataset.t))));
    box.classList.toggle('full', l.length === TR_MAX);
    fill.disabled = l.length === TR_MAX; clear.disabled = !l.length;
    note.innerHTML = only ? say : (say ? say + ' ' : '') + pickCount();
    $('[data-s="own"] span', $('#' + id + 'Set')).textContent = pickNote();
  };
  const save = (l, say) => { SET.tpick = l; saveSettings(); draw(say); if (fn) fn(); };
  sets.forEach((b) => b.addEventListener('click', () => {
    SET.tset = b.dataset.s;
    sets.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    box.hidden = SET.tset !== 'own';
    if (!box.hidden && box.scrollIntoView) box.scrollIntoView({ block: 'nearest', behavior: RM() ? 'auto' : 'smooth' });
    saveSettings();
    if (fn) fn();
  }));
  $$('.trg button', box).forEach((b) => b.addEventListener('click', () => {
    const l = setPick(), t = b.dataset.t, say = `<b>${TRIBES[t].name}</b> — ${esc(TRIBES[t].hint)}.`;
    if (l.includes(t)) save(l.filter((x) => x !== t));
    else if (l.length < TR_MAX) save(l.concat(t), say);
    else draw('<b>Уже пять.</b> Чтобы взять другую, снимите одну из отмеченных.', true);
  }));
  fill.addEventListener('click', () => { const l = setPick(); save(l.concat(rngFrom({ s: newSeed() }, 's').shuffle(TRIBE_IDS.filter((t) => !l.includes(t)))).slice(0, TR_MAX)); });
  clear.addEventListener('click', () => save([]));
  draw();
}
// для комнаты: какие фракции выбрал хозяин, словами
const tribesLine = () => { const l = tribesOpt(); return !l.length ? '' : l.map((t) => TRIBES[t].name).join(', ') + (l.length < TR_MAX ? ', остальные — случайные' : ''); };

function bindSeg(id, fn) {
  const box = $('#' + id);
  $$('button', box).forEach((b) => b.addEventListener('click', () => {
    $$('button', box).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    fn(b.dataset.v);
  }));
}

function newGameSheet() {
  const s = openSheet(`<h2>Новая партия</h2>
    <div class="field"><label for="nmIn">Ваше имя</label><input type="text" id="nmIn" maxlength="16" placeholder="Вы" value="${esc(SET.name)}" autocomplete="off"></div>
    <div class="field"><label>Боты</label>${segHTML('botSeg', BOT_CHOICE, SET.bots)}<div class="hint">7 ботов. Сильные собирают связки и тройки, вовремя улучшают таверну и продумывают расстановку.</div></div>
    <div class="field"><label>Фракции</label>${pickHTML('ngTr')}</div>
    <div class="field"><label>Дополнительно</label>${modsHTML('ngMods')}</div>
    <div class="acts stick"><button class="btn sec" data-close>Отмена</button><button class="btn" id="ngGo">Начать</button></div>`);
  bindSeg('botSeg', (v) => { SET.bots = +v; saveSettings(); });
  bindPick('ngTr');
  bindMods('ngMods');
  $('#nmIn').addEventListener('input', (e) => { SET.name = e.target.value.trim().slice(0, 16); saveSettings(); });
  $('#ngGo').onclick = () => {
    $('#nmIn').blur();
    const go = () => { s.close(); startSolo(); };
    const old = store.get('solo', null);
    if (old && old.phase !== 'over') { s.close(); confirmSheet('Начать заново?', dropText(old), 'Начать', startSolo, true); } else go();
  };
}

// Фракции партии — видно ещё до первого хода (выбираются при создании партии).
// Узкая полоса «знак и имя»; о чём каждая фракция — по нажатию (на больших экранах видно сразу).
function tribeStrip(tribes) {
  if (!tribes || !tribes.length) return '';
  return `<button type="button" class="ptribes" data-tribes="${tribes.join()}" aria-label="Фракции в партии: ${tribes.map((t) => TRIBES[t].name).join(', ')}. Подробнее"><span class="ptl">${tribes.concat(['ne']).map((t) =>
    `<span class="ptr tr-${t}"><span class="pti">${glyph('t_' + t)}</span><span class="ptx"><b>${tribeShort(t)}</b><small>${esc(TRIBES[t].hint)}</small></span></span>`).join('')}</span></button>`;
}
function bindTribes(el) {
  $$('.ptribes', el).forEach((b) => b.addEventListener('click', () => openSheet(`<h2 class="serif">Фракции в партии</h2>${b.dataset.tribes.split(',').concat(['ne']).map((t) =>
    `<div class="ptrow tr-${t}"><span class="pti">${glyph('t_' + t)}</span><div><b>${TRIBES[t].name}</b><span>${esc(TRIBES[t].hint)}</span></div></div>`).join('')}<div class="acts stick"><button class="btn" data-close>Понятно</button></div>`)));
}

const powerCost = (P0, turn) => (P0.cost == null ? 'действует сама' : !P0.cost ? 'бесплатно' + (turn ? ', раз в ход' : '') : P0.cost + ' ' + plural(P0.cost, 'золотой', 'золотых', 'золотых') + (turn ? ', раз в ход' : ''));
function showHeroPick(v) {
  const el = show('heroes', `<div class="page hpick"><div class="wrap" style="max-width:980px">
    <div class="hptop"><div class="topbar">${BACK}<h1 class="serif">Выберите героя<span> и силу</span></h1></div>${tribeStrip(v.tribes)}</div>
    <div class="heroes">${v.me.heroOpts.map((id) => {
      const h = HERO[id];
      const head = `<div class="hhd">${heroPortrait(id)}<div><h3 class="serif">${esc(h.name)}</h3><div class="trb">${h.title ? esc(h.title) + ' · ' : ''}${tribeName(h.tribe)} · броня&nbsp;${h.armor || 0}</div></div></div>`;
      return `<div class="hcard two">${head}<div class="pws">${[h.power, h.power2].map((P0, i) =>
          `<button type="button" class="pwb" data-h="${id}" data-pw="${i}"><b>${esc(P0.name)}</b> <small>${powerCost(P0, true)}</small><span>${esc(P0.text)}</span></button>`).join('')}</div>${t7Note(h)}</div>`;
    }).join('')}</div>
    <p class="muted" style="margin-top:14px">Нажмите на силу, с которой хотите играть: у каждого героя их две. ${v.trek ? 'Все трое — из фракции вашего отряда.' : 'Двое из трёх — из фракций этой партии, третий — с силой, которая пригодится с любыми.'} Брать можно каких угодно существ.</p>
  </div></div>`);
  onBack(el, () => { App.ctrl.leave(); showMenu(); });
  bindTribes(el);
  $$('.pwb', el).forEach((b) => b.addEventListener('click', () => App.ctrl.act({ t: 'hero', id: b.dataset.h, pw: +b.dataset.pw })));
}

// герой открывает себе 7-й уровень таверны
const t7Note = (h) => (h.t7 ? `<div class="pw t7"><i>Открывает себе 7-й уровень таверны (с ${RULES.t7Round}-го хода).</i></div>` : '');

function showWaitHeroes(v) {
  const left = v.players.filter((p) => !p.hero && !p.bot).map((p) => esc(p.name));
  const el = show('wait', `<div class="page"><div class="wrap"><div class="topbar">${BACK}<h1 class="serif">Ждём остальных</h1></div>
    <div class="panel"><p>Вы выбрали: <b>${esc(HERO[v.me.hero].name)}</b> · сила «${esc(powerOf(v.me.hero, v.me.pw).name)}».</p><p class="muted">Ещё выбирают героя: ${left.join(', ') || '—'}</p></div>${tribeStrip(v.tribes)}</div></div>`);
  onBack(el, () => { App.ctrl.leave(); showMenu(); });
  bindTribes(el);
}

function showEnd(v) {
  const me = v.me;
  const list = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.hp - a.hp);
  const over = v.phase === 'over';
  const c = App.ctrl;
  const rr = c.kind === 'solo' && c.G.rated ? rateFinish(c.G) : null;
  const rateLine = rr ? `<div class="rres"><b class="serif">${rr.r}</b> <span class="${rr.d >= 0 ? 'rup' : 'rdn'}">${rr.d >= 0 ? '+' : ''}${rr.d}</span> ${leagueTag(rr.r)}${rr.up ? `<div>${rr.up > 0 ? 'Новая лига' : 'Лига ниже'}: ${leagueOf(rr.r).name}</div>` : ''}${rr.calib ? `<div class="muted">Калибровка: ${Math.min(ratingState().n, RATING_CALIB)} из ${RATING_CALIB}</div>` : ''}</div>` : '';
  const dd = c.kind === 'solo' && c.G.daily ? (dailyFinish(c.G), dailyOf(c.G.daily)) : null; // «Испытание дня»
  const last = ((v.boards || {})[me.pid] || {}).board || []; // стол, с которым герой вышел в последний бой
  const el = show('end', `<div class="page"><div class="wrap">
    <div class="place${me.place === 1 ? ' win' : ''}">
      <div class="phero">${me.place === 1 ? glyph('logo', 'pcrown') : ''}${heroPortrait(me.hero)}<span class="pnum serif">${me.place || '—'}</span></div>
      <h1 class="serif">${me.place === 1 ? 'Победа!' : `${me.place || '—'}-е место`}</h1><div>${me.place === 1 ? 'Вы — последний герой на поле.' : `${HERO[me.hero] ? esc(HERO[me.hero].name) + ' · ' : ''}из ${v.players.length} героев`}</div>${over ? '' : '<p class="muted">Партия ещё идёт у других игроков.</p>'}${rateLine}${dd ? `<p class="muted">Испытание дня, ${dayName(dd.d)}</p>` : ''}</div>
    ${last.length ? `<div class="panel elast"><h2 class="serif">Ваш последний стол</h2><div class="ecards">${last.map((m) => cardHTML(m)).join('')}</div></div>` : ''}
    <div class="panel"><div class="standings">${list.map((p) => `<div class="stand${p.pid === me.pid ? ' me' : ''}"><span class="pl">${p.place || '·'}</span>${heroPortrait(p.hero)}<span class="nmx"><b>${esc(p.name)}</b><span>${HERO[p.hero] ? esc(HERO[p.hero].name) : ''}${p.alive ? ' · здоровье ' + p.hp : ''}${p.bot ? (p.rating != null ? ' · ' + p.rating : ' · бот') : ''}</span></span></div>`).join('')}</div></div>
    <div class="mbtns">${dd ? '<button class="btn" id="eShare">Отправить итог</button><button class="btn sec" id="eDay">Итоги испытаний</button>' : c.kind === 'solo' ? `<button class="btn" id="eNew">${c.G.rated ? 'Ещё рейтинговая' : 'Новая партия'}</button>` : ''}<button class="btn sec" id="eMenu">В меню</button></div>
  </div></div>`);
  $$('.ecards .card', el).forEach((x) => x.addEventListener('click', () => openSheet(infoHTML(last.find((m) => String(m.u) === x.dataset.u)) + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>')));
  // лютня и появление итогов — один раз за партию (по сети экран обновляется, пока доигрывают другие)
  if (me.place && App.endSnd !== c.gid) { App.endSnd = c.gid; setTimeout(() => sfx(me.place <= 4 ? 'feast' : 'dirge'), 350); endFx(el, me.place); }
  if ($('#eNew')) $('#eNew').onclick = () => { const rated = c.G && c.G.rated; App.ctrl = null; if (rated) startRated(); else startSolo(); };
  if ($('#eShare')) $('#eShare').onclick = () => dailyShare(dd);
  if ($('#eDay')) $('#eDay').onclick = () => { if (c.finish) c.finish(); else c.leave(); showMenu(); dailySheet(); };
  $('#eMenu').onclick = () => {
    if (c.kind === 'host' && !over) { confirmSheet('Партия ещё идёт', 'Вы ведёте эту партию: если выйти, остальные будут ждать вас. Вернуться можно из меню.', 'Выйти', () => { c.leave(); showMenu(); }); return; }
    if (c.finish) c.finish(); else c.leave();
    showMenu();
  };
  return el;
}

// появление итогов: портрет, за победу — корона сверху и искры, потом стол и места по одному
function endFx(el, place) {
  if (RM()) return; // «Уменьшение движения» — готовый экран
  const go = (x, from, delay, dur, easing) => x && x.animate([from, { opacity: 1, transform: 'none' }], { duration: dur, delay, easing: easing || 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  const port = $('.phero .hp-port', el);
  go(port, { opacity: 0, transform: 'scale(.5)' }, 120, 520, SPRING);
  go($('.pnum', el), { opacity: 0, transform: 'scale(0)' }, 420, 380, SPRING);
  go($('.pcrown', el), { opacity: 0, transform: 'translateY(-70px) rotate(-14deg)' }, 620, 560, SPRING);
  $$('.ecards .card', el).forEach((x, i) => go(x, { opacity: 0, transform: 'translateY(26px) scale(.8)' }, 500 + i * 60, 420));
  $$('.stand', el).forEach((x, i) => go(x, { opacity: 0, transform: 'translateX(-18px)' }, 600 + i * 45, 320));
  if (place === 1) setTimeout(() => { if (port.isConnected && App.screen === 'end') { const c = ctr(port); fxBurst(c.x, c.y - c.r.height * 0.4, '#FFD66B', 26, 130, 1100); fxRing(c.x, c.y, c.r.width * 1.9, 'rgba(255,205,90,.9)', 700, 5); } }, 900);
}

// фракции подробно — в «Как играть» и наверху вкладок справочника
const TRIBE_RULE = {
  no: '<b>Последний удар</b> — погибая, Северянин ещё раз бьёт того, кто его убил. Убило врага так — попадает в <b>Вальгаллу</b>. Когда ваш стол опустеет, все из Вальгаллы вернутся: атака прежняя, здоровье 1, и сразу атакуют. Раз за бой.',
  jp: '<b>Кладбище</b> — ваши павшие в бою копятся там до конца партии (десять самых сильных, призванные не в счёт). Некроманты <b>поднимают</b> самое сильное существо прямо в бою — с числами карты, без ваших усилений. Погибнув снова, оно рассыпается в прах.',
  az: `<b>Котёл</b> — кипит, пока на вашем столе есть Ковен. Каждая жертва (продажа тоже) идёт в Котёл, ${POT_NEED} жертвы — <b>зелье</b> в руке. Пьёт его только Ковен: половина суммарных атаки и здоровья жертв (числа с карт, без усилений) и подарок от каждой их фракции — Щит, Ярость, Возрождение…`,
  ce: `<b>Боевые свитки</b> — дайте свиток Магу: в начале следующего боя он его прочтёт — ударит огнём, заберёт у врага здоровье или свойства, бросится в атаку, вернёт врагу его же удар. Важно, кому дать: одни свитки помогают самому чтецу, другие — его соседям. Не больше ${SCROLL_MAX} на существо. А ещё Маги растут от заклинаний, которые вы применили.`,
  cn: '<b>Каменная кожа</b> — урон вдвое меньше (с округлением вверх: 5 → 3, 1 → 1). Задержанное копится как <b>Отдача</b> и прибавляется к следующему удару — в атаке или в ответ. <b>Руны</b> дают Каменную кожу другим.',
  me: `<b>Вещи</b> — мастера куют мечи и кольчуги (чем выше таверна, тем они лучше), а ещё вещи со своим приёмом: молот пробивает Щит, перстень передаёт вещи наследнику, кошель приносит золото; их надевают на любое существо, и они остаются с ним навсегда. Две одинаковые сливаются в <b>отличную</b> (ещё +${FINE}/+${FINE}), а целый набор на одном существе — <b>комплект</b> с особым приёмом.`,
  pe: `<b>Поглощение</b> — дракон забирает существо из витрины и получает половину его атаки и здоровья. Кто поел, тот <b>сыт</b>: в начале следующего боя он <b>дышит пламенем</b> на двух случайных врагов — по 1 урону за каждый уровень вашей таверны.`,
  in: `<b>Обращение</b> — впервые за бой получив рану, существо становится <b>зверем</b>: здоровье полное, атака вдвое больше. Каждый ${MOON_EVERY}-й ход — <b>полнолуние</b>: все с Обращением начинают бой зверями. Сколько до него, видно у витрины.`,
  rb: `<b>Засада</b> — такое существо держат в руке: в бою оно само выходит на место погибшего. За бой — не больше ${AMB_MAX}, по порядку в руке слева направо. Каждый вышедший <b>крадёт</b> у случайного врага вещь, нет вещей — свойство, нет и свойств — часть атаки.`,
  va: '<b>Вампиризм</b> — нанеся урон и выжив, вампир восстанавливает себе столько же здоровья. Лишнее остаётся сверх полного до конца боя, но не больше второго такого же запаса: у вампира со здоровьем 30 — до 60. Если 40 атак подряд никто не погиб, начинается <b>усталость</b>: Вампиризм лечит вдвое слабее, а ещё через 20 атак — не лечит до конца боя. Самых сильных покупают за <b>здоровье героя</b>, а не за золото (цена красная, с сердечком).',
  ne: 'Есть в каждой партии и подходят всем: золото, Раскопки, карты «сработает ещё раз».',
};

function showRules(back) {
  const el = show('rules', `<div class="page"><div class="wrap rules">
    <div class="topbar">${BACK}<h1 class="serif">Как играть</h1></div>
    <div class="panel"><h2>Цель</h2><p>Восемь героев, у каждого 30 здоровья и своя броня (броня принимает урон первой). Каждый ход вы нанимаете существ в таверне, потом ваш стол сам бьётся со столом другого героя. Проигравший теряет здоровье. Побеждает последний оставшийся герой.</p><p>У каждого героя две силы: в начале партии вы выбираете героя вместе с силой.</p></div>
    <div class="panel"><h2>Таверна</h2><ul>
      <li>Золото: 3 в первый ход, потом на 1 больше (до 10). Каждый ход — снова полное.</li>
      <li>Существо стоит 3, продажа приносит 1, обновить витрину — 1, заморозить — бесплатно (витрина останется на следующий ход).</li>
      <li>Улучшение таверны открывает существ следующего уровня и увеличивает витрину. Каждый ход, пока не улучшаете, оно дешевеет на 1.</li>
      <li><b>7-й уровень таверны</b> открыт не всегда: всем — со знамением «Седьмая таверна», себе — у героев Эдгар, Изольда и Отец Бенедикт или с Даром «Ключ от сокровищницы» (бывает и наградой Подвига). Улучшить до 7-го можно с ${RULES.t7Round}-го хода, стоит ${RULES.upBase[7]}; с Ключом — с любого хода и на ${KEY_OFF} дешевле. Там — по два могучих существа у каждой фракции и у Наёмников, и каждое меняет какое-то правило боя или таверны. Золотое существо на 6-м уровне тогда даёт Раскопки 7-го.</li>
      <li><b>Покупок за ход</b> — не больше, чем показано под золотом (существа и заклинания вместе): 4 в первый ход, дальше всё больше — 5, 5, 6, 7, 8, 9, 11, 12, 14, 16, 19, с 13-го хода 20. Так ни одна связка не даёт бесконечных покупок за один ход.</li>
      <li>Цвет карточки и знак внизу — фракция существа, число на вымпеле слева — его уровень.</li>
      <li>На столе до 7 существ (с Даром «Длинный стол» — 8), в руке до 10. Рука полна — выбранное в Раскопках, выкованное и подаренное не пропадёт, а подождёт места. Купленное попадает в руку — выставьте его на стол.</li>
      <li>Три одинаковых существа (призванные тоже) сливаются в одно <b>золотое</b>: атака и здоровье вдвое больше, а его эффекты (Клич, Посмертие, «В конце хода» и другие) срабатывают ещё раз. Когда выставляете золотое, можно выбрать существо уровнем выше.</li>
      <li>Карты «срабатывают <b>ещё раз</b>» складываются: каждая даёт ещё одно срабатывание, золотая («ещё 2 раза») — ещё два, Дар — ещё одно. Два Глашатая — Клич срабатывает 3 раза; золотое существо и два Глашатая — 1 + 1 + 2 = 4 раза.</li>
      <li>Все игроки берут существ из общего запаса: если кто-то собирает тех же, вам их достанется меньше.</li>
      <li>В каждой партии — пять фракций из десяти (случайные или те, что вы выбрали в «Новой партии»; какие — видно при выборе героя и в меню партии) и Наёмники — они есть всегда.</li>
      <li>В витрине всегда есть одно <b>заклинание</b> (справа). Новое приходит каждый ход и при каждом обновлении витрины; заморозка оставляет и его. Заклинание стоит своё число золотых и после покупки лежит в руке (занимает место, как существо). Примените его, когда захотите: перетащите из руки на стол или нажмите «Применить». Заклинания, которые срабатывают сами (Волшебный котёл и другие), показываются крупно — видно, какое сработало.</li>
      <li>Заклинание со значком <b>прицела</b> действует на выбранное существо: перетащите его на это существо (подходящие светятся) или нажмите «Применить» и выберите. У каждой фракции есть два своих заклинания — они бывают в витрине, только если фракция есть в партии; знак фракции — в углу карточки.</li>
    </ul></div>
    <div class="panel"><h2>Фракции</h2><p class="muted">У каждой — своя механика, и чужим она не достаётся: Последний удар бывает только у Северян, Вампиризм — у Вампиров, свитки читают Маги. Двойные существа владеют механиками обеих своих фракций. Смешивать фракции можно свободно: числа, вещи и обычные свойства подходят всем.</p>${TRIBE_IDS.concat(['ne']).map((t) => `<div class="ptrow tr-${t}"><span class="pti">${glyph('t_' + t)}</span><div><b>${TRIBES[t].name}</b><span>${TRIBE_RULE[t]}</span></div></div>`).join('')}</div>
    <div class="panel"><h2>Поход</h2><ul>
      <li>Игра для одного: четыре главы, в каждой — карта с развилками и <b>босс</b> со своим правилом в конце. Поход можно прервать в любой момент.</li>
      <li>Перед каждым боем — один ход таверны. Отряд, рука, Дары и здоровье переходят из боя в бой.</li>
      <li>Победили — трофеи и награда на выбор. Проиграли — теряете здоровье и идёте дальше без награды; босс не пропустит, пока не победите. Здоровье кончилось — кончился и поход.</li>
      <li><b>Капитан</b> — трудный бой: у отряда есть герой со своей силой, зато награда лучше. Кого встретите, видно заранее: нажмите на узел карты.</li>
      <li>В каждой новой земле в таверну приходит её фракция, а босс оставляет <b>сокровище</b> до конца похода.</li>
      <li>Яд, превращение и мгновенная гибель на босса не действуют: вместо этого он теряет четверть полного здоровья.</li>
      <li>Враги понемногу подстраиваются под силу вашего стола. Победы над боссами открывают новые отряды, пройденный поход — следующую трудность.</li>
    </ul></div>
    <div class="panel"><h2>Экономика и находки</h2><ul>
      <li><b>Раскопки</b> — выберите одно из трёх, оно попадёт в руку. Бывают по уровню, по фракции, золотые, а ещё Раскопки вещей, боевых свитков и заклинаний. Собираете фракцию — среди трёх будет и её существо (пока такие есть в таверне).</li>
      <li><b>Запас на следующий ход</b> — золото сверх обычного; оно видно рядом с вашим золотом (+2).</li>
      <li><b>Скидка</b> — на карточках витрины появляется новая цена.</li>
      <li><b>Слияние</b> — существо можно не выставлять, а слить с другим вашим существом своей фракции: перетащите его на середину карточки или нажмите «Слить». Место на столе не нужно.</li>
      <li><b>Жертва</b> — продажа или жертвоприношение своего существа. За неё платят Ковен и некоторые герои.</li>
      <li><b>Двойные существа</b> относятся сразу к двум фракциям (рамка двух цветов, два знака) — их усиливает всё, что действует на любую из них.</li>
      <li>Нажмите на надпись «Таверна» слева от витрины — увидите, сколько до полнолуния, что лежит в Котле и кто на Кладбище (если это есть в вашей партии).</li>
    </ul></div>
    <div class="panel"><h2>Дополнительные правила</h2><p class="muted">Включаются в «Новой партии» (каждое отдельно; по сети — у хозяина).</p><ul>
      <li><b>Подвиги</b> — в начале 3-го хода каждый выбирает одну из трёх задач: лёгкую (награда — малый Дар), среднюю (великий Дар) или трудную (великий Дар и ${QUEST_GOLD} золотых). Средняя часто связана с фракцией, у которой на вашем столе хотя бы два существа. Одна из трёх наград — Дар вашей фракции. Есть и задачи на отыгрыш («Переживите 4 поражения»). Выполнили — награда сразу и до конца партии. Прогресс — на кнопке ${glyph('i_quest')} сверху.</li>
      <li><b>Дары</b> — в начале 6-го хода малые, в начале 9-го великие: один из четырёх за золото (хотя бы один стоит 0–1), можно пропустить. Одни меняют правила (восемь мест на столе, золотое из двух существ), другие растут с партией, третьи дают что-то сразу. Если на столе 3 и больше существ одной фракции (Наёмники и призванные не в счёт), среди четырёх будет Дар этой фракции. Дар действует до конца партии.</li>
      <li><b>Знамения</b> — особое правило для всех (например, «Полные прилавки»: в витрине на одно существо больше; «Перемирие»: урон героям на 2 меньше). Первое — на всю партию с начала, второе добавляется на ${OMEN2_ROUND}-м ходу. Показываются в начале партии, на ${OMEN2_ROUND}-м ходу и в меню.</li>
      <li><b>Реликвии</b> — на ${RELIC_ROUNDS.join(', ')}-м ходу каждый выбирает одну из трёх, бесплатно, и надевает на существо на столе: меч, щит, плащ тени, перо феникса… Реликвия остаётся с существом до конца партии, в том числе в золотом. Поздние реликвии сильнее. Список — в «Существах и героях».</li>
      <li><b>Рост героя</b> — в начале ${GROW_ROUND}-го хода каждый выбирает одно из двух улучшений: сила действует вдвое, открывается и вторая сила, сила дешевле или её можно применять дважды за ход… Действует до конца партии.</li>
      <li><b>Гость таверны</b> — в начале ${GUEST_FROM}-го хода и потом каждые ${GUEST_EVERY} хода заходит гость, ко всем один и тот же: кузнец, провидица, сборщик налогов… У него два предложения — примите одно или откажитесь.</li>
      <li>Чужие Дары, Подвиг, рост героя и реликвии видно, если нажать на героя соперника.</li>
      <li>Пока вы не выбрали, вместо «В бой» — кнопка «К выбору»; Дар можно пропустить. Ненадетая реликвия сама не надевается — ждёт, пока вы её наденете, хоть несколько ходов.</li>
    </ul></div>
    <div class="panel"><h2>Бой</h2><ul>
      <li>Первым атакует тот, у кого больше существ (при равенстве — случайно). Дальше стороны атакуют по очереди, существа — слева направо.</li>
      <li>Цель атаки — случайное существо противника; если есть существа с Провокацией — только они. Существо со Скрытностью атаковать нельзя, пока оно само не атакует (если скрыты все — можно).</li>
      <li>Урон взаимный: атакующий тоже получает урон от защитника.</li>
      <li>Проигравший теряет здоровье: уровень таверны победителя плюс уровни его выживших существ.</li>
      <li>Пока в партии больше четырёх героев, за один бой можно потерять не больше 5 (ходы 1–3), 10 (ходы 4–7) или 15 (с 8-го хода).</li>
      <li>Расстановка важна: кто атакует первым, кто стоит рядом с кем.</li>
      <li>Ничья обычно никому не вредит, но с ${RULES.drawFrom}-го хода в ничьей оба героя теряют по ${RULES.drawDmg} здоровья — чтобы партия не длилась вечно.</li>
      <li>Усиления, полученные в бою, действуют до конца боя, если на карте не написано «навсегда».</li>
    </ul></div>
    <div class="panel"><h2>Свойства</h2><div class="kwlist">
      ${KW_IDS.map((k) => `<div>${glyph('k_' + k)}<span><b>${KW[k].name}</b> — ${KW[k].text}</span></div>`).join('')}
      <div>${glyph('k_dr')}<span><b>Посмертие</b> — срабатывает, когда существо погибает в бою.</span></div>
      <div>${glyph('k_fx')}<span><b>Особое свойство</b> — срабатывает в бою или в таверне, читайте текст существа.</span></div>
      ${TERMS.filter(([t]) => t !== 'Посмертие').map(([t, d]) => `<div>${glyph('k_fx')}<span><b>${t}</b> — ${d}</span></div>`).join('')}
    </div></div>
    <div class="panel"><h2>Рейтинг</h2><ul>
      <li>«Рейтинговая партия» — с 7 ботами из постоянного пула. Старт — 1000, первые 5 партий — калибровка (изменения вдвое больше).</li>
      <li>Места 1–4 поднимают рейтинг, 5–8 — опускают. Чем сильнее соперники, тем больше плюс и меньше минус.</li>
      <li>Лиги: Бронза, Серебро (от 900), Золото (1100), Платина (1300), Алмаз (1500), Корона (1700).</li>
      <li>Соперники: пятеро близко к вашему рейтингу, один заметно сильнее, один слабее. У каждого бота свой стиль и свой рейтинг.</li>
      <li>Бросили партию — засчитывается худшее из возможных мест. Сетевые и обычные партии рейтинг не меняют.</li>
    </ul></div>
    <div class="panel"><h2>Испытание дня</h2><ul>
      <li>Каждый день — одна партия, одинаковая для всех: те же фракции, герои на выбор, соперники и дополнительные правила. Дальше всё зависит от ваших решений.</li>
      <li>Попытка одна. Бросили — засчитывается худшее из возможных мест. Рейтинг не меняется.</li>
      <li>Закончив, отправьте итог второму игроку, а его место отметьте у себя — игра ведёт счёт.</li>
    </ul></div>
    <div class="panel"><h2>Управление</h2><ul>
      <li>Перетащите существо из витрины на стол — купить и выставить; в руку — только купить. Заклинание — в руку (купить) или на стол (купить и сразу применить); из руки на стол — применить. Заклинание с прицелом — прямо на нужное существо.</li>
      <li>Со стола обратно в витрину — продать. По столу — переставить.</li>
      <li>Нажмите на любое существо — откроется описание и кнопки.</li>
      <li>В бою кнопка «×1» меняет скорость: ×1 → ×2 → ×3. Выбор запоминается.</li>
      <li>Слева (на телефоне стоя — сверху) — все участники: здоровье, броня (серый щиток) и уровень таверны. Красное кольцо — ваш следующий соперник. Нажмите на героя, чтобы увидеть его последний стол.</li>
    </ul></div>
  </div></div>`);
  onBack(el, back);
}

// что ещё стоит знать о фракции: Ковен — что даёт в зелье жертва каждой фракции, Гильдия — комплекты
function tribeExtra(t) {
  const box = (h, note, rows) => `<details class="mounts"${innerWidth > 700 ? ' open' : ''}><summary class="serif">${h}</summary><p class="muted">${note}</p><div class="mtl">${rows}</div></details>`;
  if (t === 'az') return box('Что даёт жертва в зелье', `К половине атаки и здоровья ${POT_NEED} жертв (числа с их карт, без усилений) зелье добавляет подарок от каждой их фракции. Пьёт только Ковен.`,
    TRIBE_IDS.concat('ne').map((f) => `<div class="ptrow tr-${f}"><span class="pti">${glyph('t_' + f)}</span><div><b>${TRIBES[f].name}</b><span>${esc(BREW_TEXT[f] || BREW[f].s)}</span></div></div>`).join(''));
  if (t === 'me') return box('Комплекты вещей', 'Весь набор на одном существе Гильдии даёт ему особый приём в бою. Сами вещи носят все.',
    SETS.map((x) => `<div class="ptrow tr-me"><span class="pti">${glyph('i_item')}</span><div><b>${esc(x.name)}</b><span>${esc(x.items.map((i) => ITEM[i].name).join(' + '))} — ${esc(x.text)}</span></div></div>`).join(''));
  return '';
}
const BREW_TEXT = { az: 'ваши существа Ковена получают +1/+1', me: 'случайная вещь — на того, кто выпил', ne: 'ещё +2/+2' };

function showCatalog(back, tab) {
  tab = tab || 'no';
  const tabs = TRIBE_IDS.concat(['ne']).map((t) => [t, TRIBES[t].name]).concat([['trek', 'Поход'], ['sp', 'Заклинания'], ['heroes', 'Герои'], ['rel', 'Реликвии'], ['guests', 'Гости таверны']]);
  let body = '';
  if (tab === 'sp') {
    body = '<p class="muted">В витрине всегда есть одно заклинание, новое — каждый ход и при каждом обновлении. Купленное заклинание лежит в руке, пока вы его не примените. Значок прицела — заклинание на выбранное существо: перетащите его на существо. Нажмите, чтобы прочитать.</p>';
    for (let t = 1; t <= 6; t++) {
      const list = SPELL_LIST.filter((c) => c.tier === t && !c.tr && !c.item && !c.hid);
      if (list.length) body += `<div class="tierh">Уровень ${t}</div><div class="catgrid">${list.map((c, i) => cardHTML({ u: 950000 + i + t * 100, id: c.id, sp: 1 })).join('')}</div>`;
    }
    // заклинания фракций — бывают, только если фракция есть в партии
    body += '<h3 class="serif" style="margin-top:18px">Заклинания фракций</h3><p class="muted">По три у каждой фракции. Бывают в витрине, только если фракция есть в партии.</p>';
    TRIBE_IDS.forEach((tr, k) => {
      const list = SPELL_LIST.filter((c) => c.tr === tr);
      if (list.length) body += `<div class="tierh">${esc(TRIBES[tr].name)}</div><div class="catgrid">${list.map((c, i) => cardHTML({ u: 960000 + i + k * 10, id: c.id, sp: 1 })).join('')}</div>`;
    });
  } else if (tab === 'heroes') {
    body = '<p class="muted">У каждого героя две силы — какую взять, выбираете вместе с героем в начале партии.</p>'
      + `<div class="heroes">${HERO_LIST.map((h) => `<div class="hcard" style="cursor:default">${heroPortrait(h.id)}<h3 class="serif">${esc(h.name)}</h3><div class="trb">${h.title ? esc(h.title) + ' · ' : ''}${tribeName(h.tribe)} · броня ${h.armor || 0}</div>`
      + [h.power, h.power2].map((P0) => `<div class="pw"><b>${esc(P0.name)}</b> · ${powerCost(P0)}<br>${esc(P0.text)}</div>`).join('')
      + `<div class="pw gr"><i>Рост героя (${GROW_ROUND}-й ход, если включён)${[0, 1].map((i) => (POW_UP[h.id + (i ? '2' : '')] ? `<br><b>${esc(powerOf(h.id, i).name)}</b>: ${esc(POW_UP[h.id + (i ? '2' : '')])}` : '')).join('') || '. Сила дешевле, дважды за ход или с подарком случайному существу.'}</i></div>`
      + t7Note(h) + (h.needs ? `<div class="pw"><i>Выпадает, только когда в партии есть ${esc(TRIBES[h.needs].name)}.</i></div>` : '') + '</div>').join('')}</div>`;
  } else if (tab === 'trek') {
    body = trekCatHTML();
  } else if (tab === 'guests') {
    body = `<p class="muted">Включаются в «Новой партии». Приходят с ${GUEST_FROM}-го хода каждые ${GUEST_EVERY} хода.</p><div class="chlist">${GUEST_LIST.map((g) => `<div class="modrow gst">${cardArt('gs_' + g.id)}<div><b>${esc(g.name)}</b>${g.deals.map((d) => `<span><b>${esc(d.name)}</b> (${d.hp ? d.hp + ' здоровья' : d.cost ? d.cost + ' ' + plural(d.cost, 'золотой', 'золотых', 'золотых') : 'бесплатно'}). ${esc(d.text)}</span>`).join('')}</div></div>`).join('')}</div>`;
  } else if (tab === 'rel') {
    body = `<p class="muted">Реликвии включаются в «Новой партии». На ${RELIC_ROUNDS.join(', ')}-м ходу — одна из трёх, бесплатно; вы надеваете её на существо, и она остаётся с ним до конца партии, в том числе в золотом. Числа растут с ходом: на ${RELIC_ROUNDS[1]}-м — вдвое, на ${RELIC_ROUNDS[2]}-м — втрое; реликвии со свойством или Посмертием (кроме «Зеркала-двойника» и «Башенного щита») на поздних ходах дают ещё +2/+2 или +4/+4. Ниже — реликвии 4-го хода.</p>`
      + `<div class="chlist">${RELIC_LIST.map((x) => `<div class="modrow">${relicGlyph(x.id)}<div><b>${esc(x.name)}</b><span>${esc(relicText(x.id, 1))}</span></div></div>`).join('')}</div>`;
  } else {
    body = `<p class="trule">${TRIBE_RULE[tab]}</p><p class="muted">Нажмите на существо, чтобы прочитать о нём.</p>` + tribeExtra(tab);
    for (let t = 1; t <= 7; t++) {
      const cards = CARD_LIST.filter((c) => cardIs(c, tab) && c.tier === t && !c.token);
      body += `<div class="tierh">Уровень ${t}${t === 7 ? ' — открыт не всегда: знамение «Седьмая таверна», Дар «Ключ от сокровищницы» или герой' : ''}</div><div class="catgrid">${cards.map((c, i) => cardHTML({ u: 900000 + i + t * 100, id: c.id, atk: c.atk, hp: c.hp, g: 0, kw: Object.fromEntries(c.kw.map((k) => [k, 1])), dr: [] })).join('')}</div>`;
    }
    const sps = SPELL_LIST.filter((c) => c.tr === tab);
    if (sps.length) body += `<div class="tierh">Заклинания</div><div class="catgrid">${sps.map((c, i) => cardHTML({ u: 970000 + i, id: c.id, sp: 1 })).join('')}</div>`;
    // Гильдия: вещи, которые куют её мастера
    if (tab === 'ce') body += `<div class="tierh">Боевые свитки — их раздают Маги</div><div class="catgrid">${SCROLL_LIST.map((c, i) => cardHTML({ u: 976000 + i, id: c.id, sp: 1 })).join('')}</div>`;
    if (tab === 'me') body += `<div class="tierh">Вещи — куют мастера Гильдии, надеваются на существо</div><div class="catgrid">${ITEM_LIST.map((c, i) => cardHTML({ u: 975000 + i, id: c.id, sp: 1 })).join('')}</div>`;
  }
  const x0 = $('#catSeg') ? $('#catSeg').scrollLeft : 0;
  const el = show('catalog', `<div class="page"><div class="wrap" style="max-width:900px">
    <div class="topbar">${BACK}<h1 class="serif">Существа и герои</h1></div>
    <div class="cat-tabs">${segHTML('catSeg', tabs, tab)}</div>
    <div class="panel">${body}</div></div></div>`);
  onBack(el, back);
  // на телефоне вкладки — лента: остаётся там, где её оставили, выбранная вкладка видна
  const seg = $('#catSeg'), cur = $('[aria-pressed="true"]', seg);
  seg.scrollLeft = x0;
  if (cur) { const a = cur.offsetLeft - seg.offsetLeft; if (a < seg.scrollLeft + 30 || a + cur.offsetWidth > seg.scrollLeft + seg.clientWidth - 30) seg.scrollLeft = a - (seg.clientWidth - cur.offsetWidth) / 2; }
  bindSeg('catSeg', (v) => showCatalog(back, v));
  $$('.catgrid .card', el).forEach((c) => c.addEventListener('click', () => {
    const card = CARD[c.dataset.id];
    if (card.spell) { openSheet(infoHTML({ u: 0, id: card.id, sp: 1 }) + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>'); return; }
    const m = { u: 0, id: card.id, atk: card.atk, hp: card.hp, g: 0, kw: Object.fromEntries(card.kw.map((k) => [k, 1])), dr: [] };
    const gm = { u: 0, id: card.id, atk: card.atk * 2, hp: card.hp * 2, g: 1, kw: m.kw, dr: [] };
    const s = openSheet(infoHTML(m) + `<div class="acts"><button class="btn sec" id="cGold">Золотое</button><button class="btn sec" id="cBeast">Зверь</button><button class="btn sec" data-close>Закрыть</button></div>`);
    if ($('#cBeast')) $('#cBeast').onclick = () => { s.close(); openSheet(infoHTML(Object.assign({}, m, { beast: 1, atk: card.atk * 2 })) + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>'); };
    $('#cGold').onclick = () => { s.close(); openSheet(infoHTML(gm) + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>'); };
  }));
}

// «игра закрылась сама» за две недели (отметки ставит 95-boot): по ним видно, помогают ли исправления
function fallsHTML() {
  const l = store.get('falls', []).filter((x) => Date.now() - x.at < 14 * 864e5), x = l[l.length - 1];
  if (!x) return '';
  const where = x.s === 'fight' ? 'в бою' : x.s === 'game' ? 'в таверне' : x.s === 'catalog' ? 'в справочнике' : 'в меню';
  return `<p class="muted" id="falls">За две недели игра закрылась сама: ${l.length} ${plural(l.length, 'раз', 'раза', 'раз')}. Последний — ${where}${x.r ? `, ход ${x.r}` : ''}, через ${x.m} мин после запуска.</p>`;
}
function showSettings(back) {
  const el = show('settings', `<div class="page"><div class="wrap">
    <div class="topbar">${BACK}<h1 class="serif">Настройки</h1></div>
    <div class="panel">
      <div class="field"><label for="sName">Имя в игре</label><input type="text" id="sName" maxlength="16" placeholder="Вы" value="${esc(SET.name)}" autocomplete="off"></div>
      <div class="field"><label>Тема</label>${segHTML('sTheme', [['auto', 'Как в системе'], ['light', 'Светлая'], ['dark', 'Тёмная']], SET.theme)}</div>
      <div class="field"><label>Боты в новой партии</label>${segHTML('sBots', BOT_CHOICE, SET.bots)}</div>
      <div class="field"><label>Скорость боя</label>${segHTML('sSpeed', [[1, '×1'], [2, '×2'], [3, '×3']], SET.speed)}</div>
      <div class="field"><label>Звук</label>${segHTML('sSound', [['on', 'Включён'], ['off', 'Выключен']], SET.sound === false ? 'off' : 'on')}<p class="hint">На iPhone звука нет, если включён переключатель «Без звука».</p></div>
    </div>
    <div class="panel"><h2>О приложении</h2><p>«Престол» — карточный автобаттлер в волшебном средневековье: северяне и нежить, ведьмы и маги, гномы и гильдия мастеров, драконы и оборотни, разбойники и вампиры. Существа, герои и рисунки — свои. Партия и рейтинг хранятся на этом устройстве, а если ввести личный код («Прогресс в облаке» в меню) — ещё и в облаке.</p><p class="muted">Версия ${APP_VER} · правила ${GAME_V}</p>${fallsHTML()}</div>
  </div></div>`);
  onBack(el, back);
  $('#sName').addEventListener('input', (e) => { SET.name = e.target.value.trim().slice(0, 16); saveSettings(); });
  bindSeg('sTheme', (v) => { SET.theme = v; saveSettings(); applyTheme(); });
  bindSeg('sBots', (v) => { SET.bots = +v; saveSettings(); });
  bindSeg('sSpeed', (v) => { SET.speed = +v; saveSettings(); });
  bindSeg('sSound', (v) => { SET.sound = v === 'on'; saveSettings(); if (SET.sound) { sndUnlock(); setTimeout(() => sfx('coin'), 60); } });
}
