// ===================== РИСУНКИ =====================
// Все рисунки свои: простые знаки-медальоны (SVG 48×48) в одном стиле — линии цвета слоновой кости
// на фоне цвета фракции. Класс f — заливка, fo — полупрозрачная заливка.

const GLYPH = {
  // Рыцари
  gr_hoplite: '<circle cx="21" cy="26" r="13" class="fo"/><path d="M15 32l6-12 6 12M39 4v40M36 11l3-7 3 7"/>',
  gr_satyr: '<path d="M17 18c-7-1-10-8-6-12 1 5 4 7 8 8M31 18c7-1 10-8 6-12-1 5-4 7-8 8"/><path d="M16 20c0 10 3 17 8 17s8-7 8-17c-5-3-11-3-16 0z" class="fo"/><path d="M20 26h1M27 26h1M22 32c1 1 3 1 4 0M24 37v5"/>',
  gr_nymph: '<path d="M24 6c8 9 12 15 12 21a12 12 0 0 1-24 0c0-6 4-12 12-21z" class="fo"/><path d="M24 40V22M24 28l-5-4M24 33l5-4"/>',
  gr_centaur: '<path d="M14 6c14 6 14 30 0 36M14 6v36"/><path d="M8 24h32M35 20l5 4-5 4"/>',
  gr_harpy: '<path d="M24 22c-6-8-14-10-20-8 4 2 6 5 6 8 4-1 8 0 14 4zM24 22c6-8 14-10 20-8-4 2-6 5-6 8-4-1-8 0-14 4z" class="fo"/><circle cx="24" cy="17" r="4"/><path d="M20 36l-2 6M24 36v6M28 36l2 6M24 26v10"/>',
  gr_athlete: '<path d="M16 40C8 34 7 22 13 12M32 40c8-6 9-18 3-28M20 42h8"/><path d="M12 30c-3 0-5-2-6-4 3 0 5 1 6 4zM11 22c-3-1-4-3-4-6 3 1 4 3 4 6zM14 14c-2-2-2-4-1-7 2 2 2 4 1 7zM36 30c3 0 5-2 6-4-3 0-5 1-6 4zM37 22c3-1 4-3 4-6-3 1-4 3-4 6zM34 14c2-2 2-4 1-7-2 2-2 4-1 7z" class="f"/>',
  gr_minotaur: '<path d="M14 16C8 15 5 10 6 5c2 4 5 6 10 6M34 16c6-1 9-6 8-11-2 4-5 6-10 6"/><path d="M14 14c3-2 17-2 20 0 1 8-1 14-4 20-2 4-10 4-12 0-3-6-5-12-4-20z" class="fo"/><path d="M19 22h2M27 22h2M21 40a3 3 0 0 0 6 0"/><circle cx="21" cy="33" r="1" class="f"/><circle cx="27" cy="33" r="1" class="f"/>',
  gr_medusa: '<circle cx="24" cy="27" r="8" class="fo"/><path d="M16 22c-5-2-7-7-5-11M19 18c-2-5 0-10 4-12M29 18c2-5 0-10-4-12M32 22c5-2 7-7 5-11M15 28c-5 1-8-2-9-5M33 28c5 1 8-2 9-5"/><path d="M21 26h1M26 26h1M21 31c2 1 4 1 6 0"/>',
  gr_muse: '<path d="M14 8c-4 6-2 16 4 20M34 8c4 6 2 16-4 20M12 8h6M30 8h6M15 12h18"/><path d="M18 28c0 6 2 10 6 10s6-4 6-10z" class="fo"/><path d="M21 13v19M24 13v20M27 13v19"/>',
  gr_pegasus: '<path d="M17 40V27a7 7 0 0 1 14 0v13M14 40h5M29 40h5"/><path d="M17 28c-6-1-11-5-13-11 4 1 7 1 9 0-1 3 1 6 4 8zM31 28c6-1 11-5 13-11-4 1-7 1-9 0 1 3-1 6-4 8z" class="fo"/>',
  gr_cyclops: '<path d="M6 26c6-9 30-9 36 0-6 9-30 9-36 0z" class="fo"/><circle cx="24" cy="26" r="6"/><circle cx="24" cy="26" r="2.5" class="f"/><path d="M10 14c8-5 20-5 28 0"/>',
  gr_bard: '<path d="M14 9h20a4 4 0 0 1 0 8M14 9a4 4 0 0 0 0 8v19a4 4 0 0 0 4 4h20a4 4 0 0 0 0-8H18v4"/><path d="M20 21h10M20 26h12M20 31h8"/>',
  gr_hydra: '<path d="M24 44V30c0-6-8-8-8-16M24 30c0-6 8-8 8-16M24 30V12M14 44h20"/><circle cx="16" cy="12" r="3" class="f"/><circle cx="32" cy="12" r="3" class="f"/><circle cx="24" cy="9" r="3" class="f"/>',
  gr_titan: '<circle cx="24" cy="15" r="10" class="fo"/><path d="M14 15h20M24 5c5 4 5 16 0 20M24 5c-5 4-5 16 0 20M13 20c-2 6 0 10 5 12l-2 10M35 20c2 6 0 10-5 12l2 10M18 32h12"/>',
  gr_chimera: '<path d="M24 8l3 5 5-2v6l6 1-3 5 4 4-5 3 2 6h-6l-2 6-4-4-4 4-2-6h-6l2-6-5-3 4-4-3-5 6-1v-6l5 2z" class="fo"/><circle cx="24" cy="25" r="7"/><path d="M21 24h1M26 24h1M22 28h4M36 36c4 2 8 0 8-4"/>',
  // Северяне
  no_ratatosk: '<path d="M30 40c8 0 12-6 12-14 0-8-6-14-12-12 4 2 6 6 4 10-2 3-6 2-8 0"/><path d="M14 40c-2-6 0-12 6-14l-2-6 5 3c4 0 6 4 6 8 0 5-3 9-8 9z" class="fo"/><circle cx="21" cy="25" r="1.2" class="f"/>',
  no_draugr: '<path d="M12 22a12 12 0 0 1 24 0c0 5-2 8-4 10v6H16v-6c-2-2-4-5-4-10z" class="fo"/><circle cx="19" cy="23" r="3" class="f"/><circle cx="29" cy="23" r="3" class="f"/><path d="M24 27l-2 4h4zM20 38v-3M24 38v-3M28 38v-3"/>',
  no_berserk: '<path d="M10 40L34 10M38 40L14 10"/><path d="M30 8c4-2 8 0 10 4-3 0-6 2-7 5zM18 8c-4-2-8 0-10 4 3 0 6 2 7 5z" class="fo"/>',
  no_valkyrie: '<path d="M14 30c0-8 4-14 10-14s10 6 10 14z" class="fo"/><path d="M12 30h24M24 30v8M14 24c-5-2-8-7-8-13 3 3 6 4 9 4M34 24c5-2 8-7 8-13-3 3-6 4-9 4"/>',
  no_svartalf: '<path d="M24 6c-9 6-13 16-13 34h26c0-18-4-28-13-34z" class="fo"/><path d="M17 40c0-10 3-16 7-18 4 2 7 8 7 18"/><path d="M20 28h2M26 28h2" stroke-width="3"/>',
  no_troll: '<path d="M12 42l16-24"/><path d="M26 20c-1-6 3-12 9-13 4 2 5 7 3 11-3 3-8 4-12 2z" class="fo"/><path d="M31 11l1 2M36 14l-1 2M30 17l1 1"/>',
  no_geri: '<path d="M12 8l6 10h12l6-10 2 14c0 8-6 16-14 18-8-2-14-10-14-18z" class="fo"/><path d="M19 24l3 2M29 24l-3 2M21 33l3 3 3-3"/>',
  no_volva: '<path d="M24 20v24M20 30h8M19 36h10"/><path d="M14 12c6-8 14-8 20 0-6 8-14 8-20 0z" class="fo"/><circle cx="24" cy="12" r="2.5" class="f"/>',
  no_jarl: '<path d="M8 14c4 18 18 26 32 22l-4-8C26 30 16 24 14 12z" class="fo"/><path d="M10 13c2-1 4-1 5 0M36 28l4 8M20 26l3-3M26 30l3-3"/>',
  no_sleipnir: '<path d="M16 42c0-10 2-18 8-24l-2-8 6 5c6 1 10 6 12 12l-4 3-6-3-2 15z" class="fo"/><circle cx="29" cy="18" r="1.3" class="f"/><path d="M20 22c-3 2-5 6-5 10"/>',
  no_firegiant: '<path d="M24 4c3 8 12 12 12 24a12 12 0 0 1-24 0c0-6 3-9 5-12 0 4 2 6 4 6-2-6 1-12 3-18z" class="fo"/><path d="M24 42c-4 0-6-3-6-6 0-4 3-6 6-10 3 4 6 6 6 10 0 3-2 6-6 6z"/>',
  no_norns: '<path d="M10 8h28M16 8c0 10 4 14 0 22s0 12 0 12M24 8c0 10-4 14 0 22s0 12 0 12M32 8c0 10 4 14 0 22s0 12 0 12"/>',
  no_fenrir: '<path d="M10 6l5 8h10l5-8 2 11c0 7-5 13-11 14-6-1-11-7-11-14z" class="fo"/><path d="M16 19l3 1M24 19l-3 1M23 30l4 4"/><ellipse cx="31" cy="37" rx="4" ry="2.6"/><ellipse cx="38" cy="41" rx="4" ry="2.6"/>',
  no_jormungand: '<path d="M38 18A16 16 0 1 1 30 9M33 22A10 10 0 1 1 28 15"/><path d="M30 9l6-1-2 6c-1 3-4 4-6 1z" class="f"/>',
  no_surt: '<path d="M24 4v30M18 34h12M24 34v8"/><path d="M24 4c6 6 8 12 4 18M24 8c-5 5-6 11-3 15" class="fo"/>',
  // Орден
  eg_scarab: '<ellipse cx="24" cy="27" rx="10" ry="12" class="fo"/><path d="M24 15v24M14 22l-6-3M14 30l-7 1M14 36l-5 4M34 22l6-3M34 30l7 1M34 36l5 4M19 15c0-4 10-4 10 0M20 12l-3-5M28 12l3-5"/>',
  eg_ushabti: '<path d="M18 10c0-4 12-4 12 0v6c0 4-2 6-2 6l4 20H16l4-20s-2-2-2-6z" class="fo"/><path d="M18 26h12M19 31h10M18 36h12M22 14h1M25 14h1"/>',
  eg_cat: '<path d="M12 6l6 10h12l6-10v18c0 8-5 14-12 16-7-2-12-8-12-16z" class="fo"/><path d="M17 23c1 1 3 1 4 0M27 23c1 1 3 1 4 0M22 31l2 2 2-2"/><circle cx="35" cy="35" r="2"/>',
  eg_priest: '<circle cx="24" cy="15" r="8" class="fo"/><path d="M24 27v13M17 26l-5 12M31 26l5 12M12 22l-7 7M36 22l7 7"/><circle cx="24" cy="41" r="1.6" class="f"/><circle cx="12" cy="38" r="1.6" class="f"/><circle cx="36" cy="38" r="1.6" class="f"/>',
  eg_mummy: '<path d="M14 18a10 12 0 0 1 20 0v14c0 6-4 10-10 10s-10-4-10-10z" class="fo"/><path d="M14 20l20-4M14 27l20-5M14 33l20-4M16 39l16-4"/><path d="M19 23h3M27 22h3" stroke-width="3"/>',
  eg_jackal: '<path d="M18 42V26c0-4 2-8 6-10l1-10 4 8 2-7 2 10c2 2 3 4 3 6l7 4-2 3-8-1-3 19z" class="fo"/><circle cx="30" cy="21" r="1.3" class="f"/>',
  eg_guard: '<path d="M20 42V12l4-6 4 6v30z" class="fo"/><path d="M14 42h20M22 18h4M22 24h4M22 30h4"/>',
  eg_uraeus: '<path d="M24 8c-7 0-10 6-10 12 0 5 4 9 8 11v4c0 4-6 4-8 7h20c-2-3-8-3-8-7v-4c4-2 8-6 8-11 0-6-3-12-10-12z" class="fo"/><path d="M21 15h1M26 15h1M24 20v4"/>',
  eg_sphinx: '<path d="M14 14c2-6 18-6 20 0l4 18H10z" class="fo"/><path d="M18 18c0 8 2 12 6 12s6-4 6-12M21 21h1M26 21h1M22 26h4M10 32l-2 10h32l-2-10M14 37h20"/>',
  eg_barque: '<path d="M4 30c8 8 32 8 40 0-4 2-36 2-40 0z" class="fo"/><circle cx="24" cy="17" r="6" class="fo"/><path d="M4 30c2-4 4-6 6-6M44 30c-2-4-4-6-6-6M24 23v7M8 41c4-2 8 2 12 0s8 2 12 0 8 2 12 0"/>',
  eg_isis: '<path d="M24 22c-4-2-6-6-6-9a6 6 0 0 1 12 0c0 3-2 7-6 9z" class="fo"/><path d="M24 22v20M16 28h16M14 30c-4 0-8-2-10-6 3 1 6 1 9 0M34 30c4 0 8-2 10-6-3 1-6 1-9 0"/>',
  eg_horus: '<path d="M6 20c8-8 28-8 36 0-8 6-28 6-36 0z" class="fo"/><circle cx="24" cy="18" r="4" class="f"/><path d="M8 11c10-4 22-4 32 0M20 26l-2 10c-1 4 4 6 6 3M26 25l8 9"/>',
  eg_bennu: '<path d="M30 6c-4 0-6 3-5 6l-9 2 9 1c0 6-4 10-10 14 8 2 16 0 20-6 2-5-1-10-3-11 2-2 1-6-2-6z" class="fo"/><path d="M14 31c-2 4-2 8 0 11M22 33c0 4 1 7 3 9M30 31c2 4 2 8 0 11"/>',
  eg_apep: '<path d="M8 36c0-6 8-6 16-6s16 0 16-6-8-6-16-6-12-2-12-6 6-6 14-6M8 36c0 4 6 6 16 6"/><path d="M34 6c4-1 7 1 7 4l-6 2z" class="f"/>',
  eg_colossus: '<path d="M12 12c4-6 20-6 24 0v10l4 20H8l4-20z" class="fo"/><path d="M17 16c0 10 2 18 7 18s7-8 7-18c-4-2-10-2-14 0zM20 22h2M26 22h2M22 29h4M22 34v6h4v-6"/>',
  // Эльфы
  sl_domovoy: '<path d="M8 22L24 8l16 14v20H8z" class="fo"/><circle cx="19" cy="28" r="2" class="f"/><circle cx="29" cy="28" r="2" class="f"/><path d="M20 35c2 2 6 2 8 0M30 12V6h4v9"/>',
  sl_kolobok: '<circle cx="24" cy="26" r="14" class="fo"/><circle cx="19" cy="23" r="1.6" class="f"/><circle cx="29" cy="23" r="1.6" class="f"/><path d="M18 30c3 4 9 4 12 0M12 9l2 3M24 5v4M36 9l-2 3"/>',
  sl_polevik: '<path d="M24 44V10"/><path d="M24 14c-4-1-6-4-6-8 4 1 6 4 6 8zM24 14c4-1 6-4 6-8-4 1-6 4-6 8zM24 22c-4-1-6-4-6-8 4 1 6 4 6 8zM24 22c4-1 6-4 6-8-4 1-6 4-6 8zM24 30c-4-1-6-4-6-8 4 1 6 4 6 8zM24 30c4-1 6-4 6-8-4 1-6 4-6 8z" class="fo"/>',
  sl_kikimora: '<path d="M8 42c2-10 2-20 0-30M14 42c1-8 1-14 4-20M40 42c-2-10-2-20 0-30M31 9l-7 30"/><ellipse cx="27.5" cy="24" rx="4" ry="7" class="fo" transform="rotate(13 27.5 24)"/>',
  sl_bannik: '<path d="M14 42l8-14"/><path d="M22 28c-2-6 2-14 10-16 2 6-2 14-10 16z" class="fo"/><path d="M30 4c-2 2 2 4 0 6M37 6c-2 2 2 4 0 6M23 4c-2 2 2 4 0 6"/>',
  sl_leshy: '<path d="M24 44V30M18 44l6-4 6 4"/><path d="M24 30c-10 0-16-6-14-14 2-6 8-10 14-10s12 4 14 10c2 8-4 14-14 14z" class="fo"/><circle cx="19" cy="18" r="1.6" class="f"/><circle cx="29" cy="18" r="1.6" class="f"/><path d="M20 24c3 2 5 2 8 0"/>',
  sl_rusalka: '<path d="M10 40c10 0 18-6 20-16l2-6"/><path d="M32 18c-4-2-6-8-4-12 3 2 5 4 6 7 2-3 5-4 8-5 0 5-3 9-8 10z" class="fo"/><path d="M14 34c2-2 4-2 6 0M19 30c2-2 4-2 6 0M23 25c2-2 4-2 5 0M4 44c4-2 8 2 12 0s8 2 12 0"/>',
  sl_bayun: '<path d="M8 38c0-8 6-14 16-14s16 6 16 14z" class="fo"/><path d="M14 26l2-6 4 5M34 26l-2-6-4 5M18 31c1 1 3 1 4 0M26 31c1 1 3 1 4 0"/><path d="M36 6a6 6 0 1 0 6 8 5 5 0 0 1-6-8z" class="f"/>',
  sl_bogatyr: '<path d="M24 4l3 6c6 2 9 7 9 14H12c0-7 3-12 9-14z" class="fo"/><path d="M12 24h24M24 24v8M14 24c0 10 4 16 10 18 6-2 10-8 10-18"/>',
  sl_sirin: '<circle cx="24" cy="14" r="5" class="fo"/><path d="M20 8l1-4 3 3 3-3 1 4M14 30c-6 0-10-4-10-8 4 2 8 2 12 0M34 30c6 0 10-4 10-8-4 2-8 2-12 0"/><path d="M24 19c-6 0-10 6-10 12 0 6 4 10 10 10s10-4 10-10-4-12-10-12z" class="fo"/>',
  sl_vodyanoy: '<path d="M14 17a10 10 0 0 1 20 0c0 10-4 16-10 18-6-2-10-8-10-18z" class="fo"/><path d="M19 17h2M27 17h2M18 27c2 4 4 6 6 8 2-2 4-4 6-8M4 41c4-3 8 3 12 0s8 3 12 0 8 3 12 0 6 3 8 1"/>',
  sl_firebird: '<path d="M24 44c0-12 0-22 4-32M14 18c-4-2-6-6-6-10M36 20c4-2 6-6 6-10"/><path d="M28 12c-10 2-14 10-12 18 2 6 10 8 14 2 4-6 2-16-2-20z" class="fo"/><ellipse cx="25" cy="24" rx="3" ry="5" class="f"/>',
  sl_gorynych: '<path d="M24 44c0-6-1-10-4-14M24 44c0-6 1-10 4-14M24 44V24M10 20l-3-2M38 20l3-2M24 11V6"/><path d="M14 30c-6-2-8-8-6-12 3 1 6 0 8-2 2 4 2 10-2 14zM34 30c6-2 8-8 6-12-3 1-6 0-8-2-2 4-2 10 2 14zM24 24c-4-3-5-8-3-13 2 1 4 1 6 0 2 5 1 10-3 13z" class="fo"/>',
  sl_koschei: '<path d="M24 6c-8 0-13 12-13 20a13 13 0 0 0 26 0c0-8-5-20-13-20z" class="fo"/><path d="M14 38L36 14"/><circle cx="35" cy="15" r="1.6"/>',
  sl_svyatogor: '<path d="M4 42L18 18l6 8 6-14 14 30z" class="fo"/><path d="M27 12l3-6 3 6M14 26l4-4 4 4"/>',
  // призванные
  tk_head: '<path d="M10 30c0-8 6-14 14-14h6c6 0 10 4 10 8s-4 8-10 8H24" class="fo"/><circle cx="30" cy="22" r="1.6" class="f"/><path d="M40 26l4 2-4 2M14 40c0-6 4-8 10-8"/>',
  tk_skel: '<circle cx="10" cy="10" r="3" class="fo"/><circle cx="38" cy="10" r="3" class="fo"/><circle cx="10" cy="38" r="3" class="fo"/><circle cx="38" cy="38" r="3" class="fo"/><path d="M12 12l24 24M36 12L12 36"/>',
  tk_ice: '<path d="M24 6v36M8 15l32 18M8 33l32-18M20 9l4 4 4-4M20 39l4-4 4 4"/>',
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

// звёзды уровня
function tierPips(t) { return '<span class="pips">' + '<i></i>'.repeat(t) + '</span>'; }

// карточка существа: m — существо (или данные из журнала боя); opts.cls — дополнительные классы
// длинные имена на маленькой карточке не помещаются — на ней короткое, полное — в подробностях
const SHORT_NAME = {
  gr_slayer: 'Победитель', no_winterking: 'Зимний', no_jotun: 'Ётун', eg_grandmaster: 'Магистр', sl_mothertree: 'Древо', sl_queen: 'Королева',
  jp_deathrider: 'Всадник', jp_plague: 'Чума', az_witchqueen: 'Ведьма', az_demon: 'Демон', ce_elements: 'Стихии', ce_tower: 'Башня',
  cn_diamond: 'Алмазный', cn_patriarch: 'Патриарх', me_treasury: 'Казна', me_merchantking: 'Купец', pe_eldest: 'Праотец', pe_golden: 'Золотой',
  in_moongiant: 'Исполин', in_alpha: 'Альфа', po_ghostship: 'Корабль', ne_titan: 'Титан',
  gr_satyr: 'Шут', gr_spartan: 'Колючий', gr_centaur: 'Лучник', gr_harpy: 'Трубач', gr_minotaur: 'Латник', gr_medusa: 'Арбалетчик',
  gr_muse: 'Менестрель', gr_midas: 'Казначей', gr_pegasus: 'Грифон', gr_cyclops: 'Требушет', gr_talos: 'Доспехи', gr_asclepius: 'Хирург',
  gr_coach: 'Маршал', gr_hydra: 'Комендант', gr_titan: 'Король', gr_chimera: 'Рыцарь', no_ratatosk: 'Белка', no_draugr: 'Мертвец',
  no_svartalf: 'Шаман', no_troll: 'Тролль', no_einherjar: 'Павший', no_eir: 'Травница', no_geri: 'Волк', no_volva: 'Провидица',
  no_jarl: 'Ярл', no_mimir: 'Мудрец', no_dwarf: 'Кузнец', no_frost: 'Морозный', no_sleipnir: 'Скакун', no_firegiant: 'Великан',
  no_herald: 'Вестник', no_fenrir: 'Волчище', no_jormungand: 'Змей', no_surt: 'Пламя', tk_skel: 'Дух воина', eg_scarab: 'Мученик',
  eg_ushabti: 'Щитник', eg_cat: 'Кошка', eg_mummy: 'Брат', eg_jackal: 'Поводырь', eg_thoth: 'Монах', eg_guard: 'Страж',
  eg_uraeus: 'Каратель', eg_sphinx: 'Наставник', eg_canopic: 'Мощи', eg_scorpion: 'Скорпион', eg_barque: 'Колокол',
  eg_isis: 'Святая', eg_khepri: 'Аббат', eg_physician: 'Сестра', eg_horus: 'Сокол', eg_apep: 'Архангел', eg_colossus: 'Изваяние',
  sl_domovoy: 'Улей', sl_polevik: 'Колос', sl_kikimora: 'Дриада', sl_bannik: 'Следопыт', sl_leshy: 'Древень', sl_skazitel: 'Сказитель',
  sl_rusalka: 'Дева озера', sl_bogatyr: 'Часовой', sl_emelya: 'Меняла', sl_sirin: 'Сова', sl_vodyanoy: 'Князь', sl_volkh: 'Невидимка',
  sl_firebird: 'Лань', sl_gorynych: 'Стрелок', sl_koschei: 'Вечный', sl_svyatogor: 'Владыка', jp_tanuki: 'Упырь', jp_kappa: 'Барабанщик',
  jp_komainu: 'Псарь', jp_kitsune: 'Склеп', jp_zashiki: 'Могила', jp_kamaitachi: 'Призрак', jp_nekomata: 'Раздутый',
  jp_tsukumo: 'Кости', jp_nue: 'Колосс', jp_tsuchigumo: 'Паук', jp_umibozu: 'Повелитель', tk_inu: 'Пёс', az_eagle: 'Ворон',
  az_ahuizotl: 'Кот', az_novice: 'Ученица', az_jaguar: 'Жаба', az_pochteca: 'Торговка', az_ocelot: 'Сипуха', az_highpriest: 'Старшая',
  az_xolotl: 'Душеед', az_tzitzimitl: 'Бес', az_xipe: 'Карга', az_huitzil: 'Шабаш', az_mictlan: 'Колдун', az_coatlicue: 'Праматерь',
  az_tezcat: 'Зеркало', ce_sprite: 'Искорка', ce_novice: 'Ученик', ce_hound: 'Гончая', ce_bard: 'Бард', ce_selkie: 'Совёнок',
  ce_shoemaker: 'Свитки', ce_bramble: 'Терновник', ce_mourner: 'Ледяной', ce_kelpie: 'Огненный', ce_runes: 'Книжник',
  ce_sidhe: 'Иллюзия', ce_hillgiant: 'Голем', ce_hero: 'Чародей', ce_cauldron: 'Котёл', ce_horned: 'Волшебник', cn_carp: 'Гномик',
  cn_monk: 'Рудокоп', cn_lion: 'Бородач', cn_carver: 'Ювелир', cn_monkey: 'Козёл', cn_claygd: 'Каменный', cn_terracotta: 'Ветеран',
  cn_scholar: 'Рунописец', cn_crane: 'Лекарь', cn_turtle: 'Привратник', cn_tiger: 'Воевода', cn_azure: 'Наковальня',
  cn_king: 'Подгорный', cn_guardian: 'Горный', cn_nian: 'Предок', me_bull: 'Мул', me_caravan: 'Караван', me_wild: 'Охранник',
  me_scorpion: 'Отравитель', me_cedar: 'Стражник', me_gate: 'Ярмарка', me_lamassu: 'Лев', me_builder: 'Глава', me_lion: 'Богач',
  me_tiamat: 'Банкир', me_victor: 'Принц', pe_light: 'Кобольд', pe_lion: 'Ящер', pe_carpet: 'Крылозмей', pe_glutton: 'Обжора',
  pe_peri: 'Дымок', pe_ghoul: 'Пещерный', pe_chick: 'Нянька', pe_cupbearer: 'Укротитель', pe_keeper: 'Логово', pe_manydiv: 'Двуглав',
  pe_whitediv: 'Белый', pe_knight: 'Красный', pe_simurgh: 'Драконица', pe_mountain: 'Древний', in_vanara: 'Щенок', in_apsara: 'Жрица',
  in_kurma: 'Медведь', in_yaksha: 'Скупщик', in_narasimha: 'Вепрь', in_airavata: 'Вожак', in_yogi: 'Отшельник', in_vamana: 'Матёрый',
  in_parashu: 'Рысь', in_garuda: 'Охотник', in_rama: 'Волхв', in_kalki: 'Зверь', po_crab: 'Краб', po_honu: 'Черепаха',
  po_waka: 'Шлюпка', po_moo: 'Кок', po_mano: 'Акула', po_volcano: 'Фрегат', po_whale: 'Кит', ne_egg: 'Яйцо', ne_golem: 'Глиняный',
  ne_seeker: 'Искатель', ne_bog: 'Слизень', ne_dawn: 'Звонарь', ne_thief: 'Вор', ne_dusk: 'Фонарщик', ne_spring: 'Родник',
  no_norns: 'Пряхи', ne_briar: 'Шипастый', sp_wind: 'Ветер', sp_bless: 'Благослов.', sp_relic: 'Реликвия', sp_venom: 'Яд',
  sp_horn: 'Рог', sp_hymn: 'Песнь', sp_olympia: 'Смотр', sp_rune: 'Знак', sp_ankh: 'Вода', sp_barque: 'Обет', sp_apple: 'Яблоко',
  sp_dusk: 'Заря', sp_cranes: 'Подъём', sp_parade: 'Пляска', sp_knife: 'Нож', sp_altar: 'Алтарь', sp_mistletoe: 'Свиток',
  sp_pendant: 'Кольцо', sp_mandate: 'Печать', sp_tablet: 'Грамота', sp_ishtar: 'Ворота', sp_lamp: 'Голод', sp_jamshid: 'Пиршество',
  sp_shiva: 'Охота', sp_conch: 'Раковина', sp_wave: 'Цунами',
};
// свойства, которые срабатывают сами (в бою или в таверне) — значок «молния» на карточке
const FX_HOOKS = ['soc', 'friendDie', 'hurt', 'shieldLost', 'eot', 'sot', 'afterPlay', 'sum', 'sumR', 'gone', 'sacr', 'hand', 'cast', 'bought', 'roll', 'ate', 'healed', 'morph', 'afterAtt'];
const FX_IDS = ['gr_bard', 'no_norns', 'az_mictlan', 'ne_dawn', 'ne_dusk', 'ce_bard', 'ce_archdruid', 'pe_whitediv'];
function cardHTML(m, opts) {
  opts = opts || {};
  const c = CARD[m.id];
  if (c.spell) {
    // заклинание: цена вместо атаки и здоровья
    return `<div class="card spell tr-sp${opts.cls ? ' ' + opts.cls : ''}" data-u="${m.u}" data-id="${c.id}">`
      + `<div class="art">${cardArt(c.id)}</div><div class="tier">${tierPips(c.tier)}</div>`
      // заклинание фракции (правила версии 8) — её знак в углу; на существо — значок цели
      + (c.tr ? `<div class="trb tr-${c.tr}" title="${esc((TRIBES[c.tr] || {}).name || '')}">${glyph('t_' + c.tr)}</div>` : '')
      + (c.tg ? `<div class="tgt" title="На выбранное существо">${glyph('i_target')}</div>` : '')
      + ((nm) => `<div class="nm${nm.length > 8 ? ' nl' : ''}">${esc(nm)}</div>`)(SHORT_NAME[c.id] || c.name)
      + `<div class="scost">${c.cost}</div></div>`;
  }
  const kw = m.kw || {};
  const icons = [];
  if (kw.poison) icons.push('k_poison');
  if (kw.reborn) icons.push('k_reborn');
  if (kw.wind) icons.push('k_wind');
  if (kw.thorns) icons.push('k_thorns');
  if (kw.split) icons.push('k_split');
  if (kw.regen) icons.push('k_regen');
  if (c.morph) icons.push('k_morph');
  if (c.merge) icons.push('k_merge');
  if (hasDr(m)) icons.push('k_dr');
  else if (FX_HOOKS.some((h) => c.fx[h]) || FX_IDS.includes(c.id)) icons.push('k_fx');
  const base = { atk: c.atk * (m.g ? 2 : 1), hp: c.hp * (m.g ? 2 : 1) };
  const cls = ['card', 'tr-' + c.tribe, m.g ? 'gold' : '', kw.taunt ? 'taunt' : '', kw.shield ? 'shield' : '', kw.reborn ? 'rb' : '', kw.poison ? 'ps' : '', kw.wind ? 'wd' : '', kw.stealth ? 'sth' : '', kw.thorns ? 'thn' : '', c.token ? 'token' : '', opts.cls || ''].filter(Boolean).join(' ');
  return `<div class="${cls}" data-u="${m.u}" data-id="${c.id}">`
    + `<div class="art">${cardArt(c.id)}</div>`
    + (c.token ? '' : `<div class="tier">${tierPips(c.tier)}</div>`)
    + (icons.length ? `<div class="kws">${icons.slice(0, 3).map((k) => glyph(k)).join('')}</div>` : '')
    + (m.rel && m.rel.length ? `<div class="rlc" title="Реликвии: ${esc(m.rel.map((x) => RELIC[x.id] ? RELIC[x.id].name : '').join(', '))}">${glyph('i_relic')}${m.rel.length > 1 ? `<b>${m.rel.length}</b>` : ''}</div>` : '')
    + `<div class="trb" title="${esc((TRIBES[c.tribe] || {}).name || '')}">${glyph('t_' + c.tribe)}</div>`
    + ((nm) => `<div class="nm${nm.length > 8 ? ' nl' : ''}">${esc(nm)}</div>`)(SHORT_NAME[c.id] || c.name)
    + `<div class="st atk${m.atk > base.atk ? ' up' : m.atk < base.atk ? ' down' : ''}">${m.atk}</div>`
    + `<div class="st hp${m.hp > base.hp ? ' up' : m.hp < base.hp ? ' down' : ''}">${m.hp}</div>`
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
  if (m.mg && m.mg.length) t += (t ? ' ' : '') + `<span class="muted">Слиты: ${m.mg.map((x) => esc(CARD[x.id].name) + (x.g ? ' (золотое)' : '')).join(', ')}.</span>`;
  return t;
}
