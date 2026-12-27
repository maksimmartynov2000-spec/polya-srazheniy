// ===================== ОБЩИЕ ЗАКЛИНАНИЯ ТАВЕРНЫ =====================
// Бывают в любой партии; заклинания фракций (tr) — в файлах фракций, там же вещи Гильдии и зелье Ковена (в витрине их нет: hid, item).
// can(P) — почему нельзя применить (или пусто); tg(P, m) — подходит ли существо; noRand — не бывает случайным; noMirror — не повторяется на соседей.
SPELL_LIST.push(
  { id: 'sp_coin', name: 'Клад', tier: 1, cost: 1, text: 'В следующем ходу вы получаете 2 золотых.', cast(R) { R.bank(2); } },
  { id: 'sp_wind', name: 'Попутный ветер', tier: 1, cost: 1, text: 'Два следующих обновления витрины в этом ходу бесплатны.', cast(R) { R.freeRoll(2); } },
  { id: 'sp_plan', name: 'Чертёж', tier: 1, cost: 1, text: 'Улучшение таверны дешевле на 2 золотых.', can: (P) => (P.tier >= (P.tmax || 6) ? 'Таверна уже на высшем уровне' : ''), cast(R) { R.upDisc(2); } },
  { id: 'sp_bless', name: 'Благословение', tier: 2, cost: 1, text: 'Случайное ваше существо получает +2/+2.', can: needBoard, cast(R) { R.buff(R.rand(R.P.board), 2, 2); } },
  { id: 'sp_omen', name: 'Вещий сон', tier: 2, cost: 3, text: 'Раскопки: существо уровня вашей таверны.', can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.discover({ tier: R.P.tier }); } },
  { id: 'sp_amulet', name: 'Оберег', tier: 3, cost: 2, text: 'Случайное ваше существо без Щита получает Щит.', can: (P) => (P.board.some((m) => !m.kw.shield) ? '' : 'Нет существа без Щита'), cast(R) { R.give(R.rand(R.P.board.filter((m) => !m.kw.shield)), 'shield'); } },
  { id: 'sp_feast', name: 'Пир', tier: 3, cost: 3, text: 'Ваши существа получают +1/+1.', can: needBoard, cast(R) { for (const t of R.P.board) R.buff(t, 1, 1); } },
  { id: 'sp_relic', name: 'Золотая находка', tier: 4, cost: 5, text: 'Раскопки: золотое существо уровнем ниже вашей таверны.', can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.discover({ tier: Math.max(1, R.P.tier - 1), gold: true }); } },
  { id: 'sp_venom', name: 'Змеиный яд', tier: 5, cost: 3, text: 'Случайное ваше существо без Яда получает Яд.', can: (P) => (P.board.some((m) => !m.kw.poison) ? '' : 'Нет существа без Яда'), cast(R) { R.give(R.rand(R.P.board.filter((m) => !m.kw.poison)), 'poison'); } },
  { id: 'sp_horn', name: 'Боевой рог', tier: 6, cost: 4, text: 'Ваши существа получают +2/+2.', can: needBoard, cast(R) { for (const t of R.P.board) R.buff(t, 2, 2); } },
);
