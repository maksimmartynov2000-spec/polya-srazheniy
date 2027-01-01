// ===================== ЭКРАН ТАВЕРНЫ =====================
// Слева — участники (здоровье, уровень таверны; красное кольцо — следующий соперник).
// Сверху — таверна: улучшить, обновить, заморозить, сила героя, золото, «В бой».
// Ряды: витрина, ваш стол, рука. Существо можно перетащить (купить, выставить, переставить, продать)
// или нажать на него — откроется окно с описанием и кнопками.

// Подписи у витрины — то, что копится у игрока: луна (сколько до полнолуния), Котёл (сколько жертв из нужных), Кладбище.
// Видны, если эта фракция есть в партии или у игрока уже что-то накоплено. Нажать — подробно (stateSheet).
const pips = (n, max, cls) => `<i class="tdp ${cls}">${Array.from({ length: max }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</i>`;
function stateChips(v) {
  const me = v.me, t = v.tribes || [], out = [], every = v.me.moonEvery || MOON_EVERY, left = moonIn(v.round, every), grave = me.grave || [], pot = me.pot || [];
  if (t.includes('in') || me.moon || me.board.some((m) => m.kw.were)) out.push(`<b class="lbx mn${me.moon ? ' full' : ''}" title="${esc(moonText(v))}" aria-label="${esc(moonText(v))}">Луна${pips(me.moon ? every : every - left, every, 'mn')}</b>`);
  if (t.includes('az') || me.potNeed) { const need = me.potNeed || POT_NEED; out.push(`<b class="lbx pt" title="Котёл: ${pot.length} из ${need} жертв" aria-label="Котёл, ${pot.length} из ${need}">Котёл${pips(pot.length, need, 'pt')}</b>`); }
  if (t.includes('jp') || grave.length) out.push(`<b class="lbx gr" title="На вашем Кладбище: ${grave.length}">Кладбище ${grave.length}</b>`);
  return out;
}
// подпись стола: заклинания «в этом бою», если есть
const nfLabel = (me) => { const l = Object.keys(me.nf || {}), t = 'В этом бою: ' + l.map((k) => SPELL[NF_SPELL[k]].name).join(', '); return l.length ? `<span class="lbl tap" id="bNf" role="button" tabindex="0" aria-label="${esc(t)}" title="${esc(t)}"><span class="lbw">Стол</span><b class="lbx nf">Чары${l.length > 1 ? ' ' + l.length : ''}</b></span>` : '<span class="lbl"><span class="lbw">Стол</span></span>'; };
// карта сама по себе — без усилений
const plainCard = (id) => { const c = CARD[id]; return { u: 0, id, atk: c.atk, hp: c.hp, kw: Object.fromEntries(c.kw.map((k) => [k, 1])) }; };
const moonText = (v) => { const n = moonIn(v.round, v.me.moonEvery); return v.me.moon ? 'Сегодня полнолуние' : `До полнолуния ${n} ${plural(n, 'ход', 'хода', 'ходов')}`; };
// окно «что накоплено»: луна, Котёл с жертвами и будущим зельем, Кладбище со всеми, кого можно поднять
function stateSheet(v) {
  const me = v.me, t = v.tribes || [], grave = me.grave || [], pot = me.pot || [];
  let h = '<h2>Ваши запасы</h2>';
  for (const k of Object.keys(me.nf || {})) h += `<h3>${glyph('t_sp')} ${esc(SPELL[NF_SPELL[k]].name)}${me.nf[k] > 1 ? ' ×' + me.nf[k] : ''}</h3><p class="muted">${SPELL[NF_SPELL[k]].text}</p>`;
  if (t.includes('in') || me.moon || me.board.some((m) => m.kw.were)) h += `<h3>${glyph('i_moon')} ${moonText(v)}</h3><p class="muted">Полнолуние — каждый ${me.moonEvery || MOON_EVERY}-й ход. В такой ход ваши существа с Обращением начинают бой зверями.</p>`;
  if (t.includes('az') || me.potNeed) {
    const need = me.potNeed || POT_NEED, a = Math.ceil(sum(pot, (x) => x.a) / POT_PART), hp = Math.ceil(sum(pot, (x) => x.h) / POT_PART);
    const br = [...new Set([].concat(...pot.map((x) => tribesOf(CARD[x.id]))))].map((f) => BREW[f].s), kx = [...new Set([].concat(...pot.map(potKws)))].map((k) => KW[k].name);
    h += `<h3>${glyph('i_pot')} Котёл: ${pot.length} из ${need}</h3><p class="muted">${potOn(me) ? 'Продавайте существ или приносите их в жертву — они идут в Котёл.' : 'Котёл закипит, когда на вашем столе появится существо Ковена.'}`
      + `${pot.length ? ` Сейчас в зелье: +${a}/+${hp}${br.length || kx.length ? ', ' + esc(kx.concat(br).join(', ')) : ''}.` : ''}${me.brewX ? ` Следующее зелье — и ещё ${me.brewX} ${plural(me.brewX, 'такое', 'таких', 'таких')} же.` : ''}</p>`
      + (pot.length ? `<div class="mini">${pot.map((x) => cardHTML({ u: 0, id: x.id, atk: x.a, hp: x.h, kw: {} })).join('')}</div>` : '');
  }
  if (t.includes('jp') || grave.length) h += `<h3>${glyph('i_grave')} Кладбище: ${grave.length}</h3><p class="muted">${grave.length ? 'Первым поднимается самое сильное — с числами карты, без ваших усилений.' : 'Здесь окажутся ваши существа, погибшие в бою.'}</p>`
    + (grave.length ? `<div class="mini">${grave.map((x) => cardHTML(plainCard(x))).join('')}</div>` : '');
  openSheet(h + '<div class="acts stick"><button class="btn sec" data-close>Закрыть</button></div>');
}
const ICON_MENU = '<svg class="gl" viewBox="0 0 48 48"><path d="M10 14h28M10 24h28M10 34h28"/></svg>';

// кнопка улучшения: «★2→3», цена — отдельно за чертой, чтобы уровень и цена не читались одним числом
const tierLabel = (t, top) => `<span class="tnum"><i>★</i>${t}${t < top ? `<em>→${t + 1}</em>` : ''}</span>`;
// здоровье с бронёй и золото с запасом — отдельно: показ эффектов меняет их по мере прилёта (drawPlayer в 57-anim)
const hpbHTML = (me) => `${glyph('i_heart')}${me.hp}${me.armor ? `<small class="arm">${glyph('i_armor')}${me.armor}</small>` : ''}`;
const goldHTML = (me) => `${me.gold}<small>/${me.maxGold}</small>${me.bank ? `<small class="bank" title="В следующем ходу — ещё ${me.bank}">+${me.bank}</small>` : ''}`;
function goldCost(n) { return `<span class="cost">${n}${glyph('i_gold')}</span>`; }

// цена существа из витрины — от движка (скидка бывает не на всех)
const priceOf = (me, m) => (me.minCost && me.minCost[m.u] != null ? me.minCost[m.u] : me.buyCost);

function showGame(v) {
  const prev = tableSnap(); // где были карточки — чтобы показать, что изменилось
  const lbs = lbSnap();
  if (!App.eotShow) App.lastGv = v;
  const me = v.me;
  const c = App.ctrl;
  const portrait = window.innerWidth < window.innerHeight;
  const pp = portrait && window.innerWidth <= 600; // телефон стоя: ряды по 4, рука лентой, соперники полосой сверху
  const hero = HERO[me.hero];
  const pow = powerOf(me.hero, me.pw);
  const ps = me.power || {};
  const order = v.players.slice().sort((a, b) => (b.alive - a.alive) || (a.alive ? b.hp - a.hp : a.place - b.place));
  const oppName = v.opp === -1 ? (v.ghost ? 'тень ' + v.ghost.name : 'отражение') : (v.players.find((p) => p.pid === v.opp) || {}).name;
  const netWait = c.kind !== 'solo' && me.ready;
  // окно Раскопок свёрнуто — стол виден целиком, вместо «В бой» кнопка «К выбору»
  const discMin = !!(me.disc && me.disc.length && App.discMin === me.disc[0].u);
  // то же для выбора Подвига или Дара (модуль)
  const chMin = !!(me.choice && !(me.disc && me.disc.length) && App.choiceMin === choiceKey(v));
  const pickBtn = discMin || chMin;
  // покупок за ход: осталось / всего
  const buyLeft = me.buyMax ? Math.max(0, me.buyMax - (me.buys || 0)) : Infinity;

  const lb = order.map((p) => {
    const off = c.offline && c.offline(p.pid);
    return `<button type="button" class="lbi${p.pid === me.pid ? ' me' : ''}${p.pid === v.opp ? ' opp' : ''}${p.alive ? '' : ' dead'}" data-pl="${p.pid}" aria-label="${esc(p.name)}${p.alive ? '' : ', выбыл, ' + p.place + '-е место'}">`
      + (p.foe ? foePort(p) : heroPortrait(p.hero))
      + (p.alive && p.armor ? `<span class="lba" title="Броня">${p.armor}</span>` : '')
      + (c.kind !== 'solo' && !p.bot && p.alive ? `<i class="rdy${off ? ' off' : p.ready ? '' : ' wait'}"></i>` : '')
      + `<span class="lbs"><span class="lbh">${p.foe ? 'враг' : p.alive ? p.hp : p.place + '-е'}</span><span class="lbt">${p.alive ? '★' + p.tier : 'выбыл'}</span></span></button>`;
  }).join('');

  const chips = stateChips(v);
  const lay = App.lay && App.lay.key === innerWidth + 'x' + innerHeight + (pp ? 'p' : '') ? App.lay : null;
  const topT = me.upMax || 6; // высший уровень таверны для меня: 6 или 7
  const upNo = me.tier >= topT ? (topT < 7 ? 'Это высший уровень таверны в этой партии' : 'Это высший уровень таверны') : me.upLock || (me.gold < me.upCost ? `Не хватает золота: нужно ${me.upCost}, у вас ${me.gold}` : '');
  const rollNo = me.gold < me.rollCost ? `Не хватает золота: нужно ${me.rollCost}, у вас ${me.gold}` : '';
  const upTitle = me.tier >= topT ? 'Это высший уровень' : me.upLock ? esc(me.upLock) : `Улучшить до ${me.tier + 1}-го уровня за ${me.upCost} ${plural(me.upCost, 'золотой', 'золотых', 'золотых')}`;
  const html = `<div class="game${portrait ? ' portrait two' : ''}${pp ? ' pp' : ''}${me.frozen ? ' frozen' : ''}${lay ? ' ' + lay.cls : ''}" id="game"${lay ? ` style="${lay.st}"` : ''}>
    <div class="lb" id="lb">${lb}</div>
    <div class="tav" id="tav">
      <div class="bar">
        <button type="button" class="tb mnb" id="bMenu" aria-label="Меню, ход ${v.round}">${ICON_MENU}<small class="rnd">ход ${v.round}</small></button>
        <button type="button" class="tb tierb${me.tier >= 7 ? ' t7' : ''}" id="bUp" ${netWait ? 'disabled' : upNo ? 'aria-disabled="true"' : ''} title="${upTitle}" aria-label="Таверна ${me.tier}-го уровня. ${upTitle}">${tierLabel(me.tier, topT)}${me.tier < topT ? goldCost(me.upCost) : ''}</button>
        <button type="button" class="tb" id="bRoll" ${netWait ? 'disabled' : rollNo ? 'aria-disabled="true"' : ''} title="Обновить витрину">${glyph('i_roll')}${goldCost(me.rollCost)}${me.freeRef > 1 ? `<small>×${me.freeRef}</small>` : ''}</button>
        <button type="button" class="tb${me.frozen ? ' on' : ''}" id="bFreeze" ${netWait ? 'disabled' : ''} title="Заморозить витрину" aria-pressed="${me.frozen}">${glyph('i_freeze')}</button>
        <span class="sp"></span>
        ${modsBtnHTML(v)}
        <button type="button" class="tb pow${ps.active ? (ps.can ? '' : ' used') : ' passive'}" id="bPow" title="${esc(pow ? pow.name : '')}">${heroPortrait(me.hero)}${ps.active ? goldCost(ps.cost) : (me.pwc ? `<small class="cnt">${me.pwc}</small>` : '<small>сила</small>')}</button>
        <span class="tb hpb" title="Здоровье и броня">${hpbHTML(me)}</span>
        <span class="tb goldb${me.buyMax ? ' wbuy' : ''}" title="Золото">${glyph('i_gold')}<span class="gcol"><span class="gtop">${goldHTML(me)}</span>${me.buyMax ? `<span class="buyc${buyLeft <= 0 ? ' out' : ''}" id="bBuys" title="Покупок в этом ходу осталось ${buyLeft} из ${me.buyMax}">${glyph('i_cart')}${buyLeft}<small>/${me.buyMax}</small></span>` : ''}</span></span>
        <i class="brk"></i>
        <button type="button" class="tb go${netWait ? ' wait' : ''}${pickBtn ? ' pick' : ''}" id="bGo">${netWait ? 'Ждём…' : pickBtn ? 'К выбору' : 'В бой'}</button>
      </div>
      <div class="zone shop${buyLeft <= 0 ? ' nobuy' : ''}${chips.length > 2 ? ' l3' : ''}" id="zShop" data-zone="shop"><span class="lbl${chips.length ? ' tap' : ''}"${chips.length ? ' id="bState" role="button" tabindex="0" aria-label="Ваши запасы"' : ''}><span class="lbw">Таверна</span>${chips.map((x) => ' ' + x).join('')}</span>${me.shop.map((m) => cardHTML(m, m.sp ? { cost: me.spCost ? me.spCost[m.u] : null } : bloodOf(m, me) ? { blood: bloodOf(m, me) } : priceOf(me, m) === RULES.buy ? null : { cost: priceOf(me, m) })).join('') || '<span class="empty">Витрина пуста — обновите</span>'}</div>
      <div class="zone board" id="zBoard" data-zone="board">${nfLabel(me)}${me.board.map((m) => cardHTML(m)).join('') || '<span class="empty">Перетащите существо сюда</span>'}</div>
      <div class="zone hand" id="zHand" data-zone="hand"><span class="lbl"><span class="lbw">Рука</span>${me.owe ? `<b class="lbx owe" title="Рука полна: эти карты придут, как только будет место">ждут: ${me.owe}</b>` : ''}</span>${me.hand.map((m) => cardHTML(m)).join('') || '<span class="empty">Рука пуста</span>'}</div>
      ${netWait ? `<div class="wait-note">Ждём других игроков · соперник: ${esc(oppName || '—')}</div>` : ''}
    </div>
  </div>`;
  const keepSheet = App.screen === 'game' && sheetOpen() && App.sheetKeep;
  if (!keepSheet) closeSheet();
  show('game', html);
  layoutGame();
  animateTable(prev, v);
  animateLb(v, lbs);
  for (const u of me.flash || []) { const el = $(`#game .card[data-u="${u}"]`); if (el) el.classList.add('flash'); }

  $('#bMenu').onclick = gameMenu;
  // кнопка не работает — по нажатию говорит почему: на телефоне подсказки по наведению нет
  $('#bUp').onclick = () => (upNo ? toast(upNo) : c.act({ t: 'up' }));
  $('#bRoll').onclick = () => (rollNo ? toast(rollNo) : c.act({ t: 'roll' }));
  $('#bFreeze').onclick = () => c.act({ t: 'freeze' });
  $('#bPow').onclick = () => heroInfo(me.hero, true, me.pw, me.grow);
  $('#bGo').onclick = () => {
    if (me.disc && me.disc.length) { App.discMin = null; App.sotWait = 0; App.update(); return; }
    if (me.choice && !netWait) { App.choiceMin = null; App.sotWait = 0; App.update(); return; }
    if (netWait) { c.act({ t: 'unready' }); return; }
    c.act({ t: 'ready' });
  };
  $$('#lb .lbi').forEach((b) => b.addEventListener('click', () => playerInfo(+b.dataset.pl)));
  if ($('#bNf')) $('#bNf').onclick = () => stateSheet(v);
  if ($('#bState')) $('#bState').onclick = () => stateSheet(v);
  bindCards();
  $('#tav').addEventListener('click', (e) => { if (App.sotWait && !drag && !e.target.closest('button, .card, [role="button"]')) { App.sotWait = 0; gameSheets(App.view); } });
  if ($('#bMods')) $('#bMods').onclick = () => modsSheet(v);
  bakeBeasts(v);
  gameSheets(v);
  if (App.firstGameHint !== false && v.round === 1 && !store.get('hinted', false)) { store.set('hinted', true); setTimeout(() => { if (App.screen === 'game') toast('Перетащите существо из таверны на стол или нажмите на него', 3800); }, 400); }
}

// окна поверх таверны: Раскопки, выбор Подвига, Дара или Реликвии, надеть реликвию, знамение.
// Ждут, пока закончится показ: в начале хода — «Ход N» и эффекты, после действия — его анимация (App.sotWait, ставит
// animateTable): иначе эффекты шли под окном и их не было видно (решения от 19.12.2026 и 30.12.2026).
// Ждать не хочется — коснуться пустого места стола
function gameSheets(v) {
  if (App.sotWait || App.screen !== 'game' || !v || !v.me) return;
  const c = App.ctrl, me = v.me;
  const netWait = c.kind !== 'solo' && me.ready;
  const discMin = !!(me.disc && me.disc.length && App.discMin === me.disc[0].u);
  const chMin = !!(me.choice && !(me.disc && me.disc.length) && App.choiceMin === choiceKey(v));
  // новое знамение (показывается один раз) — первым: оно может сразу что-то дать («Дары небес» — Раскопки), и должно быть понятно откуда
  if (v.omen && !sheetOpen() && omenIntro(v, c.gid)) return;
  if (me.disc && me.disc.length && !discMin) showDiscover(me.disc, me.discT);
  else if (me.choice && !chMin && !netWait) showChoice(v);
  else {
    if ((me.relq || []).length && me.board.some((m) => relicFits(me.relq[0].id, m)) && !netWait && !sheetOpen() && App.relMin !== relicKey(v)) relicSheet(v);
  }
}

// размеры карточек под экран
function layoutGame() {
  const game = $('#game'), tav = $('#tav');
  if (!game || !tav) return;
  if (game.classList.contains('two')) { layoutPortrait(game, tav); return; }
  const W = tav.clientWidth - 16 - 36 + 26, H = tav.clientHeight; // 36 — поля ряда (слева подпись «Таверна», «Стол», «Рука»)
  // телефон боком: высоты мало — карточки чуть ниже, рука мельче
  const short = H < 520;
  const cr = short ? 1.16 : 1.28;
  const g0 = H < 430 ? 6 : H < 700 ? 9 : 12;
  const hand = $('#zHand') ? $$('#zHand .card').length : 0;
  const shopN = $$('#zShop .card').length; // у Гермеса в витрине бывает 8 — тогда мельче только витрина
  const rowsH = H - 46 - 4 * g0 - 22;
  const hk = short ? 0.62 : 0.72;
  // высота ряда: карточка + свисающие кружки атаки и здоровья (0,1 ширины) + отступы
  const byH = (rowsH - 18) / ((cr + 0.1) * (2 + hk));
  const seats = Math.max(7, (App.view && App.view.me && App.view.me.max) || 7); // с Даром «Длинный стол» — 8
  const byW = (W - 26) / (seats + 0.2 + (seats - 1) * 0.1); // между карточками — не меньше 0,1 ширины, чтобы кружки соседей не слипались
  const cw = Math.max(54, Math.min(168, byH, byW, (W - 26 - (seats - 1) * g0) / seats));
  const gap = Math.max(g0, Math.round(cw * 0.1));
  let hw = cw * hk;
  if (hand > 7) hw = Math.min(hw, (W - 26 - (hand - 1) * gap) / (hand + 0.1));
  const zs = $('#zShop');
  if (zs) {
    const l3 = zs.classList.contains('l3'), sW = W - 26 - (l3 ? parseFloat(getComputedStyle(zs).paddingLeft) - 30 : 0);
    const sw = shopN > 7 || (l3 && shopN > 6) ? Math.min(cw, sW / (shopN + 0.2 + (shopN - 1) * 0.1), (sW - (shopN - 1) * g0) / shopN) : cw;
    if (sw < cw) zs.style.setProperty('--cw', sw.toFixed(1) + 'px'); else zs.style.removeProperty('--cw');
  }
  // осталась высота (ширину держит ряд из семи) — карточки чуть выше: имя не прячется за кружками
  const crx = Math.max(cr, Math.min(1.28, (rowsH - 18) / (2 * cw + Math.max(44, hw)) - 0.1));
  layApply(game, { '--cw': cw.toFixed(1) + 'px', '--hw': Math.max(44, hw).toFixed(1) + 'px', '--gap': gap + 'px', '--cr': crx.toFixed(3) }, { short, tiny: H < 340, hsmall: hw < 72 }, false);
}
// размеры — в стиль #game; запоминаем, чтобы следующий показ сразу вышел с ними (App.lay) и страницу не раскладывать дважды
function layApply(game, vars, cls, pp) {
  const st = Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
  if (game.getAttribute('style') !== st) game.setAttribute('style', st);
  for (const [k, on] of Object.entries(cls)) if (game.classList.contains(k) !== on) game.classList.toggle(k, on);
  App.lay = { key: innerWidth + 'x' + innerHeight + (pp ? 'p' : ''), st, cls: Object.keys(cls).filter((k) => cls[k]).join(' ') };
}

// экран стоя (телефон и планшет): витрина и стол — по 4 в ряд (два ряда: 4 + 3, иногда 4 + 4), рука — одним рядом,
// на телефоне — лентой с прокруткой. Так карточки на планшете в полтора раза крупнее, чем семь в ряд.
const PP_ROW = 4;
function layoutPortrait(game, tav) {
  const pp = game.classList.contains('pp');
  const bar = $('.bar', tav);
  const W = tav.clientWidth - (pp ? 12 : 16); // поля .tav
  const H = tav.clientHeight - (pp ? 10 : 14) - (bar ? bar.offsetHeight : 96);
  const g = pp ? 8 : 12, lblH = pp ? 16 : 24, cr = 1.28, rg = 0.12; // rg — промежуток между рядами (доля ширины)
  const hk = pp ? 0.78 : 0.72; // рука чуть мельче, зато листается
  // по высоте: 2 ряда витрины + 2 ряда стола + рука, у каждого ряда подпись сверху и кружки снизу
  const byH = (H - 3 * g - 3 * lblH - 3 * 8) / ((cr + 0.1) * (4 + hk) + 2 * rg);
  const byW = (W - 12) / (PP_ROW + (PP_ROW - 1) * 0.12);
  const cw = Math.max(54, Math.min(pp ? 130 : 170, byH, byW));
  const gap = Math.max(g, Math.round(cw * 0.12));
  // поля ряда — так, чтобы в строку помещалось ровно 4 карточки
  const pi = Math.max(6, Math.floor((W - (PP_ROW * cw + (PP_ROW - 1) * gap)) / 2) - 2);
  let hw = cw * hk;
  const hand = $$('#zHand .card').length;
  if (!pp && hand > 1) hw = Math.min(hw, (W - 26 - (hand - 1) * gap) / (hand + 0.1));
  const zs = $('#zShop');
  if (zs) zs.style.removeProperty('--cw');
  layApply(game, { '--cw': cw.toFixed(1) + 'px', '--hw': Math.max(44, hw).toFixed(1) + 'px', '--gap': gap + 'px', '--pi': pi + 'px' }, { short: false, tiny: false, hsmall: hw < 60 }, pp);
}

function zoneOf(el) { const z = el.closest('[data-zone]'); return z ? z.dataset.zone : null; }

// ---------- нажатия и перетаскивание ----------
function bindCards() {
  $$('#game .zone .card').forEach((el) => el.addEventListener('pointerdown', (e) => startPress(e, el)));
}

let drag = null;
// каждый кадр карточка догоняет палец; чем быстрее ведут, тем сильнее наклон — как у настоящей карты в руке
function dragFrame(d) {
  if (drag !== d || !d.ghost) return;
  const px = d.gx;
  d.gx += (d.x - d.gx) * 0.62; d.gy += (d.y - d.gy) * 0.62;
  const want = RM() ? 0 : Math.max(-14, Math.min(14, (d.gx - px) * 0.9));
  d.tilt += (want - d.tilt) * 0.2;
  d.sc += (1.1 - d.sc) * 0.25;
  d.ghost.style.transform = `translate3d(${(d.gx - d.x0).toFixed(1)}px, ${(d.gy - d.y0).toFixed(1)}px, 0) rotate(${d.tilt.toFixed(2)}deg) scale(${d.sc.toFixed(3)})`;
  requestAnimationFrame(() => dragFrame(d));
}
function startPress(e, el) {
  if (e.button > 0 || drag || App.eotBusy) return;
  const v = App.view;
  if (!v || !v.me) return;
  const from = zoneOf(el);
  const u = +el.dataset.u;
  const r = el.getBoundingClientRect();
  drag = { el, from, u, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, ghost: null, pid: e.pointerId };
  try { el.setPointerCapture(e.pointerId); } catch (err) { /* не страшно */ }
  const move = (ev) => {
    if (!drag || ev.pointerId !== drag.pid) return;
    const dist = Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0);
    if (!drag.moved && dist > 9) {
      if (v.me.ready && App.ctrl.kind !== 'solo') return;
      drag.moved = true;
      const g = el.cloneNode(true);
      g.classList.add('ghost');
      const cs = getComputedStyle(el); // размер карточки — из ряда, откуда её взяли (рука мельче стола)
      g.style.setProperty('--cw', cs.getPropertyValue('--cw')); g.style.setProperty('--cr', cs.getPropertyValue('--cr') || '1.28');
      g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
      g.style.left = r.left + 'px'; g.style.top = r.top + 'px';
      $('#game').appendChild(g);
      drag.ghost = g;
      drag.x = drag.gx = ev.clientX; drag.y = drag.gy = ev.clientY; drag.tilt = 0; drag.sc = 1;
      dragFrame(drag);
      el.classList.add('drag-src');
    }
    if (drag.moved) {
      drag.x = ev.clientX; drag.y = ev.clientY;
      dragOver(ev.clientX, ev.clientY);
    }
  };
  const up = (ev) => {
    if (!drag || ev.pointerId !== drag.pid) return;
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    const d = drag;
    drag = null;
    if (d.ghost) { App.dropFrom = { u: d.u, r: d.ghost.getBoundingClientRect() }; d.ghost.remove(); }
    el.classList.remove('drag-src');
    clearDropMarks();
    unmarkSpell();
    if (!d.moved) { if (ev.type === 'pointerup') cardTap(d.from, d.u); return; }
    if (ev.type === 'pointerup') dropAt(d, ev.clientX, ev.clientY);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}

function zoneAt(x, y) {
  for (const id of ['zShop', 'zBoard', 'zHand']) {
    const z = $('#' + id);
    if (!z) continue;
    const r = z.getBoundingClientRect();
    if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 10 && y <= r.bottom + 10) return z;
  }
  return null;
}
// место на столе под пальцем. Стол бывает в два ряда (телефон стоя): сначала ищем ряд, ближайший к пальцу,
// все карточки рядов выше идут до него, в самом ряду — те, чья середина левее пальца
function boardSpot(x, y, skipU, zone) {
  const rs = $$((zone || '#zBoard') + ' .card').filter((c) => +c.dataset.u !== skipU).map((c) => c.getBoundingClientRect());
  if (!rs.length) return { i: 0, rs, row: null };
  let row = rs[0];
  if (y != null) for (const r of rs) if (Math.abs(y - (r.top + r.bottom) / 2) < Math.abs(y - (row.top + row.bottom) / 2)) row = r;
  const same = (r) => Math.abs(r.top - row.top) < 3;
  let i = 0;
  for (const r of rs) if ((!same(r) && r.top < row.top) || (same(r) && x > r.left + r.width / 2)) i++;
  return { i, rs, row };
}
// рука-лента (телефон стоя) листается пальцем вбок — порядок в ней меняют кнопками в окне карты
const stripHand = () => !!$('#game.pp');
function boardIndexAt(x, skipU, y) { return boardSpot(x, y, skipU).i; }
function clearDropMarks() {
  $$('.zone.drop, .zone.sell-drop').forEach((z) => z.classList.remove('drop', 'sell-drop'));
  $$('.slot-mark').forEach((s) => s.remove());
}
// Слияние: существо отпускают на середину другого существа на столе
function mergeTarget(x, y, d) {
  const id = cardIdOf(d);
  if (!id || !CARD[id].merge || d.from === 'board') return null;
  for (const c of $$('#zBoard .card')) {
    if (+c.dataset.u === d.u || !mergeFits({ id }, App.view.me.board.find((m) => m.u === +c.dataset.u) || { id })) continue;
    const r = c.getBoundingClientRect();
    if (x > r.left + r.width * 0.22 && x < r.right - r.width * 0.22 && y > r.top - 4 && y < r.bottom + 4) return c;
  }
  return null;
}
function cardIdOf(d) {
  const me = App.view && App.view.me;
  if (!me) return null;
  const m = me.shop.concat(me.hand, me.board).find((x) => x.u === d.u);
  return m ? m.id : null;
}
function unmarkMerge() { for (const c of $$('#zBoard .card.merge-tgt')) c.classList.toggle('merge-tgt', false); }
// заклинание на существо: какое заклинание тянут (из руки или витрины), подходит ли существо
function tgSpellOf(d) {
  const id = cardIdOf(d);
  return id && CARD[id].spell && CARD[id].tg && (d.from === 'hand' || d.from === 'shop') ? CARD[id] : null;
}
function tgOk(sp, u) { const me = App.view.me, m = me.board.find((x) => x.u === u); return !!m && sp.tg(me, m); }
function spDropTarget(x, y, d) {
  const sp = tgSpellOf(d);
  if (!sp) return null;
  for (const c of $$('#zBoard .card')) {
    const r = c.getBoundingClientRect();
    if (x > r.left - 4 && x < r.right + 4 && y > r.top - 8 && y < r.bottom + 8) return tgOk(sp, +c.dataset.u) ? c : null;
  }
  return null;
}
function markSpell(d, hot) {
  const sp = tgSpellOf(d);
  if (!sp) return;
  for (const c of $$('#zBoard .card')) {
    const okk = tgOk(sp, +c.dataset.u);
    c.classList.toggle('sp-ok', okk && c !== hot); c.classList.toggle('sp-no', !okk); c.classList.toggle('sp-tgt', c === hot);
  }
}
function unmarkSpell() { for (const c of $$('#zBoard .card.sp-ok, #zBoard .card.sp-no, #zBoard .card.sp-tgt')) c.classList.remove('sp-ok', 'sp-no', 'sp-tgt'); }
function dragOver(x, y) {
  clearDropMarks();
  unmarkMerge();
  if (tgSpellOf(drag)) {
    // заклинание на существо: светятся подходящие, под пальцем — цель; из витрины в руку — как обычно
    const st = spDropTarget(x, y, drag);
    markSpell(drag, st);
    if (st) return;
  }
  const mt = mergeTarget(x, y, drag);
  if (mt) { mt.classList.add('merge-tgt'); return; }
  const z = zoneAt(x, y);
  if (!z) return;
  const to = z.dataset.zone, from = drag.from;
  const sid = cardIdOf(drag);
  if (from === 'shop' && sid && CARD[sid].spell) { if (to !== 'shop') z.classList.add('drop'); return; }
  if (from === 'hand' && to !== 'hand' && sid && CARD[sid].spell) { if (to === 'board') z.classList.add('drop'); return; }
  if (from === 'board' && to === 'shop') { z.classList.add('sell-drop'); return; }
  if ((to === 'board' && (from === 'shop' || from === 'hand' || from === 'board')) || (to === 'hand' && from === 'hand' && !stripHand())) {
    z.classList.add('drop');
    // отметка места — поверх ряда, не сдвигает карточки (иначе ряд дёргается и место «убегает» из-под пальца)
    const { i, rs, row } = boardSpot(x, y, drag.u, '#' + z.id);
    const zr = z.getBoundingClientRect();
    const same = (r) => r && row && Math.abs(r.top - row.top) < 3;
    const prev = rs[i - 1], next = rs[i];
    let mx;
    if (!rs.length) mx = zr.left + zr.width / 2;
    else if (same(prev) && same(next)) mx = (prev.right + next.left) / 2;
    else if (same(prev)) mx = prev.right + 6;
    else mx = next.left - 6;
    const mark = document.createElement('i');
    mark.className = 'slot-mark';
    mark.style.left = Math.round(mx - zr.left - 3) + 'px';
    // в два ряда — отметка высотой в свой ряд
    if (row && rs.some((r) => !same(r))) { mark.style.top = Math.round(row.top - zr.top) + 'px'; mark.style.bottom = 'auto'; mark.style.height = Math.round(row.height) + 'px'; }
    z.appendChild(mark);
    return;
  }
  if (to === 'hand' && from === 'shop') z.classList.add('drop');
}
function dropAt(d, x, y) {
  unmarkMerge();
  const c = App.ctrl;
  const sp = tgSpellOf(d);
  if (sp) {
    const st = spDropTarget(x, y, d);
    unmarkSpell();
    if (st) { c.act(d.from === 'shop' ? { t: 'buy', u: d.u, cast: true, tg: +st.dataset.u } : { t: 'play', u: d.u, tg: +st.dataset.u }); return; }
    // отпустили на стол мимо существа — выбрать цель в окне
    const z0 = zoneAt(x, y);
    if (z0 && z0.dataset.zone === 'board') { spellPick(d.u, d.from); return; }
  }
  const mt = mergeTarget(x, y, d);
  if (mt) { c.act({ t: d.from === 'shop' ? 'buy' : 'play', u: d.u, onto: +mt.dataset.u }); return; }
  const z = zoneAt(x, y);
  if (!z) return;
  const to = z.dataset.zone;
  const sid = cardIdOf(d);
  // заклинание — в руку (на стол — купить и сразу применить); из руки на стол — применить
  if (d.from === 'shop' && sid && CARD[sid].spell) { if (to !== 'shop') c.act(to === 'board' ? { t: 'buy', u: d.u, cast: true } : { t: 'buy', u: d.u }); return; }
  if (d.from === 'hand' && to !== 'hand' && sid && CARD[sid].spell) { if (to === 'board') c.act({ t: 'play', u: d.u }); return; }
  if (d.from === 'hand' && to === 'hand') { if (!stripHand()) c.act({ t: 'move', u: d.u, at: boardSpot(x, y, d.u, '#zHand').i }); return; }
  const at = boardIndexAt(x, d.u, y);
  if (d.from === 'shop' && to === 'board') c.act({ t: 'buy', u: d.u, at });
  else if (d.from === 'shop' && to === 'hand') c.act({ t: 'buy', u: d.u });
  else if (d.from === 'hand' && to === 'board') c.act({ t: 'play', u: d.u, at });
  else if (d.from === 'board' && to === 'board') c.act({ t: 'move', u: d.u, at });
  else if (d.from === 'board' && to === 'shop') c.act({ t: 'sell', u: d.u });
}

// нажали на существо — окно с описанием и действиями
function cardTap(from, u) {
  const v = App.view, me = v.me, c = App.ctrl;
  const list = from === 'shop' ? me.shop : from === 'hand' ? me.hand : me.board;
  const m = list.find((x) => x.u === u);
  if (!m) return;
  const busy = me.ready && c.kind !== 'solo';
  const card = CARD[m.id];
  const cost = m.sp ? (me.spCost && me.spCost[m.u] != null ? me.spCost[m.u] : SPELL[m.id].cost) : priceOf(me, m);
  const blood = from === 'shop' ? bloodOf(m, me) : 0; // Кровь: цена — здоровьем героя
  const poor = blood ? me.hp <= blood : me.gold < cost;
  const price = blood ? `${blood}${glyph('i_heart')}` : `${cost}${glyph('i_gold')}`;
  const room = m.sp || hasRoom(me.board, me.max);
  const noRoom = !room && (from === 'shop' || from === 'hand') ? '<p class="hint">На столе нет места.</p>' : '';
  const canMerge = card.merge && me.board.some((x) => mergeFits(m, x)) && !busy;
  const outB = from === 'shop' && me.buyMax && (me.buys || 0) >= me.buyMax; // покупки на этот ход кончились
  const inAmb = from === 'hand' && !m.sp && ambHand(v, me).includes(m); // выйдет ли в бою из Засады
  let acts = '';
  if (from === 'shop' && m.sp) {
    const why = card.can ? card.can(me) : '';
    acts = `<button class="btn" id="aBuy" ${me.gold < cost || me.hand.length >= RULES.maxHand || busy ? 'disabled' : ''}>Купить в руку · ${cost}${glyph('i_gold')}</button>`
      + `<button class="btn sec" id="aBuyCast" ${me.gold < cost || me.hand.length >= RULES.maxHand || why || busy ? 'disabled' : ''}>Купить и применить</button>`;
    if (me.hand.length >= RULES.maxHand) acts = '<p class="hint">Рука полна — сначала выставьте существо или примените заклинание.</p>' + acts;
  } else if (from === 'hand' && m.sp && card.item) {
    const why = me.board.length ? '' : 'Вещь надевают на существо на столе';
    acts = `<button class="btn" id="aCast" ${why || busy ? 'disabled' : ''}>Надеть…</button>`;
    if (why) acts = `<p class="hint">${esc(why)}</p>` + acts;
  } else if (from === 'hand' && m.sp) {
    const why = card.can ? card.can(Object.assign({}, me, { hand: me.hand.filter((x) => x !== m) })) : '';
    acts = `<button class="btn" id="aCast" ${why || busy ? 'disabled' : ''}>${card.potion ? 'Дать зелье…' : card.scroll ? 'Дать свиток…' : 'Применить'}</button>`;
    if (why) acts = `<p class="hint">${esc(why)}</p>` + acts;
  } else if (from === 'shop') acts = (blood && poor ? '<p class="hint">Здоровья слишком мало: после покупки должно остаться хотя бы 1.</p>' : '')
    + `<button class="btn" id="aBuy" ${poor || me.hand.length >= RULES.maxHand || busy ? 'disabled' : ''}>Купить · ${price}</button>`
    + `<button class="btn sec" id="aBuyPlay" ${poor || !room || me.hand.length >= RULES.maxHand || busy ? 'disabled' : ''}>Купить и выставить</button>`
    + (card.merge ? `<button class="btn sec" id="aBuyMerge" ${poor || me.hand.length >= RULES.maxHand || !canMerge ? 'disabled' : ''}>Купить и слить…</button>` : '');
  if (from === 'hand' && !m.sp) acts = `<button class="btn${inAmb ? ' sec' : ''}" id="aPlay" ${!room || busy ? 'disabled' : ''}>Выставить на стол</button>`
    + (card.merge ? `<button class="btn sec" id="aMerge" ${canMerge ? '' : 'disabled'}>Слить с существом…</button>` : '')
    + (inAmb && ambHand(v, me).indexOf(m) > 0 ? `<button class="btn sec" id="aFirst" ${busy ? 'disabled' : ''}>Выйти из Засады первым</button>` : '');
  if (from === 'board') {
    const i = me.board.indexOf(m);
    acts = `<button class="btn sec" id="aLeft" ${i === 0 || busy ? 'disabled' : ''} aria-label="Левее">← Левее</button><button class="btn sec" id="aRight" ${i === me.board.length - 1 || busy ? 'disabled' : ''} aria-label="Правее">Правее →</button>`
      + `<button class="btn danger" id="aSell" ${busy ? 'disabled' : ''}>Продать · +${sellGold(v, me, m)}${glyph('i_gold')}</button>`;
    const rq = (me.relq || [])[0];
    if (rq && !busy && relicFits(rq.id, m)) acts = `<button class="btn" id="aRel">Надеть «${esc(RELIC[rq.id].name)}»</button>` + acts;
  }
  if (outB) acts = `<p class="hint">Покупки на этот ход кончились (${me.buyMax}). В следующем ходу их будет больше.</p>` + acts.replace(/<button class="btn( sec)?" id="aBuy(Play|Cast|Merge)?" /g, '<button class="btn$1" id="aBuy$2" disabled ');
  const full = me.hand.length >= RULES.maxHand && from === 'shop' && !m.sp ? '<p class="hint">Рука полна — сначала выставьте существо.</p>' : from === 'shop' && poor && !blood && !outB ? `<p class="hint">Не хватает золота: нужно ${cost}, у вас ${me.gold}.</p>` : '';
  // Засада: выгоднее держать в руке — напомнить, сколько таких выйдет за бой
  const amb = inAmb ? `<p class="hint">${ambNote(v, m)}</p>` : '';
  const s = openSheet(infoHTML(m) + full + (from === 'hand' || !/Рука полна/.test(full) ? noRoom : '') + amb + `<div class="acts stick">${acts}<button class="btn sec" data-close>Закрыть</button></div>`);
  const on = (id, a) => { const b = $('#' + id); if (b) b.onclick = () => { s.close(); c.act(a); }; };
  on('aBuy', { t: 'buy', u });
  on('aBuyPlay', { t: 'buy', u, at: me.board.length });
  on('aPlay', { t: 'play', u, at: me.board.length });
  on('aCast', { t: 'play', u });
  on('aFirst', { t: 'move', u, at: Math.max(0, me.hand.indexOf(ambHand(v, me)[0])) });
  on('aBuyCast', { t: 'buy', u, cast: true });
  // заклинание на существо — сначала выбрать цель
  if (card.tg) for (const id of ['aCast', 'aBuyCast']) { const b = $('#' + id); if (b) b.onclick = () => { s.close(); spellPick(u, from); }; }
  on('aSell', { t: 'sell', u });
  on('aRel', { t: 'relic', u });
  const mb = $('#aMerge') || $('#aBuyMerge');
  if (mb) mb.onclick = () => { s.close(); mergePick(m, from); };
  if (from === 'board') {
    const i = me.board.indexOf(m);
    const lb = $('#aLeft'), rb = $('#aRight');
    if (lb) lb.onclick = () => { App.sheetKeep = false; c.act({ t: 'move', u, at: i - 1 }); cardTap('board', u); };
    if (rb) rb.onclick = () => { App.sheetKeep = false; c.act({ t: 'move', u, at: i + 1 }); cardTap('board', u); };
  }
}

// Засада: каким по счёту это существо выйдет в бою (порядок — как в руке)
function ambNote(v, m) {
  const me = v.me, line = ambHand(v, me), i = line.indexOf(m), max = ambCap(me);
  if (i < max || max >= 6) return i ? `Останется в руке — выйдет в бою ${i + 1}-м, на место погибшего.` : 'Останется в руке — выйдет в бою на место первого погибшего.';
  return `За бой из Засады выходит не больше ${max}. Это существо в очереди ${i + 1}-е.`;
}

// заклинание на существо: выбрать цель в окне (из руки — применить, из витрины — купить и применить)
function spellPick(u, from) {
  const me = App.view.me, c = App.ctrl;
  const m = (from === 'shop' ? me.shop : me.hand).find((x) => x.u === u);
  if (!m) return;
  const sp = CARD[m.id];
  const ok = me.board.filter((x) => sp.tg(me, x));
  if (!ok.length) { toast(sp.tgWhy || 'Нет подходящего существа'); return; }
  const s = openSheet(`<h2>${esc(sp.name)}: ${sp.item ? 'на кого надеть' : sp.scroll || sp.potion ? 'кому дать' : 'на кого'}?</h2><p class="muted">${sp.item ? esc(ITEM[sp.id].text) + (ITEM[sp.id].ta || ITEM[sp.id].th ? ` Сейчас: +${itemAH(sp.id, me.tier).join('/+')}.` : '') : cardFullText(m)}</p>`
    + `<div class="mini merge-pick sp-pick" style="--cw:min(96px,22vw)">${ok.map((x) => cardHTML(x)).join('')}</div>`
    + '<div class="acts"><button class="btn sec" data-close>Отмена</button></div>');
  for (const el of $$('.sp-pick .card', s.el)) el.onclick = () => { s.close(); c.act(from === 'shop' ? { t: 'buy', u, cast: true, tg: +el.dataset.u } : { t: 'play', u, tg: +el.dataset.u }); };
}

// Слияние из окна: выбрать, в кого слить
function mergePick(m, from) {
  const me = App.view.me, c = App.ctrl;
  const s = openSheet(`<h2>Слить: ${esc(CARD[m.id].name)}</h2><p class="muted">Выбранное существо получит его атаку, здоровье и свойства. Место на столе не нужно.</p>`
    + `<div class="mini merge-pick" style="--cw:min(96px,22vw)">${me.board.filter((x) => mergeFits(m, x)).map((x) => cardHTML(x)).join('')}</div>`
    + '<div class="acts"><button class="btn sec" data-close>Отмена</button></div>');
  for (const el of $$('.merge-pick .card', s.el)) el.addEventListener('click', () => {
    s.close();
    const onto = +el.dataset.u;
    c.act(from === 'shop' ? { t: 'buy', u: m.u, onto } : { t: 'play', u: m.u, onto });
  });
}

function showDiscover(list, why) {
  const gold = !why || why === 'gold', sp = list.some((x) => x.sp); // бывают Раскопки вещей, боевых свитков и заклинаний
  const tiers = [...new Set(list.map((x) => CARD[x.id].tier))].sort();
  const own = !sp && !gold && mainTribe(App.view.me, 2); // главная фракция: одно из трёх — её
  const sub = sp ? 'Выбранное попадёт в руку.' : gold ? `Одно из существ уровня ${tiers.join(', ')} попадёт в руку.` : `Одно из трёх существ попадёт в руку${list.some((x) => x.g) ? ' — золотым' : ''}.${own && list.some((x) => isTribe(x, own)) ? ` Ваша главная фракция — ${TRIBES[own].name}.` : ''}`;
  const s = openSheet(`<h2>${gold ? 'Золотое существо: выберите награду' : 'Раскопки: ' + esc(why)}</h2><p class="muted">${sub}</p>`
    + `<div class="mini disc" style="--cw:min(130px,26vw)">${list.map((m) => cardHTML(m)).join('')}</div>`
    + `<div id="discInfo" class="hint">${sp ? 'Нажмите на карту, чтобы прочитать о ней' : 'Нажмите на существо, чтобы прочитать о нём'}, затем «Взять».</div><div class="acts"><button class="btn sec" id="dMin">Свернуть</button><button class="btn" id="dTake" disabled>Взять</button></div>`, { modal: true });
  // свернуть — посмотреть на стол и соперников; вернуться — кнопкой «К выбору» на месте «В бой»
  $('#dMin').onclick = () => {
    App.discMin = list[0].u;
    s.close();
    App.update();
    if (!store.get('hintMin', false)) { store.set('hintMin', true); toast('Окно свёрнуто. Вернуться — кнопка «К выбору» справа вверху', 3800); }
  };
  let pick = null, taken = false;
  const cards = $$('.mini .card', s.el);
  // три карты вылетают веером из середины (один раз на выбор)
  if (App.discShown !== list[0].u) {
    App.discShown = list[0].u;
    sfx('discover');
    const rm = RM();
    requestAnimationFrame(() => {
      const mid = cards[1] ? cards[1].getBoundingClientRect() : null;
      cards.forEach((el, i) => {
        const r = el.getBoundingClientRect(), dx = mid ? mid.left - r.left : 0, k = i - (cards.length - 1) / 2;
        el.animate(rm ? [{ opacity: 0 }, { opacity: 1 }] : [
          { transform: `translate(${dx}px, 40px) rotate(0) scale(.4)`, opacity: 0 },
          { transform: `translate(${dx * 0.4}px, -14px) rotate(${k * 12}deg) scale(1.05)`, opacity: 1, offset: 0.5 },
          { transform: `translate(0, ${Math.abs(k) * 6}px) rotate(${k * 5}deg)`, opacity: 1, offset: 0.8 },
          { transform: 'none', opacity: 1 },
        ], { duration: rm ? 200 : 750, delay: rm ? 0 : 120, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
      });
    });
  }
  cards.forEach((el) => el.addEventListener('click', () => {
    if (taken) return;
    pick = +el.dataset.u;
    cards.forEach((x) => x.classList.toggle('sel', x === el));
    const m = list.find((x) => x.u === pick);
    $('#discInfo').innerHTML = `<b>${esc(CARD[m.id].name)}</b>${m.sp ? '.' : ` · ${m.atk}/${m.hp}.`} ${cardFullText(m) || 'Без особых свойств.'}`;
    $('#dTake').disabled = false;
    sfx('tick');
  }));
  $('#dTake').onclick = () => {
    if (pick == null || taken) return;
    taken = true;
    $('#dTake').disabled = true;
    // выбранная улетает в руку, остальные гаснут
    const el = cards.find((x) => +x.dataset.u === pick);
    const hand = $('#zHand'), hc = $$('#zHand .card');
    let to = null;
    if (hand) {
      const last = hc[hc.length - 1];
      if (last) { const r = last.getBoundingClientRect(); to = { x: r.right + r.width * 0.6, y: r.top + r.height / 2 }; } else to = ctr(hand);
    }
    const rm = RM();
    cards.forEach((x) => { if (x !== el) x.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(30px) scale(.8)' }], { duration: rm ? 120 : 300, fill: 'forwards' }); });
    sfx('pick');
    if (el && to && !rm) {
      const r = el.getBoundingClientRect();
      fxFly(el, r, to, 600, 0.6);
      el.style.visibility = 'hidden';
      s.close();
      setTimeout(() => App.ctrl.act({ t: 'pick', u: pick }), 520);
    } else { s.close(); App.ctrl.act({ t: 'pick', u: pick }); }
  };
}

// сила героя словами — с учётом роста героя (улучшенная сила, вторая сила, «дешевле» и другое)
function powerLines(id, pw, grow) {
  const P0 = powerOf(id, pw), line = (x, t) => `<p class="txt"><b>${esc(x)}.</b> ${esc(t)}</p>`;
  let h = grow === 'up' ? `<p class="txt"><b>${esc(P0.name)}</b> <i class="qd qd2">${GROW_LIST.up.name}</i> ${esc(growText(id, pw, 'up'))}</p>` : line(P0.name, P0.text);
  if (grow === 'sec') { const P1 = powerOf(id, pw ? 0 : 1); h += line(P1.name, P1.text); } else if (grow && grow !== 'up') h += line(GROW_LIST[grow].name, GROW_LIST[grow].text);
  return h;
}
// что сейчас происходит с силой героя: спящий, яйцо, сделка на ход
function powerNote(me) {
  const l = [];
  if (me.egg) l.push(`В яйце — ${me.egg.a}/${me.egg.h}. Дракон вылупится в начале ${me.egg.at}-го хода.`);
  if (me.bn) l.push(`Сделка: до конца хода существа стоят ${me.bn} здоровья, а не золото.`);
  return l.length ? `<p class="hint">${esc(l.join(' '))}</p>` : '';
}
function heroInfo(id, mine, pw, grow) {
  const h = HERO[id];
  if (!h) return;
  const v = App.view, me = v && v.me;
  const ps = mine && me ? me.power : null;
  // сила на кнопке: с ростом героя ею может быть и вторая
  const P0 = ps && ps.active ? powerOf(id, ps.pw) : powerOf(id, pw);
  const btn = ps && ps.active ? `<button class="btn" id="hUse" ${ps.can && !(me.ready && App.ctrl.kind !== 'solo') ? '' : 'disabled'}>Использовать · ${ps.cost}${glyph('i_gold')}</button>` : '';
  const s = openSheet(`<div class="info"><div>${heroPortrait(id).replace('hp-port', 'hp-port big')}</div><div><h3>${esc(h.name)}</h3><div class="sub">${h.title ? esc(h.title) + ' · ' : ''}${tribeName(h.tribe)} · броня ${h.armor || 0} · ${P0.cost == null ? 'действует сама' : ((c) => (grow === 'twice' ? 'дважды за ход, ' : 'раз в ход, ') + c + ' ' + plural(c, 'золотой', 'золотых', 'золотых'))(ps && ps.active ? ps.cost : P0.cost)}</div>`
    + `${powerLines(id, pw, grow)}${h.t7 ? `<p class="txt">Открывает себе 7-й уровень таверны (с ${RULES.t7Round}-го хода).</p>` : ''}${ps && ps.active && !ps.can ? `<p class="hint">${esc(ps.why)}</p>` : ''}${mine && me ? powerNote(me) : ''}</div></div>`
    + `<div class="acts">${btn}<button class="btn sec" data-close>Закрыть</button></div>`);
  const b = $('#hUse');
  if (b) b.onclick = () => { s.close(); App.ctrl.act({ t: 'power' }); };
}

function playerInfo(pid) {
  const v = App.view;
  const p = v.players.find((x) => x.pid === pid);
  if (!p) return;
  if (p.foe) { trekFoeSheet(v); return; }
  const h = HERO[p.hero];
  const b = v.boards[pid];
  const isOpp = pid === v.opp;
  openSheet(`<div style="display:flex;gap:14px;align-items:center;margin-bottom:8px">${heroPortrait(p.hero)}<div><h2 style="margin:0">${esc(p.name)}</h2>`
    + `<div class="muted">${h ? esc(h.name) + ' · ' : ''}${p.alive ? 'здоровье ' + p.hp + (p.armor ? ' + броня ' + p.armor : '') + ' · таверна ' + p.tier : 'выбыл, ' + p.place + '-е место'}${p.bot ? (p.rating != null ? ' · бот, рейтинг ' + p.rating + (p.style ? ', ' + BOT_STYLES[p.style].toLowerCase() : '') : ' · бот (' + BOT_LEVELS[p.bot].toLowerCase() + ')') : ''}</div></div></div>`
    + (h ? powerLines(p.hero, p.pw, p.grow) : '')
    + (isOpp ? '<p><b>Ваш следующий соперник.</b></p>' : '')
    + `<p class="muted">Побед ${p.wins || 0}, поражений ${p.losses || 0}.</p>`
    + (pid !== v.me.pid ? oppModsHTML(v, p, b) : '')
    + (b && b.board.length ? `<p class="muted">Стол в последнем бою (ход ${b.round}):</p><div class="mini">${b.board.map((m) => cardHTML(m)).join('')}</div>` : (pid === v.me.pid ? '' : '<p class="muted">Его стол появится после первого боя.</p>'))
    + '<div class="acts"><button class="btn sec" data-close>Закрыть</button></div>');
}

function gameMenu() {
  const c = App.ctrl;
  const solo = c.kind === 'solo';
  const v0 = App.view, tr = (v0 && v0.tribes) || [];
  const om = App.view && App.view.omen ? OMEN[App.view.omen] : null;
  const s = openSheet(`<h2>Меню</h2>${tr.length ? `<p class="muted">${c.trek ? 'Фракции в таверне' : 'Фракции этой партии'}: ${tr.map(tribeName).join(', ')} и Наёмники.</p>` : ''}${om ? `<p class="muted">Знамение: <b>${esc(om.name)}</b> — ${esc(om.text)}</p>` : ''}${App.view && App.view.omen2 ? `<p class="muted">Второе знамение: <b>${esc(OMEN[App.view.omen2].name)}</b> — ${esc(OMEN[App.view.omen2].text)}</p>` : ''}<div class="mbtns">`
    + (hasMods(v0) ? `<button class="btn sec" id="gmMods">${esc(modsTitle(v0))}</button>` : '')
    + '<button class="btn sec" id="gmRules">Как играть</button>'
    + '<button class="btn sec" id="gmCat">Существа и герои</button>'
    + (c.kind === 'host' ? '<button class="btn sec" id="gmPlayers">Игроки</button>' : '')
    + `<button class="btn sec" id="gmExit">${c.trek ? 'Выйти в меню (поход сохранится)' : solo ? 'Выйти в меню (партия сохранится)' : 'Выйти в меню'}</button>`
    + (solo ? `<button class="btn danger" id="gmResign">${c.trek ? 'Закончить поход' : 'Сдаться'}</button>` : '')
    + '<button class="btn" data-close>Продолжить</button></div>');
  if ($('#gmMods')) $('#gmMods').onclick = () => { s.close(); modsSheet(App.view); };
  $('#gmRules').onclick = () => { s.close(); showRules(() => App.update()); };
  $('#gmCat').onclick = () => { s.close(); showCatalog(() => App.update()); };
  if ($('#gmPlayers')) $('#gmPlayers').onclick = () => { s.close(); c.playersSheet(); };
  $('#gmExit').onclick = () => {
    s.close();
    if (solo) { c.leave(); showMenu(); return; }
    confirmSheet('Выйти из сетевой игры?', c.kind === 'host' ? 'Вы ведёте эту партию: пока вы не вернётесь, остальные будут ждать. Партия сохранится на этом устройстве.' : 'Вернуться можно из меню — «Сетевая игра».', 'Выйти', () => { c.leave(); showMenu(); });
  };
  if ($('#gmResign')) $('#gmResign').onclick = () => {
    s.close();
    if (c.trek) { confirmSheet('Закончить поход?', 'Отряд повернёт домой, продолжить этот поход будет нельзя. Победы над боссами останутся.', 'Закончить', trekGiveUp, true); return; }
    confirmSheet('Сдаться?', 'Партия закончится, ваше место — по нынешнему положению.', 'Сдаться', () => {
      const G = c.G;
      const P = playerOf(G, 0);
      P.hp = 0;
      const alive = aliveP(G).length;
      P.alive = false; P.ready = true; P.place = alive;
      for (const m of P.board.concat(P.hand, P.shop, P.disc || [])) poolReturn(G, m);
      P.board = []; P.hand = []; P.shop = []; P.disc = null; P.discQ = [];
      if (aliveP(G).length <= 1) { for (const p of aliveP(G)) p.place = 1; G.phase = 'over'; } else finishGame(G);
      c.save();
      App.update();
    }, true);
  };
}

window.addEventListener('resize', () => {
  if (App.screen === 'game' && App.view) { clearTimeout(App.rsz); App.rsz = setTimeout(() => { if (App.screen === 'game' && App.ctrl && App.view) showGame(App.view); }, 120); } // за это время могли выйти в меню
  if (App.screen === 'fight') { layoutFight(); if (App.view) { clearTimeout(App.rsz); App.rsz = setTimeout(() => bakeArena(arenaOf(App.view).id), 200); } }
});
