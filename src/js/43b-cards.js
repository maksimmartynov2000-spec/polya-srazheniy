// ===================== ВИД КАРТОЧЕК (22.12.2026) =====================
// Карточка: рамка цвета фракции, в окне — сцена фракции в её же цветах, поверх — существо-«наклейка» с объёмом (artSVG в 43-color).
// Сцены и рисунки растрируются один раз при запуске (preloadArt): на экране — готовые картинки, а не живой SVG,
// поэтому полёты и перерисовка таверны не заставляют телефон рисовать их заново.

// ---------- сцены окна карточки (100×84): небо, дальний план, ближний план, свет ----------
const CSC_SKY = {
  gr: ['#3E97E6', '#CFE9FF'], no: ['#0B4353', '#45C3CF'], eg: ['#E99A1C', '#FFF0BE'], sl: ['#0F6B3B', '#A9E8A6'],
  jp: ['#2B1454', '#A877E6'], az: ['#33500F', '#BFE063'], ce: ['#053D38', '#37CFA8'], cn: ['#45200A', '#F79A3E'],
  me: ['#B72C63', '#FFD0B8'], pe: ['#3D0C12', '#FF8145'], in: ['#1F1610', '#A5764A'], po: ['#2C4FCF', '#A9D2FF'],
  gb: ['#2E4A12', '#C6DE6A'],
  rb: ['#141F1C', '#5E8A5C'], gi: ['#6E93C4', '#F6E3C4'], va: ['#1B0716', '#A83252'],
  zo: ['#6FA9D8', '#FBE3C2'], na: ['#2E8FB8', '#F9E9A8'], bu: ['#10163E', '#6A79D8'], og: ['#3A0B06', '#FF9A3C'],
  ne: ['#545C6E', '#D3D9E2'], sp: ['#3B1246', '#D763B2'], it: ['#6B2446', '#F0A9B4'],
};
const CSC = {
  gr: '<circle cx="78" cy="20" r="9" fill="#FFF6D0"/><path d="M8 22q6-7 13-2 5-4 10 1 5 0 5 4H5q0-3 3-3zM60 12q4-4 8-1 4-1 5 2H58z" fill="#fff" opacity=".75"/>'
    + '<path d="M0 60Q20 44 44 54T100 46V84H0z" fill="#6DB4EC"/>'
    + '<path d="M10 56V36h4v3h3v-3h4v3h3v-3h4v8h8V26h3v-6l7 3-6 3v3h3v-3h4v22h8v-8h4v3h3v-3h4v3h3v-3h4v20z" fill="#2466A8"/><path d="M41 58V48a4 4 0 0 1 8 0v10z" fill="#123F70"/>'
    + '<path d="M0 68q26-14 52-5t48-7v28H0z" fill="#1C5A9A"/><path d="M0 77q30-9 58-3t42-5v15H0z" fill="#12427A"/>',
  no: '<path d="M-4 22Q18 4 40 18T84 10t22 4" stroke="#8DFFD9" stroke-width="7" fill="none" opacity=".32"/><path d="M-4 17Q18-1 40 13T84 5t22 4" stroke="#D0FFEF" stroke-width="2" fill="none" opacity=".6"/>'
    + '<circle cx="12" cy="8" r=".8" fill="#fff"/><circle cx="50" cy="6" r=".7" fill="#fff"/><circle cx="90" cy="20" r=".9" fill="#fff"/><circle cx="30" cy="27" r=".7" fill="#fff"/>'
    + '<path d="M0 62l16-26 11 14 17-28 18 30 13-16 25 28v20H0z" fill="#2F8596"/><path d="M16 36l5 8-3-1-3 4-2-5-3 2zM44 22l7 12-4-2-3 5-4-5-4 3zM75 36l6 8-4-1-2 3-2-3-4 2z" fill="#F2FFFF"/>'
    + '<path d="M0 66q50-7 100 0v18H0z" fill="#1B6473"/><path d="M8 68h30M50 70h40M20 74h24M62 76h30" stroke="#7FE0E0" stroke-width="1.1" opacity=".5"/>'
    + '<path d="M4 84l7-22 7 22zM86 84l6-20 7 20zM16 84l5-13 5 13z" fill="#0A3440"/>',
  eg: '<path d="M50-6L18 84h14zM50-6l-8 90h16zM50-6l32 90H68z" fill="#FFF8D8" opacity=".55"/><circle cx="50" cy="2" r="15" fill="#FFFBE6" opacity=".9"/>'
    + '<path d="M0 84V30q9-15 18 0v54zM82 84V30q9-15 18 0v54z" fill="#C77A12"/><path d="M4 84V34q5-9 10 0v50zM86 84V34q5-9 10 0v50z" fill="#FFE08A"/><path d="M9 28v56M4 48h10M4 64h10M91 28v56M86 48h10M86 64h10" stroke="#C77A12" stroke-width="1.6"/>'
    + '<path d="M24 84V22M76 84V22" stroke="#A9620C" stroke-width="5"/><path d="M20 22h8M72 22h8" stroke="#A9620C" stroke-width="4"/><path d="M24 22Q50-14 76 22" stroke="#A9620C" stroke-width="4" fill="none"/>'
    + '<path d="M0 74h100v10H0z" fill="#94540A"/><path d="M0 74h100" stroke="#FFD77A" stroke-width="1.4"/>',
  sl: '<path d="M44-4L14 84h18L56-4zM70-4L58 84h16l8-88z" fill="#F4FFD2" opacity=".32"/><path d="M0 0h100v14q-8 10-18 3-9 11-20 2-11 10-22 0-10 9-20 0-10 7-20-3z" fill="#0A5230"/>'
    + '<path d="M22 84V10l5 0 1 74zM70 84l2-74h5l1 74z" fill="#1F7A45" opacity=".75"/><path d="M4 84Q10 40 6 4h9q-2 40 3 80zM84 84q5-44 1-80h9q-4 44 4 80z" fill="#0C5B33"/>'
    + '<path d="M0 74q24-9 50-4t50-4v18H0z" fill="#0E6537"/><path d="M6 80q4-12 12-13-3 9-12 13zM94 80q-4-12-12-13 3 9 12 13zM42 82q0-9 6-13 3 8-6 13z" fill="#37B765"/>'
    + '<g fill="#F6FFB0"><circle cx="34" cy="38" r="1.3"/><circle cx="64" cy="30" r="1"/><circle cx="56" cy="54" r="1.2"/><circle cx="20" cy="56" r="1"/><circle cx="82" cy="48" r="1.2"/></g>',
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
  po: '<circle cx="24" cy="24" r="10" fill="#FFF7D6"/><circle cx="24" cy="24" r="16" fill="#FFF3C0" opacity=".3"/><path d="M50 18q7-7 14-1 5-3 9 1 4 0 4 3H48q0-3 2-3z" fill="#fff" opacity=".7"/>'
    + '<path d="M58 58h32l-5 9H63z" fill="#1B2C80"/><path d="M66 58V28M80 58V34" stroke="#1B2C80" stroke-width="2"/><path d="M67 30q12 9 0 20zM81 36q9 7 0 16zM65 31q-9 8 0 18z" fill="#F4F7FF"/>'
    + '<path d="M0 62q8-5 16 0t16 0 16 0 16 0 16 0 20 0v22H0z" fill="#3A63E0"/><path d="M0 69q9-5 18 0t18 0 18 0 18 0 18 0 10 0v15H0z" fill="#2747BD"/><path d="M0 77q10-5 20 0t20 0 20 0 20 0 20 0v7H0z" fill="#182F92"/><path d="M4 65q5-3 10 0M40 72q5-3 10 0M74 66q5-3 10 0" stroke="#BFD8FF" stroke-width="1.3" fill="none"/>',
  // Гоблины: лагерь на свалке — шатры из лоскутов, гирлянда, грибы, груда монет и кубиков
  gb: '<circle cx="74" cy="20" r="10" fill="#FBFFD0"/><circle cx="74" cy="20" r="17" fill="#F2FFA8" opacity=".25"/><path d="M0 56q18-12 40-5t60-9v42H0z" fill="#7FA32E"/>'
    + '<path d="M4 66l17-34 17 34z" fill="#B4562A"/><path d="M21 32l-6 34h12z" fill="#E9C24A"/><path d="M21 34v-9l9 3-9 3" fill="#7A3FB0"/><path d="M62 66l13-24 13 24z" fill="#6A3E9A"/><path d="M75 42l-4 24h9z" fill="#D8E07A"/>'
    + '<path d="M-2 22q26 14 52 2t52 2" stroke="#3A2A12" stroke-width="1.200" fill="none"/><path d="M10 26l6 2-4 5zM28 29l6-1-2 6zM46 26l6-3-1 7zM84 21l6 2-4 5z" fill="#E9603A"/>'
    + '<path d="M0 68q26-9 52-3t48-3v22H0z" fill="#48631A"/><path d="M0 77q30-7 56-1t44-2v10H0z" fill="#2C400E"/><path d="M8 74v-6M90 76v-7" stroke="#F0EBC0" stroke-width="2.600"/><path d="M2 69q6-9 12 0zM84 70q6-9 12 0z" fill="#D8453A"/>'
    + '<path d="M40 74l6-3 6 3v6l-6 3-6-3z" fill="#F4F1EA"/><path d="M46 77v6M40 74l6 3 6-3" stroke="#6A6458" stroke-width="1" fill="none"/>',
  // Разбойники: ночная чаща, костёр у шалаша, верёвочный мост между деревьями
  rb: '<circle cx="78" cy="18" r="9" fill="#F4F0CF"/><circle cx="78" cy="18" r="15" fill="#F4F0CF" opacity=".18"/><path d="M0 40q12-16 24-6 10-14 22-4 12-12 24 0 14-12 30 2v52H0z" fill="#2C4A38"/>'
    + '<path d="M6 84V0h10v84zM84 84V0h11v84z" fill="#1A1410"/><path d="M0 0h100v12q-10 9-20 2-9 10-20 1-10 9-22 0-9 8-20 1-10 6-18-2z" fill="#13241B"/><path d="M14 30q36 14 72 0" stroke="#7A5C38" stroke-width="2" fill="none"/><path d="M24 34v7M36 37v7M50 38v7M64 37v7M76 34v7" stroke="#7A5C38" stroke-width="1.4"/><path d="M14 41q36 13 72 0" stroke="#7A5C38" stroke-width="2.6" fill="none"/>'
    + '<path d="M0 66q28-8 54-2t46-4v24H0z" fill="#1D3326"/><path d="M58 70l12-22 14 22z" fill="#4A3A22"/><path d="M70 48l-5 22h9z" fill="#17120C"/><circle cx="32" cy="64" r="16" fill="#FFB347" opacity=".3"/><path d="M25 70q-1-9 7-16 7 7 6 16z" fill="#FF8A2A"/><path d="M29 70q0-5 3-8 4 4 3 8z" fill="#FFE58A"/><path d="M22 71l18-3M22 68l18 3" stroke="#6B4A2E" stroke-width="2.6" stroke-linecap="round"/>'
    + '<path d="M0 75q28-6 54-1t46-2v12H0z" fill="#0E1C14"/>',
  // Великаны: пики выше облаков, крохотная деревня внизу, след огромной ноги
  gi: '<circle cx="22" cy="16" r="9" fill="#FFF6D8"/><circle cx="22" cy="16" r="15" fill="#FFF3C0" opacity=".3"/><path d="M-4 70L20 20l10 16L48 2l20 34 10-12 26 46z" fill="#8D8FA8"/><path d="M48 2l11 19-6-2-5 6-5-7-6 3zM20 20l6 10-4-1-3 4-3-5-3 1zM78 24l7 11-4-1-3 3-3-4-3 1z" fill="#FDFBF4"/>'
    + '<path d="M-6 50q8-8 18-3 8-9 20-2 10-6 18 2 12-7 22 0 12-6 34 3v10H-6z" fill="#FFF9EC" opacity=".88"/><path d="M0 60q26-10 52-4t48-5v33H0z" fill="#B79A72"/><path d="M66 62h8v-5l4-4 4 4v5h7v6H66zM18 64h5v-4l4-3 4 3v4h4v5H18z" fill="#7A5236"/><path d="M69 62h2v3h-2zM78 58h2v3h-2zM26 62h2v3h-2z" fill="#FFE27A"/>'
    + '<path d="M0 72q28-7 54-2t46-3v17H0z" fill="#7C6242"/><path d="M42 78q2-6 9-5 8 0 8 5 0 4-8 4-9 0-9-4z" fill="#543F28"/><circle cx="43" cy="73" r="1.7" fill="#543F28"/><circle cx="47" cy="71" r="1.6" fill="#543F28"/><circle cx="51" cy="70.400" r="1.5" fill="#543F28"/><circle cx="55" cy="71" r="1.4" fill="#543F28"/>',
  // Вампиры: замок на скале, красная луна, летучие мыши
  va: '<circle cx="66" cy="26" r="19" fill="#FF7A62"/><circle cx="66" cy="26" r="27" fill="#FF6A5A" opacity=".22"/><circle cx="60" cy="21" r="3.4" fill="#E2543F"/><circle cx="73" cy="32" r="4.600" fill="#E2543F"/><path d="M0 62q20-14 44-6t56-8v36H0z" fill="#5A1631"/>'
    + '<path d="M12 70V34l4-9 4 9v10h6V26l5-13 5 13v18h7v-8l4-8 4 8v34z" fill="#250717"/><path d="M15 36h2v5h-2zM29 26h3v6h-3zM29 40h3v6h-3zM46 40h2v5h-2z" fill="#FFC45A"/><path d="M70 12q4-5 8 0 2-2 4-1-2 1-3 4-3-1-5 2-1-3-4-5zM84 34q3-4 6 0 2-2 3-1-2 1-2 3-3-1-4 1-1-2-3-3zM48 10q3-4 6 0 2-2 3-1-2 1-2 3-3-1-4 1-1-2-3-3z" fill="#1B0716"/>'
    + '<path d="M0 72q26-8 52-2t48-3v17H0z" fill="#3A0C22"/><path d="M76 78V62q4-5 8 0v16zM90 78V66q3-4 6 0v12z" fill="#1B0716"/><path d="M80 63v7M77.500 66h5" stroke="#A83252" stroke-width="1.2"/><path d="M0 78q28-5 54-1t46-2v9H0z" fill="#1B0716"/>',
  // Зодчие: стройка — недостроенная башня в лесах, деревянный кран с камнем, пила и доски
  zo: '<path d="M8 18q6-7 14-2 6-5 11 1 6 0 5 5H6q-1-4 2-4zM66 12q5-5 10-1 5-2 6 3H64z" fill="#fff" opacity=".8"/><path d="M0 58q24-14 50-6t50-6v38H0z" fill="#9CC07A"/>'
    + '<path d="M56 70V30h5v4h5v-4h5v4h5v-4h5v40z" fill="#B98A6A"/><path d="M56 40h25M56 48h25M56 56h25M56 64h25M64 34v6M72 40v8M62 48v8M74 56v8" stroke="#8A5A40" stroke-width="1.1"/><path d="M50 72V24M86 72V24M48 44h40M48 58h40M50 58l36-14" stroke="#6B4527" stroke-width="2.2"/>'
    + '<path d="M18 72V14M8 22h36M18 14L42 22M18 14L9 22" stroke="#5E3A22" stroke-width="2.6" stroke-linecap="round"/><path d="M41 22v16" stroke="#3A2A1C" stroke-width="1.2"/><path d="M35 38h12v8H35z" fill="#E3D6C0"/>'
    + '<path d="M0 70q28-8 54-2t46-4v20H0z" fill="#C79A5E"/><path d="M4 77h22v3H4zM8 73h20v3H8zM72 76h22v3H72z" fill="#8A5A30"/><path d="M0 80q30-4 56-1t44-2v7H0z" fill="#8F6636"/>',
  // Наездники: степь с ветром в траве, юрты, табун на горизонте
  na: '<circle cx="24" cy="22" r="10" fill="#FFF6C8"/><circle cx="24" cy="22" r="17" fill="#FFF0A0" opacity=".3"/><path d="M58 14q6-5 13-1 5-3 9 1 5 0 4 4H56q-1-3 2-4z" fill="#fff" opacity=".75"/><path d="M0 50q16-12 34-5 14-10 32-2 16-8 34 2v39H0z" fill="#8FC08A"/>'
    + '<path d="M0 58q28-9 52-4t48-5v35H0z" fill="#D9C25A"/><path d="M66 64V54q0-9 11-11 11 2 11 11v10z" fill="#F4EBD6"/><path d="M66 55h22" stroke="#C8452E" stroke-width="2.6"/><path d="M74 64v-7h6v7z" fill="#8A4A22"/><path d="M77 43v-6l6 2-6 2" fill="#C8452E"/>'
    + '<path d="M12 60l3-6 7 0 4-4 3 1-1 3-2 1v5h-1.500l-.5-4h-7l-1.500 4H12zM34 58l2-4 5 0 3-3 2 1-1 2-1 1v3h-1l-.5-2.500h-5l-1 2.500z" fill="#4A3418"/>'
    + '<path d="M0 69q26-8 52-2t48-4v21H0z" fill="#BFA13A"/><path d="M8 76q3-9 9-11M14 77q3-8 9-9M82 75q3-9 9-10M88 77q2-7 7-9M44 78q3-7 8-9" stroke="#8C7420" stroke-width="1.600" fill="none"/><path d="M0 79q30-4 54-1t46-2v8H0z" fill="#8C7420"/>',
  // Повелители бури: шторм над скалами, молнии, маяк-башня
  bu: '<path d="M-4 10Q14-4 34 6 54-6 72 5 90-4 106 8v16Q90 34 74 25 58 36 42 26 22 36 8 27-2 30-4 24z" fill="#26306E"/><path d="M-4 6Q18-8 38 2 60-8 78 2 92-4 104 4v10Q86 22 70 14 50 24 34 15 14 23-4 15z" fill="#3E4A98"/>'
    + '<path d="M26 24l-9 17h6l-5 16 15-22h-7l6-11zM78 22l7 13-5 1 8 14-14-15 5-1-6-11z" fill="#FFF3A0"/><path d="M8 30l-4 12M44 32l-4 12M56 30l-4 12M92 34l-4 12M66 40l-3 9M36 46l-3 8" stroke="#A9B8FF" stroke-width="1" opacity=".7"/>'
    + '<path d="M0 62l14-14 10 8 12-16 14 18 14-10 12 12 12-16 12 14v26H0z" fill="#2B3478"/><path d="M56 60V38l4-6 4 6v22z" fill="#161C48"/><circle cx="60" cy="42" r="2.600" fill="#FFE77A"/><circle cx="60" cy="42" r="7" fill="#FFE77A" opacity=".25"/>'
    + '<path d="M0 68q14-7 26 0t26 0 26 0 26 0v16H0z" fill="#1E2660"/><path d="M0 76q14-6 26 0t26 0 26 0 26 0v10H0z" fill="#131A48"/><path d="M4 70q6-4 11 0M54 70q6-4 11 0M30 78q6-4 11 0M80 78q6-4 11 0" stroke="#9AB0FF" stroke-width="1.300" fill="none"/>',
  // Огнепоклонники: чаши с пламенем перед храмом на склоне вулкана
  og: '<path d="M40 24Q50 4 64 10 58 18 66 22 60 30 50 28z" fill="#8A3A24" opacity=".7"/><path d="M0 66L36 24h22l42 42z" fill="#4A160C"/><path d="M36 24h22l-3 5-5-2-4 5-4-6z" fill="#FFC04A"/><path d="M47 28q-4 14 2 22t-3 18h7q2-12-3-19t2-21z" fill="#FF7A2A"/><path d="M38 40q-6 9-3 26h4q-3-16 1-25zM60 38q8 9 7 28h-4q2-17-4-27z" fill="#E8501A"/>'
    + '<path d="M0 64q28-9 54-3t46-4v27H0z" fill="#2E0D07"/><path d="M6 74V56h4v18zM90 74V56h4v18z" fill="#7A4A2A"/><path d="M1 56h14l-3 5H4zM85 56h14l-3 5H88z" fill="#B87A3A"/><path d="M3 56q-1-10 5-16 6 6 5 16zM87 56q-1-10 5-16 6 6 5 16z" fill="#FF8A2A"/><path d="M6 56q0-6 2-9 3 3 3 9zM90 56q0-6 2-9 3 3 3 9z" fill="#FFE58A"/>'
    + '<circle cx="8" cy="50" r="13" fill="#FFB03A" opacity=".25"/><circle cx="92" cy="50" r="13" fill="#FFB03A" opacity=".25"/><circle cx="24" cy="18" r="1.200" fill="#FFD27A"/><circle cx="76" cy="26" r="1.300" fill="#FFD27A"/><circle cx="84" cy="12" r="1" fill="#FFD27A"/><circle cx="16" cy="34" r="1" fill="#FFD27A"/><path d="M0 76q28-6 54-1t46-2v13H0z" fill="#170503"/>',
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
  k_stone: '#8C7F6C', k_hunt: '#B0522A', k_poison: '#2FA04C', k_reborn: '#C99A2E', k_wind: '#3C8FD0', k_thorns: '#A2502E', k_split: '#8A56C8',
  k_regen: '#D2506E', k_merge: '#3C9A6A', k_dr: '#5E3E96', k_fx: '#C07E14', k_last: '#C2362B', k_grow: '#2E9A4A', k_amb: '#5A6A2C', k_big: '#8A6A44', k_thirst: '#A01C3E', k_blood: '#C0243E',
  k_build: '#A8553A', k_ride: '#12798C', k_fire: '#D8480F', k_bolt: '#3D4CB4',
};
const kwBadge = (k) => `<i class="kwb" style="--k:${KWB[k] || '#555'}">${glyph(k)}</i>`;
