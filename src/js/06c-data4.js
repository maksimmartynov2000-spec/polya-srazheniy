// ===================== ДАННЫЕ (17.12.2026, правила версии 7): новые свойства, Оборотни, Пираты, вторые силы героев =====================
// Мотивы — из мифов (общественное достояние); имена, тексты и рисунки — наши.
// Новые свойства боя: Шипы, Расщепление, Скрытность, Регенерация; лечение («восстанавливает здоровье» — не выше,
// чем было в начале боя вместе с усилениями). Новые срабатывания: в бою healed (ваше существо восстановило здоровье;
// extra — оно), afterAtt (после своей атаки, если выжило); в таверне morph (ваше существо перевоплотилось; extra — оно).
// Оборотни — Перевоплощение (R.morph), Пираты — Прилив (до правил версии 10 — tideOf: 1, 2, 3, 2, 1… по ходам, у всех одинаковый;
// с версии 10 — у каждого свой, 0–5: tideFor, tideMove, R.tideUp, R.ebb).

Object.assign(KW, {
  thorns: { name: 'Шипы', text: 'Кто атакует это существо, сам получает 2 урона за каждый уровень вашей таверны.' },
  split: { name: 'Расщепление', text: 'Погибнув, распадается на две копии с половиной атаки и здоровья (без свойств и эффектов).' },
  stealth: { name: 'Скрытность', text: 'Это существо нельзя атаковать, пока оно само не атакует (если скрыты все — можно).' },
  regen: { name: 'Регенерация', text: 'Выжив в схватке, восстанавливает 2 здоровья за каждый уровень вашей таверны.' },
});
KW_IDS.push('thorns', 'split', 'stealth', 'regen');

Object.assign(TRIBES, {
  in: { name: 'Оборотни', of: 'Оборотней', hint: 'Охота: растут, убивая врагов, и копят Добычу' },
  po: { name: 'Пираты', of: 'Пиратов', hint: 'Прилив: держите его высоким ради силы в бою или тратьте Отливом' },
});
TRIBE_IDS.push('in', 'po');

TERMS.push(
  ['Перевоплощение', 'В начале хода существо превращается в случайное существо Оборотней на уровень выше. Усиления, свойства от других карт и реликвии остаются.', 'перевоплощ'],
  ['Прилив', 'У каждого игрока свой Прилив — от 0 до 5 (с Владыкой пучины — до 8), в начале партии 1. Сам по ходам не меняется: его поднимают карты Пиратов («ваш Прилив +1»), а карты с Отливом тратят. Многие Пираты в бою тем сильнее, чем выше Прилив. Ваш Прилив — над витриной. (В партиях, начатых до 19.12.2026, Прилив общий: 1, 2, 3, 2, 1… по ходам.)', 'прилив'],
  ['Отлив', '«Отлив 2» — ваш Прилив опускается на 2, и срабатывает то, что написано дальше. Если Прилива меньше 2, ничего не происходит. Когда Прилив спадает, срабатывают «Когда ваш Прилив спадает…».', 'отлив'],
  ['Восстанавливает здоровье', 'Здоровье растёт, но не выше, чем было в начале боя вместе со всеми усилениями.', 'восстанав'],
);

// Прилив хода: 1, 2, 3, 2, 1, 2, 3, 2… и куда он идёт (+1 поднимается, −1 спадает, 0 — первый ход)
const TIDE = [1, 2, 3, 2];
const tideAt = (round) => TIDE[(Math.max(1, round) - 1) % 4];
const tideOf = (G) => tideAt(G.round);
const tideDir = (G) => (G.round <= 1 ? 0 : Math.sign(tideAt(G.round) - tideAt(G.round - 1)));
// правила версии 10: Прилив у каждого свой — 0…TIDE_MAX, сам не меняется; поднимают и опускают (Отлив) карты Пиратов
const TIDE_MAX = 5, TIDE_START = 1;
function tideFor(G, P) { return v10(G) ? (P && P.tide) || 0 : tideOf(G); }
// предел Прилива игрока: 5, с Владыкой пучины (7-й уровень, правила версии 12) — 8
function tideMax(G, P) { return P && P.board && P.board.some((m) => CARD[m.id] && CARD[m.id].tideTo) ? Math.max(...P.board.map((m) => (CARD[m.id] && CARD[m.id].tideTo) || TIDE_MAX)) : TIDE_MAX; }
// поднять (d > 0) или опустить (d < 0) Прилив игрока; потом «Когда ваш Прилив поднимается / спадает» (обработчик tide, d — на сколько)
function tideMove(G, P, d, src) {
  if (!v10(G) || !P || !d) return 0;
  const t0 = P.tide || 0, t1 = Math.max(0, Math.min(Math.max(t0, tideMax(G, P)), t0 + d));
  if (t1 === t0) return 0;
  P.tide = t1;
  fxLog(P, { s: src == null ? null : src, k: 'tide', n: t1 - t0, v: t1 });
  for (const x of P.board.slice()) if (P.board.includes(x)) runFx(G, P, x, 'tide', t1 - t0);
  // правила версии 11: Дар «Буря», задача «Большая вода»
  perkFx(G, P, 'tide', t1 - t0);
  questEv(G, P, 'tide', t1);
  return t1 - t0;
}
const morphy = (x) => !!CARD[x.id].morph;
// Посмертие от второй силы Идзанами (правила версии 7)
EXTRA_DR.hito2 = { text: 'призывает два Скелета 1/1', run: (C, s, m) => C.summonFor(s, m, 'tk_hito', 0, 2) };

CARD_LIST.push(
  // ---------- ОБОРОТНИ: Перевоплощение ----------
  { id: 'in_matsya', name: 'Крысолюд', tribe: 'in', tier: 1, atk: 2, hp: 2, morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_vanara', name: 'Лунный щенок', tribe: 'in', tier: 1, atk: 2, hp: 3, text: 'После того как ваше существо перевоплотилось, получает +{1}/+{1}.',
    fx: { morph(R, m, n) { R.buff(m, n, n); } } },
  { id: 'in_apsara', name: 'Лунная жрица', tribe: 'in', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> ваше существо Оборотней слева перевоплощается.',
    fx: { play(R, m) { const l = R.left(m); if (l && CARD[l.id].tribe === 'in') R.morph(l); } } },
  { id: 'in_kurma', name: 'Медведь-оборотень', tribe: 'in', tier: 2, atk: 2, hp: 5, kw: ['taunt'], morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_yaksha', name: 'Скупщик шкур', tribe: 'in', tier: 2, atk: 2, hp: 3, text: 'После того как ваше существо перевоплотилось, вы получаете 1 золотой. Не больше 2 раз за ход.',
    gtext3: 'После того как ваше существо перевоплотилось, вы получаете 1 золотой. <i>Золотое: срабатывает ещё раз — до 4 золотых за ход.</i>',
    fx: { morph(R, m) { const r = R.G.round; if (m.ykr !== r) { m.ykr = r; m.yk = 0; } if (m.yk >= (m.g ? 4 : 2)) return; m.yk++; R.gold(1); } } },
  { id: 'in_rakshasa', name: 'Вервольф', tribe: 'in', tier: 2, atk: 3, hp: 3, text: '<b>В конце хода:</b> получает +{2}/+{2} за каждое перевоплощение ваших существ в этом ходу.',
    fx: { eot(R, m, n) { const k = R.P.morphs || 0; if (k) R.buff(m, 2 * k * n, 2 * k * n); } } },
  { id: 'in_narasimha', name: 'Вепрь-оборотень', tribe: 'in', tier: 3, atk: 4, hp: 4, morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_airavata', name: 'Старый вожак', tribe: 'in', tier: 3, atk: 3, hp: 6, kw: ['taunt'], text: 'После того как ваше существо перевоплотилось, оно получает +{3}/+{3}.',
    fx: { morph(R, m, n, t) { if (t !== m) R.buff(t, 3 * n, 3 * n); } } },
  { id: 'in_yogi', name: 'Проклятый отшельник', tribe: 'in', tier: 3, atk: 3, hp: 4, text: '<b>В начале хода:</b> другое случайное ваше существо с Перевоплощением перевоплощается.',
    fx: { sot(R, m) { const t = R.rand(R.others(m, morphy)); if (t) R.morph(t); } } },
  { id: 'in_vamana', name: 'Матёрый оборотень', tribe: 'in', tier: 4, atk: 2, hp: 6, text: '<b>Клич:</b> получает +{1}/+{1} за каждое перевоплощение ваших существ за партию.',
    fx: { play(R, m, n) { const k = R.P.morphAll || 0; if (k) R.buff(m, k * n, k * n); } } },
  { id: 'in_parashu', name: 'Рысь-оборотень', tribe: 'in', tier: 4, atk: 6, hp: 6, morph: true, text: '<b>Перевоплощение.</b>',
    fx: { sot(R, m) { R.morph(m); } } },
  { id: 'in_garuda', name: 'Ночной охотник', tribe: 'in', tier: 5, atk: 5, hp: 6, text: 'После того как ваше существо перевоплотилось, ваши существа Оборотней получают +{1}/+{1}.',
    fx: { morph(R, m, n) { for (const t of R.P.board) if (CARD[t.id].tribe === 'in') R.buff(t, n, n); } } },
  { id: 'in_rama', name: 'Лунный волхв', tribe: 'in', tier: 5, atk: 6, hp: 6, text: '<b>В начале хода:</b> другие ваши существа с Перевоплощением перевоплощаются.',
    fx: { sot(R, m) { for (const t of R.others(m, morphy)) R.morph(t); } } },
  { id: 'in_shesha', name: 'Отец стаи', tribe: 'in', tier: 6, atk: 7, hp: 9, kw: ['taunt'], text: '<b>В конце хода:</b> ваши существа Оборотней получают +{1}/+{1} за каждое перевоплощение ваших существ в этом ходу.',
    fx: { eot(R, m, n) { const k = R.P.morphs || 0; if (k) for (const t of R.P.board) if (CARD[t.id].tribe === 'in') R.buff(t, k * n, k * n); } } },
  { id: 'in_kalki', name: 'Великий зверь', tribe: 'in', tier: 6, atk: 8, hp: 8, text: '<b>Клич:</b> ваши существа с Перевоплощением перевоплощаются.',
    fx: { play(R, m) { for (const t of R.others(m, morphy)) R.morph(t); } } },

  // ---------- ПИРАТЫ: Прилив ----------
  // правила версии 10: Прилив у каждого свой (0–5). Три пути: «большая вода» — держать Прилив высоким (бой растёт от него);
  // «Отлив» — тратить Прилив на рост навсегда и золото; поднимают его Юнга, Боцман, Шлюпка, Раковина, Корабль-призрак
  { id: 'po_crab', name: 'Береговой краб', tribe: 'po', tier: 1, atk: 1, hp: 3, kw: ['taunt'], text: '<b>В начале боя:</b> получает +{1}/+{1} за каждый уровень вашего Прилива.',
    fx: { soc(C, s, m, n) { const k = n * C.tide(s); if (!k) return; C.trig(m); C.buff(m, k, k); } } },
  { id: 'po_menehune', name: 'Юнга', tribe: 'po', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> ваш Прилив +{1}.',
    fx: { play(R, m, n) { R.tideUp(n); } } },
  { id: 'po_mako', name: 'Акулёнок', tribe: 'po', tier: 1, atk: 2, hp: 2, text: 'Когда ваш Прилив поднимается, получает +{1}/+{1} за каждую ступень.',
    fx: { tide(R, m, n, d) { if (d > 0) R.buff(m, n * d, n * d); } } },
  { id: 'po_honu', name: 'Морская черепаха', tribe: 'po', tier: 2, atk: 1, hp: 4, kw: ['taunt'], text: 'Когда ваш Прилив спадает, получает +{1}/+{2} за каждую ступень.',
    fx: { tide(R, m, n, d) { if (d < 0) R.buff(m, -d * n, -2 * d * n); } } },
  { id: 'po_hee', name: 'Боцман', tribe: 'po', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> ваш Прилив +1, затем другое случайное ваше существо получает +{1}/+{1} за каждый уровень Прилива.',
    fx: { play(R, m, n) { R.tideUp(1); const t = R.rand(R.others(m)), k = n * R.tide; if (t && k) R.buff(t, k, k); } } },
  { id: 'po_iwa', name: 'Попугай', tribe: 'po', tier: 2, atk: 3, hp: 2, text: 'Когда ваш Прилив спадает, вы получаете {1} золотой.',
    fx: { tide(R, m, n, d) { if (d < 0) R.gold(n); } } },
  { id: 'po_taniwha', name: 'Пушкарь', tribe: 'po', tier: 3, atk: 3, hp: 4, text: '<b>В начале боя:</b> наносит случайному существу противника {2} урона за каждый уровень вашего Прилива.',
    fx: { soc(C, s, m, n) { const k = C.tide(s); const t = k && C.rand(C.alive(1 - s)); if (t) { C.trig(m); C.dmg(m, t, 2 * n * k); } } } },
  { id: 'po_waka', name: 'Абордажная шлюпка', tribe: 'po', tier: 3, atk: 2, hp: 5, kw: ['taunt'], text: '<b>В конце хода:</b> ваш Прилив +{2}.',
    fx: { eot(R, m, n) { R.tideUp(2 * n); } } },
  { id: 'po_moo', name: 'Корабельный кок', tribe: 'po', tier: 3, atk: 3, hp: 5, kw: ['regen'], text: '<b>Клич:</b> <b>Отлив 2</b> — получает +{3}/+{3}.',
    fx: { play(R, m, n) { if (R.tide >= 2 && R.ebb(2)) R.buff(m, 3 * n, 3 * n); } } },
  { id: 'po_hina', name: 'Сирена', tribe: 'po', tier: 4, atk: 3, hp: 6, text: '<b>В конце хода:</b> <b>Отлив 2</b> — ваши существа Пиратов получают +{1}/+{1}.',
    fx: { eot(R, m, n) { if (R.tide >= 2 && R.ebb(2)) for (const t of R.P.board) if (CARD[t.id].tribe === 'po') R.buff(t, n, n); } } },
  { id: 'po_mano', name: 'Акула-людоед', tribe: 'po', tier: 4, atk: 4, hp: 6, text: '<b>В начале боя:</b> получает +{2} к атаке за каждый уровень вашего Прилива, а при Приливе 5 и выше — и <b>Ярость</b>.',
    fx: { soc(C, s, m, n) { const k = C.tide(s); if (!k) return; C.trig(m); C.buff(m, 2 * n * k, 0); if (k >= TIDE_MAX) C.give(m, 'wind'); } } },
  { id: 'po_tiki', name: 'Капитан', tribe: 'po', tier: 5, atk: 4, hp: 7, kw: ['taunt'], text: '<b>В начале боя:</b> ваши существа Пиратов получают +{1}/+{1} за каждый уровень вашего Прилива.',
    fx: { soc(C, s, m, n) { const k = n * C.tide(s); if (!k) return; C.trig(m); for (const t of C.alive(s)) if (CARD[t.id].tribe === 'po') C.buff(t, k, k); } } },
  { id: 'po_volcano', name: 'Пиратский фрегат', tribe: 'po', tier: 5, atk: 6, hp: 6, text: '<b>В начале боя:</b> наносит всем существам противника {1} урон, а при Приливе 4 и выше — {2}.',
    fx: { soc(C, s, m, n) { C.trig(m); C.zapAll(m, 1 - s, n * (C.tide(s) >= 4 ? 2 : 1)); } } },
  { id: 'po_kanaloa', name: 'Адмирал', tribe: 'po', tier: 6, atk: 7, hp: 8, text: '<b>В начале боя:</b> при Приливе 4 и выше ваши существа получают +{3}/+{3}.',
    fx: { soc(C, s, m, n) { if (C.tide(s) < 4) return; C.trig(m); for (const t of C.alive(s)) C.buff(t, 3 * n, 3 * n); } } },
  { id: 'po_whale', name: 'Белый кит', tribe: 'po', tier: 6, atk: 6, hp: 10, kw: ['taunt'], text: '<b>Посмертие:</b> призывает Волну с атакой и здоровьем {3} за каждый уровень вашего Прилива (не меньше {3}/{3}).',
    fx: { dr(C, s, m, n) { const k = C.tide(s); for (const t of C.summonFor(s, m, 'tk_wave', n > 1)) if (k > 1) C.buff(t, 3 * (k - 1) * n, 3 * (k - 1) * n); } } },

  // ---------- новые существа прежних фракций: новые свойства и лечение ----------
  { id: 'gr_spartan', name: 'Колючий стражник', tribe: 'gr', tier: 1, atk: 2, hp: 3, kw: ['thorns'], text: '<b>Клич:</b> другое случайное ваше существо с Провокацией без Шипов получает Шипы.',
    fx: { play(R, m) { R.give(R.rand(R.others(m, (x) => x.kw.taunt && !x.kw.thorns)), 'thorns'); } } },
  { id: 'gr_asclepius', name: 'Полевой лекарь', tribe: 'gr', tier: 4, atk: 4, hp: 5, text: '<b>В начале боя:</b> два случайных ваших существа без Регенерации получают Регенерацию.',
    fx: { soc(C, s, m, n) { for (let i = 0; i < 2 * n; i++) { const t = C.rand(C.alive(s).filter((x) => !x.kw.regen)); if (t) { if (!i) C.trig(m); C.give(t, 'regen'); } } } } },
  { id: 'no_frost', name: 'Морозный великан', tribe: 'no', tier: 3, atk: 5, hp: 5, kw: ['split'], text: '' },
  { id: 'no_eir', name: 'Северная травница', tribe: 'no', tier: 2, atk: 2, hp: 4, text: '<b>Посмертие:</b> ваши существа с Посмертием получают +{1}/+{1}.',
    fx: { dr(C, s, m, n) { for (const t of C.alive(s)) if (hasDr(t)) C.buff(t, n, n); } } },
  { id: 'eg_scorpion', name: 'Пустынный скорпион', tribe: 'eg', tier: 3, atk: 2, hp: 3, kw: ['poison', 'stealth'], text: '' },
  { id: 'eg_physician', name: 'Сестра милосердия', tribe: 'eg', tier: 4, atk: 4, hp: 7, text: 'После атаки этого существа все ваши существа восстанавливают по {3} здоровья.',
    fx: { afterAtt(C, s, m, n) { for (const t of C.alive(s)) C.heal(t, 3 * n); } } },
  { id: 'sl_znakharka', name: 'Знахарка', tribe: 'sl', tier: 3, atk: 2, hp: 5, flat: 1, text: '<b>В начале боя:</b> соседние существа получают Регенерацию.',
    fx: { soc(C, s, m) { const nb = C.near(m).filter((x) => !x.kw.regen); if (nb.length) { C.trig(m); for (const t of nb) C.give(t, 'regen'); } } } },
  { id: 'sl_volkh', name: 'Эльф-невидимка', tribe: 'sl', tier: 4, atk: 3, hp: 4, kw: ['stealth'], text: '<b>В конце хода:</b> получает +{1}/+{1}.',
    fx: { eot(R, m, n) { R.buff(m, n, n); } } },
  { id: 'jp_kamaitachi', name: 'Блуждающий призрак', tribe: 'jp', tier: 2, atk: 3, hp: 3, kw: ['stealth'], text: 'Когда вы призываете другое существо, получает +{1}/+{1}.',
    fx: { sumR(R, m, n, t) { if (t !== m) R.buff(m, n, n); }, sum(C, s, m, n, t) { if (t !== m && live(m)) C.buff(m, n, n); } } },
  { id: 'jp_tsuchigumo', name: 'Могильный паук', tribe: 'jp', tier: 4, atk: 5, hp: 6, kw: ['split'], text: '' },
  { id: 'az_ocelot', name: 'Сова-сипуха', tribe: 'az', tier: 2, atk: 2, hp: 3, kw: ['stealth'], text: '<b>Жертва:</b> случайное ваше существо без Скрытности получает +{2}/+{1} и Скрытность.',
    fx: { gone(R, m, n) { const t = R.rand(R.others(m, (x) => !x.kw.stealth)); if (t) { R.buff(t, 2 * n, n); R.give(t, 'stealth'); } } } },
  { id: 'az_xipe', name: 'Болотная карга', tribe: 'az', tier: 4, atk: 4, hp: 5, kw: ['regen'], text: 'После вашей жертвы получает +{1}/+{1}.',
    fx: { sacr(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_bramble', name: 'Терновый дух', tribe: 'ce', tier: 2, atk: 2, hp: 4, kw: ['thorns'], text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_sidhe', name: 'Маг-иллюзионист', tribe: 'ce', tier: 3, atk: 3, hp: 4, kw: ['stealth'], text: 'После того как вы применили заклинание, получает +{2} к атаке.',
    fx: { cast(R, m, n) { R.buff(m, 2 * n, 0); } } },
  { id: 'cn_claygd', name: 'Каменный голем', tribe: 'cn', tier: 2, atk: 2, hp: 4, kw: ['split'], text: '<b>Клич:</b> получает Самоцвет.',
    fx: { play(R, m, n) { R.jade(m, n); } } },
  { id: 'cn_crane', name: 'Гном-лекарь', tribe: 'cn', tier: 3, atk: 3, hp: 4, kw: ['regen'], text: '<b>Клич:</b> даёт Самоцвет другому случайному вашему существу.',
    fx: { play(R, m, n) { const t = R.rand(R.others(m)); if (t) R.jade(t, n); } } },
  { id: 'me_scorpman', name: 'Мытарь', tribe: 'me', tier: 2, atk: 2, hp: 4, kw: ['thorns'], text: 'После того как вы купили существо, получает +{1} к здоровью.',
    fx: { bought(R, m, n) { R.buff(m, 0, n); } } },
  { id: 'me_lamassu', name: 'Привратный лев', tribe: 'me', tier: 4, atk: 4, hp: 6, kw: ['taunt', 'thorns'], text: '<b>Клич:</b> существа в витрине навсегда получают +{1}/+{1}.',
    fx: { play(R, m, n) { R.shopBuff(n, n); } } },
  { id: 'pe_peri', name: 'Дымный дракончик', tribe: 'pe', tier: 2, atk: 3, hp: 2, kw: ['stealth'], text: 'После того как другое ваше существо что-то поглотило, получает +{2} к атаке.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(m, 2 * n, 0); } } },
  { id: 'pe_manydiv', name: 'Двуглавый дракон', tribe: 'pe', tier: 4, atk: 4, hp: 4, kw: ['split'], text: '<b>Клич:</b> поглощает случайное существо из витрины.',
    fx: { play(R, m) { R.consume(m); } } },

  // ---------- новые нейтральные ----------
  { id: 'ne_bog', name: 'Болотный слизень', tribe: 'ne', tier: 2, atk: 3, hp: 2, kw: ['split'], text: '' },
  { id: 'ne_thief', name: 'Ночной вор', tribe: 'ne', tier: 3, atk: 3, hp: 3, kw: ['stealth'], text: '<b>Клич:</b> другое случайное ваше существо без Скрытности получает Скрытность.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.others(m, (x) => !x.kw.stealth)); if (t) R.give(t, 'stealth'); } } } },
  { id: 'ne_spring', name: 'Дух источника', tribe: 'ne', tier: 4, atk: 3, hp: 5, text: 'Когда ваше существо в бою восстанавливает здоровье, оно получает +{1}/+{1}.',
    fx: { healed(C, s, m, n, t) { if (live(t)) C.buff(t, n, n); } } },
  { id: 'ne_briar', name: 'Терновый исполин', tribe: 'ne', tier: 5, atk: 4, hp: 8, kw: ['taunt', 'thorns'], flat: 1, text: '<b>В начале боя:</b> ваши существа с Провокацией получают Шипы.',
    fx: { soc(C, s, m) { const l = C.alive(s).filter((x) => x.kw.taunt && !x.kw.thorns); if (l.length) { C.trig(m); for (const t of l) C.give(t, 'thorns'); } } } },

  // ---------- призванные ----------
  { id: 'tk_wave', name: 'Волна', tribe: 'po', tier: 1, atk: 3, hp: 3, token: true, text: '' },
);

// ---------- новые герои ----------
HERO_LIST.push(
  { id: 'vishnu', name: 'Ранульф', title: 'вожак стаи', tribe: 'in', needs: 'in', armor: 8,
    power: { name: 'Полнолуние', cost: 1, text: 'Случайное ваше существо Оборотней ниже 6-го уровня перевоплощается.' },
    power2: { name: 'Звериная сила', cost: null, text: 'После того как ваше существо перевоплотилось, оно получает +2/+2.' } },
  { id: 'durga', name: 'Ровена', title: 'укротительница зверей', tribe: 'in', armor: 8,
    power: { name: 'Колючий ошейник', cost: 1, text: 'Случайное ваше существо без Шипов получает Шипы.' },
    power2: { name: 'Зверь-спутник', cost: null, text: 'В начале боя ваше существо с наименьшим здоровьем получает +2/+2 и Скрытность.' } },
  { id: 'maui', name: 'Рыжебород', title: 'гроза морей', tribe: 'po', needs: 'po', armor: 7,
    power: { name: 'Абордажный крюк', cost: 1, text: 'Существо из витрины с наибольшей атакой попадает в вашу руку.' },
    power2: { name: 'Свежий бриз', cost: null, text: 'В начале хода ваш Прилив +1, а если он уже наибольший — вы получаете 1 золотой.' } },
  { id: 'pele', name: 'Марго', title: 'пороховая королева', tribe: 'po', armor: 8,
    power: { name: 'Пушечный залп', cost: null, text: 'В начале боя наносит 2 урона двум случайным существам противника.' },
    power2: { name: 'Клад на острове', cost: 1, text: 'Ваше существо с наименьшей атакой получает +2/+2.' } },
);

// ---------- вторые силы героев (правила версии 7: в начале партии выбирают одну из двух) ----------
// ключ силы: id героя (первая) или id + '2' (вторая) — по нему движок и бой узнают, что делать (pkey в 20-game)
const POWER2 = {
  hercules: { name: 'Королевский меч', cost: 1, text: 'Ваше существо с наибольшей атакой получает +2/+1.' },
  athena: { name: 'Щит королевы', cost: null, text: 'В начале боя ваше крайнее левое существо получает Щит.' },
  odin: { name: 'Колодец мудрости', cost: 3, text: 'Раскопки: существо уровнем выше вашей таверны (на высшем — того же).' },
  thor: { name: 'Молот', cost: null, text: 'В начале боя ваше существо с наибольшей атакой получает Ярость и +2/+2.' },
  hel: { name: 'Ледяное дыхание', cost: null, text: 'Когда в бою погибает ваше существо, случайное ваше существо получает +1 к атаке.' },
  ra: { name: 'Полуденный жар', cost: null, text: 'В начале боя атака каждого существа противника уменьшается на 1 (но не ниже 1).' },
  anubis: { name: 'Воскрешение', cost: 2, text: 'Ваше существо с наибольшей атакой без Возрождения получает Возрождение.' },
  isis: { name: 'Целебная молитва', cost: null, text: 'В начале боя ваше крайнее левое существо получает Регенерацию.' },
  babayaga: { name: 'Сонное зелье', cost: null, text: 'В начале боя случайное существо противника теряет половину атаки.' },
  veles: { name: 'Зов зверей', cost: null, text: 'В конце нечётного хода (1-го, 3-го, 5-го…) ваше существо с наименьшей атакой получает +1/+1.' },
  amaterasu: { name: 'Тёмное зеркало', cost: null, text: 'Когда вы призываете существо (в таверне или в бою), оно получает +2/+2.' },
  susanoo: { name: 'Проклятый меч', cost: 2, text: 'Ваше крайнее левое существо получает +3/+2.' },
  izanami: { name: 'Врата склепа', cost: 1, text: 'Случайное ваше существо получает «Посмертие: призывает двух Скелетов 1/1».' },
  tonatiuh: { name: 'Чёрное сердце', cost: 2, text: 'Ваше крайнее правое существо получает +2/+2.' },
  tlaloc: { name: 'Живительный дождь', cost: null, text: 'В начале хода случайное ваше существо получает +0/+2.' },
  xochiquetzal: { name: 'Цветочный венок', cost: 1, text: 'Случайное ваше существо получает +1/+1.' },
  hermes: { name: 'Торговый путь', cost: null, text: 'В чётные ходы (2-й, 4-й, 6-й…) первое существо, которое вы покупаете, стоит на 1 золотой меньше.' },
  freya: { name: 'Девы щита', cost: null, text: 'Когда в бою погибают первые два ваших существа, каждый раз случайное ваше существо без Щита получает Щит.' },
  thoth: { name: 'Церковный календарь', cost: null, text: 'Каждый пятый ход (5-й, 10-й, 15-й…) — Раскопки: существо уровня вашей таверны.' },
  sadko: { name: 'Старая песня', cost: 2, text: 'Раскопки: существо уровнем ниже вашей таверны (на 1-м уровне — 1-го).' },
  morrigan: { name: 'Вороньё', cost: null, text: 'Когда в бою погибает ваше существо, наносит 1 урон случайному существу противника.' },
  dagda: { name: 'Арфа времён', cost: 3, text: 'Применяет случайное заклинание не выше уровня вашей таверны.' },
  nuwa: { name: 'Пять камней', cost: null, text: 'Каждый третий ход (3-й, 6-й, 9-й…) ваш Самоцвет навсегда даёт на +1/+1 больше.' },
  jadeemperor: { name: 'Подгорное войско', cost: 3, text: 'Ваши существа Гномов получают Самоцвет.' },
  gilgamesh: { name: 'Лучший товар', cost: 1, text: 'Существо в витрине с наибольшей атакой получает +4/+4.' },
  enki: { name: 'Знак качества', cost: 1, text: 'Существа в витрине навсегда получают +0/+1.' },
  rostam: { name: 'Верный дракон', cost: null, text: 'В начале боя ваше крайнее левое существо получает +3/+3.' },
  scheherazade: { name: 'Сказка на ночь', cost: null, text: 'В конце хода случайное существо в вашей руке получает +3/+3.' },
};
for (const h of HERO_LIST) if (!h.power2 && POWER2[h.id]) h.power2 = POWER2[h.id];
