// ===================== ВЕРСИЯ ПРАВИЛ 15 (26.12.2026) =====================
// Зодчие — «Постройки» (kw.build, этажи m.fl): сами не атакуют, помогают соседям и растут на этаж за ход.
// Наездники — «Верхом» (kw.ride): всадник садится на любое существо (m.rd), пара занимает одно место; у каждой фракции
//   свой бонус скакуна (MOUNT). Погиб скакун — всадник дерётся пешим.
// Повелители бури — «Гроза»: у стороны своя туча; каждая гибель в бою — заряд, STORM_NEED зарядов — молния.
//   Сила молнии — удвоенный уровень таверны и то, что накоплено навсегда (P.volt).
// Огнепоклонники — «Огонь» (m.burn) и «Поджог» (kw.fire): горящий теряет здоровье после каждой схватки со своим участием,
//   погиб — огонь переходит на соседей. Лечение тушит.
// Огонь и молнии действуют только после первой атаки боя.

KW.build = { name: 'Постройка', text: 'Сама не атакует, но бьёт в ответ. Каждый ход на столе вырастает на этаж (не выше трёх): получает здоровье, а её эффект становится сильнее.' };
KW.ride = { name: 'Верхом', text: 'Всадника можно посадить на любое ваше существо, кроме Построек и других всадников. Скакун получает его атаку, свойства и умения и ещё бонус своей фракции, а место пара занимает одно. Погиб скакун — всадник дерётся дальше пешим. Пар на столе — не больше трёх. Новый всадник может сменить прежнего: тот уходит, оставив 1 золотой.' };
KW.fire = { name: 'Поджог', text: 'Атакуя, поджигает цель: огонь равен уровню вашей таверны.' };
KW_IDS.push('build', 'ride', 'fire');
TERMS.push(
  ['Этаж', 'Новая Постройка — в один этаж. В начале вашего хода она вырастает ещё на один, пока не станет трёхэтажной. С каждым этажом — ещё 2 здоровья за уровень самой карты. Выше некуда — эффекты «вырастает на этаж» просто прибавляют здоровье.', 'этаж'],
  ['Пара', 'Всадник верхом и его скакун. Усиления достаются паре. Продали пару или собрали тройку из скакунов — всадник возвращается в руку.', 'пары|пара |парам|паре'],
  ['Бонус скакуна', 'Зависит от фракции того, на ком едут: Рыцарь даёт Щит, Оборотень — Охоту, Великан бьёт и соседей цели… У двойного существа — оба бонуса. Полный список — в «Существах и героях», на вкладке «Наездники».', 'бонус скакуна|бонусы скакунов'],
  ['Молния', 'Есть у того, у кого на столе Повелители бури. Каждое существо, погибшее в бою на любой стороне, даёт вашей туче заряд. Пять зарядов — молния бьёт двух случайных врагов. Урон — 2 за уровень вашей таверны и ещё сила, накопленная навсегда. До первой атаки боя молния не бьёт.', 'молни|туч|заряд'],
  ['Огонь', 'Горящее существо после каждой схватки со своим участием теряет столько здоровья, какова сила огня. Погибло — огонь переходит на соседей. Любое восстановление здоровья тушит огонь, Щит гасит один ожог, Каменная кожа ослабляет вдвое.', 'огонь|огня|поджига|горящ'],
);

TRIBES.zo = { name: 'Зодчие', of: 'Зодчих', hint: 'Постройки: не атакуют, но помогают соседям и растут на этаж за ход' };
TRIBES.na = { name: 'Наездники', of: 'Наездников', hint: 'Садятся верхом на любое существо: у каждой фракции свой бонус скакуна' };
TRIBES.bu = { name: 'Повелители бури', short: 'Буря', of: 'Повелителей бури', hint: 'Гроза: каждая гибель заряжает тучу, пять зарядов — молния' };
TRIBES.og = { name: 'Огнепоклонники', short: 'Огонь', of: 'Огнепоклонников', hint: 'Пожар: горящий враг теряет здоровье, а потом огонь переходит на соседей' };
TRIBE_IDS.push('zo', 'na', 'bu', 'og');
// короткое имя фракции — для узких мест (полоса фракций, вкладки)
const tribeShort = (t) => TRIBES[t].short || TRIBES[t].name;

// ---------- Постройки ----------
const FL_MAX = 3; // этажей (с Великим зодчим — 5)
const isBuild = (m) => !!(m.kw && m.kw.build);
const floorsOf = (m) => m.fl || 1;
// здоровье за этаж: 2 за уровень карты (золотая — вдвое)
const floorHp = (m) => 2 * CARD[m.id].tier * (m.g ? 2 : 1);

// ---------- Наездники ----------
const isRider = (m) => !m.sp && !!(m.kw && m.kw.ride);
// можно ли посадить всадника на существо m
const canCarry = (m) => !!m && !m.sp && !m.rd && !isRider(m) && !isBuild(m);
// пар на столе — не больше PAIR_MAX: иначе полный стол пар — это вдвое больше бойцов, чем у соперника.
// Нового всадника можно посадить и на пару: прежний уходит, оставив золотой (mountUp)
const PAIR_MAX = 3;
const pairsFull = (board) => board.filter((x) => x.rd).length >= PAIR_MAX;
const canSeat = (board, m) => !!m && !m.sp && !isRider(m) && !isBuild(m) && (!!m.rd || !pairsFull(board));
// почему на m не посадить
const seatWhy = (board, m) => (isBuild(m) ? 'На Постройке не ездят' : isRider(m) ? 'Всадники друг на друге не ездят' : `Больше ${PAIR_MAX} пар нельзя — посадите вместо прежнего всадника`);
// посадить: атака и свойства всадника — скакуну. add — какие свойства появились только из-за всадника
function putRider(host, r) {
  const rd = { u: r.u, id: r.id, atk: r.atk, hp: r.hp, g: r.g || 0, kw: Object.assign({}, r.kw), dr: (r.dr || []).slice(), add: [] };
  for (const k of ['rel', 'eq', 'mg']) if (r[k] && r[k].length) rd[k] = r[k];
  for (const k of Object.keys(r.kw)) if (k !== 'ride' && !host.kw[k]) { host.kw[k] = r.kw[k]; rd.add.push(k); }
  host.atk += r.atk;
  host.rd = rd;
  return rd;
}
// снять: скакун снова сам по себе, всадник — таким, каким садился
function dropRider(host) {
  const rd = host.rd;
  if (!rd) return null;
  host.atk = Math.max(0, host.atk - rd.atk);
  for (const k of rd.add) delete host.kw[k];
  delete host.rd;
  const r = Object.assign({}, rd);
  delete r.add;
  return r;
}
// бонус скакуна по его фракции: text — для карточки пары; soc — в начале боя (и когда всадник пересел); k — признак, который
// действует весь бой (m.bo[k]); sot и cast — в таверне. n — уровень таверны, x — сколько раз действует (Гвардеец степи — 2)
const MOUNT = {
  gr: { s: 'Щит', text: 'В начале боя получает Щит.', kw: 'shield' },
  no: { s: 'Посл. удар', text: 'Последний удар.', kw: 'last' },
  eg: { s: 'Регенерация', text: 'Регенерация.', kw: 'regen' },
  sl: { s: 'Растёт', text: 'В начале хода получает +1/+1.', sot(R, m, x) { R.buff(m, x, x); } },
  jp: { s: 'Скелет', text: 'Погибая, скакун призывает Скелета: по 1/1 за уровень таверны.', k: 'bone' },
  az: { s: 'Сглаз', text: 'В начале боя сильнейший враг теряет 2 атаки за уровень таверны.', soc(C, s, m, n, x) { const t = C.top(1 - s, (y) => y.atk); if (t && t.atk) { C.point(m, t); C.setAtk(t, Math.max(0, t.atk - 2 * n * x)); } } },
  ne: { s: 'Сила', text: 'В начале боя получает +1/+1 за уровень таверны.', soc(C, s, m, n, x) { C.buff(m, n * x, n * x); } },
  ce: { s: 'От чар', text: 'После вашего заклинания получает +1/+1.', cast(R, m, x) { R.buff(m, x, x); } },
  cn: { s: 'Камень', text: 'Каменная кожа.', kw: 'stone' },
  me: { s: 'Золотой', text: 'Первое убийство за бой — 1 золотой в следующем ходу.', k: 'gold' },
  pe: { s: 'Пламя', text: 'Атакуя, обжигает соседей цели: 1 урон за уровень таверны.', k: 'breath' },
  in: { s: 'Охота', text: 'Охота.', kw: 'hunt' },
  po: { s: 'Прилив', text: 'В начале боя получает +2 к атаке за каждый уровень вашего Прилива.', soc(C, s, m, n, x) { const k = C.tide(s); if (k) C.buff(m, 2 * k * x, 0); } },
  gb: { s: 'Кубик', text: 'В начале боя бросает кубик: столько же атаки и здоровья.', soc(C, s, m, n, x) { for (let i = 0; i < x; i++) { const k = C.dice(m, s); C.buff(m, k, k); } } },
  rb: { s: 'Скрытность', text: 'Скрытность.', kw: 'stealth' },
  gi: { s: 'Размах', text: 'Атакуя, бьёт цель и обоих её соседей.', k: 'sweep' },
  va: { s: 'Жажда', text: 'Жажда.', kw: 'thirst' },
  zo: { s: 'Стойкость', text: 'В начале боя получает +3 здоровья за уровень таверны.', soc(C, s, m, n, x) { C.buff(m, 0, 3 * n * x); } },
  na: { s: 'Рывок', text: 'В начале боя сразу атакует.', k: 'dash' },
  bu: { s: 'Заряд', text: 'Атакуя, даёт вашей туче заряд.', k: 'charge' },
  og: { s: 'Поджог', text: 'Поджог.', kw: 'fire' },
};

// чьи бонусы действуют у пары m (Всадница тысячи земель — всех фракций стола) и сколько раз (Гвардеец степи — дважды)
const bonTribes = (m, board) => {
  const s = new Set(tribesOf(CARD[m.id]));
  if (CARD[m.rd.id].allBon) for (const f of board) { for (const t of tribesOf(CARD[f.id])) s.add(t); if (f.rd) for (const t of tribesOf(CARD[f.rd.id])) s.add(t); }
  return [...s];
};
const bonX = (m) => (CARD[m.rd.id].bonX ? 2 : 1);
// бонус скакуна одной строкой — на карточку: h — на ком едут, r — id всадника
function bonShort(h, r) {
  if (CARD[r].allBon) return 'Все бонусы';
  const l = tribesOf(CARD[h.id]).map((t) => MOUNT[t].s), s = (CARD[r].bonX ? '×2 ' : '') + l.join(' и ');
  return s.length <= 12 ? s : l.length > 1 ? (CARD[r].bonX ? '×2 ' : '') + '2 бонуса' : l[0];
}
// и полностью — в окно подробностей
const bonFull = (h, r, board) => {
  const l = CARD[r].allBon && board ? bonTribes(Object.assign({ rd: { id: r } }, h.rd ? h : { id: h.id, rd: { id: r } }), board) : tribesOf(CARD[h.id]);
  return l.map((t) => `${TRIBES[t].name}: ${MOUNT[t].text.charAt(0).toLowerCase() + MOUNT[t].text.slice(1).replace(/\.$/, '')}`).join('; ') + (CARD[r].bonX ? '. Действует дважды' : '') + '.';
};

// ---------- Гроза ----------
const STORM_NEED = 5, STORM_HITS = 2;
const voltOf = (tier, volt) => 2 * (tier || 1) + (volt || 0);

const isPair = (m) => !!m.rd;
const pairsOn = (l) => l.filter(isPair);
CARD_LIST.push(
  // ---------- ЗОДЧИЕ: Постройки ----------
  { id: 'zo_fence', name: 'Частокол', tribe: 'zo', tier: 1, atk: 0, hp: 6, kw: ['build', 'taunt'], text: '' },
  { id: 'zo_watch', name: 'Сторожевая вышка', tribe: 'zo', tier: 1, atk: 0, hp: 3, kw: ['build'], text: 'Когда атакует сосед, стреляет в случайного врага: {1} урон за каждый этаж.',
    fx: { nbAtt(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, n * floorsOf(m) * (C.pw(s, 'gijom') > 1 ? 2 : 1)); } } },
  { id: 'zo_apprentice', name: 'Подмастерье зодчего', tribe: 'zo', tier: 1, atk: 2, hp: 2, text: 'После того как вы выставили Постройку, получает +{2}/+{2}.',
    fx: { afterPlay(R, m, n, p) { if (isBuild(p)) R.buff(m, 2 * n, 2 * n); } } },
  { id: 'zo_kitchen', name: 'Полевая кухня', tribe: 'zo', tier: 2, atk: 0, hp: 4, kw: ['build'], text: '<b>В конце хода:</b> соседи получают +{1}/+{1}, а с третьего этажа — +{2}/+{2}.',
    fx: { eot(R, m, n) { const k = (floorsOf(m) >= 3 ? 2 : 1) * n; for (const t of R.neighbors(m)) R.buff(t, k, k); } } },
  { id: 'zo_bell', name: 'Башня с набатом', tribe: 'zo', tier: 2, atk: 0, hp: 5, kw: ['build'], text: '<b>В начале боя:</b> соседи получают +{2}/+{1} за каждый этаж.',
    fx: { soc(C, s, m, n) { const k = n * floorsOf(m); for (const t of C.near(m)) C.buff(t, 2 * k, k); } } },
  { id: 'zo_mason', name: 'Каменщик', tribe: 'zo', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> случайная ваша Постройка вырастает на этаж. Нет Построек — сам получает +{1}/+{2}.',
    fx: { play(R, m, n) { const t = R.rand(R.P.board.filter(isBuild)); if (t) R.raise(t); else R.buff(m, n, 2 * n); } } },
  { id: 'zo_bridge', name: 'Подъёмный мост', tribe: 'zo', tier: 3, atk: 0, hp: 8, kw: ['build'], bridge: 1, text: 'Когда атакует один сосед, второй сразу атакует следом. За бой — столько раз, сколько этажей.', gtext: 'Когда атакует один сосед, второй сразу атакует следом. За бой — вдвое больше раз, чем этажей.' },
  { id: 'zo_surveyor', name: 'Землемер', tribe: 'zo', tier: 3, atk: 5, hp: 6, text: '<b>В начале хода:</b> самая низкая ваша Постройка вырастает ещё на этаж.',
    fx: { sot(R) { const t = R.P.board.filter(isBuild).reduce((b, x) => (b && floorsOf(b) <= floorsOf(x) ? b : x), null); if (t) R.raise(t); } } },
  { id: 'zo_carter', name: 'Возчик камня', tribe: 'zo', tier: 3, atk: 5, hp: 3, text: '<b>Посмертие:</b> соседи получают +{3}/+{5} до конца боя.',
    fx: { dr(C, s, m, n) { for (const t of C.nearDead(m)) C.buff(t, 3 * n, 5 * n); } } },
  { id: 'zo_bastion', name: 'Бастион', tribe: 'zo', tier: 4, atk: 0, hp: 9, kw: ['build'], cover: 2, text: 'Соседи получают на {2} урона меньше за каждый этаж, но не меньше 1.' },
  { id: 'zo_chapel', name: 'Придорожная часовня', tribe: 'zo', tier: 4, atk: 0, hp: 8, kw: ['build'], chapel: 1, text: 'Первый погибший за бой сосед возвращается: его атака прежняя, а здоровья — треть за каждый этаж.', gtext: 'Первые два погибших за бой соседа возвращаются: атака прежняя, а здоровья — треть за каждый этаж.' },
  { id: 'zo_engineer', name: 'Осадный мастер', tribe: 'zo', tier: 4, atk: 5, hp: 6, text: 'Когда ваша Постройка разрушена, обломки наносят {8} урона двум случайным врагам.',
    fx: { friendDie(C, s, m, n, d) { if (isBuild(d)) for (let i = 0; i < 2; i++) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 8 * n); } } } },
  { id: 'zo_dungeon', name: 'Темница', tribe: 'zo', tier: 5, atk: 0, hp: 6, kw: ['build'], text: '<b>В начале боя:</b> запирает врага, пока стоит: он не атакует, и его не атакуют. Один этаж — самого слабого, два — случайного, три — самого сильного.', gtext: '<b>В начале боя:</b> запирает двух врагов, пока стоит: они не атакуют, и их не атакуют. Один этаж — самых слабых, два — случайных, три — самых сильных.',
    fx: { soc(C, s, m) { const l = C.alive(1 - s).filter((x) => !C.locked(x)), f = floorsOf(m); if (l.length > 1) C.lock(m, f === 2 ? C.rand(l) : l.reduce((b, x) => ((f > 2 ? x.atk + x.hp > b.atk + b.hp : x.atk + x.hp < b.atk + b.hp) ? x : b))); } } },
  { id: 'zo_master', name: 'Мастер-строитель', tribe: 'zo', tier: 5, atk: 6, hp: 7, text: '<b>В начале хода:</b> все ваши Постройки вырастают ещё на этаж.',
    fx: { sot(R) { for (const t of R.P.board.slice()) if (isBuild(t)) R.raise(t); } } },
  { id: 'zo_ballista', name: 'Башня с баллистой', tribe: 'zo', tier: 6, atk: 0, hp: 14, kw: ['build'], text: 'Когда атакует сосед, стреляет в случайного врага: {5} урона за каждый этаж.',
    fx: { nbAtt(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 5 * n * floorsOf(m)); } } },
  { id: 'zo_citadel', name: 'Цитадель', tribe: 'zo', tier: 6, atk: 0, hp: 18, kw: ['build', 'taunt'], text: '<b>В конце хода:</b> остальные ваши существа получают +{1}/+{1}, а с третьего этажа — +{2}/+{2}.',
    fx: { eot(R, m, n) { const k = (floorsOf(m) >= 3 ? 2 : 1) * n; for (const t of R.others(m)) R.buff(t, k, k); } } },
  { id: 'zo_cathedral', name: 'Кафедральный собор', tribe: 'zo', tier: 7, atk: 0, hp: 26, kw: ['build'], save: 1, text: 'Сосед, который должен погибнуть, остаётся с 1 здоровьем. За бой — столько раз, сколько этажей.', gtext: 'Сосед, который должен погибнуть, остаётся с 1 здоровьем. За бой — вдвое больше раз, чем этажей.' },
  { id: 'zo_architect', name: 'Великий зодчий', tribe: 'zo', tier: 7, atk: 9, hp: 11, flUp: 1, text: 'Ваши Постройки растут до пяти этажей — и сразу по два за ход.' },
  { id: 'tk_wall', name: 'Крепостная стена', tribe: 'zo', tier: 1, atk: 0, hp: 4, kw: ['build', 'taunt'], token: true, text: '' },

  // ---------- НАЕЗДНИКИ: Верхом ----------
  { id: 'na_pony', name: 'Степной пони', tribe: 'na', tier: 1, atk: 3, hp: 3, text: '' },
  { id: 'na_squire', name: 'Юный наездник', tribe: 'na', tier: 1, atk: 1, hp: 2, kw: ['ride'], text: '' },
  { id: 'na_groom', name: 'Конюх', tribe: 'na', tier: 1, atk: 2, hp: 3, text: 'Когда вы сажаете всадника верхом, пара получает +{2}/+{2}.',
    fx: { mounted(R, m, n, h) { R.buff(h, 2 * n, 2 * n); } } },
  { id: 'na_scout', name: 'Разведчик степи', tribe: 'na', tier: 2, atk: 2, hp: 2, kw: ['ride'], offRush: 1, flat: true, text: 'Сойдя со скакуна в бою, сразу атакует.' },
  { id: 'na_saddler', name: 'Шорник', tribe: 'na', tier: 2, atk: 2, hp: 4, text: '<b>В конце хода:</b> ваши пары получают +{1}/+{1}.',
    fx: { eot(R, m, n) { for (const t of pairsOn(R.P.board)) R.buff(t, n, n); } } },
  { id: 'na_lancer', name: 'Конный копейщик', tribe: 'na', tier: 2, atk: 2, hp: 2, kw: ['ride'], charge1: 1, flat: true, text: 'Первая его атака за бой — без ответного урона.' },
  { id: 'na_warhorse', name: 'Боевой конь', tribe: 'na', tier: 3, atk: 5, hp: 5, text: 'Когда на него садится всадник, получает ещё +{3}/+{3}.',
    fx: { mounted(R, m, n, h) { if (h === m) R.buff(m, 3 * n, 3 * n); } } },
  { id: 'na_shield', name: 'Щитоносец в седле', tribe: 'na', tier: 3, atk: 1, hp: 2, kw: ['ride', 'shield'], text: '' },
  { id: 'na_banner', name: 'Знаменосец конницы', tribe: 'na', tier: 3, atk: 4, hp: 4, text: '<b>В начале боя:</b> ваши пары получают +{4}/+{4}.',
    fx: { soc(C, s, m, n) { for (const t of pairsOn(C.alive(s))) C.buff(t, 4 * n, 4 * n); } } },
  { id: 'na_archer', name: 'Конный лучник', tribe: 'na', tier: 4, atk: 3, hp: 3, kw: ['ride'], text: 'После своей атаки наносит {4} урона случайному врагу.',
    fx: { afterAtt(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 4 * n); } } },
  { id: 'na_herd', name: 'Хозяйка табуна', tribe: 'na', tier: 4, atk: 7, hp: 7, text: '<b>Посмертие:</b> призывает двух Степных пони {3}/{3}.',
    fx: { dr(C, s, m) { C.summonFor(s, m, 'na_pony', 0, 2); } } },
  { id: 'na_tamer', name: 'Объездчик', tribe: 'na', tier: 4, atk: 5, hp: 6, text: '<b>Клич:</b> <b>Раскопки:</b> существо Наездников.',
    fx: { play(R) { R.discover({ tribe: 'na' }); } } },
  { id: 'na_guard', name: 'Гвардеец степи', tribe: 'na', tier: 5, atk: 5, hp: 5, kw: ['ride'], bonX: 1, flat: true, text: 'Бонус скакуна у этой пары действует дважды, а ещё пара получает Щит.' },
  { id: 'na_chief', name: 'Предводитель наездников', tribe: 'na', tier: 5, atk: 7, hp: 8, text: 'Когда ваш всадник сходит со скакуна в бою, все ваши существа получают +{3}/+{3} до конца боя.',
    fx: { offed(C, s, m, n) { for (const t of C.alive(s)) C.buff(t, 3 * n, 3 * n); } } },
  { id: 'na_lord', name: 'Владыка степи', tribe: 'na', tier: 6, atk: 7, hp: 7, kw: ['ride'], hop: 1, flat: true, text: 'Когда его скакун погибает, пересаживается на соседа, если тот без всадника.' },
  { id: 'na_trainer', name: 'Старая наездница', tribe: 'na', tier: 6, atk: 8, hp: 10, text: '<b>В конце хода:</b> ваши пары получают +{5}/+{5}.',
    fx: { eot(R, m, n) { for (const t of pairsOn(R.P.board)) R.buff(t, 5 * n, 5 * n); } } },
  { id: 'na_herdqueen', name: 'Повелительница табунов', tribe: 'na', tier: 7, atk: 10, hp: 11, text: '<b>В начале боя:</b> на каждое ваше существо без всадника садится Юный наездник 5/5.', gtext: '<b>В начале боя:</b> на каждое ваше существо без всадника садится Юный наездник 10/10.',
    fx: { soc(C, s, m) { const k = m.g ? 2 : 1; if (m.cnt) return; m.cnt = 1; for (const t of C.alive(s)) if (canCarry(t)) C.seat(t, { id: 'na_squire', atk: 5 * k, hp: 5 * k, g: 0, kw: { ride: 1 }, dr: [] }); } } },
  { id: 'na_first', name: 'Всадница тысячи земель', tribe: 'na', tier: 7, atk: 10, hp: 10, kw: ['ride'], allBon: 1, flat: true, text: 'У её пары действуют бонусы скакунов всех фракций, какие есть на вашем столе.' },

  // ---------- ПОВЕЛИТЕЛИ БУРИ: Гроза ----------
  { id: 'bu_spark', name: 'Искорка', tribe: 'bu', tier: 1, atk: 2, hp: 1, text: '<b>Посмертие:</b> ваша туча получает ещё {1} заряд.',
    fx: { dr(C, s, m, n) { C.charge(s, n, m); } } },
  { id: 'bu_kite', name: 'Запускатель змеев', tribe: 'bu', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> ваша молния навсегда сильнее на {1}.',
    fx: { play(R, m, n) { R.volt(n); } } },
  { id: 'bu_pupil', name: 'Ученица громовника', tribe: 'bu', tier: 1, atk: 1, hp: 4, text: '<b>В начале боя:</b> ваша туча получает {1} заряд.',
    fx: { soc(C, s, m, n) { C.charge(s, n, m); } } },
  { id: 'bu_rod', name: 'Громоотвод', tribe: 'bu', tier: 2, atk: 1, hp: 7, kw: ['taunt'], text: 'Когда получает урон, даёт вашей туче {1} заряд.',
    fx: { hurt(C, s, m, n) { C.charge(s, n, m); } } },
  { id: 'bu_drummer', name: 'Барабанщик грома', tribe: 'bu', tier: 2, atk: 3, hp: 4, text: 'После вашей молнии получает +{3}/+{3} до конца боя.',
    fx: { bolt(C, s, m, n) { C.buff(m, 3 * n, 3 * n); } } },
  { id: 'bu_herder', name: 'Пастушка туч', tribe: 'bu', tier: 2, atk: 2, hp: 4, text: 'После вашей молнии навсегда получает +{1}/+{1}.',
    fx: { bolt(C, s, m, n) { C.perm(m, n, n); } } },
  { id: 'bu_wolf', name: 'Грозовой волк', tribe: 'bu', tier: 3, atk: 5, hp: 4, text: 'После своей атаки даёт вашей туче {1} заряд.',
    fx: { afterAtt(C, s, m, n) { C.charge(s, n, m); } } },
  { id: 'bu_weather', name: 'Погодная ведунья', tribe: 'bu', tier: 3, atk: 3, hp: 5, text: '<b>В начале хода:</b> ваша молния навсегда сильнее на {1}.',
    fx: { sot(R, m, n) { R.volt(n); } } },
  { id: 'bu_rain', name: 'Дух дождя', tribe: 'bu', tier: 3, atk: 4, hp: 6, text: 'После вашей молнии ваши существа восстанавливают по {4} здоровья.',
    fx: { bolt(C, s, m, n) { for (const t of C.alive(s)) C.heal(t, 4 * n); } } },
  { id: 'bu_petrel', name: 'Буревестник', tribe: 'bu', tier: 4, atk: 4, hp: 2, kw: ['stealth'], text: '<b>Посмертие:</b> сразу бьёт ваша молния.',
    fx: { dr(C, s, m, n) { C.bolt(s, m); } } },
  { id: 'bu_knight', name: 'Наэлектризованный рыцарь', tribe: 'bu', tier: 4, atk: 6, hp: 6, kw: ['shield'], text: 'После вашей молнии снова получает Щит.', flat: true,
    fx: { bolt(C, s, m) { C.give(m, 'shield'); } } },
  { id: 'bu_caller', name: 'Призыватель гроз', tribe: 'bu', tier: 4, atk: 4, hp: 7, text: '<b>В начале боя:</b> ваша туча получает {2} заряда. После вашей молнии она навсегда сильнее на {1}, но не чаще двух раз за бой.',
    fx: { soc(C, s, m, n) { C.charge(s, 2 * n, m); }, bolt(C, s, m, n) { if ((m.cnt || 0) < (m.g ? 4 : 2)) { m.cnt = (m.cnt || 0) + 1; C.voltUp(s, n, m); } } } },
  { id: 'bu_twin', name: 'Заклинатель молний', tribe: 'bu', tier: 5, atk: 6, hp: 8, boltN: 2, text: 'Ваша молния бьёт ещё по {2} врагам.' },
  { id: 'bu_keeper', name: 'Смотрительница бури', tribe: 'bu', tier: 5, atk: 5, hp: 9, text: '<b>В конце хода:</b> ваша молния навсегда сильнее на {2}.',
    fx: { eot(R, m, n) { R.volt(2 * n); } } },
  { id: 'bu_lord', name: 'Повелитель бури', tribe: 'bu', tier: 6, atk: 8, hp: 10, needLess: 1, text: 'Вашей молнии нужно на {1} заряд меньше (но не меньше двух).' },
  { id: 'bu_queen', name: 'Королева грома', tribe: 'bu', tier: 6, atk: 8, hp: 9, text: 'После вашей молнии ваши существа получают +{3}/+{3} до конца боя.',
    fx: { bolt(C, s, m, n) { for (const t of C.alive(s)) C.buff(t, 3 * n, 3 * n); } } },
  { id: 'bu_heart', name: 'Сердце бури', tribe: 'bu', tier: 7, atk: 10, hp: 13, boltAll: 1, text: 'Ваша молния бьёт всех врагов.' },
  { id: 'bu_eternal', name: 'Вечная гроза', tribe: 'bu', tier: 7, atk: 11, hp: 11, attCharge: 1, text: 'Каждая атака в бою, ваша или чужая, даёт вашей туче {1} заряд.' },

  // ---------- ОГНЕПОКЛОННИКИ: Огонь ----------
  { id: 'og_novice', name: 'Огненный послушник', tribe: 'og', tier: 1, atk: 2, hp: 3, kw: ['fire'], text: '' },
  { id: 'og_torch', name: 'Факельщик', tribe: 'og', tier: 1, atk: 2, hp: 2, text: '<b>В начале боя:</b> поджигает случайного врага: огонь {2}.',
    fx: { soc(C, s, m, n) { C.ignite(m, C.rand(C.alive(1 - s)), 2 * n); } } },
  { id: 'og_lizard', name: 'Угольная ящерка', tribe: 'og', tier: 1, atk: 1, hp: 4, text: 'Кто её атакует, загорается: огонь {2}.',
    fx: { atd(C, s, m, n, a) { C.ignite(m, a, 2 * n); } } },
  { id: 'og_candle', name: 'Хранительница свечи', tribe: 'og', tier: 2, atk: 2, hp: 4, text: 'Когда погибает горящий враг, навсегда получает +{1}/+{1}.',
    fx: { burnt(C, s, m, n) { C.perm(m, n, n); } } },
  { id: 'og_oil', name: 'Разливатель масла', tribe: 'og', tier: 2, atk: 4, hp: 2, text: '<b>Посмертие:</b> поджигает двух случайных врагов: огонь {3}.',
    fx: { dr(C, s, m, n) { for (const t of C.some(1 - s, 2)) C.ignite(m, t, 3 * n); } } },
  { id: 'og_coal', name: 'Угольщик', tribe: 'og', tier: 2, atk: 3, hp: 4, fireUp: 2, text: 'Ваш огонь сильнее на {2}.' },
  { id: 'og_dancer', name: 'Танцовщица с огнём', tribe: 'og', tier: 3, atk: 5, hp: 6, text: 'Атакуя, поджигает цель и её соседей: огонь {3}.',
    fx: { att(C, s, m, n, t) { for (const x of [t].concat(C.near(t))) C.ignite(m, x, 3 * n); } } },
  { id: 'og_salam', name: 'Саламандра', tribe: 'og', tier: 3, atk: 6, hp: 4, kw: ['fire'], text: 'Когда погибает горящий враг, получает +{3}/+{3} до конца боя.',
    fx: { burnt(C, s, m, n) { C.buff(m, 3 * n, 3 * n); } } },
  { id: 'og_priest', name: 'Жрец очага', tribe: 'og', tier: 3, atk: 3, hp: 5, text: '<b>В конце хода:</b> два случайных других ваших Огнепоклонника получают +{2}/+{2}.',
    fx: { eot(R, m, n) { const l = R.others(m, (x) => isTribe(x, 'og')); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.buff(t, 2 * n, 2 * n); } } } },
  { id: 'og_bomb', name: 'Живой факел', tribe: 'og', tier: 4, atk: 6, hp: 3, kw: ['fire'], text: '<b>Посмертие:</b> поджигает всех врагов: огонь {3}.',
    fx: { dr(C, s, m, n) { for (const t of C.alive(1 - s)) C.ignite(m, t, 3 * n); } } },
  { id: 'og_ash', name: 'Собирательница пепла', tribe: 'og', tier: 4, atk: 5, hp: 6, text: 'Когда погибает горящий враг, случайный ваш Огнепоклонник навсегда получает +{2}/+{2}.',
    fx: { burnt(C, s, m, n) { C.perm(C.rand(C.alive(s).filter((x) => isTribe(x, 'og'))), 2 * n, 2 * n); } } },
  { id: 'og_alarm', name: 'Раздуватель пожаров', tribe: 'og', tier: 4, atk: 5, hp: 6, spread: 3, text: 'Переходя на соседей, ваш огонь становится сильнее на {3}.' },
  { id: 'og_bird', name: 'Огненная птица', tribe: 'og', tier: 5, atk: 6, hp: 5, kw: ['fire', 'reborn'], text: 'Возродившись, поджигает всех врагов: огонь {5}.',
    fx: { reborned(C, s, m, n, t) { if (t === m) for (const x of C.alive(1 - s)) C.ignite(m, x, 5 * n); } } },
  { id: 'og_pyre', name: 'Повелительница костров', tribe: 'og', tier: 5, atk: 6, hp: 9, burnWeak: 1, flat: true, text: 'Горящие враги, атакуя, наносят вдвое меньше урона.' },
  { id: 'og_high', name: 'Верховная жрица огня', tribe: 'og', tier: 6, atk: 7, hp: 9, text: '<b>В конце хода:</b> ваши Огнепоклонники получают +{3}/+{3}.',
    fx: { eot(R, m, n) { for (const t of R.P.board) if (isTribe(t, 'og')) R.buff(t, 3 * n, 3 * n); } } },
  { id: 'og_volcano', name: 'Огнедышащая гора', tribe: 'og', tier: 6, atk: 8, hp: 12, kw: ['fire'], text: '<b>В начале боя:</b> поджигает всех врагов: огонь {5}.',
    fx: { soc(C, s, m, n) { for (const t of C.alive(1 - s)) C.ignite(m, t, 5 * n); } } },
  { id: 'og_flame', name: 'Первое пламя', tribe: 'og', tier: 7, atk: 10, hp: 12, kw: ['fire'], burnAll: 1, flat: true, text: 'Все горящие враги страдают после каждой атаки в бою, и лечение не тушит ваш огонь.' },
  { id: 'og_sun', name: 'Дитя солнца', tribe: 'og', tier: 7, atk: 12, hp: 10, text: 'Атакуя, поджигает всех врагов: огонь — половина его атаки.', flat: true,
    fx: { att(C, s, m) { if (m.fa === C.attN) return; m.fa = C.attN; for (const t of C.alive(1 - s)) C.ignite(m, t, Math.ceil(m.atk / 2)); } } },

  // ---------- ДВОЙНЫЕ ----------
  { id: 'dd_castle', name: 'Рыцарский замок', tribe: 'zo', tribe2: 'gr', tier: 5, atk: 0, hp: 12, kw: ['build'], text: 'После каждого вашего Клича соседи получают +{2}/+{2}, а с третьего этажа — +{3}/+{3}.',
    fx: { afterPlay(R, m, n, p) { if (CARD[p.id].fx.play) { const k = (floorsOf(m) >= 3 ? 3 : 2) * n; for (const t of R.neighbors(m)) R.buff(t, k, k); } } } },
  { id: 'dd_gatehouse', name: 'Гномья надвратная башня', tribe: 'zo', tribe2: 'cn', tier: 3, atk: 0, hp: 10, kw: ['build', 'taunt', 'stone'], text: '' },
  { id: 'dd_market', name: 'Рыночная площадь', tribe: 'zo', tribe2: 'me', tier: 4, atk: 0, hp: 10, kw: ['build'], text: '<b>В начале хода,</b> если этажей уже три, куёт случайную вещь.',
    fx: { sot(R, m) { if (floorsOf(m) >= 3) R.forgeRand(); } } },
  { id: 'dd_crypt', name: 'Фамильный склеп', tribe: 'zo', tribe2: 'jp', tier: 3, atk: 0, hp: 8, kw: ['build'], text: '<b>Посмертие:</b> призывает Скелетов {4}/{4} — столько, сколько этажей.', gtext: '<b>Посмертие:</b> призывает Скелетов 8/8 — столько, сколько этажей.', flat: true,
    fx: { dr(C, s, m) { if (m.cr && m.g) { m.cr = 0; return; } m.cr = 1; const k = m.g ? 8 : 4; C.summonFor(s, m, 'tk_hito', 0, floorsOf(m), false, (t) => { t.atk = k; t.hp = k; t.mhp = k; }); } } },
  { id: 'dd_beacon', name: 'Огненный маяк', tribe: 'zo', tribe2: 'og', tier: 3, atk: 0, hp: 8, kw: ['build'], text: 'Когда атакует сосед, поджигает его цель: огонь {1} за каждый этаж.',
    fx: { nbAtt(C, s, m, n, x) { C.ignite(m, x.t, n * floorsOf(m)); } } },
  { id: 'dd_stable', name: 'Королевская конюшня', tribe: 'zo', tribe2: 'na', tier: 4, atk: 0, hp: 8, kw: ['build'], text: '<b>В конце хода:</b> соседи получают +{1}/+{1}, а соседние пары — ещё столько, сколько этажей.',
    fx: { eot(R, m, n) { for (const t of R.neighbors(m)) { const k = n + (t.rd ? n * floorsOf(m) : 0); R.buff(t, k, k); } } } },
  { id: 'dd_wolfrider', name: 'Волчья наездница', tribe: 'na', tribe2: 'in', tier: 3, atk: 2, hp: 2, kw: ['ride', 'hunt'], text: '' },
  { id: 'dd_elkrider', name: 'Всадница оленя', tribe: 'na', tribe2: 'sl', tier: 3, atk: 2, hp: 2, kw: ['ride'], text: '<b>В начале хода</b> получает +{1}/+{1} — и пешей, и верхом.',
    fx: { sot(R, m, n) { R.buff(m, n, n); } } },
  { id: 'dd_jouster', name: 'Рыцарь на турнире', tribe: 'na', tribe2: 'gr', tier: 4, atk: 2, hp: 3, kw: ['ride', 'shield'], text: '<b>Клич:</b> если вы посадили его верхом, скакун получает +{2}/+{2}.',
    fx: { play(R, m, n) { if (m.rd) R.buff(m, 2 * n, 2 * n); } } },
  { id: 'dd_drakerider', name: 'Драконья всадница', tribe: 'na', tribe2: 'pe', tier: 5, atk: 4, hp: 4, kw: ['ride'], text: '<b>Клич:</b> поглощает случайное существо из витрины — вместе со скакуном.',
    fx: { play(R, m) { R.consume(m); } } },
  { id: 'dd_nightrider', name: 'Ночной всадник', tribe: 'na', tribe2: 'va', tier: 3, atk: 2, hp: 2, kw: ['ride', 'thirst'], text: '' },
  { id: 'dd_stormcap', name: 'Штормовой капитан', tribe: 'bu', tribe2: 'po', tier: 4, atk: 4, hp: 5, text: '<b>В начале боя:</b> ваша туча получает столько зарядов, каков ваш Прилив.', flat: true,
    fx: { soc(C, s, m) { if (!m.cnt) { m.cnt = 1; C.charge(s, C.tide(s), m); } } } },
  { id: 'dd_stormmage', name: 'Маг бури', tribe: 'bu', tribe2: 'ce', tier: 3, atk: 3, hp: 4, text: 'После первого вашего заклинания за ход ваша молния навсегда сильнее на {1}.',
    fx: { cast(R, m, n) { if (R.P.castN === 1) R.volt(n); } } },
  { id: 'dd_thunderjarl', name: 'Громовой ярл', tribe: 'bu', tribe2: 'no', tier: 4, atk: 5, hp: 3, kw: ['last'], text: '<b>Посмертие:</b> ваша туча получает ещё {1} заряд.',
    fx: { dr(C, s, m, n) { C.charge(s, n, m); } } },
  { id: 'dd_stormgiant', name: 'Грозовой великан', tribe: 'bu', tribe2: 'gi', tier: 5, atk: 10, hp: 11, kw: ['big'], text: 'После вашей молнии сразу атакует.', flat: true,
    fx: { bolt(C, s, m) { C.rush(m); } } },
  { id: 'dd_goblinrod', name: 'Гоблин-громоотвод', tribe: 'bu', tribe2: 'gb', tier: 2, atk: 1, hp: 4, text: 'Когда получает урон, бросает кубик: на удаче сразу бьёт ваша молния.',
    fx: { hurt(C, s, m) { if (C.dice(m, s) >= DICE_LUCK) C.bolt(s, m); } } },
  { id: 'dd_firewyrm', name: 'Огненный змей', tribe: 'og', tribe2: 'pe', tier: 4, atk: 6, hp: 5, kw: ['fire'], text: '<b>Клич:</b> поглощает случайное существо из витрины.',
    fx: { play(R, m) { R.consume(m); } } },
  { id: 'dd_pyrewitch', name: 'Ведьма костра', tribe: 'og', tribe2: 'az', tier: 3, atk: 3, hp: 4, kw: ['fire'], text: 'После вашей жертвы (и продажи) получает +{1}/+{1}.',
    fx: { sacr(R, m, n) { R.buff(m, n, n); } } },
  { id: 'dd_arsonist', name: 'Поджигатель', tribe: 'og', tribe2: 'rb', tier: 4, atk: 3, hp: 3, kw: ['amb'], text: 'Выходя из Засады, поджигает всех врагов: огонь {2}.',
    fx: { amb(C, s, m, n) { for (const t of C.alive(1 - s)) C.ignite(m, t, 2 * n); } } },
  { id: 'dd_magmasmith', name: 'Кузнец подземного огня', tribe: 'og', tribe2: 'cn', tier: 4, atk: 6, hp: 6, kw: ['fire', 'stone'], text: '' },

  // ---------- призванные силами героев ----------
  { id: 'tk_beast', name: 'Лесной зверь', tribe: 'sl', tier: 1, atk: 2, hp: 2, token: true, text: '' },
  { id: 'tk_eggdrake', name: 'Дракон из яйца', tribe: 'pe', tier: 1, atk: 2, hp: 2, token: true, text: '' },
);

// ---------- заклинания фракций ----------
SPELL_LIST.push(
  { id: 'sp_scaffold', name: 'Строительные леса', tr: 'zo', tier: 2, cost: 1, text: 'Выбранная Постройка вырастает на этаж и получает +0/+2.',
    tg: (P, m) => isBuild(m), tgWhy: 'Нужна Постройка на столе', can: (P) => (P.board.some(isBuild) ? '' : 'Нужна Постройка на столе'), cast(R, t) { R.raise(t); R.buff(t, 0, 2); } },
  { id: 'sp_masonry', name: 'Укрепить стены', tr: 'zo', tier: 3, cost: 2, text: 'Крайние существа на вашем столе — слева и справа — получают +2/+4.',
    can: (P) => (P.board.length ? '' : 'Нужно существо на столе'), cast(R) { for (const t of new Set([R.P.board[0], R.P.board[R.P.board.length - 1]])) R.buff(t, 2, 4); } },
  { id: 'sp_saddle', name: 'Новобранец в седле', tr: 'na', tier: 2, cost: 2, text: 'Кладёт в вашу руку Юного наездника 1/2 (<b>Верхом</b>), и он получает +2/+2.',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { const t = R.bring('na_squire'); if (t) R.buff(t, 2, 2); } },
  { id: 'sp_gallop', name: 'Галоп', tr: 'na', tier: 3, cost: 2, text: 'Ваши пары — всадники верхом со скакунами — получают +3/+3.',
    can: (P) => (P.board.some(isPair) ? '' : 'Нет ни одного всадника верхом'), cast(R) { for (const t of pairsOn(R.P.board)) R.buff(t, 3, 3); } },
  { id: 'sp_jar', name: 'Гроза в кувшине', tr: 'bu', tier: 2, cost: 1, text: 'Ваша молния навсегда сильнее на 2.', cast(R) { R.volt(2); } },
  { id: 'sp_tempest', name: 'Буря столетия', tr: 'bu', tier: 4, cost: 3, text: 'Ваша молния навсегда сильнее на 3, а ваши Повелители бури получают +2/+2.',
    cast(R) { R.volt(3); for (const t of R.P.board) if (isTribe(t, 'bu')) R.buff(t, 2, 2); } },
  { id: 'sp_torch', name: 'Зажечь факел', tr: 'og', tier: 3, cost: 2, text: 'Выбранное существо без <b>Поджога</b> получает его и +2/+1.',
    tg: (P, m) => !m.kw.fire && !isBuild(m), tgWhy: 'Нужно существо без Поджога', can: (P) => (P.board.some((m) => !m.kw.fire && !isBuild(m)) ? '' : 'Нужно существо без Поджога'), cast(R, t) { R.give(t, 'fire'); R.buff(t, 2, 1); } },
  { id: 'sp_bonfire', name: 'Большой костёр', tr: 'og', tier: 4, cost: 3, text: 'Ваши существа с <b>Поджогом</b> получают +3/+3.',
    can: (P) => (P.board.some((m) => m.kw.fire) ? '' : 'Нет существ с Поджогом'), cast(R) { for (const t of R.P.board) if (t.kw.fire) R.buff(t, 3, 3); } },
  // «Кот в мешке» — только у Фитиля: в обычной витрине не бывает
  { id: 'sp_bag', name: 'Кот в мешке', tier: 1, cost: 2, hid: true, text: 'Вы получаете в руку случайное существо уровня вашей таверны.',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R, t) { R.drawTo(R.P.tier); } },
);
