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

// вымпел с уровнем таверны
const tierFlag = (t) => `<div class="tier${t >= 7 ? ' t7' : ''}" title="Уровень таверны: ${t}"><b>${t}</b></div>`;

// карточка существа: m — существо (или данные из журнала боя); opts.cls — дополнительные классы
// длинные имена на маленькой карточке не помещаются — на ней короткое, полное — в подробностях
const SHORT_NAME = {
  gr_centaur: 'Лучник', gr_harpy: 'Трубач', gr_medusa: 'Арбалетчик', gr_muse: 'Менестрель', gr_pegasus: 'Грифон', gr_cyclops: 'Требушет',
  gr_coach: 'Маршал', gr_hydra: 'Комендант', gr_titan: 'Король', gr_chimera: 'Рыцарь', no_norns: 'Пряхи', eg_scarab: 'Мученик', eg_ushabti: 'Щитник',
  eg_cat: 'Кошка', eg_jackal: 'Поводырь', eg_guard: 'Страж', eg_uraeus: 'Каратель', eg_barque: 'Колокол', eg_isis: 'Святая', eg_apep: 'Архангел',
  eg_colossus: 'Изваяние', tk_skel: 'Воин', jp_tanuki: 'Упырь', jp_kappa: 'Барабанщик', jp_kitsune: 'Склеп', jp_zashiki: 'Могила',
  jp_nekomata: 'Мертвяк', jp_tsukumo: 'Кости', jp_nue: 'Колосс', jp_umibozu: 'Повелитель', jp_orochi: 'Костяк', jp_kirin: 'Архилич',
  az_eagle: 'Ворон', az_ahuizotl: 'Кот', az_novice: 'Ученица', az_jaguar: 'Жаба', az_pochteca: 'Торговка', az_highpriest: 'Ведьма',
  az_xolotl: 'Душеед', az_tzitzimitl: 'Бес', az_huitzil: 'Шабаш', az_mictlan: 'Колдун', az_coatlicue: 'Праматерь', az_tezcat: 'Зеркало',
  ne_seeker: 'Искатель', ne_dawn: 'Звонарь', ne_dusk: 'Фонарщик', gr_midas: 'Казначей', gr_talos: 'Доспехи', eg_thoth: 'Монах', eg_canopic: 'Мощи',
  eg_khepri: 'Аббат', ce_sprite: 'Искорка', ce_hound: 'Гончая', ce_bard: 'Бард', ce_selkie: 'Совёнок', ce_shoemaker: 'Писарь', ce_kelpie: 'Огонь',
  ce_runes: 'Книжник', ce_hillgiant: 'Голем', ce_cauldron: 'Котёл', ce_horned: 'Волшебник', pe_light: 'Кобольд', pe_lion: 'Ящер',
  pe_carpet: 'Крылозмей', pe_glutton: 'Обжора', pe_ghoul: 'Пещерник', pe_chick: 'Нянька', pe_cupbearer: 'Укротитель', pe_whitediv: 'Белокрыл',
  pe_knight: 'Алокрыл', pe_simurgh: 'Драконица', pe_mountain: 'Прадракон', po_crab: 'Краб', po_honu: 'Черепаха', po_waka: 'Шлюпка', po_moo: 'Кок',
  po_mano: 'Акула', po_volcano: 'Фрегат', po_whale: 'Кит', gr_spartan: 'Стражник', gr_asclepius: 'Лекарь', eg_scorpion: 'Скорпион',
  eg_physician: 'Сестра', jp_kamaitachi: 'Призрак', jp_tsuchigumo: 'Паук', az_ocelot: 'Сипуха', az_xipe: 'Карга', ce_bramble: 'Терновник',
  ce_sidhe: 'Иллюзия', pe_peri: 'Дымок', pe_manydiv: 'Двуглав', ne_bog: 'Слизень', ne_briar: 'Исполин', iw_pup: 'Переярок', iw_hound: 'Борзая',
  iw_skinner: 'Шкурник', iw_howler: 'Ревун', iw_packlead: 'Вожак', iw_dire: 'Волчара', iw_herbal: 'Ведунья', iw_bloodpriest: 'Жрец луны',
  iw_trophy: 'Егерь', iw_grey: 'Седогрив', iw_nightmare: 'Ужас', iw_prince: 'Волк-князь', iw_bloodbeast: 'Кровожад', iw_wolfking: 'Царь-волк',
  iw_eternal: 'Охотник', mg_helper: 'Подручный', mg_bladesmith: 'Мастерица', mg_fighter: 'Боец', mg_dealer: 'Продавец', mg_elder: 'Старшина',
  mg_client: 'Заказчик', mg_hall: 'Цехмейстер', mg_champion: 'Чемпион', mg_great: 'Мастер', mg_treasurer: 'Ключник', dw_carver: 'Резчик',
  dw_miner: 'Забойщик', dw_brewer: 'Пивовар', dw_hammer: 'Молотобоец', dw_runemaster: 'Рунник', dw_wall: 'Стена', dw_hardened: 'Старожил',
  dw_forge: 'Горновой', dw_brawler: 'Рубака', dw_engraver: 'Гравёр', dw_mountain: 'Король гор', dw_runeguard: 'Хранитель', dw_deep: 'Глубинник',
  dw_ancestor: 'Пращур', dw_lord: 'Хозяин', dw_warden: 'Страж гор', gr_cleaver: 'Мечник', gr_duelist: 'Поединщик', no_fallenchief: 'Вождь',
  no_last: 'Одиночка', eg_warden: 'Заступник', eg_paladin: 'Паладин', sl_starbow: 'Звёздный', jp_boneking: 'Царь', jp_cryptlord: 'Склепарь',
  az_mistress: 'Хозяйка', ce_scrollkeeper: 'Книгохран', ce_firemage: 'Огнемаг', pe_hoarder: 'Скопидом', pe_black: 'Чернокрыл',
  po_boarder: 'Захватчик', po_abyss: 'Пучина', ne_jack: 'Умелец', tk_wolfpet: 'Спутник', nv_viking: 'Налётчик', nv_raven: 'Вещун', nv_dog: 'Ездовой',
  nv_archer: 'Стрелок', nv_mourner: 'Скорбь', nv_jarl: 'Ярл', nv_smith: 'Секирщик', nv_ship: 'Ладья', nv_bear: 'Медведь', nv_oath: 'Клятва',
  nv_chief: 'Главарь', nv_giant: 'Вьюга', nv_queen: 'Королева', el_gardener: 'Садовница', el_bee: 'Пчела', el_water: 'Лейка', el_rose: 'Бутон',
  el_squirrel: 'Белка', el_spring: 'Вестница', el_teller: 'Сказитель', el_reaper: 'Часовой', el_prince: 'Князь', el_sleeper: 'Спящий',
  el_queen: 'Царица', el_seed6: 'Семя', el_lady: 'Весна', el_oak: 'Дуб', el_briar: 'Шиповник', el_stag: 'Олень', el_awake: 'Великан',
  el_lifetree: 'Древо', gb_brat: 'Задира', gb_thief: 'Карманник', gb_cracker: 'Петарда', gb_gambler: 'Игрок', gb_sling: 'Рогатка',
  gb_shroom: 'Грибник', gb_shoe: 'Подкова', gb_cart: 'Телега', gb_cook: 'Повар', gb_rocket: 'Ракетчик', gb_banker: 'Ростовщик', gb_drum: 'Барабан',
  gb_catapult: 'Катапульта', gb_cheat: 'Шулер', gb_machine: 'Громила', gb_king: 'Царёк', gb_fate: 'Случай', gb_trick: 'Фокусник', dd_ulf: 'Шкура',
  dd_dwarfsmith: 'Латник', dd_hex: 'Метла', dd_templar: 'Храмовник', dd_bonewyrm: 'Костезмей', dd_woodwitch: 'Лесовичка', dd_smuggler: 'Делец',
  dd_tinker: 'Механик', dd_cub: 'Медвежонок', dd_werebear: 'Медведище', dd_spelldrake: 'Дракомаг', dd_icegolem: 'Льдина', dd_freeknight: 'Северянин',
  dd_mermaid: 'Чародейка', dd_fallen: 'Падший', dd_rider: 'Наездник', rp_taxman: 'Сборщик', rp_joust: 'Турнир', rp_gonf: 'Хоругвь',
  rp_inquis: 'Инквизитор', rp_wizcat: 'Кот мага', rp_book: 'Книга', rp_mirror: 'Зеркальный', rp_mason: 'Каменотёс', rp_wallgnome: 'Щитоносец',
  rp_soulmaw: 'Пожиратель', rp_shewolf: 'Волчица', rp_scout: 'Следопыт', rp_tinker: 'Лудильщик', rp_copyist: 'Копиист', rp_picky: 'Привереда',
  rp_spark: 'Дракончик', rp_hoard: 'Кладовик', rp_pearl: 'Ловец', rp_builder: 'Строитель', rp_mimic: 'Мимик', rp_arena: 'Арена', sp_wind: 'Ветер',
  sp_bless: 'Милость', sp_relic: 'Находка', sp_venom: 'Яд', sp_horn: 'Рог', sp_hymn: 'Песнь', sp_olympia: 'Смотр', sp_ankh: 'Вода',
  sp_barque: 'Обет', sp_apple: 'Семечко', sp_dusk: 'Дождь', sp_dice: 'Кубик', sp_jackpot: 'Куш', sp_cranes: 'Подъём', sp_parade: 'Пляска',
  sp_knife: 'Нож', sp_altar: 'Алтарь', sp_mistletoe: 'Свиток', sp_lamp: 'Голод', sp_jamshid: 'Пиршество', sp_conch: 'Раковина', sp_wave: 'Прибой',
  it_dagger: 'Кинжал', it_spiked: 'Латы', sp_bloodmoon: 'Луна', sp_order: 'Заказ', sp_temper: 'Закалка', sp_stonerune: 'Руна', sp_rank: 'Строй',
  rb_lookout: 'Дозорный', rb_purse: 'Срезатель', rb_dog: 'Пёс', rb_archer: 'Из чащи', rb_singer: 'Запевала', rb_robber: 'Грабитель', rb_brothers: 'Братья',
  rb_trapper: 'Ловушка', rb_avenger: 'Мститель', rb_poison: 'Отрава', rb_chiefess: 'Атаманша', rb_fence: 'Скупщик', rb_king: 'Вор-король',
  rb_keeper: 'Казна', rb_storm: 'Гроза', rb_shadow: 'Тень леса', gi_boy: 'Малютка', gi_goat: 'Коза', gi_club: 'Дубина', gi_shepherd: 'Пастушка',
  gi_slinger: 'Валун', gi_ogre: 'Огр', gi_cook: 'Кухарка', gi_rider: 'Погонщик', gi_stone: 'Каменный', gi_tailor: 'Портниха', gi_cyclops: 'Одноглаз',
  gi_cloud: 'Облачная', gi_titan: 'Титан', gi_king: 'Громадный', gi_sky: 'Небодерж', gi_eater: 'Горожуй', tk_boulder: 'Обломок', va_bat: 'Мышь',
  va_fledgling: 'Новичок', va_servant: 'Слуга', va_hound: 'Чёрный пёс', va_cup: 'Виночерпий', va_countess: 'Графиня', va_knight: 'Кровавый',
  va_singer: 'Певица', va_nurse: 'Сиделка', va_fencer: 'Фехтун', va_lady: 'Леди', va_coffin: 'Гроб', va_baron: 'Барон', va_count: 'Граф',
  va_queen: 'Ночь', va_ancient: 'Древний', va_first: 'Прародич', va_ball: 'Бал', tk_vamp: 'Вампир', dd_ambgob: 'Засадник', dd_rivpir: 'Речник',
  dd_icegiant: 'Ледяной', dd_granite: 'Гранит', dd_wraith: 'Мертвец', dd_bloodwitch: 'Алхимичка', dd_bloodwolf: 'Кроволак',
  sp_hideout: 'Укрытие', sp_highway: 'Лиходеи', sp_porridge: 'Каша', sp_growth: 'Рост', sp_cup: 'Кубок', sp_ball: 'Танцы',
};
// свойства, которые срабатывают сами (в бою или в таверне) — значок «молния» на карточке
const FX_HOOKS = ['soc', 'friendDie', 'hurt', 'shieldLost', 'eot', 'sot', 'afterPlay', 'sum', 'sumR', 'gone', 'sacr', 'hand', 'cast', 'ate', 'healed', 'afterAtt',
  'kill', 'fkill', 'foeDie', 'equip', 'struck', 'grown', 'lucky', 'luckyC', 'roll', 'up', 'tide', 'reborned', 'bought', 'sell', 'amb', 'ambF', 'hheal', 'bled',
  'nbAtt', 'mounted', 'offed', 'bolt', 'atd', 'burnt', 'att'];
// особые правила существ 7-го уровня и Оборотней — тоже «молния»
const FX_FLAGS = ['huntX', 'silenceHunt', 'chain', 'weakest', 'eqCopy', 'keepGold', 'reflect', 'halfHero', 'cleave', 'fallen', 'lastStand', 'guard', 'spread', 'ranged', 'rush', 'sellUp', 'scrolls', 'hoard', 'tideTo', 'last2', 'lastX', 'lastAll', 'growX', 'luck', 'rebornFull', 'rebornShield', 'ambX', 'ambRush', 'ambRushAll', 'bigAll', 'allThirst',
  'bridge', 'cover', 'chapel', 'save', 'flUp', 'offRush', 'charge1', 'bonX', 'hop', 'allBon', 'boltN', 'needLess', 'boltAll', 'attCharge', 'fireUp', 'burnWeak', 'burnAll'];
const FX_IDS = ['gr_bard', 'no_norns', 'az_mictlan', 'ne_dawn', 'ne_dusk', 'ce_bard', 'ce_archdruid', 'pe_whitediv'];
// фракции карты словами: «Северяне», «Северяне и Оборотни»
const tribeTitle = (c) => tribesOf(c).map((t) => (TRIBES[t] || {}).name || '').join(' и ');
function cardHTML(m, opts) {
  opts = opts || {};
  const c = CARD[m.id];
  if (c.item) {
    // вещь Гильдии: лежит в руке, надевается на существо; вместо цены — что даёт
    const X = ITEM[c.id];
    return `<div class="card spell item tr-me${opts.cls ? ' ' + opts.cls : ''}" data-u="${m.u}" data-id="${c.id}">`
      + `<div class="art"><i class="scn"></i>${cardArt(c.id)}</div>`
      + `<div class="trb tr-me" title="Вещь">${glyph('i_item')}</div>`
      + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
      + `<div class="ibon">+${X.a}/+${X.h}</div></div>`;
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
  if (c.grow) icons.push('k_grow');
  if (kw.build) icons.push('k_build');
  if (kw.ride) icons.push('k_ride');
  if (kw.fire) icons.push('k_fire');
  if (kw.last) icons.push('k_last');
  if (kw.amb) icons.push('k_amb');
  if (kw.big) icons.push('k_big');
  if (kw.thirst) icons.push('k_thirst');
  if (kw.stone) icons.push('k_stone');
  if (kw.hunt) icons.push('k_hunt');
  if (kw.poison) icons.push('k_poison');
  if (kw.reborn) icons.push('k_reborn');
  if (kw.wind) icons.push('k_wind');
  if (kw.thorns) icons.push('k_thorns');
  if (kw.split) icons.push('k_split');
  if (kw.regen) icons.push('k_regen');
  if (c.merge) icons.push('k_merge');
  if (hasDr(m)) icons.push('k_dr');
  else if (FX_HOOKS.some((h) => c.fx[h]) || FX_IDS.includes(c.id) || FX_FLAGS.some((f) => c[f])) icons.push('k_fx');
  const base = { atk: c.atk * (m.g ? 2 : 1), hp: c.hp * (m.g ? 2 : 1) };
  const cls = ['card', 'tr-' + c.tribe, c.tribe2 ? 'duo d-' + c.tribe2 : '', m.g ? 'gold' : '', kw.taunt ? 'taunt' : '', kw.shield ? 'shield' : '', kw.reborn ? 'rb' : '', kw.poison ? 'ps' : '', kw.wind ? 'wd' : '', kw.stealth ? 'sth' : '', kw.thorns ? 'thn' : '', kw.stone ? 'stn' : '', kw.big ? 'big' : '', m.rd ? 'pair' : '', m.burn ? 'burning' : '', m.stu ? 'stund' : '', c.token ? 'token' : '', opts.cls || ''].filter(Boolean).join(' ');
  return `<div class="${cls}" data-u="${m.u}" data-id="${c.id}">`
    + `<div class="art"><i class="scn"></i>${cardArt(c.id)}</div>`
    + (c.token ? '' : tierFlag(c.tier))
    + (icons.length ? `<div class="kws">${icons.slice(0, m.rd ? 2 : 3).map(kwBadge).join('')}</div>` : '')
    + (m.rel && m.rel.length ? `<div class="rlc" title="Реликвии: ${esc(m.rel.map((x) => RELIC[x.id] ? RELIC[x.id].name : '').join(', '))}">${glyph('i_relic')}${m.rel.length > 1 ? `<b>${m.rel.length}</b>` : ''}</div>` : '')
    + (m.eq && m.eq.length ? `<div class="eqb" title="Вещи: ${esc(m.eq.map((x) => (ITEM[x.id] || {}).name || '').join(', '))}">${glyph('i_item')}${m.eq.length > 1 ? `<b>${m.eq.length}</b>` : ''}</div>` : '')
    // Постройка: этажи — столбиком; всадник верхом — его портрет и бонус скакуна одной строкой
    + (kw.build ? floorPips(m, opts.top) : '')
    + (m.rd ? `<div class="rdr tr-${CARD[m.rd.id].tribe}" title="Верхом: ${esc(CARD[m.rd.id].name)}">${cardArt(m.rd.id)}</div><div class="mnt" title="Бонус скакуна">${esc(bonShort(m, m.rd.id))}</div>` : '')
    // бой: огонь с его силой, решётка Темницы
    + (m.burn ? `<i class="flm"></i><div class="brn" title="Огонь: ${m.burn} урона после каждой схватки">${glyph('k_fire')}${m.burn}</div>` : '')
    + (m.jl ? '<i class="bars"></i>' : '')
    // Всход: сколько ходов осталось до взрослого
    + (c.grow && m.gr != null && !opts.shop ? `<div class="grw" title="Вырастет через ${m.gr} ${plural(m.gr, 'ход', 'хода', 'ходов')}">${m.gr}</div>` : '')
    + `<div class="trb" title="${esc(tribeTitle(c))}">${glyph('t_' + c.tribe)}</div>`
    // двойное существо — второй знак рядом и рамка двух цветов
    + (c.tribe2 ? `<div class="trb t2 tr-${c.tribe2}">${glyph('t_' + c.tribe2)}</div>` : '')
    + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
    + `<div class="st atk${m.atk > 99 ? ' n3' : ''}${m.atk > base.atk ? ' up' : m.atk < base.atk ? ' down' : ''}">${m.atk}</div>`
    + `<div class="st hp${m.hp > 99 ? ' n3' : ''}${m.hp > base.hp ? ' up' : m.hp < base.hp ? ' down' : ''}">${hpShow(m.hp)}</div>`
    // цена: скидка (золотом) или Кровь (здоровьем героя)
    + (opts.blood ? `<div class="scost cheap blood" title="Цена: ${opts.blood} здоровья героя">${opts.blood}${glyph('i_heart')}</div>` : opts.cost != null ? `<div class="scost cheap">${opts.cost}</div>` : '')
    + '</div>';
}

// этажи Постройки: снизу вверх, построенные — светлые. top — сколько этажей можно (с Великим зодчим — 5)
function floorPips(m, top) {
  const n = floorsOf(m), max = Math.max(FL_MAX, n, top || 0);
  return `<div class="flr" title="Этаж ${n} из ${max}">${Array.from({ length: max }, (_, i) => `<i${max - i <= n ? ' class="on"' : ''}></i>`).join('')}</div>`;
}

function heroPortrait(id, cls) {
  const h = HERO[id];
  return `<div class="hp-port ${h ? 'tr-' + h.tribe : ''} ${cls || ''}">${h ? heroArt(id) : glyph('i_hero')}</div>`;
}

// этаж Постройки, всадник и бонус скакуна, огонь — словами
function kw15(m) {
  const l = [];
  if (m.kw && m.kw.build) l.push(`<b>Этаж ${floorsOf(m)}.</b>${floorsOf(m) >= FL_MAX ? '' : ` Следующий даст ещё ${floorHp(m)} здоровья.`}`);
  if (m.rd) {
    const r = CARD[m.rd.id], tx = cardText(m.rd.id, m.rd.g);
    l.push(`<b>Верхом: ${esc(r.name)}${m.rd.g ? ' (золотое)' : ''}, ${m.rd.atk}/${m.rd.hp}.</b>${tx ? ' ' + tx : ''}`, `<b>Бонус скакуна.</b> ${esc(bonFull(m, m.rd.id, App.view && App.view.me ? App.view.me.board : null))}`);
  }
  if (m.burn) l.push(`<b>Огонь: ${m.burn}.</b>`);
  return l.join(' ');
}
// полный текст существа (для окна подробностей)
function cardFullText(m) {
  const c = CARD[m.id];
  const kws = KW_IDS.filter((k) => m.kw && m.kw[k]).map((k) => `<b>${KW[k].name}</b>`);
  let t = kws.length ? kws.join('. ') + '.' : '';
  const body = cardText(m.id, m.g);
  if (body) t += (t ? ' ' : '') + body;
  for (const x of m.dr || []) if (EXTRA_DR[x]) t += (t ? ' ' : '') + `<b>Посмертие:</b> ${EXTRA_DR[x].text}.`;
  for (const x of m.rel || []) if (RELIC[x.id]) t += (t ? ' ' : '') + `<b>Реликвия «${esc(RELIC[x.id].name)}»:</b> ${esc(relicText(x.id, x.lv))}`;
  if (m.eq && m.eq.length) t += (t ? ' ' : '') + `<b>Вещи:</b> ${m.eq.map((x) => { const X = ITEM[x.id] || {}; return esc(X.name || '') + ` (+${x.a}/+${x.h}${X.kw && KW[X.kw] ? ', ' + KW[X.kw].name : ''})`; }).join(', ')}.`;
  if (kw15(m)) t += (t ? ' ' : '') + kw15(m);
  if (m.mg && m.mg.length) t += (t ? ' ' : '') + `<span class="muted">Слиты: ${m.mg.map((x) => esc(CARD[x.id].name) + (x.g ? ' (золотое)' : '')).join(', ')}.</span>`;
  return t;
}
