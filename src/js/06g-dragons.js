// ===================== ДРАКОНЫ: поглощение из витрины =====================
// R.consume(m, 'best') — случайное или самое сильное; ate — после того как ваше существо что-то поглотило.
// Дракон, который что-то поглотил, сыт (m.fed): в начале боя дышит на BREATH_N случайных врагов и снова голоден. breath2 — дышит ещё раз.
// breathed — ваш Дракон дохнул огнём; breathAll — дыхание достаётся всем врагам.
BREW.pe = { s: 'Шипы', kw: 'thorns' };
const BREATH_N = 2;
const breathOf = (tier) => tier || 1;

CARD_LIST.push(
  { id: 'pe_light', name: 'Кобольд-слуга', tribe: 'pe', tier: 1, atk: 2, hp: 4, text: 'После того как другое ваше существо что-то поглотило, получает +{1}/+{1}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(m, n, n); } } },
  { id: 'pe_lion', name: 'Ящер-страж', tribe: 'pe', tier: 1, atk: 3, hp: 5, kw: ['taunt'], gkw: ['shield'], text: '' },
  { id: 'rp_spark', name: 'Дракончик-искра', tribe: 'pe', tier: 1, atk: 3, hp: 3, text: 'Когда вы продаёте это существо, случайный ваш Дракон поглощает существо из витрины.',
    fx: { sell(R) { R.consume(R.rand(R.P.board.filter(isTr('pe')))); } } },
  { id: 'pe_carpet', name: 'Крылатый змей', tribe: 'pe', tier: 2, atk: 4, hp: 4, text: '<b>Клич:</b> {2} бесплатных обновления витрины в этом ходу.',
    fx: { play(R, m, n) { R.freeRoll(2 * n); } } },
  { id: 'pe_glutton', name: 'Прожорливый змей', tribe: 'pe', tier: 2, atk: 4, hp: 4, text: '<b>Клич:</b> поглощает самое сильное существо витрины.',
    fx: { play(R, m) { R.consume(m, 'best'); } } },
  { id: 'pe_peri', name: 'Дымный дракончик', tribe: 'pe', tier: 2, atk: 4, hp: 4, kw: ['stealth'], text: 'После того как другое ваше существо что-то поглотило, получает +{2}/+{1}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(m, 2 * n, n); } } },
  { id: 'rp_picky', name: 'Привередливый дракон', tribe: 'pe', tier: 2, atk: 2, hp: 4, text: 'После того как вы обновили витрину, получает +{1}/+{1}.',
    fx: { roll(R, m, n) { R.buff(m, n, n); } } },
  { id: 'pe_ghoul', name: 'Пещерный дракон', tribe: 'pe', tier: 3, atk: 5, hp: 6, text: '<b>В конце хода:</b> поглощает случайное существо из витрины.',
    fx: { eot(R, m) { R.consume(m); } } },
  { id: 'pe_chick', name: 'Драконья нянька', tribe: 'pe', tier: 3, atk: 4, hp: 5, text: 'После того как другое ваше существо что-то поглотило, оно получает +{2}/+{2}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(e, 2 * n, 2 * n); } } },
  { id: 'pe_cupbearer', name: 'Укротитель драконов', tribe: 'pe', tier: 3, atk: 5, hp: 5, text: '<b>Клич:</b> два других случайных ваших существа Драконов поглощают по существу из витрины.',
    fx: { play(R, m) { const l = R.others(m, (x) => isTribe(x, 'pe')); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.consume(t); } } } },
  { id: 'pe_ember', name: 'Огнегривый змей', tribe: 'pe', tier: 3, atk: 5, hp: 5, text: 'Когда ваш Дракон дышит огнём, он навсегда получает +{1}/+{1}.',
    fx: { breathed(C, s, m, n, t) { C.perm(t, n, n); } }, bv: (x) => 0.5 * x.k * Math.min(6, x.left) * Math.min(3, x.tr('pe')) * 0.6 },
  { id: 'pe_serpent', name: 'Линдворм', tribe: 'pe', tier: 4, atk: 6, hp: 8, text: '<b>В начале хода:</b> поглощает случайное существо из витрины.',
    fx: { sot(R, m) { R.consume(m); } } },
  { id: 'pe_manydiv', name: 'Двуглавый дракон', tribe: 'pe', tier: 4, atk: 5, hp: 6, breath2: 1, text: '<b>Клич:</b> поглощает случайное существо из витрины. Дышит дважды.', gtext: '<b>Клич:</b> поглощает два случайных существа из витрины. Дышит трижды.',
    fx: { play(R, m) { R.consume(m); } }, bv: (x) => 1.5 + (x.shop ? 3 : 0) },
  { id: 'rp_hoard', name: 'Хранитель клада', tribe: 'pe', tier: 4, atk: 6, hp: 8, kw: ['taunt'], text: 'После того как ваше существо что-то поглотило, вы получаете {1} золотой.', gtext: 'После того как ваше существо что-то поглотило, вы получаете 2 золотых.',
    fx: { ate(R, m, n) { R.gold(n); } } },
  { id: 'pe_whitediv', name: 'Белый дракон', tribe: 'pe', tier: 5, atk: 8, hp: 11, text: 'Ваши Драконы, поглощая, получают и свойства поглощённого (Провокацию, Щит, Яд…).', gtext: 'Ваши Драконы, поглощая, получают и свойства поглощённого (Провокацию, Щит, Яд…), а числа — целиком, а не половину.' },
  { id: 'pe_knight', name: 'Красный дракон', tribe: 'pe', tier: 5, atk: 8, hp: 9, text: '<b>Клич:</b> поглощает самое сильное существо витрины.',
    fx: { play(R, m) { R.consume(m, 'best'); } } },
  { id: 'pe_simurgh', name: 'Королева драконов', tribe: 'pe', tier: 6, atk: 10, hp: 12, text: '<b>В конце хода:</b> два других случайных ваших существа Драконов поглощают по существу из витрины.',
    fx: { eot(R, m) { const l = R.others(m, (x) => isTribe(x, 'pe')); for (let j = 0; j < 2 && l.length; j++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.consume(t); } } } },
  { id: 'pe_mountain', name: 'Древний дракон', tribe: 'pe', tier: 6, atk: 11, hp: 13, text: '<b>Клич:</b> поглощает три случайных существа из витрины.',
    fx: { play(R, m) { for (let j = 0; j < 3; j++) R.consume(m); } } },
  { id: 'pe_hoarder', name: 'Дракон-скопидом', tribe: 'pe', tier: 7, atk: 12, hp: 14, text: 'Если вы выиграли бой, в начале следующего хода получаете {3} золотых.', hoard: 3 },
  { id: 'pe_ash', name: 'Пепельный дракон', tribe: 'pe', tier: 7, atk: 15, hp: 18, breathAll: 1, text: 'Дыхание ваших Драконов достаётся всем врагам, а не двум, но каждому — вдвое слабее.', gtext: 'Дыхание ваших Драконов достаётся всем врагам, а не двум, и каждому — в полную силу.', bv: (x) => 3 + 2.6 * x.tr('pe') },
  { id: 'tk_eggdrake', name: 'Дракон из яйца', tribe: 'pe', tier: 1, atk: 2, hp: 2, token: true, text: '' },
);

SPELL_LIST.push(
  { id: 'sp_lamp', name: 'Драконий голод', tr: 'pe', tier: 2, cost: 1, text: 'Выбранный Дракон <b>поглощает</b> случайное существо из витрины.',
    can: spShop, tg: (P, m) => isTribe(m, 'pe'), tgWhy: 'Нужен Дракон на столе', cast(R, t) { R.consume(t); } },
  { id: 'sp_jamshid', name: 'Пиршество драконов', tr: 'pe', tier: 6, cost: 4, text: 'Каждое ваше существо Драконов <b>поглощает</b> случайное существо из витрины.',
    can: (P) => spShop(P) || spHas('pe', 'Нет существ Драконов')(P), cast(R) { for (const t of R.P.board.filter(isTr('pe'))) R.consume(t); } },
  { id: 'sp_stoke', name: 'Драконий жар', tr: 'pe', tier: 4, cost: 2, text: 'Все ваши Драконы <b>сыты:</b> в этом бою каждый начнёт с дыхания.',
    can: (P) => (!P.board.some(isTr('pe')) ? 'Нет существ Драконов' : P.board.some((m) => isTribe(m, 'pe') && !m.fed) ? '' : 'Все Драконы уже сыты'),
    cast(R) { for (const t of R.P.board) if (isTribe(t, 'pe') && !t.fed) { t.fed = 1; if (!R.P.flash.includes(t.u)) R.P.flash.push(t.u); fxLog(R.P, { s: null, t: t.u, k: 'fed' }); } } },
);
