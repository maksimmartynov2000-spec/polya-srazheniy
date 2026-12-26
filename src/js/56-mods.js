// ===================== МОДУЛЬ НА ЭКРАНЕ: Подвиги, Дары, Знамения =====================
// Кнопка «Подвиг и Дары» в верхней строке (только когда модуль включён): прогресс Подвига; нажатие — сводка.
// Окно выбора (Подвиг на 3-м ходу, Дары на 6-м и 9-м) — как Раскопки: можно свернуть, вернуться — «К выбору».
// Знамение партии показывается окном в начале партии (один раз) и есть в сводке и в меню.

Object.assign(GLYPH, {
  i_quest: '<path d="M12 6h22a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H14" class="fo"/><path d="M12 6a4 4 0 0 0-4 4v4h8v-4a4 4 0 0 0-4-4zM16 14v28a4 4 0 0 1-8 0M20 16h12M20 22h12M20 28h8"/>',
  i_boon: '<path d="M14 8h20l8 10-18 24L6 18z" class="fo"/><path d="M6 18h36M18 8l-4 10 10 24 10-24-4-10M24 18v24"/>',
  i_ally: '<path d="M4 16l9-6 9 4 4-2 9-2 9 6-6 16-6 1-9 8-6-2-8-8-9-2z" class="fo"/><path d="M4 16l6 15M44 16l-6 16M22 14l-7 9a4 4 0 0 0 6 3l5-4 12 10M15 31l8 8a3 3 0 0 0 5-1l1-3M32 33l-3 3"/>',
  i_place: '<path d="M24 45C14 32 9 25 9 18a15 15 0 0 1 30 0c0 7-5 14-15 27z" class="fo"/><path d="M17 23V13h3v3h2.500v-3h3v3H28v-3h3v10z" class="f"/>',
  i_guest: '<path d="M9 44V14a15 11 0 0 1 30 0v30z" class="fo"/><path d="M16 44V32q0-6 8-6t8 6v12M24 25a6 6.500 0 1 0 0-13 6 6.500 0 0 0 0 13zM16 17q8-5 16 0M5 44h38"/>',
  i_omen: '<path d="M4 24c6-10 13-14 20-14s14 4 20 14c-6 10-13 14-20 14S10 34 4 24z" class="fo"/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="3" class="f"/><path d="M24 2v5M10 6l3 4M38 6l-3 4"/>',
});
// значок Дара — из уже нарисованных
const PERK_GLYPH = {
  p_gold: 'i_gold', g_gold: 'i_gold', p_sell: 'i_gold', p_roll: 'i_roll', g_roll: 'i_roll', p_shield: 'k_shield', g_shield: 'k_shield',
  p_bless: 'i_heart', g_eot: 'i_heart', p_up: 'i_up', g_tier: 'i_up', p_armor: 'i_armor', g_armor: 'i_armor',
  p_find: 'i_boon', p_tribe: 'i_boon', g_golden: 'i_boon', p_war: 'k_wind', g_war: 'k_wind', g_cry: 'k_fx', g_dr: 'k_dr',
};
// Дар фракции — знак фракции
const perkGlyph = (id) => glyph(PERK[id] && PERK[id].tr ? 't_' + PERK[id].tr : PERK_GLYPH[id] || 'i_boon');
// сложность Подвига
const QUEST_D = { 1: 'Лёгкая', 2: 'Средняя', 3: 'Трудная' };
const questD = (d) => (d ? `<i class="qd qd${d}">${QUEST_D[d]}</i>` : '');
const questGold = (g) => (g ? ` и <b>+${g}</b>${glyph('i_gold')}` : '');
// знамения партии (первое и, с 8-го хода, второе) и Дары, которые они дали всем — не личные
const omensOf = (v) => [v.omen, v.omen2].filter(Boolean);
function ownPerks(v, perks) {
  const out = (perks || []).slice();
  for (const o of omensOf(v)) { const k = OMEN[o] && OMEN[o].perk; const i = k ? out.indexOf(k) : -1; if (i >= 0) out.splice(i, 1); }
  return out;
}
const perkCount = (list) => { const c = {}; for (const id of list) c[id] = (c[id] || 0) + 1; return c; };
const choiceKey = (v) => (v.me.choice ? v.me.choice.k + ':' + v.round : '');
const BOON_LV = { 1: 'Малые Дары', 2: 'Великие Дары' };
const RELIC_LV = { 1: 'Реликвия', 2: 'Реликвия посильнее', 3: 'Великая реликвия' };
const relicGlyph = (id) => glyph('rl_' + id.slice(2)) || glyph('i_relic');
// название кнопки модуля — по включённым частям
function modsTitle(v) {
  const m = v.mods || {}, a = [];
  if (m.q) a.push('Подвиг');
  if (m.b) a.push('Дары');
  if (m.r) a.push('Реликвии');
  if (!a.length) return v.omen ? 'Знамение и союзы' : v.place ? 'Союзы и место боя' : 'Союзы';
  return a.length > 1 ? a.slice(0, -1).join(', ') + ' и ' + a[a.length - 1] : a[0];
}
// существа с реликвиями (стол и рука)
const relicHolders = (me) => me.board.concat(me.hand).filter((m) => m.rel && m.rel.length);

// кнопка в верхней строке
function modsBtnHTML(v) {
  const q = v.me.quest, rq = (v.me.relq || []).length;
  const onlyRel = v.mods && v.mods.r && !v.mods.q && !v.mods.b;
  const worn = relicHolders(v.me).reduce((n, m) => n + m.rel.length, 0);
  const al = allyOn({ ally: v.ally }, v.me.board).length, plain = !(v.mods && (v.mods.q || v.mods.b || v.mods.r)) && !v.omen; // только союзы (и гость, место, рост героя)
  const txt = rq ? '!' : q ? (q.done ? '✓' : `${q.n}/${q.need}`) : (v.me.perks || []).length ? String(v.me.perks.length) : onlyRel && worn ? String(worn) : plain && al ? String(al) : '';
  const g = plain ? 'i_ally' : rq || onlyRel ? 'i_relic' : q ? 'i_quest' : v.omen && !(v.me.perks || []).length ? 'i_omen' : 'i_boon';
  const t = modsTitle(v);
  return `<button type="button" class="tb mods${v.me.choice || rq ? ' due' : ''}${q && q.done ? ' done' : ''}" id="bMods" title="${esc(t)}" aria-label="${esc(t)}">${glyph(g)}${txt ? `<small>${txt}</small>` : ''}</button>`;
}

// сводка: знамение, подвиг, дары
function modsSheet(v) {
  const me = v.me, q = me.quest;
  const cnt = perkCount(ownPerks(v, me.perks));
  let h = `<h2>${esc(modsTitle(v))}</h2>`;
  h += allyRows(v) + placeRow(v) + guestRow(v) + growRow(v) + omenRows(v);
  if (v.mods && v.mods.q) {
    if (q) h += questRow(q);
    else h += `<div class="modrow muted">${glyph('i_quest')}<div><b>Подвиг</b><span>${v.round < 3 ? 'В начале 3-го хода — выбор одной из трёх задач с наградой: лёгкой, средней и трудной.' : 'Не выбран.'}</span></div></div>`;
  }
  if (v.mods && v.mods.b) {
    const next = v.round < 6 ? 'Малые Дары — в начале 6-го хода, великие — 9-го.' : v.round < 9 ? 'Великие Дары — в начале 9-го хода.' : '';
    if (next) h += `<p class="muted">${next}</p>`;
  }
  if (v.mods && v.mods.r) {
    const next = RELIC_ROUNDS.find((x) => x > v.round || (x === v.round && me.choice && me.choice.k === 'relic'));
    h += `<div class="modrow">${glyph('i_relic')}<div><b>Реликвии</b><span>На ${RELIC_ROUNDS.join(', ')}-м ходу — одна из трёх, бесплатно. Надевается на существо и остаётся с ним до конца партии, в том числе в золотом.${next ? ` Следующая — на ${next}-м ходу.` : ''}</span></div></div>`;
    for (const x of me.relq || []) h += `<div class="modrow due">${relicGlyph(x.id)}<div><b>«${esc(RELIC[x.id].name)}» ждёт</b><span>${esc(relicText(x.id, x.lv))}</span></div></div>`;
    for (const m of relicHolders(me)) for (const x of m.rel) h += `<div class="modrow">${relicGlyph(x.id)}<div><b>«${esc(RELIC[x.id].name)}» — ${esc(CARD[m.id].name)}</b><span>${esc(relicText(x.id, x.lv))}</span></div></div>`;
  }
  if (Object.keys(cnt).length) h += '<h3 class="modh">Ваши Дары</h3>' + Object.keys(cnt).map((id) => `<div class="modrow">${perkGlyph(id)}<div><b>${esc(PERK[id].name)}${cnt[id] > 1 ? ' ×' + cnt[id] : ''}</b><span>${esc(PERK[id].text)}</span></div></div>`).join('');
  else if (v.mods && (v.mods.b || v.mods.q)) h += '<p class="muted">Даров пока нет.</p>';
  const rq = (me.relq || []).length && me.board.length;
  h += `<div class="acts">${me.choice ? '<button class="btn" id="mdPick">К выбору</button>' : ''}${rq ? '<button class="btn" id="mdRel">Надеть реликвию</button>' : ''}<button class="btn sec" data-close>Закрыть</button></div>`;
  const s = openSheet(h);
  if ($('#mdPick')) $('#mdPick').onclick = () => { s.close(); App.choiceMin = null; App.update(); };
  if ($('#mdRel')) $('#mdRel').onclick = () => { s.close(); relicSheet(App.view); };
}

// ---------- союзы: пары фракций этой партии ----------
const tribeDot = (t) => `<i class="tdot tr-${t}">${glyph('t_' + t)}</i>`;
const allyName = ([a, b]) => `${TRIBES[a].name} и ${TRIBES[b].name}`;
// сложившиеся союзы — значками у подписи «Стол»
function allyMarks(v) {
  const on = allyOn({ ally: v.ally }, v.me.board);
  return on.length ? `<b class="lbx al" title="Союзы: ${on.map(allyName).join('; ')}" aria-label="Союзы: ${on.map(allyName).join('; ')}">${on.slice(0, 3).map(([a, b]) => `<span class="alp">${tribeDot(a)}${tribeDot(b)}</span>`).join('')}</b>` : '';
}
function allyRow(p, board, tier) {
  const [a, b] = p, na = board ? allyCount(board, a) : 0, nb = board ? allyCount(board, b) : 0, on = board && allyIs(board, p);
  return `<div class="modrow ally${on ? ' done' : ''}"><span class="alp big">${tribeDot(a)}${tribeDot(b)}</span><div><b>${allyName(p)}${on ? '<i class="qd">действует</i>' : ''}</b>`
    + (board ? `<span class="muted">На столе: ${TRIBES[a].name} ${Math.min(na, ALLY_NEED)}/${ALLY_NEED}, ${TRIBES[b].name} ${Math.min(nb, ALLY_NEED)}/${ALLY_NEED}</span>` : '')
    + `<span>${cap1(allyText(a, tier))}.</span><span>${cap1(allyText(b, tier))}.</span></div></div>`;
}
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const allyHead = `<p class="muted">Если на вашем столе по ${ALLY_NEED} существа обеих фракций союза (призванные не в счёт), в начале боя он даёт оба подарка.</p>`;
function allyRows(v) {
  if (!v.ally || !v.ally.length) return '';
  const on = (p) => allyIs(v.me.board, p) ? 0 : 1;
  return '<h3 class="modh">Союзы</h3>' + allyHead + v.ally.slice().sort((p, q) => on(p) - on(q)).map((p) => allyRow(p, v.me.board, v.me.tier)).join('');
}
// место боя: правило арены, сколько ещё действует и что потом
const PLACE = Object.fromEntries(PLACE_LIST.map((p) => [p.id, p]));
const placeTitle = (id) => `${PLACE[id].name} — «${PLACE[id].rule}»`;
function placeRow(v) {
  if (!v.place) return '';
  return `<div class="modrow plc">${glyph('i_place')}<div><b>Место боя: ${esc(placeTitle(v.place))}</b><span>${esc(PLACE[v.place].text)}</span>`
    + `<span class="muted">${v.placeLeft > 1 ? `Ещё ${v.placeLeft} ${plural(v.placeLeft, 'ход', 'хода', 'ходов')}` : 'Последний ход здесь'}, потом — ${esc(placeTitle(v.placeNext))}.</span></div></div>`;
}
function guestRow(v) {
  if (!v.mods || !v.mods.g) return '';
  let n = v.round; while (n < GUEST_FROM || (n - GUEST_FROM) % GUEST_EVERY || n === v.round) n++;
  return `<div class="modrow">${glyph('i_guest')}<div><b>Гость таверны</b><span>${v.guest && v.me.choice && v.me.choice.k === 'guest' ? `Сейчас — ${esc(GUEST[v.guest].name)}: ждёт вашего ответа. ` : ''}Следующий придёт в начале ${n}-го хода.</span></div></div>`;
}
function growRow(v) {
  if (!v.mods || !v.mods.h) return '';
  const me = v.me, g = me.grow;
  return `<div class="modrow${g ? ' done' : ''}">${glyph('i_up')}<div><b>Рост героя${g ? `: ${esc(GROW_LIST[g].name)}` : ''}</b><span>${g ? (g === 'sec' ? `Открыта и вторая сила — «${esc(powerOf(me.hero, me.pw ? 0 : 1).name)}». ` : '') + esc(growText(me.hero, me.pw, g)) : v.round < GROW_ROUND ? `В начале ${GROW_ROUND}-го хода — одно из двух улучшений силы героя.` : 'Не выбран.'}</span></div></div>`;
}

// строки знамений (первое; второе — с 8-го хода)
function omenRows(v) {
  let h = '';
  omensOf(v).forEach((o, i) => { h += `<div class="modrow omen">${glyph('i_omen')}<div><b>${i ? 'Второе знамение' : 'Знамение'}: ${esc(OMEN[o].name)}</b><span>${esc(OMEN[o].text)}</span></div></div>`; });
  if (v.omen && !v.omen2 && v.round < OMEN2_ROUND) h += `<p class="muted">Второе знамение — в начале ${OMEN2_ROUND}-го хода.</p>`;
  return h;
}
// строка Подвига: задача, прогресс, награда
function questRow(q) {
  const Q = QUEST[q.id], R = PERK[q.r];
  return `<div class="modrow${q.done ? ' done' : ''}">${glyph('i_quest')}<div><b>Подвиг «${esc(Q.name)}»${q.done ? ' — выполнен' : ''}${questD(q.d)}</b><span>${esc(questText(Q, q.need))}</span>`
    + `<div class="qbar"><i style="width:${Math.round(100 * q.n / q.need)}%"></i><em>${q.n} из ${q.need}</em></div>${Q.ev === 'streak' && !q.done ? '<span class="muted">Победы подряд — считается нынешняя серия.</span>' : ''}`
    + `<span class="rw">Награда: <b>${esc(R.name)}</b> — ${esc(R.text)}${questGold(q.g)}</span></div></div>`;
}
// модуль у соперника (окно игрока): Подвиг, Дары, реликвии на его столе в последнем бою
function oppModsHTML(v, p, b) {
  if (!v.mods) return '';
  let h = '';
  if (p.quest) h += questRow(p.quest);
  const cnt = perkCount(ownPerks(v, p.perks));
  for (const id of Object.keys(cnt)) h += `<div class="modrow">${perkGlyph(id)}<div><b>${esc(PERK[id].name)}${cnt[id] > 1 ? ' ×' + cnt[id] : ''}</b><span>${esc(PERK[id].text)}</span></div></div>`;
  for (const m of (b && b.board) || []) for (const x of m.rel || []) h += `<div class="modrow">${relicGlyph(x.id)}<div><b>«${esc(RELIC[x.id].name)}» — ${esc(CARD[m.id].name)}</b><span>${esc(relicText(x.id, x.lv))}</span></div></div>`;
  return h ? `<h3 class="modh">${esc(modsTitle(v))}</h3>${h}` : '';
}

// окно выбора: Подвиг, Дар, Реликвия, рост героя, предложения гостя таверны
const GROW_ICON = { up: 'i_up', sec: 'i_hero', cheap: 'i_cheap', twice: 'i_roll', gift: 'i_heart' };
function showChoice(v) {
  const me = v.me, c = me.choice, quest = c.k === 'quest', relic = c.k === 'relic', grow = c.k === 'grow', guest = c.k === 'guest';
  const free = quest || relic || grow; // без цены и без отказа
  const key = choiceKey(v);
  const title = grow ? 'Рост героя: выберите улучшение' : guest ? 'Гость таверны: ' + GUEST[c.id].name.toLowerCase() : relic ? RELIC_LV[c.lv] + ': выберите одну' : quest ? 'Подвиг: выберите задачу' : BOON_LV[c.lv] + ': выберите один';
  const sub = grow ? 'Герой освоился на поле боя — его сила растёт до конца партии.'
    : guest ? `${esc(GUEST[c.id].text)} Можно принять одно предложение или отказаться. У вас ${me.gold} ${plural(me.gold, 'золотой', 'золотых', 'золотых')}, здоровье ${me.hp}.`
    : relic ? 'Бесплатно. Реликвию вы наденете на существо на столе — она останется с ним до конца партии, в том числе в золотом.'
    : quest ? 'Выполните задачу до конца партии — получите награду навсегда. Считается всё, что вы сделаете с этого момента.'
    : `Дар действует до конца партии. Можно пропустить. У вас ${me.gold} золотых.`;
  const opts = c.opts.map((o, i) => {
    if (grow) {
      const pw = powerOf(me.hero, me.pw), sec = powerOf(me.hero, me.pw ? 0 : 1);
      const nm = o.id === 'up' ? `${GROW_LIST.up.name}: «${pw.name}»` : o.id === 'sec' ? `${GROW_LIST.sec.name}: «${sec.name}»` : GROW_LIST[o.id].name;
      return `<button type="button" class="chopt" data-i="${i}">${glyph(GROW_ICON[o.id])}<div><b>${esc(nm)}</b><span>${esc(growText(me.hero, me.pw, o.id))}</span>${o.id === 'up' ? `<span class="rw">Сейчас: ${esc(pw.text)}</span>` : o.id === 'sec' ? '<span class="rw">Прежняя сила остаётся.</span>' : ''}</div></button>`;
    }
    if (guest) {
      const d = GUEST[c.id].deals[i], why = c.why && c.why[i];
      return `<button type="button" class="chopt" data-i="${i}"${why ? ' data-poor="1"' : ''}><div><b>${esc(d.name)}</b><span>${esc(d.text)}</span>${why ? `<span class="rw no">${esc(why)}</span>` : ''}</div><span class="ccost${o.hp ? ' hpc' : ''}">${o.hp ? `<span class="cost">${o.hp}${glyph('i_heart')}</span>` : goldCost(o.cost)}</span></button>`;
    }
    if (relic) return `<button type="button" class="chopt" data-i="${i}">${relicGlyph(o)}<div><b>${esc(RELIC[o].name)}</b><span>${esc(relicText(o, c.lv))}</span></div></button>`;
    if (quest) {
      const Q = QUEST[o.id], R = PERK[o.r];
      return `<button type="button" class="chopt" data-i="${i}">${glyph('i_quest')}<div><b>${esc(Q.name)}${questD(o.d)}</b><span>${esc(questText(Q, o.n))}</span><span class="rw">${perkGlyph(o.r)}<b>${esc(R.name)}</b> — ${esc(R.text)}${questGold(o.g)}</span></div></button>`;
    }
    const P0 = PERK[o.id];
    return `<button type="button" class="chopt${P0.tr ? ' tribe' : ''}" data-i="${i}"${o.cost > me.gold ? ' data-poor="1"' : ''}>${perkGlyph(o.id)}<div><b>${esc(P0.name)}${P0.tr ? `<i class="qd tr">${esc(TRIBES[P0.tr].name)}</i>` : ''}</b><span>${esc(P0.text)}</span></div><span class="ccost">${goldCost(o.cost)}</span></button>`;
  }).join('');
  const head = guest ? `<div class="gsthd">${cardArt('gs_' + c.id)}<div><h2>${esc(title)}</h2><p class="muted">${sub}</p></div></div>` : grow ? `<div class="gsthd">${heroPortrait(me.hero, 'big')}<div><h2>${esc(title)}</h2><p class="muted">${sub}</p></div></div>` : `<h2>${title}</h2><p class="muted">${sub}</p>`;
  const s = openSheet(`${head}<div class="chlist">${opts}</div>`
    + `<div class="acts"><button class="btn sec" id="chMin">Свернуть</button>${free ? '' : `<button class="btn sec" id="chSkip">${guest ? 'Отказаться' : 'Пропустить'}</button>`}<button class="btn" id="chTake" disabled>${free ? 'Взять' : guest ? 'Принять' : 'Купить'}</button></div>`, { modal: true });
  if (App.choiceShown !== key) {
    App.choiceShown = key;
    sfx('discover');
    if (!RM()) $$('.chopt', s.el).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 80 + i * 90, easing: 'ease-out', fill: 'backwards' }));
  }
  let pick = -1, done = false;
  $$('.chopt', s.el).forEach((el) => el.addEventListener('click', () => {
    if (done) return;
    pick = +el.dataset.i;
    $$('.chopt', s.el).forEach((x) => x.classList.toggle('sel', x === el));
    const o = c.opts[pick], why = guest && c.why ? c.why[pick] : '';
    const poor = guest ? !!why : !free && o.cost > me.gold;
    $('#chTake').disabled = poor;
    $('#chTake').innerHTML = free ? 'Взять' : guest ? (why ? 'Сейчас нельзя' : o.hp ? `Принять · −${o.hp} здоровья` : o.cost ? `Принять · ${o.cost}${glyph('i_gold')}` : 'Принять бесплатно') : poor ? 'Не хватает золота' : c.opts[pick].cost ? `Купить · ${c.opts[pick].cost}${glyph('i_gold')}` : 'Взять бесплатно';
    sfx('tick');
  }));
  const send = (i) => {
    if (done) return;
    done = true;
    s.close();
    App.choiceMin = null;
    const r = App.ctrl.act({ t: 'choose', i });
    if (r && r.ok === false) done = false;
    else if (i >= 0) sfx(grow ? 'power' : free ? 'discover' : 'coin');
  };
  $('#chTake').onclick = () => { if (pick >= 0) send(pick); };
  if ($('#chSkip')) $('#chSkip').onclick = () => send(-1);
  $('#chMin').onclick = () => {
    App.choiceMin = key;
    s.close();
    App.update();
    if (!store.get('hintMin', false)) { store.set('hintMin', true); toast('Окно свёрнуто. Вернуться — кнопка «К выбору» справа вверху', 3800); }
  };
}

// реликвия ждёт: выбрать существо на столе
const relicKey = (v) => ((v.me.relq || [])[0] ? v.round + ':' + v.me.relq.length + ':' + v.me.relq[0].id : '');
function relicSheet(v) {
  const me = v.me, x = (me.relq || [])[0];
  if (!x) return;
  const R = RELIC[x.id];
  const busy = me.ready && App.ctrl.kind !== 'solo';
  const cards = busy ? '' : me.board.map((m) => cardHTML(m)).join('');
  const s = openSheet(`<div class="modrow rlhead">${relicGlyph(x.id)}<div><b>${esc(R.name)}</b><span>${esc(relicText(x.id, x.lv))}</span></div></div>`
    + `<p class="muted">${me.board.length ? 'На кого надеть? Реликвия останется с существом до конца партии, в том числе в золотом.' : 'Выставьте существо на стол — потом наденьте реликвию.'} Реликвия подождёт: наденьте её, когда захотите, хоть через несколько ходов.</p>`
    + (cards ? `<div class="mini merge-pick rlb" style="--cw:min(96px,22vw)">${cards}</div>` : '')
    + '<div class="acts"><button class="btn sec" id="rlLater">Позже</button></div>', { modal: true });
  $('#rlLater').onclick = () => { App.relMin = relicKey(App.view); s.close(); App.update(); };
  $$('.rlb .card', s.el).forEach((b) => b.addEventListener('click', () => {
    App.relMin = null;
    s.close();
    const res = App.ctrl.act({ t: 'relic', u: +b.dataset.u });
    if (!res || res.ok !== false) sfx('discover');
  }));
}

// знамение партии — один раз в начале; второе — один раз на 8-м ходу
function omenIntro(v, gid) {
  const two = !!v.omen2 && v.round >= OMEN2_ROUND && v.round <= OMEN2_ROUND + 1;
  if (!v.omen || (v.round > 2 && !two)) return false;
  const key = two ? gid + ':2' : gid;
  const seen = store.get('omenSeen', {});
  if (seen[key]) return false;
  seen[key] = 1;
  const ks = Object.keys(seen);
  if (ks.length > 30) delete seen[ks[0]];
  store.set('omenSeen', seen);
  const id = two ? v.omen2 : v.omen, o = OMEN[id];
  const s = openSheet(`<div class="omenbig">${glyph('i_omen')}</div><h2 style="text-align:center">${two ? 'Второе знамение' : 'Знамение партии'}: ${esc(o.name)}</h2><p style="text-align:center">${esc(o.text)}</p><p class="muted" style="text-align:center">${two ? `Теперь действуют оба: и «${esc(OMEN[v.omen].name)}», и это.` : 'Действует на всех до конца партии.'} Посмотреть ещё раз — в «Меню».</p><div class="acts"><button class="btn" data-close>Понятно</button></div>`, {
    // закрыли — следующее окно начала хода (Раскопки, выбор, реликвия), если оно ждёт
    onClose: () => setTimeout(() => { if (App.screen === 'game' && !sheetOpen()) App.update(); }, 60),
  });
  sfx('discover');
  if (!RM()) { const g = $('.omenbig', s.el); if (g) g.animate([{ transform: 'scale(.3) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'ease-out' }); }
  return true;
}
