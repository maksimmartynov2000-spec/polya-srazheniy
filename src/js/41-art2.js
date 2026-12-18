// ===================== РИСУНКИ: новые фракции, нейтральные, заклинания, герои =====================
// Тот же стиль, что в 40-art: медальон 48×48, линии цвета слоновой кости; f — заливка, fo — полупрозрачная.

Object.assign(GLYPH, {
  // карты «ещё раз» и замены (15.12.2026)
  ne_dawn: '<path d="M16 34V20a8 8 0 0 1 16 0v14z" class="fo"/><path d="M12 34h24M24 34v4M24 8v4M8 22H4M44 22h-4M11 11l3 3M37 11l-3 3"/><circle cx="24" cy="40" r="2" class="f"/>',
  // Нежить
  // Ковен
  // нейтральные
  ne_egg: '<path d="M24 6c8 0 14 12 14 22a14 14 0 0 1-28 0C10 18 16 6 24 6z" class="fo"/><path d="M13 25l5 3 4-4 5 4 4-3 5 2"/>',
  ne_golem: '<path d="M16 6h16v13H16zM11 19h26v15H11zM13 34h9v9h-9zM26 34h9v9h-9z" class="fo"/><path d="M20 12h2M26 12h2M16 26h16"/>',
  ne_carto: '<path d="M7 10l11-4 12 4 11-4v32l-11 4-12-4-11 4z" class="fo"/><path d="M18 6v32M30 10v32M11 31c4-4 8 2 12-4s8-4 12-10"/><path d="M32 12l4 4M36 12l-4 4"/>',
  ne_alch: '<path d="M19 5h10M21 5v13L10 38c-1 3 1 4 4 4h20c3 0 5-1 4-4L27 18V5"/><path d="M14 31h20l4 7c1 3-1 4-4 4H14c-3 0-5-1-4-4z" class="fo"/><circle cx="22" cy="25" r="1.6" class="f"/><circle cx="27" cy="21" r="1.2" class="f"/>',
  ne_kraken: '<path d="M13 21a11 11 0 0 1 22 0v4H13z" class="fo"/><circle cx="19" cy="19" r="1.7" class="f"/><circle cx="29" cy="19" r="1.7" class="f"/><path d="M14 25c-2 6-8 8-10 14M20 25c0 8-4 12-4 18M28 25c0 8 4 12 4 18M34 25c2 6 8 8 10 14"/>',
  // прибавка к старым фракциям
  no_dwarf: '<path d="M7 23h27c0 4 4 6 8 6v2H30l-2 6h6v4H14v-4h6l-2-6c-6 0-11-4-11-8z" class="fo"/><path d="M27 4l9 9M24 15l7-7"/>',
  // призванные
  // заклинания
  sp_coin: '<path d="M8 20h32v20H8z" class="fo"/><path d="M8 20c0-8 6-12 16-12s16 4 16 12M8 28h32M21 25h6v7h-6z"/>',
  sp_wind: '<path d="M6 15h24a6 6 0 1 0-6-6M6 25h32a6 6 0 1 1-6 6M6 35h16"/><path d="M30 41l6-4 6 4" />',
  sp_plan: '<path d="M8 8h32v32H8z" class="fo"/><path d="M14 34l10-20 10 20M18 27h12M24 14v-5"/>',
  sp_bless: '<path d="M24 3l4 15 15 6-15 6-4 15-4-15-15-6 15-6z" class="fo"/>',
  sp_omen: '<path d="M5 34c8-12 30-12 38 0-8 7-30 7-38 0z" class="fo"/><circle cx="24" cy="32" r="4.5" class="f"/><path d="M24 4v10M11 10l5 7M37 10l-5 7"/>',
  sp_feast: '<path d="M11 7h26c0 13-6 19-13 19S11 20 11 7z" class="fo"/><path d="M24 26v12M15 41h18M13 13h22"/>',
  sp_relic: '<path d="M11 19h26v22H11z" class="fo"/><path d="M9 19l4-9h22l4 9M24 24l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/>',
  sp_venom: '<path d="M24 5c6 10 12 16 12 24a12 12 0 0 1-24 0c0-8 6-14 12-24z" class="fo"/><path d="M17 31c2 4 4 4 7 0s5-4 7 0"/>',
  sp_horn: '<path d="M5 13c11 0 21 6 27 16l9-4-2 15c-6 2-13 0-15-4l6-4C24 22 16 18 5 18z" class="fo"/><path d="M13 15v4M19 17v5"/>',
  // герои
  h_amaterasu: '<path d="M10 23c0-10 6-17 14-17s14 7 14 17c0 5-2 8-5 9v8H15v-8c-3-1-5-4-5-9z" class="fo"/><circle cx="18" cy="23" r="3.5" class="f"/><circle cx="30" cy="23" r="3.5" class="f"/><path d="M24 28l-2 4h4zM20 35v5M24 35v5M28 35v5"/>',
  h_susanoo: '<path d="M6 36c6-8 12-8 16-2s10 6 18-2"/><path d="M35 4l5 4-17 22-5-4z" class="fo"/><path d="M18 26l-5 5M12 30l5 5"/>',
  h_izanami: '<path d="M24 6c-9 0-14 8-14 18v18h28V24c0-10-5-18-14-18z" class="fo"/><path d="M17 24h4M27 24h4M20 32c3 2 5 2 8 0M10 42h28M24 6v6"/>',
  h_tonatiuh: '<path d="M24 42C12 34 7 27 7 20c0-5 4-9 9-9 4 0 6 2 8 5 2-3 4-5 8-5 5 0 9 4 9 9 0 7-5 14-17 22z" class="fo"/><path d="M38 4L22 26M35 2l6 6"/><path d="M22 26l-3 5 5-3z" class="f"/>',
  h_tlaloc: '<path d="M14 28c-5 0-8-3-8-7s4-7 8-6c1-5 5-8 10-8 6 0 10 4 10 9 4 0 7 3 7 6s-3 6-7 6z" class="fo"/><path d="M14 34l-2 6M22 34l-2 6M30 34l-2 6M38 34l-2 6"/>',
  h_xochiquetzal: '<circle cx="24" cy="11" r="6" class="fo"/><circle cx="34" cy="18" r="6" class="fo"/><circle cx="30" cy="30" r="6" class="fo"/><circle cx="18" cy="30" r="6" class="fo"/><circle cx="14" cy="18" r="6" class="fo"/><circle cx="24" cy="22" r="4" class="f"/><path d="M24 36v9"/>',
  h_hermes: '<path d="M8 18h32l-4-8H12z" class="fo"/><path d="M8 18c0 3 2 4 4 4s4-1 4-4c0 3 2 4 4 4s4-1 4-4c0 3 2 4 4 4s4-1 4-4c0 3 2 4 4 4s4-1 4-4M12 22v20M36 22v20M8 42h32M16 34h16"/><circle cx="20" cy="30" r="2" class="f"/><circle cx="28" cy="30" r="2" class="f"/>',
  h_freya: '<path d="M24 8c6 8 10 14 10 20a10 10 0 0 1-20 0c0-6 4-12 10-20z" class="fo"/><path d="M7 10c4 4 9 6 9 6M41 10c-4 4-9 6-9 6M20 30a4 4 0 0 0 4 4"/>',
  h_thoth: '<path d="M6 14c6-2 12-2 18 2 6-4 12-4 18-2v24c-6-2-12-2-18 2-6-4-12-4-18-2z" class="fo"/><path d="M24 16v24M10 21h9M10 26h9M29 26h9M29 31h7"/><path d="M42 3c-7 4-11 10-13 18 5-2 9-8 13-18z" class="f"/>',
  h_sadko: '<ellipse cx="19" cy="31" rx="10" ry="8" transform="rotate(-45 19 31)" class="fo"/><path d="M25 25L38 12M35 7l6 6M14 36l12-12"/><circle cx="18" cy="32" r="2.6" class="f"/>',
  // фракции
  t_jp: '<path d="M10 23c0-10 6-17 14-17s14 7 14 17c0 5-2 8-5 9v8H15v-8c-3-1-5-4-5-9z" class="fo"/><circle cx="18" cy="23" r="3.5" class="f"/><circle cx="30" cy="23" r="3.5" class="f"/><path d="M24 28l-2 4h4zM20 35v5M24 35v5M28 35v5"/>',
  t_az: '<path d="M8 20h32c0 12-6 20-16 20S8 32 8 20z" class="fo"/><path d="M6 20h36M14 39l-2 5M34 39l2 5"/><circle cx="18" cy="13" r="3"/><circle cx="27" cy="9" r="2"/><circle cx="32" cy="15" r="1.6" class="f"/>',
  t_ne: '<path d="M9 9l25 25M39 9L14 34M30 38l8-8M10 30l8 8M34 34l6 6M14 34l-6 6"/><circle cx="24" cy="21" r="4" class="fo"/>',
  t_sp: '<path d="M12 10h22a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H14"/><path d="M12 10a4 4 0 0 0-4 4v2h8v-2a4 4 0 0 0-4-4zM14 42a4 4 0 0 1-4-4v-2h8v2"/><path d="M20 18h12M20 24h12M20 30h8"/>',
  // значки свойств и эффектов новых механик
  k_merge: '<path d="M10 8l10 12v20M38 8L28 20v20"/><path d="M20 20h8v6h-8z" class="fo"/>',
  i_bank: '<path d="M8 20h32v20H8z" class="fo"/><path d="M8 20c0-8 6-12 16-12s16 4 16 12M8 28h32M21 25h6v7h-6z"/>',
  i_cheap: '<path d="M6 24L22 8h18v18L24 42z" class="fo"/><circle cx="33" cy="15" r="3"/>',
});


