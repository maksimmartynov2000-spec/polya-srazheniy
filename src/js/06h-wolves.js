// ===================== ОБОРОТНИ: Обращение (kw.were) и полнолуние =====================
// Первая рана — и существо становится зверем (C.turn в 10-combat): здоровье полное, атака вдвое больше, другой рисунок (FIGS[id + '_b']).
// Каждый третий ход — полнолуние: все с Обращением начинают бой зверями; P.moonR — ход, в который полнолуние только у этого игрока,
// P.moon — сегодня ли полнолуние для него (moonSet в 20-game).
// turned(C, s, m, n, t) — ваше существо t обратилось. Признаки: moonAll — полнолуние всегда, beastRush, beastCleave.
BREW.in = { s: 'Ярость', kw: 'wind' };
const MOON_EVERY = 3;
const moonIn = (round, k) => ((k || MOON_EVERY) - (round % (k || MOON_EVERY))) % (k || MOON_EVERY); // через сколько ходов полнолуние (0 — сегодня)
const moonEvery = (G) => (omenOn(G, 'o_beasts') ? 2 : MOON_EVERY); // знамение «Ночь зверей» — каждый второй ход
const isMoon = (G, P) => !!G.round && (!moonIn(G.round, moonEvery(G)) || P.moonR === G.round || perkN(P, 'l_moon') > 0 || pwN(P, 'lukan') > (G.round % 2) || P.board.some((m) => CARD[m.id].moonAll));
const isWere = (x) => !!x.kw.were;

CARD_LIST.push(
  { id: 'iw_pup', name: 'Деревенский подпасок', tribe: 'in', tier: 1, atk: 3, hp: 5, kw: ['were'], gkw: ['shield'], text: '' },
  { id: 'iw_hound', name: 'Лунная борзая', tribe: 'in', tier: 1, atk: 2, hp: 3, text: 'Когда ваше существо обращается в бою, навсегда получает +{1}/+{2}.', gtext: 'Когда ваше существо обращается в бою, навсегда получает +2/+4.',
    fx: { turned(C, s, m, n) { C.perm(m, n, 2 * n); } }, bv: (x) => 0.35 * x.left * Math.min(5, x.kw('were')) },
  { id: 'rp_scout', name: 'Лунный следопыт', tribe: 'in', tier: 1, atk: 2, hp: 3, text: 'Когда вы продаёте это существо, случайный ваш Оборотень без Обращения получает его, а если оно есть у всех — +{2}/+{2}.',
    fx: { sell(R, m, n) { giveOr(R, R.P.board.filter(isTr('in')), 'were', 2 * n, 2 * n); } }, bv: (x) => (x.tr('in') ? 1.5 : 0.3) },
  { id: 'iw_stalker', name: 'Загонщик', tribe: 'in', tier: 2, atk: 4, hp: 5, kw: ['were', 'stealth'], gkw: ['wind'], text: '' },
  { id: 'iw_skinner', name: 'Старейшина стаи', tribe: 'in', tier: 2, atk: 4, hp: 6, text: '<b>В начале хода:</b> если сегодня полнолуние, ваши Оборотни получают +{3}/+{3}.',
    fx: { sot(R, m, n) { if (isMoon(R.G, R.P)) for (const t of R.P.board) if (isTribe(t, 'in')) R.buff(t, 3 * n, 3 * n); } }, bv: (x) => 0.35 * x.left * (1 + x.tr('in')) * 0.7 },
  { id: 'iw_howler', name: 'Волк-ревун', tribe: 'in', tier: 2, atk: 4, hp: 5, text: 'Когда ваше существо обращается в бою, ваши Оборотни получают +{2} к атаке до конца боя.',
    fx: { turned(C, s, m, n) { for (const t of C.alive(s)) if (isTribe(t, 'in')) C.buff(t, 2 * n, 0); } }, bv: (x) => 0.6 * x.kw('were') * Math.min(4, 1 + x.tr('in')) },
  { id: 'iw_packlead', name: 'Вожак своры', tribe: 'in', tier: 3, atk: 7, hp: 9, kw: ['were'], text: 'Когда обращается, обращаются и соседние существа с Обращением.', gtext: 'Когда обращается, обращаются и все ваши существа с Обращением.',
    fx: { turned(C, s, m, n, t) { if (t === m) for (const x of m.g ? C.alive(s) : C.near(m)) if (x !== m) C.turn(x); } }, bv: (x) => 1.5 * Math.min(2, x.kw('were')) },
  { id: 'iw_dire', name: 'Лесоруб-бородач', tribe: 'in', tier: 3, atk: 6, hp: 11, kw: ['were', 'taunt'], gkw: ['thorns'], text: '' },
  { id: 'iw_herbal', name: 'Лесная ведунья', tribe: 'in', tier: 3, atk: 4, hp: 7, text: '<b>В конце хода:</b> ваши существа с Обращением получают +{2}/+{2}.',
    fx: { eot(R, m, n) { for (const t of R.P.board) if (isWere(t)) R.buff(t, 2 * n, 2 * n); } }, bv: (x) => 2.3 * x.kw('were') * Math.min(1.6, x.left / 4) },
  { id: 'iw_teller', name: 'Сказитель у костра', tribe: 'in', tier: 3, atk: 6, hp: 8, text: '<b>В начале хода:</b> если сегодня полнолуние — Раскопки: Оборотень.',
    fx: { sot(R) { if (isMoon(R.G, R.P)) R.discover({ tribe: 'in' }); } }, bv: (x) => 0.7 * x.k * Math.min(7, x.left) },
  { id: 'iw_bloodpriest', name: 'Жрец кровавой луны', tribe: 'in', tier: 4, atk: 6, hp: 8, text: '<b>Клич:</b> сегодня для вас полнолуние, а если оно уже наступило — ваши Оборотни получают +{4}/+{4}.',
    fx: { play(R, m, n) { if (isMoon(R.G, R.P)) { for (const t of R.P.board) if (isTribe(t, 'in')) R.buff(t, 4 * n, 4 * n); } else R.moon(); } }, bv: (x) => (x.shop ? 2.5 * Math.min(4, x.kw('were')) : 0) },
  { id: 'iw_trophy', name: 'Хранитель трофеев', tribe: 'in', tier: 4, atk: 6, hp: 8, text: 'Когда ваше существо обращается в бою, оно навсегда получает +{3}/+{4}.', gtext: 'Когда ваше существо обращается в бою, оно навсегда получает +6/+8.',
    fx: { turned(C, s, m, n, t) { C.perm(t, 3 * n, 4 * n); } }, bv: (x) => 1.2 * x.left * Math.min(6, x.kw('were')) },
  { id: 'rp_shewolf', name: 'Волчица-мать', tribe: 'in', tier: 4, atk: 7, hp: 8, kw: ['were'], text: '<b>Посмертие:</b> призывает двух Волчат {3}/{4} с Обращением.',
    fx: { dr(C, s, m) { C.summonFor(s, m, 'tk_cub', 0, 2); } } },
  { id: 'iw_grey', name: 'Седой вожак', tribe: 'in', tier: 5, atk: 12, hp: 16, text: '<b>В начале боя:</b> два ваших крайних левых существа с Обращением сразу становятся зверями.',
    fx: { soc(C, s, m) { const l = C.alive(s).filter((x) => isWere(x) && !x.beast).slice(0, 2); if (!l.length) return; C.trig(m); l.forEach((x) => C.turn(x)); } }, bv: (x) => 5 * Math.min(2 * x.k, x.kw('were')) },
  { id: 'iw_nightmare', name: 'Ночной сторож', tribe: 'in', tier: 5, atk: 10, hp: 13, kw: ['were'], beastRush: 1, text: 'Обратившись, сразу атакует.', gtext: 'Обратившись, сразу атакует дважды.' },
  { id: 'iw_prince', name: 'Волчий князь', tribe: 'in', tier: 6, atk: 10, hp: 12, text: 'Когда ваше существо обращается в бою, оно получает Щит и +{8}/+{8} до конца боя.',
    fx: { turned(C, s, m, n, t) { C.give(t, 'shield'); C.buff(t, 8 * n, 8 * n); } }, bv: (x) => 5 * x.kw('were') },
  { id: 'iw_bloodbeast', name: 'Проклятый рыцарь', tribe: 'in', tier: 6, atk: 11, hp: 11, kw: ['were'], beastCleave: 1, text: 'Став зверем, бьёт и обоих соседей цели.', gtext: 'Став зверем, получает Щит и бьёт и обоих соседей цели.', bv: (x) => 0.9 * x.m.atk },
  { id: 'iw_wolfking', name: 'Король волков', tribe: 'in', tier: 7, atk: 12, hp: 13, kw: ['were'], moonAll: 1, text: 'Для вас каждый ход — полнолуние.', gtext: 'Для вас каждый ход — полнолуние, а обратившиеся ваши существа получают Щит.', bv: (x) => 6 * x.kw('were') },
  { id: 'iw_eternal', name: 'Неутомимый охотник', tribe: 'in', tier: 7, atk: 11, hp: 12, kw: ['were'], chain: 1, text: 'Убив существо, сразу атакует снова.', gtext: 'Убив существо, получает +5/+5 до конца боя и сразу атакует снова.' },
  { id: 'tk_wolfpet', name: 'Волк-спутник', tribe: 'in', tier: 1, atk: 2, hp: 2, kw: ['were'], token: true, text: '' },
  { id: 'tk_cub', name: 'Волчонок', tribe: 'in', tier: 1, atk: 3, hp: 4, kw: ['were'], token: true, text: '' },
);

SPELL_LIST.push(
  { id: 'sp_bloodmoon', name: 'Кровавая луна', tr: 'in', tier: 3, cost: 2, text: 'Сегодня для вас <b>полнолуние.</b>',
    can: (P) => (P.moon ? 'Полнолуние уже наступило' : P.board.some(isWere) ? '' : 'Нет существ с Обращением'), cast(R) { R.moon(); } },
  { id: 'sp_battue', name: 'Укус оборотня', tr: 'in', tier: 2, cost: 2, text: 'Выбранный Оборотень получает <b>Обращение</b> и +2/+2.',
    tg: (P, m) => isTribe(m, 'in'), tgWhy: 'Нужен Оборотень на столе', cast(R, t) { R.give(t, 'were'); R.buff(t, 2, 2); } },
  { id: 'sp_scent', name: 'Запах крови', tr: 'in', tier: 4, cost: 2, text: 'В этом бою ваш Оборотень, которого <b>обратила</b> рана, сразу атакует.',
    can: (P) => (P.board.some((m) => isTribe(m, 'in') && m.kw.were) ? (P.moon ? 'В полнолуние все обращаются без ран' : '') : 'Нет Оборотней с Обращением'), cast(R) { R.fight('scent'); } },
);
