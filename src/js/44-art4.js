// ===================== РИСУНКИ: Оборотни, Пираты, новые свойства, реликвии (17.12.2026) =====================
// Тот же стиль, что в 40-art, 41-art2, 42-art3: знак 48×48, линии; f — заливка (акцент), fo — тело.
// На карточке знак становится «наклейкой» (artURL в 43-color): белая кайма, тело цветом краски, тёмный контур.

Object.assign(GLYPH, {
  // Оборотни: Перевоплощение

  // Пираты: Прилив
  po_crab: '<path d="M10 30c0-6 6-10 14-10s14 4 14 10-6 8-14 8-14-2-14-8z" class="fo"/><path d="M12 14c-5-1-7-6-4-10l3 4 3-3c2 4 1 8-2 9zM36 14c5-1 7-6 4-10l-3 4-3-3c-2 4-1 8 2 9z" class="fo"/><path d="M14 22l-2-8M34 22l2-8M20 21v-5M28 21v-5M10 31l-6 2M11 35l-5 5M38 31l6 2M37 35l5 5M19 31c3 2 7 2 10 0"/><circle cx="20" cy="15" r="2" class="f"/><circle cx="28" cy="15" r="2" class="f"/>',
  po_mako: '<path d="M6 26c8-8 22-10 33-5l6 5-6 4c-11 5-25 3-33-4z" class="fo"/><path d="M8 26L2 17c2 4 3 6 6 9-3 3-4 5-6 9z" class="fo"/><path d="M20 19l4-10 6 11" class="fo"/><path d="M24 31l-3 6 7-4M30 22v7M33 22v7M38 28h4"/><circle cx="37" cy="24" r="1.6" class="f"/>',
  po_honu: '<path d="M16 18c-6-5-11-5-13-2 3 4 7 6 13 6zM32 18c6-5 11-5 13-2-3 4-7 6-13 6z" class="fo"/><path d="M20 10c0-4 2-6 4-6s4 2 4 6" class="fo"/><ellipse cx="24" cy="25" rx="10" ry="13" class="fo"/><path d="M17 35l-6 5M31 35l6 5M24 38v4M24 18l5 4v6l-5 4-5-4v-6zM24 13v5M24 32v6M14 21l5 1M34 21l-5 1M14 30l5-2M34 30l-5-2"/><path d="M24 20l3 3v4l-3 3-3-3v-4z" class="f"/>',
  po_mano: '<path d="M20 9l4-7 4 7" class="fo"/><path d="M4 22c4-9 12-14 20-14s16 5 20 14c-2 11-10 18-20 18S6 33 4 22z" class="fo"/><path d="M11 25c5-4 21-4 26 0-4 9-22 9-26 0z" class="f"/><path d="M12 25l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3M15 31l3-2 3 2 3-2 3 2 3-2 3 2M5 26l3 2M43 26l-3 2"/><circle cx="12" cy="17" r="1.8" class="f"/><circle cx="36" cy="17" r="1.8" class="f"/>',
  po_whale: '<path d="M4 30c0-8 7-13 17-13 9 0 15 5 18 11l4-6 3 1-3 8 4 5-4 1-5-4c-4 6-11 8-19 8C10 41 4 37 4 30z" class="fo"/><path d="M8 33c6 3 14 3 20 1M11 37h12M17 17c-1-4 0-7 2-9M17 17c-3-3-6-4-9-3M17 17c3-3 6-4 9-3"/><circle cx="12" cy="27" r="1.6" class="f"/>',
  tk_wave: '<path d="M4 40c0-16 10-30 26-30 8 0 13 6 11 13-2 5-9 5-11 0 4 1 6-2 5-5-1-2-4-3-6-2-10 2-16 12-16 24z" class="fo"/><path d="M4 44h40M16 40c0-8 3-14 8-16"/><circle cx="38" cy="36" r="2" class="f"/><circle cx="32" cy="38" r="1.4" class="f"/>',

  // прежние фракции: новые существа
  no_frost: '<path d="M11 24c0-11 6-17 13-17s13 6 13 17z" class="fo"/><path d="M11 24l3 15 3-9 3 13 4-13 4 13 3-13 3 9 3-15z" class="fo"/><path d="M14 9l-4-6M34 9l4-6M15 16l6 2M33 16l-6 2M24 7V2M24 19v4M20 27h8"/><circle cx="18" cy="20" r="1.8" class="f"/><circle cx="30" cy="20" r="1.8" class="f"/>',
  eg_scorpion: '<ellipse cx="24" cy="28" rx="6" ry="8" class="fo"/><path d="M20 21c-4-2-6-6-6-11M28 21c4-2 6-6 6-11M14 10l-4-3M14 10l1-5M34 10l4-3M34 10l-1-5M18 26l-7-2M18 30l-7 2M18 33l-6 5M30 26l7-2M30 30l7 2M30 33l6 5M24 36c0 6 4 9 9 8s6-7 2-10"/><path d="M35 34l-4-4 5 0z" class="f"/>',
  jp_tsuchigumo: '<ellipse cx="24" cy="31" rx="9" ry="10" class="fo"/><circle cx="24" cy="17" r="6" class="fo"/><path d="M19 15l-8-6-5 3M18 18l-10-2-4 6M17 22l-9 2-4 7M17 26l-8 6-2 8M29 15l8-6 5 3M30 18l10-2 4 6M31 22l9 2 4 7M31 26l8 6 2 8M20 30l8 6M28 30l-8 6"/><circle cx="21.5" cy="16" r="1.4" class="f"/><circle cx="26.5" cy="16" r="1.4" class="f"/>',
  ne_bog: '<path d="M8 42c-3-5-1-11 3-13-1-6 4-12 10-12 3-4 9-5 12-1 6 1 8 7 6 11 4 3 5 9 1 13l-1 2H9z" class="fo"/><path d="M14 42v3M30 42v3M21 32c2 2 6 2 8 0M40 16V4M40 8l3-3M44 16V9"/><circle cx="20" cy="26" r="2" class="f"/><circle cx="30" cy="26" r="2" class="f"/><circle cx="8" cy="18" r="2"/>',
  ne_thief: '<path d="M8 44c0-20 6-33 16-33s16 13 16 33zM16 30c0-6 3-10 8-10s8 4 8 10-3 9-8 9-8-3-8-9z" class="fo" fill-rule="evenodd"/><path d="M13 24c4-2 18-2 22 0v6c-4 2-18 2-22 0zM17 26h5v3h-5zM26 26h5v3h-5z" class="f" fill-rule="evenodd"/><path d="M21 35h6M18 11c2-6 10-6 12 0"/>',
  ne_spring: '<path d="M20 22c0 8-2 12-4 16h16c-2-4-4-8-4-16z" class="fo"/><circle cx="24" cy="14" r="7" class="fo"/><path d="M21 14h1M26 14h1M22 18c1 1 3 1 4 0M20 25c-6-2-11 2-12 9M28 25c6-2 11 2 12 9M4 42c4-3 8 3 12 0s8 3 12 0 8 3 12 0 4 1 4 1"/><circle cx="8" cy="36" r="2" class="f"/><circle cx="40" cy="36" r="2" class="f"/>',
  ne_briar: '<path d="M24 14c8 0 14 3 16 9l3 17h-5l-3-11-1 15h-7l-3-9-3 9h-7l-1-15-3 11H5l3-17c2-6 8-9 16-9z" class="fo"/><path d="M18 14c0-5 3-9 6-9s6 4 6 9z" class="fo"/><path d="M10 19l-5-4M7 29l-5-1M38 19l5-4M41 29l5-1M17 7l-4-3M31 7l4-3M24 5V1M16 24l4 3M32 24l-4 3M24 22v8"/><circle cx="21.5" cy="10" r="1.4" class="f"/><circle cx="26.5" cy="10" r="1.4" class="f"/>',

  // герои
  h_vishnu: '<path d="M11 7l7 8h12l7-8 2 15c0 8-6 14-15 18-9-4-15-10-15-18z" class="fo"/><circle cx="19" cy="23" r="2" class="f"/><circle cx="29" cy="23" r="2" class="f"/><path d="M21 31h6l-3 4z" class="f"/>',
  h_durga: '<circle cx="24" cy="24" r="11" class="fo"/><circle cx="24" cy="24" r="6"/><path d="M24 13V5M24 35v8M13 24H5M35 24h8M16 16l-5-5M32 32l5 5M32 16l5-5M16 32l-5 5"/>',
  h_maui: '<path d="M30 4v26c0 8-6 12-12 11s-8-8-4-12l5 4 0-6"/><path d="M27 4h6v4h-6z" class="f"/><circle cx="11" cy="11" r="5" class="fo"/><path d="M11 2v2M3 11h2M5 5l1.5 1.5M17 5l-1.5 1.5"/>',
  h_pele: '<path d="M8 23l26-9 4 12-26 9z" class="fo"/><circle cx="17" cy="34" r="7" class="fo"/><circle cx="17" cy="34" r="2" class="f"/><path d="M38 20l5-2M8 43h20M40 8c2-2 4-2 6 0"/><circle cx="43" cy="12" r="1.8" class="f"/>',

  // фракции
  t_in: '<path d="M31 5a17 17 0 1 0 12 27A19 19 0 0 1 31 5z" class="fo"/><path d="M11 15l6 19M18 11l6 21M25 9l5 19"/>',
  t_po: '<circle cx="24" cy="9" r="4"/><path d="M24 13v29M16 20h16M8 30c2 8 8 12 16 12s14-4 16-12M8 30l-3 4M8 30l4 1M40 30l3 4M40 30l-4 1"/>',

  // свойства боя (значки на карточке) и новые механики
  k_thorns: '<circle cx="24" cy="24" r="8" class="fo"/><path d="M20.9 14.5L24 4L27.1 14.5zM28.5 15.1L38.1 9.9L32.9 19.5zM33.5 20.9L44 24L33.5 27.1zM32.9 28.5L38.1 38.1L28.5 32.9zM27.1 33.5L24 44L20.9 33.5zM19.5 32.9L9.9 38.1L15.1 28.5zM14.5 27.1L4 24L14.5 20.9zM15.1 19.5L9.9 9.9L19.5 15.1z" class="f"/>',
  k_split: '<circle cx="24" cy="10" r="6" class="fo"/><path d="M21 16l-7 12M27 16l7 12"/><circle cx="12" cy="35" r="7" class="fo"/><circle cx="36" cy="35" r="7" class="fo"/>',
  k_stealth: '<path d="M5 20c8 9 30 9 38 0"/><path d="M11 26l-4 5M19 29l-2 6M29 29l2 6M37 26l4 5"/>',
  k_regen: '<path d="M24 41C10 32 5 24 5 16a9 9 0 0 1 19-3 9 9 0 0 1 19 3c0 8-5 16-19 25z" class="fo"/><path d="M24 17v14M17 24h14"/>',
  k_morph: '<path d="M24 24a2 2 0 0 1 4 0 5 5 0 0 1-10 0 7 7 0 0 1 14 0 10 10 0 0 1-20 0V21"/><path d="M7 22l5-8 5 8z" class="f"/>',
  i_tide: '<path d="M4 16c4-4 8 4 12 0s8 4 12 0 8 4 12 0M4 26c4-4 8 4 12 0s8 4 12 0 8 4 12 0M4 36c4-4 8 4 12 0s8 4 12 0 8 4 12 0"/>',
  // заклинание на выбранное существо (правила версии 8)
  i_target: '<circle cx="24" cy="24" r="15"/><circle cx="24" cy="24" r="6" class="f"/><path d="M24 2v10M24 36v10M2 24h10M36 24h10"/>',
  i_relic: '<circle cx="24" cy="6" r="3.5"/><circle cx="24" cy="27" r="16" class="fo"/><path d="M24 16l3.1 6.6 7.2.9-5.3 5 1.4 7.1-6.4-3.5-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z" class="f"/>',

  // реликвии
  rl_sword: '<path d="M24 3l4 6v21h-8V9z" class="fo"/><path d="M14 30h20M24 30v9M24 12v15"/><circle cx="24" cy="42" r="3" class="f"/>',
  rl_shield: '<circle cx="24" cy="24" r="18" class="fo"/><circle cx="24" cy="24" r="12"/><circle cx="24" cy="24" r="4.5" class="f"/><circle cx="24" cy="9" r="1.4" class="f"/><circle cx="24" cy="39" r="1.4" class="f"/><circle cx="9" cy="24" r="1.4" class="f"/><circle cx="39" cy="24" r="1.4" class="f"/>',
  rl_cloak: '<path d="M24 5c-7 0-11 6-11 13L7 43h34l-6-25c0-7-4-13-11-13z" class="fo"/><path d="M18 19c0-5 3-8 6-8s6 3 6 8-3 7-6 7-6-2-6-7z" class="f"/><path d="M18 30l-3 13M30 30l3 13M24 30v13"/>',
  rl_crown: '<ellipse cx="24" cy="27" rx="17" ry="8"/><path d="M8 24c8 4 24 4 32 0M8 30c8-4 24-4 32 0"/><path d="M10 21l-3-6 6 3zM18 19l-1-7 4 5zM30 19l1-7-4 5zM38 21l3-6-6 3zM14 35l-2 6 5-4zM34 35l2 6-5-4zM24 36v6" class="f"/>',
  rl_dagger: '<path d="M24 3v9M16 12h16"/><path d="M20 12h8v17l-4 7-4-7z" class="fo"/><path d="M24 15v13"/><path d="M24 38c2 3 3 4 3 5a3 3 0 0 1-6 0c0-1 1-2 3-5z" class="f"/>',
  rl_wings: '<path d="M14 32c0-9 4-15 10-15s10 6 10 15z" class="fo"/><path d="M12 32h24M24 17v15"/><path d="M14 28c-5-2-9-7-11-14 4 0 7 2 9 4 0-3 0-5 2-7 2 5 2 11 0 17zM34 28c5-2 9-7 11-14-4 0-7 2-9 4 0-3 0-5-2-7-2 5-2 11 0 17z" class="f"/>',
  rl_aegis: '<path d="M10 4c1 8 6 13 14 13s13-5 14-13"/><path d="M24 17c7 0 12 5 12 12 0 8-6 13-12 16-6-3-12-8-12-16 0-7 5-12 12-12z" class="fo"/><path d="M24 22l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" class="f"/>',
  rl_water: '<path d="M20 4h8v8c7 2 11 8 11 15 0 9-7 16-15 16S9 36 9 27c0-7 4-13 11-15z" class="fo"/><path d="M18 4h12M11 28c4-3 8 3 13 0s9 3 13 0"/><path d="M24 31c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" class="f"/>',
  rl_feather: '<path d="M38 5c-11 2-19 10-23 22-1 5 0 9 2 11 11-5 19-15 21-33z" class="fo"/><path d="M9 44C17 32 26 19 38 5M22 26l6 1M19 32l6 1M26 19l5 1"/><path d="M38 5c2 3 4 4 6 4-1 3-3 5-6 5 1-3 1-6 0-9z" class="f"/>',
  rl_mirror: '<circle cx="24" cy="18" r="13" class="fo"/><path d="M24 31v13M19 44h10M17 13l4-4M17 20l9-9"/><circle cx="24" cy="18" r="9"/><circle cx="24" cy="38" r="1.6" class="f"/>',
  rl_bones: '<path d="M11 16a4.5 4.5 0 1 1 5-5l21 21a4.5 4.5 0 1 1 5 6 4.5 4.5 0 1 1-6 5L15 22a4.5 4.5 0 1 1-4-6z" class="fo"/><path d="M21 21l6 6"/><circle cx="24" cy="24" r="3.4" class="f"/>',
  rl_horn: '<path d="M5 5c1 14 9 25 27 27V18C20 18 10 15 5 5z" class="fo"/><ellipse cx="32" cy="25" rx="3.5" ry="7"/><path d="M13 21l5-7M20 25l4-8"/><circle cx="39" cy="19" r="3.2" class="f"/><circle cx="42" cy="28" r="3.2" class="f"/><circle cx="38" cy="37" r="3.2" class="f"/>',
  rl_banner: '<path d="M12 4v40"/><path d="M12 7h28l-7 9 7 9H12z" class="fo"/><path d="M23 11l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z" class="f"/><circle cx="12" cy="4" r="2.5" class="f"/>',
  rl_ring: '<circle cx="24" cy="31" r="12"/><circle cx="24" cy="31" r="8" class="fo"/><path d="M17 13l7-9 7 9-7 7z" class="f"/><path d="M17 13h14"/>',
  // реликвии правил версии 11 (19.12.2026)
  rl_fang: '<path d="M8 8c5 4 11 6 16 6s11-2 16-6c0 10-4 17-9 21l-3 13-4-10-4 10-3-13C12 25 8 18 8 8z" class="fo"/><path d="M17 20l3 9M31 20l-3 9"/><path d="M24 36c2 3 3 4 3 5a3 3 0 0 1-6 0c0-1 1-2 3-5z" class="f"/>',
  rl_thief: '<path d="M14 44V22l-4-8 5-2 4 8V8a3 3 0 0 1 6 0v11-14a3 3 0 0 1 6 0v14-10a3 3 0 0 1 6 0v12-6a3 3 0 0 1 5 2v15c0 9-5 14-12 14h-6c-3 0-6-1-6-4z" class="fo"/><path d="M19 33h14"/><circle cx="26" cy="27" r="2.6" class="f"/>',
  rl_loot: '<path d="M16 12h16l-3 6c7 3 11 9 11 15 0 7-7 11-16 11S8 40 8 33c0-6 4-12 11-15z" class="fo"/><path d="M15 12c2-5 4-7 9-7s7 2 9 7M19 18h10"/><path d="M24 24v14M20 27c0-2 2-3 4-3s4 1 4 3-2 3-4 3-4 1-4 3 2 3 4 3 4-1 4-3" class="f"/>',
  rl_totem: '<path d="M16 4h16v12H16zM14 16h20v13H14zM16 29h16v15H16z" class="fo"/><path d="M8 20h6M34 20h6M20 9h2M26 9h2M19 22h3M26 22h3M20 35h8"/><circle cx="24" cy="40" r="1.8" class="f"/><path d="M20 26h8" class="f"/>',
  rl_skull: '<path d="M24 4c-10 0-16 7-16 16 0 6 3 10 7 12v8h18v-8c4-2 7-6 7-12 0-9-6-16-16-16z" class="fo"/><circle cx="17" cy="21" r="4" class="f"/><circle cx="31" cy="21" r="4" class="f"/><path d="M24 26l-2 5h4zM20 36v4M24 36v4M28 36v4"/>',
  rl_lantern: '<path d="M18 4h12M24 4v5M15 13h18l2 4v20l-2 4H15l-2-4V17z" class="fo"/><path d="M15 13l3-4h12l3 4M13 41h22"/><path d="M24 19c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z" class="f"/>',
  rl_tower: '<path d="M10 5h28v24c0 8-6 13-14 15-8-2-14-7-14-15z" class="fo"/><path d="M10 13h28M24 5v39M10 21h28"/><path d="M16 5v8M32 5v8" class="f"/><circle cx="24" cy="30" r="4" class="f"/>',
  rl_crownw: '<path d="M6 16l9 8 9-14 9 14 9-8-4 22H10z" class="fo"/><path d="M10 38h28v5H10z" class="f"/><circle cx="6" cy="15" r="2.6" class="f"/><circle cx="24" cy="9" r="2.6" class="f"/><circle cx="42" cy="15" r="2.6" class="f"/><path d="M17 31l7-5 7 5"/>',
});


// краски: Оборотни — шафран на малиновом, Пираты — лагуна на лаймовом
Object.assign(PAL, {
  saffron: ['#E8862A', '#FFD48A', '#2F6FB8'], lagoon: ['#1E96B4', '#A6E8F0', '#F2734A'], spartan: ['#B86E2E', '#E9A866', '#C0392B'],
  spotted: ['#C9862E', '#F6D9A0', '#3B2412'], maize: ['#C0392B', '#F6A07A', '#F2C84A'], crane: ['#8C98A8', '#FFFFFF', '#D9342B'],
  azure: ['#3A6FD0', '#B8D0FF', '#F2C84A'], frigate: ['#2E3550', '#7484B8', '#D9342B'], moon: ['#D9A82A', '#FFF0B0', '#2E3550'],
  clayface: ['#B9774A', '#E9B88A', '#2A1B10'], herb: ['#2F5FA8', '#A9C4F0', '#4E9A4A'], thief: ['#5E4A80', '#C8B8E8', '#1E1A24'],
});
Object.assign(TRIBE_PAL, { in: 'saffron', po: 'lagoon' });
Object.assign(PAL_ID, {
});
