// ===================== РИСУНКИ: Маги, Гномы, Гильдия, Драконы (15.12.2026) =====================
// Тот же стиль, что в 40-art и 41-art2: медальон 48×48, линии цвета слоновой кости; f — заливка, fo — полупрозрачная.

Object.assign(GLYPH, {
  // Маги
  ce_sprite: '<ellipse cx="14" cy="18" rx="9" ry="5" transform="rotate(-30 14 18)" class="fo"/><ellipse cx="34" cy="18" rx="9" ry="5" transform="rotate(30 34 18)" class="fo"/><circle cx="24" cy="15" r="4" class="f"/><path d="M24 19v14M24 24l-6 4M24 24l6 4M24 33l-4 9M24 33l4 9"/>',
  ce_novice: '<path d="M14 42l4-22h12l4 22z" class="fo"/><circle cx="24" cy="14" r="6"/><path d="M36 8v34M33 8c0-3 6-3 6 0M30 26l6-2"/><path d="M36 4l1.5 3 3 .5-2 2 .5 3-3-1.5-3 1.5.5-3-2-2 3-.5z" class="f"/>',
  ce_hound: '<path d="M8 22l6-10 6 6h12l6-4 2 12-6 6v10H16V32l-8-4z" class="fo"/><circle cx="20" cy="24" r="1.6" class="f"/><path d="M8 28h6M30 22l4 2"/>',
  ce_bard: '<path d="M14 6c12 0 22 10 22 22v14H18c4-6 4-12 0-18-2-3-4-10-4-18z" class="fo"/><path d="M19 12l2 28M23 14l2 26M27 17l2 23M31 21l2 19"/>',
  ce_selkie: '<path d="M6 34c4-12 14-18 26-16 6 1 10 5 10 10-4 0-6 2-8 4-6 4-18 6-28 2z" class="fo"/><circle cx="34" cy="24" r="1.6" class="f"/><path d="M4 42c4-2 8 2 12 0s8 2 12 0 8 2 12 0M10 30l-4-6"/>',
  ce_shoemaker: '<path d="M8 30h18l4-10h6v14c0 4-2 6-6 6H8z" class="fo"/><path d="M14 18c0-6 4-10 10-10l6 6-6 2M20 30v-6M8 36h28"/><circle cx="36" cy="10" r="3" class="f"/>',
  ce_mourner: '<path d="M14 42c0-16 2-30 10-30s10 14 10 30z" class="fo"/><circle cx="24" cy="12" r="5"/><path d="M18 8c-6 4-8 14-6 22M30 8c6 4 8 14 6 22M22 16l-1 3M26 16l1 3"/>',
  ce_kelpie: '<path d="M10 40c2-12 6-20 14-24l4-10 4 8c4 2 6 6 6 10l-6 2-4-4-4 8 2 10z" class="fo"/><circle cx="30" cy="14" r="1.6" class="f"/><path d="M4 44c4-2 8 2 12 0s8 2 12 0 8 2 12 0M22 18c-4 0-8 4-8 8"/>',
  ce_runes: '<path d="M12 42V12c0-4 4-6 12-6s12 2 12 6v30z" class="fo"/><path d="M20 14v12l6-6M28 26v-12l-4 4M18 32l6 6 6-6M8 42h32"/>',
  ce_hillgiant: '<path d="M2 42c6-14 14-20 22-20s16 6 22 20z" class="fo"/><circle cx="24" cy="16" r="7"/><path d="M16 26l-6 8M32 26l6 8M21 15h1M26 15h1M21 19h6"/>',
  ce_crow: '<path d="M6 26c6-8 14-12 22-10l8-6 6 2-4 4c2 6 0 12-6 16l-10 6-4 6-2-8z" class="fo"/><circle cx="36" cy="13" r="1.6" class="f"/><path d="M14 24c4 0 10 2 12 6"/>',
  ce_archdruid: '<path d="M10 42l6-26h16l6 26z" class="fo"/><circle cx="24" cy="12" r="6"/><path d="M18 18c2 8 4 12 6 16 2-4 4-8 6-16M6 10c4 4 4 8 2 12M42 10c-4 4-4 8-2 12"/><circle cx="24" cy="4" r="2" class="f"/>',
  ce_hero: '<path d="M24 4l4 10 10 2-8 6 2 10-8-6-8 6 2-10-8-6 10-2z" class="fo"/><path d="M14 44l10-12 10 12M24 32V22"/>',
  ce_cauldron: '<path d="M8 20h32c0 12-6 20-16 20S8 32 8 20z" class="fo"/><path d="M6 20h36M12 40l-2 4M36 40l2 4M16 14c0-4 4-4 4-8M24 14c0-4 4-4 4-8M32 14c0-4 4-4 4-8"/>',
  ce_horned: '<circle cx="24" cy="24" r="9" class="fo"/><path d="M18 17c-4-4-6-10-4-14M30 17c4-4 6-10 4-14M14 8l-6-2M34 8l6-2M12 12H6M36 12h6M21 23h1M26 23h1M21 28h6M24 33v11M18 44h12"/>',

  // Гномы
  cn_carp: '<path d="M6 24c8-10 20-10 28 0-8 10-20 10-28 0z" class="fo"/><path d="M34 24l10-8v16z" class="f"/><circle cx="13" cy="22" r="1.6" class="f"/><path d="M18 18v12M24 18v12M10 10c2 2 2 4 0 6"/>',
  cn_monk: '<circle cx="24" cy="12" r="6" class="fo"/><path d="M12 42c0-12 5-20 12-20s12 8 12 20z" class="fo"/><path d="M18 30l6 4 6-4M24 34v8"/><circle cx="24" cy="28" r="2" class="f"/>',
  cn_lion: '<circle cx="24" cy="22" r="14" class="fo"/><path d="M16 18h4M28 18h4M18 28c4 4 8 4 12 0M10 12l4 4M38 12l-4 4M24 6v4"/><circle cx="24" cy="23" r="2" class="f"/><path d="M14 38l-2 6M34 38l2 6"/>',
  cn_carver: '<path d="M10 30l14-14 8 8-14 14z" class="fo"/><path d="M30 18l10-10M38 6l4 4M8 42h32"/><circle cx="18" cy="30" r="3" class="f"/>',
  cn_qilin: '<path d="M10 40l4-14 6-4 2-10 6-4 6 6-4 4 6 4-4 6-8 2-2 10z" class="fo"/><path d="M28 8l-2-6M14 40v4M22 40v4"/><circle cx="30" cy="12" r="1.4" class="f"/>',
  cn_monkey: '<circle cx="24" cy="20" r="10" class="fo"/><circle cx="12" cy="20" r="4"/><circle cx="36" cy="20" r="4"/><path d="M20 18h1M27 18h1M20 25c2 2 6 2 8 0M24 30v8c0 4 6 6 10 2"/>',
  cn_terracotta: '<path d="M14 42V22c0-6 4-10 10-10s10 4 10 10v20z" class="fo"/><path d="M18 12h12l-2-6h-8zM20 22h1M27 22h1M20 28h8M14 34h20M24 34v8"/>',
  cn_fenghuang: '<path d="M24 22c-6-8-16-8-20-4 6 2 10 6 12 10M24 22c6-8 16-8 20-4-6 2-10 6-12 10" class="fo"/><circle cx="24" cy="16" r="4" class="f"/><path d="M24 26c0 6-4 10-8 16M24 26c0 6 4 10 8 16M24 26v18"/>',
  cn_scholar: '<path d="M6 36c6-4 12-4 18 0 6-4 12-4 18 0V14c-6-4-12-4-18 0-6-4-12-4-18 0z" class="fo"/><path d="M24 14v22M10 20h8M10 26h8M30 20h8M30 26h8"/>',
  cn_turtle: '<ellipse cx="24" cy="26" rx="15" ry="10" class="fo"/><path d="M24 16v20M14 22l20 8M34 22l-20 8M39 24h5M10 34l-3 4M38 34l3 4M4 22l6 2"/>',
  cn_tiger: '<path d="M10 12l6 6h16l6-6 2 14c0 10-8 16-16 16S8 36 8 26z" class="fo"/><path d="M16 26l4-2M32 26l-4-2M20 34l4 2 4-2M24 18v6M18 18v4M30 18v4"/>',
  cn_azure: '<path d="M4 34c8-10 14 2 20-6s10-14 18-12c2 4 0 8-4 8" class="fo"/><path d="M4 34c8-10 14 2 20-6s10-14 18-12"/><circle cx="38" cy="18" r="1.6" class="f"/><path d="M42 16l4-4M40 22l4 2M10 40c4-2 8 2 12 0"/>',
  cn_king: '<circle cx="24" cy="22" r="10" class="fo"/><path d="M12 12c6-4 18-4 24 0M14 14l-4-6M34 14l4-6M20 20h1M27 20h1M20 27c2 2 6 2 8 0M6 44L42 8"/>',
  cn_guardian: '<path d="M24 4l14 6v12c0 10-6 18-14 22-8-4-14-12-14-22V10z" class="fo"/><circle cx="24" cy="22" r="6" class="f"/><path d="M24 10v6M24 28v8"/>',
  cn_nian: '<path d="M8 14l8 6h16l8-6v16c0 8-8 12-16 12S8 38 8 30z" class="fo"/><path d="M16 26l4 2M32 26l-4 2M18 34l2-3 2 3 2-3 2 3 2-3 2 3M8 14l-2-8M40 14l2-8"/>',

  // Гильдия
  me_potter: '<path d="M16 10h16l-2 6c6 4 8 10 6 18-2 6-6 8-12 8s-10-2-12-8c-2-8 0-14 6-18z" class="fo"/><path d="M14 26h20M16 32h16"/>',
  me_bull: '<path d="M12 40V22c0-6 4-10 12-10s12 4 12 10v18z" class="fo"/><path d="M12 22c-4-2-6-8-4-12M36 22c4-2 6-8 4-12M18 22h1M29 22h1M18 32h12M14 40l-2 4M34 40l2 4M4 18l8 4M44 18l-8 4"/>',
  me_caravan: '<path d="M8 28c2-8 8-10 12-6l4-6c4-2 8 2 8 6l6 2 2 6-6 2v10h-4v-8H14v8h-4V30z" class="fo"/><path d="M4 44h40"/>',
  me_master: '<path d="M18 8h12v4c6 2 10 8 10 16s-6 14-16 14S8 36 8 28s4-14 10-16z" class="fo"/><path d="M10 28h28M24 12v-4M14 20l20 16M34 20L14 36"/>',
  me_storm: '<path d="M6 22l14-6 8-10 8 4-2 8 10 4-10 4-6 10-8-2z" class="fo"/><path d="M22 30l-4 10 8-6-2 10"/><circle cx="30" cy="12" r="1.4" class="f"/>',
  me_wild: '<circle cx="24" cy="12" r="6" class="fo"/><path d="M18 6c-2-2-2-4 0-4M30 6c2-2 2-4 0-4M14 42l6-20h8l6 20M20 28l-8-4M28 28l10-8M38 20l4-6"/>',
  me_priest: '<path d="M6 42h36M10 42v-8h28v8M14 34v-8h20v8M18 26v-8h12v8" class="fo"/><path d="M24 18V8M20 10h8"/><circle cx="24" cy="6" r="2" class="f"/>',
  me_scorpion: '<path d="M16 42l2-14h12l2 14z" class="fo"/><circle cx="24" cy="20" r="6"/><path d="M30 26c6 0 10-4 10-10s-4-8-8-6M32 10l2-4 2 4M16 30l-6 4M10 34l-4-2"/>',
  me_wind: '<path d="M10 20c0-8 6-14 14-14s14 6 14 14v8c0 8-6 14-14 14S10 36 10 28z" class="fo"/><path d="M16 20l4 2M32 20l-4 2M18 30h12M20 30v4M28 30v4M10 16l-6-4M38 16l6-4"/>',
  me_cedar: '<path d="M24 4l14 16h-8l10 12H8l10-12h-8z" class="fo"/><path d="M24 32v12M18 44h12"/>',
  me_gate: '<path d="M8 44V14l8-8h16l8 8v30h-8V24c0-4-4-8-8-8s-8 4-8 8v20z" class="fo"/><path d="M12 18h4M32 18h4M12 26h4M32 26h4M12 34h4M32 34h4"/>',
  me_builder: '<path d="M14 18h20l-2-10H16z" class="fo"/><circle cx="24" cy="24" r="6"/><path d="M12 44l4-14h16l4 14M8 34l8-4M40 34l-8-4"/>',
  me_lion: '<circle cx="24" cy="20" r="13" class="fo"/><path d="M18 18h2M28 18h2M20 26c2 2 6 2 8 0M24 22v2M16 36l-4 8M32 36l4 8"/><path d="M24 2l2 4 4 0-3 3 1 4-4-2-4 2 1-4-3-3 4 0z" class="f"/>',
  me_tiamat: '<path d="M6 36c4-12 10-18 18-18s14 6 18 18c-6-4-12-4-18 0-6-4-12-4-18 0z" class="fo"/><path d="M14 22c-4-6-4-12 0-16M24 18V6M34 22c4-6 4-12 0-16"/><circle cx="14" cy="6" r="2" class="f"/><circle cx="24" cy="5" r="2" class="f"/><circle cx="34" cy="6" r="2" class="f"/>',
  me_victor: '<circle cx="24" cy="10" r="5" class="fo"/><path d="M24 15v14M24 20l-10-8M24 20l10-8M24 29l-6 14M24 29l6 14M8 8l4-4M40 8l-4-4"/><path d="M4 44c8-4 32-4 40 0" class="fo"/>',

  // Драконы
  pe_imp: '<path d="M14 20c0-6 4-10 10-10s10 4 10 10v8c0 6-4 10-10 10s-10-4-10-10z" class="fo"/><path d="M16 12l-4-8M32 12l4-8M19 22h2M27 22h2M20 30c2-2 6-2 8 0"/>',
  pe_light: '<circle cx="24" cy="14" r="6" class="fo"/><path d="M14 42l4-20h12l4 20z" class="fo"/><path d="M24 2v4M12 6l3 3M36 6l-3 3M6 14h4M38 14h4"/>',
  pe_lion: '<circle cx="24" cy="24" r="16" class="fo"/><circle cx="24" cy="24" r="8"/><path d="M21 22h1M26 22h1M22 27h4M24 4v4M24 40v4M4 24h4M40 24h4"/>',
  pe_horse: '<path d="M8 40l4-14 8-4 4-12 6-6 6 8-4 4 2 8-6 4-2 12" class="fo"/><path d="M12 40v4M20 40v4M30 8l2-4"/><circle cx="32" cy="12" r="1.4" class="f"/>',
  pe_carpet: '<path d="M4 22c6-4 12 4 20 0s14-4 20 0v10c-6-4-12 4-20 0s-14-4-20 0z" class="fo"/><path d="M14 26h20M24 23v6M4 32l-2 4M44 32l2 4"/>',
  pe_glutton: '<ellipse cx="24" cy="28" rx="16" ry="14" class="fo"/><path d="M16 22h2M30 22h2M14 32c6 4 14 4 20 0M18 14l-4-8M30 14l4-8"/>',
  pe_ghoul: '<path d="M14 42V18c0-6 4-12 10-12s10 6 10 12v24l-5-4-5 4-5-4z" class="fo"/><circle cx="19" cy="18" r="2.4" class="f"/><circle cx="29" cy="18" r="2.4" class="f"/><path d="M20 26l2 2 2-2 2 2 2-2"/>',
  pe_chick: '<circle cx="24" cy="26" r="12" class="fo"/><circle cx="24" cy="14" r="6"/><path d="M28 14l6 2-6 2M22 13h1M16 30l-6-4M32 30l6-4M20 38l-2 6M28 38l2 6"/>',
  pe_cupbearer: '<path d="M14 10h20l-4 14c-2 4-4 6-6 6s-4-2-6-6z" class="fo"/><path d="M24 30v10M16 42h16M18 4c0 2 2 2 2 4M28 4c0 2-2 2-2 4"/>',
  pe_serpent: '<circle cx="24" cy="20" r="7" class="fo"/><path d="M12 42l4-14h16l4 14M16 28c-6-2-10-8-8-14 3 0 5 2 6 4M32 28c6-2 10-8 8-14-3 0-5 2-6 4"/><path d="M18 14l6-8 6 8" class="f"/>',
  pe_keeper: '<path d="M24 4c6 8 10 12 10 20a10 10 0 0 1-20 0c0-8 4-12 10-20z" class="fo"/><path d="M24 16c3 4 4 6 4 9a4 4 0 0 1-8 0c0-3 1-5 4-9zM10 40h28M14 40l2-6h16l2 6"/>',
  pe_whitediv: '<path d="M12 42V20c0-8 6-14 12-14s12 6 12 14v22z" class="fo"/><path d="M14 10l-6-6M34 10l6-6M18 20l4 2M30 20l-4 2M18 30c4 3 8 3 12 0M8 28l4 2M40 28l-4 2"/>',
  pe_knight: '<path d="M14 18c0-8 4-12 10-12s10 4 10 12v6H14z" class="fo"/><path d="M24 2v4M14 24l-2 18h24l-2-18M20 16h8M6 40L42 8"/>',
  pe_simurgh: '<path d="M24 16c-8-10-18-10-22-6 6 0 12 6 14 14M24 16c8-10 18-10 22-6-6 0-12 6-14 14" class="fo"/><circle cx="24" cy="14" r="4" class="f"/><path d="M24 18v10M24 28c-6 4-8 10-8 16M24 28c6 4 8 10 8 16M24 28v16M20 12l4-6 4 6"/>',
  pe_mountain: '<path d="M2 42l12-20 6 8 8-16 18 28z" class="fo"/><circle cx="26" cy="26" r="6" class="f"/><path d="M22 30l2 2 2-2 2 2 2-2"/>',

  // герои
  h_morrigan: '<path d="M8 22c6-8 14-12 22-10l8-6 6 2-4 4c2 6 0 12-6 16l-10 6-4 6-2-8z" class="fo"/><circle cx="36" cy="10" r="1.6" class="f"/><path d="M6 44h36"/>',
  h_dagda: '<path d="M14 44L29 17"/><circle cx="32" cy="12" r="7.5" class="fo"/><path d="M32 7l1.4 3.2 3.4.3-2.6 2.2.8 3.3-3-1.8-3 1.8.8-3.3-2.6-2.2 3.4-.3z" class="f"/><path d="M10 20l2-4 2 4-2 2zM40 30l2-4 2 4-2 2z" class="f"/>',
  h_nuwa: '<circle cx="24" cy="30" r="11"/><path d="M17 14l7-9 7 9-7 7z" class="fo"/><path d="M17 14h14"/>',
  h_jadeemperor: '<path d="M6 22h28c0 4 3 6 8 6v2H31c-2 2-3 4-3 6h3v6H13v-6h3c0-2-1-4-3-6H6z" class="fo"/><path d="M14 16L26 4M22 2l8 8"/>',
  h_gilgamesh: '<path d="M6 44V20l6-6 6 6v4l6-6 6 6v-4l6-6 6 6v24z" class="fo"/><path d="M20 44V34h8v10M12 26h4M32 26h4"/>',
  h_enki: '<path d="M24 7v33M14 40h20M9 12h30"/><path d="M9 12L4 24h10zM39 12l-5 12h10z"/><path d="M4 24c0 3 2 5 5 5s5-2 5-5zM34 24c0 3 2 5 5 5s5-2 5-5z" class="fo"/><circle cx="24" cy="6" r="2.2" class="f"/>',
  h_rostam: '<path d="M6 32c4-10 12-16 22-16l4-8 3 8c5 1 9 5 10 10l-9 2c-1 4-4 6-8 6h-8c-5 0-10 2-14 6z" class="fo"/><circle cx="33" cy="21" r="1.8" class="f"/><path d="M28 16l-3-6M20 34l2 3 2-3"/>',
  h_scheherazade: '<path d="M8 36c6-4 10-4 16 0 6-4 10-4 16 0V14c-6-4-10-4-16 0-6-4-10-4-16 0z" class="fo"/><path d="M24 14v22M36 6a6 6 0 1 0 4 10 8 8 0 0 1-4-10z"/>',

  // значки фракций
  t_ce: '<path d="M6 38c6 3 30 3 36 0-3-2-7-3-10-3L26 6c-1-2-3-2-4 0l-6 29c-3 0-7 1-10 3z" class="fo"/><path d="M17 31c4 1 10 1 14 0"/><path d="M24 15l1.4 3.2 3.4.3-2.6 2.2.8 3.3-3-1.8-3 1.8.8-3.3-2.6-2.2 3.4-.3z" class="f"/>',
  t_cn: '<path d="M14 9h20l8 11-18 22L6 20z" class="fo"/><path d="M6 20h36M14 9l4 11 6 22M34 9l-4 11-6 22M18 20l6-11 6 11"/>',
  t_me: '<circle cx="16" cy="16" r="10" class="fo"/><circle cx="16" cy="16" r="3.4"/><path d="M23 23l18 18M33 33l4-4M37 37l4-4"/>',
  t_pe: '<path d="M6 41c4-14 12-27 27-35l-2 10 8-4-2 10 8-2c-4 10-12 17-25 19-4 0-8 1-14 2z" class="fo"/><path d="M6 41L30 15M18 29l11 1M12 35l11 4"/>',
});


// Короткие имена на карточке — у всех разные (15.12.2026: было «Дракон» и «Дракон», «Жрец» ×3, «Лев» ×4…).
