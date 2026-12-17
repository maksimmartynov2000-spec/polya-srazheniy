// ===================== ЦВЕТНЫЕ РИСУНКИ =====================
// Карточка (стиль D «Цветная карта», 17.12.2026): вся карта цвета мифологии, существо — тот же знак из GLYPH,
// но «наклейкой»: толстая белая кайма с тенью, тело одним цветом, жирный контур и один акцент. Сцен на карточках нет.
// Герой: поясной портрет из частей — лицо, волосы, борода, головной убор, одежда и свой предмет (знак героя).
// Сцены мифологий — фон портретов героев; рисуются один раз и подключаются фоном через CSS (data:-адрес).

// ---------- сцены мифологий (120×96) ----------
const SCENE = {
  gr: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FC6EC"/><stop offset="1" stop-color="#F3E2B8"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="96" cy="22" r="11" fill="#FFF3C4"/>'
    + '<path d="M0 62h120v34H0z" fill="#3E88BF"/><path d="M0 66c10-2 20 2 30 0s20-2 30 0 20 2 30 0 20-2 30 0" stroke="#9CD3F2" stroke-width="1.5" fill="none"/>'
    + '<path d="M0 74c18-10 40-12 58-6v28H0z" fill="#C9B27E"/><path d="M62 96c4-16 26-24 58-22v22z" fill="#A9935F"/>'
    + '<path d="M70 50h36v-3H70zM68 47l20-9 20 9z" fill="#F7F1E3"/><path d="M72 50h3v14h-3zM79 50h3v14h-3zM86 50h3v14h-3zM93 50h3v14h-3zM100 50h3v14h-3z" fill="#F7F1E3"/><path d="M69 64h38v3H69z" fill="#E4DAC4"/>'
    + '<path d="M14 72c0-8 2-12 1-18M15 58c-5-3-9-2-11 1 4 1 7 1 11-1zM15 56c4-4 9-4 11-2-3 2-7 3-11 2z" stroke="#5E6B3A" stroke-width="1.6" fill="#7E8F4C"/>',
  no: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F2340"/><stop offset="1" stop-color="#2D5878"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/>'
    + '<path d="M-5 34C20 14 40 40 64 22s40 8 62-6" stroke="#5FE3A6" stroke-width="9" fill="none" opacity=".35"/><path d="M-5 30C22 12 44 36 66 18s36 6 60-8" stroke="#9CF5C8" stroke-width="2.5" fill="none" opacity=".55"/>'
    + '<circle cx="18" cy="12" r=".9" fill="#fff"/><circle cx="40" cy="8" r=".7" fill="#fff"/><circle cx="88" cy="40" r=".8" fill="#fff"/><circle cx="108" cy="28" r=".7" fill="#fff"/>'
    + '<path d="M0 70l22-30 14 16 18-28 22 30 14-14 30 26v26H0z" fill="#5C7A97"/><path d="M22 40l6 8-3-1-3 4-3-5-3 2zM54 28l7 10-4-2-3 4-3-4-4 2zM90 42l5 6-3-1-2 3-2-3-3 1z" fill="#EEF6FF"/>'
    + '<path d="M0 82c30-8 70-8 120-2v16H0z" fill="#E4EEF6"/>'
    + '<path d="M10 84l5-14 5 14zM100 86l6-17 6 17zM88 86l4-11 4 11z" fill="#1E3B33"/>',
  eg: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2A45A"/><stop offset="1" stop-color="#FCE3A3"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="34" cy="30" r="15" fill="#FFF0B3"/><circle cx="34" cy="30" r="20" fill="#FFF0B3" opacity=".3"/>'
    + '<path d="M58 70l24-36 24 36z" fill="#D9A256"/><path d="M82 34l24 36H90z" fill="#B97F3A"/><path d="M96 72l12-18 12 18z" fill="#C98F45"/><path d="M40 72l12-17 12 17z" fill="#D2994D"/>'
    + '<path d="M0 70c20-6 40-4 62 2s40 4 58-2v26H0z" fill="#E9C27A"/><path d="M0 84c30-8 60 2 120-6v18H0z" fill="#D6A85E"/>',
  sl: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9D4F0"/><stop offset="1" stop-color="#EAF4DC"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/>'
    + '<path d="M62 60V46h12v14z" fill="#F4EBDD"/><path d="M68 30c-6 6-7 11-5 16h10c2-5 1-10-5-16z" fill="#3E9C7E"/><path d="M68 26v4" stroke="#C9973A" stroke-width="1.4"/><path d="M76 60V50h8v10z" fill="#F4EBDD"/><path d="M80 40c-4 4-5 7-3 10h6c2-3 1-6-3-10z" fill="#C9973A"/>'
    + '<path d="M0 62c30-6 80-6 120 0v34H0z" fill="#7DB35A"/><path d="M0 76c40-8 80-6 120-2v22H0z" fill="#5E9A44"/>'
    + '<path d="M10 0h5v78h-5zM104 0h5v80h-5zM24 10h3v62h-3z" fill="#F6F3EA"/><path d="M10 14h3M12 30h3M10 48h4M106 20h3M104 42h3M106 60h3M24 28h2M25 46h2" stroke="#2D2A26" stroke-width="1.6"/>'
    + '<path d="M2 6c8 4 14 2 22 6M96 4c8 4 16 2 24 8" stroke="#6CA54A" stroke-width="6" stroke-linecap="round" fill="none" opacity=".8"/>',
  jp: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7C9C9"/><stop offset="1" stop-color="#FFF1E2"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="90" cy="26" r="14" fill="#E2483B"/>'
    + '<path d="M20 70l30-42c3-3 7-3 10 0l30 42z" fill="#5B79A8"/><path d="M42 40l8-12c3-3 7-3 10 0l8 12-5-2-4 3-4-3-4 3-4-3z" fill="#fff"/>'
    + '<path d="M0 72c30-6 80-6 120 0v24H0z" fill="#8FB86A"/><path d="M0 84c40-6 80-4 120 0v12H0z" fill="#6F9C50"/>'
    + '<path d="M4 50h30M6 56h26" stroke="#C7322A" stroke-width="3"/><path d="M10 50v34M28 50v34" stroke="#C7322A" stroke-width="3"/><path d="M2 48c10 2 24 2 34 0" stroke="#3A2A24" stroke-width="2.5" fill="none"/>'
    + '<path d="M104 60c-4 4-10 4-14 2 2-4 8-6 14-2zM112 72c-4 2-8 0-10-2 4-2 8-2 10 2z" fill="#F4A6B8"/>',
  az: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#57C3B5"/><stop offset="1" stop-color="#E8F0C0"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="24" cy="20" r="10" fill="#FFE6A0"/>'
    + '<path d="M50 72V62h40v10zM54 62v-9h32v9zM58 53v-9h24v9zM62 44v-8h16v8z" fill="#B88C5C"/><path d="M50 62h40M54 53h32M58 44h24" stroke="#8C6740" stroke-width="1.5"/><path d="M66 36v-6h8v6z" fill="#C7432D"/><path d="M68 72V48h4v24z" fill="#8C6740"/>'
    + '<path d="M0 70c30-4 80-4 120 0v26H0z" fill="#4C9A4A"/>'
    + '<path d="M0 40c10 0 18 8 20 20-8-6-14-6-20-4zM0 60c12-4 22 2 26 12H0zM120 36c-10 2-16 10-16 22 6-6 12-8 16-6zM120 58c-14-2-22 6-24 14h24z" fill="#2F7A3A"/>',
  ce: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#AFC6C0"/><stop offset="1" stop-color="#E6EBD9"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><path d="M0 26c20-6 40 2 60-2s40-8 60-2" stroke="#fff" stroke-width="7" fill="none" opacity=".5"/>'
    + '<path d="M0 64c20-16 46-18 66-8s38 2 54-6v46H0z" fill="#6FA86A"/><path d="M0 80c30-10 70-6 120-8v24H0z" fill="#4E8B4E"/>'
    + '<path d="M44 66V46h7v20zM56 66V42h8v24zM69 66V47h7v19zM42 46h36v-5H42z" fill="#8E9A9A"/><path d="M44 66V46h2v20zM56 66V42h2v24z" fill="#B4BEBE"/>'
    + '<path d="M96 62l6-22 6 22z" fill="#8E9A9A"/>',
  cn: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6D7B0"/><stop offset="1" stop-color="#DDEDE4"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="96" cy="20" r="9" fill="#F28C5A" opacity=".85"/>'
    + '<path d="M0 66c4-24 10-34 16-34s8 16 12 22c4-18 10-28 16-28s10 20 14 40z" fill="#9EC2B4"/><path d="M60 70c4-20 8-30 14-30s8 12 10 18c4-14 8-22 14-22s12 18 22 34z" fill="#7FAE9C"/>'
    + '<path d="M0 64c40 6 80-6 120 2" stroke="#fff" stroke-width="6" fill="none" opacity=".55"/>'
    + '<path d="M0 74c40-6 80-6 120 0v22H0z" fill="#5F927C"/>'
    + '<path d="M22 74V58h10v16z" fill="#B23A2E"/><path d="M16 58h22l-4-4H20zM18 54h18l-4-4H22zM20 50h14l-3-4h-8z" fill="#2E3A34"/><path d="M27 46v-4" stroke="#2E3A34" stroke-width="1.5"/>',
  me: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E5A9E"/><stop offset=".55" stop-color="#F0A266"/><stop offset="1" stop-color="#F9D9A0"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="26" cy="46" r="10" fill="#FFE1A8"/><circle cx="20" cy="12" r=".8" fill="#fff"/><circle cx="60" cy="8" r=".8" fill="#fff"/><circle cx="100" cy="14" r=".8" fill="#fff"/>'
    + '<path d="M52 74V64h52v10zM58 64v-9h40v9zM64 55v-9h28v9zM70 46v-8h16v8z" fill="#A8643A"/><path d="M74 74V40h8v34z" fill="#8A4E2A"/>'
    + '<path d="M0 72c30-4 80-4 120 0v24H0z" fill="#D7A867"/>'
    + '<path d="M16 76c0-12 1-20 4-30" stroke="#6A4A2A" stroke-width="2" fill="none"/><path d="M20 46c-6-4-12-2-14 2 5 0 10 0 14-2zM20 46c6-4 12-4 14 0-5 1-10 1-14 0zM20 46c-2-6-6-8-10-8 2 4 6 6 10 8zM20 46c2-6 6-8 10-8-2 4-6 6-10 8z" fill="#3E6B3A"/>',
  pe: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#173F6B"/><stop offset="1" stop-color="#3F8FB0"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><path d="M92 14a9 9 0 1 0 6 16 11 11 0 0 1-6-16z" fill="#FFE9A8"/><circle cx="20" cy="14" r=".9" fill="#fff"/><circle cx="46" cy="22" r=".7" fill="#fff"/><circle cx="70" cy="10" r=".8" fill="#fff"/>'
    + '<path d="M30 72V50h60v22z" fill="#E8D2A8"/><path d="M44 50c0-12 8-20 16-22 8 2 16 10 16 22z" fill="#2FA3A0"/><path d="M60 28v-5" stroke="#E0A526" stroke-width="1.6"/>'
    + '<path d="M36 72V60c0-4 6-6 6 0v12zM56 72V58c0-5 8-5 8 0v14zM78 72V60c0-4 6-6 6 0v12z" fill="#7A4A2A"/><path d="M26 72V40h6v32zM88 72V40h6v32z" fill="#E8D2A8"/><path d="M25 40l4-8 4 8zM87 40l4-8 4 8z" fill="#2FA3A0"/>'
    + '<path d="M0 72c30-4 80-4 120 0v24H0z" fill="#C9A06A"/>',
  ne: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B4A2E"/><stop offset="1" stop-color="#A47A4C"/></linearGradient><radialGradient id="l" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#FFD98A" stop-opacity=".7"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><rect width="120" height="96" fill="url(#l)"/>'
    + '<path d="M0 10h120v6H0zM0 40h120v3H0z" fill="#4A3220"/><path d="M14 0v96M106 0v96" stroke="#4A3220" stroke-width="5"/>'
    + '<path d="M0 74h120v22H0z" fill="#5A3C24"/><path d="M0 74h120" stroke="#C99A5A" stroke-width="2"/>'
    + '<path d="M28 74v-8h8v8zM88 74v-10h10v10z" fill="#8A5A30"/><path d="M90 64c0-3 6-3 6 0" stroke="#E0A526" stroke-width="2" fill="none"/>',
  sp: '<defs><radialGradient id="s" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#C66AA8"/><stop offset="1" stop-color="#3A1640"/></radialGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/><circle cx="60" cy="48" r="34" stroke="#FFE07A" stroke-width="1" fill="none" opacity=".6"/><circle cx="60" cy="48" r="28" stroke="#FFE07A" stroke-width=".6" stroke-dasharray="2 3" fill="none" opacity=".6"/>'
    + '<circle cx="20" cy="16" r="1" fill="#fff"/><circle cx="100" cy="20" r="1.2" fill="#fff"/><circle cx="96" cy="78" r=".9" fill="#fff"/><circle cx="24" cy="76" r=".8" fill="#fff"/><circle cx="60" cy="8" r=".8" fill="#fff"/>',
};
const sceneURL = (t) => 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96" preserveAspectRatio="xMidYMid slice">${SCENE[t] || SCENE.ne}</svg>`) + '")';

// фоны — одним стилем на всю страницу
(function sceneStyles() {
  if (typeof document === 'undefined') return;
  let css = '';
  for (const t of Object.keys(SCENE)) {
    css += `.hp-port.tr-${t} { background: ${sceneURL(t)} center / cover; }\n`;
  }
  const st = document.createElement('style');
  st.id = 'scenes';
  st.textContent = css;
  document.head.appendChild(st);
})();

// ---------- краски существ ----------
// [тело, заливка, акцент]; контур — тёмный, кайма — светлая
const PAL = {
  fire: ['#E8612C', '#FFB347', '#FFE36E'], ice: ['#5FB2DE', '#D6F1FF', '#2F6FB8'], gold: ['#D99A1E', '#FFD96A', '#B5401C'],
  stone: ['#8E8170', '#D2C3A8', '#E0A526'], clay: ['#B9774A', '#E9B88A', '#6E3B16'], bronze: ['#B86E2E', '#E9A866', '#2E8F8A'],
  wolf: ['#6E7987', '#C3CAD3', '#E8B83A'], snake: ['#3F9B4A', '#A9DA70', '#E8B83A'], dark: ['#4E3F7A', '#A596D6', '#7CF0C8'],
  water: ['#2580B8', '#8FD6F0', '#F4E6A8'], forest: ['#4E8A32', '#A9D06A', '#8A5A2A'], bird: ['#C8402F', '#F2A03D', '#FFE07A'],
  night: ['#2E3550', '#7484B8', '#F2C84A'], warrior: ['#A8362E', '#F0C29A', '#E0A526'], maiden: ['#C95C8C', '#FBD7C4', '#6A3E9C'],
  horse: ['#8A5A34', '#F1E6D2', '#3B6EA8'], jade: ['#1F9A62', '#9FE6BE', '#E0A526'], sun: ['#E8901E', '#FFE27A', '#D9452B'],
  royal: ['#6E3A96', '#D8B8EC', '#E8B83A'], sand: ['#C08A3E', '#F2D49A', '#2F6FB0'], brown: ['#7E5030', '#D3A273', '#E8B83A'],
  trade: ['#2F7AA6', '#EAD5A8', '#C0392B'], spirit: ['#4FA8BC', '#E2F6F8', '#9B5BE0'], storm: ['#3F62B0', '#B0C8F2', '#FFE36E'],
  smoke: ['#3B3B4C', '#9A9AB2', '#B46BF0'], white: ['#8C98A8', '#FFFFFF', '#E0A526'], pink: ['#D45B92', '#FFC6DD', '#4E9A4A'],
  red: ['#C0392B', '#F6A07A', '#2E3550'], teal: ['#2E8F8A', '#A8E2D8', '#E0A526'], magic: ['#9A3F78', '#F0B4DC', '#FFE07A'],
  linen: ['#9C8456', '#F1E3BE', '#2F6FB0'], sea: ['#1F5F8A', '#6FC0D8', '#E8613C'], bone: ['#7C7468', '#EFE8DA', '#C0392B'],
};
// по смыслу имени; первое совпадение
const PAL_RULES = [
  [/огн|пламен|огонёк|жар-|фонар|огнед/, 'fire'], [/лед|льд/, 'ice'], [/нефрит/, 'jade'], [/золот|клад|реликв/, 'gold'],
  [/медн/, 'bronze'], [/терракот|колосс|камен|исполин гор|горный|голем/, 'stone'], [/глин|гончар|сосуд/, 'clay'],
  [/мумия|писец/, 'linen'], [/костян|мертв|павш|тень|тьм|бессмертн|кошка-демон/, 'dark'], [/дэв|гуль|пожират|демон/, 'smoke'],
  [/дым|обсидиан|зеркал/, 'smoke'], [/буря|гром|ветр/, 'storm'], [/морск|кракен|черепах/, 'sea'], [/вод|речн|русал|тюлен|карп/, 'water'],
  [/змей|змеё|змея|кобр|гидр|змеевлас|змееплеч/, 'snake'], [/ворон/, 'night'], [/птиц|сокол|орёл|цапл|колибри|сирин|симург|фэнхуан|птенец/, 'bird'],
  [/волк|волч|пёс|пес|волкодав/, 'wolf'], [/шакал|кот|кошк|лев|ягуар|сфинкс|загадк/, 'sand'], [/тигр|обезьян/, 'white'],
  [/дух|призрак|сон|фея|провид|прорица/, 'spirit'], [/дерев|лес|леший|поле|кедр|друид|кикимор/, 'forest'],
  [/солн|звонар|утрен|света/, 'sun'], [/царь|император|король|владык|вождь|ярл|верховн/, 'royal'],
  [/купец|торгов|караван|картограф|кладоискат|алхимик|учён|бард|сказит|глашат|виночерп|башмач|лентя/, 'trade'],
  [/дева|жриц|плакальщ|муз|пряхи|хранительниц/, 'maiden'], [/конь|олень|бык|единорог|цилин|сивк/, 'horse'],
  [/воин|богатыр|витяз|щитонос|берсерк|ярост|великан|тролль|страж|наставник|бегун|победит|дикар/, 'warrior'],
];
const TRIBE_PAL = { gr: 'bronze', no: 'ice', eg: 'sand', sl: 'red', jp: 'pink', az: 'teal', ce: 'forest', cn: 'jade', me: 'clay', pe: 'teal', ne: 'trade', sp: 'magic' };
// где имя подсказывает плохо — вручную
const PAL_ID = {
  gr_hoplite: 'bronze', gr_titan: 'stone', gr_cyclops: 'brown', gr_chimera: 'fire', gr_medusa: 'snake', gr_midas: 'gold', gr_coach: 'warrior', gr_head: 'snake',
  no_jormungand: 'sea', no_fenrir: 'wolf', no_mimir: 'spirit', no_dwarf: 'bronze', no_svartalf: 'brown', no_ratatosk: 'red', no_skel: 'bone', no_shade: 'dark', no_draugr: 'dark',
  eg_scarab: 'teal', eg_khepri: 'gold', eg_apep: 'dark', eg_uraeus: 'gold', eg_barque: 'sun', eg_ushabti: 'teal', eg_canopic: 'clay', eg_isis: 'maiden', eg_bennu: 'water',
  sl_kolobok: 'gold', sl_domovoy: 'brown', sl_bannik: 'clay', sl_gorynych: 'snake', sl_koschei: 'bone', sl_firebird: 'fire', sl_bayun: 'night', sl_vodyanoy: 'water', sl_emelya: 'red',
  jp_kitsune: 'fire', jp_tanuki: 'brown', jp_kappa: 'forest', jp_tsukumo: 'red', jp_raiju: 'storm', jp_nue: 'night', jp_ryujin: 'sea', jp_umibozu: 'sea', jp_kirin: 'gold', jp_komainu: 'stone', jp_inu: 'stone', jp_hito: 'spirit', jp_zashiki: 'pink',
  az_quetzal: 'teal', az_tzitzimitl: 'dark', az_xolotl: 'night', az_ahuizotl: 'water', az_eagle: 'bird', az_jaguar: 'sand', az_mictlan: 'bone', az_coatlicue: 'snake', az_pochteca: 'trade',
  ce_selkie: 'sea', ce_kelpie: 'water', ce_cauldron: 'bronze', ce_runes: 'stone', ce_horned: 'forest', ce_mourner: 'spirit', ce_hound: 'wolf',
  cn_carp: 'gold', cn_lion: 'red', cn_azure: 'sea', cn_nian: 'red', cn_fenghuang: 'fire', cn_turtle: 'night', cn_king: 'gold', cn_qilin: 'jade',
  me_tiamat: 'sea', me_bull: 'bronze', me_gate: 'snake', me_scorpion: 'brown', me_wind: 'storm', me_cedar: 'forest', me_storm: 'storm',
  pe_carpet: 'red', pe_whitediv: 'white', pe_simurgh: 'bird', pe_light: 'sun', pe_keeper: 'fire', pe_cupbearer: 'gold', pe_horse: 'horse', pe_knight: 'warrior',
  ne_egg: 'linen', ne_dragon: 'fire', ne_kraken: 'sea', ne_djinn: 'spirit', ne_manticore: 'red', ne_norns: 'maiden', ne_dusk: 'night',
  sp_venom: 'snake', sp_wind: 'storm', sp_coin: 'gold', sp_relic: 'gold', sp_feast: 'red', sp_amulet: 'teal', sp_horn: 'bronze', sp_omen: 'night', sp_plan: 'trade', sp_bless: 'sun',
};
const INK = '#2A1B10';
function cardPal(id) {
  const c = CARD[id];
  if (!c) return PAL.trade;
  if (PAL_ID[id]) return PAL[PAL_ID[id]];
  const nm = c.name.toLowerCase();
  for (const [re, p] of PAL_RULES) if (re.test(nm)) return PAL[p];
  return PAL[TRIBE_PAL[c.spell ? 'sp' : c.tribe]] || PAL.trade;
}
// раскрашенный знак: кайма → цвет тела под линиями → сами линии и заливки
function colorGlyph(key, pal, cls) {
  const g = GLYPH[key];
  if (!g) return '';
  const [c1, c2, c3] = pal;
  return `<svg class="gl cg ${cls || ''}" viewBox="0 0 48 48" aria-hidden="true" style="--c1:${c1};--c2:${c2};--c3:${c3};--ink:${INK}">`
    + `<g class="cg-h">${g}</g><g class="cg-u">${g}</g><g class="cg-o">${g}</g></svg>`;
}
// Рисунок карточки — картинка (SVG data:-адрес), а не живой SVG: браузер растрирует её один раз и держит готовой,
// а на экране вместо сотни узлов с тенью — один <img>. Так перерисовка таверны и полёты карточек заметно легче.
// Все рисунки заранее прогреваются при запуске (preloadArt в 95-boot).
const ART_URL = new Map();
function artURL(id) {
  let u = ART_URL.get(id);
  if (u) return u;
  const g = GLYPH[id];
  if (!g) return '';
  const [c1, , c3] = cardPal(id);
  // стиль D (17.12.2026): «наклейка» — толстая белая кайма с тенью, тело одним цветом, жирный контур, один акцент
  const css = `*{stroke-linecap:round;stroke-linejoin:round}.h *{stroke:#fff;stroke-width:10.5;fill:none}.h .fo,.h .f{fill:#fff}`
    + `.u *{stroke:${c1};stroke-width:6;fill:none}.u .fo,.u .f{fill:${c1}}`
    + `.o *{stroke:${INK};stroke-width:2.7;fill:none}.o .fo{fill:${c1}}.o .f{fill:${c3};stroke:${INK};stroke-width:1.8}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 60 60"><style>${css}</style>`
    + `<filter id="d" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.4" stdDeviation="1.1" flood-color="#000" flood-opacity=".35"/></filter>`
    + `<g filter="url(#d)"><g class="h">${g}</g></g><g class="u">${g}</g><g class="o">${g}</g></svg>`;
  u = 'data:image/svg+xml,' + encodeURIComponent(svg);
  ART_URL.set(id, u);
  return u;
}
function cardArt(id) { const u = artURL(id); return u ? `<img class="gl cg ci" src="${u}" alt="" draggable="false" decoding="async">` : ''; }
// заранее: все рисунки карточек и сцены мифологий — декодировать в фоне, по нескольку за раз, пока идёт заставка или пользователь в меню.
// Возвращает обещание «всё раскодировано» (его ждёт заставка, 95-boot); без requestIdleCallback (Safari) — кусочками по ~8 мс.
const ART_WARM = [];
function preloadArt() {
  if (preloadArt.p) return preloadArt.p;
  if (typeof Image !== 'function') return (preloadArt.p = Promise.resolve());
  const urls = Object.keys(SCENE).map((t) => sceneURL(t).slice(5, -2)).concat(Object.keys(CARD).map(artURL).filter(Boolean));
  const idle = window.requestIdleCallback || ((f) => setTimeout(() => { const t0 = Date.now(); f({ timeRemaining: () => Math.max(0, 8 - (Date.now() - t0)) }); }, 30));
  const wait = [];
  let i = 0;
  preloadArt.p = new Promise((done) => {
    const step = (dl) => {
      for (let k = 0; i < urls.length && (k < 4 || (dl && dl.timeRemaining() > 4)); k++, i++) {
        const im = new Image();
        im.decoding = 'async';
        im.src = urls[i];
        ART_WARM.push(im);
        if (im.decode) wait.push(im.decode().catch(() => {}));
      }
      if (i < urls.length) idle(step, { timeout: 400 });
      else Promise.all(wait).then(done, done);
    };
    idle(step, { timeout: 400 });
  });
  return preloadArt.p;
}

// ---------- портреты героев ----------
// кожа, волосы, одежда; голова — человек или особая (шакал, ибис, сокол); волосы, борода, убор, предмет — знак героя
const SKIN = { l: '#F6D3B5', o: '#E2B48A', t: '#C98E5E', b: '#9A6440', g: '#EBC79A', p: '#D7E4EA' };
const HAIR = { blk: '#24201F', brn: '#5A3620', red: '#A8452A', bln: '#E6C36A', gry: '#C9C4BC', wht: '#F2F0EA', dkb: '#3A2A1E' };
const HERO_LOOK = {
  hercules: { skin: 'o', hair: 'brn', hs: 'curly', beard: 'full', cloth: '#C98E3E', hat: 'lion' },
  athena: { skin: 'l', hair: 'brn', hs: 'long', cloth: '#E8E2D2', hat: 'helmGr', crest: '#C0392B' },
  odin: { skin: 'l', hair: 'gry', hs: 'long', beard: 'long', cloth: '#3B4A6B', hat: 'hood', patch: true },
  thor: { skin: 'l', hair: 'red', hs: 'long', beard: 'full', cloth: '#9A2E26', hat: 'helmWing' },
  hel: { skin: 'p', hair: 'blk', hs: 'long', cloth: '#2E2A3E', hat: 'none', half: true },
  ra: { head: 'falcon', cloth: '#E8D9A8', hat: 'sun' },
  anubis: { head: 'jackal', cloth: '#E8D9A8', hat: 'collar' },
  isis: { skin: 't', hair: 'blk', hs: 'bob', cloth: '#F1E6C8', hat: 'throne' },
  babayaga: { skin: 'g', hair: 'gry', hs: 'none', cloth: '#6B4A2E', hat: 'scarf', nose: true },
  veles: { skin: 'o', hair: 'dkb', hs: 'long', beard: 'full', cloth: '#5A6A3A', hat: 'antlers' },
  amaterasu: { skin: 'l', hair: 'blk', hs: 'long', cloth: '#C7322A', hat: 'rays' },
  susanoo: { skin: 'l', hair: 'blk', hs: 'topknot', beard: 'short', cloth: '#2F4D7A', hat: 'none' },
  izanami: { skin: 'p', hair: 'blk', hs: 'long', cloth: '#5A4A6E', hat: 'veil' },
  tonatiuh: { skin: 't', hair: 'blk', hs: 'bob', cloth: '#E0A526', hat: 'feathers', fc: ['#E8C23A', '#E8612C', '#C0392B'] },
  tlaloc: { skin: 'b', hair: 'blk', hs: 'bob', cloth: '#2E8F8A', hat: 'goggles' },
  xochiquetzal: { skin: 't', hair: 'blk', hs: 'long', cloth: '#D45B92', hat: 'flowers' },
  hermes: { skin: 'o', hair: 'bln', hs: 'curly', cloth: '#3B7FC4', hat: 'petasos' },
  freya: { skin: 'l', hair: 'bln', hs: 'braids', cloth: '#5E9A4A', hat: 'circlet' },
  thoth: { head: 'ibis', cloth: '#E8D9A8', hat: 'moon' },
  sadko: { skin: 'l', hair: 'bln', hs: 'short', beard: 'short', cloth: '#2F6FB0', hat: 'fur' },
  morrigan: { skin: 'p', hair: 'blk', hs: 'long', cloth: '#2A2E3A', hat: 'crowhood' },
  dagda: { skin: 'o', hair: 'red', hs: 'short', beard: 'long', cloth: '#4E8A4E', hat: 'none' },
  nuwa: { skin: 'l', hair: 'blk', hs: 'bun', cloth: '#E0C26A', hat: 'pins' },
  jadeemperor: { skin: 'l', hair: 'blk', hs: 'short', beard: 'long', cloth: '#E0A526', hat: 'mian' },
  gilgamesh: { skin: 't', hair: 'blk', hs: 'curly', beard: 'curly', cloth: '#A8643A', hat: 'band' },
  enki: { skin: 't', hair: 'gry', hs: 'curly', beard: 'curly', cloth: '#2580B8', hat: 'horncrown' },
  rostam: { skin: 'o', hair: 'blk', hs: 'short', beard: 'mous', cloth: '#8A2E2E', hat: 'helmSpike' },
  scheherazade: { skin: 'o', hair: 'blk', hs: 'long', cloth: '#2FA3A0', hat: 'tiara' },
};

function heroArt(id) {
  const L = HERO_LOOK[id];
  if (!L) return glyph('h_' + id);
  const ink = INK;
  const sk = SKIN[L.skin] || SKIN.o, hr = HAIR[L.hair] || HAIR.brn, cl = L.cloth;
  const P = [];
  const p = (d, fill, extra) => P.push(`<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round" ${extra || ''}/>`);
  // волосы сзади
  if (!L.head) {
    if (L.hs === 'long') p('M14 20c-2 10-1 18-3 24h26c-2-6-1-14-3-24-2-10-18-10-20 0z', hr);
    if (L.hs === 'braids') { p('M15 22c-3 8-2 14-4 20l5 1c2-6 1-13 2-19zM33 22c3 8 2 14 4 20l-5 1c-2-6-1-13-2-19z', hr); }
    if (L.hs === 'bob') p('M14 22c-1 6 0 9 1 11h18c1-2 2-5 1-11-2-10-18-10-20 0z', hr);
    if (L.hs === 'bun') p('M24 4a5 5 0 1 1 0 9 5 5 0 0 1 0-9z', hr);
  }
  // плечи и одежда
  p('M4 48c1-8 7-13 13-14h14c6 1 12 6 13 14z', cl);
  P.push(`<path d="M18 34l6 7 6-7" fill="none" stroke="${ink}" stroke-width="1.1" opacity=".55"/>`);
  if (L.hat === 'lion') p('M8 40c2-6 6-8 9-8M40 40c-2-6-6-8-9-8', '#C98E3E');
  // голова
  if (L.head === 'jackal') {
    p('M20 26h8v9h-8z', '#2B2622');
    p('M16 22c0-6 4-10 8-10l4-10 2 11c3 2 4 5 4 8l8 6-4 3-8-2c-2 3-10 3-12-2z', '#2B2622');
    p('M27 3l2 10-4-1z', '#C9973A', 'stroke-width=".6"');
    P.push(`<circle cx="27" cy="19" r="1.3" fill="#F2C84A"/>`);
  } else if (L.head === 'falcon') {
    p('M20 26h8v9h-8z', '#7A5230');
    p('M15 21c0-8 5-12 10-12s9 4 9 10c0 3-1 5-3 6l3 6-6-2c-4 2-10 1-12-3-1-2-1-3-1-5z', '#8A5E36');
    p('M31 25l3 6-5-3z', '#E8B83A');
    P.push(`<path d="M22 20c2 2 6 2 8-1" fill="none" stroke="#1E1A18" stroke-width="1.6"/><circle cx="27" cy="18" r="1.4" fill="#F2C84A" stroke="${ink}" stroke-width=".6"/>`);
  } else if (L.head === 'ibis') {
    p('M21 26h7v9h-7z', '#F2EEE6');
    p('M16 20c0-6 4-10 9-10s8 4 8 9c0 3-2 5-4 6-5 2-11 1-13-5z', '#F2EEE6');
    P.push(`<path d="M31 18c5 2 9 8 11 14" fill="none" stroke="#1E1A18" stroke-width="2.4" stroke-linecap="round"/><circle cx="26" cy="17" r="1.3" fill="${ink}"/><path d="M16 18c2-4 6-6 10-6" fill="none" stroke="#1E1A18" stroke-width="2"/>`);
  } else {
    p('M20 26h8v9h-8z', sk, 'filter="brightness(.9)"');
    p('M16.5 19c0-6 3.3-10 7.5-10s7.5 4 7.5 10c0 6-3 11-7.5 11s-7.5-5-7.5-11z', sk);
    if (L.half) P.push(`<path d="M24 9c4.2 0 7.5 4 7.5 10 0 6-3 11-7.5 11z" fill="#3B3550" opacity=".85"/><circle cx="27.5" cy="19.5" r="1.6" fill="#7CF0C8"/>`);
    // глаза, брови, рот
    const ey = 19.5;
    P.push(`<ellipse cx="20.8" cy="${ey}" rx="1.1" ry="1.3" fill="${ink}"/>`);
    if (!L.half) P.push(L.patch ? `<path d="M25.5 18h4M24 16.5l8-3" stroke="${ink}" stroke-width="1.6"/><rect x="25.6" y="17.8" width="3.6" height="2.8" rx="1" fill="${ink}"/>` : `<ellipse cx="27.2" cy="${ey}" rx="1.1" ry="1.3" fill="${ink}"/>`);
    P.push(`<path d="M19 16.6c1-.6 2.2-.6 3.2 0${L.half ? '' : 'M25.8 16.6c1-.6 2.2-.6 3.2 0'}" fill="none" stroke="${hr}" stroke-width="1.1" stroke-linecap="round"/>`);
    P.push(`<path d="M22.4 25.2c1 .7 2.2.7 3.2 0" fill="none" stroke="#9A3A2A" stroke-width="1.1" stroke-linecap="round"/>`);
    if (L.nose) p('M24 19c1 3 3 5 1 6-1 .5-2 0-2-1z', sk);
    P.push(`<circle cx="19.6" cy="22.6" r="1.2" fill="#E88A7A" opacity=".35"/><circle cx="28.4" cy="22.6" r="1.2" fill="#E88A7A" opacity=".35"/>`);
    // борода
    if (L.beard === 'full') p('M16.8 21c1 6 3 11 7.2 11s6.2-5 7.2-11c-1 3-3 4-4 4-1-1-5-1-6.4 0-1 0-3-1-4-4z', hr);
    if (L.beard === 'long') p('M17 21c0 8 3 16 7 18 4-2 7-10 7-18-1 3-3 4-4 4-1-1-5-1-6 0-1 0-3-1-4-4z', hr);
    if (L.beard === 'curly') { p('M17 22c0 6 2 12 7 13 5-1 7-7 7-13-1 2-3 3-4 3-1-1-5-1-6 0-1 0-3-1-4-3z', hr); P.push(`<path d="M20 28h8M20.5 31h7" stroke="#6B5A4A" stroke-width=".8" stroke-dasharray="1.2 1.2"/>`); }
    if (L.beard === 'short') p('M17.5 23c1 4 3 7 6.5 7s5.5-3 6.5-7c-2 1.5-3 2-4 1.5-1.5-.6-3.5-.6-5 0-1 .5-2 0-4-1.5z', hr);
    if (L.beard === 'mous') p('M20 24.2c1.6-1 2.8-1 4-.2 1.2-.8 2.4-.8 4 .2-1.6 1.6-2.8 1-4 .6-1.2.4-2.4 1-4-.6z', hr);
    // волосы спереди
    if (L.hs === 'long' || L.hs === 'braids' || L.hs === 'bob' || L.hs === 'bun') p('M16.3 18c0-7 3.5-10.5 7.7-10.5s7.7 3.5 7.7 10.5c-2-3-5-5-7.7-5.5-2.7.5-5.7 2.5-7.7 5.5z', hr);
    if (L.hs === 'short') p('M16.4 17c0-6 3.4-9 7.6-9s7.6 3 7.6 9c-2-2-4-3-7.6-3s-5.6 1-7.6 3z', hr);
    if (L.hs === 'curly') P.push(`<path d="M16.2 18c-1-3 0-6 2-7 0-2 2-4 4-3 1-2 4-2 5 0 2-1 4 1 4 3 2 1 3 4 2 7-1-2-3-3-4-3-1 1-3 1-4 0-1 1-3 1-4 0-2 0-4 1-5 3z" fill="${hr}" stroke="${ink}" stroke-width="1.2"/>`);
    if (L.hs === 'topknot') { p('M16.4 17c0-6 3.4-9 7.6-9s7.6 3 7.6 9c-2-2-4-3-7.6-3s-5.6 1-7.6 3z', hr); p('M21.5 8.5c0-3 5-3 5 0z', hr); }
  }
  // головной убор
  const H = L.hat;
  if (H === 'lion') { p('M12 20c0-11 6-16 12-16s12 5 12 16c-2-4-6-7-12-7s-10 3-12 7z', '#C98E3E'); P.push(`<circle cx="19" cy="9" r="1" fill="${ink}"/><circle cx="29" cy="9" r="1" fill="${ink}"/>`); }
  if (H === 'helmGr') { p('M15 18c0-7 4-11 9-11s9 4 9 11h-3c-1-3-3-5-6-5s-5 2-6 5z', '#D99A3E'); p('M18 7c2-4 10-4 12 0l-2 1c-2-2-6-2-8 0z', L.crest); }
  if (H === 'hood') p('M13 24c0-12 5-18 11-18s11 6 11 18l-3 8c0-10-3-17-8-17s-8 7-8 17z', '#3B4A6B');
  if (H === 'helmWing') { p('M15.5 16c0-6 4-9 8.5-9s8.5 3 8.5 9z', '#9AA6B2'); p('M15 13c-4-2-7-6-7-9 3 1 5 3 7 6zM33 13c4-2 7-6 7-9-3 1-5 3-7 6z', '#F2F0EA'); }
  if (H === 'sun') { P.push(`<circle cx="24" cy="5.5" r="5" fill="#E8613C" stroke="${ink}" stroke-width="1.1"/>`); p('M17 9c2 2 4 3 7 3s5-1 7-3l-2 3c-2 1-3 1-5 1s-3 0-5-1z', '#3FA06A'); }
  if (H === 'collar' || L.head === 'falcon' || L.head === 'ibis') p('M14 36c3 3 6 4 10 4s7-1 10-4l2 3c-3 3-7 5-12 5s-9-2-12-5z', '#2E8F8A');
  if (H === 'throne') p('M19 3h10v3h-3v3h-4V6h-3z', '#E0A526');
  if (H === 'throne') p('M16 14c2-4 5-5 8-5s6 1 8 5c-2-1-5-2-8-2s-6 1-8 2z', '#2E8F8A');
  if (H === 'scarf') { p('M13 24c0-12 5-18 11-18s11 6 11 18l1 6c-2 0-4-1-5-3 0-8-3-13-7-13s-7 5-7 13c-1 2-3 3-5 3z', '#B23A2E'); P.push(`<circle cx="19" cy="10" r="1" fill="#F2E6A8"/><circle cx="24" cy="8" r="1" fill="#F2E6A8"/><circle cx="29" cy="10" r="1" fill="#F2E6A8"/>`); }
  if (H === 'antlers') { P.push(`<path d="M17 11c-3-3-5-6-5-9M15 8c-2 0-4-1-5-2M31 11c3-3 5-6 5-9M33 8c2 0 4-1 5-2" fill="none" stroke="#C9A06A" stroke-width="2.2" stroke-linecap="round"/><path d="M17 11c-3-3-5-6-5-9M31 11c3-3 5-6 5-9" fill="none" stroke="${ink}" stroke-width=".6"/>`); }
  if (H === 'rays') { for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.1125); const x1 = 24 + Math.cos(a) * 12, y1 = 18 + Math.sin(a) * 12, x2 = 24 + Math.cos(a) * 18, y2 = 18 + Math.sin(a) * 18; P.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#F2B83A" stroke-width="2.4" stroke-linecap="round"/>`); } P.push(`<circle cx="24" cy="8.5" r="2" fill="#E8613C" stroke="${ink}" stroke-width=".8"/>`); }
  if (H === 'veil') p('M13 26c0-13 5-19 11-19s11 6 11 19l-2 6c0-11-3-18-9-18s-9 7-9 18z', '#E8E4F0', 'opacity=".85"');
  if (H === 'feathers') { const fc = L.fc; for (let i = 0; i < 7; i++) { const x = 12 + i * 4, c = fc[i % 3]; p(`M${x + 2} 13c-2-4-2-8 0-11 2 3 2 7 0 11z`, c, 'stroke-width=".8"'); } p('M15 15c2-2 5-3 9-3s7 1 9 3l-1 2H16z', '#2E8F8A'); }
  if (H === 'goggles') { P.push(`<circle cx="20.8" cy="19.5" r="3" fill="none" stroke="#2E8F8A" stroke-width="2"/><circle cx="27.2" cy="19.5" r="3" fill="none" stroke="#2E8F8A" stroke-width="2"/>`); p('M21 26l1 3 1-2 1 2 1-2 1 2 1-3z', '#FFFFFF', 'stroke-width=".6"'); p('M15 14c2-4 5-6 9-6s7 2 9 6c-3-1-6-2-9-2s-6 1-9 2z', '#3FA06A'); }
  if (H === 'flowers') { for (const [x, y, c] of [[17, 10, '#FFC6DD'], [21, 7.5, '#F2B83A'], [25.5, 7, '#D45B92'], [30, 9, '#FFC6DD']]) P.push(`<circle cx="${x}" cy="${y}" r="2.6" fill="${c}" stroke="${ink}" stroke-width=".8"/><circle cx="${x}" cy="${y}" r=".9" fill="#E8B83A"/>`); }
  if (H === 'petasos') { p('M12 13c0-3 6-5 12-5s12 2 12 5c-4 1-8 1-12 1s-8 0-12-1z', '#E0C26A'); p('M10 10c-3-2-5-5-5-8 3 1 5 3 7 6zM38 10c3-2 5-5 5-8-3 1-5 3-7 6z', '#FFFFFF', 'stroke-width=".9"'); }
  if (H === 'circlet') P.push(`<path d="M16.6 14c2-1.5 4.6-2.4 7.4-2.4s5.4.9 7.4 2.4" fill="none" stroke="#E0A526" stroke-width="1.8"/><circle cx="24" cy="11.6" r="1.4" fill="#C0392B" stroke="${ink}" stroke-width=".6"/>`);
  if (H === 'moon') { p('M19 5a6 6 0 0 0 10 0 5 5 0 0 1-10 0z', '#F2F0EA'); P.push(`<circle cx="24" cy="4" r="2.6" fill="#F2E6A8" stroke="${ink}" stroke-width=".8"/>`); }
  if (H === 'fur') { p('M15 15c0-5 4-8 9-8s9 3 9 8z', '#C0392B'); p('M14 15c3-1 6-1.5 10-1.5s7 .5 10 1.5v3c-3-1-6-1.5-10-1.5s-7 .5-10 1.5z', '#7A5A3A'); }
  if (H === 'crowhood') { p('M12 26c0-14 6-21 12-21s12 7 12 21l-3 6c0-11-3-18-9-18s-9 7-9 18z', '#2A2E3A'); P.push(`<path d="M24 5c-2 3-4 4-6 4M24 5c2 3 4 4 6 4" fill="none" stroke="#7484B8" stroke-width=".8"/>`); }
  if (H === 'pins') P.push(`<path d="M18 7l12 3M19 11l11-5" stroke="#E0A526" stroke-width="1.4" stroke-linecap="round"/><circle cx="30" cy="10" r="1.4" fill="#C0392B"/><circle cx="30" cy="6" r="1.3" fill="#1F9A62"/>`);
  if (H === 'mian') { p('M12 9h24l-2 3H14z', '#2A2E3A'); p('M18 12h12v3H18z', '#E0A526'); for (const x of [13.5, 16, 32, 34.5]) P.push(`<path d="M${x} 12v6" stroke="#1F9A62" stroke-width="1.2" stroke-dasharray="1.2 .8"/>`); }
  if (H === 'band') P.push(`<path d="M16.5 14c2-1 4.5-1.5 7.5-1.5s5.5.5 7.5 1.5" fill="none" stroke="#E0A526" stroke-width="2.4"/><path d="M16.5 14c2-1 4.5-1.5 7.5-1.5s5.5.5 7.5 1.5" fill="none" stroke="${ink}" stroke-width=".5" stroke-dasharray="1 1.4"/>`);
  if (H === 'horncrown') { p('M16 15c0-6 3-9 8-9s8 3 8 9z', '#2580B8'); P.push(`<path d="M16.5 13c3-2 5-2 7.5-1M31.5 13c-3-2-5-2-7.5-1M17 10c3-2 4.5-2 7-1M31 10c-3-2-4.5-2-7-1" fill="none" stroke="#E0A526" stroke-width="1.3"/>`); }
  if (H === 'helmSpike') { p('M15.5 16c0-6 4-9 8.5-9s8.5 3 8.5 9z', '#B8BEC6'); p('M23 7l1-6 1 6z', '#B8BEC6'); p('M15.5 16h17v2h-17z', '#E0A526', 'stroke-width=".7"'); }
  if (H === 'mukut') { p('M16.4 15l1.2-8.5 3 2.6L24 2l3.4 7.1 3-2.6 1.2 8.5c-2-1-4.8-1.6-7.6-1.6s-5.6.6-7.6 1.6z', '#E0A526'); P.push(`<circle cx="24" cy="10" r="1.6" fill="${L.crest || '#C0392B'}" stroke="${ink}" stroke-width=".6"/><path d="M17 13.4c2-.9 4.4-1.3 7-1.3s5 .4 7 1.3" fill="none" stroke="${ink}" stroke-width=".7"/>`); }
  if (H === 'tiara') { P.push(`<path d="M16.8 14c2-1.2 4.6-2 7.2-2s5.2.8 7.2 2" fill="none" stroke="#E0A526" stroke-width="1.6"/><path d="M24 12l-1.6-3 1.6-1.6 1.6 1.6z" fill="#C0392B" stroke="${ink}" stroke-width=".5"/>`); p('M18 26c2 2 4 3 6 3s4-1 6-3v6c-2 1-4 1.5-6 1.5s-4-.5-6-1.5z', '#F2F0EA', 'opacity=".9" stroke-width=".7"'); }
  // предмет — знак героя, маленький, внизу справа
  const attr = GLYPH['h_' + id] ? `<g class="hattr" transform="translate(29.5 29.5) scale(.38)"><circle cx="24" cy="24" r="22" fill="#FFF8E8" stroke="${ink}" stroke-width="2.4"/><g class="cg-o" style="--ink:${ink};--c2:${cl};--c3:${ink}">${GLYPH['h_' + id]}</g></g>` : '';
  return `<svg class="gl hart" viewBox="0 0 48 48" aria-hidden="true">${P.join('')}${attr}</svg>`;
}
