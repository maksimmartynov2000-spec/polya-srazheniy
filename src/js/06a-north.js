// ===================== СЕВЕРЯНЕ: Последний удар (kw.last) =====================
// Погибая, бьёт того, кто его убил, своей атакой; обработчик struck — «ваше существо нанесло Последний удар».
// Убил им врага — попадает в Вальгаллу (valhalla в 10-combat): стол опустел — все из неё возвращаются с 1 здоровьем и сразу атакуют.
// Признаки: valhBuff — вернувшиеся крепче, valhAll — туда попадает каждый, кто нанёс Последний удар, last2 — его удар бьёт ещё раз, lastX — у всех ваших ещё раз, lastAll — достаётся всем, fallen, lastStand.
// valhX — Вальгалла откроется ещё раз, а вернувшиеся снова умеют бить напоследок.
BREW.no = { s: '+1 к атаке за уровень таверны', run(R, t) { R.buff(t, R.P.tier, 0); } };
// дать механику фракции t случайному своему из списка l, у кого её нет, а если она есть у всех — числа (a/h) любому из них
const giveOr = (R, l, k, a, h) => { const t = R.rand(l.filter((x) => !x.kw[k])); if (t) R.give(t, k); else if (l.length) R.buff(R.rand(l), a, h); };

CARD_LIST.push(
  { id: 'nv_viking', name: 'Юный налётчик', tribe: 'no', tier: 1, atk: 3, hp: 3, kw: ['last'], gkw: ['shield'], text: '' },
  { id: 'nv_raven', name: 'Ворон войны', tribe: 'no', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> другой случайный ваш Северянин без Последнего удара получает его, а если он есть у всех — +{2}/+{1}.',
    fx: { play(R, m, n) { giveOr(R, R.others(m, isTr('no')), 'last', 2 * n, n); } } },
  { id: 'nv_dog', name: 'Ездовой пёс', tribe: 'no', tier: 1, atk: 3, hp: 3, text: 'Когда другое ваше существо наносит Последний удар, этот пёс навсегда получает +{1} к здоровью.',
    fx: { struck(C, s, m, n) { C.perm(m, 0, n); } } },
  { id: 'nv_maid', name: 'Дева щита', tribe: 'no', tier: 2, atk: 3, hp: 6, kw: ['taunt', 'last'], gkw: ['shield'], text: '' },
  { id: 'nv_archer', name: 'Северный лучник', tribe: 'no', tier: 2, atk: 3, hp: 5, text: '<b>В начале боя:</b> наносит случайному существу противника {1} урон за каждое ваше существо с Последним ударом.',
    fx: { soc(C, s, m, n) { const k = C.alive(s).filter((x) => x.kw.last).length, t = C.rand(C.alive(1 - s)); if (k && t) C.dmg(m, t, k * n); } } },
  { id: 'nv_mourner', name: 'Плакальщица', tribe: 'no', tier: 2, atk: 3, hp: 5, text: 'Когда ваше существо наносит Последний удар, ваши существа получают +{2} к атаке до конца боя.',
    fx: { struck(C, s, m, n) { for (const x of C.alive(s)) C.buff(x, 2 * n, 0); } } },
  { id: 'nv_jarl', name: 'Северный ярл', tribe: 'no', tier: 3, atk: 4, hp: 5, kw: ['last'], text: '<b>Клич:</b> соседние Северяне получают Последний удар и +1/+1.', gtext: '<b>Клич:</b> все ваши Северяне получают Последний удар и дважды +1/+1.',
    fx: { play(R, m) { for (const t of (m.g ? R.others(m) : R.neighbors(m)).filter(isTr('no'))) { R.give(t, 'last'); R.buff(t, 1, 1); } } } },
  { id: 'nv_berserk', name: 'Берсерк', tribe: 'no', tier: 3, atk: 5, hp: 7, kw: ['last'], text: 'Получив урон и выжив, получает +{3} к атаке до конца боя.',
    fx: { hurt(C, s, m, n) { C.buff(m, 3 * n, 0); } } },
  { id: 'nv_smith', name: 'Кузнец секир', tribe: 'no', tier: 3, atk: 4, hp: 6, text: '<b>В конце хода:</b> ваши существа с Последним ударом получают +{1} к атаке.',
    fx: { eot(R, m, n) { for (const x of R.P.board) if (x.kw.last) R.buff(x, n, 0); } } },
  { id: 'nv_ship', name: 'Боевая ладья', tribe: 'no', tier: 4, atk: 4, hp: 7, kw: ['taunt'], text: '<b>Посмертие:</b> призывает двух Гребцов {3}/{2} с Последним ударом.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_rower', n > 1, 2); } } },
  { id: 'nv_bear', name: 'Белый медведь', tribe: 'no', tier: 4, atk: 5, hp: 6, kw: ['last'], last2: 1, text: 'Его Последний удар бьёт дважды.', gtext: 'Его Последний удар бьёт трижды.' },
  { id: 'nv_skald', name: 'Скальд', tribe: 'no', tier: 4, atk: 6, hp: 8, valhBuff: 5, text: 'Ваши существа возвращаются из Вальгаллы с +{5}/+{5} — даже если сам он погиб.', bv: (x) => 1.4 * x.k * Math.min(4, x.kw('last')) },
  { id: 'nv_oath', name: 'Хранительница клятв', tribe: 'no', tier: 5, atk: 4, hp: 6, lastX: 1, text: 'Последний удар ваших существ бьёт ещё раз.', gtext: 'Последний удар ваших существ бьёт ещё 2 раза.' },
  { id: 'nv_chief', name: 'Вождь клана', tribe: 'no', tier: 5, atk: 7, hp: 8, kw: ['last'], valhAll: 1, text: 'В Вальгаллу попадают все ваши существа, которые нанесли Последний удар, — даже если никого не убили.', gtext: 'В Вальгаллу попадают все ваши существа, которые нанесли Последний удар, — даже если никого не убили. Вернувшиеся оттуда получают Щит.', bv: (x) => 1.5 * Math.min(5, x.kw('last')) },
  { id: 'nv_giant', name: 'Исполин вьюги', tribe: 'no', tier: 6, atk: 6, hp: 9, kw: ['taunt', 'last'], lastAll: 1, text: 'Его Последний удар достаётся всем существам противника.', gtext: 'Его Последний удар достаётся всем существам противника — дважды.' },
  { id: 'nv_valkyrie', name: 'Валькирия', tribe: 'no', tier: 6, atk: 9, hp: 10, valhX: 1, text: 'Вальгалла открывается за бой ещё раз, а вернувшиеся из неё снова умеют наносить Последний удар.', gtext: 'Вальгалла открывается за бой ещё два раза, а вернувшиеся из неё снова умеют наносить Последний удар.', bv: (x) => 2.4 * x.k * Math.min(5, x.kw('last')) },
  { id: 'nv_queen', name: 'Королева севера', tribe: 'no', tier: 6, atk: 4, hp: 7, text: '<b>В начале боя:</b> ваши Северяне получают Последний удар, а у кого он уже есть — +{4} к атаке.',
    fx: { soc(C, s, m, n) { for (const x of C.alive(s).filter(isTr('no'))) if (x.kw.last) C.buff(x, 4 * n, 0); else C.give(x, 'last'); } } },
  { id: 'no_fallenchief', name: 'Вождь павших', tribe: 'no', tier: 7, atk: 12, hp: 14, text: 'Каждый раз, когда ваше существо погибает в бою, оно навсегда получает +{2}/+{2} (прибавка — после боя).', fallen: 2 },
  { id: 'no_last', name: 'Последний берсерк', tribe: 'no', tier: 7, atk: 12, hp: 13, text: 'Когда он остаётся у вас один на столе, получает +{8}/+{8} и Ярость (раз за бой).', lastStand: 8 },
  { id: 'tk_shade', name: 'Тень', tribe: 'no', tier: 1, atk: 1, hp: 1, token: true, text: '' },
  { id: 'tk_rower', name: 'Гребец', tribe: 'no', tier: 1, atk: 3, hp: 2, kw: ['last'], token: true, text: '' },
);

SPELL_LIST.push(
  { id: 'sp_rune', name: 'Руна мести', tr: 'no', tier: 2, cost: 1, text: 'Выбранный Северянин получает <b>Последний удар</b> и +2/+1.',
    tg: (P, m) => isTribe(m, 'no'), tgWhy: 'Нужен Северянин на столе', cast(R, t) { if (!t.kw.last) R.give(t, 'last'); R.buff(t, 2, 1); } },
  { id: 'sp_valhalla', name: 'Рог ярла', tr: 'no', tier: 4, cost: 3, text: 'Ваши существа с <b>Последним ударом</b> получают +2/+2.',
    can: (P) => (P.board.some((m) => m.kw.last) ? '' : 'Нет существ с Последним ударом'), cast(R) { for (const t of R.P.board) if (t.kw.last) R.buff(t, 2, 2); } },
  // R.fight(k) — «в этом бою»: действует один бой (P.nf), повтор заклинания — ещё раз столько же
  { id: 'sp_wake', name: 'Тризна', tr: 'no', tier: 4, cost: 2, text: 'В этом бою ваши существа возвращаются из <b>Вальгаллы</b> со здоровьем, равным их атаке.',
    can: (P) => (P.board.some((m) => m.kw.last) ? '' : 'Нет существ с Последним ударом'), cast(R) { R.fight('valh'); } },
);
