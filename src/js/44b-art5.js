// ===================== РИСУНКИ: заклинания мифологий (17.12.2026) =====================
// 24 заклинания из 06d-data5 — по два на мифологию. Тот же стиль, что в 41-art2 и 44-art4: знак 48×48, линии;
// fo — тело (цвет краски), f — акцент. На карточке знак становится «наклейкой» (artURL в 43-color).

Object.assign(GLYPH, {
  // Эллада
  sp_hymn: '<path d="M10 8c4 1 5 5 4 11l-1 9h14l-1-9c-1-6 0-10 4-11 4 7 3 20-4 28H14C7 28 6 15 10 8z" class="fo"/><path d="M8 12h24M16 12v16M20 12v16M24 12v16M36 18c3 3 3 9 0 12M41 13c5 5 5 17 0 22"/><circle cx="20" cy="32" r="2.2" class="f"/>',
  sp_olympia: '<path d="M24 3c2 5 9 8 9 15a9 9 0 0 1-18 0c0-4 3-7 4-10 1 2 2 4 4 4 0-3 0-6 1-9z" class="fo"/><path d="M24 12c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z" class="f"/><path d="M13 25h22l-5 7H18z" class="fo"/><path d="M19 32h10l-2 12h-6z" class="fo"/><path d="M20 37h8"/>',
  // Асгард
  sp_rune: '<path d="M13 9l23-4c2 0 3 1 3 3l3 28c0 2-1 3-3 3l-24 4c-2 0-3-1-3-3l-2-28c0-2 1-3 3-3z" class="fo"/><path d="M24 11l3 26M25.5 23l-8 9M25.5 23l9.5 7"/><path d="M7 4l1.6 3.4 3.4 1.6-3.4 1.6L7 14l-1.6-3.4L2 9l3.4-1.6z" class="f"/>',
  sp_valhalla: '<path d="M8 40V26L24 13l16 13v14z" class="fo"/><path d="M4 28L24 11l20 17M24 11l-5-7M24 11l5-7M5 40h38"/><circle cx="15" cy="31" r="4" class="f"/><circle cx="24" cy="31" r="4" class="f"/><circle cx="33" cy="31" r="4" class="f"/>',
  // Египет
  sp_ankh: '<path fill-rule="evenodd" d="M24 3c-6 0-9 5-9 10 0 4 2 7 5 9H9v6h12l-2 16h10l-2-16h12v-6H28c3-2 5-5 5-9 0-5-3-10-9-10zM24 8c3 0 4.5 2.5 4.5 5.5S26.5 19 24 20c-2.5-1-4.5-3.5-4.5-6.5S21 8 24 8z" class="fo"/><path d="M20 22h8v6h-8z" class="f"/>',
  sp_barque: '<path d="M5 30h38c-2 6-8 10-19 10S7 36 5 30z" class="fo"/><path d="M5 30c-2-6-1-12 3-17M43 30c2-6 1-12-3-17M18 30v-5h12v5M4 45c4-2 8 2 12 0s8 2 12 0 8 2 12 0"/><path d="M8 13L3 7h8zM40 13l-3-6h8z" class="f"/><circle cx="24" cy="16" r="7" class="f"/>',
  // Русь
  sp_apple: '<path d="M24 15c-4-3-14-3-15 7-1 9 5 21 11 21 2 0 3-1 4-1s2 1 4 1c6 0 12-12 11-21-1-10-11-10-15-7z" class="fo"/><path d="M24 15c0-4 1-7 3-9M15 22c0-3 2-5 4-6M9 4v8M5 8h8"/><path d="M27 10c3-4 9-5 12-3-3 4-8 5-12 3z" class="f"/>',
  sp_dusk: '<path d="M8 34a16 16 0 0 1 32 0z" class="fo"/><path d="M4 34h40M10 40h28M17 45h14"/><path d="M37 3a9 9 0 1 0 8 13 7 7 0 1 1-8-13z" class="f"/><path d="M9 8l1.6 3.4 3.4 1.6-3.4 1.6L9 18l-1.6-3.4L4 13l3.4-1.6z" class="f"/>',
  // Япония
  sp_cranes: '<path d="M16 27L36 3l-3 24z" class="fo"/><path d="M11 30l13-6 13 6-13 9z" class="fo"/><path d="M11 30L4 14l11 13zM37 30l8-14-12 11z" class="fo"/><path d="M4 14l-2 5M24 24v15M26 27L36 3"/>',
  sp_parade: '<path d="M24 7c10 0 14 8 14 17s-4 17-14 17-14-8-14-17S14 7 24 7z" class="fo"/><path d="M24 2v3M12 15h24M12 33h24M18 26c3 3 9 3 12 0"/><path d="M17 4h14v4H17zM17 40h14v4H17z" class="f"/><circle cx="24" cy="20" r="3.6" class="f"/><path d="M24 28c0 4 1 7 4 7 2 0 2-4 0-7z" class="f"/>',
  // Ацтеки
  sp_knife: '<path d="M43 5c-2 10-10 20-20 25l-5-5C23 15 32 7 43 5z" class="fo"/><path d="M18 25l5 5-12 12c-2 1-5-2-4-4z" class="f"/><path d="M41 7L21 27M10 34l4 4"/>',
  sp_altar: '<path d="M6 44v-6h4v-6h28v6h4v6z" class="fo"/><path d="M14 38h20M20 32v12M28 32v12"/><path d="M24 29c-8-5-11-10-8-14s7-1 8 2c1-3 5-6 8-2s0 9-8 14z" class="f"/><path d="M24 4v5M13 8l3 4M35 8l-3 4"/>',
  // Кельты
  sp_mistletoe: '<path d="M24 44V28M24 28l-9-11M24 28l9-11"/><path d="M15 17c-7-1-10-6-10-12 6 0 10 5 10 12zM33 17c7-1 10-6 10-12-6 0-10 5-10 12zM24 33c-7-1-12 3-13 9 7 1 12-3 13-9z" class="fo"/><circle cx="20" cy="22" r="3" class="f"/><circle cx="28" cy="22" r="3" class="f"/><circle cx="24" cy="18" r="3" class="f"/>',
  sp_beltane: '<path d="M6 40l32-9 2 5-32 9zM42 40l-32-9-2 5 32 9z" class="fo"/><path d="M24 4c4 6 12 11 12 20 0 6-5 9-12 9s-12-3-12-9c0-5 3-8 5-11 1 3 2 5 4 5-1-5 0-10 3-14z" class="f"/><path d="M24 19c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z"/>',
  // Китай
  sp_pendant: '<path d="M24 3v8"/><circle cx="24" cy="11" r="2.6" class="f"/><path fill-rule="evenodd" d="M11 26a13 13 0 1 0 26 0 13 13 0 1 0-26 0zM18 26a6 6 0 1 0 12 0 6 6 0 1 0-12 0z" class="fo"/><path d="M24 39v2M21 41h6l2 5h-10z"/>',
  sp_mandate: '<path d="M13 8h22v32H13z" class="fo"/><path d="M10 8h28M10 40h28M18 13v10M24 13v16M30 13v12M18 8l6-5 6 5"/><path d="M27 30h6v6h-6z" class="f"/><circle cx="8" cy="8" r="2.2" class="f"/><circle cx="40" cy="8" r="2.2" class="f"/><circle cx="8" cy="40" r="2.2" class="f"/><circle cx="40" cy="40" r="2.2" class="f"/>',
  // Месопотамия
  sp_tablet: '<path d="M12 5h24c3 0 5 2 5 5v28c0 3-2 5-5 5H12c-3 0-5-2-5-5V10c0-3 2-5 5-5z" class="fo"/><path d="M12 17h24M12 29h24"/><path d="M12 9l5 2-5 2zM20 9l5 2-5 2zM28 21l5 2-5 2zM14 21l5 2-5 2zM18 33l5 2-5 2zM27 33l5 2-5 2z" class="f"/>',
  sp_ishtar: '<path d="M4 44V12l3-3 3 3 3-3 3 3v8h16v-8l3-3 3 3 3-3 3 3v32H30V31c0-4-3-6-6-6s-6 2-6 6v13z" class="fo"/><path d="M20 44V32c0-3 2-4 4-4s4 1 4 4v12z" class="f"/><circle cx="10" cy="22" r="2.2" class="f"/><circle cx="10" cy="33" r="2.2" class="f"/><circle cx="38" cy="22" r="2.2" class="f"/><circle cx="38" cy="33" r="2.2" class="f"/>',
  // Персия
  sp_lamp: '<path d="M7 30c0-6 8-8 17-8 6 0 10 2 12 4l7-6c1-1 2 0 1 1l-8 11c-2 3-6 4-12 4-9 0-17-1-17-6z" class="fo"/><path d="M16 22c0-4 3-6 8-6s8 2 8 6M7 30c-4-1-5-5-3-7s5-1 6 2M18 36l-2 6h16l-2-6"/><circle cx="24" cy="13" r="2.4" class="f"/><path d="M42 4l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" class="f"/>',
  sp_jamshid: '<circle cx="24" cy="15" r="8" class="f"/><path d="M24 2v3M13 5l2 3M35 5l-2 3M8 13h3M40 13h-3"/><path d="M6 22h36c0 9-8 15-18 15S6 31 6 22z" class="fo"/><path d="M18 37l-3 7h18l-3-7"/><circle cx="16" cy="28" r="1.8" class="f"/><circle cx="24" cy="30" r="1.8" class="f"/><circle cx="32" cy="28" r="1.8" class="f"/>',
  // Индия
  sp_samsara: '<path fill-rule="evenodd" d="M6 24a18 18 0 1 0 36 0 18 18 0 1 0-36 0zM11 24a13 13 0 1 0 26 0 13 13 0 1 0-26 0z" class="fo"/><path d="M24 11v26M11 24h26M14.8 14.8l18.4 18.4M33.2 14.8L14.8 33.2"/><circle cx="24" cy="24" r="4.5" class="f"/>',
  sp_shiva: '<path d="M24 5l4 5 6-2.3 1 6.3 6.3 1-2.3 6 5 4-5 4 2.3 6-6.3 1-1 6.3-6-2.3-4 5-4-5-6 2.3-1-6.3-6.3-1 2.3-6-5-4 5-4-2.3-6 6.3-1 1-6.3 6 2.3z" class="fo"/><circle cx="24" cy="25" r="12" class="f"/><path d="M24 40V17M18 18c0 6 2 9 6 9s6-3 6-9M24 13l-2 4h4z"/>',
  // Полинезия
  sp_conch: '<path d="M4 26l7-8 5 3 5-8 6 5 6-6 6 6c4 5 6 10 5 16-7 7-19 11-29 9C9 41 4 34 4 26z" class="fo"/><path d="M30 18c6 2 10 8 11 14-4 5-11 8-17 8 4-6 6-14 6-22z" class="f"/><path d="M9 27c2-4 7-4 8 0s-3 6-5 4"/>',
  sp_wave: '<path d="M4 42c2-14 8-26 20-31 10-4 19 0 20 7 1 5-3 8-7 7-3-1-4-4-2-7-5-1-10 2-12 7-3 7-2 13 2 17z" class="fo"/><path d="M26 12c2-2 6-2 8 0M31 18c-5 0-9 4-10 10"/><path d="M40 14c2-3 1-6-2-7 0 3-1 5-3 6z" class="f"/><circle cx="42" cy="34" r="2" class="f"/><circle cx="36" cy="40" r="1.6" class="f"/>',
});

// короткие имена для маленькой карточки (полные — в подробностях); у всех карт — разные
Object.assign(SHORT_NAME, {
  sp_olympia: 'Факел', sp_rune: 'Руна', sp_valhalla: 'Вальхалла', sp_barque: 'Вечность', sp_apple: 'Яблоко',
  sp_dusk: 'Заря', sp_cranes: 'Оригами', sp_parade: 'Шествие', sp_knife: 'Нож', sp_altar: 'Алтарь',
  sp_pendant: 'Подвеска', sp_mandate: 'Мандат', sp_tablet: 'Табличка', sp_ishtar: 'Ворота', sp_lamp: 'Лампа',
  sp_jamshid: 'Джамшид', sp_samsara: 'Круг', sp_shiva: 'Танец', sp_conch: 'Раковина', sp_wave: 'Цунами',
});

// краски: яблоко — красное с зелёным листом, обсидиан — чёрное с красным, омела — зелень с белыми ягодами, раковина
Object.assign(PAL, {
  apple: ['#D8342B', '#FF9A7A', '#4E9A3A'], obsidian: ['#34303F', '#8E88A6', '#D9342B'],
  mistle: ['#4E9A3A', '#C8E89A', '#F4F1E4'], shell: ['#E8967A', '#FFE0CC', '#B8306A'],
});
Object.assign(PAL_ID, {
  sp_hymn: 'gold', sp_olympia: 'fire', sp_rune: 'bone', sp_valhalla: 'wolf', sp_ankh: 'teal', sp_barque: 'storm',
  sp_apple: 'apple', sp_dusk: 'maize', sp_cranes: 'azure', sp_parade: 'red', sp_knife: 'obsidian', sp_altar: 'obsidian',
  sp_mistletoe: 'mistle', sp_beltane: 'brown', sp_pendant: 'jade', sp_mandate: 'sun', sp_tablet: 'clay', sp_ishtar: 'azure',
  sp_lamp: 'bronze', sp_jamshid: 'royal', sp_samsara: 'saffron', sp_shiva: 'fire', sp_conch: 'shell', sp_wave: 'water',
});
