// ===================== РИСУНКИ ПРАВИЛ ВЕРСИИ 12 (19.12.2026): имена на карточках и значки =====================
// Новые Оборотни (Охота), Гильдия (вещи), Гномы (Каменная кожа), 26 существ 7-го уровня. Знаки существ — 44d-v12-a…d.
Object.assign(SHORT_NAME, {
  // Оборотни
  iw_pup: 'Переярок', iw_tracker: 'Ловчий', iw_hound: 'Борзая', iw_stalker: 'Загонщик', iw_skinner: 'Шкурник', iw_howler: 'Ревун',
  iw_packlead: 'Вожак', iw_dire: 'Волчара', iw_herbal: 'Ведунья', iw_bloodpriest: 'Жрец луны', iw_frenzy: 'Волколак', iw_trophy: 'Егерь',
  iw_grey: 'Седогрив', iw_nightmare: 'Ужас', iw_prince: 'Волк-князь', iw_bloodbeast: 'Кровожад', iw_wolfking: 'Царь-волк', iw_eternal: 'Охотник',
  tk_wolfpet: 'Спутник',
  // Гильдия
  mg_helper: 'Подручный', mg_armorer: 'Бронник', mg_porter: 'Носильщик', mg_smith: 'Мастеровой', mg_tailor: 'Портной', mg_junk: 'Старьёвщик',
  mg_bladesmith: 'Мастерица', mg_fighter: 'Боец', mg_appraiser: 'Оценщик', mg_quarter: 'Интендант', mg_lancer: 'Турнирщик', mg_dealer: 'Продавец',
  mg_elder: 'Старшина', mg_client: 'Заказчик', mg_hall: 'Цехмейстер', mg_champion: 'Чемпион', mg_great: 'Мастер', mg_treasurer: 'Ключник',
  // Гномы
  dw_guard: 'Дозорный', dw_carver: 'Резчик', dw_miner: 'Забойщик', dw_brewer: 'Пивовар', dw_heavy: 'Тяжеловес', dw_hammer: 'Молотобоец',
  dw_runemaster: 'Рунник', dw_wall: 'Стена', dw_hardened: 'Старожил', dw_forge: 'Горновой', dw_brawler: 'Рубака', dw_engraver: 'Гравёр',
  dw_mountain: 'Король гор', dw_runeguard: 'Хранитель', dw_deep: 'Глубинник', dw_ancestor: 'Пращур', dw_lord: 'Хозяин', dw_warden: 'Страж гор',
  // 7-й уровень остальных фракций
  gr_cleaver: 'Мечник', gr_duelist: 'Поединщик', no_fallenchief: 'Вождь', no_last: 'Одиночка', eg_warden: 'Заступник', eg_paladin: 'Паладин',
  sl_grovelady: 'Владычица', sl_starbow: 'Стрела', jp_boneking: 'Царь', jp_cryptlord: 'Склепарь', az_mistress: 'Хозяйка', az_vengeance: 'Возмездие',
  ce_scrollkeeper: 'Книгохран', ce_firemage: 'Огнемаг', pe_hoarder: 'Скопидом', pe_black: 'Чернокрыл', po_boarder: 'Захватчик', po_abyss: 'Пучина',
  ne_jack: 'Умелец', ne_double: 'Двойник',
  // вещи и заклинания
  it_sword: 'Меч', it_mail: 'Кольчуга', it_banner: 'Знамя', it_amulet: 'Талисман', it_dagger: 'Кинжал', it_cloak: 'Плащ', it_spiked: 'Латы', it_lance: 'Копьё',
  sp_bloodmoon: 'Луна', sp_battue: 'Облава', sp_order: 'Заказ', sp_temper: 'Закалка', sp_stonerune: 'Руна', sp_rank: 'Строй',
});
Object.assign(GLYPH, {
  // Охота — три следа когтей
  k_hunt: '<path d="M13 5l5 1-7 36-4-2z" class="fo"/><path d="M24 4h5l-4 38h-4z" class="fo"/><path d="M35 5l5 1-3 35-4 1z" class="fo"/>',
  // Каменная кожа — валун с трещинами
  k_stone: '<path d="M6 33l5-15 12-9 14 5 6 14-7 10H13z" class="fo"/><path d="M12 19l10 6 15-10M22 25l-3 13M22 25l12 7"/>',
  // вещь — меч (плашка на карточке: сколько вещей на существе)
  i_item: '<path d="M33 5h10v10L23 35l-10-10z" class="fo"/><path d="M10 26l12 12M7 41l9-9"/><circle cx="7" cy="41" r="3" class="f"/>',
});
