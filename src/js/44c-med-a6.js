// ===================== РИСУНКИ: средневековье — Оборотни, Пираты, Наёмники (18.12.2026) =====================
// Оборотни (in): звери под луной — крыса, щенок, медведь, вепрь, волки, рысь, лапа, арбалет охотника, посох с луной.
// Пираты (po): юнга, якорь, попугай, пушка, шлюпка, котёл кока, сирена, треуголка, фрегат, адмирал, корабль-призрак, левиафан.
// Наёмники (ne): кошель, лопата, телескоп, труба глашатая, веретено, мантикора, бочонок с порохом, каменный титан, гидра.
// Знак 48×48: fo — тело (цвет краски), f — акцент; на карточке — «наклейка» (artURL в 43-color).
Object.assign(PAL, {
  a6_deck: ['#DDB878', '#F6E2B8', '#D9342B'],
  a6_shark: ['#AEB8C6', '#FFFFFF', '#2A1B10'],
  a6_foam: ['#DDEFF2', '#FFFFFF', '#2F7FD0'],
  a6_parrot: ['#D8342B', '#FFB0A0', '#F2C84A'],
  a6_cannon: ['#B86E2E', '#E9A866', '#FFD23A'],
  a6_pot: ['#B9774A', '#E9B88A', '#FF9A1E'],
  a6_siren: ['#E07AA0', '#FFD0E0', '#F2C84A'],
  a6_captain: ['#3A3346', '#9A94AE', '#F4EEDC'],
  a6_ship: ['#C9934A', '#F2D49A', '#D9342B'],
  a6_admiral: ['#EDE5D0', '#FFFFFF', '#E8B83A'],
  a6_purse: ['#9A5E34', '#D3A273', '#F2C23A'],
  a6_keg: ['#8A5A34', '#D3A273', '#FF8A1E'],
  a6_herald: ['#D99A1E', '#FFD96A', '#C0392B'],
  a6_manticore: ['#C0503A', '#F6A07A', '#F2C84A'],
  a6_boat: ['#8A5A34', '#D3A273', '#D9342B'],
  a6_conch: ['#E8C27A', '#FFF0CC', '#E86A8A'],
  a6_lamp: ['#4A5A8C', '#A8B6E0', '#FFC23A'],
  a6_amulet: ['#D9A82A', '#FFF0B0', '#2E9F8A'],
});
Object.assign(GLYPH, {
  // ---------- Оборотни ----------
  // ---------- Пираты ----------
  po_menehune: '<path d="M41 4l-6 32"/><path d="M29 35h12l3 8H26z" class="fo"/><path d="M31 37l-1 6M35 37v6M39 37l1 6"/><circle cx="18" cy="26" r="11" class="fo"/><path d="M7 24c0-8 5-13 11-13s11 5 11 13c-7-3-15-3-22 0z" class="f"/><path d="M8 20l-5-3 1 6zM8 22l-4 5 5-1z" class="f"/><circle cx="14" cy="27" r="1.3"/><circle cx="22" cy="27" r="1.3"/><path d="M14 32c2 2 6 2 8 0"/>',
  po_hee: '<circle cx="24" cy="7" r="4"/><path d="M14 17h20v4H14z" class="fo"/><path d="M22 11h4v29h-4z" class="fo"/><path d="M6 26c1 9 8 16 18 16s17-7 18-16l-4-1c-1 7-6 11-14 11S11 32 10 25z" class="fo"/><path d="M3 28l3-9 6 6zM45 28l-3-9-6 6z" class="fo"/><circle cx="24" cy="19" r="1.8" class="f"/>',
  po_iwa: '<path d="M8 40h28M19 35v5M24 36v4"/><path d="M29 31l9 13h5l-7-14z" class="fo"/><path d="M19 6c6 0 10 4 10 10 0 3 1 6 4 10 2 4 1 8-3 9-6 2-13-1-16-8-2-5-2-10-1-14 1-4 3-7 6-7z" class="fo"/><path d="M13 10c-5 0-8 3-8 7 0 2 1 4 3 5 0-3 2-5 5-5z" class="f"/><circle cx="18" cy="12" r="1.8"/><path d="M20 19c5 1 9 6 10 12"/>',
  po_taniwha: '<path d="M7 26l27-13 3 1c2 1 3 4 2 6l-1 2-27 13c-3 1-6-1-6-4 0-2 0-4 2-5z" class="fo"/><path d="M33 13l5 9"/><path d="M10 33l17-7 3 8-4 5H12z" class="fo"/><circle cx="17" cy="38" r="6" class="fo"/><circle cx="17" cy="38" r="1.5"/><circle cx="38" cy="40" r="3.5" class="fo"/><circle cx="42" cy="33" r="3" class="fo"/><path d="M6 19l1.5-3 1.5 3 3 .5-2.5 2 .5 3-2.5-1.5-2.5 1.5.5-3-2.5-2z" class="f"/>',
  po_waka: '<path d="M12 24L5 40M36 24l7 16"/><path d="M3 40l3-3 2 4zM45 40l-3-3-2 4z" class="fo"/><path d="M24 4v18"/><path d="M25 5l10 3.5-10 3.5z" class="f"/><path d="M3 22h42c-2 9-8 13-16 13H19c-8 0-14-4-16-13z" class="fo"/><path d="M7 28h34M4 45c4-2 8 2 12 0s8 2 12 0 8 2 12 0"/>',
  po_moo: '<path d="M16 45c-2-3 0-5 2-7 1 2 3 4 2 7zM26 45c-2-3 0-6 2-8 1 2 3 5 2 8z" class="f"/><path d="M28 18L38 4"/><path d="M9 20h30v6c0 8-6 13-15 13S9 34 9 26z" class="fo"/><path d="M6 17h36v5H6z" class="fo"/><path d="M9 26H4M39 26h5M14 12c-2-2 2-4 0-7M21 12c-2-2 2-4 0-7"/>',
  po_hina: '<path d="M3 45l6-9 12-2 13 5 5 6z" class="fo"/><path d="M18 25c-2 6 0 11 6 13 5 2 10 1 13-2l2-5-5 3c-3 1-6 1-9-1-2-2-2-5-1-8z" class="fo"/><path d="M38 31l7-3-3 6 3 4-7-2z" class="fo"/><path d="M15 12c-3 4-4 10-2 15l4-1v-8zM29 12c3 4 4 10 2 15l-4-1v-8z" class="fo"/><path d="M17 15h10l-1 11h-8z" class="fo"/><circle cx="22" cy="10" r="5.5" class="fo"/><path d="M16.5 9c0-4 2.5-6.5 5.5-6.5S27.5 5 27.5 9c-2-2-4-3-5.5-3S18.5 7 16.5 9z" class="fo"/><path d="M20 11h.5M23.5 11h.5M17 18l-4 6M27 18l4 6M39 4v9"/><ellipse cx="37" cy="13.5" rx="2.8" ry="2.1" class="f"/>',
  po_tiki: '<path d="M3 33c2-13 10-22 21-22s19 9 21 22c-3 2-8 2-11-1-3 4-6 6-10 6s-7-2-10-6c-3 3-8 3-11 1z" class="fo"/><path d="M24 15c-5 0-7.5 3.5-7.5 7.5 0 2.5 1.2 4 2.5 5V31h10v-3.5c1.3-1 2.5-2.5 2.5-5 0-4-2.5-7.5-7.5-7.5z" class="f"/><circle cx="21.3" cy="22.5" r="1.2"/><circle cx="26.7" cy="22.5" r="1.2"/><path d="M24 25.5V27M22 29v2M26 29v2"/>',
  po_volcano: '<path d="M15 4v28M33 3v29"/><path d="M6 8c3-1 15-1 18 0l-1 9c-3-1-13-1-16 0zM7 20c3-1 13-1 16 0l-1 9c-3-1-11-1-14 0z" class="fo"/><path d="M26 8c3-1 12-1 15 0l-1 9c-3-1-10-1-13 0zM27 20c3-1 11-1 14 0l-1 9c-3-1-9-1-12 0z" class="fo"/><path d="M3 32h42l-5 10H9z" class="fo"/><circle cx="16" cy="37" r="1.4"/><circle cx="24" cy="37" r="1.4"/><circle cx="32" cy="37" r="1.4"/><path d="M33 3h9l-2 2.5 2 2.5h-9z" class="f"/>',
  po_kanaloa: '<path d="M5 46c0-8 6-12 12-13h14c6 1 12 5 12 13z" class="fo"/><path d="M5 39c3-4 8-6 12-5l-1 4c-4-1-7 0-9 3zM43 39c-3-4-8-6-12-5l1 4c4-1 7 0 9 3z" class="f"/><path d="M24 33v12"/><circle cx="24" cy="25" r="8" class="fo"/><path d="M3 19c3-3 6-4 8-4 3-6 8-9 13-9s10 3 13 9c2 0 5 1 8 4-6 2-14 3-21 3S9 21 3 19z" class="fo"/><path d="M18 8c-2-5 4-8 9-5"/><circle cx="24" cy="13" r="2.6" class="f"/><circle cx="21" cy="25" r="1"/><circle cx="27" cy="25" r="1"/><path d="M20 29.5c2-1 3-1 4 0 1-1 2-1 4 0"/>',
  sp_conch: '<path d="M6 38C4 28 10 18 22 14L42 5 36 24C34 36 24 44 12 43 9 42 7 40 6 38Z" class="fo"/><path d="M10 37c0-8 6-14 14-16-2 8-6 14-14 16z" class="f"/><path d="M27 12l5 9M33 9l4 7M22 14l-1-4M30 10l-1-4"/>',
  // ---------- Наёмники ----------
  ne_merchant: '<path d="M18 13l-4-7h20l-4 7c8 4 12 11 11 19-1 7-8 10-17 10S8 39 7 32c-1-8 3-15 11-19z" class="fo"/><path d="M17 14h14M24 14l-3 5M24 14l3 5"/><circle cx="36" cy="38" r="5.5" class="f"/><circle cx="36" cy="38" r="2.2"/>',
  ne_seeker: '<path d="M4 44c4-7 11-10 20-10s16 3 20 10z" class="fo"/><path d="M10 4l8 24M7 5l7-2"/><path d="M14 25l8-3 4 9c1 2 0 5-2 6l-4 1c-2 1-4-1-5-3z" class="fo"/><path d="M30 37l6 5M36 37l-6 5"/><circle cx="36" cy="18" r="5" class="f"/><circle cx="36" cy="18" r="2"/>',
  ne_djinn: '<path d="M24 26l-9 18M24 26v18M24 26l9 18"/><path d="M5 31l31-21 5 7-31 21z" class="fo"/><path d="M14 25l5 7M28 16l4 6"/><circle cx="24" cy="26" r="2.5" class="fo"/><path d="M10 4l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5zM41 26l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" class="f"/>',
  gr_bard: '<path d="M5 17h27"/><path d="M4 14v6l3-3z" class="fo"/><path d="M30 13l13-8v24l-13-8z" class="fo"/><path d="M11 18h17v22l-8.5-5-8.5 5z" class="fo"/><circle cx="19.5" cy="27" r="3.5" class="f"/>',
  no_norns: '<circle cx="29" cy="18" r="13"/><path d="M29 5v26M18 11.5l22 13M18 24.5l22-13"/><circle cx="29" cy="18" r="2.5" class="fo"/><path d="M4 36h40v4H4z" class="fo"/><path d="M8 40l-2 5M40 40l2 5M29 31v5M10 36V22M5 20C3 14 5 8 10 6"/><ellipse cx="10" cy="20" rx="5" ry="2.6" class="f"/>',
  ne_manticore: '<path d="M10 30c0-6 6-9 14-9h6l4 8-2 6v9h-4l-1-7c-4 1-9 1-13 0l-2 7h-4l-1-8c-2-1-3-3-3-5z" class="fo"/><circle cx="8" cy="25" r="3.6" class="fo"/><circle cx="5" cy="18" r="3.4" class="fo"/><circle cx="7" cy="11" r="3.2" class="fo"/><circle cx="13" cy="6.5" r="3" class="fo"/><path d="M16 5l6 1-4 5z" class="f"/><path d="M35 9l3 3 4-1v4l4 2-2 4 3 3-3 3 1 4-4 1-1 4-4-1-3 3-2-4h-4l1-4-3-3 3-2-1-4 4-1 1-4 4 1z" class="fo"/><path d="M33 16c4-1 8 1 9 4l2 4c0 3-2 5-5 5h-4c-3 0-5-2-5-5 0-4 1-7 3-8z" class="fo"/><circle cx="38" cy="20" r="1.1"/><path d="M42 22.5h2M36 26h7M38 26l.8 2 .8-2"/>',
  ne_dragon: '<path d="M13 16c-2 7-2 15 0 22 2 3 6 4 11 4s9-1 11-4c2-7 2-15 0-22-2-3-6-4-11-4s-9 1-11 4z" class="fo"/><path d="M13 17c4 3 18 3 22 0M12 26c4 2 20 2 24 0M12 33c4 2 20 2 24 0"/><path d="M28 14c3-4 4-8 9-9"/><path d="M39 1.5l1.3 2.6 2.9-.6-1.5 2.5 2.3 1.9-2.9.4-.3 2.9-2.1-2-2.4 1.7.5-2.9-2.6-1.3 2.8-.9z" class="f"/>',
  ne_dusk: '<circle cx="24" cy="5" r="2.5"/><path d="M15 15l4-7h10l4 7z" class="fo"/><path d="M15 15h18v20H15z" class="fo"/><path d="M24 19c2.5 3 3.5 5 3.5 7.5a3.5 3.5 0 0 1-7 0c0-2.5 1-4.5 3.5-7.5z" class="f"/><path d="M13 35h22v4H13z" class="fo"/><path d="M8 25H4M40 25h4M9 16l-3-2M39 16l3-2M9 34l-3 2M39 34l3 2"/>',
  // ---------- общие заклинания ----------
  sp_amulet: '<path d="M24 21c-9-3-14-8-14-12 0-3 6-5 14-5s14 2 14 5c0 4-5 9-14 12z"/><circle cx="24" cy="32" r="11" class="fo"/><circle cx="24" cy="32" r="6.5"/><path d="M24 27l4 5-4 5-4-5z" class="f"/><circle cx="24" cy="20.5" r="2" class="fo"/>',
});
Object.assign(PAL_ID, {
  po_crab: 'red', po_menehune: 'a6_deck', po_mako: 'a6_shark', tk_wave: 'a6_foam', sp_conch: 'a6_conch', po_honu: 'snake', po_hee: 'gold', po_iwa: 'a6_parrot',
  po_taniwha: 'a6_cannon', po_waka: 'a6_boat', po_moo: 'a6_pot', po_hina: 'a6_siren', po_mano: 'crane', po_tiki: 'a6_captain', po_volcano: 'a6_ship',
  sp_wave: 'water', po_kanaloa: 'a6_admiral', po_whale: 'a6_foam',
  ne_merchant: 'a6_purse', ne_egg: 'red', ne_golem: 'clay', ne_seeker: 'brown', ne_bog: 'snake', ne_carto: 'sand', ne_alch: 'trade', ne_dawn: 'sun',
  ne_thief: 'thief', ne_dusk: 'a6_lamp', ne_djinn: 'storm', ne_spring: 'spirit', gr_bard: 'a6_herald', no_norns: 'maiden', ne_manticore: 'a6_manticore',
  ne_dragon: 'a6_keg', ne_briar: 'forest', ne_kraken: 'sea', sp_amulet: 'a6_amulet',
});
