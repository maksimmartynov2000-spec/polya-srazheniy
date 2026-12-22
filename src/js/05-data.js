// ===================== ДАННЫЕ: фракции, свойства, существа, герои =====================
// Все существа и герои — свои: мотивы из мифов (общественное достояние), имена, тексты и рисунки — наши.
// Текст карты: {k} — число (у золотого в партиях версии 1–2 удваивалось; с версии 3 золотое срабатывает ещё раз);
// gtext — текст золотого для версий 1–2, gtext3 — для версии 3 и новее (если «ещё раз» не всё объясняет).
// Эффекты: play (Клич), afterPlay (после того как вы разыгрываете другое существо), sot/eot (начало/конец хода),
// sell (при продаже), gone (Жертва: это существо продали или принесли в жертву), sacr (после вашей жертвы),
// sumR (вы призвали другое существо), hand (пока в руке, в конце хода) — во время найма; soc (начало боя), dr (Посмертие),
// friendDie (погибло другое ваше существо), hurt (получил урон и выжил), shieldLost (ваше существо потеряло Щит),
// sum (вы призвали другое существо) — в бою. n — множитель: 1 (в версиях 1–2 у золотого 2).
// Флаги: merge — Слияние (можно выставить на другое ваше существо), mdr — Посмертие, которое при слиянии переходит к нему.
// Новые существа, заклинания таверны и герои — в 06-data2.js, указатели (CARD, POOL_IDS, HERO) — в 07-index.js.

const RULES = {
  hp: 30,              // здоровье героя (до 15.12.2026 — 40, без брони); броня — у каждого героя своя (armor)
  cap: (round) => (round <= 3 ? 5 : round <= 7 ? 10 : 15), // больше этого урона за бой не получить, пока живых больше capTop
  capTop: 4,
  maxBoard: 7,
  maxHand: 10,
  buy: 3, sell: 1, refresh: 1,
  maxGold: 10,
  goldAt: (round) => Math.min(10, round + 2),
  upBase: [0, 0, 5, 7, 8, 9, 10, 12], // цена улучшения до уровня 2…7 (7-й — правила версии 9, когда он открыт)
  shopSize: [0, 3, 4, 4, 5, 5, 6, 6],  // размер витрины на уровне 1…7
  copies: [0, 16, 15, 13, 11, 9, 7, 5], // копий каждого существа в общем пуле по уровням
  t7Round: 10,                         // 7-й уровень таверны — не раньше этого хода
  tribesPerGame: 5,                    // фракций в партии (из десяти) — плюс нейтральные
  spellChance: 0.35,                   // вероятность заклинания в витрине при её обновлении
  bankMax: 1,                          // Садко: сколько золота переходит в следующий ход
  // покупок за ход (существа и заклинания вместе; правила версии 6): 4 на первом ходу, дальше ×1,15 за ход, не больше 20
  // 4 5 5 6 7 8 9 11 12 14 16 19 20 … — у сильных ботов 99 % ходов укладываются в 4–6 покупок; бесконечные петли «купил — продал» обрываются
  buys: (round) => Math.min(20, Math.round(4 * Math.pow(1.15, Math.max(0, round - 1)))),
};

const TRIBES = {
  gr: { name: 'Рыцари', of: 'Рыцарей', hint: 'Кличи и усиления союзников' },
  no: { name: 'Северяне', of: 'Северян', hint: 'Посмертия и рост, когда гибнут союзники' },
  eg: { name: 'Орден', of: 'Ордена', hint: 'Святой орден: Щит, Возрождение, Провокация' },
  sl: { name: 'Эльфы', of: 'Эльфов', hint: 'Рост в конце хода и золото' },
  jp: { name: 'Нежить', of: 'Нежити', hint: 'Призыв мертвецов и рост от призванных' },
  az: { name: 'Ковен', of: 'Ковена', hint: 'Ведьмы и их слуги: жертвы ради силы и золота' },
  ne: { name: 'Наёмники', of: 'Наёмников', hint: 'Есть в каждой партии: экономика, Раскопки, Слияние' },
};
// шесть фракций; в партии — пять случайных и нейтральные
const TRIBE_IDS = ['gr', 'no', 'eg', 'sl', 'jp', 'az'];

const KW = {
  taunt: { name: 'Провокация', text: 'Противник обязан атаковать существ с Провокацией в первую очередь.' },
  shield: { name: 'Щит', text: 'Первый урон по существу полностью поглощается, и Щит исчезает.' },
  poison: { name: 'Яд', text: 'Один раз за бой: первое существо, которому это существо нанесло урон, погибает, и Яд пропадает до конца боя. Щит Яд не тратит. В следующем бою Яд снова есть. (В партиях, начатых до 19.12.2026, — любой урон уничтожает.)' },
  reborn: { name: 'Возрождение', text: 'Погибнув в первый раз за бой, возвращается в исходном виде карты с 1 здоровьем (усиления пропадают).' },
  wind: { name: 'Ярость', text: 'Атакует дважды за свой ход.' },
};
const KW_IDS = ['taunt', 'shield', 'poison', 'reborn', 'wind'];
// [термин, объяснение, по какому слову найти его в тексте карты (если не по самому термину)]
const TERMS = [
  ['Клич', 'Срабатывает, когда вы выставляете существо из руки на стол.'],
  ['Посмертие', 'Срабатывает, когда существо погибает в бою.', 'посмерти'],
  ['В начале боя', 'Срабатывает перед первой атакой.'],
  ['В конце хода', 'Срабатывает, когда вы нажимаете «В бой». Усиления остаются навсегда.'],
  ['В начале хода', 'Срабатывает, когда начинается ваш ход в таверне.'],
  ['Раскопки', 'Выберите одно из трёх существ — оно попадёт в руку.'],
  ['Призыв', 'Существо появляется на столе не из руки: его вызвало другое существо или сила героя. Место на столе нужно.', 'призыв|призва'],
  ['Жертва', 'Срабатывает, когда это существо продают или приносят в жертву. «После вашей жертвы» — после того как вы продали своё существо или принесли его в жертву.', 'жертв'],
  ['Слияние', 'Перетащите существо на середину другого вашего существа (или нажмите на него и выберите «Слить»): тому достанутся его атака, здоровье, свойства и Посмертие. Место на столе не нужно.'],
  ['Пока в руке', 'Срабатывает, пока существо лежит в руке, а не на столе.'],
];

// дополнительные Посмертия, которые существо может получить (Чёрный альв, Хель, Слияние)
const EXTRA_DR = {
  skel: { text: 'призывает Призрачного воина 2/2', run: (C, s, m) => C.summonFor(s, m, 'tk_skel', 0) },
  shade: { text: 'призывает Тень 1/1', run: (C, s, m) => C.summonFor(s, m, 'tk_shade', 0) },
  hito: { text: 'призывает Скелета 1/1', run: (C, s, m) => C.summonFor(s, m, 'tk_hito', 0) },
};

const CARD_LIST = [
  // ---------- РЫЦАРИ ----------
  { id: 'gr_hoplite', name: 'Копейщик', tribe: 'gr', tier: 1, atk: 2, hp: 3, kw: ['taunt'], text: '' },
  { id: 'gr_satyr', name: 'Придворный шут', tribe: 'gr', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> другое случайное ваше существо получает +{1}/+{1}.',
    fx: { play(R, m, n) { const t = R.rand(R.others(m)); if (t) R.buff(t, n, n); } } },
  { id: 'gr_nymph', name: 'Знаменосец', tribe: 'gr', tier: 1, atk: 2, hp: 3, text: 'После того как вы выставили другое существо Рыцарей, получает +{1}/+{1}.',
    fx: { afterPlay(R, m, n, p) { if (CARD[p.id].tribe === 'gr') R.buff(m, n, n); } } },
  { id: 'gr_centaur', name: 'Королевский лучник', tribe: 'gr', tier: 2, atk: 3, hp: 3, text: '<b>В начале боя:</b> наносит {3} урона случайному существу противника.',
    fx: { soc(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 3 * n); } } },
  { id: 'gr_harpy', name: 'Полковой трубач', tribe: 'gr', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> соседние существа получают +{1}/+{1}.',
    fx: { play(R, m, n) { for (const t of R.neighbors(m)) R.buff(t, n, n); } } },
  { id: 'gr_athlete', name: 'Новобранец', tribe: 'gr', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> получает +{1}/+{1} за каждое другое ваше существо Рыцарей.',
    fx: { play(R, m, n) { const k = R.others(m, (x) => CARD[x.id].tribe === 'gr').length; if (k) R.buff(m, k * n, k * n); } } },
  { id: 'gr_minotaur', name: 'Тяжёлый латник', tribe: 'gr', tier: 3, atk: 4, hp: 6, kw: ['taunt'], text: 'Получив урон и выжив, получает +{2} к атаке.',
    fx: { hurt(C, s, m, n) { C.buff(m, 2 * n, 0); } } },
  { id: 'gr_medusa', name: 'Арбалетчик с ядом', tribe: 'gr', tier: 3, atk: 3, hp: 5, kw: ['poison'], text: '' },
  { id: 'gr_muse', name: 'Придворный менестрель', tribe: 'gr', tier: 3, atk: 3, hp: 4, text: '<b>В конце хода:</b> другое случайное ваше существо Рыцарей получает +{2}/+{2}.',
    fx: { eot(R, m, n) { const t = R.rand(R.others(m, (x) => CARD[x.id].tribe === 'gr')); if (t) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'gr_pegasus', name: 'Королевский грифон', tribe: 'gr', tier: 4, atk: 5, hp: 5, text: '<b>Клич:</b> другие ваши существа Рыцарей получают +{2}/+{2}.',
    fx: { play(R, m, n) { for (const t of R.others(m, (x) => CARD[x.id].tribe === 'gr')) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'gr_cyclops', name: 'Осадный требушет', tribe: 'gr', tier: 4, atk: 5, hp: 5, text: '<b>В начале боя:</b> наносит {5} урона случайному существу противника.',
    fx: { soc(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 5 * n); } } },
  { id: 'gr_bard', name: 'Глашатай', tribe: 'ne', tier: 5, atk: 4, hp: 7, text: '<b>Кличи</b> ваших существ срабатывают ещё раз.', gtext: '<b>Кличи</b> ваших существ срабатывают ещё 2 раза.' },
  { id: 'gr_coach', name: 'Королевский маршал', tribe: 'gr', tier: 5, atk: 4, hp: 6, text: 'После того как вы выставили существо с <b>Кличем</b>, ваши существа получают +{1}/+{1}.',
    fx: { afterPlay(R, m, n, p) { if (CARD[p.id].fx.play) for (const t of R.P.board) R.buff(t, n, n); } } },
  { id: 'gr_hydra', name: 'Комендант крепости', tribe: 'gr', tier: 5, atk: 5, hp: 8, text: 'Получив урон и выжив, призывает Ополченца {3}/{3} с Провокацией.',
    fx: { hurt(C, s, m, n) { C.summonFor(s, m, 'tk_head', n > 1); } } },
  { id: 'gr_titan', name: 'Король-воитель', tribe: 'gr', tier: 6, atk: 7, hp: 7, text: '<b>Клич:</b> другие ваши существа получают +{2}/+{2}.',
    fx: { play(R, m, n) { for (const t of R.others(m)) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'gr_chimera', name: 'Чёрный рыцарь', tribe: 'gr', tier: 6, atk: 6, hp: 6, kw: ['wind', 'poison'], text: '' },

  // ---------- СЕВЕРЯНЕ ----------
  { id: 'no_ratatosk', name: 'Белка-вестница', tribe: 'no', tier: 1, atk: 2, hp: 3, text: '<b>Посмертие:</b> случайное ваше существо получает +{1}/+{1}.',
    fx: { dr(C, s, m, n) { const t = C.rand(C.alive(s)); if (t) C.buff(t, n, n); } } },
  { id: 'no_draugr', name: 'Мертвец-воин', tribe: 'no', tier: 1, atk: 2, hp: 3, text: '<b>Посмертие:</b> призывает Призрачного воина {2}/{2}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_skel', n > 1); } } },
  { id: 'no_berserk', name: 'Берсерк', tribe: 'no', tier: 1, atk: 2, hp: 4, text: 'Когда погибает другое ваше существо, получает +{1}/+{1}.',
    fx: { friendDie(C, s, m, n) { C.buff(m, n, n); } } },
  { id: 'no_valkyrie', name: 'Дева щита', tribe: 'no', tier: 2, atk: 3, hp: 4, text: '<b>Посмертие:</b> случайное ваше существо без Щита получает Щит.',
    gtext: '<b>Посмертие:</b> два случайных ваших существа без Щита получают Щит.',
    fx: { dr(C, s, m, n) { for (let i = 0; i < n; i++) { const t = C.rand(C.alive(s).filter((x) => !x.kw.shield)); if (t) C.give(t, 'shield'); } } } },
  { id: 'no_svartalf', name: 'Могильный шаман', tribe: 'no', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> другое случайное ваше существо получает «Посмертие: призывает Призрачного воина 2/2».',
    gtext: '<b>Клич:</b> другое случайное ваше существо дважды получает «Посмертие: призывает Призрачного воина 2/2».',
    fx: { play(R, m, n) { const t = R.rand(R.others(m)); if (t) for (let i = 0; i < n; i++) R.addDr(t, 'skel'); } } },
  { id: 'no_troll', name: 'Ледяной тролль', tribe: 'no', tier: 2, atk: 3, hp: 4, kw: ['taunt'], text: '<b>Посмертие:</b> призывает Льдинку {2}/{3} с Провокацией.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_ice', n > 1); } } },
  { id: 'no_geri', name: 'Голодный волк', tribe: 'no', tier: 3, atk: 4, hp: 4, text: '<b>Посмертие:</b> призывает двух Волчат {2}/{2}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_wolf', n > 1, 2); } } },
  { id: 'no_volva', name: 'Северная провидица', tribe: 'no', tier: 3, atk: 4, hp: 6, text: 'Когда погибает ваше существо с Посмертием, получает +{2}/+{2}.',
    fx: { friendDie(C, s, m, n, d) { if (hasDr(d)) C.buff(m, 2 * n, 2 * n); } } },
  { id: 'no_jarl', name: 'Северный ярл', tribe: 'no', tier: 3, atk: 4, hp: 4, text: '<b>Клич:</b> ваши существа с Посмертием получают +{2}/+{2}.',
    fx: { play(R, m, n) { for (const t of R.P.board.filter(hasDr)) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'no_sleipnir', name: 'Снежный скакун', tribe: 'no', tier: 4, atk: 7, hp: 8, kw: ['wind'], text: '' },
  { id: 'no_firegiant', name: 'Огненный великан', tribe: 'no', tier: 4, atk: 5, hp: 7, text: '<b>Посмертие:</b> наносит {4} урона случайному существу противника.',
    fx: { dr(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 4 * n); } } },
  { id: 'no_norns', name: 'Пряхи судьбы', tribe: 'ne', tier: 5, atk: 5, hp: 7, text: '<b>Посмертия</b> ваших существ срабатывают ещё раз.', gtext: '<b>Посмертия</b> ваших существ срабатывают ещё 2 раза.' },
  { id: 'no_herald', name: 'Вестник павших', tribe: 'no', tier: 5, atk: 4, hp: 7, text: 'Когда погибает другое ваше существо с <b>Посмертием</b>, ваши существа получают +{1}/+{1}.',
    fx: { friendDie(C, s, m, n, d) { if (hasDr(d)) for (const t of C.alive(s)) C.buff(t, n, n); } } },
  { id: 'no_fenrir', name: 'Волк-исполин', tribe: 'no', tier: 5, atk: 5, hp: 7, text: 'Когда погибает другое ваше существо, получает +{2}/+{2}.',
    fx: { friendDie(C, s, m, n) { C.buff(m, 2 * n, 2 * n); } } },
  { id: 'no_jormungand', name: 'Морской змей', tribe: 'no', tier: 6, atk: 7, hp: 8, kw: ['taunt'], text: '<b>Посмертие:</b> призывает двух Змеёнышей {4}/{4} с Провокацией.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_snake', n > 1, 2); } } },
  { id: 'no_surt', name: 'Владыка пламени', tribe: 'no', tier: 6, atk: 7, hp: 7, text: '<b>Посмертие:</b> наносит {3} урона всем существам противника.',
    fx: { dr(C, s, m, n) { C.zapAll(m, 1 - s, 3 * n); } } },

  // ---------- ОРДЕН ----------
  { id: 'eg_scarab', name: 'Юный мученик', tribe: 'eg', tier: 1, atk: 3, hp: 1, kw: ['reborn'], text: '' },
  { id: 'eg_ushabti', name: 'Младший щитник', tribe: 'eg', tier: 1, atk: 2, hp: 1, kw: ['shield'], text: '' },
  { id: 'eg_cat', name: 'Храмовая кошка', tribe: 'eg', tier: 1, atk: 2, hp: 3, text: 'Когда ваше существо теряет Щит, получает +{1}/+{1}.',
    fx: { shieldLost(C, s, m, n) { C.buff(m, n, n); } } },
  { id: 'eg_priest', name: 'Капеллан', tribe: 'eg', tier: 2, atk: 2, hp: 3, text: '<b>Клич:</b> другое случайное ваше существо без Щита получает Щит.',
    gtext: '<b>Клич:</b> два других случайных ваших существа без Щита получают Щит.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.others(m, (x) => !x.kw.shield)); if (t) R.give(t, 'shield'); } } } },
  { id: 'eg_mummy', name: 'Воскресший брат', tribe: 'eg', tier: 2, atk: 3, hp: 3, kw: ['taunt', 'reborn'], text: '' },
  { id: 'eg_jackal', name: 'Пёс-поводырь', tribe: 'eg', tier: 2, atk: 3, hp: 3, text: '<b>Посмертие:</b> случайное ваше существо без Возрождения получает Возрождение.',
    gtext: '<b>Посмертие:</b> два случайных ваших существа без Возрождения получают Возрождение.',
    fx: { dr(C, s, m, n) { for (let i = 0; i < n; i++) { const t = C.rand(C.alive(s).filter((x) => !x.kw.reborn)); if (t) C.give(t, 'reborn'); } } } },
  { id: 'eg_guard', name: 'Страж реликвий', tribe: 'eg', tier: 3, atk: 2, hp: 6, kw: ['taunt', 'shield'], text: '' },
  { id: 'eg_uraeus', name: 'Храмовый каратель', tribe: 'eg', tier: 3, atk: 3, hp: 4, text: 'Когда ваше существо теряет Щит, наносит {3} урона случайному существу противника.',
    fx: { shieldLost(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 3 * n); } } },
  { id: 'eg_sphinx', name: 'Наставник ордена', tribe: 'eg', tier: 3, atk: 4, hp: 4, text: '<b>Клич:</b> другое случайное ваше существо Ордена получает +{3}/+{3} и Провокацию.',
    fx: { play(R, m, n) { const t = R.rand(R.others(m, (x) => CARD[x.id].tribe === 'eg')); if (t) { R.buff(t, 3 * n, 3 * n); R.give(t, 'taunt'); } } } },
  { id: 'eg_barque', name: 'Соборный колокол', tribe: 'eg', tier: 4, atk: 4, hp: 5, text: '<b>В конце хода:</b> другое случайное ваше существо без Щита получает Щит.',
    gtext: '<b>В конце хода:</b> два других случайных ваших существа без Щита получают Щит.',
    fx: { eot(R, m, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.others(m, (x) => !x.kw.shield)); if (t) R.give(t, 'shield'); } } } },
  { id: 'eg_isis', name: 'Святая целительница', tribe: 'eg', tier: 4, atk: 5, hp: 5, kw: ['reborn'], text: '<b>Клич:</b> другое случайное ваше существо без Возрождения получает Возрождение.',
    gtext: '<b>Клич:</b> два других случайных ваших существа без Возрождения получают Возрождение.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.others(m, (x) => !x.kw.reborn)); if (t) R.give(t, 'reborn'); } } } },
  { id: 'eg_horus', name: 'Белый сокол', tribe: 'eg', tier: 5, atk: 5, hp: 6, text: 'Когда ваше существо теряет Щит, получает +{2}/+{2}.',
    fx: { shieldLost(C, s, m, n) { C.buff(m, 2 * n, 2 * n); } } },
  { id: 'eg_bennu', name: 'Феникс', tribe: 'eg', tier: 5, atk: 5, hp: 5, kw: ['shield', 'reborn'], text: 'Возрождается со Щитом.', rebornShield: true },
  { id: 'eg_apep', name: 'Архангел возмездия', tribe: 'eg', tier: 6, atk: 7, hp: 8, text: '<b>В начале боя:</b> снимает Щит со всех существ противника (потерей Щита это не считается).',
    gtext: '<b>В начале боя:</b> снимает Щит и Возрождение со всех существ противника.',
    gtext3: '<b>В начале боя:</b> снимает Щит и Возрождение со всех существ противника.',
    fx: { soc(C, s, m, n) { C.trig(m); for (const t of C.alive(1 - s)) { if (t.kw.shield) C.take(t, 'shield'); if ((n > 1 || m.g) && t.kw.reborn) C.take(t, 'reborn'); } } } },
  { id: 'eg_colossus', name: 'Соборное изваяние', tribe: 'eg', tier: 6, atk: 7, hp: 9, kw: ['taunt', 'shield', 'reborn'], text: '' },

  // ---------- ЭЛЬФЫ ----------
  { id: 'sl_domovoy', name: 'Лесной улей', tribe: 'sl', tier: 1, atk: 1, hp: 2, text: '<b>В начале хода:</b> вы получаете 1 золотой.', gtext: '<b>В начале хода:</b> вы получаете 2 золотых.',
    fx: { sot(R, m, n) { R.gold(n); } } },
  { id: 'sl_kolobok', name: 'Росток', tribe: 'sl', tier: 1, atk: 1, hp: 1, text: '<b>В конце хода:</b> получает +{1}/+{1}.',
    fx: { eot(R, m, n) { R.buff(m, n, n); } } },
  { id: 'sl_polevik', name: 'Золотой колос', tribe: 'sl', tier: 1, atk: 2, hp: 2, text: 'При продаже приносит ещё 1 золотой.', gtext: 'При продаже приносит ещё 2 золотых.',
    fx: { sell(R, m, n) { R.gold(n); } } },
  { id: 'sl_kikimora', name: 'Лесная дриада', tribe: 'sl', tier: 2, atk: 2, hp: 3, text: '<b>В конце хода:</b> другое случайное ваше существо Эльфов получает +{1}/+{1}.',
    fx: { eot(R, m, n) { const t = R.rand(R.others(m, (x) => CARD[x.id].tribe === 'sl')); if (t) R.buff(t, n, n); } } },
  { id: 'sl_bannik', name: 'Эльф-следопыт', tribe: 'sl', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> бесплатно обновляет витрину.', gtext: '<b>Клич:</b> бесплатно обновляет витрину, вы получаете 1 золотой.',
    gtext3: '<b>Клич:</b> бесплатно обновляет витрину, вы получаете 1 золотой. <i>Золотое: срабатывает ещё раз.</i>',
    fx: { play(R, m, n) { R.refresh(); if (n > 1 || m.g) R.gold(1); } } },
  { id: 'sl_leshy', name: 'Молодой древень', tribe: 'sl', tier: 2, atk: 2, hp: 4, kw: ['taunt'], text: '<b>В конце хода:</b> получает +{1} к здоровью.',
    fx: { eot(R, m, n) { R.buff(m, 0, n); } } },
  { id: 'sl_rusalka', name: 'Озёрная дева', tribe: 'sl', tier: 3, atk: 3, hp: 3, text: '<b>В конце хода:</b> соседние существа получают +{1}/+{1}.',
    fx: { eot(R, m, n) { for (const t of R.neighbors(m)) R.buff(t, n, n); } } },
  { id: 'sl_bayun', name: 'Фея снов', tribe: 'sl', tier: 3, atk: 3, hp: 4, text: '<b>В начале боя:</b> усыпляет два случайных существа противника — они теряют по {3} атаки.',
    fx: { soc(C, s, m, n) { const l = C.alive(1 - s).filter((x) => x.atk > 0); for (let i = 0; i < 2 && l.length; i++) { const t = C.rand(l); l.splice(l.indexOf(t), 1); if (!i) C.trig(m); C.setAtk(t, Math.max(0, t.atk - 3 * n)); } } } },
  { id: 'sl_bogatyr', name: 'Эльф-часовой', tribe: 'sl', tier: 3, atk: 3, hp: 5, kw: ['taunt'], text: '<b>В конце хода:</b> получает +{1}/+{1}.',
    fx: { eot(R, m, n) { R.buff(m, n, n); } } },
  { id: 'sl_sirin', name: 'Белая сова', tribe: 'sl', tier: 4, atk: 4, hp: 4, text: '<b>В конце хода:</b> другое случайное ваше существо Эльфов получает +{2}/+{2}.',
    fx: { eot(R, m, n) { const t = R.rand(R.others(m, (x) => CARD[x.id].tribe === 'sl')); if (t) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'sl_vodyanoy', name: 'Эльфийский князь', tribe: 'sl', tier: 4, atk: 4, hp: 5, text: '<b>Клич:</b> получает +{1}/+{1} за каждое другое ваше существо Эльфов.',
    fx: { play(R, m, n) { const k = R.others(m, (x) => CARD[x.id].tribe === 'sl').length; if (k) R.buff(m, k * n, k * n); } } },
  { id: 'sl_firebird', name: 'Лунная лань', tribe: 'sl', tier: 5, atk: 5, hp: 6, text: '<b>В конце хода:</b> три других случайных ваших существа Эльфов получают +{1}/+{1}.',
    fx: { eot(R, m, n) { const pool = R.others(m, (x) => CARD[x.id].tribe === 'sl'); for (let i = 0; i < 3 && pool.length; i++) { const t = R.rand(pool); pool.splice(pool.indexOf(t), 1); R.buff(t, n, n); } } } },
  { id: 'sl_gorynych', name: 'Лесной стрелок', tribe: 'sl', tier: 5, atk: 6, hp: 7, text: '<b>В начале боя:</b> три раза наносит {2} урона случайному существу противника.',
    fx: { soc(C, s, m, n) { for (let i = 0; i < 3; i++) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 2 * n); } } } },
  { id: 'sl_koschei', name: 'Вечный древень', tribe: 'sl', tier: 6, atk: 6, hp: 6, kw: ['reborn'], text: 'Возрождается с исходными атакой и здоровьем карты.', rebornFull: true },
  { id: 'sl_svyatogor', name: 'Владыка леса', tribe: 'sl', tier: 6, atk: 8, hp: 8, kw: ['taunt'], text: '<b>В начале боя:</b> получает +{1}/+{1} за каждое другое ваше существо Эльфов.',
    fx: { soc(C, s, m, n) { const k = C.alive(s).filter((x) => x !== m && CARD[x.id].tribe === 'sl').length; if (k) C.buff(m, k * n, k * n); } } },

  // ---------- ПРИЗВАННЫЕ (в пул не входят) ----------
  { id: 'tk_head', name: 'Ополченец', tribe: 'gr', tier: 1, atk: 3, hp: 3, kw: ['taunt'], token: true, text: '' },
  { id: 'tk_skel', name: 'Призрачный воин', tribe: 'no', tier: 1, atk: 2, hp: 2, token: true, text: '' },
  { id: 'tk_ice', name: 'Льдинка', tribe: 'no', tier: 1, atk: 2, hp: 3, kw: ['taunt'], token: true, text: '' },
  { id: 'tk_wolf', name: 'Волчонок', tribe: 'no', tier: 1, atk: 2, hp: 2, token: true, text: '' },
  { id: 'tk_snake', name: 'Змеёныш', tribe: 'no', tier: 1, atk: 4, hp: 4, kw: ['taunt'], token: true, text: '' },
  { id: 'tk_shade', name: 'Тень', tribe: 'no', tier: 1, atk: 1, hp: 1, token: true, text: '' },
];
// ---------- ГЕРОИ ----------
// power.cost: число — сила героя, которую нажимают (раз в ход); null — действует сама.
const HERO_LIST = [
  { id: 'hercules', name: 'Эдгар', title: 'король-рыцарь', tribe: 'gr', t7: true, armor: 11, power: { name: 'Воодушевление', cost: 2, text: 'Два случайных ваших существа получают +1/+1.' } },
  { id: 'athena', name: 'Изольда', title: 'королева-стратег', tribe: 'gr', t7: true, armor: 8, power: { name: 'Мудрое правление', cost: null, text: 'Улучшение таверны стоит на 1 золотой меньше.' } },
  { id: 'odin', name: 'Хальвдан', title: 'старый ярл', tribe: 'no', armor: 10, power: { name: 'Вороны', cost: null, text: 'Первое обновление витрины за ход — бесплатно.' } },
  { id: 'thor', name: 'Бьёрн', title: 'кузнец грома', tribe: 'no', armor: 10, power: { name: 'Гром', cost: null, text: 'В начале боя наносит 3 урона случайному существу противника.' } },
  { id: 'hel', name: 'Сигрун', title: 'королева мёртвых', tribe: 'no', armor: 11, power: { name: 'Царство мёртвых', cost: 1, text: 'Случайное ваше существо получает «Посмертие: призывает Тень 1/1».' } },
  { id: 'ra', name: 'Аврелий', title: 'солнечный паладин', tribe: 'eg', armor: 6, power: { name: 'Солнечный щит', cost: 2, text: 'Случайное ваше существо без Щита получает Щит.' } },
  { id: 'anubis', name: 'Брат Ансельм', title: 'хранитель душ', tribe: 'eg', armor: 10, power: { name: 'Десятина', cost: null, text: 'Каждое проданное существо приносит ещё 1 золотой.' } },
  { id: 'isis', name: 'Сестра Беатрис', title: 'целительница ордена', tribe: 'eg', armor: 7, power: { name: 'Ангельские крылья', cost: null, text: 'В начале боя случайное ваше существо без Возрождения получает Возрождение.' } },
  { id: 'babayaga', name: 'Аэлин', title: 'хозяйка чащи', tribe: 'sl', armor: 11, power: { name: 'Дары леса', cost: 2, text: 'Вы получаете в руку случайное существо уровнем ниже вашей таверны (на 1-м уровне — 1-го).' } },
  { id: 'veles', name: 'Тандор', title: 'владыка зверей', tribe: 'sl', armor: 9, power: { name: 'Изобилие', cost: null, text: 'Когда витрина заполняется заново, случайное существо в ней получает +1/+1.' } },
];
