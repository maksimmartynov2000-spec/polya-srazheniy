// ===================== ДРАКОНЫ: поглощение из витрины =====================
// R.consume(m, 'best') — случайное или самое сильное; ate — после того как ваше существо что-то поглотило.
// Дракон, который что-то поглотил, сыт (m.fed): в начале боя дышит на BREATH_N случайных врагов и снова голоден. breath2 — дышит ещё раз.
BREW.pe = { s: 'поглощает из витрины', run(R, t) { R.consume(t); } };
const BREATH_N = 2;
const breathOf = (tier) => tier || 1;

CARD_LIST.push(
  { id: 'pe_light', name: 'Кобольд-слуга', tribe: 'pe', tier: 1, atk: 2, hp: 4, text: 'После того как другое ваше существо что-то поглотило, получает +{1}/+{1}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(m, n, n); } } },
  { id: 'pe_lion', name: 'Ящер-страж', tribe: 'pe', tier: 1, atk: 3, hp: 5, kw: ['taunt'], gkw: ['shield'], text: '' },
  { id: 'rp_spark', name: 'Дракончик-искра', tribe: 'pe', tier: 1, atk: 3, hp: 3, text: 'Когда вы продаёте это существо, случайное ваше существо поглощает существо из витрины.',
    fx: { sell(R) { R.consume(R.rand(R.P.board)); } } },
  { id: 'pe_carpet', name: 'Крылатый змей', tribe: 'pe', tier: 2, atk: 3, hp: 4, text: '<b>Клич:</b> {2} бесплатных обновления витрины в этом ходу.',
    fx: { play(R, m, n) { R.freeRoll(2 * n); } } },
  { id: 'pe_glutton', name: 'Прожорливый змей', tribe: 'pe', tier: 2, atk: 4, hp: 3, text: '<b>Клич:</b> поглощает самое сильное существо витрины.',
    fx: { play(R, m) { R.consume(m, 'best'); } } },
  { id: 'pe_peri', name: 'Дымный дракончик', tribe: 'pe', tier: 2, atk: 4, hp: 3, kw: ['stealth'], text: 'После того как другое ваше существо что-то поглотило, получает +{2}/+{1}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(m, 2 * n, n); } } },
  { id: 'rp_picky', name: 'Привередливый дракон', tribe: 'pe', tier: 2, atk: 2, hp: 4, text: 'После того как вы обновили витрину, получает +{1}/+{1}.',
    fx: { roll(R, m, n) { R.buff(m, n, n); } } },
  { id: 'pe_ghoul', name: 'Пещерный дракон', tribe: 'pe', tier: 3, atk: 3, hp: 4, text: '<b>В конце хода:</b> поглощает случайное существо из витрины.',
    fx: { eot(R, m) { R.consume(m); } } },
  { id: 'pe_chick', name: 'Драконья нянька', tribe: 'pe', tier: 3, atk: 4, hp: 5, text: 'После того как другое ваше существо что-то поглотило, оно получает +{2}/+{2}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(e, 2 * n, 2 * n); } } },
  { id: 'pe_cupbearer', name: 'Укротитель драконов', tribe: 'pe', tier: 3, atk: 4, hp: 5, text: '<b>Клич:</b> два других случайных ваших существа Драконов поглощают по существу из витрины.',
    fx: { play(R, m) { const l = R.others(m, (x) => isTribe(x, 'pe')); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.consume(t); } } } },
  { id: 'pe_serpent', name: 'Линдворм', tribe: 'pe', tier: 4, atk: 6, hp: 8, text: '<b>В начале хода:</b> поглощает случайное существо из витрины.',
    fx: { sot(R, m) { R.consume(m); } } },
  { id: 'pe_manydiv', name: 'Двуглавый дракон', tribe: 'pe', tier: 4, atk: 5, hp: 6, breath2: 1, text: '<b>Клич:</b> поглощает случайное существо из витрины. Дышит дважды.', gtext: '<b>Клич:</b> поглощает два случайных существа из витрины. Дышит трижды.',
    fx: { play(R, m) { R.consume(m); } }, bv: (x) => 1.5 + (x.shop ? 3 : 0) },
  { id: 'rp_hoard', name: 'Хранитель клада', tribe: 'pe', tier: 4, atk: 6, hp: 8, kw: ['taunt'], text: 'После того как ваше существо что-то поглотило, вы получаете {1} золотой (не больше {2} за ход).', gtext: 'После того как ваше существо что-то поглотило, вы получаете 2 золотых (не больше 4 за ход).',
    fx: { ate(R, m) { if (m.ht !== R.G.round) { m.ht = R.G.round; m.hn = 0; } if (m.hn < (m.g ? 4 : 2)) { m.hn++; R.gold(1); } else R.capped(m); } } },
  { id: 'pe_whitediv', name: 'Белый дракон', tribe: 'pe', tier: 5, atk: 6, hp: 8, text: 'Ваши существа, поглощая, получают и свойства поглощённого (Провокацию, Щит, Яд…).', gtext: 'Ваши существа, поглощая, получают и свойства поглощённого (Провокацию, Щит, Яд…), а числа — целиком, а не половину.' },
  { id: 'pe_knight', name: 'Красный дракон', tribe: 'pe', tier: 5, atk: 7, hp: 8, text: '<b>Клич:</b> поглощает самое сильное существо витрины.',
    fx: { play(R, m) { R.consume(m, 'best'); } } },
  { id: 'pe_simurgh', name: 'Королева драконов', tribe: 'pe', tier: 6, atk: 6, hp: 8, text: '<b>В конце хода:</b> два других случайных ваших существа Драконов поглощают по существу из витрины.',
    fx: { eot(R, m) { const l = R.others(m, (x) => isTribe(x, 'pe')); for (let j = 0; j < 2 && l.length; j++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.consume(t); } } } },
  { id: 'pe_mountain', name: 'Древний дракон', tribe: 'pe', tier: 6, atk: 8, hp: 9, text: '<b>Клич:</b> поглощает три случайных существа из витрины.',
    fx: { play(R, m) { for (let j = 0; j < 3; j++) R.consume(m); } } },
  { id: 'pe_hoarder', name: 'Дракон-скопидом', tribe: 'pe', tier: 7, atk: 9, hp: 10, text: 'Если вы выиграли бой, в начале следующего хода получаете {3} золотых.', hoard: 3 },
  { id: 'pe_black', name: 'Чёрный дракон', tribe: 'pe', tier: 7, atk: 10, hp: 10, text: '<b>В начале боя:</b> пожирает самое слабое существо противника: оно погибает, а дракон получает его атаку и здоровье.',
    fx: { soc(C, s, m) { const a = C.alive(1 - s); if (!a.length) return; C.trig(m); const t = a.reduce((x, y) => (y.atk + y.hp < x.atk + x.hp ? y : x)); const ea = t.atk, eh = t.hp; C.kill(m, t); C.buff(m, ea, eh); } } },
  { id: 'tk_eggdrake', name: 'Дракон из яйца', tribe: 'pe', tier: 1, atk: 2, hp: 2, token: true, text: '' },
);

SPELL_LIST.push(
  { id: 'sp_lamp', name: 'Драконий голод', tr: 'pe', tier: 2, cost: 1, text: 'Выбранное существо <b>поглощает</b> случайное существо из витрины.',
    can: spShop, tg: () => true, cast(R, t) { R.consume(t); } },
  { id: 'sp_jamshid', name: 'Пиршество драконов', tr: 'pe', tier: 6, cost: 4, text: 'Каждое ваше существо Драконов <b>поглощает</b> случайное существо из витрины.',
    can: (P) => spShop(P) || spHas('pe', 'Нет существ Драконов')(P), cast(R) { for (const t of R.P.board.filter(isTr('pe'))) R.consume(t); } },
);
