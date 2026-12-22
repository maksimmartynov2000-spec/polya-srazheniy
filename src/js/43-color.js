// ===================== ЦВЕТНЫЕ РИСУНКИ =====================
// Карточка (стиль D «Цветная карта», 17.12.2026): вся карта цвета фракции, существо — тот же знак из GLYPH,
// но «наклейкой»: толстая белая кайма с тенью, тело одним цветом, жирный контур и один акцент. Сцен на карточках нет.
// Герой: поясной портрет из частей — лицо, волосы, борода, головной убор, одежда и свой предмет (знак героя).
// Сцены фракций — фон портретов героев; рисуются один раз и подключаются фоном через CSS (data:-адрес).

// ---------- сцены фракций (120×96) ----------
const SCENE = {
  gr: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CC4EE"/><stop offset="1" stop-color="#EEF4DA"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><circle cx="22" cy="18" r="9" fill="#FFF4C4"/><path d="M40 22c1-4 7-5 9-1 3-1 6 1 6 3H36c0-1 2-2 4-2z" fill="#fff" opacity=".85"/><path d="M0 64c20-10 40-12 60-6s40 2 60-6v44H0z" fill="#8DBF6A"/><g stroke="#6E6A60" stroke-width=".6"><path d="M80 62V44h34v18z" fill="#D9D2C2"/><path d="M76 62V34h9v28zM109 62V34h9v28zM90 44V26h14v18z" fill="#ECE6D8"/><path d="M75 34l5.5-10 5.5 10zM108 34l5.5-10 5.5 10zM89 26l8-12 8 12z" fill="#2F6FB8"/><path d="M93 62v-7a4 4 0 0 1 8 0v7z" fill="#5A4636"/></g><path d="M80 40h2v4h-2zM113 40h2v4h-2zM96 31h2v4h-2z" fill="#3B3A48"/><path d="M97 14V7" stroke="#5A4636" stroke-width=".8"/><path d="M97 7h7l-2 2 2 2h-7z" fill="#C0392B"/><path d="M0 74c30-8 70-8 120-2v24H0z" fill="#6BA84E"/><path d="M97 62c-4 10-14 22-30 34h14c10-12 15-24 17-34z" fill="#E2CF9A"/><path d="M10 72c-5 0-6-6-3-9-1-5 4-8 7-5 4-2 8 2 6 6 3 3 1 8-3 8z" fill="#3E7A3A"/><path d="M12 72v6" stroke="#5A3E24" stroke-width="2"/>',
  no: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0F2340"/><stop offset="1" stop-color="#2D5878"/></linearGradient></defs>'
    + '<rect width="120" height="96" fill="url(#s)"/>'
    + '<path d="M-5 34C20 14 40 40 64 22s40 8 62-6" stroke="#5FE3A6" stroke-width="9" fill="none" opacity=".35"/><path d="M-5 30C22 12 44 36 66 18s36 6 60-8" stroke="#9CF5C8" stroke-width="2.5" fill="none" opacity=".55"/>'
    + '<circle cx="18" cy="12" r=".9" fill="#fff"/><circle cx="40" cy="8" r=".7" fill="#fff"/><circle cx="88" cy="40" r=".8" fill="#fff"/><circle cx="108" cy="28" r=".7" fill="#fff"/>'
    + '<path d="M0 70l22-30 14 16 18-28 22 30 14-14 30 26v26H0z" fill="#5C7A97"/><path d="M22 40l6 8-3-1-3 4-3-5-3 2zM54 28l7 10-4-2-3 4-3-4-4 2zM90 42l5 6-3-1-2 3-2-3-3 1z" fill="#EEF6FF"/>'
    + '<path d="M0 82c30-8 70-8 120-2v16H0z" fill="#E4EEF6"/>'
    + '<path d="M10 84l5-14 5 14zM100 86l6-17 6 17zM88 86l4-11 4 11z" fill="#1E3B33"/>',
  eg: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6B96A"/><stop offset="1" stop-color="#FCEBC0"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><circle cx="24" cy="26" r="18" fill="#FFF4C8" opacity=".35"/><circle cx="24" cy="26" r="11" fill="#FFF4C8"/><g stroke="#8C7A5A" stroke-width=".6"><path d="M64 70V40h40v30z" fill="#E9DFC8"/><path d="M58 70V30h10v40zM100 70V30h10v40z" fill="#F2EAD6"/><path d="M57 30l6-18 6 18zM99 30l6-18 6 18z" fill="#8A6A9E"/><path d="M64 40l20-14 20 14z" fill="#D8CBAE"/><circle cx="84" cy="45" r="6" fill="#4F7FD0"/><path d="M79 70V61a5 5 0 0 1 10 0v9z" fill="#6A4A3A"/></g><path d="M84 39v12M78 45h12M80 41l8 8M88 41l-8 8" stroke="#F2C84A" stroke-width=".8"/><path d="M84 26v-7M81.5 21.5h5" stroke="#C9973A" stroke-width="1.2"/><path d="M62 40h2v7h-2zM104 40h2v7h-2z" fill="#4F7FD0"/><path d="M0 70c30-4 80-4 120 0v26H0z" fill="#C9B27E"/><path d="M0 82c40-6 80-4 120 0v14H0z" fill="#AE955E"/><path d="M14 74c-3-8-3-20 0-31 3 11 3 23 0 31zM25 74c-2-6-2-15 0-23 2 8 2 17 0 23z" fill="#4E7A3A"/>',
  sl: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE6C8"/><stop offset="1" stop-color="#F4F7DA"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><path d="M30 0l20 96H40L20 0zM70 0l16 96h-6L62 0z" fill="#FFFBE0" opacity=".4"/><path d="M18 70V22c4-6 8-6 12 0v48zM88 70V16c5-6 10-6 14 0v54z" fill="#9CCDA4"/><path d="M0 68c30-6 80-6 120 0v28H0z" fill="#5FA44E"/><path d="M0 80c40-6 80-4 120-2v18H0z" fill="#4A8C3E"/><path d="M50 68V52c0-11 20-11 20 0v16h-3V52c0-7-14-7-14 0v16z" fill="#F4EEDC" stroke="#9A8A6A" stroke-width=".5"/><path d="M52 50c2-4 4-6 8-7M68 50c-2-4-4-6-8-7" stroke="#3E8A4A" stroke-width="1.6" fill="none"/><path d="M3 0h9v82H3zM105 0h10v84h-10z" fill="#7A5A3A"/><path d="M-6 6c6-9 22-9 30 0 3 8-7 14-15 12-8 2-19-4-15-12zM95 4c7-9 23-9 30 2 2 8-8 12-17 10-8 2-17-4-13-12z" fill="#3E8A4A"/><path d="M22 82v-4h3v4zM94 86v-4h3v4z" fill="#F2EAD6"/><path d="M19 79c0-4 9-4 9 0zM91 83c0-4 9-4 9 0z" fill="#D9403A"/><g fill="#FFF59A"><circle cx="32" cy="40" r="1.1"/><circle cx="44" cy="28" r=".9"/><circle cx="80" cy="36" r="1.1"/><circle cx="92" cy="54" r=".9"/><circle cx="36" cy="58" r=".9"/><circle cx="72" cy="22" r="1"/></g>',
  jp: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241A40"/><stop offset="1" stop-color="#6B5A8E"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><circle cx="88" cy="22" r="17" fill="#F4F0D8" opacity=".15"/><circle cx="88" cy="22" r="12" fill="#F4F0D8"/><circle cx="84" cy="19" r="2" fill="#DAD4B8"/><circle cx="91" cy="26" r="1.4" fill="#DAD4B8"/><g fill="#fff"><circle cx="16" cy="12" r=".8"/><circle cx="40" cy="6" r=".6"/><circle cx="58" cy="18" r=".7"/><circle cx="110" cy="44" r=".6"/></g><path d="M0 66c20-8 40-10 60-4s40 2 60-6v40H0z" fill="#3A2E52"/><path d="M14 68c1-12 0-22-4-30M10 38c-4-2-6-6-6-10M10 38c3-4 8-6 10-6M12 48c4-2 7-6 8-10" stroke="#1E1830" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M28 76V65a5 5 0 0 1 10 0v11zM86 78v-9a4 4 0 0 1 8 0v9z" fill="#8E88A0" stroke="#4A4260" stroke-width=".6"/><path d="M105 78V63M101 67h8M52 74v-9M49 68h6" stroke="#8E88A0" stroke-width="2.2"/><path d="M0 78c40-4 80-4 120 0v18H0z" fill="#2A2140"/><path d="M0 74c20-4 40 0 60-2s40-4 60 0v4c-20-2-40 2-60 2S20 74 0 79z" fill="#C9C0E0" opacity=".3"/>',
  az: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E7088"/><stop offset="1" stop-color="#E6E8B0"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><path d="M26 14a8 8 0 1 0 6 13 9.5 9.5 0 0 1-6-13z" fill="#F4F2C8"/><path d="M44 24l3-2 2 2 2-2 3 2-3 1-2 2-2-2zM58 16l2.4-1.6 1.6 1.6 1.6-1.6 2.4 1.6-2.4.8-1.6 1.6-1.6-1.6z" fill="#2E2A3A"/><path d="M0 72h120v24H0z" fill="#4E6A44"/><path d="M8 80h14M40 86h18M80 82h16M100 90h12" stroke="#8EAA7A" stroke-width=".8"/><path d="M74 64v9M96 64v9" stroke="#4A3424" stroke-width="2"/><g stroke="#3A2A1E" stroke-width=".6"><path d="M72 64V46h26v18z" fill="#8A6A44"/><path d="M68 47l16-16 18 17z" fill="#5A4030"/><path d="M92 40v-9h4v12z" fill="#5A4030"/></g><path d="M78 52h6v5h-6z" fill="#F2E26A"/><path d="M88 64v-9h6v9z" fill="#4A3424"/><g fill="#A8E07A" opacity=".55"><circle cx="95" cy="27" r="2.4"/><circle cx="98" cy="21" r="3"/><circle cx="96" cy="14" r="3.4"/></g><path d="M18 76c0-6 4-8 8-8s8 2 8 8c0 3-3 5-8 5s-8-2-8-5z" fill="#2E2A2A"/><ellipse cx="26" cy="69" rx="7" ry="2" fill="#8DE04A"/><circle cx="24" cy="66" r="1.2" fill="#8DE04A"/><circle cx="28" cy="64" r=".9" fill="#8DE04A"/><path d="M20 83c2-3 4-3 6 0 2-3 4-3 6 0z" fill="#F28C2A"/><path d="M6 74V60M9 74V56M12 74V62M108 74V58M111 74V54" stroke="#3E5A34" stroke-width="1.6"/>',
  ce: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10324A"/><stop offset="1" stop-color="#2E7C82"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><path d="M28 10a10 10 0 1 0 8 18 12 12 0 0 1-8-18z" fill="#FFF1B8"/><g fill="#fff"><circle cx="50" cy="10" r=".8"/><circle cx="66" cy="20" r=".6"/><circle cx="12" cy="40" r=".7"/><circle cx="114" cy="12" r=".7"/></g><path d="M48 40l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM66 30l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="#9FF0E0"/><path d="M0 70c30-10 60-12 120-4v30H0z" fill="#1E4E4A"/><g stroke="#5A6470" stroke-width=".6"><path d="M86 72V30h18v42z" fill="#BFC8D0"/><path d="M82 30l13-24 13 24z" fill="#4F3E9E"/></g><circle cx="95" cy="6" r="1.8" fill="#FFE07A"/><path d="M92 40h6v6h-6zM92 54h6v6h-6z" fill="#FFD86A"/><path d="M86 50h18M86 64h18" stroke="#8E98A4" stroke-width=".7"/><path d="M0 80c40-6 80-4 120 0v16H0z" fill="#163C38"/>',
  cn: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2C08A"/><stop offset="1" stop-color="#F8E8CC"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><path d="M0 70l20-34 14 18 22-40 24 36 14-14 26 34z" fill="#8A7A6E"/><path d="M56 14l7 10-4-2-3 3-3-3-4 2zM20 36l5 7-3-1-2 2-2-2-3 1z" fill="#F4F0EA"/><path d="M0 70h120v26H0z" fill="#6E5A4A"/><path d="M0 70h120" stroke="#4E3E32" stroke-width="1.2"/><path d="M8 70V57c0-9 16-9 16 0v13z" fill="#2E2420"/><path d="M11 70V59c0-6 10-6 10 0v11z" fill="#F28C2A" opacity=".85"/><g fill="#FFD86A"><circle cx="26" cy="54" r=".9"/><circle cx="29" cy="50" r=".7"/><circle cx="24" cy="48" r=".6"/></g><path d="M88 80h16v-3h-4l3-4H86l3 4h-1zM93 80v6h6v-6z" fill="#3E3A3A"/><path d="M30 86l3-4 3 4-3 3zM108 90l2.5-3.5 2.5 3.5-2.5 2.5zM70 84l2-3 2 3-2 2z" fill="#2FB8E0" stroke="#1E3A4A" stroke-width=".4"/><path d="M108 90l2.5-3.5 2.5 3.5-2.5 2.5z" fill="#E03A6A"/>',
  me: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B7A0"/><stop offset="1" stop-color="#FCECC8"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><circle cx="60" cy="58" r="14" fill="#FFE4A0"/><path d="M74 62V36h8v26z" fill="#D9C4A8"/><path d="M73 36l5-14 5 14z" fill="#8A3A2A"/><g stroke="#6A4430" stroke-width=".6"><path d="M20 72V40h16v32z" fill="#E8D6B4"/><path d="M18 41l10-12 10 12z" fill="#8A3A2A"/><path d="M2 72V48h18v24z" fill="#F2E6CC"/><path d="M0 49l11-12 11 12z" fill="#B5452E"/><path d="M96 72V44h22v28z" fill="#F2E6CC"/><path d="M94 45l13-14 13 14z" fill="#B5452E"/></g><path d="M2 56h18M8 48v24M14 48v24M96 54h22M103 44v28M111 44v28M20 52h16M28 40v32" stroke="#6A4430" stroke-width="1.1"/><path d="M5 60h3v4H5zM99 58h3v4h-3zM23 44h3v4h-3z" fill="#4F7FD0"/><path d="M0 72h120v24H0z" fill="#C4A884"/><path d="M0 80h120M0 88h120" stroke="#A88C68" stroke-width=".8" stroke-dasharray="4 3"/><path d="M78 80V70h20v10z" fill="#C98E5A"/><path d="M76 70h24l-2-5H78z" fill="#D9407A"/><path d="M82 65l-1 5M88 65v5M94 65l1 5" stroke="#fff" stroke-width="1.6"/><circle cx="83" cy="72" r="1.6" fill="#E8612C"/><circle cx="87" cy="72" r="1.6" fill="#8DBE2B"/><circle cx="92" cy="72" r="1.6" fill="#F2B83A"/>',
  pe: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E1E2A"/><stop offset="1" stop-color="#F08A4A"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><path d="M66 28c-4-6 2-10 0-17 6 2 8 9 4 13M74 26c4-4 2-9 6-12 2 4 0 8-4 12" fill="#8A5A5A" opacity=".55"/><path d="M40 74l26-44h10l26 44z" fill="#4A2A2A"/><path d="M66 30h10l-2 4h-6z" fill="#FFB040"/><path d="M70 34c-2 8 0 14-4 22M74 34c2 6 4 10 2 18" stroke="#FF8A2A" stroke-width="1.4" fill="none"/><path d="M12 30c6-2 12-2 18 0l8-3-6 5c-4 2-12 2-20-2z" fill="#2A1418"/><path d="M20 29l4-13 6 12zM24 29l10-9-4 10z" fill="#2A1418"/><path d="M0 72c30-6 80-6 120 0v24H0z" fill="#3A2224"/><path d="M0 84c40-6 80-4 120 0v12H0z" fill="#2A1618"/><path d="M6 86c2-7 16-7 18 0z" fill="#F2B83A" stroke="#A8701A" stroke-width=".5"/><g fill="#FFD86A"><circle cx="12" cy="81" r="1.2"/><circle cx="17" cy="82" r="1.2"/><circle cx="26" cy="86" r="1.1"/></g>',
  in: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A2240"/><stop offset="1" stop-color="#3E4E78"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><circle cx="60" cy="30" r="27" fill="#F6EED0" opacity=".15"/><circle cx="60" cy="30" r="18" fill="#F6EED0"/><circle cx="54" cy="26" r="3" fill="#E4DABA"/><circle cx="66" cy="36" r="2" fill="#E4DABA"/><g fill="#fff"><circle cx="14" cy="10" r=".8"/><circle cx="30" cy="22" r=".6"/><circle cx="100" cy="12" r=".8"/><circle cx="112" cy="30" r=".6"/></g><path d="M28 78l6-22 6 22zM80 78l6-24 6 24z" fill="#232C4A"/><path d="M0 78l8-32 8 32zM10 80l10-40 10 40zM90 80l10-42 10 42zM104 78l9-30 9 30z" fill="#141A2E"/><path d="M0 78h120v18H0z" fill="#10152A"/><path d="M46 80c3-6 22-6 26 0z" fill="#1E2640"/><path d="M53 76l3-7 2-1 1-4 2 3h2l-1 3 2 6z" fill="#0E1222"/>',
  po: '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CCBEA"/><stop offset="1" stop-color="#EAF5F2"/></linearGradient></defs><rect width="120" height="96" fill="url(#s)"/><circle cx="98" cy="18" r="9" fill="#FFF3B0"/><path d="M0 62c6-6 20-8 30 0z" fill="#E8D49A"/><path d="M14 60c-1-8 1-14 4-18" stroke="#7A5230" stroke-width="2" fill="none"/><path d="M18 42c-4-3-10-2-12 1 4 0 8 0 12-1zM18 42c4-4 10-4 12-1-4 1-8 1-12 1zM18 42c-1-4 1-7 4-8 0 3-1 6-4 8z" fill="#3E8A3A"/><path d="M0 62h120v34H0z" fill="#2A7AB8"/><path d="M86 64V28M97 64V36" stroke="#4A2E1A" stroke-width="1.6"/><path d="M78 32h8v15h-8c2-5 2-10 0-15zM97 38h8c-2 5-2 10 0 15h-8z" fill="#2A2A30"/><circle cx="82" cy="39" r="2" fill="#F2F0EA"/><path d="M86 28h6l-2 2 2 2h-6z" fill="#C0392B"/><path d="M70 62h38l-5 9H76z" fill="#5A3A24" stroke="#3A2414" stroke-width=".6"/><path d="M74 66h30" stroke="#C9973A" stroke-width=".8"/><path d="M0 70c10-2 20 2 30 0s20-2 30 0 20 2 30 0 20-2 30 0" stroke="#A8DCF2" stroke-width="1.2" fill="none"/><path d="M0 82c10-4 20 4 30 0s20-4 30 0 20 4 30 0 20-4 30 0v14H0z" fill="#1E5E98"/>',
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
  [/огн|пламен|огонёк|жар-|фонар|огнед/, 'fire'], [/лед|льд/, 'ice'], [/самоцвет/, 'jade'], [/золот|клад|реликв/, 'gold'],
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
  gr_head: 'snake',
  no_skel: 'bone', no_shade: 'dark',
  jp_inu: 'stone', jp_hito: 'spirit',
  ne_norns: 'maiden',
  sp_venom: 'snake', sp_wind: 'storm', sp_coin: 'gold', sp_relic: 'gold', sp_feast: 'red', sp_horn: 'bronze', sp_omen: 'night', sp_plan: 'trade', sp_bless: 'sun',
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
// Рисунок карточки — готовая картинка, а не живой SVG: на экране вместо сотни узлов — один <img>.
// Вид (22.12.2026): «наклейка» с объёмом — светлая кайма с тенью, тело цветом краски, сверху свет, снизу тень,
// по краю блик и полутень (маска по заливкам знака, контур поверх не задевается), жирный контур и один акцент.
// Все рисунки заранее растрируются при запуске (preloadArt в 95-boot): SVG → картинка ART_PX × ART_PX.
const ART_URL = new Map(), ART_PX = 264;
function artSVG(g, c1, c3, ink) {
  const css = `*{stroke-linecap:round;stroke-linejoin:round}.h *{stroke:#FFFDF6;stroke-width:10;fill:none}.h .fo,.h .f{fill:#FFFDF6}`
    + `.u *{stroke:${c1};stroke-width:6;fill:none}.u .fo,.u .f{fill:${c1}}`
    + `.o *{stroke:${ink};stroke-width:2.6;fill:none}.o .fo{fill:${c1}}.o .f{fill:${c3};stroke:${ink};stroke-width:1.8}`
    + '.m *{stroke:#000;stroke-width:2.6;fill:none}.m .fo,.m .f{fill:#fff}.b *{stroke:none;fill:none}.b .fo,.b .f{fill:#000}';
  const box = 'x="-6" y="-6" width="60" height="60"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 60 60" width="${ART_PX}" height="${ART_PX}"><style>${css}</style><defs>`
    + '<filter id="d" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.2" flood-color="#000" flood-opacity=".45"/></filter>'
    + '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".06" stop-color="#fff" stop-opacity=".42"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset=".52" stop-color="#000" stop-opacity="0"/><stop offset=".95" stop-color="#000" stop-opacity=".34"/></linearGradient>'
    + `<mask id="m" maskUnits="userSpaceOnUse" ${box}><g class="m">${g}</g></mask>`
    + `<mask id="s" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/><g class="b" transform="translate(-2.6 -3.2)">${g}</g></mask>`
    + `<mask id="i" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#fff"/><g class="b" transform="translate(2.3 2.8)">${g}</g></mask></defs>`
    + `<g filter="url(#d)"><g class="h">${g}</g></g><g class="u">${g}</g><g class="o">${g}</g>`
    + `<g mask="url(#m)"><rect ${box} fill="url(#g)"/><g mask="url(#s)"><rect ${box} fill="#000" opacity=".26"/></g><g mask="url(#i)"><rect ${box} fill="#fff" opacity=".4"/></g></g></svg>`;
}
const artSrc = (id) => { const g = GLYPH[id]; if (!g) return ''; const [c1, , c3] = cardPal(id); return 'data:image/svg+xml,' + encodeURIComponent(artSVG(g, c1, c3, INK)); };
function artURL(id) {
  let u = ART_URL.get(id);
  if (!u) { u = artSrc(id); if (u) ART_URL.set(id, u); }
  return u || '';
}
function cardArt(id) { const u = artURL(id); return u ? `<img class="gl cg ci" src="${u}" alt="" draggable="false" decoding="async">` : ''; }
// Заранее: рисунки карточек и сцены фракций растрировать в готовые картинки, понемногу, пока идёт заставка или меню.
// Возвращает обещание «всё готово» (его ждёт заставка, 95-boot). Не вышло растрировать — остаётся SVG, вид тот же.
const ART_WARM = [];
function preloadArt() {
  if (preloadArt.p) return preloadArt.p;
  if (typeof Image !== 'function') return (preloadArt.p = Promise.resolve());
  const load = (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; return (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => im); };
  const warm = (src) => load(src).then((im) => { ART_WARM.push(im); }, () => {});
  const bake = (src, w, h, type, done) => load(src).then((im) => new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(im, 0, 0, w, h);
    c.toBlob((b) => { if (b) done(URL.createObjectURL(b)); ok(); }, type, 0.92);
  })).catch(() => {});
  // Сначала — то, без чего не начать: сцены и карты 1–2 уровней (их ждёт заставка). Остальные — следом, в фоне, по одной:
  // пока карта не растрирована, показывается её SVG. Ушедшие из игры карты (gone) заранее не готовим.
  const cards = Object.keys(CARD).filter((id) => GLYPH[id] && !CARD[id].gone);
  const card = (id) => () => bake(artSrc(id), ART_PX, ART_PX, 'image/png', (u) => { ART_URL.set(id, u); return warm(u); });
  const first = Object.keys(CSC).map((t) => () => bake(cscURL(t), 300, 252, 'image/jpeg', (u) => { CSC_URL[t] = u; }))
    .concat([() => cscStyles()])
    .concat(cards.filter((id) => CARD[id].tier <= 2).map(card));
  const rest = cards.filter((id) => !(CARD[id].tier <= 2)).map(card).concat(Object.keys(SCENE).map((t) => () => warm(sceneURL(t).slice(5, -2))));
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // очередь берёт следующую работу и между работами отдаёт кадр анимациям
  const queue = (jobs, n, ms) => {
    let i = 0;
    const run = async () => { while (i < jobs.length) { const j = jobs[i++]; try { await j(); } catch (e) { /* останется SVG */ } await pause(ms); } };
    return Promise.all(Array.from({ length: n }, run));
  };
  const p1 = queue(first, 3, 0);
  p1.then(() => queue(rest, 1, 30));
  return (preloadArt.p = p1.then(() => {}));
}

// ---------- портреты героев ----------
// кожа, волосы, одежда; волосы, борода, убор (hat) и мелочи (уши эльфа, повязка, очки, крест на котте); предмет — знак героя
const SKIN = { l: '#F6D3B5', o: '#E2B48A', t: '#C98E5E', b: '#9A6440', g: '#EBC79A', p: '#D7E4EA' };
const HAIR = { blk: '#24201F', brn: '#5A3620', red: '#A8452A', bln: '#E6C36A', gry: '#C9C4BC', wht: '#F2F0EA', dkb: '#3A2A1E' };
const HERO_LOOK = {
  hercules: { skin: 'o', hair: 'brn', hs: 'short', beard: 'full', cloth: '#2F6FB8', hat: 'crown', mail: true },
  athena: { skin: 'l', hair: 'red', hs: 'long', cloth: '#1C5FA8', hat: 'crown', gem: '#2F8FE0' },
  hermes: { skin: 'o', hair: 'bln', hs: 'short', beard: 'mous', cloth: '#3B7FC4', hat: 'beret', hc: '#C0392B', fe: '#F2F0EA' },
  odin: { skin: 'l', hair: 'gry', hs: 'long', beard: 'long', cloth: '#3B4A6B', hat: 'fur', patch: true },
  thor: { skin: 'l', hair: 'red', hs: 'long', beard: 'full', cloth: '#9A2E26', hat: 'helmWing' },
  hel: { skin: 'p', hair: 'wht', hs: 'long', cloth: '#2E2A3E', hat: 'crown', hc: '#A9C8DC', gem: '#7CF0C8', half: true },
  freya: { skin: 'l', hair: 'bln', hs: 'braids', cloth: '#2C8A9A', hat: 'helmSpike' },
  ra: { skin: 'o', hair: 'bln', hs: 'curly', cloth: '#F2EEE6', cross: '#C0392B', hat: 'halo' },
  anubis: { skin: 't', hair: 'brn', hs: 'short', beard: 'short', cloth: '#7A5A3A', hat: 'hood', hc: '#6E5034' },
  isis: { skin: 'l', hair: 'brn', hs: 'none', cloth: '#F1E6C8', cross: '#E0A526', hat: 'wimple' },
  thoth: { skin: 'o', hair: 'gry', hs: 'none', beard: 'long', cloth: '#F2EEE6', cross: '#E0A526', hat: 'mitre', specs: true },
  babayaga: { skin: 'l', hair: 'bln', hs: 'long', cloth: '#3E8A4A', hat: 'leaves', elf: true },
  veles: { skin: 'o', hair: 'dkb', hs: 'long', beard: 'full', cloth: '#5A6A3A', hat: 'antlers', elf: true },
  sadko: { skin: 'l', hair: 'bln', hs: 'short', cloth: '#2D9A5A', hat: 'bardcap', hc: '#2D6A4A', fe: '#F2E6A8', elf: true },
  amaterasu: { skin: 'p', hair: 'blk', hs: 'short', beard: 'short', cloth: '#3A2A4E', hat: 'hood', hc: '#4A2E6A', glow: '#B07CF0' },
  susanoo: { skin: 'p', hair: 'gry', hs: 'short', beard: 'mous', cloth: '#4A5A6E', hat: 'helmKnight', fe: '#7CF0C8', glow: '#7CF0C8' },
  izanami: { skin: 'p', hair: 'wht', hs: 'long', cloth: '#5A4A6E', hat: 'crown', hc: '#B8C0D8', gem: '#A05BE0' },
  tonatiuh: { skin: 'g', hair: 'gry', hs: 'long', cloth: '#3A2A3E', hat: 'witch', hc: '#2A2230', band: '#8DBE2B', nose: true },
  tlaloc: { skin: 'b', hair: 'blk', hs: 'long', cloth: '#2E6F8A', hat: 'witch', hc: '#2E4A6A', band: '#7CD0F0' },
  xochiquetzal: { skin: 't', hair: 'red', hs: 'long', cloth: '#D45B92', hat: 'flowers' },
  morrigan: { skin: 'p', hair: 'blk', hs: 'long', cloth: '#2A2E3A', hat: 'crowhood' },
  dagda: { skin: 'o', hair: 'wht', hs: 'none', beard: 'long', cloth: '#2E5A9E', hat: 'wizard', hc: '#3A4FA8', band: '#E0A526' },
  nuwa: { skin: 'o', hair: 'red', hs: 'braids', cloth: '#C46A2E', hat: 'circlet' },
  jadeemperor: { skin: 'o', hair: 'brn', hs: 'none', beard: 'long', cloth: '#A8561A', hat: 'crown', gem: '#2FB8E0', mail: true },
  gilgamesh: { skin: 't', hair: 'blk', hs: 'short', beard: 'short', cloth: '#9A1F4F', hat: 'beret', hc: '#5A2A3E', fe: '#E0A526' },
  enki: { skin: 'l', hair: 'gry', hs: 'short', beard: 'mous', cloth: '#D9407A', hat: 'beret', hc: '#2A2E3A', specs: true },
  rostam: { skin: 'o', hair: 'blk', hs: 'short', beard: 'mous', cloth: '#A82822', hat: 'horned' },
  scheherazade: { skin: 'o', hair: 'blk', hs: 'long', cloth: '#E2473F', hat: 'tiara' },
  vishnu: { skin: 'o', hair: 'brn', hs: 'short', beard: 'full', cloth: '#634222', hat: 'wolf' },
  durga: { skin: 'o', hair: 'red', hs: 'long', cloth: '#9A6B3E', hat: 'band' },
  maui: { skin: 'l', hair: 'red', hs: 'short', beard: 'full', cloth: '#2A44A8', hat: 'tricorn', patch: true },
  pele: { skin: 't', hair: 'blk', hs: 'long', cloth: '#C0392B', hat: 'tricorn', fe: '#F2F0EA' },
};

function heroArt(id) {
  // герои версии 12 носят портрет прежнего героя своей фракции (поле look)
  const lk = typeof HERO !== 'undefined' && HERO[id] && HERO[id].look;
  const L = HERO_LOOK[id] || (lk && HERO_LOOK[lk]);
  if (!L) return glyph('h_' + (lk || id));
  const ink = INK;
  const sk = SKIN[L.skin] || SKIN.o, hr = HAIR[L.hair] || HAIR.brn, cl = L.cloth, H = L.hat;
  const P = [];
  const p = (d, fill, extra) => P.push(`<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round" ${extra || ''}/>`);
  const face = 'M16.3 18c0-7 3.5-10.5 7.7-10.5s7.7 3.5 7.7 10.5c-2-3-5-5-7.7-5.5-2.7.5-5.7 2.5-7.7 5.5z';
  // сзади: волосы, кольчужный капюшон, покрывало монахини
  if (L.mail) p('M14 24c0-11 4-17 10-17s10 6 10 17v9c-3 2-6 3-10 3s-7-1-10-3z', '#AEB6BE');
  if (H === 'wimple') p('M13 22c-1 10 0 18-2 24h26c-2-6-1-14-2-24-2-12-20-12-22 0z', '#2A2630');
  if (L.hs === 'long') p('M14 20c-2 10-1 18-3 24h26c-2-6-1-14-3-24-2-10-18-10-20 0z', hr);
  if (L.hs === 'braids') p('M15 22c-3 8-2 14-4 20l5 1c2-6 1-13 2-19zM33 22c3 8 2 14 4 20l-5 1c-2-6-1-13-2-19z', hr);
  // плечи и одежда
  p('M4 48c1-8 7-13 13-14h14c6 1 12 6 13 14z', cl);
  if (L.cross) P.push(`<path d="M24 40v8M20.5 43.5h7" stroke="${L.cross}" stroke-width="2.2"/>`);
  else P.push(`<path d="M18 34l6 7 6-7" fill="none" stroke="${ink}" stroke-width="1.1" opacity=".55"/>`);
  if (L.mail) P.push(`<path d="M15 34c3 2 6 3 9 3s6-1 9-3" fill="none" stroke="${ink}" stroke-width=".7" stroke-dasharray="1 1"/>`);
  // уши эльфа, шея, лицо
  if (L.elf) p('M17 20c-3-1-5.5-4-6.5-8 2.5 0 4.5 1.5 6.5 4zM31 20c3-1 5.5-4 6.5-8-2.5 0-4.5 1.5-6.5 4z', sk);
  p('M20 26h8v9h-8z', sk, 'filter="brightness(.9)"');
  p('M16.5 19c0-6 3.3-10 7.5-10s7.5 4 7.5 10c0 6-3 11-7.5 11s-7.5-5-7.5-11z', sk);
  if (L.half) P.push(`<path d="M24 9c4.2 0 7.5 4 7.5 10 0 6-3 11-7.5 11z" fill="#3B3550" opacity=".85"/><circle cx="27.5" cy="19.5" r="1.6" fill="#7CF0C8"/>`);
  const ey = 19.5, eye = L.glow || ink;
  P.push(`<ellipse cx="20.8" cy="${ey}" rx="1.1" ry="1.3" fill="${eye}"/>`);
  if (!L.half) P.push(L.patch ? `<path d="M25.5 18h4M24 16.5l8-3" stroke="${ink}" stroke-width="1.6"/><rect x="25.6" y="17.8" width="3.6" height="2.8" rx="1" fill="${ink}"/>` : `<ellipse cx="27.2" cy="${ey}" rx="1.1" ry="1.3" fill="${eye}"/>`);
  P.push(`<path d="M19 16.6c1-.6 2.2-.6 3.2 0${L.half ? '' : 'M25.8 16.6c1-.6 2.2-.6 3.2 0'}" fill="none" stroke="${hr}" stroke-width="1.1" stroke-linecap="round"/>`);
  P.push(`<path d="M22.4 25.2c1 .7 2.2.7 3.2 0" fill="none" stroke="#9A3A2A" stroke-width="1.1" stroke-linecap="round"/>`);
  if (L.nose) p('M24 19c1 3 3 5 1 6-1 .5-2 0-2-1z', sk);
  P.push(`<circle cx="19.6" cy="22.6" r="1.2" fill="#E88A7A" opacity=".35"/><circle cx="28.4" cy="22.6" r="1.2" fill="#E88A7A" opacity=".35"/>`);
  if (L.specs) P.push(`<g fill="none" stroke="${ink}" stroke-width=".8"><circle cx="20.8" cy="19.5" r="2.4"/><circle cx="27.2" cy="19.5" r="2.4"/><path d="M23.2 19.3h1.6"/></g>`);
  // борода
  if (L.beard === 'full') p('M16.8 21c1 6 3 11 7.2 11s6.2-5 7.2-11c-1 3-3 4-4 4-1-1-5-1-6.4 0-1 0-3-1-4-4z', hr);
  if (L.beard === 'long') p('M17 21c0 8 3 16 7 18 4-2 7-10 7-18-1 3-3 4-4 4-1-1-5-1-6 0-1 0-3-1-4-4z', hr);
  if (L.beard === 'short') p('M17.5 23c1 4 3 7 6.5 7s5.5-3 6.5-7c-2 1.5-3 2-4 1.5-1.5-.6-3.5-.6-5 0-1 .5-2 0-4-1.5z', hr);
  if (L.beard === 'mous') p('M20 24.2c1.6-1 2.8-1 4-.2 1.2-.8 2.4-.8 4 .2-1.6 1.6-2.8 1-4 .6-1.2.4-2.4 1-4-.6z', hr);
  // волосы спереди; кольчуга обрамляет лицо
  if (L.hs === 'long' || L.hs === 'braids') p(face, hr);
  if (L.hs === 'short') p('M16.4 17c0-6 3.4-9 7.6-9s7.6 3 7.6 9c-2-2-4-3-7.6-3s-5.6 1-7.6 3z', hr);
  if (L.hs === 'curly') P.push(`<path d="M16.2 18c-1-3 0-6 2-7 0-2 2-4 4-3 1-2 4-2 5 0 2-1 4 1 4 3 2 1 3 4 2 7-1-2-3-3-4-3-1 1-3 1-4 0-1 1-3 1-4 0-2 0-4 1-5 3z" fill="${hr}" stroke="${ink}" stroke-width="1.2"/>`);
  if (L.mail) { p(face, '#AEB6BE'); P.push(`<path d="M18 13.5c2-1.5 4-2.2 6-2.2s4 .7 6 2.2" fill="none" stroke="${ink}" stroke-width=".7" stroke-dasharray="1 1"/>`); }
  // головной убор
  const gold = L.hc || '#E0A526';
  if (H === 'crown') { p('M16 15l-1-8 4.5 3.5L24 4l4.5 6.5L33 7l-1 8c-2-1-5-1.6-8-1.6s-6 .6-8 1.6z', gold); P.push(`<circle cx="24" cy="10.5" r="1.4" fill="${L.gem || '#C0392B'}" stroke="${ink}" stroke-width=".6"/><circle cx="19" cy="12.2" r=".8" fill="${L.gem || '#C0392B'}"/><circle cx="29" cy="12.2" r=".8" fill="${L.gem || '#C0392B'}"/>`); }
  if (H === 'hood') p('M13 24c0-12 5-18 11-18s11 6 11 18l-3 8c0-10-3-17-8-17s-8 7-8 17z', L.hc || '#3B4A6B');
  if (H === 'helmWing') { p('M15.5 16c0-6 4-9 8.5-9s8.5 3 8.5 9z', '#9AA6B2'); p('M15 13c-4-2-7-6-7-9 3 1 5 3 7 6zM33 13c4-2 7-6 7-9-3 1-5 3-7 6z', '#F2F0EA'); }
  if (H === 'helmSpike') { p('M15.5 16c0-6 4-9 8.5-9s8.5 3 8.5 9z', '#B8BEC6'); p('M23 7l1-6 1 6z', '#B8BEC6'); p('M15.5 16h17v2h-17z', '#E0A526', 'stroke-width=".7"'); }
  if (H === 'horned') { p('M16 13c-4-1-7-4-7-9 2 2 5 3 8 5zM32 13c4-1 7-4 7-9-2 2-5 3-8 5z', '#F2E6C8'); p('M15.5 16c0-6 4-9 8.5-9s8.5 3 8.5 9z', '#6E7884'); p('M15.5 16h17v2h-17z', '#3E4650', 'stroke-width=".7"'); P.push(`<path d="M24 7v9" stroke="${ink}" stroke-width=".8"/>`); }
  if (H === 'helmKnight') { p('M15 18c0-7 4-11 9-11s9 4 9 11h-2c-1-3-3-5-7-5s-6 2-7 5z', '#B8C0C8'); p('M16 10c2-3 5-4.5 8-4.5s6 1.5 8 4.5l-1 2c-2-2-4.5-3-7-3s-5 1-7 3z', '#8E98A4'); p('M24 6c-1-3 0-5 3-6 0 2 1 3 3 3-2 1-4 2-6 3z', L.fe || '#C0392B', 'stroke-width=".8"'); }
  if (H === 'fur') { p('M15 15c0-5 4-8 9-8s9 3 9 8z', '#7A3A2A'); p('M14 15c3-1 6-1.5 10-1.5s7 .5 10 1.5v3c-3-1-6-1.5-10-1.5s-7 .5-10 1.5z', '#8A6A4A'); }
  if (H === 'halo') P.push(`<ellipse cx="24" cy="5.6" rx="8" ry="2.4" fill="none" stroke="#F2C84A" stroke-width="1.8"/><ellipse cx="24" cy="5.6" rx="8" ry="2.4" fill="none" stroke="#FFF4C4" stroke-width=".6"/>`);
  if (H === 'wimple') { p('M16 17c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5v9c-2 3-5 5-8 5s-6-2-8-5zM18.2 18v7c1.5 2.5 3.6 4 5.8 4s4.3-1.5 5.8-4v-7c0-5-2.4-8-5.8-8s-5.8 3-5.8 8z', '#F6F2EA', 'fill-rule="evenodd"'); p('M15 14c1-5 4-8 9-8s8 3 9 8c-2-1.5-5-2.5-9-2.5s-7 1-9 2.5z', '#2A2630'); }
  if (H === 'mitre') { p('M17 15c0-5 2-9 3.5-12L24 6l3.5-3c1.5 3 3.5 7 3.5 12-2-.8-4.5-1.2-7-1.2s-5 .4-7 1.2z', '#F2EEE6'); P.push(`<path d="M24 7v6M21.5 9.5h5" stroke="#E0A526" stroke-width="1.2"/>`); p('M17 15c2-.8 4.5-1.2 7-1.2s5 .4 7 1.2v1.8c-2-.8-4.5-1.2-7-1.2s-5 .4-7 1.2z', '#E0A526', 'stroke-width=".6"'); }
  if (H === 'wizard' || H === 'witch') {
    const w = H === 'witch';
    p(w ? 'M8 15.5c0-2 7-3.5 16-3.5s16 1.5 16 3.5c-4 1.4-10 2-16 2s-12-.6-16-2z' : 'M11 15.5c0-2 6-3.5 13-3.5s13 1.5 13 3.5c-3 1.2-8 1.8-13 1.8s-10-.6-13-1.8z', L.hc);
    p(w ? 'M16.5 13.6c1-4 3-8 5-11 1.5-2 4-2 5.5 0 1.5 1 3.5 1 5.5 0-2 2-4 3-5 3 1 3 1.4 5 1.4 8-3 .8-9.4.8-12.4 0z' : 'M16.5 13.6c1-5 3-9 6-12.4 2-1 5 0 7 2-2 0-3.5.5-4.5 2 1.5 3 2 5 2.5 8.4-3 .8-8 .8-11 0z', L.hc);
    p('M16.6 12.2c3 .8 8.8.8 11.8 0l.2 1.7c-3 .8-9 .8-12.2 0z', L.band, 'stroke-width=".6"');
    if (!w) P.push(`<path d="M23 6.5l.6 1.6 1.7.1-1.3 1 .5 1.7-1.5-1-1.5 1 .5-1.7-1.3-1 1.7-.1z" fill="#FFE07A"/>`);
  }
  if (H === 'beret') { p('M14 15c-1-4 3-8 10-8s12 3 11 7c-1 2-3 2-5 2H17c-2 0-3-.5-3-1z', L.hc); if (L.fe) p('M30 9c3-3 8-5 11-4-2 3-6 5-11 5z', L.fe, 'stroke-width=".8"'); }
  if (H === 'bardcap') { p('M15 15c0-4 4-7.5 9-7.5s9 3.5 9 7.5z', L.hc); p('M29 10c4-4 9-6 12-5-2 3-7 6-12 6z', L.fe, 'stroke-width=".8"'); }
  if (H === 'tricorn') { p('M10 15c2-7 7-10 14-10s12 3 14 10c-3-1.5-5.5-1.2-7.5 1-2-1-4.5-1.6-6.5-1.6s-4.5.6-6.5 1.6c-2-2.2-4.5-2.5-7.5-1z', '#2A2420'); P.push(`<path d="M11 14.6c3-1 5.5-.6 7.5 1.4M37 14.6c-3-1-5.5-.6-7.5 1.4" fill="none" stroke="#E0A526" stroke-width=".9"/><circle cx="24" cy="10.5" r="1.6" fill="#F2F0EA" stroke="${ink}" stroke-width=".5"/>`); if (L.fe) p('M30 8c3-4 8-6 11-5-2 3-6 5-11 5z', L.fe, 'stroke-width=".8"'); }
  if (H === 'wolf') { p('M13 24c0-12 5-17 11-17s11 5 11 17l-3 8c0-10-3-16-8-16s-8 6-8 16z', '#7A828E'); p('M14.5 13l1-8.5 5 5zM33.5 13l-1-8.5-5 5z', '#7A828E'); p('M18 11c2-4 4-5.5 6-5.5s4 1.5 6 5.5c-2 2-4 3-6 3s-4-1-6-3z', '#9AA2AE'); P.push(`<circle cx="21" cy="9.4" r=".8" fill="#F2C84A"/><circle cx="27" cy="9.4" r=".8" fill="#F2C84A"/><circle cx="24" cy="12.8" r="1" fill="${ink}"/>`); }
  if (H === 'leaves') for (const [x, y, a] of [[16.5, 14, -50], [18.8, 11.2, -30], [21.6, 9.6, -12], [26.4, 9.6, 12], [29.2, 11.2, 30], [31.5, 14, 50]]) P.push(`<ellipse cx="${x}" cy="${y}" rx="2.3" ry="1.1" transform="rotate(${a} ${x} ${y})" fill="#5FB45A" stroke="${ink}" stroke-width=".6"/>`);
  if (H === 'antlers') P.push(`<path d="M17 11c-3-3-5-6-5-9M15 8c-2 0-4-1-5-2M31 11c3-3 5-6 5-9M33 8c2 0 4-1 5-2" fill="none" stroke="#C9A06A" stroke-width="2.2" stroke-linecap="round"/><path d="M17 11c-3-3-5-6-5-9M31 11c3-3 5-6 5-9" fill="none" stroke="${ink}" stroke-width=".6"/>`);
  if (H === 'flowers') for (const [x, y, c] of [[17, 10, '#FFC6DD'], [21, 7.5, '#F2B83A'], [25.5, 7, '#D45B92'], [30, 9, '#FFC6DD']]) P.push(`<circle cx="${x}" cy="${y}" r="2.6" fill="${c}" stroke="${ink}" stroke-width=".8"/><circle cx="${x}" cy="${y}" r=".9" fill="#E8B83A"/>`);
  if (H === 'circlet') P.push(`<path d="M16.6 14c2-1.5 4.6-2.4 7.4-2.4s5.4.9 7.4 2.4" fill="none" stroke="#E0A526" stroke-width="1.8"/><circle cx="24" cy="11.6" r="1.4" fill="#2FB8E0" stroke="${ink}" stroke-width=".6"/>`);
  if (H === 'crowhood') { p('M12 26c0-14 6-21 12-21s12 7 12 21l-3 6c0-11-3-18-9-18s-9 7-9 18z', '#2A2E3A'); P.push(`<path d="M24 5c-2 3-4 4-6 4M24 5c2 3 4 4 6 4" fill="none" stroke="#7484B8" stroke-width=".8"/>`); }
  if (H === 'band') P.push(`<path d="M16.5 14c2-1 4.5-1.5 7.5-1.5s5.5.5 7.5 1.5" fill="none" stroke="#7A4A2A" stroke-width="2.4"/><path d="M31 13.6l4 3M31 14l3.4-1" stroke="#7A4A2A" stroke-width="1.4" stroke-linecap="round"/>`);
  if (H === 'tiara') { P.push(`<path d="M16.8 14c2-1.2 4.6-2 7.2-2s5.2.8 7.2 2" fill="none" stroke="#E0A526" stroke-width="1.6"/><path d="M24 12l-1.6-3 1.6-1.6 1.6 1.6z" fill="#C0392B" stroke="${ink}" stroke-width=".5"/>`); p('M18 26c2 2 4 3 6 3s4-1 6-3v6c-2 1-4 1.5-6 1.5s-4-.5-6-1.5z', '#F2F0EA', 'opacity=".9" stroke-width=".7"'); }
  // предмет — знак героя, маленький, внизу справа
  const attr = GLYPH['h_' + id] ? `<g class="hattr" transform="translate(29.5 29.5) scale(.38)"><circle cx="24" cy="24" r="22" fill="#FFF8E8" stroke="${ink}" stroke-width="2.4"/><g class="cg-o" style="--ink:${ink};--c2:${cl};--c3:${ink}">${GLYPH['h_' + id]}</g></g>` : '';
  return `<svg class="gl hart" viewBox="0 0 48 48" aria-hidden="true">${P.join('')}${attr}</svg>`;
}
