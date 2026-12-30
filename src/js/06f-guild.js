// ===================== ГИЛЬДИЯ: вещи =====================
// Мастера куют вещь в руку (R.forge), её надевают на любое своё существо (equipItem), она остаётся с ним: m.eq = [{ id, a, h, lv }].
// Вторая такая же вещь на том же существе сливается с первой в отличную (lv: 1, ещё +FINE/+FINE). Весь набор SETS на одном существе —
// комплект: m.set в бою — биты 1, 2, 4 (setsMask), приёмы — в attack, credit и hit (10-combat).
BREW.me = { s: 'случайная вещь', run(R, t) { R.equip(t, R.rand(ITEM_RAND)); } };
const ITEM_LIST = [
  { id: 'it_sword', name: 'Меч', a: 3, h: 0, text: '+3 к атаке.' },
  { id: 'it_mail', name: 'Кольчуга', a: 0, h: 4, text: '+4 к здоровью.' },
  { id: 'it_banner', name: 'Знамя', a: 1, h: 2, kw: 'taunt', text: 'Провокация и +1/+2.' },
  { id: 'it_amulet', name: 'Талисман', a: 0, h: 1, kw: 'shield', text: 'Щит и +0/+1.' },
  { id: 'it_dagger', name: 'Отравленный кинжал', a: 1, h: 0, kw: 'poison', text: 'Яд и +1/+0.' },
  { id: 'it_cloak', name: 'Плащ', a: 1, h: 1, kw: 'stealth', text: 'Скрытность и +1/+1.' },
  { id: 'it_spiked', name: 'Шипастые латы', a: 0, h: 2, kw: 'thorns', text: 'Шипы и +0/+2.' },
  { id: 'it_lance', name: 'Копьё', a: 1, h: 0, kw: 'wind', text: 'Ярость и +1/+0.' },
];
const ITEM = {};
for (const x of ITEM_LIST) ITEM[x.id] = x;
// случайная вещь — любая, кроме Копья (Ярость — только из рук особых мастеров)
const ITEM_RAND = ITEM_LIST.filter((x) => x.id !== 'it_lance').map((x) => x.id);
for (const x of ITEM_LIST) SPELL_LIST.push({ id: x.id, name: x.name, tier: 1, cost: 0, item: true, text: '<b>Вещь:</b> ' + x.text, tg: () => true, cast() {} });
const FINE = 3;
// сколько вещей на существе: отличная — за две
const eqN = (m) => (m && m.eq ? sum(m.eq, (x) => (x.lv ? 2 : 1)) : 0);
const SETS = [
  { id: 'knight', name: 'Рыцарский комплект', items: ['it_sword', 'it_mail', 'it_banner'], text: 'атакуя, бьёт и обоих соседей цели' },
  { id: 'shadow', name: 'Комплект тени', items: ['it_dagger', 'it_cloak'], text: 'убив врага, снова уходит в Скрытность' },
  { id: 'guard', name: 'Комплект стража', items: ['it_amulet', 'it_spiked'], text: 'потеряв Щит, раз за бой получает новый' },
];
const setsMask = (m) => { if (!m.eq || m.eq.length < 2) return 0; let k = 0; SETS.forEach((x, i) => { if (x.items.every((id) => m.eq.some((e) => e.id === id))) k |= 1 << i; }); return k; };
const setsOf = (m) => { const k = setsMask(m); return SETS.filter((x, i) => k & (1 << i)); };

CARD_LIST.push(
  { id: 'mg_helper', name: 'Подручный кузнеца', tribe: 'me', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> куёт Меч (+3 к атаке).',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.forge('it_sword'); } } },
  { id: 'mg_armorer', name: 'Бронник', tribe: 'me', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> куёт Кольчугу (+4 к здоровью).',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.forge('it_mail'); } } },
  { id: 'rp_tinker', name: 'Уличный лудильщик', tribe: 'me', tier: 1, atk: 2, hp: 1, text: 'Когда вы продаёте это существо, оно куёт случайную вещь.',
    fx: { sell(R) { R.forgeRand(); } } },
  { id: 'mg_smith', name: 'Мастеровой', tribe: 'me', tier: 2, atk: 2, hp: 2, text: '<b>В конце хода:</b> куёт случайную вещь.',
    fx: { eot(R, m, n) { for (let i = 0; i < n; i++) R.forgeRand(); } } },
  { id: 'mg_tailor', name: 'Портной', tribe: 'me', tier: 2, atk: 3, hp: 3, text: 'Когда вы надеваете вещь, существо получает ещё +{2}/+{2}.',
    fx: { equip(R, m, n, t) { R.buff(t, 2 * n, 2 * n); } } },
  { id: 'rp_polish', name: 'Полировщик', tribe: 'me', tier: 2, atk: 4, hp: 4, text: '<b>В начале боя:</b> ваше существо с наибольшим числом вещей получает Щит.', gtext: '<b>В начале боя:</b> два ваших существа с наибольшим числом вещей получают Щит.',
    fx: { soc(C, s, m) { const t = C.top(s, (x) => (x.kw.shield ? 0 : (x.eq || []).length)); if (t && !t.kw.shield && (t.eq || []).length) C.give(t, 'shield'); } } },
  { id: 'mg_bladesmith', name: 'Оружейница', tribe: 'me', tier: 3, atk: 3, hp: 4, text: '<b>Клич:</b> два раза Раскопки: вещь.',
    fx: { play(R) { R.discover({ sp: 'item' }); R.discover({ sp: 'item' }); } } },
  { id: 'mg_fighter', name: 'Гильдейский боец', tribe: 'me', tier: 3, atk: 5, hp: 6, text: 'Когда на него надевают вещь, получает ещё +{3}/+{3}.',
    fx: { equip(R, m, n, t) { if (t === m) R.buff(m, 3 * n, 3 * n); } } },
  { id: 'mg_appraiser', name: 'Оценщик', tribe: 'me', tier: 3, atk: 3, hp: 5, text: '<b>В конце хода:</b> ваше существо с наибольшим числом вещей получает +{1}/+{1} за каждую вещь на нём.',
    fx: { eot(R, m, n) { const t = R.P.board.reduce((b, x) => (eqN(x) > eqN(b) ? x : b), R.P.board[0]); if (t && eqN(t)) R.buff(t, eqN(t) * n, eqN(t) * n); } } },
  { id: 'mg_quarter', name: 'Интендант', tribe: 'me', tier: 4, atk: 4, hp: 5, text: '<b>В начале боя:</b> ваши существа с вещами получают +{1}/+{1} за каждую вещь на них.',
    fx: { soc(C, s, m, n) { const l = C.alive(s).filter((x) => eqN(x)); if (!l.length) return; C.trig(m); for (const t of l) C.buff(t, eqN(t) * n, eqN(t) * n); } } },
  { id: 'mg_dealer', name: 'Продавец доспехов', tribe: 'me', tier: 4, atk: 5, hp: 7, text: 'Когда вы надеваете вещь, вы получаете 1 золотой (не больше 2 за ход).',
    gtext: 'Когда вы надеваете вещь, вы получаете 1 золотой. <i>Золотое: срабатывает ещё раз — до 4 золотых за ход.</i>',
    fx: { equip(R, m) { const r0 = R.G.round; if (m.egr !== r0) { m.egr = r0; m.egn = 0; } if (m.egn < (m.g ? 4 : 2)) { m.egn++; R.gold(1); } else R.capped(m); } } },
  { id: 'rp_copyist', name: 'Мастер-подражатель', tribe: 'me', tier: 4, atk: 3, hp: 4, text: '<b>Клич:</b> надевает на себя копии вещей (не больше трёх) другого вашего существа, у которого их больше всего.',
    fx: { play(R, m) { const t = R.others(m).reduce((b, x) => (eqN(x) > (b ? eqN(b) : 0) ? x : b), null); if (t) for (const q of (t.eq || []).slice(0, 3)) R.equip(m, q.id); } } },
  { id: 'mg_elder', name: 'Старшина гильдии', tribe: 'me', tier: 5, atk: 5, hp: 6, text: '<b>Клич:</b> на каждом вашем существе одна обычная вещь становится отличной (ещё +3/+3).', gtext: '<b>Клич:</b> все обычные вещи на ваших существах становятся отличными (каждая — ещё +3/+3).',
    fx: { play(R, m) { for (const t of R.P.board) for (let j = m.g ? (t.eq || []).length : 1; j > 0; j--) R.refine(t); } }, bv: (x) => (x.shop ? 3 * x.mates.filter((y) => (y.eq || []).some((e) => !e.lv)).length : 0) },
  { id: 'mg_client', name: 'Рыцарь-заказчик', tribe: 'me', tier: 5, atk: 7, hp: 7, text: '<b>В начале хода:</b> куёт случайную вещь и надевает её на себя.',
    fx: { sot(R, m, n) { for (let i = 0; i < n; i++) R.equip(m, R.rand(ITEM_RAND)); } } },
  { id: 'mg_hall', name: 'Глава цеха', tribe: 'me', tier: 6, atk: 8, hp: 9, text: '<b>В конце хода:</b> куёт две случайные вещи и надевает их на случайных ваших существ.',
    fx: { eot(R, m, n) { for (let i = 0; i < 2 * n; i++) R.equip(R.rand(R.P.board), R.rand(ITEM_RAND)); } } },
  { id: 'mg_champion', name: 'Чемпион гильдии', tribe: 'me', tier: 6, atk: 6, hp: 8, text: '<b>В начале боя:</b> получает +{2}/+{2} за каждую вещь на ваших существах.',
    fx: { soc(C, s, m, n) { const k = sum(C.alive(s), eqN); if (!k) return; C.trig(m); C.buff(m, 2 * k * n, 2 * k * n); } } },
  { id: 'mg_great', name: 'Великий мастер', tribe: 'me', tier: 7, atk: 8, hp: 10, text: 'Вещь, которую вы надеваете, надевается ещё и на соседей этого существа (копией).', gtext: 'Вещь, которую вы надеваете, надевается ещё и на соседей этого существа (по две копии).', eqCopy: 1 },
  { id: 'mg_treasurer', name: 'Хранитель казны', tribe: 'me', tier: 7, atk: 7, hp: 12, text: 'Неистраченное золото (до {5}) переходит на следующий ход.', keepGold: 5 },
);

SPELL_LIST.push(
  { id: 'sp_order', name: 'Заказ гильдии', tr: 'me', tier: 2, cost: 1, text: 'Куёт две случайные вещи.',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.forgeRand(); R.forgeRand(); } },
  { id: 'sp_temper', name: 'Закалка клинков', tr: 'me', tier: 4, cost: 2, text: 'Каждое ваше существо с вещами получает +1/+1 за каждую вещь на нём.',
    can: (P) => (P.board.some((m) => eqN(m)) ? '' : 'Нет существ с вещами'), cast(R) { for (const t of R.P.board) if (eqN(t)) R.buff(t, eqN(t), eqN(t)); } },
);
