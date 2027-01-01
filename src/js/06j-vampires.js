// ===================== ВАМПИРЫ: Вампиризм (kw.leech) и Кровь (blood) =====================
// Вампиризм: нанёс урон и выжил — столько же здоровья себе, лишнее остаётся сверх полного до конца боя, но не больше ещё одного
// полного запаса (решение владельца от 31.12.2026; C.heal в 10-combat).
// healed(C, s, m, n, x): ваше существо x.t восстановило x.n здоровья, из них x.over — сверх полного; x.first — сверх полного впервые за бой.
// Кровь: цена — здоровье героя, только у трёх сильнейших. Признаки: leechX — Вампиризм сильнее, spill — чему некуда деться,
// то уходит уроном случайному врагу (allLeech — есть у всех ваших — только у босса).
BREW.va = { s: 'Регенерация', kw: 'regen' };

CARD_LIST.push(
  { id: 'va_fledgling', name: 'Новообращённый', tribe: 'va', tier: 1, atk: 3, hp: 3, kw: ['leech'], gkw: ['reborn'], text: '' },
  { id: 'va_bat', name: 'Летучая мышь', tribe: 'va', tier: 1, atk: 2, hp: 3, text: 'Когда другое ваше существо восстанавливает здоровье в бою, получает +{2}/+{1} до конца боя.',
    fx: { healed(C, s, m, n, x) { if (x.t !== m) C.buff(m, 2 * n, n); } }, bv: (x) => 1.3 * x.kw('leech') },
  { id: 'va_servant', name: 'Слуга в чёрном', tribe: 'va', tier: 1, atk: 2, hp: 3, kw: ['taunt'], text: '<b>Посмертие:</b> другой случайный ваш Вампир навсегда получает +{2}/+{1}.',
    fx: { dr(C, s, m, n) { C.perm(C.rand(C.alive(s).filter((x) => isTribe(x, 'va'))), 2 * n, n); } }, bv: (x) => (x.tr('va') ? 0.25 * x.left : 0) },
  { id: 'va_hound', name: 'Ночная гончая', tribe: 'va', tier: 2, atk: 5, hp: 5, kw: ['leech'], gkw: ['wind'], text: '' },
  { id: 'va_cup', name: 'Виночерпий', tribe: 'va', tier: 2, atk: 4, hp: 5, text: 'Когда ваше существо впервые за бой лечится сверх полного здоровья, ваш герой восстанавливает {1} здоровье.',
    gtext: 'Когда ваше существо впервые за бой лечится сверх полного здоровья, ваш герой восстанавливает 2 здоровья.',
    fx: { healed(C, s, m, n, x) { if (x.first) C.healHero(s, n, m); } }, bv: (x) => (x.miss > 0 ? 0.8 * Math.min(5, x.kw('leech')) : 0) },
  { id: 'va_countess', name: 'Юная графиня', tribe: 'va', tier: 2, atk: 2, hp: 4, kw: ['leech'], text: 'Впервые за бой вылечившись сверх полного здоровья, навсегда получает +{3}/+{3}.',
    fx: { healed(C, s, m, n, x) { if (x.t === m && x.over > 0 && m.cnt < (m.g ? 2 : 1)) { m.cnt++; C.perm(m, 3 * n, 3 * n); } } }, bv: (x) => 0.45 * x.left },
  { id: 'va_singer', name: 'Ночная певица', tribe: 'va', tier: 3, atk: 5, hp: 7, text: 'Когда ваше существо восстанавливает здоровье в бою, ваши Вампиры получают +{2} к атаке до конца боя.',
    fx: { healed(C, s, m, n) { for (const x of C.alive(s)) if (isTribe(x, 'va')) C.buff(x, 2 * n, 0); } }, bv: (x) => 0.7 * x.kw('leech') * Math.min(3, x.tr('va')) },
  { id: 'va_nurse', name: 'Ночная сиделка', tribe: 'va', tier: 3, atk: 5, hp: 7, text: '<b>В начале хода:</b> ваш герой восстанавливает {2} здоровья.',
    fx: { sot(R, m, n) { R.heal(2 * n); } }, bv: (x) => Math.min(4, x.miss * 0.5) },
  { id: 'va_lady', name: 'Леди в алом', tribe: 'va', tier: 3, atk: 5, hp: 6, text: '<b>Клич:</b> другой случайный ваш Вампир без Вампиризма получает его, а если он есть у всех — +{4}/+{4}.',
    fx: { play(R, m, n) { giveOr(R, R.others(m, isTr('va')), 'leech', 4 * n, 4 * n); } }, bv: (x) => (x.shop && x.tr('va') ? 4 : 0) },
  { id: 'va_bloodlady', name: 'Кровавая графиня', tribe: 'va', tier: 3, atk: 5, hp: 6, text: 'Когда ваш герой теряет здоровье от вашей карты или силы, ваши Вампиры получают +{1}/+{1}.',
    fx: { bled(R, m, n) { for (const x of R.P.board) if (isTribe(x, 'va')) R.buff(x, 1, 1); } }, bv: (x) => 0.35 * x.k * Math.min(6, x.left) * Math.min(4, x.tr('va')) * 0.5 },
  { id: 'va_fencer', name: 'Ночной фехтовальщик', tribe: 'va', tier: 4, atk: 6, hp: 8, kw: ['leech', 'wind'], gkw: ['shield'], text: '' },
  { id: 'va_coffin', name: 'Бархатный гроб', tribe: 'va', tier: 4, atk: 6, hp: 9, kw: ['taunt'], text: '<b>Посмертие:</b> призывает Разбуженного вампира {6}/{6} с Вампиризмом.',
    fx: { dr(C, s, m) { C.summonFor(s, m, 'tk_vamp', 0); } } },
  { id: 'va_knight', name: 'Рыцарь крови', tribe: 'va', tier: 4, atk: 9, hp: 9, kw: ['leech'], gkw: ['shield'], blood: 4, text: '' },
  { id: 'va_count', name: 'Ночной граф', tribe: 'va', tier: 5, atk: 8, hp: 10, kw: ['leech'], text: 'Когда другое ваше существо восстанавливает здоровье в бою, восстанавливает себе столько же — и сверх полного тоже.',
    gtext: 'Когда другое ваше существо восстанавливает здоровье в бою, восстанавливает себе вдвое больше — и сверх полного тоже.',
    fx: { healed(C, s, m, n, x) { if (x.t !== m) C.heal(m, x.n * n, true, true); } }, bv: (x) => 1.8 * x.kw('leech') },
  { id: 'va_baron', name: 'Разорившийся барон', tribe: 'va', tier: 5, atk: 11, hp: 12, kw: ['leech'], gkw: ['wind'], blood: 5, text: '' },
  { id: 'va_queen', name: 'Королева ночи', tribe: 'va', tier: 6, atk: 8, hp: 10, leechX: 1, text: 'Вампиризм ваших существ восстанавливает вдвое больше здоровья. <b>В конце хода:</b> ваши Вампиры получают +4/+4.', gtext: 'Вампиризм ваших существ восстанавливает втрое больше здоровья. <b>В конце хода:</b> ваши Вампиры получают +8/+8.',
    fx: { eot(R, m, n) { for (const t of R.P.board) if (isTribe(t, 'va')) R.buff(t, 4 * n, 4 * n); } }, bv: (x) => 5 * x.kw('leech') + 1.6 * x.k * Math.min(6, x.left) * (1 + x.tr('va')) * 0.5 },
  { id: 'va_ancient', name: 'Древний вампир', tribe: 'va', tier: 6, atk: 13, hp: 13, kw: ['leech', 'reborn'], gkw: ['shield'], blood: 6, text: '' },
  { id: 'va_first', name: 'Прародитель', tribe: 'va', tier: 7, atk: 15, hp: 17, kw: ['leech'], spill: 1, text: 'Когда вашим существам уже некуда копить здоровье от Вампиризма, половина лишнего становится уроном случайному врагу.', gtext: 'Когда вашим существам уже некуда копить здоровье от Вампиризма, всё лишнее становится уроном случайному врагу.', bv: (x) => 3 + 2.5 * x.kw('leech') },
  { id: 'va_ball', name: 'Хозяйка бала', tribe: 'va', tier: 7, atk: 8, hp: 11, text: 'Каждое ваше существо, которое впервые за бой лечится сверх полного здоровья, навсегда получает +{4}/+{6}.',
    fx: { healed(C, s, m, n, x) { if (x.first) C.perm(x.t, 4 * n, 6 * n); } }, bv: (x) => 1.4 * x.k * x.kw('leech') * Math.min(3, x.left / 2) },
  { id: 'tk_vamp', name: 'Разбуженный вампир', tribe: 'va', tier: 1, atk: 6, hp: 6, kw: ['leech'], token: true, text: '' },
);
for (const c of CARD_LIST) if (c.blood) c.text = `<b>Кровь:</b> стоит ${c.blood} здоровья вашего героя, а не золото.${c.text ? ' ' + c.text : ''}`;

SPELL_LIST.push(
  { id: 'sp_cup', name: 'Кубок крови', tr: 'va', tier: 1, cost: 0, noRand: true, text: 'Вы теряете 2 здоровья — выбранное существо получает +2/+2.',
    tg: () => true, tgWhy: 'Нужно существо на столе', can: (P) => (P.hp <= 2 ? 'Здоровья слишком мало' : P.board.length ? '' : 'Нужно существо на столе'), cast(R, t) { if (R.bleed(2)) R.buff(t, 2, 2); } },
  { id: 'sp_ball', name: 'Бал вампиров', tr: 'va', tier: 4, cost: 3, text: 'Случайный ваш Вампир без <b>Вампиризма</b> получает его, а все ваши Вампиры — +2/+2.',
    can: spHas('va', 'Нет Вампиров'), cast(R) { R.give(R.rand(R.P.board.filter((x) => isTribe(x, 'va') && !x.kw.leech)), 'leech'); for (const x of R.P.board) if (isTribe(x, 'va')) R.buff(x, 2, 2); } },
  { id: 'sp_thirst', name: 'Ночная трапеза', tr: 'va', tier: 3, cost: 1, text: 'В этом бою каждый раз, когда ваш Вампир лечится <b>Вампиризмом,</b> ваш герой восстанавливает 1 здоровье.',
    can: (P) => (!P.board.some((m) => isTribe(m, 'va') && m.kw.leech) ? 'Нет Вампиров с Вампиризмом' : P.hp < RULES.hp ? '' : 'Здоровье полное'), cast(R) { R.fight('thirst'); } },
);
