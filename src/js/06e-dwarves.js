// ===================== ГНОМЫ: Каменная кожа (kw.stone) и Отдача =====================
// Каменная кожа пропускает половину урона, а задержанное копит (m.rec) и прибавляет к следующему удару — в атаке или в ответ (10-combat).
// Признаки: recX — копит в несколько раз больше, recShare — столько же копят и соседи, recCleave — удар с Отдачей достаётся соседям цели,
// recKeep — Отдача ваших существ не тратится, halfHero — вдвое меньше урона герою.
BREW.cn = { s: '+2 к здоровью за уровень таверны', run(R, t) { R.buff(t, 0, 2 * R.P.tier); } };

CARD_LIST.push(
  { id: 'dw_carver', name: 'Рунный резчик', tribe: 'cn', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> высекает руну — другой случайный ваш Гном без Каменной кожи получает её, а если она есть у всех — +{1}/+{2}.',
    fx: { play(R, m, n) { giveOr(R, R.others(m, isTr('cn')), 'stone', n, 2 * n); } } },
  { id: 'dw_miner', name: 'Гном-забойщик', tribe: 'cn', tier: 1, atk: 2, hp: 4, kw: ['stone'], gkw: ['regen'], text: '' },
  { id: 'rp_mason', name: 'Гном-каменотёс', tribe: 'cn', tier: 1, atk: 1, hp: 4, kw: ['stone'], text: 'Когда вы продаёте это существо, случайный ваш Гном без Каменной кожи получает её, а если она есть у всех — +{1}/+{3}.',
    fx: { sell(R, m, n) { giveOr(R, R.P.board.filter(isTr('cn')), 'stone', n, 3 * n); } } },
  { id: 'dw_brewer', name: 'Гном-пивовар', tribe: 'cn', tier: 2, atk: 3, hp: 4, text: '<b>В конце хода:</b> другое случайное ваше существо с Каменной кожей получает +{1}/+{2}.',
    fx: { eot(R, m, n) { R.buff(R.rand(R.others(m, (x) => x.kw.stone)), n, 2 * n); } } },
  { id: 'dw_hammer', name: 'Гном-молотобоец', tribe: 'cn', tier: 2, atk: 2, hp: 5, kw: ['stone'], recX: 1, text: 'Копит вдвое больше Отдачи.', gtext: 'Копит втрое больше Отдачи.', bv: (x) => 1.5 + 0.5 * x.P.tier },
  { id: 'rp_wallgnome', name: 'Гном-щитоносец', tribe: 'cn', tier: 2, atk: 2, hp: 5, kw: ['stone', 'taunt'], text: '<b>В начале боя:</b> получает +{1}/+{1} за каждое другое ваше существо с Каменной кожей.',
    fx: { soc(C, s, m, n) { const k = C.alive(s).filter((x) => x !== m && x.kw.stone).length; if (k) C.buff(m, k * n, k * n); } }, bv: (x) => 1.5 * x.kw('stone') },
  { id: 'dw_runemaster', name: 'Мастер рун', tribe: 'cn', tier: 3, atk: 4, hp: 6, text: '<b>Клич:</b> два других случайных ваших Гнома получают Каменную кожу, а у кого она уже есть — +{2}/+{2}.',
    fx: { play(R, m, n) { for (const t of someOf(R, R.others(m, isTr('cn')), 2)) if (t.kw.stone) R.buff(t, 2 * n, 2 * n); else R.give(t, 'stone'); } } },
  { id: 'dw_wall', name: 'Живая стена', tribe: 'cn', tier: 3, atk: 3, hp: 8, kw: ['stone', 'taunt'], recShare: 1, text: 'Сколько Отдачи копит, столько же копят и соседние существа.', gtext: 'Сколько Отдачи копит, столько же копят и все ваши существа.', bv: (x) => 1.2 * Math.min(2, x.mates.length) + 0.4 * x.P.tier },
  { id: 'dw_hardened', name: 'Бывалый гном', tribe: 'cn', tier: 3, atk: 3, hp: 5, kw: ['stone'], text: 'Получив урон и выжив, навсегда получает +{2}/+{2}.',
    fx: { hurt(C, s, m, n) { C.perm(m, 2 * n, 2 * n); } } },
  { id: 'dw_forge', name: 'Хранитель горна', tribe: 'cn', tier: 4, atk: 5, hp: 9, text: '<b>В конце хода:</b> два случайных ваших существа с Каменной кожей получают +{2}/+{3}.',
    fx: { eot(R, m, n) { for (const t of someOf(R, R.P.board.filter((x) => x.kw.stone), 2)) R.buff(t, 2 * n, 3 * n); } } },
  { id: 'dw_brawler', name: 'Гном-рубака', tribe: 'cn', tier: 4, atk: 6, hp: 9, kw: ['stone'], recCleave: 1, text: 'Атака с накопленной Отдачей достаётся и обоим соседям цели.', gtext: 'Атака с накопленной Отдачей достаётся всем врагам.', bv: (x) => 0.6 * x.m.atk },
  { id: 'dw_engraver', name: 'Гном-гравёр', tribe: 'cn', tier: 4, atk: 5, hp: 7, text: '<b>Клич:</b> другой случайный ваш Гном получает Каменную кожу и +{3}/+{3}.',
    fx: { play(R, m, n) { const l = R.others(m, isTr('cn')); const t = R.rand(l.filter((x) => !x.kw.stone)) || R.rand(l); if (!t) return; R.give(t, 'stone'); R.buff(t, 3 * n, 3 * n); } } },
  { id: 'dw_thrower', name: 'Гном-камнемёт', tribe: 'cn', tier: 4, atk: 4, hp: 9, kw: ['stone'], text: 'Получив урон и выжив, бросает камень в случайного врага: урон — вся его накопленная Отдача (она не тратится).', gtext: 'Получив урон и выжив, бросает два камня в случайных врагов: урон каждого — вся его накопленная Отдача (она не тратится).',
    fx: { hurt(C, s, m) { const t = m.rec > 0 && C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, m.rec); } }, bv: (x) => 1.5 + 0.7 * x.P.tier },
  { id: 'dw_mountain', name: 'Король под горой', tribe: 'cn', tier: 5, atk: 7, hp: 9, kw: ['stone'], text: '<b>В начале боя:</b> у ваших существ с Каменной кожей уже накоплена Отдача — половина их атаки.', gtext: '<b>В начале боя:</b> у ваших существ с Каменной кожей уже накоплена Отдача, равная их атаке.',
    fx: { soc(C, s, m, n) { C.trig(m); for (const t of C.alive(s)) if (t.kw.stone) C.recoil(t, Math.ceil((t.atk * n) / 2)); } }, bv: (x) => 3.4 * x.k * (1 + x.kw('stone')) },
  { id: 'dw_runeguard', name: 'Хранитель рун', tribe: 'cn', tier: 5, atk: 5, hp: 8, kw: ['stone', 'taunt'], text: '<b>Посмертие:</b> ваши Гномы накапливают по {8} Отдачи.',
    fx: { dr(C, s, m, n) { for (const t of C.alive(s)) if (t.kw.stone) C.recoil(t, 8 * n); } }, bv: (x) => 2.6 * x.k * x.kw('stone') },
  { id: 'dw_deep', name: 'Великан глубин', tribe: 'cn', tier: 6, atk: 9, hp: 12, kw: ['stone'], text: 'Получив урон и выжив, навсегда получает +{5}/+{5}.',
    fx: { hurt(C, s, m, n) { C.perm(m, 5 * n, 5 * n); } } },
  { id: 'dw_ancestor', name: 'Каменный пращур', tribe: 'cn', tier: 6, atk: 7, hp: 11, kw: ['stone', 'taunt'], text: '<b>Посмертие:</b> ваши Гномы получают +{8}/+{8} и Каменную кожу.',
    fx: { dr(C, s, m, n) { for (const t of C.alive(s).filter(isTr('cn'))) { C.give(t, 'stone'); C.buff(t, 8 * n, 8 * n); } } } },
  { id: 'dw_lord', name: 'Хозяин горы', tribe: 'cn', tier: 7, atk: 12, hp: 16, kw: ['stone'], recKeep: 1, text: 'Отдача ваших существ не тратится: накопленное остаётся до конца боя.', gtext: 'Отдача ваших существ не тратится: накопленное остаётся до конца боя — и копится вдвое быстрее.', bv: (x) => 5 * (1 + x.kw('stone')) },
  { id: 'dw_warden', name: 'Страж Подгорья', tribe: 'cn', tier: 7, atk: 9, hp: 17, kw: ['taunt'], text: 'Пока он у вас на столе, ваш герой получает вдвое меньше урона после проигранного боя (с округлением вверх).', gtext: 'Пока он у вас на столе, ваш герой получает вчетверо меньше урона после проигранного боя (с округлением вверх).', halfHero: 1 },
);

SPELL_LIST.push(
  { id: 'sp_stonerune', name: 'Рунный камень', tr: 'cn', tier: 2, cost: 1, text: 'Выбранный Гном получает <b>Каменную кожу</b> и +1/+2.',
    tg: (P, m) => isTribe(m, 'cn'), tgWhy: 'Нужен Гном на столе', cast(R, t) { if (!t) return; R.give(t, 'stone'); R.buff(t, 1, 2); } },
  { id: 'sp_rank', name: 'Каменный строй', tr: 'cn', tier: 5, cost: 2, text: 'Ваши существа с Каменной кожей получают +3/+4.',
    can: (P) => (P.board.some((m) => m.kw.stone) ? '' : 'Нет существ с Каменной кожей'), cast(R) { for (const t of R.P.board) if (t.kw.stone) R.buff(t, 3, 4); } },
  { id: 'sp_collapse', name: 'Обвал', tr: 'cn', tier: 4, cost: 2, text: 'В этом бою ваш Гном, погибая, возвращает случайному врагу весь урон, который задержала его <b>Каменная кожа.</b>',
    can: (P) => (P.board.some((m) => isTribe(m, 'cn') && m.kw.stone) ? '' : 'Нет Гномов с Каменной кожей'), cast(R) { R.fight('fall'); } },
);
