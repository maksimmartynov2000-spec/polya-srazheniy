// ===================== ВИД КАРТОЧЕК (22.12.2026) =====================
// Карточка: рамка цвета фракции, в окне — сцена фракции в её же цветах, поверх — существо-«наклейка» с объёмом (artSVG в 43-color).
// Сцены и рисунки растрируются один раз при запуске (preloadArt): на экране — готовые картинки, а не живой SVG,
// поэтому полёты и перерисовка таверны не заставляют телефон рисовать их заново.

// ---------- сцены окна карточки (100×84): небо, дальний план, ближний план, свет ----------
const CSC_SKY = {
  no: ['#0B4353', '#45C3CF'],
  jp: ['#2B1454', '#A877E6'], az: ['#33500F', '#BFE063'], ce: ['#053D38', '#37CFA8'], cn: ['#45200A', '#F79A3E'],
  me: ['#B72C63', '#FFD0B8'], pe: ['#3D0C12', '#FF8145'], in: ['#1F1610', '#A5764A'],
  rb: ['#141F1C', '#5E8A5C'], va: ['#1B0716', '#A83252'],
  ne: ['#545C6E', '#D3D9E2'], sp: ['#3B1246', '#D763B2'], it: ['#6B2446', '#F0A9B4'],
};
const CSC = {
  no: '<path d="M-4 22Q18 4 40 18T84 10t22 4" stroke="#8DFFD9" stroke-width="7" fill="none" opacity=".32"/><path d="M-4 17Q18-1 40 13T84 5t22 4" stroke="#D0FFEF" stroke-width="2" fill="none" opacity=".6"/>'
    + '<circle cx="12" cy="8" r=".8" fill="#fff"/><circle cx="50" cy="6" r=".7" fill="#fff"/><circle cx="90" cy="20" r=".9" fill="#fff"/><circle cx="30" cy="27" r=".7" fill="#fff"/>'
    + '<path d="M0 62l16-26 11 14 17-28 18 30 13-16 25 28v20H0z" fill="#2F8596"/><path d="M16 36l5 8-3-1-3 4-2-5-3 2zM44 22l7 12-4-2-3 5-4-5-4 3zM75 36l6 8-4-1-2 3-2-3-4 2z" fill="#F2FFFF"/>'
    + '<path d="M0 66q50-7 100 0v18H0z" fill="#1B6473"/><path d="M8 68h30M50 70h40M20 74h24M62 76h30" stroke="#7FE0E0" stroke-width="1.1" opacity=".5"/>'
    + '<path d="M4 84l7-22 7 22zM86 84l6-20 7 20zM16 84l5-13 5 13z" fill="#0A3440"/>',
  jp: '<circle cx="66" cy="26" r="17" fill="#F1E3FF"/><circle cx="60" cy="22" r="3" fill="#CDB0EE"/><circle cx="72" cy="31" r="4" fill="#CDB0EE"/><circle cx="66" cy="26" r="24" fill="#E3C8FF" opacity=".22"/>'
    + '<path d="M14 84Q18 52 10 34M13 46Q4 38 2 26M12 40q10-6 14-18M20 30l8-2M5 34l-5-1" stroke="#1B0B38" stroke-width="3" fill="none" stroke-linecap="round"/>'
    + '<path d="M0 66q28-10 54-4t46-5v27H0z" fill="#4B2A83"/><path d="M36 68V55q5-7 10 0v13zM76 66V50q6-8 12 0v16z" fill="#2A1457"/><path d="M41 55v7M38 58h6M82 50v8M79 53h6" stroke="#8E63CC" stroke-width="1.3"/>'
    + '<path d="M0 76q26-7 52-1t48-2v11H0z" fill="#1F0D42"/><path d="M-4 70q20-5 40 0t44-2 24 2" stroke="#D8BFF8" stroke-width="3" fill="none" opacity=".35"/>',
  az: '<circle cx="24" cy="20" r="11" fill="#F6FFC4"/><circle cx="24" cy="20" r="17" fill="#F0FFA8" opacity=".22"/><path d="M0 60q22-14 46-6t54-10v40H0z" fill="#6E9A24"/>'
    + '<path d="M62 62V42l-6 2 18-20 17 17-5 0 2 19z" fill="#2C4210"/><path d="M80 26v-7h5v13z" fill="#2C4210"/><path d="M84 17q4-3 1-7 5-3 2-8" stroke="#DDF29A" stroke-width="2" fill="none" opacity=".6"/><path d="M70 52v-8h7v8z" fill="#FFE27A"/><path d="M73.5 44v8M70 48h7" stroke="#2C4210" stroke-width="1"/>'
    + '<path d="M66 62v10M84 60v12" stroke="#2C4210" stroke-width="3"/><path d="M0 72q24-8 50-2t50-3v17H0z" fill="#34500F"/>'
    + '<path d="M10 78v-8M22 80v-6" stroke="#E8F6B8" stroke-width="2.4"/><path d="M4 71q6-9 12 0zM17 75q5-7 10 0z" fill="#E2584A"/><circle cx="38" cy="76" r="2" fill="#C9F06A" opacity=".8"/><circle cx="46" cy="72" r="1.3" fill="#C9F06A" opacity=".8"/>',
  ce: '<g fill="none" stroke="#B8FFE8"><circle cx="50" cy="36" r="30" stroke-width="1.2" opacity=".55"/><circle cx="50" cy="36" r="24" stroke-width=".8" stroke-dasharray="3 4" opacity=".7"/><path d="M50 6l26 45H24zM50 66L24 21h52z" stroke-width=".9" opacity=".45"/></g>'
    + '<g fill="#E6FFF6"><circle cx="12" cy="12" r="1"/><circle cx="88" cy="16" r="1.2"/><circle cx="24" cy="34" r=".8"/><circle cx="92" cy="40" r=".9"/><path d="M14 30l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM82 28l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/></g>'
    + '<path d="M80 84V50l-4-3 10-18 10 18-4 3v34z" fill="#063A33"/><path d="M84 58v-6h4v6z" fill="#FFE68A"/><path d="M4 84V62l-3-2 8-14 8 14-3 2v22z" fill="#08493F"/><path d="M7 68v-5h4v5z" fill="#FFE68A"/>'
    + '<path d="M0 76q50-9 100 0v8H0z" fill="#042E29"/>',
  cn: '<path d="M0 0h100v16L90 34l-6-16-9 14-7-16-9 9-8-9-11 15-7-15-9 19-8-15L8 32 0 20z" fill="#2B1206"/><circle cx="50" cy="62" r="30" fill="#FFC46A" opacity=".35"/>'
    + '<path d="M0 84V40l10 9 6 16 9 19zM100 84V36L88 48l-5 17-9 19z" fill="#3A1A08"/><path d="M0 72h100v12H0z" fill="#6B2E0A"/><path d="M12 76q18-6 36-1t42-2" stroke="#FFD35A" stroke-width="3.5" fill="none"/><path d="M12 76q18-6 36-1t42-2" stroke="#FFF6C8" stroke-width="1.2" fill="none"/>'
    + '<path d="M12 72l3-14 5 5 2 9zM80 72l2-11 5-6 4 17z" fill="#59E0F0"/><path d="M15 58l1 14M87 55l-1 17" stroke="#D8FBFF" stroke-width="1.2"/><g fill="#FFE08A"><circle cx="34" cy="48" r="1.1"/><circle cx="64" cy="42" r="1.3"/><circle cx="72" cy="56" r="1"/><circle cx="28" cy="60" r="1"/></g>',
  me: '<circle cx="50" cy="44" r="18" fill="#FFF0C8" opacity=".8"/><path d="M0 62V42l9-10 9 10v-8l7-9 7 9v20h8V38l10-12 10 12v14h8V34l8-10 8 10v6l8-8 8 9v21z" fill="#D25A85"/><path d="M0 70V54l8-8 10 10v6h64v-7l10-9 8 8v16z" fill="#97224F"/>'
    + '<g fill="#FFE27A"><path d="M6 58h4v5H6zM90 56h4v5h-4zM48 42h4v5h-4zM24 40h3v4h-3zM74 40h3v4h-3z"/></g><path d="M-2 14Q26 32 50 20t52-2" stroke="#7A1A40" stroke-width="1.2" fill="none"/><path d="M10 20l7 3-5 6zM26 25l7 0-3 7zM44 23l7-2-2 7zM62 18l7 0-3 7zM80 18l7 2-5 6z" fill="#FFF0D8"/>'
    + '<path d="M0 72h100v12H0z" fill="#6E1638"/><path d="M0 72h100" stroke="#FFB9A8" stroke-width="1.2"/><path d="M0 78h100M20 72v6M50 72v6M80 72v6M35 78v6M65 78v6" stroke="#8E244E" stroke-width="1.2"/>',
  pe: '<path d="M44 26q-8-10 2-16-2-8 8-8 10-4 14 4 10 0 7 9 5 8-5 10z" fill="#6E2024" opacity=".85"/><path d="M0 68l22-20 10 6 14-28h12l14 30 9-6 19 20v14H0z" fill="#74161A"/><path d="M46 26q6 5 12 0l-3 13 5 12-9 16-2-14-5-9z" fill="#FFC94A"/><path d="M48 27q4 3 8 0l-3 13-2 8z" fill="#FFF3B8"/>'
    + '<path d="M10 22q6-7 12 0 2-3 5-1-3 1-4 4-5-2-7 2-1-5-6-5zM80 18q5-6 10 0 2-2 4-1-3 1-3 3-4-1-6 2-1-4-5-4z" fill="#2B070A"/>'
    + '<path d="M0 74q24-8 50-2t50-3v15H0z" fill="#3A0A0D"/><path d="M4 80q22-6 44-2t48-1" stroke="#FF9A3C" stroke-width="2.2" fill="none"/><g fill="#FFD27A"><circle cx="28" cy="38" r="1.2"/><circle cx="72" cy="34" r="1.4"/><circle cx="36" cy="14" r="1"/><circle cx="84" cy="44" r="1"/></g>',
  in: '<circle cx="50" cy="28" r="22" fill="#FFF0C4"/><circle cx="50" cy="28" r="31" fill="#FFE3A8" opacity=".2"/><circle cx="42" cy="22" r="4" fill="#E9D3A0"/><circle cx="58" cy="34" r="5" fill="#E9D3A0"/><circle cx="56" cy="18" r="2.5" fill="#E9D3A0"/>'
    + '<path d="M0 66q30-12 56-5t44-7v30H0z" fill="#6E4A2A"/><path d="M4 80l8-44 8 44zM18 80l6-30 6 30zM80 80l8-48 9 48zM70 80l6-28 6 28z" fill="#2A1A0E"/><path d="M0 76q28-7 52-1t48-2v11H0z" fill="#1A0F07"/>'
    + '<path d="M36 76l3-12 4 5h7l4-7 1 8-3 6z" fill="#1A0F07"/>',
  // Разбойники: ночная чаща, костёр у шалаша, верёвочный мост между деревьями
  rb: '<circle cx="78" cy="18" r="9" fill="#F4F0CF"/><circle cx="78" cy="18" r="15" fill="#F4F0CF" opacity=".18"/><path d="M0 40q12-16 24-6 10-14 22-4 12-12 24 0 14-12 30 2v52H0z" fill="#2C4A38"/>'
    + '<path d="M6 84V0h10v84zM84 84V0h11v84z" fill="#1A1410"/><path d="M0 0h100v12q-10 9-20 2-9 10-20 1-10 9-22 0-9 8-20 1-10 6-18-2z" fill="#13241B"/><path d="M14 30q36 14 72 0" stroke="#7A5C38" stroke-width="2" fill="none"/><path d="M24 34v7M36 37v7M50 38v7M64 37v7M76 34v7" stroke="#7A5C38" stroke-width="1.4"/><path d="M14 41q36 13 72 0" stroke="#7A5C38" stroke-width="2.6" fill="none"/>'
    + '<path d="M0 66q28-8 54-2t46-4v24H0z" fill="#1D3326"/><path d="M58 70l12-22 14 22z" fill="#4A3A22"/><path d="M70 48l-5 22h9z" fill="#17120C"/><circle cx="32" cy="64" r="16" fill="#FFB347" opacity=".3"/><path d="M25 70q-1-9 7-16 7 7 6 16z" fill="#FF8A2A"/><path d="M29 70q0-5 3-8 4 4 3 8z" fill="#FFE58A"/><path d="M22 71l18-3M22 68l18 3" stroke="#6B4A2E" stroke-width="2.6" stroke-linecap="round"/>'
    + '<path d="M0 75q28-6 54-1t46-2v12H0z" fill="#0E1C14"/>',
  // Вампиры: замок на скале, красная луна, летучие мыши
  va: '<circle cx="66" cy="26" r="19" fill="#FF7A62"/><circle cx="66" cy="26" r="27" fill="#FF6A5A" opacity=".22"/><circle cx="60" cy="21" r="3.4" fill="#E2543F"/><circle cx="73" cy="32" r="4.600" fill="#E2543F"/><path d="M0 62q20-14 44-6t56-8v36H0z" fill="#5A1631"/>'
    + '<path d="M12 70V34l4-9 4 9v10h6V26l5-13 5 13v18h7v-8l4-8 4 8v34z" fill="#250717"/><path d="M15 36h2v5h-2zM29 26h3v6h-3zM29 40h3v6h-3zM46 40h2v5h-2z" fill="#FFC45A"/><path d="M70 12q4-5 8 0 2-2 4-1-2 1-3 4-3-1-5 2-1-3-4-5zM84 34q3-4 6 0 2-2 3-1-2 1-2 3-3-1-4 1-1-2-3-3zM48 10q3-4 6 0 2-2 3-1-2 1-2 3-3-1-4 1-1-2-3-3z" fill="#1B0716"/>'
    + '<path d="M0 72q26-8 52-2t48-3v17H0z" fill="#3A0C22"/><path d="M76 78V62q4-5 8 0v16zM90 78V66q3-4 6 0v12z" fill="#1B0716"/><path d="M80 63v7M77.500 66h5" stroke="#A83252" stroke-width="1.2"/><path d="M0 78q28-5 54-1t46-2v9H0z" fill="#1B0716"/>',
  ne: '<path d="M10 16q6-6 13-1 5-3 9 1 5 0 4 4H8q-1-3 2-4z" fill="#fff" opacity=".6"/><path d="M0 60l18-24 14 14 18-26 20 28 12-12 18 20v24H0z" fill="#98A2B4"/><path d="M50 24l7 10-4-1-3 4-4-4-3 1z" fill="#fff"/>'
    + '<path d="M0 66q26-10 52-4t48-5v27H0z" fill="#5E6778"/><path d="M66 70l14-20 14 20z" fill="#D9C39A"/><path d="M80 50l-5 20h10z" fill="#6B563A"/><path d="M80 50v-8l7 3-7 3" fill="#C8493F"/>'
    + '<path d="M0 76q26-7 52-1t48-2v11H0z" fill="#3E4555"/><path d="M12 76l10-3M12 73l10 3" stroke="#6B4A2E" stroke-width="2.4" stroke-linecap="round"/><path d="M13 73q-1-6 4-10 5 4 4 10z" fill="#FF9F3C"/><path d="M15 73q0-3 2-5 2 2 2 5z" fill="#FFE58A"/>',
  sp: '<g fill="none" stroke="#FFE07A"><circle cx="50" cy="42" r="38" stroke-width="1.2" opacity=".7"/><circle cx="50" cy="42" r="32" stroke-width=".9" stroke-dasharray="2 3.5" opacity=".8"/><path d="M50 4l33 57H17zM50 80L17 23h66z" stroke-width=".9" opacity=".45"/></g>'
    + '<g fill="#fff"><circle cx="10" cy="12" r="1.2"/><circle cx="90" cy="16" r="1"/><circle cx="92" cy="70" r="1.2"/><circle cx="8" cy="66" r="1"/><path d="M16 38l1.2 3.2 3.2 1.2-3.2 1.200L16 47l-1.2-3.4-3.2-1.2 3.2-1.200zM86 40l1 2.7 2.7 1-2.7 1-1 2.7-1-2.7-2.7-1 2.7-1z"/></g>',
  it: '<path d="M0 0h100v8H0zM0 70h100v14H0z" fill="#5A1C38"/><path d="M0 70h100" stroke="#FFC7B0" stroke-width="1.6"/><path d="M10 8v16M24 8v10M78 8v12M90 8v18" stroke="#4A1530" stroke-width="2"/><path d="M5 24h10l-2 14H7zM72 20h12v5H72zM86 26l4-2 4 2-1 14h-6zM19 18h10v9H19z" fill="#4A1530"/>'
    + '<circle cx="50" cy="44" r="26" fill="#FFE3C0" opacity=".35"/>',
};
const cscSVG = (t) => {
  const [a, b] = CSC_SKY[t] || CSC_SKY.ne;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 84" width="300" height="252" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'
    // за существом — мягкий свет, к краям темнее: рисунок читается на любой сцене
    + '<radialGradient id="l" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".55" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="v" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient></defs>'
    + '<rect width="100" height="84" fill="url(#s)"/>' + (CSC[t] || '') + '<rect width="100" height="84" fill="url(#l)"/><rect width="100" height="84" fill="url(#v)"/></svg>';
};
const CSC_URL = {};
const cscURL = (t) => CSC_URL[t] || (CSC_URL[t] = 'data:image/svg+xml,' + encodeURIComponent(cscSVG(t)));
// фоны окон — одним стилем на страницу; после растрирования (preloadArt) адреса меняются на готовые картинки
function cscStyles() {
  if (typeof document === 'undefined') return;
  let st = document.getElementById('cscenes');
  if (!st) { st = document.createElement('style'); st.id = 'cscenes'; document.head.appendChild(st); }
  st.textContent = Object.keys(CSC).map((t) => `.card.tr-${t} .scn,.hp-port.tr-${t}{background-image:url("${cscURL(t)}")}`).join('\n') + `\n.card.item .scn{background-image:url("${cscURL('it')}")}`;
}
cscStyles();

// значки свойств — эмалевые кружки своего цвета (и на карточке, и в подсказках)
const KWB = {
  k_stone: '#8C7F6C', k_poison: '#2FA04C', k_reborn: '#C99A2E', k_wind: '#3C8FD0', k_thorns: '#A2502E', k_split: '#8A56C8',
  k_regen: '#D2506E', k_merge: '#3C9A6A', k_dr: '#5E3E96', k_fx: '#C07E14', k_last: '#C2362B', k_amb: '#5A6A2C', k_blood: '#C0243E',
  k_were: '#8E5A24', k_leech: '#A01C3E',
};
const kwBadge = (k) => `<i class="kwb" style="--k:${KWB[k] || '#555'}">${glyph(k)}</i>`;
