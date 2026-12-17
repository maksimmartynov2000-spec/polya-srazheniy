// ===================== РИСУНКИ: Индия, Полинезия, новые свойства, реликвии (17.12.2026) =====================
// Тот же стиль, что в 40-art, 41-art2, 42-art3: знак 48×48, линии; f — заливка (акцент), fo — тело.
// На карточке знак становится «наклейкой» (artURL в 43-color): белая кайма, тело цветом краски, тёмный контур.

Object.assign(GLYPH, {
  // Индия: Перевоплощение
  in_matsya: '<path d="M12 24c6-8 18-11 27-6l6 5-6 5c-9 5-21 3-27-4z" class="fo"/><path d="M12 24L4 15c2 6 2 12 0 18z" class="fo"/><path d="M37 18l3-8M31 19c2 3 2 7 0 10M20 21c2 2 2 5 0 7M25 20c2 2 2 6 0 8M6 42c4-3 8 3 12 0s8 3 12 0 8 3 12 0"/><circle cx="37" cy="22" r="1.7" class="f"/>',
  in_vanara: '<path d="M6 44c1-8 6-12 13-12s12 4 13 12z" class="fo"/><circle cx="8" cy="17" r="4" class="fo"/><circle cx="30" cy="17" r="4" class="fo"/><circle cx="19" cy="17" r="10" class="fo"/><path d="M12 17c0-5 3-7 7-4 4-3 7-1 7 4 0 6-3 10-7 10s-7-4-7-10zM16 17h1M21 17h1M17 22c1 1 3 1 4 0M35 44l6-26"/><circle cx="42" cy="13" r="5" class="f"/>',
  in_apsara: '<circle cx="24" cy="10" r="4.5" class="fo"/><path d="M15 38l9-16 9 16c-6 2-12 2-18 0z" class="fo"/><path d="M24 15v8M24 18c-5-1-8-4-9-9M24 18c5 1 9 0 12-4M20 38l-2 6M28 38l5 4M6 30c6-6 12-8 18-8s12 0 18-6M21 5l3-3 3 3"/><circle cx="14" cy="7" r="2.4" class="f"/>',
  in_kurma: '<path d="M7 34c0-10 7-16 16-16s16 6 16 16z" class="fo"/><path d="M38 30c2-3 6-3 7 0s-2 5-6 4" class="fo"/><path d="M13 21l5-11 3 4 5-9 7 16z" class="fo"/><path d="M5 34h36M12 34l-2 6M20 34v6M28 34v6M35 34l2 6M11 28c7-2 17-2 24 0M18 23l-1 11M28 23l1 11"/><circle cx="42" cy="30.5" r="1.2" class="f"/>',
  in_yaksha: '<path d="M9 41c-2-8 0-16 6-19 4-2 14-2 18 0 6 3 8 11 6 19z" class="fo"/><circle cx="24" cy="13" r="6.5" class="fo"/><path d="M17 7l2-6 5 4 5-4 2 6z" class="f"/><path d="M21 13h1M26 13h1M21 17c2 1 4 1 6 0M14 26c-2 5 0 9 5 9M34 26c2 5 0 9-5 9M6 43h36"/><path d="M19 30c-3 2-4 10 5 10s8-8 5-10l-2-3h-6z" class="f"/><path d="M21 27h6"/>',
  in_rakshasa: '<path d="M12 15c4-6 20-6 24 0l2 11c-2 10-8 16-14 16s-12-6-14-16z" class="fo"/><path d="M13 14C9 10 8 6 10 2M35 14c4-4 5-8 3-12M15 20l6 2M33 20l-6 2M16 31c5 3 11 3 16 0"/><path d="M19 32l1.5 5 1.5-4.5zM29 32l-1.5 5-1.5-4.5z" class="f"/><circle cx="19" cy="24" r="2" class="f"/><circle cx="29" cy="24" r="2" class="f"/>',
  in_narasimha: '<path d="M24 8c4-4 8-2 9 1 4-1 8 2 7 6 4 2 4 7 1 9 2 4 0 8-4 8 0 4-4 7-8 5-2 3-8 3-10 0-4 2-8-1-8-5-4 0-6-4-4-8-3-2-3-7 1-9-1-4 3-7 7-6 1-3 5-5 9-1z" class="fo"/><circle cx="24" cy="23" r="8" class="fo"/><path d="M20 21h1M27 21h1M22 25h4l-2 2zM20 29c2 2 6 2 8 0"/><path d="M18 9l1-7 3 3 2-4 2 4 3-3 1 7z" class="f"/>',
  in_airavata: '<path d="M14 13C8 10 3 14 4 22c1 6 5 9 10 8zM34 13c6-3 11 1 10 9-1 6-5 9-10 8z" class="fo"/><path d="M14 12c2-4 6-6 10-6s8 2 10 6v12c0 4-3 6-6 7v7c0 3 2 4 4 3l1 3c-4 2-9 0-9-5v-5c-3-1-6-3-6-7z" class="fo"/><path d="M19 18h1M28 18h1M19 29c-2 3-5 5-8 5M29 29c2 3 5 5 8 5"/><path d="M20 7l4-5 4 5z" class="f"/>',
  in_yogi: '<path d="M12 13a12 12 0 0 1 24 0"/><circle cx="24" cy="12" r="5" class="fo"/><path d="M18 20h12l2 12H16z" class="fo"/><path d="M7 38c4-5 10-6 17-4 7-2 13-1 17 4-5 3-11 3-17 1-6 2-12 2-17-1z" class="fo"/><path d="M18 21c-4 4-6 8-8 14M30 21c4 4 6 8 8 14"/><circle cx="24" cy="5" r="2.2" class="f"/>',
  in_vamana: '<path d="M8 16c2-8 8-12 16-12s14 4 16 12z" class="fo"/><path d="M24 16v14M14 16v3M34 16v3M17 26c0-2 1-4 3-4"/><circle cx="18" cy="28" r="4.5" class="fo"/><path d="M11 44c0-8 3-11 7-11s7 3 7 11z" class="fo"/><path d="M24 30l-2 4"/><path d="M32 38c0-3 2-4 4-4s4 1 4 4v3c0 2-2 3-4 3s-4-1-4-3z" class="f"/>',
  in_parashu: '<circle cx="14" cy="14" r="7" class="fo"/><path d="M3 44c0-10 4-16 11-16s10 6 10 16z" class="fo"/><path d="M14 7V3M11 14h1M16 14h1M11 18c2 1 4 1 6 0M32 44V5"/><path d="M32 9c8 0 12 6 12 12s-4 12-12 12c2-4 3-8 3-12s-1-8-3-12z" class="f"/>',
  in_garuda: '<path d="M22 28C16 24 6 20 4 8c5 3 9 4 13 4-1 3 0 6 2 8 0-3 1-5 3-7zM26 28c6-4 16-8 18-20-5 3-9 4-13 4 1 3 0 6-2 8 0-3-1-5-3-7z" class="fo"/><path d="M18 22c0-6 3-9 7-9 3 0 6 2 7 5l5 2-5 3c-1 3-4 5-7 5-4 0-7-2-7-6z" class="fo"/><path d="M20 30c0 6 1 10 4 14M28 30c0 6-1 10-4 14M24 28v16"/><path d="M19 14l1-7 3 4 2-6 2 6 3-4 1 7z" class="f"/><circle cx="27" cy="19" r="1.2" class="f"/>',
  in_rama: '<circle cx="19" cy="18" r="7" class="fo"/><path d="M5 44c0-10 6-16 14-16s14 6 14 16z" class="fo"/><path d="M36 3c9 9 9 33 0 42M36 3v42M16 18h1M21 18h1M17 22c1 1 3 1 4 0"/><path d="M13 11l1-8 3 4 2-5 2 5 3-4 1 8z" class="f"/>',
  in_shesha: '<path d="M6 40c0-4 8-6 18-6s18 2 18 6-8 5-18 5-18-1-18-5z" class="fo"/><path d="M9 29l10 7M16 24l5 10M24 22v12M32 24l-5 10M39 29l-10 7"/><path d="M8 12c-4 0-5 4-5 8 0 3 2 6 5 8 3-2 5-5 5-8 0-4-1-8-5-8zM40 12c-4 0-5 4-5 8 0 3 2 6 5 8 3-2 5-5 5-8 0-4-1-8-5-8z" class="fo"/><path d="M16 6c-4 0-6 4-6 9 0 4 3 7 6 9 3-2 6-5 6-9 0-5-2-9-6-9zM32 6c-4 0-6 4-6 9 0 4 3 7 6 9 3-2 6-5 6-9 0-5-2-9-6-9z" class="fo"/><path d="M24 2c-5 0-7 5-7 10 0 5 3 8 7 10 4-2 7-5 7-10 0-5-2-10-7-10z" class="fo"/><circle cx="21.5" cy="9" r="1.4" class="f"/><circle cx="26.5" cy="9" r="1.4" class="f"/><circle cx="14" cy="12" r="1.2" class="f"/><circle cx="18" cy="12" r="1.2" class="f"/><circle cx="30" cy="12" r="1.2" class="f"/><circle cx="34" cy="12" r="1.2" class="f"/><circle cx="6.5" cy="17" r="1" class="f"/><circle cx="9.5" cy="17" r="1" class="f"/><circle cx="38.5" cy="17" r="1" class="f"/><circle cx="41.5" cy="17" r="1" class="f"/>',
  in_kalki: '<path d="M30 42c0-10-2-18-8-24l2-8-6 5c-6 1-10 6-12 12l4 3 6-3 2 15z" class="fo"/><path d="M24 10c2-4 5-6 9-6M28 22c3 2 5 6 5 10M25 26c2 2 3 5 3 8"/><circle cx="17" cy="18" r="1.4" class="f"/><path d="M40 4v24M36 28h8M40 28v6"/><path d="M38 6l2-4 2 4v20h-4z" class="f"/>',

  // Полинезия: Прилив
  po_crab: '<path d="M10 30c0-6 6-10 14-10s14 4 14 10-6 8-14 8-14-2-14-8z" class="fo"/><path d="M12 14c-5-1-7-6-4-10l3 4 3-3c2 4 1 8-2 9zM36 14c5-1 7-6 4-10l-3 4-3-3c-2 4-1 8 2 9z" class="fo"/><path d="M14 22l-2-8M34 22l2-8M20 21v-5M28 21v-5M10 31l-6 2M11 35l-5 5M38 31l6 2M37 35l5 5M19 31c3 2 7 2 10 0"/><circle cx="20" cy="15" r="2" class="f"/><circle cx="28" cy="15" r="2" class="f"/>',
  po_menehune: '<path d="M15 44v-9c0-4 3-6 7-6s7 2 7 6v9z" class="fo"/><circle cx="22" cy="18" r="9" class="fo"/><path d="M13 13c-1-4 1-7 4-8 0 3 1 5 3 6M20 10c0-4 2-6 5-7 0 3 0 6-2 8M26 11c2-3 5-4 8-3-1 3-3 5-6 5M18 18h1M25 18h1M19 22c2 2 4 2 6 0M29 33l9-6"/><path d="M34 21l7 4-3 5-6-3z" class="f"/>',
  po_mako: '<path d="M6 26c8-8 22-10 33-5l6 5-6 4c-11 5-25 3-33-4z" class="fo"/><path d="M8 26L2 17c2 4 3 6 6 9-3 3-4 5-6 9z" class="fo"/><path d="M20 19l4-10 6 11" class="fo"/><path d="M24 31l-3 6 7-4M30 22v7M33 22v7M38 28h4"/><circle cx="37" cy="24" r="1.6" class="f"/>',
  po_honu: '<path d="M16 18c-6-5-11-5-13-2 3 4 7 6 13 6zM32 18c6-5 11-5 13-2-3 4-7 6-13 6z" class="fo"/><path d="M20 10c0-4 2-6 4-6s4 2 4 6" class="fo"/><ellipse cx="24" cy="25" rx="10" ry="13" class="fo"/><path d="M17 35l-6 5M31 35l6 5M24 38v4M24 18l5 4v6l-5 4-5-4v-6zM24 13v5M24 32v6M14 21l5 1M34 21l-5 1M14 30l5-2M34 30l-5-2"/><path d="M24 20l3 3v4l-3 3-3-3v-4z" class="f"/>',
  po_hee: '<path d="M11 20c0-8 6-14 13-14s13 6 13 14c0 4-2 7-5 8H16c-3-1-5-4-5-8z" class="fo"/><path d="M16 19c1-1 3-1 4 0M16 28c-2 6-8 6-10 10 2 3 6 2 7-1M21 28c-1 6-4 10-2 15M27 28c1 6 4 10 2 15M32 28c2 6 8 6 10 10-2 3-6 2-7-1M21 24c2 1 4 1 6-1"/><circle cx="30" cy="18" r="2.4" class="f"/>',
  po_iwa: '<path d="M22 22L13 13 2 17l11 2 9 7zM26 22l9-9 11 4-11 2-9 7z" class="fo"/><path d="M24 14v17M24 31l-5 11M24 31l5 11M27 9h6l-2 3"/><circle cx="24" cy="10" r="3.5" class="fo"/><circle cx="24" cy="19" r="4.5" class="f"/>',
  po_taniwha: '<path d="M15 34V20c-6 0-11-2-11-6 0-5 5-8 10-8s8 3 8 8v20z" class="fo"/><path d="M25 34c0-8 3-12 7-12s7 4 7 12z" class="fo"/><path d="M41 34c1-5 3-8 6-8-1 3-1 6 0 8z" class="fo"/><path d="M4 16h8M13 6l1-4 3 4M18 8l3-4 1 5M28 22l1-4 3 4M34 23l3-3v4M30 30a2 2 0 1 1 3-2M2 38c4-3 8 3 12 0s8 3 12 0 8 3 12 0 6 2 8 1M8 44c4-2 8 2 12 0s8 2 12 0"/><circle cx="10" cy="11" r="1.6" class="f"/>',
  po_waka: '<path d="M4 30h37c-1 5-5 8-10 8H13c-5 0-8-3-9-8z" class="fo"/><path d="M4 30C1 22 2 13 7 8c3 3 3 8 1 12M17 19v11M30 19v11M22 18l-8 21M35 18l-8 21M4 44c4-2 8 2 12 0s8 2 12 0 8 2 12 0"/><circle cx="17" cy="16" r="3" class="f"/><circle cx="30" cy="16" r="3" class="f"/>',
  po_moo: '<path d="M24 4c3 0 5 3 5 6l-1 4c1 3 1 8 0 12l1 4c0 4-2 6-5 6s-5-2-5-6l1-4c-1-4-1-9 0-12l-1-4c0-3 2-6 5-6z" class="fo"/><path d="M20 16l-7-3-2-5M28 16l7-3 2-5M20 27l-7 3-2 5M28 27l7 3 2 5M24 36c0 5 3 8 7 7s4-7 0-8-3 3-1 3"/><circle cx="22" cy="9" r="1.3" class="f"/><circle cx="26" cy="9" r="1.3" class="f"/>',
  po_hina: '<path d="M30 4C16 6 8 14 8 25s8 18 22 19c-5-1-9-4-9-8l3-1-2-2 2-1-2-2 4-3-4-2c-2-8 0-16 8-22z" class="fo"/><path d="M17 22c1 1 2 1 3 0M10 13c-4 2-7 6-7 11M7 32c-2 3-3 7-2 10"/><path d="M38 10l1.5 3 3 .5-2.2 2 .6 3-2.9-1.5-2.9 1.5.6-3-2.2-2 3-.5z" class="f"/><circle cx="41" cy="26" r="1.6" class="f"/>',
  po_mano: '<path d="M20 9l4-7 4 7" class="fo"/><path d="M4 22c4-9 12-14 20-14s16 5 20 14c-2 11-10 18-20 18S6 33 4 22z" class="fo"/><path d="M11 25c5-4 21-4 26 0-4 9-22 9-26 0z" class="f"/><path d="M12 25l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3M15 31l3-2 3 2 3-2 3 2 3-2 3 2M5 26l3 2M43 26l-3 2"/><circle cx="12" cy="17" r="1.8" class="f"/><circle cx="36" cy="17" r="1.8" class="f"/>',
  po_tiki: '<path d="M12 8c0-2 2-4 4-4h16c2 0 4 2 4 4v32c0 2-2 4-4 4H16c-2 0-4-2-4-4z" class="fo"/><circle cx="18" cy="15" r="4"/><circle cx="30" cy="15" r="4"/><path d="M22 18v5h4v-5M16 27h16v5H16zM12 38h11M25 38h11M12 9h24"/><circle cx="18" cy="15" r="1.6" class="f"/><circle cx="30" cy="15" r="1.6" class="f"/>',
  po_volcano: '<path d="M4 44l11-20h18l11 20z" class="fo"/><path d="M16 23c-2-6 0-10 3-14 1 3 2 4 4 5 0-4 2-8 4-11 1 4 3 6 2 12 2-2 4-3 6-4 0 4-2 8-4 12z" class="f"/><path d="M18 33h3M27 33h3M21 38c2 1 4 1 6 0M22 24l-1 4M8 12l-2-2M40 12l2-2"/>',
  po_kanaloa: '<path d="M14 16c0-6 4-10 10-10s10 4 10 10v8c0 6-4 10-10 10s-10-4-10-10z" class="fo"/><path d="M14 26c0 8 4 14 10 16 6-2 10-8 10-16-2 2-6 3-10 3s-8-1-10-3z" class="fo"/><path d="M12 12c-2-5 1-9 5-9 3 0 4 3 2 5M21 8c-1-5 2-7 6-6 3 1 3 5 0 6M31 11c0-5 4-7 7-5 2 2 1 5-2 5M21 26h6M19 33c1 3 3 5 5 6M29 33c-1 3-3 5-5 6M2 44c4-3 8 3 12 0s8 3 12 0 8 3 12 0 6 2 8 1"/><circle cx="20" cy="19" r="1.8" class="f"/><circle cx="28" cy="19" r="1.8" class="f"/>',
  po_whale: '<path d="M4 30c0-8 7-13 17-13 9 0 15 5 18 11l4-6 3 1-3 8 4 5-4 1-5-4c-4 6-11 8-19 8C10 41 4 37 4 30z" class="fo"/><path d="M8 33c6 3 14 3 20 1M11 37h12M17 17c-1-4 0-7 2-9M17 17c-3-3-6-4-9-3M17 17c3-3 6-4 9-3"/><circle cx="12" cy="27" r="1.6" class="f"/>',
  tk_wave: '<path d="M4 40c0-16 10-30 26-30 8 0 13 6 11 13-2 5-9 5-11 0 4 1 6-2 5-5-1-2-4-3-6-2-10 2-16 12-16 24z" class="fo"/><path d="M4 44h40M16 40c0-8 3-14 8-16"/><circle cx="38" cy="36" r="2" class="f"/><circle cx="32" cy="38" r="1.4" class="f"/>',

  // прежние мифологии: новые существа
  gr_spartan: '<path d="M8 13c4-9 22-9 26 0l-3 2c-4-6-16-6-20 0z" class="f"/><path d="M11 22c0-7 4-11 10-11s10 4 10 11v13l-5 4v-9h-10v9l-5-4z" class="fo"/><path d="M15 21h12M21 21v8"/><circle cx="36" cy="34" r="10" class="fo"/><path d="M32 38l4-8 4 8"/>',
  gr_asclepius: '<path d="M24 4v40M20 44h8"/><path d="M24 12c-6 0-7 5-2 7l4 1c5 2 4 7-2 7s-7 5-2 7l4 1c4 1 4 5 0 6" stroke-width="3"/><path d="M24 12c3-4 8-5 10-2-2 2-6 3-10 2z" class="f"/>',
  no_frost: '<path d="M11 24c0-11 6-17 13-17s13 6 13 17z" class="fo"/><path d="M11 24l3 15 3-9 3 13 4-13 4 13 3-13 3 9 3-15z" class="fo"/><path d="M14 9l-4-6M34 9l4-6M15 16l6 2M33 16l-6 2M24 7V2M24 19v4M20 27h8"/><circle cx="18" cy="20" r="1.8" class="f"/><circle cx="30" cy="20" r="1.8" class="f"/>',
  no_eir: '<path d="M9 44c1-7 6-11 15-11s14 4 15 11z" class="fo"/><circle cx="24" cy="17" r="8" class="fo"/><path d="M16 15c0-5 4-8 8-8s8 3 8 8c-3-2-6-3-8-3s-5 1-8 3zM16 17c-2 6-2 12-4 16M32 17c2 6 2 12 4 16M21 18h1M26 18h1M22 21c1 1 3 1 4 0M24 44v-8"/><path d="M24 39c-4 0-6-3-6-6 4 0 6 3 6 6zM24 37c4 0 6-3 6-6-4 0-6 3-6 6z" class="f"/>',
  eg_scorpion: '<ellipse cx="24" cy="28" rx="6" ry="8" class="fo"/><path d="M20 21c-4-2-6-6-6-11M28 21c4-2 6-6 6-11M14 10l-4-3M14 10l1-5M34 10l4-3M34 10l-1-5M18 26l-7-2M18 30l-7 2M18 33l-6 5M30 26l7-2M30 30l7 2M30 33l6 5M24 36c0 6 4 9 9 8s6-7 2-10"/><path d="M35 34l-4-4 5 0z" class="f"/>',
  eg_physician: '<path d="M7 44c2-7 8-11 17-11s15 4 17 11z" class="fo"/><path d="M12 33V18c0-7 5-12 12-12s12 5 12 12v15h-6V20H18v13z" class="f"/><path d="M18 19h12v5c0 5-3 8-6 8s-6-3-6-8z" class="fo"/><path d="M20 22h3M25 22h3M22 28h4M10 39c8 3 20 3 28 0"/>',
  sl_znakharka: '<path d="M11 30c-1-14 5-23 13-23s14 9 13 23c-2 0-4-1-5-3 0-9-3-14-8-14s-8 5-8 14c-1 2-3 3-5 3z" class="fo"/><path d="M20 21h1M27 21h1M22 26c1 1 3 1 4 0M20 32l4 3 4-3M24 35l-4 8M24 35l4 8M38 44l1-16M40 44l-3-14"/><path d="M38 28c-3-2-4-5-3-8 3 1 4 4 3 8zM38 28c3-2 5-5 4-9-3 2-4 5-4 9zM37 30c-3 0-6-1-7-4 3-1 6 1 7 4z" class="f"/><circle cx="39" cy="17" r="2.2" class="f"/>',
  sl_volkh: '<path d="M14 44c0-8 2-14 6-18l-2-6c-2-3-6-5-10-6l4-2-3-4 6 2c4-1 9 1 11 6 5 4 10 10 10 18v10z" class="fo"/><path d="M14 13l1-7 3 5M27 26c4 2 8 6 8 12M10 14l-6-1"/><circle cx="16" cy="14" r="1.3" class="f"/><path d="M37 4a7 7 0 1 0 7 9 6 6 0 0 1-7-9z" class="f"/>',
  jp_kamaitachi: '<path d="M10 28c-6-2-8-8-6-14 3 2 6 6 8 10z" class="fo"/><path d="M10 28c2-6 8-10 16-10h6c4 0 6 3 6 6s-3 6-8 6H18c-4 0-7 0-8-2z" class="fo"/><path d="M31 17c2-4 6-6 10-4l4 4-4 2c-1 3-4 5-8 4z" class="fo"/><path d="M33 14l-1-4 4 2M16 30l-3 8M22 30l-1 8M28 30l2 7M4 5h14M9 9h12"/><circle cx="39" cy="15" r="1.4" class="f"/><path d="M31 37c6-1 11 3 10 9-2-3-5-5-9-5z" class="f"/>',
  jp_tsuchigumo: '<ellipse cx="24" cy="31" rx="9" ry="10" class="fo"/><circle cx="24" cy="17" r="6" class="fo"/><path d="M19 15l-8-6-5 3M18 18l-10-2-4 6M17 22l-9 2-4 7M17 26l-8 6-2 8M29 15l8-6 5 3M30 18l10-2 4 6M31 22l9 2 4 7M31 26l8 6 2 8M20 30l8 6M28 30l-8 6"/><circle cx="21.5" cy="16" r="1.4" class="f"/><circle cx="26.5" cy="16" r="1.4" class="f"/>',
  az_ocelot: '<path d="M8 38c0-7 5-12 13-12h11l4-6 2 4 2-4 2 6c2 2 3 5 2 8-1 2-3 3-6 3l-2 7H12c-3 0-4-2-4-6z" class="fo"/><path d="M8 38c-4 0-6-3-5-7M14 44v-5M22 44v-5M32 44v-5M41 31l2 1"/><circle cx="36" cy="29" r="1.4" class="f"/><circle cx="15" cy="33" r="1.6" class="f"/><circle cx="21" cy="31" r="1.6" class="f"/><circle cx="27" cy="33" r="1.6" class="f"/><circle cx="20" cy="37" r="1.4" class="f"/>',
  az_xipe: '<circle cx="17" cy="12" r="6" class="fo"/><path d="M7 44l4-24h12l4 24z" class="fo"/><path d="M10 9h14M12 9l-1-5M17 9V3M22 9l1-5M15 12h1M19 12h1M23 26l9-3M36 44V18M36 32c-4-3-8-3-11-1M36 26c4-3 8-3 10-1"/><path d="M33 18c0-6 1-10 3-10s3 4 3 10-1 7-3 7-3-1-3-7z" class="f"/><path d="M36 10v13"/>',
  ce_bramble: '<path d="M10 32c-5-1-6-8-2-11-2-6 3-11 9-10 2-5 10-6 13-1 6-1 10 4 8 10 4 3 3 10-2 12z" class="fo"/><path d="M20 28c3 1 5 1 8 0M10 32c-4 4-4 8 0 12M38 32c4 4 4 8 0 12M24 11c0-4 3-7 6-8"/><circle cx="19" cy="22" r="2.2" class="f"/><circle cx="29" cy="22" r="2.2" class="f"/><path d="M6 38l-4-1 3-3zM42 38l4-1-3-3zM28 5l1-4 2 3zM10 44l-3 2 3 1zM38 44l3 2-3 1zM8 21l-5-2 4-3zM40 21l5-2-4-3zM14 12l-4-4 5 0zM34 12l4-4-5 0z" class="f"/>',
  ce_sidhe: '<path d="M2 42c4-16 12-26 22-26s18 10 22 26z" class="fo"/><path d="M19 42v-8a5 5 0 0 1 10 0v8" class="f"/><path d="M14 22l-2-4M24 16v-4M34 22l2-4M7 34l-3-1M41 34l3-1"/><path d="M38 4l1.5 3.5L43 9l-3.5 1.5L38 14l-1.5-3.5L33 9l3.5-1.5z"/>',
  cn_claygd: '<circle cx="24" cy="11" r="6" class="fo"/><path d="M14 42l3-24h14l3 24z" class="fo"/><path d="M24 5V2M21 11h1M26 11h1M17 22l-7 9M31 22l7 9M24 19l-2 6 3 5-2 6 2 6M14 42h20"/><circle cx="24" cy="2.5" r="2" class="f"/>',
  cn_crane: '<path d="M10 28c4-6 14-8 22-4l-4 7c-6 2-14 1-18-3z" class="fo"/><path d="M28 25c4-3 5-8 2-12s-3-6 0-8M30 5l10 3M24 31v13M24 34l-4 3 4 3M10 28l-6 3"/><circle cx="30" cy="5" r="2.6" class="f"/>',
  me_scorpman: '<path d="M10 32c2-4 8-6 15-6s12 2 14 6c-2 4-8 6-14 6s-13-2-15-6z" class="fo"/><circle cx="19" cy="9" r="5" class="fo"/><path d="M15 15h8l1 11H14z" class="fo"/><path d="M14 36l-4 6M20 38l-2 6M29 38l2 6M35 36l4 6M39 32c5-4 6-12 2-16s-9-2-9 2M15 18H6M6 4c-5 8-5 18 0 24M6 4v24"/><path d="M30 16l4 3 1-4z" class="f"/>',
  me_lamassu: '<path d="M8 30c0-6 4-9 10-9h16c4 0 6 3 6 7v4c0 3-2 4-4 4H12c-3 0-4-2-4-6z" class="fo"/><path d="M18 22C20 12 30 6 44 4c-2 4-4 6-8 8 3 0 5 0 7 1-2 3-6 5-11 6 2 0 4 1 5 2-5 2-12 2-17 1" class="fo"/><circle cx="10" cy="15" r="5.5" class="fo"/><path d="M5 18c0 6 2 9 5 9s5-3 5-8" class="fo"/><path d="M4 3h12v8H4z" class="f"/><path d="M12 36v8M18 36v8M30 36v8M36 36v8M25 11l6-1M27 15l7-1M8 21v4M11 21v5M7 14h1"/>',
  pe_peri: '<path d="M21 26C14 24 6 18 3 8c5 2 9 4 12 7 0-3 1-5 3-7 2 4 3 11 3 18zM27 26c7-2 15-8 18-18-5 2-9 4-12 7 0-3-1-5-3-7-2 4-3 11-3 18z" class="fo"/><circle cx="24" cy="14" r="4.5" class="fo"/><path d="M18 42l4-18h4l4 18z" class="fo"/><path d="M22 14h1M25 14h1"/><path d="M24 2l1.4 3 3 .4-2.2 2 .6 3-2.8-1.5-2.8 1.5.6-3-2.2-2 3-.4z" class="f"/>',
  pe_manydiv: '<circle cx="10" cy="28" r="7" class="fo"/><circle cx="38" cy="28" r="7" class="fo"/><path d="M6 22l-3-6M14 22l1-6M34 22l-1-6M42 22l3-6M7 33h6M35 33h6"/><circle cx="24" cy="20" r="10" class="fo"/><path d="M18 12l-4-9M30 12l4-9M20 26c3 2 5 2 8 0"/><circle cx="20" cy="19" r="2" class="f"/><circle cx="28" cy="19" r="2" class="f"/><circle cx="8" cy="28" r="1.4" class="f"/><circle cx="12" cy="28" r="1.4" class="f"/><circle cx="36" cy="28" r="1.4" class="f"/><circle cx="40" cy="28" r="1.4" class="f"/>',
  ne_bog: '<path d="M8 42c-3-5-1-11 3-13-1-6 4-12 10-12 3-4 9-5 12-1 6 1 8 7 6 11 4 3 5 9 1 13l-1 2H9z" class="fo"/><path d="M14 42v3M30 42v3M21 32c2 2 6 2 8 0M40 16V4M40 8l3-3M44 16V9"/><circle cx="20" cy="26" r="2" class="f"/><circle cx="30" cy="26" r="2" class="f"/><circle cx="8" cy="18" r="2"/>',
  ne_thief: '<path d="M8 44c0-20 6-33 16-33s16 13 16 33zM16 30c0-6 3-10 8-10s8 4 8 10-3 9-8 9-8-3-8-9z" class="fo" fill-rule="evenodd"/><path d="M13 24c4-2 18-2 22 0v6c-4 2-18 2-22 0zM17 26h5v3h-5zM26 26h5v3h-5z" class="f" fill-rule="evenodd"/><path d="M21 35h6M18 11c2-6 10-6 12 0"/>',
  ne_spring: '<path d="M20 22c0 8-2 12-4 16h16c-2-4-4-8-4-16z" class="fo"/><circle cx="24" cy="14" r="7" class="fo"/><path d="M21 14h1M26 14h1M22 18c1 1 3 1 4 0M20 25c-6-2-11 2-12 9M28 25c6-2 11 2 12 9M4 42c4-3 8 3 12 0s8 3 12 0 8 3 12 0 4 1 4 1"/><circle cx="8" cy="36" r="2" class="f"/><circle cx="40" cy="36" r="2" class="f"/>',
  ne_briar: '<path d="M24 14c8 0 14 3 16 9l3 17h-5l-3-11-1 15h-7l-3-9-3 9h-7l-1-15-3 11H5l3-17c2-6 8-9 16-9z" class="fo"/><path d="M18 14c0-5 3-9 6-9s6 4 6 9z" class="fo"/><path d="M10 19l-5-4M7 29l-5-1M38 19l5-4M41 29l5-1M17 7l-4-3M31 7l4-3M24 5V1M16 24l4 3M32 24l-4 3M24 22v8"/><circle cx="21.5" cy="10" r="1.4" class="f"/><circle cx="26.5" cy="10" r="1.4" class="f"/>',

  // герои
  h_vishnu: '<circle cx="24" cy="24" r="15" class="fo"/><circle cx="24" cy="24" r="5" class="f"/><path d="M24 9v30M9 24h30M13 13l22 22M35 13L13 35M24 3v3M24 42v3M3 24h3M42 24h3"/>',
  h_durga: '<path d="M24 44V14M13 6c0 9 4 14 11 14s11-5 11-14M20 40h8"/><path d="M24 4l3 6h-6zM13 4l2 5h-4zM35 4l2 5h-4z" class="f"/><path d="M18 20c0 4 2 6 6 6s6-2 6-6" class="fo"/>',
  h_maui: '<path d="M30 4v26c0 8-6 12-12 11s-8-8-4-12l5 4 0-6"/><path d="M27 4h6v4h-6z" class="f"/><circle cx="11" cy="11" r="5" class="fo"/><path d="M11 2v2M3 11h2M5 5l1.5 1.5M17 5l-1.5 1.5"/>',
  h_pele: '<path d="M4 44l10-16h20l10 16z" class="fo"/><path d="M24 30c-6 0-9-4-8-9 1-4 4-6 5-10 2 3 2 5 2 7 2-3 4-6 4-11 4 4 7 9 6 14-1 5-4 9-9 9z" class="f"/><path d="M10 14l-3-3M38 14l3-3"/>',

  // мифологии
  t_in: '<path d="M24 38c-5-4-7-10-5-18 1-4 3-7 5-10 2 3 4 6 5 10 2 8 0 14-5 18zM24 38c-8 0-14-4-17-12 7-1 13 3 17 12zM24 38c8 0 14-4 17-12-7-1-13 3-17 12z"/><path d="M10 42h28"/>',
  t_po: '<path d="M5 40c0-14 9-26 23-26 8 0 13 5 12 11-1 5-8 6-10 1 3 0 5-2 4-4s-5-2-7 0c-6 4-9 10-9 18M5 40h38"/>',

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
});

// короткие имена для маленькой карточки (полные — в подробностях); у всех карт — разные
Object.assign(SHORT_NAME, {
  in_matsya: 'Рыба', in_vanara: 'Обезьянка', in_apsara: 'Плясунья', in_kurma: 'Опора', in_yaksha: 'Кладовик',
  in_rakshasa: 'Оборотень', in_narasimha: 'Лев-воин', in_airavata: 'Слон', in_yogi: 'Йог', in_vamana: 'Малютка',
  in_parashu: 'Секирщик', in_rama: 'Царевич', in_shesha: 'Шеша', in_kalki: 'Белый конь',
  po_crab: 'Краб', po_menehune: 'Человечек', po_honu: 'Черепашка', po_hee: 'Осьминог', po_iwa: 'Фрегат',
  po_taniwha: 'Водозмей', po_waka: 'Лодка', po_moo: 'Ящер', po_hina: 'Дева луны', po_mano: 'Акула', po_tiki: 'Идол',
  po_volcano: 'Вулкан', po_kanaloa: 'Глубинный', po_whale: 'Кит',
  gr_spartan: 'Спартанец', gr_asclepius: 'Эскулап', no_frost: 'Морозный', no_eir: 'Травница', eg_scorpion: 'Жалохвост',
  eg_physician: 'Лекарка', sl_volkh: 'Волхв', jp_kamaitachi: 'Ласка', jp_tsuchigumo: 'Паук', az_ocelot: 'Оцелот',
  az_xipe: 'Сеятель', ce_bramble: 'Терновник', ce_sidhe: 'Дивный', cn_claygd: 'Глиняный', cn_crane: 'Журавль',
  me_scorpman: 'Страж гор', me_lamassu: 'Крылобык', pe_manydiv: 'Многолик',
  ne_bog: 'Болотник', ne_thief: 'Вор', ne_spring: 'Родник', ne_briar: 'Шипастый',
});

// краски: Индия — шафран на малиновом, Полинезия — лагуна на лаймовом
Object.assign(PAL, {
  saffron: ['#E8862A', '#FFD48A', '#2F6FB8'], lagoon: ['#1E96B4', '#A6E8F0', '#F2734A'], spartan: ['#B86E2E', '#E9A866', '#C0392B'],
  spotted: ['#C9862E', '#F6D9A0', '#3B2412'], maize: ['#C0392B', '#F6A07A', '#F2C84A'], crane: ['#8C98A8', '#FFFFFF', '#D9342B'],
  azure: ['#3A6FD0', '#B8D0FF', '#F2C84A'], frigate: ['#2E3550', '#7484B8', '#D9342B'], moon: ['#D9A82A', '#FFF0B0', '#2E3550'],
  clayface: ['#B9774A', '#E9B88A', '#2A1B10'], herb: ['#2F5FA8', '#A9C4F0', '#4E9A4A'], thief: ['#5E4A80', '#C8B8E8', '#1E1A24'],
});
Object.assign(TRIBE_PAL, { in: 'saffron', po: 'lagoon' });
Object.assign(PAL_ID, {
  in_matsya: 'water', in_vanara: 'saffron', in_kurma: 'sea', in_yaksha: 'gold', in_rakshasa: 'smoke', in_narasimha: 'sun',
  in_airavata: 'white', in_yogi: 'saffron', in_vamana: 'saffron', in_parashu: 'saffron', in_garuda: 'bird', in_rama: 'azure',
  in_shesha: 'snake', in_kalki: 'white',
  po_crab: 'red', po_menehune: 'brown', po_mako: 'lagoon', po_honu: 'teal', po_hee: 'magic', po_iwa: 'frigate',
  po_taniwha: 'lagoon', po_waka: 'brown', po_moo: 'dark', po_hina: 'moon', po_mano: 'sea', po_tiki: 'stone',
  po_volcano: 'fire', po_kanaloa: 'sea', po_whale: 'sea', tk_wave: 'water',
  gr_spartan: 'spartan', gr_asclepius: 'snake', no_frost: 'ice', no_eir: 'pink', eg_scorpion: 'night', eg_physician: 'clayface',
  sl_znakharka: 'herb', sl_volkh: 'wolf', jp_kamaitachi: 'storm', jp_tsuchigumo: 'brown', az_ocelot: 'spotted', az_xipe: 'maize',
  ce_bramble: 'magic', ce_sidhe: 'night', cn_claygd: 'clay', cn_crane: 'crane', me_scorpman: 'bronze', me_lamassu: 'stone',
  pe_peri: 'pink', pe_manydiv: 'smoke', ne_bog: 'snake', ne_thief: 'thief', ne_spring: 'spirit', ne_briar: 'forest',
});

// ---------- портреты новых героев ----------
// синяя кожа Вишну — своя; корона «мукут» (высокая золотая) — убор в heroArt (43-color)
Object.assign(SKIN, { v: '#5B8FD4' });
Object.assign(HERO_LOOK, {
  vishnu: { skin: 'v', hair: 'blk', hs: 'long', cloth: '#E8B83A', hat: 'mukut', crest: '#2E8F8A' },
  durga: { skin: 'o', hair: 'blk', hs: 'long', cloth: '#C0392B', hat: 'mukut' },
  maui: { skin: 'b', hair: 'blk', hs: 'topknot', cloth: '#8A5A34', hat: 'collar' },
  pele: { skin: 't', hair: 'red', hs: 'long', cloth: '#E8612C', hat: 'flowers' },
});

// ---------- сцены Индии и Полинезии (фон портретов героев, 120×96) ----------
Object.assign(SCENE, {
  in: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4A0B4"/><stop offset="1" stop-color="#FFE3B0"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="28" cy="26" r="11" fill="#FFF1C2"/>'
    + '<path d="M70 66V46c0-10 4-18 10-26 6 8 10 16 10 26v20z" fill="#D9763E"/><path d="M80 20v-6" stroke="#E0A526" stroke-width="1.6"/><circle cx="80" cy="13" r="1.8" fill="#E0A526"/>'
    + '<path d="M74 66V50M80 66V46M86 66V50" stroke="#A8552A" stroke-width="1.4"/><path d="M58 66V54c0-5 2-9 6-12 4 3 6 7 6 12v12zM90 66V54c0-5 2-9 6-12 4 3 6 7 6 12v12z" fill="#E08A4E"/>'
    + '<path d="M0 66h120v30H0z" fill="#3FA2B2"/><path d="M0 70c10-2 20 2 30 0s20-2 30 0 20 2 30 0 20-2 30 0" stroke="#9FDDE6" stroke-width="1.4" fill="none"/>'
    + '<ellipse cx="22" cy="80" rx="12" ry="3.5" fill="#4E9A4A"/><ellipse cx="98" cy="86" rx="10" ry="3" fill="#4E9A4A"/>'
    + '<path d="M22 78c-4-1-6-5-5-8 3 1 5 4 5 8zM22 78c4-1 6-5 5-8-3 1-5 4-5 8zM22 78c-2-3-2-7 0-10 2 3 2 7 0 10z" fill="#F7A8C4" stroke="#C95C8C" stroke-width=".6"/>'
    + '<path d="M8 66c0-14 1-24 4-32M12 34c-5-4-10-3-12 0 5 0 9 1 12 0zM12 34c4-5 9-5 12-3-4 2-8 3-12 3zM12 34c-1-5 1-9 4-11 0 4-1 8-4 11z" stroke="#3E6B3A" stroke-width="1.6" fill="#4E8A42"/>',
  po: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6CCBEB"/><stop offset="1" stop-color="#FFF2C4"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="96" cy="20" r="10" fill="#FFF3B0"/>'
    + '<path d="M44 62l16-26h8l16 26z" fill="#5E7F4E"/><path d="M60 36h8l-2-4h-4z" fill="#3E5A34"/><path d="M62 32c-2-6 0-10 2-14 2 4 4 8 2 14z" fill="#F2734A" opacity=".85"/><path d="M63 18c-1-4 1-7 4-9" stroke="#fff" stroke-width="2.5" fill="none" opacity=".6"/>'
    + '<path d="M0 60h120v36H0z" fill="#1FA3B5"/><path d="M0 64c10-2 20 2 30 0s20-2 30 0 20 2 30 0 20-2 30 0" stroke="#A6E8F0" stroke-width="1.4" fill="none"/>'
    + '<path d="M0 80c20-8 50-8 70 0s40 4 50 0v16H0z" fill="#F2DDA0"/>'
    + '<path d="M98 82c-1-16 0-28-6-40" stroke="#7A5230" stroke-width="3" fill="none"/>'
    + '<path d="M92 42c-6-4-14-3-18 2 6-1 12-1 18-2zM92 42c6-5 14-5 18 0-6 0-12 0-18 0zM92 42c-4-6-4-12 0-16 1 6 1 11 0 16zM92 42c-8 0-14 4-16 10 6-4 11-7 16-10zM92 42c8 1 13 5 15 11-5-4-10-7-15-11z" fill="#4E9A3A" stroke="#2F6A28" stroke-width=".8"/>'
    + '<path d="M14 84c0-6 2-10 4-12 2 2 4 6 4 12z" fill="#8A5A34"/><path d="M16 76h4M16 79h4" stroke="#3B2412" stroke-width=".8"/>',
});
// фон портретов: стили сцен строятся в 43-color при запуске — дописать новые
(function sceneStyles4() {
  if (typeof document === 'undefined') return;
  const st = document.getElementById('scenes');
  if (st) st.textContent += ['in', 'po'].map((t) => `.hp-port.tr-${t} { background: ${sceneURL(t)} center / cover; }\n`).join('');
})();
