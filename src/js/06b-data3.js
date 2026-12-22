// ===================== ДАННЫЕ: Маги и Драконы, названия Гномов и Гильдии (их карты — в 06f-data7) =====================
// Мотивы — из мифов и сказок (общественное достояние); имена, тексты и рисунки — наши.
// Срабатывания найма: cast (вы применили заклинание; extra — { id }), ate (ваше существо что-то поглотило; extra — кто поглотил).
// Поглощение: существо забирает из витрины чужое существо и получает его атаку и здоровье.

Object.assign(TRIBES, {
  ce: { name: 'Маги', of: 'Магов', hint: 'Заклинания таверны и рост от них' },
  cn: { name: 'Гномы', of: 'Гномов', hint: 'Каменная кожа, руны и рост от ран' },
  me: { name: 'Гильдия', of: 'Гильдии', hint: 'Мастера куют вещи, которые надевают на существ' },
  pe: { name: 'Драконы', of: 'Драконов', hint: 'Поглощение существ из витрины' },
});
TRIBE_IDS.push('ce', 'cn', 'me', 'pe');

TERMS.push(
  ['Поглощает', 'Существо забирает из витрины чужое существо и получает половину его атаки и здоровья (с округлением вверх). Поглощённое уходит обратно в таверну.', 'поглощ'],
  ['Витрина', 'Существа и заклинание, которые сейчас продаются в таверне.', 'витрин'],
);

CARD_LIST.push(
  // ---------- Маги: заклинания ----------
  { id: 'ce_sprite', name: 'Волшебная искорка', tribe: 'ce', tier: 1, atk: 2, hp: 2, text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_novice', name: 'Ученик мага', tribe: 'ce', tier: 1, atk: 1, hp: 3, text: '<b>Клич:</b> добавляет в витрину случайное заклинание.',
    fx: { play(R) { R.addSpell(); } } },
  { id: 'ce_hound', name: 'Гончая мага', tribe: 'ce', tier: 1, atk: 2, hp: 2, kw: ['taunt'], text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_bard', name: 'Странствующий бард', tribe: 'ce', tier: 2, atk: 2, hp: 4, text: 'Заклинания в витрине стоят на 1 золотой меньше (не дешевле 1).', gtext: 'Заклинания в витрине стоят на 2 золотых меньше (не дешевле 1).' },
  { id: 'ce_selkie', name: 'Совёнок мага', tribe: 'ce', tier: 2, atk: 3, hp: 3, text: 'После того как вы применили заклинание, другое случайное ваше существо Магов получает +{2}/+{2}.',
    fx: { cast(R, m, n) { R.buff(R.rand(R.others(m, (x) => CARD[x.id].tribe === 'ce')), 2 * n, 2 * n); } } },
  { id: 'ce_shoemaker', name: 'Торговец свитками', tribe: 'ce', tier: 2, atk: 3, hp: 2, text: 'Когда вы продаёте это существо, добавляет в витрину два заклинания (если есть место).',
    fx: { sell(R, m, n) { for (let j = 0; j < 2 * n; j++) R.addSpell(); } } },
  { id: 'ce_mourner', name: 'Ледяной элементаль', tribe: 'ce', tier: 3, atk: 3, hp: 4, text: '<b>Посмертие:</b> ваши существа Магов получают +{1}/+{1}.',
    fx: { dr(C, s, m, n) { for (const t of C.alive(s)) if (CARD[t.id].tribe === 'ce') C.buff(t, n, n); } } },
  { id: 'ce_kelpie', name: 'Огненный элементаль', tribe: 'ce', tier: 3, atk: 4, hp: 3, text: 'После того как вы применили заклинание, получает +{2}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, 2 * n, n); } } },
  { id: 'ce_runes', name: 'Маг-книжник', tribe: 'ce', tier: 3, atk: 2, hp: 5, text: '<b>В начале хода:</b> добавляет в витрину заклинание.',
    fx: { sot(R, m, n) { for (let j = 0; j < n; j++) R.addSpell(); } } },
  { id: 'ce_hillgiant', name: 'Голем чародея', tribe: 'ce', tier: 4, atk: 3, hp: 5, text: '<b>Клич:</b> получает +{1}/+{1} за каждые два заклинания, которые вы применили за эту партию.',
    fx: { play(R, m, n) { const k = Math.floor((R.P.casts || 0) / 2); if (k) R.buff(m, n * k, n * k); } } },
  { id: 'ce_crow', name: 'Боевой маг', tribe: 'ce', tier: 4, atk: 5, hp: 5, text: 'После того как вы применили заклинание, два случайных ваших существа Магов получают +{1}/+{1}.',
    fx: { cast(R, m, n) { const l = R.P.board.filter((t) => CARD[t.id].tribe === 'ce'); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.buff(t, n, n); } } } },
  { id: 'ce_archdruid', name: 'Архимаг', tribe: 'ce', tier: 5, atk: 5, hp: 7, text: 'Ваши заклинания срабатывают ещё раз.', gtext: 'Ваши заклинания срабатывают ещё 2 раза.' },
  { id: 'ce_hero', name: 'Рыцарь-чародей', tribe: 'ce', tier: 5, atk: 5, hp: 5, kw: ['wind'], text: 'После того как вы применили заклинание, получает +{2}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, 2 * n, n); } } },
  { id: 'ce_cauldron', name: 'Волшебный котёл', tribe: 'ce', tier: 6, atk: 3, hp: 8, text: '<b>В конце хода:</b> применяет случайное заклинание не выше уровня вашей таверны (бесплатно).',
    fx: { eot(R, m, n) { for (let j = 0; j < n; j++) R.castRandom(); } } },
  { id: 'ce_horned', name: 'Великий волшебник', tribe: 'ce', tier: 6, atk: 7, hp: 7, text: 'После того как вы применили заклинание, ваши существа получают +{1}/+{1}.',
    fx: { cast(R, m, n) { for (const t of R.P.board) R.buff(t, n, n); } } },

  // ---------- Драконы: поглощение ----------
  { id: 'pe_imp', name: 'Дракончик', tribe: 'pe', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> поглощает случайное существо из витрины.',
    fx: { play(R, m) { R.consume(m); } } },
  { id: 'pe_light', name: 'Кобольд-слуга', tribe: 'pe', tier: 1, atk: 2, hp: 3, text: 'После того как другое ваше существо что-то поглотило, получает +{1}/+{1}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(m, n, n); } } },
  { id: 'pe_lion', name: 'Ящер-страж', tribe: 'pe', tier: 1, atk: 3, hp: 4, kw: ['taunt'], text: '' },
  { id: 'pe_horse', name: 'Виверна', tribe: 'pe', tier: 2, atk: 2, hp: 4, kw: ['wind'], text: '' },
  { id: 'pe_carpet', name: 'Крылатый змей', tribe: 'pe', tier: 2, atk: 3, hp: 4, text: '<b>Клич:</b> {2} бесплатных обновления витрины в этом ходу.',
    fx: { play(R, m, n) { R.freeRoll(2 * n); } } },
  { id: 'pe_glutton', name: 'Прожорливый змей', tribe: 'pe', tier: 2, atk: 2, hp: 3, text: '<b>Клич:</b> поглощает самое сильное существо витрины.',
    fx: { play(R, m) { R.consume(m, 'best'); } } },
  { id: 'pe_ghoul', name: 'Пещерный дракон', tribe: 'pe', tier: 3, atk: 2, hp: 4, text: '<b>В конце хода:</b> поглощает случайное существо из витрины.',
    fx: { eot(R, m) { R.consume(m); } } },
  { id: 'pe_chick', name: 'Драконья нянька', tribe: 'pe', tier: 3, atk: 2, hp: 5, text: 'После того как другое ваше существо что-то поглотило, оно получает +{2}/+{2}.',
    fx: { ate(R, m, n, e) { if (e !== m) R.buff(e, 2 * n, 2 * n); } } },
  { id: 'pe_cupbearer', name: 'Укротитель драконов', tribe: 'pe', tier: 3, atk: 4, hp: 4, text: '<b>Клич:</b> два других случайных ваших существа Драконов поглощают по существу из витрины.',
    fx: { play(R, m) { const l = R.others(m, (x) => CARD[x.id].tribe === 'pe'); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.consume(t); } } } },
  { id: 'pe_serpent', name: 'Линдворм', tribe: 'pe', tier: 4, atk: 4, hp: 5, text: '<b>В начале хода:</b> поглощает случайное существо из витрины.',
    fx: { sot(R, m) { R.consume(m); } } },
  { id: 'pe_keeper', name: 'Страж логова', tribe: 'pe', tier: 4, atk: 2, hp: 6, kw: ['taunt'], text: 'После того как ваше существо что-то поглотило, ваши существа Драконов получают +{1}/+{1}.',
    fx: { ate(R, m, n) { for (const t of R.P.board) if (CARD[t.id].tribe === 'pe') R.buff(t, n, n); } } },
  { id: 'pe_whitediv', name: 'Белый дракон', tribe: 'pe', tier: 5, atk: 4, hp: 5, text: 'Ваши существа, поглощая, получают и свойства поглощённого (Провокацию, Щит, Яд…).' },
  { id: 'pe_knight', name: 'Красный дракон', tribe: 'pe', tier: 5, atk: 6, hp: 6, text: '<b>Клич:</b> поглощает самое сильное существо витрины.',
    fx: { play(R, m) { R.consume(m, 'best'); } } },
  { id: 'pe_simurgh', name: 'Королева драконов', tribe: 'pe', tier: 6, atk: 5, hp: 7, text: '<b>В конце хода:</b> другое случайное ваше существо Драконов поглощает существо из витрины.',
    fx: { eot(R, m) { const t = R.rand(R.others(m, (x) => CARD[x.id].tribe === 'pe')); if (t) R.consume(t); } } },
  { id: 'pe_mountain', name: 'Древний дракон', tribe: 'pe', tier: 6, atk: 6, hp: 8, text: '<b>Клич:</b> поглощает два случайных существа из витрины.',
    fx: { play(R, m) { for (let j = 0; j < 2; j++) R.consume(m); } } },
);

HERO_LIST.push(
  { id: 'morrigan', name: 'Вивиана', title: 'чародейка воронов', tribe: 'ce', armor: 7, power: { name: 'Карканье ворона', cost: 1, text: 'Добавляет в витрину случайное заклинание.' } },
  { id: 'dagda', name: 'Альдемар', title: 'архимаг', tribe: 'ce', armor: 10, power: { name: 'Отголосок магии', cost: null, text: 'После того как вы применили заклинание, случайное ваше существо получает +1/+1.' } },
  { id: 'rostam', name: 'Арвид', title: 'всадник дракона', tribe: 'pe', armor: 4, power: { name: 'Драконий аппетит', cost: 1, text: 'Случайное ваше существо поглощает существо из витрины.' } },
  { id: 'scheherazade', name: 'Мирабель', title: 'сказительница', tribe: 'pe', armor: 15, power: { name: 'Ещё одна сказка', cost: 0, text: 'Добавляет в витрину существо уровня вашей таверны.' } },
);
