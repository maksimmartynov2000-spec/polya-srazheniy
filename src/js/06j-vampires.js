// ===================== ВАМПИРЫ: Вампиризм (kw.leech) и Кровь (blood) =====================
// Вампиризм: нанёс урон и выжил — столько же здоровья себе, лишнее остаётся сверх полного до конца боя (hit и settle в 10-combat).
// healed(C, s, m, n, x): ваше существо x.t восстановило x.n здоровья, из них x.over — сверх полного; x.first — сверх полного впервые за бой.
// Кровь: цена — здоровье героя, только у трёх сильнейших. Признаки: leechX — Вампиризм сильнее, allLeech — есть у всех ваших,
// keepOver — здоровье сверх полного остаётся навсегда (какая его доля).
BREW.va = { s: 'Вампиризм', kw: 'leech' };
const noLeech = (x) => !x.kw.leech;

CARD_LIST.push(
  { id: 'va_fledgling', name: 'Новообращённый', tribe: 'va', tier: 1, atk: 2, hp: 3, kw: ['leech'], gkw: ['reborn'], text: '' },
  { id: 'va_bat', name: 'Летучая мышь', tribe: 'va', tier: 1, atk: 2, hp: 3, text: 'Когда другое ваше существо восстанавливает здоровье в бою, получает +{1}/+{1} до конца боя.',
    fx: { healed(C, s, m, n, x) { if (x.t !== m) C.buff(m, n, n); } }, bv: (x) => 1.3 * x.kw('leech') },
  { id: 'va_servant', name: 'Слуга в чёрном', tribe: 'va', tier: 1, atk: 1, hp: 3, kw: ['taunt'], text: '<b>Посмертие:</b> другой случайный ваш Вампир навсегда получает +{1}/+{1}.',
    fx: { dr(C, s, m, n) { C.perm(C.rand(C.alive(s).filter((x) => isTribe(x, 'va'))), n, n); } }, bv: (x) => (x.tr('va') ? 0.25 * x.left : 0) },
  { id: 'va_hound', name: 'Ночная гончая', tribe: 'va', tier: 2, atk: 4, hp: 4, kw: ['leech'], gkw: ['wind'], text: '' },
  { id: 'va_cup', name: 'Виночерпий', tribe: 'va', tier: 2, atk: 3, hp: 4, text: 'Когда ваше существо впервые за бой лечится сверх полного здоровья, ваш герой восстанавливает {1} здоровье.',
    gtext: 'Когда ваше существо впервые за бой лечится сверх полного здоровья, ваш герой восстанавливает 2 здоровья.',
    fx: { healed(C, s, m, n, x) { if (x.first) C.healHero(s, n, m); } }, bv: (x) => (x.miss > 0 ? 0.8 * Math.min(5, x.kw('leech')) : 0) },
  { id: 'va_countess', name: 'Юная графиня', tribe: 'va', tier: 2, atk: 2, hp: 4, kw: ['leech'], text: 'Впервые за бой вылечившись сверх полного здоровья, навсегда получает +{1}/+{2}.',
    fx: { healed(C, s, m, n, x) { if (x.t === m && x.over > 0 && m.cnt < (m.g ? 2 : 1)) { m.cnt++; C.perm(m, n, 2 * n); } } }, bv: (x) => 0.45 * x.left },
  { id: 'va_singer', name: 'Ночная певица', tribe: 'va', tier: 3, atk: 3, hp: 6, text: 'Когда ваше существо восстанавливает здоровье в бою, ваши Вампиры получают +{1} к атаке до конца боя.',
    fx: { healed(C, s, m, n) { for (const x of C.alive(s)) if (isTribe(x, 'va')) C.buff(x, n, 0); } }, bv: (x) => 0.7 * x.kw('leech') * Math.min(3, x.tr('va')) },
  { id: 'va_nurse', name: 'Ночная сиделка', tribe: 'va', tier: 3, atk: 4, hp: 6, text: '<b>В начале хода:</b> ваш герой восстанавливает {2} здоровья.',
    fx: { sot(R, m, n) { R.heal(2 * n); } }, bv: (x) => Math.min(4, x.miss * 0.5) },
  { id: 'va_lady', name: 'Леди в алом', tribe: 'va', tier: 3, atk: 3, hp: 4, text: '<b>Клич:</b> другое случайное ваше существо без Вампиризма получает его.',
    fx: { play(R, m) { R.give(R.rand(R.others(m, noLeech)), 'leech'); } }, bv: (x) => (x.shop && x.mates.some(noLeech) ? 6 : 0) },
  { id: 'va_fencer', name: 'Ночной фехтовальщик', tribe: 'va', tier: 4, atk: 4, hp: 6, kw: ['leech', 'wind'], gkw: ['shield'], text: '' },
  { id: 'va_coffin', name: 'Бархатный гроб', tribe: 'va', tier: 4, atk: 4, hp: 9, kw: ['taunt'], text: '<b>Посмертие:</b> призывает Разбуженного вампира {5}/{5} с Вампиризмом.',
    fx: { dr(C, s, m) { C.summonFor(s, m, 'tk_vamp', 0); } } },
  { id: 'va_knight', name: 'Рыцарь крови', tribe: 'va', tier: 4, atk: 7, hp: 7, kw: ['leech'], gkw: ['shield'], blood: 4, text: '' },
  { id: 'va_count', name: 'Ночной граф', tribe: 'va', tier: 5, atk: 6, hp: 8, kw: ['leech'], text: 'Когда другое ваше существо восстанавливает здоровье в бою, получает столько же здоровья до конца боя.',
    fx: { healed(C, s, m, n, x) { if (x.t !== m) C.buff(m, 0, x.n * n); } }, bv: (x) => 2.2 * x.kw('leech') },
  { id: 'va_baron', name: 'Разорившийся барон', tribe: 'va', tier: 5, atk: 9, hp: 9, kw: ['leech'], gkw: ['wind'], blood: 5, text: '' },
  { id: 'va_queen', name: 'Королева ночи', tribe: 'va', tier: 6, atk: 7, hp: 9, leechX: 1, text: 'Вампиризм ваших существ восстанавливает вдвое больше здоровья.', gtext: 'Вампиризм ваших существ восстанавливает втрое больше здоровья.',
    bv: (x) => 5 * x.kw('leech') },
  { id: 'va_ancient', name: 'Древний вампир', tribe: 'va', tier: 6, atk: 10, hp: 10, kw: ['leech', 'reborn'], gkw: ['shield'], blood: 6, text: '' },
  { id: 'va_first', name: 'Прародитель', tribe: 'va', tier: 7, atk: 10, hp: 12, kw: ['leech'], allLeech: 1, text: 'У всех ваших существ есть Вампиризм.', gtext: 'У всех ваших существ есть Вампиризм, и он восстанавливает вдвое больше здоровья.', bv: (x) => 6 * (x.mates.length - x.kw('leech')) },
  { id: 'va_ball', name: 'Хозяйка бала', tribe: 'va', tier: 7, atk: 8, hp: 11, keepOver: 0.5, text: 'Половина здоровья, которое ваши существа набрали в бою Вампиризмом сверх полного, остаётся у них навсегда.', gtext: 'Всё здоровье, которое ваши существа набрали в бою Вампиризмом сверх полного, остаётся у них навсегда.',
    bv: (x) => 3 * x.kw('leech') * Math.min(2, x.left / 3) },
  { id: 'tk_vamp', name: 'Разбуженный вампир', tribe: 'va', tier: 1, atk: 5, hp: 5, kw: ['leech'], token: true, text: '' },
);
for (const c of CARD_LIST) if (c.blood) c.text = `<b>Кровь:</b> стоит ${c.blood} здоровья вашего героя, а не золото.${c.text ? ' ' + c.text : ''}`;

SPELL_LIST.push(
  { id: 'sp_cup', name: 'Кубок крови', tr: 'va', tier: 1, cost: 0, noRand: true, text: 'Вы теряете 2 здоровья — выбранное существо получает +2/+2.',
    tg: () => true, tgWhy: 'Нужно существо на столе', can: (P) => (P.hp <= 2 ? 'Здоровья слишком мало' : P.board.length ? '' : 'Нужно существо на столе'), cast(R, t) { if (R.bleed(2)) R.buff(t, 2, 2); } },
  { id: 'sp_ball', name: 'Бал вампиров', tr: 'va', tier: 4, cost: 3, text: 'Случайное ваше существо без <b>Вампиризма</b> получает его, а ваши Вампиры — +2/+1.',
    can: needBoard, cast(R) { R.give(R.rand(R.P.board.filter(noLeech)), 'leech'); for (const x of R.P.board) if (isTribe(x, 'va')) R.buff(x, 2, 1); } },
);
