// ===================== ЭКРАНЫ ПОХОДА (версия 47) =====================
// Правила — 21-trek, содержание — 09-trek. Таверна и бой — те же экраны, что в обычной партии; здесь — выбор отряда, карта, награды,
// торговец, итог. Поход хранится отдельно от партии с ботами (pan:trek), прогресс — в pan:trekp:
//   { boss: [побеждённые боссы], best: { отряд: лучшая пройденная трудность }, hist: [законченные походы] }.
const trekProg = () => Object.assign({ boss: [], best: {}, hist: [] }, store.get('trekp', null) || {});
const trekOpened = (t, p) => TREK_OPEN.includes(t) || (p || trekProg()).boss.some((b) => CARD[b] && CARD[b].tribe === t);
const trekTop = (p) => Math.max(0, ...Object.values(p.best)); // высшая пройденная трудность
const trekLive = () => { const G = store.get('trek', null); return gameOk(G) && G.trek && G.phase !== 'over' ? G : null; };
const trophies = (n) => `${n} ${plural(n, 'трофей', 'трофея', 'трофеев')}`;

function trekCtrl(G) {
  const c = {
    kind: 'solo', trek: 1, me: 0, G, gid: 'trek-' + G.seed,
    view: () => viewFor(G, 0),
    act(a) {
      const r = act(G, 0, a);
      if (r.ok && a.t === 'ready' && G.phase === 'recruit' && allReady(G)) resolveRound(G);
      if (r.ok) G.mt = Date.now();
      c.save();
      App.update(r);
      return r;
    },
    save() { trekKeep(G); if (G.phase === 'over') { soloDone(G); store.del('trek'); } else store.set('trek', G); },
    leave() { c.save(); App.ctrl = null; },
  };
  return c;
}
// прогресс: боссы засчитываются сразу, как только побеждены (даже если поход потом бросили), итог — один раз
function trekKeep(G) {
  const T = G.trek, p = trekProg(), was = JSON.stringify(p), open = TRIBE_IDS.filter((t) => trekOpened(t, p)), top = trekTop(p);
  p.boss = [...new Set(p.boss.concat(T.boss))].sort();
  if (G.phase === 'over' && !p.hist.some((h) => h.g === G.seed)) {
    if (T.win) p.best = Object.assign({}, p.best, { [T.sq]: Math.max(p.best[T.sq] || 0, T.lv) });
    p.hist = p.hist.concat({ g: G.seed, t: Date.now(), lv: T.lv, sq: T.sq, h: G.players[0].hero, ch: T.ch, w: T.win ? 1 : 0, r: G.round }).slice(-TREK_HIST);
  }
  if (JSON.stringify(p) === was) return;
  store.set('trekp', p);
  T.news = (T.news || []).concat(TRIBE_IDS.filter((t) => trekOpened(t, p) && !open.includes(t)));
  if (trekTop(p) > top && top < TREK_LV.length - 1) T.newLv = Math.min(TREK_LV.length - 1, trekTop(p) + 1);
}
function resumeTrek() {
  const G = trekLive();
  if (!G) { store.del('trek'); return false; }
  App.ctrl = trekCtrl(G);
  App.update();
  return true;
}
function startTrek(squad, lv) {
  const old = store.get('trek', null);
  if (old && old.trek) soloDone(old);
  const G = trekNew({ squad, lv, name: SET.name || 'Вы' });
  G.mt = Date.now();
  App.ctrl = trekCtrl(G);
  App.ctrl.save();
  App.update();
}
function trekGiveUp() {
  const G = App.ctrl.G, P = G.players[0];
  P.alive = false; P.place = 2; G.phase = 'over'; G.trek.win = 0; G.trek.quit = 1;
  App.ctrl.save();
  App.update();
}

// ---------- начало: отряд и трудность ----------
function trekMenu() {
  App.ctrl = null;
  const p = trekProg(), live = trekLive(), top = Math.min(TREK_LV.length - 1, trekTop(p) + 1);
  let sq = SET.trekSq && trekOpened(SET.trekSq, p) ? SET.trekSq : TREK_OPEN[0], lv = Math.max(1, Math.min(top, SET.trekLv || top));
  const wins = p.hist.filter((h) => h.w).length;
  const el = show('trekmenu', `<div class="page trekm"><div class="wrap">
    <div class="topbar">${BACK}<h1 class="serif">Поход</h1></div>
    ${live ? `<div class="panel tgo"><h2>${esc(TREK_SQUADS[live.trek.sq].name)}</h2><p class="muted">${trekLine(live)}</p><button class="btn wide" id="tkCont">Продолжить поход</button></div>` : ''}
    <div class="panel"><h2>Дорога к Престолу</h2><p${p.hist.length ? ' hidden' : ''}>Четыре главы. В каждой — карта с развилками: вы сами решаете, где драться, а где торговать, отдыхать или искать сокровища. В конце главы — босс со своим правилом. Отряд, таверна и здоровье — одни на весь поход, перед каждым боем — ход таверны.</p>
      <p class="muted">${p.hist.length ? `Походов: ${p.hist.length}, пройдено: ${wins}. ` : 'Поход длится около часа, его можно прервать в любой момент. '}Побеждено боссов: ${p.boss.length} из ${BOSS_LIST.length}.</p></div>
    <div class="panel"><h2>Отряд</h2><div class="chlist tsq" id="tkSq">${TRIBE_IDS.map((t) => {
      const S = TREK_SQUADS[t], on = trekOpened(t, p);
      return `<button type="button" class="chopt${on ? '' : ' lock'}" data-t="${t}" aria-pressed="${t === sq}"${on ? '' : ' data-lock="1"'}><span class="tsg tr-${t}">${glyph('t_' + t)}</span><div><b>${esc(S.name)}</b>`
        + (on ? `<span>${esc(TRIBES[t].name)}: ${S.units.map((u) => esc(CARD[u].name)).join(' и ')}, Дар «${esc(tribePerk(t, 1).name)}»${S.armor ? `, ещё ${S.armor} брони` : ''}.</span>${p.best[t] ? `<span class="rw">Пройдено: «${esc(TREK_LV[p.best[t]].name)}»</span>` : ''}`
          : `<span>Откроется за победу над боссом земли «${esc(TREK_LANDS[t].name)}».</span>`) + '</div></button>';
    }).join('')}</div></div>
    <div class="panel"><h2>Трудность</h2><div class="seg tlv" id="tkLv">${TREK_LV.slice(1).map((L, i) => `<button type="button" data-v="${i + 1}" aria-pressed="${lv === i + 1}"${i + 1 > top ? ' disabled' : ''}>${esc(L.name)}</button>`).join('')}</div><p class="hint" id="tkHint"></p></div>
    <div class="acts stick"><button class="btn${live ? ' sec' : ''}" id="tkGo">Начать поход</button></div>
  </div></div>`);
  const hint = () => { $('#tkHint').innerHTML = TREK_LV.slice(1, lv + 1).map((L) => esc(L.text)).join(' ') + (top < TREK_LV.length - 1 ? ` <br>«${esc(TREK_LV[top + 1].name)}» откроется, когда пройдёте «${esc(TREK_LV[top].name)}».` : ''); };
  hint();
  onBack(el, showMenu);
  if ($('#tkCont')) $('#tkCont').onclick = () => { if (!resumeTrek()) trekMenu(); };
  $$('#tkSq .chopt').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.lock) { toast(`Победите босса земли «${TREK_LANDS[b.dataset.t].name}» — её дорога бывает на развилке между главами`); return; }
    sq = b.dataset.t; SET.trekSq = sq; saveSettings();
    $$('#tkSq .chopt').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  bindSeg('tkLv', (v) => { lv = +v; SET.trekLv = lv; saveSettings(); hint(); });
  $('#tkGo').onclick = () => {
    if (live) confirmSheet('Начать новый поход?', `Незаконченный поход (${trekLine(live)}) пропадёт. Победы над боссами останутся.`, 'Начать новый', () => startTrek(sq, lv), true);
    else startTrek(sq, lv);
  };
}
const trekLine = (G) => { const T = G.trek, h = HERO[G.players[0].hero]; return `${T.t ? `глава ${T.ch + 1} · ${TREK_LANDS[T.t].name}` : 'глава ' + (T.ch + 1)}${h ? ' · ' + h.name : ''} · «${TREK_LV[T.lv].name}»`; };

// ---------- карта и всё, что между боями ----------
const TREK_SEEN = {}; // что уже показано с появлением: номер экрана похода
function showTrek(v) {
  const T = v.trek, me = v.me, L = T.t && TREK_LANDS[T.t], st = T.st;
  const title = st === 'land' ? `Глава ${T.ch + 1}: куда дальше?` : st === 'shop' ? 'Торговец' : st === 'gift' ? trekGiftTitle(T) : L.name;
  const scr = show('trek', `<div class="page trek"><div class="wrap">
    <div class="topbar">${BACK}<h1 class="serif">${esc(title)}</h1><button type="button" class="tb" id="tkMenu" aria-label="Меню">${ICON_MENU}</button></div>
    ${trekBar(v)}
    ${st === 'land' ? trekLandHTML(T) : st === 'map' ? trekMapHTML(v) : st === 'shop' ? trekShopHTML(v) : trekGiftHTML(v)}
  </div></div>`);
  onBack(scr, () => { App.ctrl.leave(); showMenu(); });
  $('#tkMenu').onclick = gameMenu;
  $('#tkSquad').onclick = () => trekSquadSheet(v);
  if ($('#tkMods')) $('#tkMods').onclick = () => modsSheet(v);
  $$('[data-land]', scr).forEach((b) => b.addEventListener('click', () => App.ctrl.act({ t: 'trek', a: 'land', i: +b.dataset.land })));
  $$('.tnode', scr).forEach((b) => b.addEventListener('click', () => trekNodeSheet(v, +b.dataset.r, +b.dataset.c)));
  $$('[data-buy]', scr).forEach((b) => b.addEventListener('click', () => { if (App.ctrl.act({ t: 'trek', a: 'buy', i: +b.dataset.buy }).ok) sfx('spend'); }));
  if ($('#tkLeave')) $('#tkLeave').onclick = () => App.ctrl.act({ t: 'trek', a: 'leave' });
  // награда: сначала выбрать, потом взять — случайное касание ничего не решает
  let pick = -1;
  $$('.tgift', scr).forEach((b) => b.addEventListener('click', () => {
    pick = +b.dataset.i;
    $$('.tgift', scr).forEach((x) => x.classList.toggle('sel', x === b));
    $('#tkTake').disabled = false; sfx('pick');
  }));
  if ($('#tkTake')) $('#tkTake').onclick = () => { if (pick >= 0) { const g = T.gifts[pick].g; if (App.ctrl.act({ t: 'trek', a: 'take', i: pick }).ok) sfx(g.some((x) => x.k === 'perk') ? 'golden' : 'coin'); } };
  // появление — один раз на каждый новый экран похода
  const key = [App.ctrl.gid, T.ch, st, T.at && T.at.join('.')].join(':');
  if (TREK_SEEN.k !== key) {
    TREK_SEEN.k = key;
    const list = $$('.tnode, .tgift, .tland, .tgood', scr);
    if (!RM()) list.forEach((x, i) => { const n = x.classList.contains('tnode'); x.animate([{ opacity: 0, transform: n ? 'translate(-50%, -50%) scale(.6)' : 'translateY(14px)' }, { opacity: 1, transform: n ? 'translate(-50%, -50%)' : 'none' }], { duration: 300, delay: 60 + i * (n ? 25 : 80), easing: 'ease-out', fill: 'backwards' }); });
    sfx(st === 'gift' ? 'discover' : 'deal');
    if (T.again) toast('Босс устоял. Дорога одна — соберитесь с силами и попробуйте ещё раз', 3500);
  }
  if (st === 'map') { const n = $('.tnode.next', scr); if (n && scr.scrollHeight > innerHeight) { const b = n.getBoundingClientRect(); if (b.bottom > innerHeight || b.top < 60) window.scrollTo(0, window.scrollY + b.top - innerHeight * 0.55); } }
}
// строка состояния: здоровье, броня, трофеи, таверна; кнопки отряда и сокровищ
function trekBar(v) {
  const me = v.me, T = v.trek, n = (me.perks || []).length;
  return `<div class="tbar">${heroPortrait(me.hero)}<div class="tst"><span title="Здоровье">${glyph('i_heart')}<b>${hpShow(me.hp)}</b></span>${me.armor ? `<span title="Броня">${glyph('i_armor')}<b>${me.armor}</b></span>` : ''}<span title="Трофеи">${glyph('i_troph')}<b>${T.coins}</b></span><span title="Уровень таверны">★<b>${me.tier}</b></span>${me.bank ? `<span title="Запас золота на следующий ход">${glyph('i_gold')}<b>+${me.bank}</b></span>` : ''}</div>
    <button type="button" class="tb" id="tkSquad">Отряд</button>${n ? `<button type="button" class="tb" id="tkMods" aria-label="Дары и сокровища">${glyph('i_boon')}<small>${n}</small></button>` : ''}</div>`;
}
function trekLandHTML(T) {
  return `<div class="tlands">${T.opts.map((t, i) => {
    const L = TREK_LANDS[t];
    return `<button type="button" class="hcard tland" data-land="${i}"><i class="tsc" style="background-image:url(&quot;${cscURL(t)}&quot;)">${glyph('t_' + t)}</i><h3 class="serif">${esc(L.name)}</h3><p>${esc(L.text)}</p>
      <div class="pw"><b>${esc(TRIBES[t].name)}</b> придут в вашу таверну. ${esc(upFirst(TRIBES[t].hint))}.</div><div class="pw">В конце ждёт <b>${L.b.map((b) => esc(CARD[b].name)).join('</b> или <b>')}</b>.</div><span class="btn">Идти сюда</span></button>`;
  }).join('')}</div>`;
}
// карта: стоя — снизу вверх, боком — слева направо; тропы — кривые в поле 100×100
const trekPos = (T, r, c, up) => { const n = T.map.length, m = T.map[r].length, a = 8 + r / (n - 1) * 81, b = (m > 2 ? [17, 50, 83] : m > 1 ? [31, 69] : [50])[c] + (m > 1 ? ((r * 7 + c * 5) % 3 - 1) * 2.2 : 0); return up ? [b, 100 - a] : [a, b]; };
function trekMapHTML(v) {
  const T = v.trek, up = innerHeight > innerWidth, [row, cs] = trekNext({ trek: T }), here = T.at;
  // куда ещё можно попасть отсюда: остальное — бледное
  const live = new Set(cs.map((c) => row + '.' + c));
  for (let r = row; r + 1 < T.map.length; r++) T.map[r].forEach((n, c) => { if (live.has(r + '.' + c)) for (const k of n.to) live.add(r + 1 + '.' + k); });
  let lines = '';
  T.map.forEach((l, r) => l.forEach((n, c) => (n.to || []).forEach((k) => {
    const [x, y] = trekPos(T, r, c, up), [x2, y2] = trekPos(T, r + 1, k, up), on = here && here[0] === r && here[1] === c, was = n.done && T.map[r + 1][k].done, ok = on || (live.has(r + '.' + c) && live.has(r + 1 + '.' + k));
    lines += `<path class="${was ? 'was' : on ? 'now' : ok ? '' : 'off'}" d="${up ? `M${x} ${y}C${x} ${(y + y2) / 2} ${x2} ${(y + y2) / 2} ${x2} ${y2}` : `M${x} ${y}C${(x + x2) / 2} ${y} ${(x + x2) / 2} ${y2} ${x2} ${y2}`}"/>`;
  })));
  const nodes = T.map.map((l, r) => l.map((n, c) => {
    const [x, y] = trekPos(T, r, c, up), K = TREK_NODE[n.k], next = r === row && cs.includes(c), cls = ['k-' + n.k, n.done ? 'done' : next ? 'next' : live.has(r + '.' + c) ? '' : 'off', here && here[0] === r && here[1] === c ? 'here' : ''].filter(Boolean).join(' ');
    return `<button type="button" class="tnode ${cls}" data-r="${r}" data-c="${c}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%" aria-label="${esc(K.name)}${n.done ? ', пройдено' : next ? ', можно идти' : ''}"><i>${n.k === 'boss' ? cardArt(n.b) : glyph(K.icon)}</i><span>${n.k === 'boss' ? esc(SHORT_NAME[n.b]) : esc(K.name)}</span></button>`;
  }).join('')).join('');
  return `<p class="tlead mp">${esc(here ? 'Выберите, куда идти дальше.' : TREK_LANDS[T.t].text)}</p><div class="panel tmap${up ? ' up' : ''}"><i class="tsky" style="background-image:url(&quot;${cscURL(T.t)}&quot;)"></i><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}</div>`;
}
const trekSum = (l) => l.reduce((s, m) => s + m.atk + m.hp, 0);
// кто впереди: портрет, особенности, правило босса, сила героя, отряд
const foePort = (f, cls) => (f.hero ? heroPortrait(f.hero, cls) : `<div class="hp-port face ${cls || ''}">${cardArt(f.face)}</div>`);
function trekFoeHTML(f, mine) {
  const boss = f.face && CARD[f.face].boss, a = trekSum(f.board), b = trekSum(mine);
  return `<div class="gsthd">${foePort(f, 'big')}<div><h2>${esc(f.name)}</h2><p class="muted">${boss ? 'Босс · ' + esc(TRIBES[CARD[f.face].tribe].name) : f.hero ? 'Капитан · ' + esc(HERO[f.hero].title || '') : 'Отряд'} · ${f.board.length} ${plural(f.board.length, 'существо', 'существа', 'существ')}</p></div></div>`
    + (boss ? `<p class="trule"><b>Правило босса.</b> ${cardText(f.face, 0)}</p>` : '')
    + `<div class="mini">${f.board.map((m) => cardHTML(m)).join('')}</div>`
    + `<p class="tpow"><b>${a}</b> — атака и здоровье врагов вместе, у вас сейчас <b>${b}</b>.</p>`
    + (f.hero ? powerLines(f.hero, f.pw, 0) : '')
    + (f.tr || []).map((x) => `<p class="kwx"><b>${esc(TRAIT[x].name)}</b> — ${esc(TRAIT[x].text[0].toLowerCase() + TRAIT[x].text.slice(1))}</p>`).join('');
}
const foeCards = (s, f) => $$('.mini .card', s.el).forEach((x) => x.addEventListener('click', () => { const m = f.board.find((y) => String(y.u) === x.dataset.u); if (m) openSheet(infoHTML(m) + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>'); }));
function trekNodeSheet(v, r, c) {
  const T = v.trek, n = T.map[r][c], K = TREK_NODE[n.k], [row, cs] = trekNext({ trek: T }), can = r === row && cs.includes(c) && !n.done;
  let h;
  if (n.foe) h = trekFoeHTML(n.foe, v.me.board) + `<p class="muted">${esc(K.text)}</p>`;
  else if (n.k === 'boss') h = `<div class="gsthd"><div class="hp-port face big">${cardArt(n.b)}</div><div><h2>${esc(CARD[n.b].name)}</h2><p class="muted">Босс этой главы</p></div></div><p class="trule"><b>Правило босса.</b> ${cardText(n.b, 0)}</p><p class="muted">${esc(K.text)}</p>`;
  else h = `<div class="gsthd"><i class="tic k-${n.k}">${glyph(K.icon)}</i><div><h2>${esc(K.name)}</h2><p class="muted">${esc(K.text)}</p></div></div>`;
  const s = openSheet(h + `<div class="acts stick"><button class="btn sec" data-close>${can ? 'Подумать' : 'Закрыть'}</button>${can ? `<button class="btn" id="tkStep">${n.foe ? 'К бою' : 'Идти'}</button>` : ''}</div>`);
  if (n.foe) foeCards(s, n.foe);
  if (can) $('#tkStep').onclick = () => { s.close(); App.ctrl.act({ t: 'trek', a: 'go', i: c }); };
}
// враг — из таверны, по нажатию на его портрет
function trekFoeSheet(v) {
  const T = v.trek, f = T.map[T.at[0]][T.at[1]].foe;
  if (!f) return;
  foeCards(openSheet(trekFoeHTML(f, v.me.board) + '<div class="acts stick"><button class="btn sec" data-close>Закрыть</button></div>'), f);
}
function trekSquadSheet(v) {
  const me = v.me, all = me.board.concat(me.hand);
  const s = openSheet(`<h2>Ваш отряд</h2>${me.board.length ? `<div class="mini">${me.board.map((m) => cardHTML(m)).join('')}</div>` : '<p class="muted">На столе пока никого.</p>'}${me.hand.length ? `<p class="muted">В руке:</p><div class="mini">${me.hand.map((m) => cardHTML(m)).join('')}</div>` : ''}<p class="muted">Нанимать, продавать и переставлять можно перед боем — в таверне.</p>${tribeStrip(v.tribes)}<div class="acts stick"><button class="btn sec" data-close>Закрыть</button></div>`);
  $$('.mini .card', s.el).forEach((x) => x.addEventListener('click', () => { const m = all.find((y) => String(y.u) === x.dataset.u); if (m) openSheet(infoHTML(m) + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>'); }));
  bindTribes(s.el);
}

// ---------- награды, события, торговец ----------
const trekGiftTitle = (T) => (T.ev ? TREK_EV[T.ev].name : T.from === 'boss' ? 'Сокровище босса' : T.from === 'rest' ? 'Привал' : T.from === 'chest' ? 'Сокровищница' : 'Победа!');
const upFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// один подарок: картинка и слова
function giftHTML(v, x, i) {
  const me = v.me, why = giftWhy(me, x), line = (art, t, d) => `<div class="tgl">${art}<div><b>${t}</b>${d ? `<span>${d}</span>` : ''}${why ? `<span class="rw no">Сейчас ${esc(why)}.</span>` : ''}</div></div>`;
  if (x.k === 'card') {
    const c = CARD[x.id], g = x.g || 0, m = c.spell ? { u: 970000 + i, id: x.id, sp: 1 } : { u: 970000 + i, id: x.id, g, atk: c.atk * (g ? 2 : 1), hp: c.hp * (g ? 2 : 1), kw: cardKw(x.id, g), dr: [] };
    const sub = c.item ? 'Вещь' : c.scroll ? 'Боевой свиток' : c.spell ? 'Заклинание' : `${g ? 'Золотое · ' : ''}${tribeTitle(c)} · уровень ${c.tier}`;
    return line(`<div class="tcard">${cardHTML(m)}</div>`, esc(c.name), `<em>${esc(sub)}.</em> ${c.item ? esc(ITEM[c.id].text) : cardText(x.id, g)}`);
  }
  if (x.k === 'perk') return line(perkGlyph(x.id), esc(PERK[x.id].name), `<em>${PERK[x.id].lv === 3 ? 'Сокровище' : PERK[x.id].lv === 2 ? 'Великий Дар' : 'Малый Дар'}.</em> ${esc(PERK[x.id].text)}`);
  if (x.k === 'relic') return line(relicGlyph(x.id), esc(RELIC[x.id].name), `<em>Реликвия.</em> ${esc(relicText(x.id, x.lv || 1))}`);
  return line(glyph(x.k === 'kw' ? 'k_' + x.kw : GIFTS[x.k].icon), esc(upFirst(giftText(x))), x.k === 'kw' ? KW[x.kw].text : '');
}
function trekGiftHTML(v) {
  const T = v.trek, E = T.ev && TREK_EV[T.ev];
  const lead = E ? `<div class="panel tev">${cardArt(E.art)}<p>${esc(E.text)}</p></div>`
    : `<p class="tlead">${T.from === 'boss' ? 'Выберите одно сокровище: оно останется с вами до конца похода.' : T.from === 'rest' ? 'Костёр горит, дозор расставлен. До утра успеете что-то одно.' : T.from === 'chest' ? 'Сундук один, а руки две. Выберите что-то одно.' : `Вам досталось ${trophies(TREK_COIN[T.from])}. Выберите награду.`}</p>`;
  return `${lead}<div class="tgifts">${T.gifts.map((x, i) => `<button type="button" class="chopt tgift" data-i="${i}">${x.nm ? `<b class="tnm">${esc(x.nm)}</b>` : ''}${x.g.map((y, k) => giftHTML(v, y, i * 10 + k)).join('')}</button>`).join('')}</div>
    <div class="acts stick"><button class="btn" id="tkTake" disabled>${E || T.from === 'rest' ? 'Выбрать' : 'Взять'}</button></div>`;
}
function trekShopHTML(v) {
  const T = v.trek;
  return `<p class="tlead">Берёт только трофеи и пересчитывает их дважды. У вас ${trophies(T.coins)}.</p><div class="tgifts">${T.goods.map((x, i) => `<div class="chopt tgood${x.sold ? ' sold' : ''}">${x.g.map((y, k) => giftHTML(v, y, i * 10 + k)).join('')}<button type="button" class="btn sec" data-buy="${i}"${x.sold || x.cost > T.coins ? ' disabled' : ''}>${x.sold ? 'Куплено' : `${x.cost}${glyph('i_troph')}`}</button></div>`).join('')}</div>
    <div class="acts stick"><button class="btn" id="tkLeave">Идти дальше</button></div>`;
}

// ---------- конец похода ----------
function showTrekEnd(v) {
  const T = v.trek, me = v.me, last = ((v.boards || {})[0] || {}).board || me.board, G = App.ctrl.G, news = T.news || [];
  const loot = (me.perks || []).filter((x) => LOOT_IDS.includes(x));
  const el = show('trekend', `<div class="page"><div class="wrap">
    <div class="place${T.win ? ' win' : ''}"><div class="phero">${T.win ? glyph('logo', 'pcrown') : ''}${heroPortrait(me.hero)}</div>
      <h1 class="serif">${T.win ? 'Престол ваш!' : 'Поход окончен'}</h1><div>${T.win ? `«${esc(TREK_LV[T.lv].name)}» пройдена. ${esc(HERO[me.hero].name)} садится на престол и просит подать ужин.` : T.t ? `Глава ${T.ch + 1} · ${esc(TREK_LANDS[T.t].name)}. ${T.quit ? 'Отряд повернул домой.' : 'Дальше отряд не прошёл.'}` : ''}</div></div>
    ${news.length || T.newLv ? `<div class="panel tnews"><h2>Открыто</h2>${news.map((t) => `<div class="modrow">${glyph('t_' + t)}<div><b>Отряд «${esc(TREK_SQUADS[t].name)}»</b><span>${esc(TRIBES[t].name)}: ${esc(TRIBES[t].hint)}.</span></div></div>`).join('')}${T.newLv ? `<div class="modrow">${glyph('i_trek')}<div><b>Трудность «${esc(TREK_LV[T.newLv].name)}»</b><span>${esc(TREK_LV[T.newLv].text)}</span></div></div>` : ''}</div>` : ''}
    <div class="panel"><h2>Как это было</h2><div class="tsum"><span><b>${G.round}</b>${plural(G.round, 'ход', 'хода', 'ходов')}</span><span><b>${T.n.w}</b>${plural(T.n.w, 'победа', 'победы', 'побед')}</span><span><b>${T.boss.length}</b>${plural(T.boss.length, 'босс', 'босса', 'боссов')}</span></div>${T.boss.length ? `<div class="tboss">${T.boss.map((b) => `<span>${cardArt(b)}${esc(SHORT_NAME[b])}</span>`).join('')}</div>` : ''}${loot.map((x) => `<div class="modrow">${perkGlyph(x)}<div><b>${esc(PERK[x].name)}</b><span>${esc(PERK[x].text)}</span></div></div>`).join('')}</div>
    ${last.length ? `<div class="panel elast"><h2 class="serif">Ваш последний отряд</h2><div class="ecards">${last.map((m) => cardHTML(m)).join('')}</div></div>` : ''}
    <div class="mbtns"><button class="btn" id="teNew">Новый поход</button><button class="btn sec" id="teMenu">В меню</button></div>
  </div></div>`);
  $$('.ecards .card', el).forEach((x) => x.addEventListener('click', () => openSheet(infoHTML(last.find((m) => String(m.u) === x.dataset.u)) + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>')));
  if (App.endSnd !== App.ctrl.gid) { App.endSnd = App.ctrl.gid; setTimeout(() => sfx(T.win ? 'feast' : 'dirge'), 350); endFx(el, T.win ? 1 : 5); }
  $('#teNew').onclick = () => { App.ctrl.leave(); trekMenu(); };
  $('#teMenu').onclick = () => { App.ctrl.leave(); showMenu(); };
}
// в меню: «Поход» — выбор отряда, а если поход уже идёт — где он
function trekBtn() {
  const G = trekLive();
  return `<button class="btn sec dayb" id="mTrek">Поход${G ? `<small>глава ${G.trek.ch + 1}</small>` : ''}</button>`;
}
// справочник: боссы и сокровища
function trekCatHTML() {
  const p = trekProg();
  return `<p class="muted">В Походе в конце каждой главы ждёт босс. Яд, превращение и мгновенная гибель на босса не действуют: вместо этого он теряет четверть полного здоровья.</p>${Object.keys(TREK_LANDS).map((t) => `<div class="tierh">${esc(TREK_LANDS[t].name)}</div><div class="chlist">${TREK_LANDS[t].b.map((b) => `<div class="modrow gst">${cardArt(b)}<div><b>${esc(CARD[b].name)}${p.boss.includes(b) ? '<i class="qd">побеждён</i>' : ''}</b><span>${cardText(b, 0)}</span></div></div>`).join('')}</div>`).join('')}
    <h3 class="serif" style="margin-top:18px">Сокровища</h3><p class="muted">За победу над боссом — одно из трёх, до конца похода.</p><div class="chlist">${LOOT_LIST.map((x) => `<div class="modrow">${perkGlyph(x.id)}<div><b>${esc(x.name)}</b><span>${esc(x.text)}</span></div></div>`).join('')}</div>`;
}
