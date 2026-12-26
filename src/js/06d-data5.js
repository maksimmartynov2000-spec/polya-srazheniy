// ===================== ДАННЫЕ: заклинания фракций =====================
// По два заклинания на каждую из прежних 16 фракций (у новых — в 06i-data15) (tr — фракция): в витрину попадают только в партиях с ней.
// В витрине всегда есть место под одно заклинание (spellPool, rollShop в 20-game).
// tg(P, m) — заклинание на выбранное существо вашего стола: перетащить из руки (или из витрины) на существо
// или «Применить» → выбрать. Без выбора (боты, Котёл, Белтайн) — случайное подходящее. cast(R, t): t — цель.
// tgWhy — почему нельзя применить, если подходящих существ нет. noRand — не выпадает случайным заклинанием.

const spRoom = (P) => (slotsOf(P.board) >= RULES.maxBoard ? 'На столе нет места' : '');
const spShop = (P) => (P.shop.some((x) => !x.sp) ? '' : 'В витрине нет существ');
const spHas = (t, why) => (P) => (P.board.some(isTr(t)) ? '' : why);

SPELL_LIST.push(
  // ---------- Рыцари: Кличи ----------
  { id: 'sp_hymn', name: 'Боевая песнь', tr: 'gr', tier: 2, cost: 2, text: '<b>Клич</b> выбранного существа срабатывает ещё раз.',
    tg: (P, m) => !!CARD[m.id].fx.play, tgWhy: 'Нет существа с Кличем',
    cast(R, t) {
      const G = R.G, P = R.P, mb = moreFrom(G, P.board, 'gr_bard', t), pc = perkN(P, 'g_cry') + (isTribe(t, 'gr') ? perkN(P, 'f_gr2') : 0);
      P.lastCry = t.id;
      runFxN(G, P, t, 'play', mb + pc, undefined, () => P.board.includes(t));
    } },
  { id: 'sp_olympia', name: 'Королевский смотр', tr: 'gr', tier: 4, cost: 3, text: 'Ваши существа Рыцарей получают +2/+2.',
    can: spHas('gr', 'Нет существ Рыцарей'), cast(R) { for (const t of R.P.board.filter(isTr('gr'))) R.buff(t, 2, 2); } },

  // ---------- Северяне: Последний удар ----------
  { id: 'sp_rune', name: 'Руна мести', tr: 'no', tier: 2, cost: 1, text: 'Выбранное существо получает <b>Последний удар</b> и +1/+1.',
    tg: () => true, cast(R, t) { if (!t.kw.last) R.give(t, 'last'); R.buff(t, 1, 1); } },
  { id: 'sp_valhalla', name: 'Рог ярла', tr: 'no', tier: 4, cost: 3, text: 'Ваши существа с <b>Последним ударом</b> получают +2/+2.',
    can: (P) => (P.board.some((m) => m.kw.last) ? '' : 'Нет существ с Последним ударом'), cast(R) { for (const t of R.P.board) if (t.kw.last) R.buff(t, 2, 2); } },

  // ---------- Орден: Щит, Возрождение ----------
  { id: 'sp_ankh', name: 'Святая вода', tr: 'eg', tier: 3, cost: 2, text: 'Выбранное существо без <b>Возрождения</b> получает Возрождение.',
    tg: (P, m) => !m.kw.reborn, tgWhy: 'Нет существа без Возрождения', cast(R, t) { R.give(t, 'reborn'); } },
  { id: 'sp_barque', name: 'Священный обет', tr: 'eg', tier: 6, cost: 5, text: 'Ваши существа Ордена получают <b>Щит</b> и +1/+1.',
    can: spHas('eg', 'Нет существ Ордена'),
    cast(R) { for (const t of R.P.board.filter(isTr('eg'))) { if (!t.kw.shield) R.give(t, 'shield'); R.buff(t, 1, 1); } } },

  // ---------- Эльфы: Всходы ----------
  { id: 'sp_apple', name: 'Волшебное семя', tr: 'sl', tier: 1, cost: 1, text: 'Сажает <b>Росток</b> 1/1: через 2 хода он станет Древнем 5/5.',
    can: (P) => (slotsOf(P.board) >= RULES.maxBoard ? 'На столе нет места' : ''), cast(R) { R.summon('tk_seed', 0); } },
  { id: 'sp_dusk', name: 'Тёплый дождь', tr: 'sl', tier: 3, cost: 2, text: 'Ваши <b>Всходы</b> получают +1/+1 и растут на ход быстрее.',
    can: (P) => (P.board.some((m) => m.gr) ? '' : 'На столе нет Всходов'),
    cast(R) { for (const t of R.P.board) if (t.gr) R.buff(t, 1, 1); R.hurry(1); } },

  // ---------- Гоблины: кубик ----------
  { id: 'sp_dice', name: 'Кости судьбы', tr: 'gb', tier: 2, cost: 2, text: 'Бросьте <b>кубик:</b> выбранное существо получает столько здоровья, сколько выпало, а при удаче — и столько же атаки.',
    tg: () => true, cast(R, t) { const x = R.dice(t); R.buff(t, x >= DICE_LUCK ? x : 0, x); } },
  { id: 'sp_jackpot', name: 'Большой куш', tr: 'gb', tier: 4, cost: 3, noRand: true, text: 'Бросьте <b>кубик:</b> вы получаете столько золотых, сколько выпало.',
    cast(R) { R.gold(R.dice()); } },

  // ---------- Нежить: призыв ----------
  { id: 'sp_cranes', name: 'Подъём мертвецов', tr: 'jp', tier: 2, cost: 2, text: '<b>Призывает</b> двух Скелетов 1/1.',
    can: spRoom, cast(R) { for (let i = 0; i < 2; i++) R.summon('tk_hito', 0); } },
  { id: 'sp_parade', name: 'Пляска смерти', tr: 'jp', tier: 5, cost: 4, text: '<b>Призывает</b> трёх Скелетов 1/1, затем ваши существа Нежити получают +1/+1.',
    can: (P) => (slotsOf(P.board) < RULES.maxBoard || P.board.some(isTr('jp')) ? '' : 'На столе нет места'),
    cast(R) { for (let i = 0; i < 3; i++) R.summon('tk_hito', 0); for (const t of R.P.board.filter(isTr('jp'))) R.buff(t, 1, 1); } },

  // ---------- Ковен: жертвы ----------
  { id: 'sp_knife', name: 'Ритуальный нож', tr: 'az', tier: 3, cost: 2, text: '<b>Жертва</b> выбранного существа срабатывает, а само оно остаётся на столе.',
    tg: (P, m) => !!CARD[m.id].fx.gone, tgWhy: 'Нет существа с Жертвой',
    cast(R, t) { runFxN(R.G, R.P, t, 'gone', moreFrom(R.G, R.P.board, 'az_mictlan') + perkN(R.P, 'f_az2')); } },
  { id: 'sp_altar', noMirror: true, name: 'Чёрный алтарь', tr: 'az', tier: 5, cost: 2, text: 'Принесите выбранное существо в жертву. Остальные ваши существа получают +1/+1, а существа Ковена — +2/+2.',
    tg: () => true, cast(R, t) { if (!R.sacrifice(t)) return; for (const x of R.P.board.slice()) { const k = isTr('az')(x) ? 2 : 1; R.buff(x, k, k); } } },

  // ---------- Маги: заклинания ----------
  { id: 'sp_mistletoe', name: 'Волшебный свиток', tr: 'ce', tier: 1, cost: 1, text: 'Случайное ваше существо получает +1/+1. В витрину добавляется случайное заклинание.',
    cast(R) { if (R.P.board.length) R.buff(R.rand(R.P.board), 1, 1); R.addSpell(); } },
  { id: 'sp_beltane', name: 'Звездопад', tr: 'ce', tier: 5, cost: 4, noRand: 1, text: 'Применяет два случайных заклинания таверны (уровня вашей таверны и ниже).',
    cast(R) { R.castRandom(); R.castRandom(); } },

  // ---------- Драконы: поглощение ----------
  { id: 'sp_lamp', name: 'Драконий голод', tr: 'pe', tier: 2, cost: 1, text: 'Выбранное существо <b>поглощает</b> случайное существо из витрины.',
    can: spShop, tg: () => true, cast(R, t) { R.consume(t); } },
  { id: 'sp_jamshid', name: 'Пиршество драконов', tr: 'pe', tier: 6, cost: 4, text: 'Каждое ваше существо Драконов <b>поглощает</b> случайное существо из витрины.',
    can: (P) => spShop(P) || spHas('pe', 'Нет существ Драконов')(P), cast(R) { for (const t of R.P.board.filter(isTr('pe'))) R.consume(t); } },

  // ---------- Пираты: Прилив ----------
  { id: 'sp_conch', name: 'Морская раковина', tr: 'po', tier: 1, cost: 1, text: 'Ваш <b>Прилив</b> +1, затем выбранное существо получает +X/+X, где X — ваш Прилив (не меньше 1).',
    tg: () => true, cast(R, t) { R.tideUp(1); const k = Math.max(1, R.tide || 0); R.buff(t, k, k); } },
  { id: 'sp_wave', name: 'Великая волна', tr: 'po', tier: 5, cost: 3, text: 'Ваш <b>Прилив</b> +2, затем ваши существа Пиратов получают +X/+X, где X — ваш Прилив (не меньше 1).',
    can: spHas('po', 'Нет существ Пиратов'), cast(R) { R.tideUp(2); const k = Math.max(1, R.tide || 0); for (const t of R.P.board.filter(isTr('po'))) R.buff(t, k, k); } },
);

// заклинанию на существо нужна подходящая цель на столе: проверка — в can, как у остальных условий
for (const sp of SPELL_LIST) if (sp.tg && !sp.tgCan) {
  const c0 = sp.can;
  sp.tgCan = 1;
  sp.can = (P) => (c0 && c0(P)) || (P.board.some((m) => sp.tg(P, m)) ? '' : sp.tgWhy || 'Нет подходящего существа');
}
