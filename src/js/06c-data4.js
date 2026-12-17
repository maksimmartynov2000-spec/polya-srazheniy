// ===================== ДАННЫЕ (17.12.2026, правила версии 7): новые свойства, Индия, Полинезия, вторые силы героев =====================
// Мотивы — из мифов (общественное достояние); имена, тексты и рисунки — наши.
// Новые свойства боя: Шипы, Расщепление, Скрытность, Регенерация; лечение («восстанавливает здоровье» — не выше,
// чем было в начале боя вместе с усилениями). Новые срабатывания: в бою healed (ваше существо восстановило здоровье;
// extra — оно), afterAtt (после своей атаки, если выжило); в таверне morph (ваше существо перевоплотилось; extra — оно).
// Индия — Перевоплощение (R.morph), Полинезия — Прилив (tideOf: 1, 2, 3, 2, 1… по ходам, у всех одинаковый).

Object.assign(KW, {
  thorns: { name: 'Шипы', text: 'Кто атакует это существо, сам получает 2 урона за каждый уровень вашей таверны.' },
  split: { name: 'Расщепление', text: 'Погибнув, распадается на две копии с половиной атаки и здоровья (без свойств и эффектов).' },
  stealth: { name: 'Скрытность', text: 'Это существо нельзя атаковать, пока оно само не атакует.' },
  regen: { name: 'Регенерация', text: 'Выжив в схватке, восстанавливает 2 здоровья за каждый уровень вашей таверны.' },
});
KW_IDS.push('thorns', 'split', 'stealth', 'regen');

Object.assign(TRIBES, {
  in: { name: 'Индия', of: 'Индии', hint: 'Перевоплощение: существа превращаются в более сильных' },
  po: { name: 'Полинезия', of: 'Полинезии', hint: 'Прилив: сила растёт и спадает по ходам' },
});
TRIBE_IDS.push('in', 'po');

TERMS.push(
  ['Перевоплощение', 'В начале хода существо превращается в случайное существо Индии на уровень выше. Усиления, свойства от других карт и реликвии остаются.', 'перевоплощ'],
  ['Прилив', 'Вода в партии поднимается и спадает: 1, 2, 3, 2, 1, 2, 3… — каждый ход на ступень, у всех одинаково. «Поднимается» — сейчас выше, чем в прошлом ходу, «спадает» — ниже. Сейчас — рядом с номером хода.', 'прилив'],
  ['Восстанавливает здоровье', 'Здоровье растёт, но не выше, чем было в начале боя вместе со всеми усилениями.', 'восстанав'],
);

// Прилив хода: 1, 2, 3, 2, 1, 2, 3, 2… и куда он идёт (+1 поднимается, −1 спадает, 0 — первый ход)
const TIDE = [1, 2, 3, 2];
const tideAt = (round) => TIDE[(Math.max(1, round) - 1) % 4];
const tideOf = (G) => tideAt(G.round);
const tideDir = (G) => (G.round <= 1 ? 0 : Math.sign(tideAt(G.round) - tideAt(G.round - 1)));
const morphy = (x) => !!CARD[x.id].morph;
// Посмертие от второй силы Идзанами (правила версии 7)
EXTRA_DR.hito2 = { text: 'призывает два Огонька 1/1', run: (C, s, m) => C.summonFor(s, m, 'tk_hito', 0, 2) };

CARD_LIST.push(
  // ---------- ИНДИЯ: Перевоплощение ----------
  { id: 'in_matsya', name: 'Рыба потопа', tribe: 'in', tier: 1, atk: 2, hp: 2, morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_vanara', name: 'Обезьяна-воин', tribe: 'in', tier: 1, atk: 2, hp: 3, text: 'После того как ваше существо перевоплотилось, получает +{1}/+{1}.',
    fx: { morph(R, m, n) { R.buff(m, n, n); } } },
  { id: 'in_apsara', name: 'Небесная танцовщица', tribe: 'in', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> ваше существо Индии слева перевоплощается.',
    fx: { play(R, m) { const l = R.left(m); if (l && CARD[l.id].tribe === 'in') R.morph(l); } } },
  { id: 'in_kurma', name: 'Черепаха-опора', tribe: 'in', tier: 2, atk: 2, hp: 5, kw: ['taunt'], morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_yaksha', name: 'Хранитель кладов', tribe: 'in', tier: 2, atk: 2, hp: 3, text: 'После того как ваше существо перевоплотилось, вы получаете 1 золотой. Не больше 2 раз за ход.',
    gtext3: 'После того как ваше существо перевоплотилось, вы получаете 1 золотой. <i>Золотое: срабатывает ещё раз — до 4 золотых за ход.</i>',
    fx: { morph(R, m) { const r = R.G.round; if (m.ykr !== r) { m.ykr = r; m.yk = 0; } if (m.yk >= (m.g ? 4 : 2)) return; m.yk++; R.gold(1); } } },
  { id: 'in_rakshasa', name: 'Демон-оборотень', tribe: 'in', tier: 2, atk: 3, hp: 3, text: '<b>В конце хода:</b> получает +{2}/+{2} за каждое перевоплощение ваших существ в этом ходу.',
    fx: { eot(R, m, n) { const k = R.P.morphs || 0; if (k) R.buff(m, 2 * k * n, 2 * k * n); } } },
  { id: 'in_narasimha', name: 'Человек-лев', tribe: 'in', tier: 3, atk: 4, hp: 4, morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_airavata', name: 'Небесный слон', tribe: 'in', tier: 3, atk: 3, hp: 6, kw: ['taunt'], text: 'После того как ваше существо перевоплотилось, оно получает +{3}/+{3}.',
    fx: { morph(R, m, n, t) { if (t !== m) R.buff(t, 3 * n, 3 * n); } } },
  { id: 'in_yogi', name: 'Отшельник-йог', tribe: 'in', tier: 3, atk: 3, hp: 4, text: '<b>В начале хода:</b> другое случайное ваше существо с Перевоплощением перевоплощается.',
    fx: { sot(R, m) { const t = R.rand(R.others(m, morphy)); if (t) R.morph(t); } } },
  { id: 'in_vamana', name: 'Карлик-великан', tribe: 'in', tier: 4, atk: 2, hp: 6, text: '<b>Клич:</b> получает +{1}/+{1} за каждое перевоплощение ваших существ за партию.',
    fx: { play(R, m, n) { const k = R.P.morphAll || 0; if (k) R.buff(m, k * n, k * n); } } },
  { id: 'in_parashu', name: 'Воин с секирой', tribe: 'in', tier: 4, atk: 6, hp: 5, morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_garuda', name: 'Царь птиц', tribe: 'in', tier: 5, atk: 5, hp: 6, text: 'После того как ваше существо перевоплотилось, ваши существа Индии получают +{1}/+{1}.',
    fx: { morph(R, m, n) { for (const t of R.P.board) if (CARD[t.id].tribe === 'in') R.buff(t, n, n); } } },
  { id: 'in_rama', name: 'Царевич-лучник', tribe: 'in', tier: 5, atk: 6, hp: 6, text: '<b>В начале хода:</b> другие ваши существа с Перевоплощением перевоплощаются.',
    fx: { sot(R, m) { for (const t of R.others(m, morphy)) R.morph(t); } } },
  { id: 'in_shesha', name: 'Тысячеглавый змей', tribe: 'in', tier: 6, atk: 7, hp: 9, kw: ['taunt'], text: '<b>В конце хода:</b> ваши существа Индии получают +{1}/+{1} за каждое перевоплощение ваших существ в этом ходу.',
    fx: { eot(R, m, n) { const k = R.P.morphs || 0; if (k) for (const t of R.P.board) if (CARD[t.id].tribe === 'in') R.buff(t, k * n, k * n); } } },
  { id: 'in_kalki', name: 'Белый конь судьбы', tribe: 'in', tier: 6, atk: 8, hp: 8, text: '<b>Клич:</b> ваши существа с Перевоплощением перевоплощаются.',
    fx: { play(R, m) { for (const t of R.others(m, morphy)) R.morph(t); } } },

  // ---------- ПОЛИНЕЗИЯ: Прилив ----------
  { id: 'po_crab', name: 'Береговой краб', tribe: 'po', tier: 1, atk: 1, hp: 3, kw: ['taunt'], text: '<b>В начале боя:</b> получает +{1} к здоровью за каждый уровень Прилива.',
    fx: { soc(C, s, m, n) { C.trig(m); C.buff(m, 0, n * C.tide(s)); } } },
  { id: 'po_menehune', name: 'Лесной человечек', tribe: 'po', tier: 1, atk: 2, hp: 2, text: '<b>В конце хода:</b> если Прилив спадает, получает +{1}/+{1}.',
    fx: { eot(R, m, n) { if (R.tideDir < 0) R.buff(m, n, n); } } },
  { id: 'po_mako', name: 'Акулёнок', tribe: 'po', tier: 1, atk: 2, hp: 1, text: '<b>В начале боя:</b> получает +{1} к атаке за каждый уровень Прилива.',
    fx: { soc(C, s, m, n) { C.trig(m); C.buff(m, n * C.tide(s), 0); } } },
  { id: 'po_honu', name: 'Морская черепаха', tribe: 'po', tier: 2, atk: 1, hp: 4, text: '<b>В конце хода:</b> получает +{1} к здоровью за каждый уровень Прилива.',
    fx: { eot(R, m, n) { R.buff(m, 0, n * R.tide); } } },
  { id: 'po_hee', name: 'Осьминог-хитрец', tribe: 'po', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> другое случайное ваше существо получает +{1}/+{1} за каждый уровень Прилива.',
    fx: { play(R, m, n) { const t = R.rand(R.others(m)); if (t) R.buff(t, n * R.tide, n * R.tide); } } },
  { id: 'po_iwa', name: 'Птица-фрегат', tribe: 'po', tier: 2, atk: 3, hp: 2, text: '<b>В начале хода:</b> если Прилив поднимается, вы получаете 1 золотой.',
    gtext3: '<b>В начале хода:</b> если Прилив поднимается, вы получаете 2 золотых.',
    fx: { sot(R) { if (R.tideDir > 0) R.gold(1); } } },
  { id: 'po_taniwha', name: 'Водяной змей', tribe: 'po', tier: 3, atk: 3, hp: 4, text: '<b>В начале боя:</b> наносит случайному существу противника {2} урона за каждый уровень Прилива.',
    fx: { soc(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 2 * n * C.tide(s)); } } },
  { id: 'po_waka', name: 'Боевая лодка', tribe: 'po', tier: 3, atk: 2, hp: 5, kw: ['taunt'], text: '<b>В конце хода:</b> если Прилив поднимается, другие ваши существа Полинезии получают +{1}/+{1}.',
    fx: { eot(R, m, n) { if (R.tideDir > 0) for (const t of R.others(m, isTr('po'))) R.buff(t, n, n); } } },
  { id: 'po_moo', name: 'Ящер-хранитель', tribe: 'po', tier: 3, atk: 3, hp: 5, kw: ['regen'], text: '<b>В конце хода:</b> если Прилив спадает, получает +{1}/+{1}.',
    fx: { eot(R, m, n) { if (R.tideDir < 0) R.buff(m, n, n); } } },
  { id: 'po_hina', name: 'Лунная дева', tribe: 'po', tier: 4, atk: 3, hp: 6, text: '<b>В конце хода:</b> если Прилив спадает, ваши существа Полинезии получают +{1}/+{1}.',
    fx: { eot(R, m, n) { if (R.tideDir < 0) for (const t of R.P.board) if (CARD[t.id].tribe === 'po') R.buff(t, n, n); } } },
  { id: 'po_mano', name: 'Акула-покровитель', tribe: 'po', tier: 4, atk: 4, hp: 6, text: '<b>В начале боя:</b> получает +{2} к атаке за каждый уровень Прилива.',
    fx: { soc(C, s, m, n) { C.trig(m); C.buff(m, 2 * n * C.tide(s), 0); } } },
  { id: 'po_tiki', name: 'Каменный идол', tribe: 'po', tier: 5, atk: 4, hp: 8, kw: ['taunt'], text: '<b>В начале боя:</b> ваши существа получают +{1}/+{1} за каждый уровень Прилива.',
    fx: { soc(C, s, m, n) { C.trig(m); const k = n * C.tide(s); for (const t of C.alive(s)) C.buff(t, k, k); } } },
  { id: 'po_volcano', name: 'Дух вулкана', tribe: 'po', tier: 5, atk: 6, hp: 6, text: '<b>В начале боя:</b> наносит всем существам противника {2} урона при Приливе 1, {1} — при 2 и 3.',
    fx: { soc(C, s, m, n) { C.trig(m); C.zapAll(m, 1 - s, n * (C.tide(s) === 1 ? 2 : 1)); } } },
  { id: 'po_kanaloa', name: 'Владыка глубин', tribe: 'po', tier: 6, atk: 7, hp: 8, text: '<b>В начале боя:</b> ваши существа Полинезии получают +{2}/+{2} за каждый уровень Прилива.',
    fx: { soc(C, s, m, n) { C.trig(m); const k = 2 * n * C.tide(s); for (const t of C.alive(s)) if (CARD[t.id].tribe === 'po') C.buff(t, k, k); } } },
  { id: 'po_whale', name: 'Кит-прародитель', tribe: 'po', tier: 6, atk: 6, hp: 10, kw: ['taunt'], text: '<b>Посмертие:</b> призывает Волну {3}/{3} за каждый уровень Прилива.',
    fx: { dr(C, s, m, n) { const k = C.tide(s); for (const t of C.summonFor(s, m, 'tk_wave', n > 1)) if (k > 1) C.buff(t, 3 * (k - 1) * n, 3 * (k - 1) * n); } } },

  // ---------- новые существа прежних мифологий: новые свойства и лечение ----------
  { id: 'gr_spartan', name: 'Спартанский страж', tribe: 'gr', tier: 1, atk: 2, hp: 2, kw: ['thorns'], text: '' },
  { id: 'gr_asclepius', name: 'Целитель со змеёй', tribe: 'gr', tier: 4, atk: 4, hp: 5, text: '<b>В начале боя:</b> два случайных ваших существа без Регенерации получают Регенерацию.',
    fx: { soc(C, s, m, n) { for (let i = 0; i < 2 * n; i++) { const t = C.rand(C.alive(s).filter((x) => !x.kw.regen)); if (t) { if (!i) C.trig(m); C.give(t, 'regen'); } } } } },
  { id: 'no_frost', name: 'Морозный великан', tribe: 'no', tier: 3, atk: 4, hp: 4, kw: ['split'], text: '' },
  { id: 'no_eir', name: 'Дева-целительница', tribe: 'no', tier: 2, atk: 2, hp: 4, text: '<b>Посмертие:</b> ваши существа восстанавливают всё здоровье.',
    fx: { dr(C, s) { for (const t of C.alive(s)) C.heal(t, 9999); } } },
  { id: 'eg_scorpion', name: 'Скорпион пустыни', tribe: 'eg', tier: 3, atk: 2, hp: 3, kw: ['poison', 'stealth'], text: '' },
  { id: 'eg_physician', name: 'Жрица-врачевательница', tribe: 'eg', tier: 4, atk: 4, hp: 6, text: 'После своей атаки ваши существа восстанавливают {2} здоровья.',
    fx: { afterAtt(C, s, m, n) { for (const t of C.alive(s)) C.heal(t, 2 * n); } } },
  { id: 'sl_znakharka', name: 'Знахарка', tribe: 'sl', tier: 3, atk: 2, hp: 5, text: '<b>В начале боя:</b> соседние существа получают Регенерацию.',
    fx: { soc(C, s, m) { const nb = C.near(m).filter((x) => !x.kw.regen); if (nb.length) { C.trig(m); for (const t of nb) C.give(t, 'regen'); } } } },
  { id: 'sl_volkh', name: 'Волхв-оборотень', tribe: 'sl', tier: 4, atk: 3, hp: 4, kw: ['stealth'], text: '<b>В конце хода:</b> получает +{1}/+{1}.',
    fx: { eot(R, m, n) { R.buff(m, n, n); } } },
  { id: 'jp_kamaitachi', name: 'Ласка-серп', tribe: 'jp', tier: 2, atk: 3, hp: 2, kw: ['stealth'], text: 'После того как вы призвали существо, получает +{1}/+{1}.',
    fx: { sumR(R, m, n, t) { if (t !== m) R.buff(m, n, n); }, sum(C, s, m, n, t) { if (t !== m && live(m)) C.buff(m, n, n); } } },
  { id: 'jp_tsuchigumo', name: 'Земляной паук', tribe: 'jp', tier: 4, atk: 5, hp: 6, kw: ['split'], text: '' },
  { id: 'az_ocelot', name: 'Оцелот-лазутчик', tribe: 'az', tier: 2, atk: 2, hp: 2, kw: ['stealth'], text: '<b>Жертва:</b> случайное ваше существо без Скрытности получает Скрытность.',
    fx: { gone(R, m, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.others(m, (x) => !x.kw.stealth)); if (t) R.give(t, 'stealth'); } } } },
  { id: 'az_xipe', name: 'Жрец обновления', tribe: 'az', tier: 4, atk: 4, hp: 4, kw: ['regen'], text: 'После вашей жертвы получает +{1}/+{1}.',
    fx: { sacr(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_bramble', name: 'Терновый дух', tribe: 'ce', tier: 2, atk: 2, hp: 4, kw: ['thorns'], text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_sidhe', name: 'Народ холмов', tribe: 'ce', tier: 3, atk: 3, hp: 4, kw: ['stealth'], text: 'После того как вы применили заклинание, получает +{2} к атаке.',
    fx: { cast(R, m, n) { R.buff(m, 2 * n, 0); } } },
  { id: 'cn_claygd', name: 'Глиняный страж', tribe: 'cn', tier: 2, atk: 2, hp: 4, kw: ['split'], text: '<b>Клич:</b> получает Нефрит.',
    fx: { play(R, m, n) { R.jade(m, n); } } },
  { id: 'cn_crane', name: 'Журавль бессмертия', tribe: 'cn', tier: 3, atk: 3, hp: 4, kw: ['regen'], text: '<b>Клич:</b> даёт Нефрит другому случайному вашему существу.',
    fx: { play(R, m, n) { const t = R.rand(R.others(m)); if (t) R.jade(t, n); } } },
  { id: 'me_scorpman', name: 'Скорпион-лучник', tribe: 'me', tier: 2, atk: 2, hp: 4, kw: ['thorns'], text: 'После того как вы купили существо, получает +{1} к здоровью.',
    fx: { bought(R, m, n) { R.buff(m, 0, n); } } },
  { id: 'me_lamassu', name: 'Ламассу у врат', tribe: 'me', tier: 4, atk: 4, hp: 6, kw: ['taunt', 'thorns'], text: '<b>Клич:</b> существа в витрине навсегда получают +{1}/+{1}.',
    fx: { play(R, m, n) { R.shopBuff(n, n); } } },
  { id: 'pe_peri', name: 'Пери', tribe: 'pe', tier: 2, atk: 3, hp: 2, kw: ['stealth'], text: 'После того как другое ваше существо что-то поглотило, получает +{2} к атаке.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(m, 2 * n, 0); } } },
  { id: 'pe_manydiv', name: 'Многоликий дэв', tribe: 'pe', tier: 4, atk: 4, hp: 4, kw: ['split'], text: '<b>Клич:</b> поглощает случайное существо из витрины.',
    fx: { play(R, m) { R.consume(m); } } },

  // ---------- новые нейтральные ----------
  { id: 'ne_bog', name: 'Болотный ком', tribe: 'ne', tier: 2, atk: 3, hp: 2, kw: ['split'], text: '' },
  { id: 'ne_thief', name: 'Ночной вор', tribe: 'ne', tier: 3, atk: 3, hp: 3, kw: ['stealth'], text: '<b>Клич:</b> другое случайное ваше существо без Скрытности получает Скрытность.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.others(m, (x) => !x.kw.stealth)); if (t) R.give(t, 'stealth'); } } } },
  { id: 'ne_spring', name: 'Дух источника', tribe: 'ne', tier: 4, atk: 3, hp: 5, text: 'Когда ваше существо в бою восстанавливает здоровье, оно получает +{1}/+{1}.',
    fx: { healed(C, s, m, n, t) { if (live(t)) C.buff(t, n, n); } } },
  { id: 'ne_briar', name: 'Терновый исполин', tribe: 'ne', tier: 5, atk: 4, hp: 8, kw: ['taunt', 'thorns'], text: '<b>В начале боя:</b> ваши существа с Провокацией получают Шипы.',
    fx: { soc(C, s, m) { const l = C.alive(s).filter((x) => x.kw.taunt && !x.kw.thorns); if (l.length) { C.trig(m); for (const t of l) C.give(t, 'thorns'); } } } },

  // ---------- призванные ----------
  { id: 'tk_wave', name: 'Волна', tribe: 'po', tier: 1, atk: 3, hp: 3, token: true, text: '' },
);

// ---------- новые герои ----------
HERO_LIST.push(
  { id: 'vishnu', name: 'Вишну', title: 'хранитель мира', tribe: 'in', needs: 'in', armor: 8,
    power: { name: 'Аватара', cost: 1, text: 'Случайное ваше существо Индии ниже 6-го уровня перевоплощается.' },
    power2: { name: 'Сансара', cost: null, text: 'После того как ваше существо перевоплотилось, оно получает +2/+2.' } },
  { id: 'durga', name: 'Дурга', title: 'непобедимая', tribe: 'in', armor: 8,
    power: { name: 'Трезубец', cost: 1, text: 'Случайное ваше существо без Шипов получает Шипы.' },
    power2: { name: 'Лев-спутник', cost: null, text: 'В начале боя ваше существо с наименьшим здоровьем получает +2/+2 и Скрытность.' } },
  { id: 'maui', name: 'Мауи', title: 'ловец солнца', tribe: 'po', armor: 8,
    power: { name: 'Чудесный крючок', cost: 1, text: 'Существо из витрины с наибольшей атакой попадает в вашу руку.' },
    power2: { name: 'Попутный ветер', cost: null, text: 'В начале хода вы получаете 1 золотой, если выиграли прошлый бой.' } },
  { id: 'pele', name: 'Пеле', title: 'богиня вулканов', tribe: 'po', armor: 8,
    power: { name: 'Извержение', cost: null, text: 'В начале боя наносит 2 урона двум случайным существам противника.' },
    power2: { name: 'Новая земля', cost: 2, text: 'Ваше существо с наименьшей атакой получает +2/+3.' } },
);

// ---------- вторые силы героев (правила версии 7: в начале партии выбирают одну из двух) ----------
// ключ силы: id героя (первая) или id + '2' (вторая) — по нему движок и бой узнают, что делать (pkey в 20-game)
const POWER2 = {
  hercules: { name: 'Палица', cost: 1, text: 'Ваше существо с наибольшей атакой получает +2/+1.' },
  athena: { name: 'Щит Афины', cost: null, text: 'В начале боя ваше крайнее левое существо получает Эгиду.' },
  odin: { name: 'Колодец мудрости', cost: 3, text: 'Раскопки: существо уровнем выше вашей таверны (на 6-м — 6-го).' },
  thor: { name: 'Молот', cost: null, text: 'В начале боя ваше существо с наибольшей атакой получает Ярость и +2/+2.' },
  hel: { name: 'Ледяное дыхание', cost: null, text: 'Когда в бою погибает ваше существо, случайное ваше существо получает +1 к атаке.' },
  ra: { name: 'Полуденный жар', cost: null, text: 'В начале боя существа противника теряют 1 атаки (не меньше 1).' },
  anubis: { name: 'Мумия', cost: 2, text: 'Ваше существо с наибольшей атакой без Возрождения получает Возрождение.' },
  isis: { name: 'Целебные крылья', cost: null, text: 'В начале боя ваше крайнее левое существо получает Регенерацию.' },
  babayaga: { name: 'Сонное зелье', cost: null, text: 'В начале боя случайное существо противника теряет половину атаки.' },
  veles: { name: 'Звериный бог', cost: null, text: 'В конце нечётного хода (1-го, 3-го, 5-го…) ваше существо с наименьшей атакой получает +1/+1.' },
  amaterasu: { name: 'Зеркало солнца', cost: null, text: 'Когда вы призываете существо (в таверне или в бою), оно получает +2/+2.' },
  susanoo: { name: 'Меч бури', cost: 2, text: 'Ваше крайнее левое существо получает +3/+2.' },
  izanami: { name: 'Врата Ёми', cost: 1, text: 'Случайное ваше существо получает «Посмертие: призывает два Огонька 1/1».' },
  tonatiuh: { name: 'Солнечное сердце', cost: 2, text: 'Ваше крайнее правое существо получает +2/+2.' },
  tlaloc: { name: 'Живительный дождь', cost: null, text: 'В начале хода случайное ваше существо получает +0/+2.' },
  xochiquetzal: { name: 'Цветочный венок', cost: 1, text: 'Случайное ваше существо получает +1/+1.' },
  hermes: { name: 'Торговый путь', cost: null, text: 'В чётные ходы (2-й, 4-й, 6-й…) первое существо, которое вы покупаете, стоит на 1 золотой меньше.' },
  freya: { name: 'Валькирии', cost: null, text: 'Когда в бою погибают первые два ваших существа, каждый раз случайное ваше существо без Эгиды получает Эгиду.' },
  thoth: { name: 'Лунный календарь', cost: null, text: 'Каждый пятый ход (5-й, 10-й, 15-й…) — Раскопки: существо уровня вашей таверны.' },
  sadko: { name: 'Песня морскому царю', cost: 2, text: 'Раскопки: существо уровнем ниже вашей таверны (на 1-м уровне — 1-го).' },
  morrigan: { name: 'Вороньё', cost: null, text: 'Когда в бою погибает ваше существо, наносит 1 урон случайному существу противника.' },
  dagda: { name: 'Арфа времён', cost: 3, text: 'Применяет случайное заклинание таверны вашего уровня или ниже.' },
  nuwa: { name: 'Пять камней', cost: null, text: 'Каждый третий ход (3-й, 6-й, 9-й…) ваш Нефрит навсегда даёт на +1/+1 больше.' },
  jadeemperor: { name: 'Небесное войско', cost: 3, text: 'Ваши существа Китая получают Нефрит.' },
  gilgamesh: { name: 'Поиск бессмертия', cost: 1, text: 'Существо в витрине с наибольшей атакой получает +4/+4.' },
  enki: { name: 'Воды бездны', cost: 1, text: 'Существа в витрине навсегда получают +0/+1.' },
  rostam: { name: 'Верный конь', cost: null, text: 'В начале боя ваше крайнее левое существо получает +3/+3.' },
  scheherazade: { name: 'Сказка на ночь', cost: null, text: 'В конце хода случайное существо в вашей руке получает +3/+3.' },
};
for (const h of HERO_LIST) if (!h.power2 && POWER2[h.id]) h.power2 = POWER2[h.id];
