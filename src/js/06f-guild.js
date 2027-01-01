// ===================== ГИЛЬДИЯ: вещи =====================
// Мастера куют вещь в руку (R.forge), её надевают на любое своё существо (equipItem), она остаётся с ним: m.eq = [{ id, a, h, lv }].
// Вторая такая же вещь на том же существе сливается с первой в отличную (lv: 1, ещё +FINE/+FINE). Весь набор SETS на одном существе —
// комплект: m.set в бою — биты 1, 2, 4, 8 (setsMask), приёмы — в attack, credit и hit (10-combat).
BREW.me = { s: 'случайная вещь', run(R, t) { R.equip(t, R.rand(ITEM_RAND)); } };
// ta, th — ещё столько атаки и здоровья за каждый уровень таверны, на котором вещь надели (itemAH): простые вещи не устаревают.
// Свои приёмы у вещей: Плащ — удар из Скрытности в полтора раза сильнее, Молот — пробивает Щит, Перстень — наследство (itsMask, 10-combat),
// Кошель — золото в начале хода (purseGold)
const ITEM_LIST = [
  { id: 'it_sword', name: 'Меч', a: 2, h: 0, ta: 1, text: '+2 к атаке и ещё +1 за каждый уровень вашей таверны.' },
  { id: 'it_mail', name: 'Кольчуга', a: 0, h: 3, th: 1, text: '+3 к здоровью и ещё +1 за каждый уровень вашей таверны.' },
  { id: 'it_banner', name: 'Знамя', a: 1, h: 1, th: 1, kw: 'taunt', text: 'Провокация, +1/+1 и ещё +1 к здоровью за каждый уровень вашей таверны.' },
  { id: 'it_amulet', name: 'Талисман', a: 0, h: 1, kw: 'shield', text: 'Щит и +0/+1.' },
  { id: 'it_dagger', name: 'Отравленный кинжал', a: 1, h: 0, kw: 'poison', text: 'Яд и +1/+0.' },
  { id: 'it_cloak', name: 'Плащ', a: 1, h: 1, kw: 'stealth', text: 'Скрытность и +1/+1. Удар из Скрытности — в полтора раза сильнее.' },
  { id: 'it_spiked', name: 'Шипастые латы', a: 0, h: 2, kw: 'thorns', text: 'Шипы и +0/+2.' },
  { id: 'it_lance', name: 'Копьё', a: 1, h: 0, kw: 'wind', text: 'Ярость и +1/+0.' },
  { id: 'it_hammer', name: 'Осадный молот', a: 2, h: 1, text: '+2/+1. Атакуя, пробивает Щит: снимает его и всё равно наносит урон.' },
  { id: 'it_ring', name: 'Фамильный перстень', a: 1, h: 2, text: '+1/+2. Когда носитель погибает, остальные его вещи до конца боя достаются случайному вашему существу (чисел — только треть).' },
  { id: 'it_purse', name: 'Поясной кошель', a: 1, h: 1, text: '+1/+1. В начале хода приносит 1 золотой.' },
];
const ITEM = {};
for (const x of ITEM_LIST) ITEM[x.id] = x;
// случайная вещь — любая, кроме Копья (Ярость — только из рук особых мастеров)
const ITEM_RAND = ITEM_LIST.filter((x) => x.id !== 'it_lance').map((x) => x.id);
for (const x of ITEM_LIST) SPELL_LIST.push({ id: x.id, name: x.name, tier: 1, cost: 0, item: true, text: '<b>Вещь:</b> ' + x.text, tg: () => true, cast() {} });
const FINE = 2;
// сколько даёт вещь, надетая при таверне уровня tier
const itemAH = (id, tier) => { const X = ITEM[id]; return [X.a + (X.ta || 0) * tier, X.h + (X.th || 0) * tier]; };
// приёмы вещей на существе — биты: 1 — Плащ, 2 — Молот, 4 — Перстень
const ITS = { it_cloak: 1, it_hammer: 2, it_ring: 4 };
// числа вещи: у копий существ из прежних партий они могли потеряться — тогда как у новой
const eqOwn = (e, tier) => { if (!Number.isFinite(e.a) || !Number.isFinite(e.h)) { const [a, h] = itemAH(e.id, tier), x = e.lv ? FINE : 0; e.a = a + x; e.h = h + x; } return e; };
// сколько вещей в руку даст снятая: слитая из двух — две, закалённая (Перековщица: e.one) — одна
const eqParts = (e) => (e.lv && !e.one ? 2 : 1);
const itsMask = (m) => { let k = 0; if (m.eq) for (const e of m.eq) k |= ITS[e.id] || 0; return k; };
// золото от кошелей в начале хода: отличный — за два
function purseGold(G, P) { for (const m of P.board) { const n = sum((m.eq || []).filter((e) => e.id === 'it_purse'), (e) => (e.lv ? 2 : 1)); if (n) recruitCtx(G, P, m.u).gold(n); } }
// сколько вещей на существе: отличная — за две
const eqN = (m) => (m && m.eq ? sum(m.eq, (x) => (x.lv ? 2 : 1)) : 0);
const SETS = [
  { id: 'knight', name: 'Рыцарский комплект', items: ['it_sword', 'it_mail', 'it_banner'], text: 'атакуя, бьёт и одного соседа цели — втрое слабее' },
  { id: 'shadow', name: 'Комплект тени', items: ['it_dagger', 'it_cloak'], text: 'убив врага, снова уходит в Скрытность' },
  { id: 'guard', name: 'Комплект стража', items: ['it_amulet', 'it_spiked'], text: 'потеряв Щит, раз за бой получает новый' },
  { id: 'toll', name: 'Комплект сборщика', items: ['it_hammer', 'it_purse'], text: 'за каждого убитого врага — 1 золотой в следующем ходу' },
];
// комплекты собирает только Гильдия, а вещи носят все (решение владельца от 31.12.2026)
const setsMask = (m) => { if (!m.eq || m.eq.length < 2 || !isTribe(m, 'me')) return 0; let k = 0; SETS.forEach((x, i) => { if (x.items.every((id) => m.eq.some((e) => e.id === id))) k |= 1 << i; }); return k; };
const setsOf = (m) => { const k = setsMask(m); return SETS.filter((x, i) => k & (1 << i)); };

CARD_LIST.push(
  { id: 'mg_helper', name: 'Подручный кузнеца', tribe: 'me', tier: 1, atk: 4, hp: 5, text: '<b>Клич:</b> куёт Меч: +2 к атаке и ещё +1 за каждый уровень таверны.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.forge('it_sword'); } } },
  { id: 'mg_armorer', name: 'Бронник', tribe: 'me', tier: 1, atk: 3, hp: 5, text: '<b>Клич:</b> куёт Кольчугу: +3 к здоровью и ещё +1 за каждый уровень таверны.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.forge('it_mail'); } } },
  { id: 'rp_tinker', name: 'Уличный лудильщик', tribe: 'me', tier: 1, atk: 4, hp: 4, text: 'Когда вы продаёте это существо, оно куёт случайную вещь.',
    fx: { sell(R) { R.forgeRand(); } } },
  { id: 'mg_smith', name: 'Мастеровой', tribe: 'me', tier: 3, atk: 7, hp: 8, text: '<b>В конце хода:</b> куёт случайную вещь.',
    fx: { eot(R, m, n) { for (let i = 0; i < n; i++) R.forgeRand(); } } },
  { id: 'mg_tailor', name: 'Портной', tribe: 'me', tier: 2, atk: 6, hp: 6, text: 'Когда вы надеваете вещь, существо получает ещё +{1}/+{2}.',
    fx: { equip(R, m, n, t) { R.buff(t, n, 2 * n); } } },
  { id: 'rp_polish', name: 'Полировщик', tribe: 'me', tier: 2, atk: 6, hp: 6, text: '<b>В начале боя:</b> ваше существо с наибольшим числом вещей получает Щит.', gtext: '<b>В начале боя:</b> два ваших существа с наибольшим числом вещей получают Щит.',
    fx: { soc(C, s, m) { const t = C.top(s, (x) => (x.kw.shield ? 0 : (x.eq || []).length)); if (t && !t.kw.shield && (t.eq || []).length) C.give(t, 'shield'); } } },
  { id: 'mg_bladesmith', name: 'Оружейница', tribe: 'me', tier: 3, atk: 5, hp: 7, text: '<b>Клич:</b> два раза Раскопки: вещь.',
    fx: { play(R) { R.discover({ sp: 'item' }); R.discover({ sp: 'item' }); } } },
  { id: 'mg_fighter', name: 'Гильдейский боец', tribe: 'me', tier: 3, atk: 7, hp: 8, text: 'Когда на него надевают вещь, получает ещё +{3}/+{3}.',
    fx: { equip(R, m, n, t) { if (t === m) R.buff(m, 3 * n, 3 * n); } } },
  { id: 'mg_appraiser', name: 'Оценщик', tribe: 'me', tier: 3, atk: 5, hp: 6, text: '<b>В конце хода:</b> каждое ваше существо с вещами получает +{1}/+{2}.',
    fx: { eot(R, m, n) { for (const t of R.P.board) if (eqN(t)) R.buff(t, n, 2 * n); } } },
  { id: 'mg_ragman', name: 'Старьёвщик', tribe: 'me', tier: 3, atk: 5, hp: 6, text: 'Когда вы продаёте существо с вещами, они возвращаются в вашу руку.', gtext: 'Когда вы продаёте существо с вещами, они возвращаются в вашу руку, и к ним — ещё одна случайная.',
    fx: { sacr(R, m, n, t) { const S = R.P.selling; if (!S || S[m.u] || !(t.eq || []).length) return; S[m.u] = 1; if (!S.eq) { S.eq = 1; for (const e of t.eq) for (let j = e.lv ? 2 : 1; j > 0; j--) R.forge(e.id); } if (m.g) R.forgeRand(); } }, bv: (x) => 1 + 0.8 * Math.min(4, sum(x.mates, eqN)) },
  { id: 'mg_quarter', name: 'Интендант', tribe: 'me', tier: 4, atk: 4, hp: 5, text: '<b>В начале боя:</b> ваши существа с вещами получают +{1} к атаке за каждую вещь на них.',
    fx: { soc(C, s, m, n) { const l = C.alive(s).filter((x) => eqN(x)); if (!l.length) return; C.trig(m); for (const t of l) C.buff(t, eqN(t) * n, 0); } } },
  { id: 'mg_dealer', name: 'Продавец доспехов', tribe: 'me', tier: 4, atk: 7, hp: 9, text: 'Когда вы надеваете вещь, вы получаете 1 золотой.',
    gtext: 'Когда вы надеваете вещь, вы получаете 2 золотых.',
    fx: { equip(R, m, n) { R.gold(n); } } },
  { id: 'rp_copyist', name: 'Мастер-подражатель', tribe: 'me', tier: 4, atk: 3, hp: 4, text: '<b>Клич:</b> надевает на себя копии всех вещей другого вашего существа, у которого их больше всего (числа копий — вполовину).',
    fx: { play(R, m) { const t = R.others(m).reduce((b, x) => (eqN(x) > (b ? eqN(b) : 0) ? x : b), null); if (t) for (const q of (t.eq || []).slice()) R.equip(m, q.id, 1); } } },
  { id: 'mg_elder', name: 'Старшина гильдии', tribe: 'me', tier: 5, atk: 7, hp: 8, text: '<b>Клич:</b> на каждом вашем существе одна обычная вещь становится отличной (ещё +2/+2).', gtext: '<b>Клич:</b> все обычные вещи на ваших существах становятся отличными (каждая — ещё +2/+2).',
    fx: { play(R, m) { for (const t of R.P.board) for (let j = m.g ? (t.eq || []).length : 1; j > 0; j--) R.refine(t); } }, bv: (x) => (x.shop ? 3 * x.mates.filter((y) => (y.eq || []).some((e) => !e.lv)).length : 0) },
  { id: 'mg_client', name: 'Рыцарь-заказчик', tribe: 'me', tier: 5, atk: 6, hp: 7, text: '<b>В начале хода:</b> куёт случайную вещь и надевает её на себя.',
    fx: { sot(R, m, n) { for (let i = 0; i < n; i++) R.equip(m, R.rand(ITEM_RAND)); } } },
  { id: 'mg_hall', name: 'Глава цеха', tribe: 'me', tier: 6, atk: 6, hp: 7, text: '<b>В конце хода:</b> куёт две случайные вещи и надевает их на случайных ваших существ.',
    fx: { eot(R, m, n) { for (let i = 0; i < 2 * n; i++) R.equip(R.rand(R.P.board), R.rand(ITEM_RAND)); } } },
  { id: 'mg_champion', name: 'Чемпион гильдии', tribe: 'me', tier: 6, atk: 6, hp: 7, text: '<b>В начале боя:</b> получает +{1}/+{1} за каждые две вещи на ваших существах (только на этот бой).',
    fx: { soc(C, s, m, n) { const k = Math.floor(sum(C.alive(s), eqN) / 2); if (!k) return; C.trig(m); C.buff(m, k * n, k * n, 1); } } },
  { id: 'mg_great', name: 'Великий мастер', tribe: 'me', tier: 7, atk: 8, hp: 10, text: 'Вещь, которую вы надеваете, надевается ещё и на соседей этого существа (копией, числа — вполовину).', gtext: 'Вещь, которую вы надеваете, надевается ещё и на соседей этого существа (по две копии, числа — вполовину).', eqCopy: 1 }, // копия дальше не копируется — и копии Мастера-подражателя тоже (иначе вещи умножались бы)
  { id: 'mg_treasurer', name: 'Хранитель казны', tribe: 'me', tier: 7, atk: 7, hp: 12, text: 'Неистраченное золото остаётся на следующий ход.', gtext: 'Неистраченное золото остаётся на следующий ход, и к нему — ещё 3 золотых.' },
);

SPELL_LIST.push(
  { id: 'sp_order', name: 'Заказ гильдии', tr: 'me', tier: 2, cost: 1, text: 'Куёт две случайные вещи.',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.forgeRand(); R.forgeRand(); } },
  { id: 'sp_temper', name: 'Закалка клинков', tr: 'me', tier: 4, cost: 2, text: 'Каждое ваше существо с вещами получает +1/+1 и ещё столько же за каждые две вещи на нём.',
    can: (P) => (P.board.some((m) => eqN(m)) ? '' : 'Нет существ с вещами'), cast(R) { for (const t of R.P.board) if (eqN(t)) { const k = 1 + Math.floor(eqN(t) / 2); R.buff(t, k, k); }; } },
  { id: 'sp_melt', name: 'Переоснащение', tr: 'me', tier: 3, cost: 1, text: 'Выбранное существо отдаёт свои <b>вещи</b> вам в руку вместе с тем, что они дали. Слитая из двух — снова две. Снятые вещи больше не копируются, и эффекты «когда вы надеваете вещь» на них не действуют.',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), tg: (P, m) => (m.eq || []).some((e) => !e.c && P.hand.length + eqParts(e) <= RULES.maxHand), tgWhy: 'Нужно существо с вещами и место в руке', noMirror: true, cast(R, t) { R.unequip(t); } },
);
