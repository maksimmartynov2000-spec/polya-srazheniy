// ===================== РИСУНКИ =====================
// Все рисунки свои: простые знаки-медальоны (SVG 48×48) в одном стиле — линии цвета слоновой кости
// на фоне цвета фракции. Класс f — заливка, fo — полупрозрачная заливка.

const GLYPH = {
  // Рыцари
  // Северяне
  no_berserk: '<path d="M10 40L34 10M38 40L14 10"/><path d="M30 8c4-2 8 0 10 4-3 0-6 2-7 5zM18 8c-4-2-8 0-10 4 3 0 6 2 7 5z" class="fo"/>',
  no_geri: '<path d="M12 8l6 10h12l6-10 2 14c0 8-6 16-14 18-8-2-14-10-14-18z" class="fo"/><path d="M19 24l3 2M29 24l-3 2M21 33l3 3 3-3"/>',
  // Орден
  eg_cat: '<path d="M12 6l6 10h12l6-10v18c0 8-5 14-12 16-7-2-12-8-12-16z" class="fo"/><path d="M17 23c1 1 3 1 4 0M27 23c1 1 3 1 4 0M22 31l2 2 2-2"/><circle cx="35" cy="35" r="2"/>',
  // Эльфы
  sl_polevik: '<path d="M24 44V10"/><path d="M24 14c-4-1-6-4-6-8 4 1 6 4 6 8zM24 14c4-1 6-4 6-8-4 1-6 4-6 8zM24 22c-4-1-6-4-6-8 4 1 6 4 6 8zM24 22c4-1 6-4 6-8-4 1-6 4-6 8zM24 30c-4-1-6-4-6-8 4 1 6 4 6 8zM24 30c4-1 6-4 6-8-4 1-6 4-6 8z" class="fo"/>',
  // призванные
  tk_wolf: '<ellipse cx="24" cy="31" rx="8" ry="7" class="fo"/><circle cx="14" cy="19" r="3.5" class="f"/><circle cx="21" cy="13" r="3.5" class="f"/><circle cx="29" cy="13" r="3.5" class="f"/><circle cx="35" cy="19" r="3.5" class="f"/>',
  tk_snake: '<path d="M8 38c4-6 12-6 14 0s10 6 14 0-2-16 4-20"/><path d="M40 18c2-2 4-2 5 0l-4 3z" class="f"/>',
  tk_shade: '<path d="M12 42V22a12 12 0 0 1 24 0v20l-4-4-4 4-4-4-4 4-4-4z" class="fo"/><circle cx="20" cy="22" r="2" class="f"/><circle cx="28" cy="22" r="2" class="f"/>',
  // герои
  h_hercules: '<path d="M12 44V5"/><path d="M12 7h24l-5 7 5 7H12z" class="fo"/><circle cx="21" cy="14" r="3" class="f"/>',
  h_athena: '<path d="M12 42h24v-4H12z" class="fo"/><path d="M16 38c0-5 2-8 6-11-3 1-6 1-8-1-2-2 0-5 2-7l6-6c1-3 3-5 6-5 5 1 9 7 9 15 0 6-2 11-4 15z" class="fo"/><circle cx="26" cy="14" r="1.8" class="f"/><path d="M24 8l1-5 3 4"/>',
  h_odin: '<path d="M8 30c6-4 10-12 18-14 6-2 10 0 12 4l6 2-6 3c0 6-4 10-10 12l-6 1 2 6-6-5c-4 1-8-2-10-9z" class="fo"/><circle cx="34" cy="20" r="1.5" class="f"/>',
  h_thor: '<path d="M8 8h32v14H8z" class="fo"/><path d="M24 22v15"/><path d="M20 37h8v6h-8z" class="fo"/>',
  h_hel: '<path d="M24 6a14 14 0 0 0 0 36z" class="fo"/><path d="M24 6a14 14 0 0 1 0 36M28 20h4M28 30c2 1 4 1 5 0"/><circle cx="18" cy="20" r="2.5" class="f"/>',
  h_ra: '<path d="M24 6l14 5v11c0 10-6 16-14 20-8-4-14-10-14-20V11z" class="fo"/><circle cx="24" cy="21" r="5" class="f"/><path d="M24 11v3M24 28v3M14 21h3M31 21h3M17 14l2 2M31 14l-2 2"/>',
  h_anubis: '<path d="M17 16c-6 4-9 10-9 16 0 7 7 10 16 10s16-3 16-10c0-6-3-12-9-16z" class="fo"/><path d="M17 16h14M19 9l5 7 5-7z"/><circle cx="24" cy="30" r="5" class="f"/>',
  h_isis: '<path d="M24 22c-4-8-12-12-20-10 2 8 6 14 12 16-4 0-7 1-9 3 6 3 12 2 17-3zM24 22c4-8 12-12 20-10-2 8-6 14-12 16 4 0 7 1 9 3-6 3-12 2-17-3z" class="fo"/><ellipse cx="24" cy="9" rx="6" ry="2.4"/>',
  h_babayaga: '<path d="M13 20c0-6 5-10 11-10s11 4 11 10z" class="fo"/><path d="M15 20c0 12 4 19 9 22 5-3 9-10 9-22M24 10V5M24 7c3-2 6-2 8 0"/>',
  h_veles: '<circle cx="24" cy="26" r="12" class="fo"/><circle cx="14" cy="15" r="4"/><circle cx="34" cy="15" r="4"/><ellipse cx="24" cy="31" rx="5" ry="4"/><circle cx="24" cy="29.5" r="1.4" class="f"/><path d="M19 23h1M28 23h1"/>',
  // фракции и значки
  t_gr: '<path d="M10 8h28v14c0 10-6 16-14 20-8-4-14-10-14-20z" class="fo"/><path d="M24 4v34M18 12h12"/>',
  t_no: '<path d="M11 31c0-10 5-17 13-17s13 7 13 17z" class="fo"/><path d="M13 24c-6-2-9-8-8-15 3 4 6 7 10 8M35 24c6-2 9-8 8-15-3 4-6 7-10 8M9 31h30M24 14v17M17 37v4M31 37v4"/>',
  t_eg: '<path d="M20 6h8l-1 12 12-1v8l-12-1 1 17h-8l1-17-12 1v-8l12 1z" class="fo"/>',
  t_sl: '<path d="M24 4c10 8 14 18 10 28-3 6-7 9-10 12-3-3-7-6-10-12-4-10 0-20 10-28z" class="fo"/><path d="M24 12v32M24 22l-6-4M24 22l6-4M24 30l-7-4M24 30l7-4"/>',
  k_taunt: '<path d="M24 5l15 6v12c0 9-6 16-15 20-9-4-15-11-15-20V11z" class="fo"/>',
  k_shield: '<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9" class="fo"/>',
  k_poison: '<path d="M24 6c6 10 12 16 12 23a12 12 0 0 1-24 0c0-7 6-13 12-23z" class="fo"/>',
  k_reborn: '<path d="M24 22c-4-2-6-6-6-9a6 6 0 0 1 12 0c0 3-2 7-6 9zM24 22v20M15 28h18"/>',
  k_wind: '<path d="M6 18h22a5 5 0 1 0-5-5M6 26h30a5 5 0 1 1-5 5M6 34h14"/>',
  k_dr: '<path d="M12 22a12 12 0 0 1 24 0c0 5-2 8-4 10v6H16v-6c-2-2-4-5-4-10z" class="fo"/><circle cx="19" cy="23" r="3" class="f"/><circle cx="29" cy="23" r="3" class="f"/>',
  k_fx: '<path d="M27 4L12 27h11l-3 17 16-24H25z" class="fo"/>',
  i_cart: '<path d="M5 8h6l5 22h22l5-15H13"/><circle cx="19" cy="38" r="3.4" class="f"/><circle cx="34" cy="38" r="3.4" class="f"/><path d="M16 22h24" class="fo"/>',
  i_gold: '<circle cx="24" cy="24" r="17" class="fo"/><circle cx="24" cy="24" r="12"/><path d="M24 15l2.6 6 6.4.5-4.9 4.1 1.6 6.3-5.7-3.4-5.7 3.4 1.6-6.3-4.9-4.1 6.4-.5z" class="f"/>',
  i_up: '<path d="M24 8L10 24h8v16h12V24h8z" class="fo"/>',
  i_roll: '<path d="M38 20a15 15 0 0 0-27-5M10 28a15 15 0 0 0 27 5"/><path d="M11 6v9h9M37 42v-9h-9"/>',
  i_freeze: '<path d="M24 5v38M8 14l32 20M8 34l32-20M19 8l5 5 5-5M19 40l5-5 5 5M7 20l7 1-2 6M41 28l-7-1 2-6M7 28l7-1-2-6M41 20l-7 1 2 6"/>',
  i_armor: '<path d="M24 5l16 6v11c0 10-7 17-16 21C15 39 8 32 8 22V11z" class="fo"/><path d="M24 12v24"/>',
  i_heart: '<path d="M24 41C10 32 5 24 5 16a9 9 0 0 1 19-3 9 9 0 0 1 19 3c0 8-5 16-19 25z" class="fo"/>',
  i_sword: '<path d="M36 6l6 0 0 6-20 20-6-6zM16 26l6 6M12 30l6 6M10 38l4-4"/>',
};

function glyph(key, cls) {
  const g = GLYPH[key];
  if (!g) return '';
  return `<svg class="gl ${cls || ''}" viewBox="0 0 48 48" aria-hidden="true">${g}</svg>`;
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// вымпел с уровнем таверны
const tierFlag = (t) => `<div class="tier${t >= 7 ? ' t7' : ''}" title="Уровень таверны: ${t}"><b>${t}</b></div>`;

// карточка существа: m — существо (или данные из журнала боя); opts.cls — дополнительные классы
// длинные имена на маленькой карточке не помещаются — на ней короткое, полное — в подробностях
const SHORT_NAME = {
  ne_manticore: 'Мантикора', gr_slayer: 'Победитель', no_winterking: 'Зимний', no_jotun: 'Ётун', eg_grandmaster: 'Магистр', sl_mothertree: 'Древо', sl_queen: 'Королева',
  jp_deathrider: 'Всадник', jp_plague: 'Чума', az_witchqueen: 'Царица', az_demon: 'Демон', ce_elements: 'Стихии', ce_tower: 'Башня',
  cn_diamond: 'Алмазный', cn_patriarch: 'Патриарх', me_treasury: 'Казна', me_merchantking: 'Купец', pe_eldest: 'Праотец', pe_golden: 'Золотой',
  in_moongiant: 'Лунный', in_alpha: 'Альфа', po_ghostship: 'Корабль', ne_titan: 'Титан',
  gr_satyr: 'Шут', gr_spartan: 'Стражник', gr_centaur: 'Лучник', gr_harpy: 'Трубач', gr_minotaur: 'Латник', gr_medusa: 'Арбалетчик',
  gr_muse: 'Менестрель', gr_midas: 'Казначей', gr_pegasus: 'Грифон', gr_cyclops: 'Требушет', gr_talos: 'Доспехи', gr_asclepius: 'Лекарь',
  gr_coach: 'Маршал', gr_hydra: 'Комендант', gr_titan: 'Король', gr_chimera: 'Рыцарь', no_ratatosk: 'Белка', no_draugr: 'Мертвец',
  no_svartalf: 'Шаман', no_troll: 'Тролль', no_einherjar: 'Павший', no_eir: 'Травница', no_geri: 'Волк', no_volva: 'Провидица',
  no_jarl: 'Ярл', no_mimir: 'Мудрец', no_dwarf: 'Кузнец', no_frost: 'Мороз', no_sleipnir: 'Скакун', no_firegiant: 'Великан',
  no_herald: 'Вестник', no_fenrir: 'Волчище', no_jormungand: 'Змей', no_surt: 'Пламя', tk_skel: 'Воин', eg_scarab: 'Мученик',
  eg_ushabti: 'Щитник', eg_cat: 'Кошка', eg_mummy: 'Брат', eg_jackal: 'Поводырь', eg_thoth: 'Монах', eg_guard: 'Страж',
  eg_uraeus: 'Каратель', eg_sphinx: 'Наставник', eg_canopic: 'Мощи', eg_scorpion: 'Скорпион', eg_barque: 'Колокол',
  eg_isis: 'Святая', eg_khepri: 'Аббат', eg_physician: 'Сестра', eg_horus: 'Сокол', eg_apep: 'Архангел', eg_colossus: 'Изваяние',
  sl_domovoy: 'Улей', sl_polevik: 'Колос', sl_kikimora: 'Дриада', sl_bannik: 'Следопыт', sl_leshy: 'Древень', sl_skazitel: 'Сказитель',
  sl_rusalka: 'Дева озера', sl_bogatyr: 'Часовой', sl_emelya: 'Меняла', sl_sirin: 'Сова', sl_vodyanoy: 'Князь', sl_volkh: 'Невидимка',
  sl_firebird: 'Лань', sl_gorynych: 'Стрелок', sl_koschei: 'Старец', sl_svyatogor: 'Владыка', jp_tanuki: 'Упырь', jp_kappa: 'Барабанщик',
  jp_komainu: 'Псарь', jp_kitsune: 'Склеп', jp_zashiki: 'Могила', jp_kamaitachi: 'Призрак', jp_nekomata: 'Мертвяк',
  jp_tsukumo: 'Кости', jp_nue: 'Колосс', jp_tsuchigumo: 'Паук', jp_umibozu: 'Повелитель', tk_inu: 'Пёс', az_eagle: 'Ворон',
  az_ahuizotl: 'Кот', az_novice: 'Ученица', az_jaguar: 'Жаба', az_pochteca: 'Торговка', az_ocelot: 'Сипуха', az_highpriest: 'Ведьма',
  az_xolotl: 'Душеед', az_tzitzimitl: 'Бес', az_xipe: 'Карга', az_huitzil: 'Шабаш', az_mictlan: 'Колдун', az_coatlicue: 'Праматерь',
  az_tezcat: 'Зеркало', ce_sprite: 'Искорка', ce_novice: 'Ученик', ce_hound: 'Гончая', ce_bard: 'Бард', ce_selkie: 'Совёнок',
  ce_shoemaker: 'Писарь', ce_bramble: 'Терновник', ce_mourner: 'Лёд', ce_kelpie: 'Огонь', ce_runes: 'Книжник',
  ce_sidhe: 'Иллюзия', ce_hillgiant: 'Голем', ce_hero: 'Чародей', ce_cauldron: 'Котёл', ce_horned: 'Волшебник', cn_carp: 'Гномик',
  cn_monk: 'Рудокоп', cn_lion: 'Бородач', cn_carver: 'Ювелир', cn_monkey: 'Козёл', cn_claygd: 'Каменный', cn_terracotta: 'Ветеран',
  cn_scholar: 'Рунописец', cn_crane: 'Целитель', cn_turtle: 'Привратник', cn_tiger: 'Воевода', cn_azure: 'Наковальня',
  cn_king: 'Подгорный', cn_guardian: 'Горный', cn_nian: 'Предок', me_bull: 'Мул', me_caravan: 'Караван', me_wild: 'Охранник',
  me_scorpion: 'Отравитель', me_cedar: 'Караульный', me_gate: 'Ярмарка', me_lamassu: 'Лев', me_builder: 'Глава', me_lion: 'Богач',
  me_tiamat: 'Банкир', me_victor: 'Принц', pe_light: 'Кобольд', pe_lion: 'Ящер', pe_carpet: 'Крылозмей', pe_glutton: 'Обжора',
  pe_peri: 'Дымок', pe_ghoul: 'Пещерник', pe_chick: 'Нянька', pe_cupbearer: 'Укротитель', pe_keeper: 'Сторож', pe_manydiv: 'Двуглав',
  pe_whitediv: 'Белокрыл', pe_knight: 'Алокрыл', pe_simurgh: 'Драконица', pe_mountain: 'Прадракон', in_vanara: 'Щенок', in_apsara: 'Жрица',
  in_kurma: 'Медведь', in_yaksha: 'Скупщик', in_narasimha: 'Вепрь', in_airavata: 'Главарь', in_yogi: 'Отшельник', in_vamana: 'Матёрый',
  in_parashu: 'Рысь', in_garuda: 'Зверобой', in_rama: 'Волхв', in_kalki: 'Зверь', po_crab: 'Краб', po_honu: 'Черепаха',
  po_waka: 'Шлюпка', po_moo: 'Кок', po_mano: 'Акула', po_volcano: 'Фрегат', po_whale: 'Кит', ne_egg: 'Яйцо', ne_golem: 'Глина',
  ne_seeker: 'Искатель', ne_bog: 'Слизень', ne_dawn: 'Звонарь', ne_thief: 'Вор', ne_dusk: 'Фонарщик', ne_spring: 'Родник',
  no_norns: 'Пряхи', ne_briar: 'Исполин', sp_wind: 'Ветер', sp_bless: 'Благослов.', sp_relic: 'Находка', sp_venom: 'Яд',
  sp_horn: 'Рог', sp_hymn: 'Песнь', sp_olympia: 'Смотр', sp_rune: 'Знак', sp_ankh: 'Вода', sp_barque: 'Обет', sp_apple: 'Яблоко',
  sp_dusk: 'Заря', sp_cranes: 'Подъём', sp_parade: 'Пляска', sp_knife: 'Нож', sp_altar: 'Алтарь', sp_mistletoe: 'Свиток',
  sp_pendant: 'Кольцо', sp_mandate: 'Печать', sp_tablet: 'Грамота', sp_ishtar: 'Ворота', sp_lamp: 'Голод', sp_jamshid: 'Пиршество',
  jp_kirin: 'Архилич', jp_orochi: 'Костяк', sp_shiva: 'Охота', sp_conch: 'Раковина', sp_wave: 'Вал',
};
// свойства, которые срабатывают сами (в бою или в таверне) — значок «молния» на карточке
const FX_HOOKS = ['soc', 'friendDie', 'hurt', 'shieldLost', 'eot', 'sot', 'afterPlay', 'sum', 'sumR', 'gone', 'sacr', 'hand', 'cast', 'bought', 'roll', 'ate', 'healed', 'morph', 'afterAtt',
  'kill', 'fkill', 'foeDie', 'equip'];
// правила версии 12: особые правила существ 7-го уровня и Оборотней — тоже «молния»
const FX_FLAGS = ['huntX', 'silenceHunt', 'chain', 'weakest', 'eqCopy', 'keepGold', 'reflect', 'halfHero', 'cleave', 'fallen', 'lastStand', 'guard', 'spread', 'ranged', 'rush', 'sellUp', 'avenge', 'scrolls', 'hoard', 'tideTo'];
const FX_IDS = ['gr_bard', 'no_norns', 'az_mictlan', 'ne_dawn', 'ne_dusk', 'ce_bard', 'ce_archdruid', 'pe_whitediv'];
function cardHTML(m, opts) {
  opts = opts || {};
  const c = CARD[m.id];
  if (c.item) {
    // вещь Гильдии (правила версии 12): лежит в руке, надевается на существо; вместо цены — что даёт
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
      // заклинание фракции (правила версии 8) — её знак в углу; на существо — значок цели
      + (c.tr ? `<div class="trb tr-${c.tr}" title="${esc((TRIBES[c.tr] || {}).name || '')}">${glyph('t_' + c.tr)}</div>` : '')
      + (c.tg ? `<div class="tgt" title="На выбранное существо">${glyph('i_target')}</div>` : '')
      + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
      + `<div class="scost${opts.cost != null && opts.cost < c.cost ? ' cheap' : ''}">${opts.cost != null ? opts.cost : c.cost}</div></div>`;
  }
  const kw = m.kw || {};
  const icons = [];
  if (kw.stone) icons.push('k_stone');
  if (kw.hunt) icons.push('k_hunt');
  if (kw.poison) icons.push('k_poison');
  if (kw.reborn) icons.push('k_reborn');
  if (kw.wind) icons.push('k_wind');
  if (kw.thorns) icons.push('k_thorns');
  if (kw.split) icons.push('k_split');
  if (kw.regen) icons.push('k_regen');
  if (c.morph) icons.push('k_morph');
  if (c.merge) icons.push('k_merge');
  if (hasDr(m)) icons.push('k_dr');
  else if (FX_HOOKS.some((h) => c.fx[h]) || FX_IDS.includes(c.id) || FX_FLAGS.some((f) => c[f])) icons.push('k_fx');
  const base = { atk: c.atk * (m.g ? 2 : 1), hp: c.hp * (m.g ? 2 : 1) };
  const cls = ['card', 'tr-' + c.tribe, m.g ? 'gold' : '', kw.taunt ? 'taunt' : '', kw.shield ? 'shield' : '', kw.reborn ? 'rb' : '', kw.poison ? 'ps' : '', kw.wind ? 'wd' : '', kw.stealth ? 'sth' : '', kw.thorns ? 'thn' : '', kw.stone ? 'stn' : '', c.token ? 'token' : '', opts.cls || ''].filter(Boolean).join(' ');
  return `<div class="${cls}" data-u="${m.u}" data-id="${c.id}">`
    + `<div class="art"><i class="scn"></i>${cardArt(c.id)}</div>`
    + (c.token ? '' : tierFlag(c.tier))
    + (icons.length ? `<div class="kws">${icons.slice(0, 3).map(kwBadge).join('')}</div>` : '')
    + (m.rel && m.rel.length ? `<div class="rlc" title="Реликвии: ${esc(m.rel.map((x) => RELIC[x.id] ? RELIC[x.id].name : '').join(', '))}">${glyph('i_relic')}${m.rel.length > 1 ? `<b>${m.rel.length}</b>` : ''}</div>` : '')
    + (m.eq && m.eq.length ? `<div class="eqb" title="Вещи: ${esc(m.eq.map((x) => (ITEM[x.id] || {}).name || '').join(', '))}">${glyph('i_item')}${m.eq.length > 1 ? `<b>${m.eq.length}</b>` : ''}</div>` : '')
    + `<div class="trb" title="${esc((TRIBES[c.tribe] || {}).name || '')}">${glyph('t_' + c.tribe)}</div>`
    + `<div class="nm">${esc(SHORT_NAME[c.id] || c.name)}</div>`
    + `<div class="st atk${m.atk > 99 ? ' n3' : ''}${m.atk > base.atk ? ' up' : m.atk < base.atk ? ' down' : ''}">${m.atk}</div>`
    + `<div class="st hp${m.hp > 99 ? ' n3' : ''}${m.hp > base.hp ? ' up' : m.hp < base.hp ? ' down' : ''}">${m.hp}</div>`
    + (opts.cost != null ? `<div class="scost cheap">${opts.cost}</div>` : '')
    + '</div>';
}

function heroPortrait(id, cls) {
  const h = HERO[id];
  return `<div class="hp-port ${h ? 'tr-' + h.tribe : ''} ${cls || ''}">${h ? heroArt(id) : glyph('tk_shade')}</div>`;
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
  if (m.mg && m.mg.length) t += (t ? ' ' : '') + `<span class="muted">Слиты: ${m.mg.map((x) => esc(CARD[x.id].name) + (x.g ? ' (золотое)' : '')).join(', ')}.</span>`;
  return t;
}
