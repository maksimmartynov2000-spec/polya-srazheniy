// ===================== КАРТОЧКИ =====================
// Вид карточки существа, заклинания и вещи. Значки — 41-glyphs, рисунки персонажей — 44-figure….

function glyph(key, cls) {
  const g = GLYPH[key];
  if (!g) return '';
  return `<svg class="gl ${cls || ''}" viewBox="0 0 48 48" aria-hidden="true">${g}</svg>`;
}

// заодно «9-й» не рвётся по дефису (невидимый соединитель слов после него)
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/(\d-)(?=[а-я]{1,2}(?![а-яё]))/g, '$1\u2060');

// здоровье на экране не бывает меньше нуля (в партии минус остаётся: по нему считаются места)
const hpShow = (n) => Math.max(0, n);
// атака и здоровье на карточке: роста без потолка хватает и на тысячи — с пяти знаков пишем «12к». Настоящее число — в data-v (stOf)
const stShow = (n) => (n > 9999 ? Math.floor(Math.min(n, STAT_MAX) / 1000) + 'к' : String(hpShow(n)));
const stCls = (n) => (n > 999 ? ' n4' : n > 99 ? ' n3' : '');
const stOf = (el, w) => { const a = el && el.querySelector('.st.' + w); return a ? +a.dataset.v : NaN; };
const setSt = (el, w, n) => { const a = el && el.querySelector('.st.' + w); if (!a) return; a.dataset.v = n; a.textContent = stShow(n); a.classList.toggle('n3', n > 99 && n <= 999); a.classList.toggle('n4', n > 999); };

// вымпел с уровнем таверны
const tierFlag = (t) => `<div class="tier${t >= 7 ? ' t7' : ''}" title="Уровень таверны: ${t}"><b>${t}</b></div>`;

// карточка существа: m — существо (или данные из журнала боя); opts.cls — дополнительные классы
// длинные имена на маленькой карточке не помещаются — на ней короткое, полное — в подробностях
const SHORT_NAME = {
  nv_viking: 'Налётчик', nv_raven: 'Вещун', nv_dog: 'Ездовой', nv_archer: 'Стрелок', nv_mourner: 'Скорбь', nv_jarl: 'Ярл', nv_smith: 'Секирщик', nv_ship: 'Ладья', nv_bear: 'Медведь', nv_oath: 'Клятва',
  nv_chief: 'Главарь', nv_giant: 'Вьюга', nv_queen: 'Королева', no_fallenchief: 'Вождь', no_last: 'Одиночка',
  jp_tanuki: 'Упырь', jp_kappa: 'Барабанщик', jp_kitsune: 'Склеп', jp_zashiki: 'Могила', jp_kamaitachi: 'Призрак', jp_nekomata: 'Мертвяк', jp_tsukumo: 'Кости', jp_nue: 'Колосс', jp_tsuchigumo: 'Паук',
  jp_umibozu: 'Повелитель', jp_orochi: 'Костяк', jp_kirin: 'Архилич', jp_boneking: 'Царь', jp_cryptlord: 'Склепарь', tk_skel: 'Воин',
  az_eagle: 'Ворон', az_ahuizotl: 'Кот', az_novice: 'Ученица', az_jaguar: 'Фамильяр', az_pochteca: 'Торговка', az_ocelot: 'Сипуха', az_highpriest: 'Ведьма', az_xolotl: 'Душеед',
  az_tzitzimitl: 'Кочегар', az_xipe: 'Карга', az_huitzil: 'Шабаш', az_mictlan: 'Колдун', az_coatlicue: 'Праматерь', az_tezcat: 'Зеркало', az_mistress: 'Хозяйка', rp_soulmaw: 'Пожиратель',
  ce_sprite: 'Искорка', ce_hound: 'Гончая', rp_wizcat: 'Кот мага', ce_bard: 'Бард', ce_selkie: 'Совёнок', ce_shoemaker: 'Писарь', ce_bramble: 'Терновник', ce_kelpie: 'Огонь', ce_runes: 'Книжник',
  ce_sidhe: 'Иллюзия', rp_book: 'Книга', ce_hillgiant: 'Голем', rp_mirror: 'Зеркальный', ce_horned: 'Волшебник', ce_scrollkeeper: 'Книгохран', ce_firemage: 'Огнемаг',
  dw_carver: 'Резчик', dw_miner: 'Забойщик', rp_mason: 'Каменотёс', dw_brewer: 'Пивовар', dw_hammer: 'Молотобоец', rp_wallgnome: 'Щитоносец', dw_runemaster: 'Рунник', dw_wall: 'Стена',
  dw_hardened: 'Старожил', dw_forge: 'Горновой', dw_brawler: 'Рубака', dw_engraver: 'Гравёр', dw_mountain: 'Король гор', dw_runeguard: 'Хранитель', dw_deep: 'Глубинник', dw_ancestor: 'Пращур',
  dw_lord: 'Хозяин', dw_warden: 'Страж гор',
  mg_helper: 'Подручный', rp_tinker: 'Лудильщик', mg_bladesmith: 'Мастерица', mg_fighter: 'Боец', mg_dealer: 'Продавец', rp_copyist: 'Копиист', mg_elder: 'Старшина', mg_client: 'Заказчик',
  mg_hall: 'Цехмейстер', mg_champion: 'Чемпион', mg_great: 'Мастер', mg_treasurer: 'Ключник',
  pe_light: 'Кобольд', pe_lion: 'Ящер', rp_spark: 'Дракончик', pe_carpet: 'Крылозмей', pe_glutton: 'Обжора', pe_peri: 'Дымок', rp_picky: 'Привереда', pe_ghoul: 'Пещерник', pe_chick: 'Нянька',
  pe_cupbearer: 'Укротитель', pe_manydiv: 'Двуглав', rp_hoard: 'Кладовик', pe_whitediv: 'Белокрыл', pe_knight: 'Алокрыл', pe_simurgh: 'Драконица', pe_mountain: 'Прадракон', pe_hoarder: 'Скопидом',
  pe_ash: 'Пеплокрыл', pe_ember: 'Огнегрив',
  nv_valkyrie: 'Валькирия', jp_reaper: 'Жнец душ', az_herbs: 'Травница', ce_echo: 'Чтица', dw_thrower: 'Камнемёт', mg_ragman: 'Старьёвщик', iw_teller: 'Сказитель', rb_nimble: 'Ловкач', va_bloodlady: 'Кровопийца',
  iw_pup: 'Подпасок', iw_hound: 'Борзая', rp_scout: 'Следопыт', iw_skinner: 'Старейшина', iw_howler: 'Ревун', iw_packlead: 'Вожак', iw_dire: 'Лесоруб', iw_herbal: 'Ведунья',
  iw_bloodpriest: 'Жрец луны', iw_trophy: 'Егерь', rp_shewolf: 'Волчица', iw_grey: 'Седогрив', iw_nightmare: 'Сторож', iw_prince: 'Волк-князь', iw_bloodbeast: 'Проклятый', iw_wolfking: 'Царь-волк',
  iw_eternal: 'Охотник', tk_wolfpet: 'Спутник',
  rb_lookout: 'Дозорный', rb_purse: 'Срезатель', rb_dog: 'Пёс', rb_archer: 'Из чащи', rb_singer: 'Запевала', rb_robber: 'Грабитель', rb_brothers: 'Братья', rb_trapper: 'Ловушка',
  rb_avenger: 'Мститель', rb_poison: 'Отрава', rb_fence: 'Скупщик', rb_king: 'Вор-король', rb_keeper: 'Казна', rb_storm: 'Гроза',
  va_fledgling: 'Новичок', va_bat: 'Мышь', va_servant: 'Слуга', va_hound: 'Чёрный пёс', va_countess: 'Графиня', va_singer: 'Певица', va_nurse: 'Сиделка', va_lady: 'Леди', va_fencer: 'Фехтун',
  va_coffin: 'Гроб', va_knight: 'Кровавый', va_count: 'Граф', va_baron: 'Барон', va_queen: 'Ночь', va_ancient: 'Древний', va_first: 'Прародич', va_ball: 'Бал', tk_vamp: 'Вампир',
  rp_builder: 'Строитель', ne_seeker: 'Искатель', ne_bog: 'Слизень', ne_dawn: 'Звонарь', ne_dusk: 'Фонарщик', ne_veteran: 'Ветеран', ne_trumpet: 'Трубач', ne_chron: 'Летописец', rp_arena: 'Арена', no_norns: 'Пряхи', ne_briar: 'Исполин', rp_mimic: 'Мимик',
  ne_jack: 'Умелец',
  dd_ulf: 'Шкура', dd_icegolem: 'Льдина', dd_raider: 'Береговик', dd_bonewyrm: 'Костезмей', dd_wraith: 'Мертвец', dd_graverob: 'Гробокоп', dd_hex: 'Метла', dd_bloodwitch: 'Алхимичка',
  dd_minewitch: 'Рудничная', dd_wolfwitch: 'Оборотница', dd_spelldrake: 'Дракомаг', dd_scarlet: 'Алый маг', dd_dwarfsmith: 'Латник', dd_stonedrake: 'Каменный', dd_silver: 'Ювелир',
  dd_forgedrake: 'Кузнец', dd_fence: 'Беглец', dd_bloodwolf: 'Кроволак', dd_ambwolf: 'Волк чащи',
  sp_cranes: 'Подъём', sp_parade: 'Пляска', sp_knife: 'Нож', sp_altar: 'Алтарь', sc_fire: 'Пламя', sc_ward: 'Защита', sc_ice: 'Стужа', sc_void: 'Похищение', sc_flip: 'Иссушение', sc_mirror: 'Отражатель',
  sc_storm: 'Буря', sc_life: 'Жизнь', sc_dash: 'Натиск', sc_rage: 'Гнев', sc_star: 'Звёзды',
  sp_wake: 'Тризна', sp_exhume: 'Раскоп', sp_double: 'Порция', sp_library: 'Раздача', sp_collapse: 'Обвал', sp_melt: 'Оснастка', sp_stoke: 'Жар', sp_scent: 'Запах', sp_retreat: 'Отход', sp_thirst: 'Трапеза',
  sp_mistletoe: 'Связка', sp_stonerune: 'Руна', sp_rank: 'Строй',
  it_dagger: 'Кинжал', it_spiked: 'Латы', it_hammer: 'Молот', it_ring: 'Перстень', it_purse: 'Кошель',
  sp_order: 'Заказ', sp_temper: 'Закалка', sp_lamp: 'Голод', sp_jamshid: 'Пиршество', sp_bloodmoon: 'Луна', sp_battue: 'Укус', sp_hideout: 'Укрытие', sp_highway: 'Лиходеи', sp_cup: 'Кубок',
  sp_ball: 'Танцы', sp_wind: 'Ветер', sp_bless: 'Милость', sp_relic: 'Находка', sp_venom: 'Яд', sp_horn: 'Рог',
  b_frost: 'Мать вьюг', b_jarl: 'Ярл битвы', b_lich: 'Владыка', b_reaper: 'Жнец', b_hag: 'Трясина', b_cauldron: 'Котёл', b_archmage: 'Магистр', b_golem: 'Рунный', b_mountain: 'Сердце', b_forge: 'Железный',
  b_tax: 'Мытарь', b_champ: 'Гладиатор', b_dragon: 'Бедствие', b_twin: 'Змей', b_wolf: 'Мать стаи', b_moon: 'Луноликий', b_shadow: 'Невидимка', b_thief: 'Сто рук', b_count: 'Вечный', b_lady: 'Госпожа', b_king: 'Король', b_queen: 'Тёмная', b_echo: 'Отражение',
  tk_eggdrake: 'Вылупок', tk_wall: 'Крепость', tk_beast: 'Зверь', tk_militia: 'Ополченец',
};
// у кого на карточке «молния»: действует само, пока на столе (не только Клич или Посмертие); «Кровь» — цена, а не действие
const FX_ON = new Set(CARD_LIST.filter((c) => { const h = Object.keys(c.fx); return h.length ? h.some((k) => k !== 'play' && k !== 'dr') : c.text && !(c.blood && !c.text.includes('. ')); }).map((c) => c.id));
// фракции карты словами: «Северяне», «Северяне и Оборотни»
const tribeTitle = (c) => tribesOf(c).map((t) => (TRIBES[t] || {}).name || '').join(' и ');
// уровень таверны игрока на экране: от него зависит, сколько даст вещь (вне партии — 1)
const tierNow = () => (typeof App !== 'undefined' && App.ctrl && App.view && App.view.me && App.view.me.tier) || 1;
function cardHTML(m, opts) {
  opts = opts || {};
  const c = CARD[m.id];
  if (c.item) {
    // вещь Гильдии: лежит в руке, надевается на существо; вместо цены — что даёт
    const [xa, xh] = itemAH(c.id, tierNow());
    return `<div class="card spell item tr-me${opts.cls ? ' ' + opts.cls : ''}" data-u="${m.u}" data-id="${c.id}">`
      + `<div class="art"><i class="scn"></i>${cardArt(c.id)}</div>`
      + `<div class="trb tr-me" title="Вещь">${glyph('i_item')}</div>`
      + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
      + `<div class="ibon">+${xa}/+${xh}</div></div>`;
  }
  if (c.potion || c.scroll) {
    // зелье Котла (что в нём — у самой карты) и боевой свиток: лежат в руке, их дают существу
    return `<div class="card spell item ${c.potion ? 'brew tr-az' : 'scrl tr-ce'}${opts.cls ? ' ' + opts.cls : ''}" data-u="${m.u}" data-id="${c.id}">`
      + `<div class="art"><i class="scn"></i>${cardArt(c.id)}</div>`
      + `<div class="trb tr-${c.potion ? 'az' : 'ce'}" title="${c.potion ? 'Зелье' : 'Боевой свиток'}">${glyph(c.potion ? 'i_pot' : 'i_scroll')}</div>`
      + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
      + `<div class="ibon">${c.potion ? (m.a != null ? `+${m.a}/+${m.h}` : 'зелье') : 'в бою'}</div></div>`;
  }
  if (c.spell) {
    // заклинание: цена вместо атаки и здоровья
    return `<div class="card spell tr-sp${opts.cls ? ' ' + opts.cls : ''}" data-u="${m.u}" data-id="${c.id}">`
      + `<div class="art"><i class="scn"></i>${cardArt(c.id)}</div>${tierFlag(c.tier)}`
      // заклинание фракции — её знак в углу; на существо — значок цели
      + (c.tr ? `<div class="trb tr-${c.tr}" title="${esc((TRIBES[c.tr] || {}).name || '')}">${glyph('t_' + c.tr)}</div>` : '')
      + (c.tg ? `<div class="tgt" title="На выбранное существо">${glyph('i_target')}</div>` : '')
      + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
      + `<div class="scost${opts.cost != null && opts.cost < c.cost ? ' cheap' : ''}">${opts.cost != null ? opts.cost : c.cost}</div></div>`;
  }
  const kw = m.kw || {};
  const icons = [];
  if (kw.were) icons.push('k_were');
  if (kw.leech) icons.push('k_leech');
  if (kw.last) icons.push('k_last');
  if (kw.amb) icons.push('k_amb');
  if (kw.stone) icons.push('k_stone');
  if (kw.poison) icons.push('k_poison');
  if (kw.reborn) icons.push('k_reborn');
  if (kw.wind) icons.push('k_wind');
  if (kw.thorns) icons.push('k_thorns');
  if (kw.split) icons.push('k_split');
  if (kw.regen) icons.push('k_regen');
  if (c.merge) icons.push('k_merge');
  if (hasDr(m)) icons.push('k_dr');
  if (FX_ON.has(c.id)) icons.push('k_fx');
  const beast = m.beast && !c.boss, sets = m.eq && m.eq.length > 1 ? setsOf(m) : [], fine = m.eq && m.eq.some((x) => x.lv);
  const base = { atk: c.atk * (m.g ? 2 : 1), hp: c.hp * (m.g ? 2 : 1) };
  const cls = ['card', 'tr-' + c.tribe, c.tribe2 ? 'duo d-' + c.tribe2 : '', m.g ? 'gold' : '', kw.taunt ? 'taunt' : '', kw.shield ? 'shield' : '', kw.reborn ? 'rb' : '', kw.poison ? 'ps' : '', kw.wind ? 'wd' : '', kw.stealth ? 'sth' : '', kw.thorns ? 'thn' : '', kw.stone ? 'stn' : '', m.beast ? 'beast' : '', m.und ? 'und' : '', m.stu ? 'stund' : '', c.token ? 'token' : '', opts.cls || ''].filter(Boolean).join(' ');
  return `<div class="${cls}" data-u="${m.u}" data-id="${c.id}">`
    + `<div class="art"><i class="scn"></i>${cardArt(beast ? c.id + '_b' : c.id)}</div>`
    + (c.token ? '' : tierFlag(c.tier))
    + (icons.length ? `<div class="kws${icons.length > 8 ? ' k3' : icons.length > 4 ? ' k2' : ''}">${icons.map(kwBadge).join('')}</div>` : '')
    + leftBadges(m, fine, sets)
    // накопленная Отдача — видна в бою
    + (m.rec ? `<div class="rcb" title="Отдача: +${m.rec} к следующему удару">+${m.rec}</div>` : '')
    + `<div class="trb" title="${esc(tribeTitle(c))}">${glyph('t_' + c.tribe)}</div>`
    // двойное существо — второй знак рядом и рамка двух цветов
    + (c.tribe2 ? `<div class="trb t2 tr-${c.tribe2}">${glyph('t_' + c.tribe2)}</div>` : '')
    + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
    + `<div data-v="${m.atk}" class="st atk${stCls(m.atk)}${m.atk > base.atk ? ' up' : m.atk < base.atk ? ' down' : ''}">${stShow(m.atk)}</div>`
    + `<div data-v="${m.hp}" class="st hp${stCls(m.hp)}${m.hp > base.hp ? ' up' : m.hp < base.hp ? ' down' : ''}">${stShow(m.hp)}</div>`
    // цена: скидка (золотом) или Кровь (здоровьем героя)
    + (opts.blood ? `<div class="scost cheap blood" title="Цена: ${opts.blood} здоровья героя">${opts.blood}${glyph('i_heart')}</div>` : opts.cost != null ? `<div class="scost cheap">${opts.cost}</div>` : '')
    + '</div>';
}

// левый край карточки: реликвии, вещи (отличные — золотые, комплект — в золотом кольце), боевые свитки, сытость дракона
function leftBadges(m, fine, sets) {
  const l = [
    (m.rel && m.rel.length ? `<div class="rlc" title="Реликвии: ${esc(m.rel.map((x) => RELIC[x.id] ? RELIC[x.id].name : '').join(', '))}">${glyph('i_relic')}${m.rel.length > 1 ? `<b>${m.rel.length}</b>` : ''}</div>` : ''),
    // вещи: отличные — золотые, собран комплект — со звездой
    (m.eq && m.eq.length ? `<div class="eqb${fine ? ' fine' : ''}${sets.length ? ' set' : ''}" title="Вещи: ${esc(m.eq.map((x) => ((ITEM[x.id] || {}).name || '') + (x.lv ? ' (отличная)' : '')).join(', ') + (sets.length ? '. ' + sets.map((x) => x.name).join(', ') : ''))}">${glyph('i_item')}${m.eq.length > 1 ? `<b>${m.eq.length}</b>` : ''}</div>` : ''),
    // боевые свитки, которые существо прочтёт в начале боя; сытый дракон дохнёт пламенем
    (m.sc && m.sc.length ? `<div class="scb" title="Прочтёт в начале боя: ${esc(m.sc.map((x) => (SCROLL[x] || {}).name || '').join(', '))}">${glyph('i_scroll')}${m.sc.length > 1 ? `<b>${m.sc.length}</b>` : ''}</div>` : ''),
    (m.fed ? `<div class="fdb" title="Сыт: в начале боя дохнёт пламенем">${glyph('i_flame')}</div>` : ''),
  ].filter(Boolean);
  return l.length ? `<div class="lfs${l.length > 3 ? ' n4' : ''}">${l.join('')}</div>` : '';
}

function heroPortrait(id, cls) {
  const h = HERO[id];
  return `<div class="hp-port ${h ? 'tr-' + h.tribe : ''} ${cls || ''}">${h ? heroArt(id) : glyph('i_hero')}</div>`;
}

// полный текст существа (для окна подробностей)
function cardFullText(m) {
  const c = CARD[m.id];
  if (c.potion) return m.a != null ? potText(m) : c.text;
  const kws = KW_IDS.filter((k) => m.kw && m.kw[k]).map((k) => `<b>${KW[k].name}</b>`);
  let t = kws.length ? kws.join('. ') + '.' : '';
  const body = cardText(m.id, m.g);
  if (body) t += (t ? ' ' : '') + body;
  if (m.worn) t += ' <b>Снятая вещь:</b> даёт только своё — не копируется, и «когда вы надеваете вещь» не действует.';
  for (const x of m.dr || []) if (EXTRA_DR[x]) t += (t ? ' ' : '') + `<b>Посмертие:</b> ${EXTRA_DR[x].text}.`;
  for (const x of m.rel || []) if (RELIC[x.id]) t += (t ? ' ' : '') + `<b>Реликвия «${esc(RELIC[x.id].name)}»:</b> ${esc(relicText(x.id, x.lv))}`;
  if (m.eq && m.eq.length) t += (t ? ' ' : '') + `<b>Вещи:</b> ${m.eq.map((x) => { const X = ITEM[x.id] || {}; return esc(X.name || '') + ` (${x.lv ? 'отличная, ' : ''}+${x.a}/+${x.h}${X.kw && KW[X.kw] ? ', ' + KW[X.kw].name : ''})`; }).join(', ')}.`;
  for (const x of m.eq && m.eq.length > 1 ? setsOf(m) : []) t += ` <b>${esc(x.name)}:</b> ${esc(x.text)}.`;
  if (m.sc && m.sc.length) t += (t ? ' ' : '') + `<b>Боевые свитки:</b> ${m.sc.map((x) => { const X = SCROLL[x] || {}; return esc((X.name || '').replace(/^Свиток/, 'свиток')) + ` (${esc(X.text || '')})`; }).join('; ')}.`;
  if (m.fed) t += (t ? ' ' : '') + '<b>Сыт:</b> в начале боя дохнёт пламенем на двух случайных врагов.';
  if (m.und) t += (t ? ' ' : '') + '<b>Поднято с Кладбища.</b>';
  if (m.rec) t += (t ? ' ' : '') + `<b>Отдача:</b> +${m.rec} к следующему удару.`;
  if (m.mg && m.mg.length) t += (t ? ' ' : '') + `<span class="muted">Слиты: ${m.mg.map((x) => esc(CARD[x.id].name) + (x.g ? ' (золотое)' : '')).join(', ')}.</span>`;
  return t;
}
