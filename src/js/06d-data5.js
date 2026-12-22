// ===================== ДАННЫЕ: заклинания фракций (правила версии 8, 17.12.2026) =====================
// По два заклинания на каждую из 12 фракций (tr — фракция): в витрину попадают только в партиях с ней.
// С правил версии 8 в витрине всегда есть место под одно заклинание (spellPool, rollShop в 20-game).
// tg(P, m) — заклинание на выбранное существо вашего стола: перетащить из руки (или из витрины) на существо
// или «Применить» → выбрать. Без выбора (боты, Котёл, Белтайн) — случайное подходящее. cast(R, t): t — цель.
// tgWhy — почему нельзя применить, если подходящих существ нет. noRand — не выпадает случайным заклинанием.

const spRoom = (P) => (P.board.length >= RULES.maxBoard ? 'На столе нет места' : '');
const spShop = (P) => (P.shop.some((x) => !x.sp) ? '' : 'В витрине нет существ');
const spHas = (t, why) => (P) => (P.board.some(isTr(t)) ? '' : why);
const spLow = (m) => CARD[m.id].tribe === 'in' && CARD[m.id].tier < 6;

SPELL_LIST.push(
  // ---------- Рыцари: Кличи ----------
  { id: 'sp_hymn', name: 'Боевая песнь', tr: 'gr', tier: 2, cost: 2, text: '<b>Клич</b> выбранного существа срабатывает ещё раз.',
    tg: (P, m) => !!CARD[m.id].fx.play, tgWhy: 'Нет существа с Кличем',
    cast(R, t) {
      const G = R.G, P = R.P, mb = moreFrom(G, P.board, 'gr_bard', t), pc = perkN(P, 'g_cry') + (CARD[t.id].tribe === 'gr' ? perkN(P, 'f_gr2') : 0);
      P.lastCry = t.id;
      runFxN(G, P, t, 'play', stackRep(G) ? mb + pc : Math.max(mb, pc ? 1 : 0), undefined, () => P.board.includes(t));
    } },
  { id: 'sp_olympia', name: 'Королевский смотр', tr: 'gr', tier: 4, cost: 3, text: 'Ваши существа Рыцарей получают +2/+2.',
    can: spHas('gr', 'Нет существ Рыцарей'), cast(R) { for (const t of R.P.board.filter(isTr('gr'))) R.buff(t, 2, 2); } },

  // ---------- Северяне: Посмертия ----------
  { id: 'sp_rune', name: 'Погребальный знак', tr: 'no', tier: 2, cost: 2, text: 'Выбранное существо получает <b>Посмертие:</b> призывает Призрачного воина 2/2.',
    tg: () => true, cast(R, t) { R.addDr(t, 'skel'); } },
  { id: 'sp_valhalla', name: 'Тризна', tr: 'no', tier: 4, cost: 3, text: 'Ваши существа с <b>Посмертием</b> получают +2/+2.',
    can: (P) => (P.board.some(hasDr) ? '' : 'Нет существ с Посмертием'), cast(R) { for (const t of R.P.board.filter(hasDr)) R.buff(t, 2, 2); } },

  // ---------- Орден: Щит, Возрождение ----------
  { id: 'sp_ankh', name: 'Святая вода', tr: 'eg', tier: 3, cost: 2, text: 'Выбранное существо без <b>Возрождения</b> получает Возрождение.',
    tg: (P, m) => !m.kw.reborn, tgWhy: 'Нет существа без Возрождения', cast(R, t) { R.give(t, 'reborn'); } },
  { id: 'sp_barque', name: 'Священный обет', tr: 'eg', tier: 6, cost: 5, text: 'Ваши существа Ордена получают <b>Щит</b> и +1/+1.',
    can: spHas('eg', 'Нет существ Ордена'),
    cast(R) { for (const t of R.P.board.filter(isTr('eg'))) { if (!t.kw.shield) R.give(t, 'shield'); R.buff(t, 1, 1); } } },

  // ---------- Эльфы: рост в конце хода ----------
  { id: 'sp_apple', name: 'Золотое яблоко', tr: 'sl', tier: 1, cost: 1, text: 'Выбранное существо получает +1/+2, а существо Эльфов — +2/+3.',
    tg: () => true, cast(R, t) { if (CARD[t.id].tribe === 'sl') R.buff(t, 2, 3); else R.buff(t, 1, 2); } },
  { id: 'sp_dusk', name: 'Вечерняя заря', tr: 'sl', tier: 4, cost: 3, text: 'Эффекты <b>«В конце хода»</b> ваших существ срабатывают прямо сейчас.',
    can: (P) => (P.board.some((m) => CARD[m.id].fx.eot) ? '' : 'Нет существ с «В конце хода»'),
    cast(R) {
      const G = R.G, P = R.P, me = moreFrom(G, P.board, 'ne_dusk') + (omenOn(G, 'o_bells') ? 1 : 0), sl2 = perkN(P, 'f_sl2');
      for (const m of P.board.slice()) if (CARD[m.id].fx.eot && P.board.includes(m)) runFxN(G, P, m, 'eot', me + (CARD[m.id].tribe === 'sl' ? sl2 : 0), undefined, () => P.board.includes(m));
    } },

  // ---------- Нежить: призыв ----------
  { id: 'sp_cranes', name: 'Подъём мертвецов', tr: 'jp', tier: 2, cost: 2, text: '<b>Призывает</b> двух Скелетов 1/1.',
    can: spRoom, cast(R) { for (let i = 0; i < 2; i++) R.summon('tk_hito', 0); } },
  { id: 'sp_parade', name: 'Пляска смерти', tr: 'jp', tier: 5, cost: 4, text: '<b>Призывает</b> трёх Скелетов 1/1, затем ваши существа Нежити получают +1/+1.',
    can: (P) => (P.board.length < RULES.maxBoard || P.board.some(isTr('jp')) ? '' : 'На столе нет места'),
    cast(R) { for (let i = 0; i < 3; i++) R.summon('tk_hito', 0); for (const t of R.P.board.filter(isTr('jp'))) R.buff(t, 1, 1); } },

  // ---------- Ковен: жертвы ----------
  { id: 'sp_knife', name: 'Ритуальный нож', tr: 'az', tier: 3, cost: 2, text: '<b>Жертва</b> выбранного существа срабатывает, а само оно остаётся на столе.',
    tg: (P, m) => !!CARD[m.id].fx.gone, tgWhy: 'Нет существа с Жертвой',
    cast(R, t) { runFxN(R.G, R.P, t, 'gone', moreFrom(R.G, R.P.board, 'az_mictlan') + perkN(R.P, 'f_az2')); } },
  { id: 'sp_altar', name: 'Чёрный алтарь', tr: 'az', tier: 5, cost: 2, text: 'Принесите выбранное существо в жертву. Остальные ваши существа получают +1/+1, а существа Ковена — +2/+2.',
    tg: () => true, cast(R, t) { if (!R.sacrifice(t)) return; for (const x of R.P.board.slice()) { const k = isTr('az')(x) ? 2 : 1; R.buff(x, k, k); } } },

  // ---------- Маги: заклинания ----------
  { id: 'sp_mistletoe', name: 'Волшебный свиток', tr: 'ce', tier: 1, cost: 1, text: 'Случайное ваше существо получает +1/+1. В витрину добавляется случайное заклинание.',
    cast(R) { if (R.P.board.length) R.buff(R.rand(R.P.board), 1, 1); R.addSpell(); } },
  { id: 'sp_beltane', name: 'Звездопад', tr: 'ce', tier: 5, cost: 4, noRand: 1, text: 'Применяет два случайных заклинания таверны (уровня вашей таверны и ниже).',
    cast(R) { R.castRandom(); R.castRandom(); } },

  // ---------- Гномы: Самоцвет ----------
  { id: 'sp_pendant', name: 'Кольцо с самоцветом', tr: 'cn', tier: 1, cost: 1, text: 'Выбранное существо получает <b>Самоцвет</b>.',
    tg: () => true, cast(R, t) { R.jade(t); } },
  { id: 'sp_mandate', name: 'Королевская печать', tr: 'cn', tier: 4, cost: 3, text: 'Ваш <b>Самоцвет</b> навсегда даёт на +1/+1 больше. Затем два случайных ваших существа получают Самоцвет.',
    cast(R) { R.jadeUp(1, 1); const l = R.P.board.slice(); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.jade(t); } } },

  // ---------- Гильдия: витрина и покупки ----------
  { id: 'sp_tablet', name: 'Торговая грамота', tr: 'me', tier: 2, cost: 2, text: 'Существа в витрине навсегда получают +1/+1 — и те, что появятся потом.',
    cast(R) { R.shopBuff(1, 1); } },
  { id: 'sp_ishtar', name: 'Ярмарочные ворота', tr: 'me', tier: 4, cost: 2, text: 'Следующее существо, которое вы купите в этом ходу, бесплатно и получает +2/+2.',
    cast(R) { R.cheap(RULES.buy); R.P.nbb = (R.P.nbb || 0) + 2; } },

  // ---------- Драконы: поглощение ----------
  { id: 'sp_lamp', name: 'Драконий голод', tr: 'pe', tier: 2, cost: 1, text: 'Выбранное существо <b>поглощает</b> случайное существо из витрины.',
    can: spShop, tg: () => true, cast(R, t) { R.consume(t); } },
  { id: 'sp_jamshid', name: 'Пиршество драконов', tr: 'pe', tier: 6, cost: 4, text: 'Каждое ваше существо Драконов <b>поглощает</b> случайное существо из витрины.',
    can: (P) => spShop(P) || spHas('pe', 'Нет существ Драконов')(P), cast(R) { for (const t of R.P.board.filter(isTr('pe'))) R.consume(t); } },

  // ---------- Оборотни: Перевоплощение ----------
  { id: 'sp_samsara', name: 'Зов луны', tr: 'in', tier: 3, cost: 2, text: 'Выбранное существо Оборотней <b>перевоплощается</b>.',
    tg: (P, m) => spLow(m), tgWhy: 'Нет существа Оборотней ниже 6-го уровня', cast(R, t) { R.morph(t); } },
  { id: 'sp_shiva', name: 'Дикая охота', tr: 'in', tier: 6, cost: 4, text: 'Ваши существа Оборотней <b>перевоплощаются</b>, а существа Оборотней 6-го уровня получают +3/+3.',
    can: spHas('in', 'Нет существ Оборотней'),
    cast(R) { for (const t of R.P.board.slice()) if (isTr('in')(t)) { if (spLow(t)) R.morph(t); else R.buff(t, 3, 3); } } },

  // ---------- Пираты: Прилив ----------
  // правила версии 10: Прилив у каждого свой (0–5); в старых партиях — общий (1–3), и Раковина его не поднимает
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
