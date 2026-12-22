// ===================== ДАННЫЕ, часть 2: Нежить, Ковен, нейтральные, новые существа старых фракций,
// заклинания таверны и новые герои (обновление 14.12.2026) =====================
// Устройство эффектов — как в 05-data.js. Новые возможности найма (R): summon (призвать), left (существо слева),
// sacrifice (принести в жертву), bank (золото на следующий ход), cheap (скидка на покупку), freeRoll (бесплатные
// обновления), upDisc (скидка на улучшение), discover (Раскопки). В бою (C): left, kill (уничтожить своё существо).

const isTr = (t) => (x) => CARD[x.id].tribe === t;
// существо слева приносится в жертву; вернёт его (или null)
function sacLeft(R, m) { const t = R.left(m); return t && R.sacrifice(t) ? t : null; }

CARD_LIST.push(
  // ---------- НЕЖИТЬ: призыв и рост от призванных ----------
  { id: 'jp_kodama', name: 'Могильщик', tribe: 'jp', tier: 1, atk: 2, hp: 4, text: '<b>Клич:</b> призывает Скелета {1}/{1}.',
    fx: { play(R, m, n) { R.summon('tk_hito', n > 1, m); } } },
  { id: 'jp_tanuki', name: 'Голодный упырь', tribe: 'jp', tier: 1, atk: 3, hp: 3, text: 'Когда вы призываете другое существо, получает +{1}/+{1}.',
    fx: { sumR(R, m, n) { R.buff(m, n, n); }, sum(C, s, m, n) { C.buff(m, n, n); } } },
  { id: 'jp_kappa', name: 'Костяной барабанщик', tribe: 'jp', tier: 1, atk: 2, hp: 3, text: '<b>В начале боя:</b> призывает двух Скелетов {1}/{1}.',
    fx: { soc(C, s, m, n) { C.trig(m); C.summonFor(s, m, 'tk_hito', n > 1, 2); } } },
  { id: 'jp_komainu', name: 'Мёртвый псарь', tribe: 'jp', tier: 2, atk: 3, hp: 4, kw: ['taunt'], text: '<b>Клич:</b> призывает Костяного пса {2}/{4} с Провокацией.',
    fx: { play(R, m, n) { R.summon('tk_inu', n > 1, m); } } },
  { id: 'jp_kitsune', name: 'Старый склеп', tribe: 'jp', tier: 2, atk: 3, hp: 6, text: 'Получив урон и выжив, призывает Скелета {1}/{1}.',
    fx: { hurt(C, s, m, n) { C.summonFor(s, m, 'tk_hito', n > 1); } } },
  { id: 'jp_zashiki', name: 'Свежая могила', tribe: 'jp', tier: 2, atk: 3, hp: 5, text: '<b>В конце хода:</b> призывает Скелета {1}/{1}, а если стол полон — другое случайное ваше существо Нежити получает +{1}/+{1}.',
    fx: { eot(R, m, n) { if (!R.summon('tk_hito', n > 1, m)) R.buff(R.rand(R.others(m, isTr('jp'))), n, n); } } },
  { id: 'jp_tengu', name: 'Некромант', tribe: 'jp', tier: 3, atk: 4, hp: 7, text: 'Когда вы призываете другое существо, оно получает +{2}/+{2}.',
    fx: { sumR(R, m, n, t) { R.buff(t, 2 * n, 2 * n); }, sum(C, s, m, n, t) { if (live(t)) C.buff(t, 2 * n, 2 * n); } } },
  { id: 'jp_nekomata', name: 'Раздутый мертвец', tribe: 'jp', tier: 3, atk: 5, hp: 5, text: '<b>Посмертие:</b> призывает двух Скелетов {2}/{2}.',
    fx: { dr(C, s, m, n) { for (const t of C.summonFor(s, m, 'tk_hito', n > 1, 2)) C.buff(t, n, n); } } },
  { id: 'jp_tsukumo', name: 'Груда костей', tribe: 'jp', tier: 3, atk: 4, hp: 5, merge: true, mdr: 'hito', text: '<b>Слияние.</b> <b>Посмертие:</b> призывает Скелета {1}/{1}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_hito', n > 1); } } },
  { id: 'jp_raiju', name: 'Банши', tribe: 'jp', tier: 4, atk: 6, hp: 7, text: 'Когда в бою вы призываете другое существо, наносит {3} урона случайному существу противника.',
    fx: { sum(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 3 * n); } } },
  { id: 'jp_nue', name: 'Костяной колосс', tribe: 'jp', tier: 4, atk: 6, hp: 6, text: '<b>Посмертие:</b> призывает трёх Скелетов {2}/{2}.',
    fx: { dr(C, s, m, n) { for (const t of C.summonFor(s, m, 'tk_hito', n > 1, 3)) C.buff(t, n, n); } } },
  { id: 'jp_ryujin', name: 'Лич', tribe: 'jp', tier: 5, atk: 7, hp: 8, text: '<b>В конце хода:</b> призывает трёх Скелетов {1}/{1}; за каждого, кому не хватило места, ваши существа Нежити получают +{1}/+{1}.',
    fx: { eot(R, m, n) { for (let i = 0; i < 3; i++) if (!R.summon('tk_hito', n > 1, m)) for (const t of R.P.board) if (CARD[t.id].tribe === 'jp') R.buff(t, n, n); } } },
  { id: 'jp_umibozu', name: 'Повелитель нежити', tribe: 'jp', tier: 5, atk: 7, hp: 9, text: 'Когда вы призываете другое существо, ваши существа Нежити получают +{1}/+{1}.',
    fx: { sumR(R, m, n) { for (const t of R.P.board) if (CARD[t.id].tribe === 'jp') R.buff(t, n, n); }, sum(C, s, m, n) { for (const t of C.alive(s)) if (CARD[t.id].tribe === 'jp') C.buff(t, n, n); } } },
  { id: 'jp_orochi', name: 'Костяной дракон', tribe: 'jp', tier: 6, atk: 7, hp: 8, text: '<b>Посмертие:</b> призывает трёх Зомби {3}/{3}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_orochi', n > 1, 3); } } },
  { id: 'jp_kirin', name: 'Верховный лич', tribe: 'jp', tier: 6, atk: 8, hp: 9, text: 'Когда вы призываете другое существо, ваши существа получают +{1}/+{1}.',
    fx: { sumR(R, m, n) { for (const x of R.P.board) R.buff(x, n, n); }, sum(C, s, m, n) { for (const x of C.alive(s)) C.buff(x, n, n); } } },

  // ---------- КОВЕН: жертвы ради силы и золота ----------
  { id: 'az_eagle', name: 'Ведьмин ворон', tribe: 'az', tier: 1, atk: 2, hp: 3, text: 'После вашей жертвы получает +{1}/+{1}.',
    fx: { sacr(R, m, n) { R.buff(m, n, n); } } },
  { id: 'az_ahuizotl', name: 'Чёрный кот', tribe: 'az', tier: 1, atk: 2, hp: 2, text: '<b>Жертва:</b> случайное ваше существо получает +{2}/+{2}.',
    fx: { gone(R, m, n) { const t = R.rand(R.others(m)); if (t) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'az_novice', name: 'Ученица ведьмы', tribe: 'az', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> приносит в жертву ваше существо слева от себя и получает его атаку и здоровье.',
    gtext: '<b>Клич:</b> приносит в жертву ваше существо слева от себя и получает вдвое больше его атаки и здоровья.',
    fx: { play(R, m, n) { const l = R.left(m); if (!l) return; const a = l.atk, h = l.hp; if (R.sacrifice(l)) R.buff(m, a * n, h * n); } } },
  { id: 'az_priest', name: 'Гадалка', tribe: 'az', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> приносит в жертву ваше существо слева от себя — вы получаете {2} золотых.',
    fx: { play(R, m, n) { if (sacLeft(R, m)) R.gold(2 * n); } } },
  { id: 'az_jaguar', name: 'Жаба-фамильяр', tribe: 'az', tier: 2, atk: 3, hp: 4, text: '<b>Жертва:</b> ваши существа Ковена получают +{1}/+{1}.',
    fx: { gone(R, m, n) { for (const t of R.others(m, isTr('az'))) R.buff(t, n, n); } } },
  { id: 'az_pochteca', name: 'Торговка зельями', tribe: 'az', tier: 2, atk: 2, hp: 3, text: '<b>Жертва:</b> в следующем ходу вы получаете ещё {2} золотых.',
    fx: { gone(R, m, n) { R.bank(2 * n); } } },
  { id: 'az_highpriest', name: 'Старшая ведьма', tribe: 'az', tier: 3, atk: 3, hp: 4, text: 'После вашей жертвы другие ваши существа Ковена получают +{1}/+{1}.',
    fx: { sacr(R, m, n) { for (const t of R.others(m, isTr('az'))) R.buff(t, n, n); } } },
  { id: 'az_xolotl', name: 'Демон-душеед', tribe: 'az', tier: 3, atk: 4, hp: 4, text: '<b>В начале боя:</b> уничтожает ваше существо слева от себя и получает его атаку и здоровье.',
    gtext: '<b>В начале боя:</b> уничтожает ваше существо слева от себя и получает вдвое больше его атаки и здоровья.',
    fx: { soc(C, s, m, n) { const t = C.left(m); if (!t) return; C.trig(m); const a = t.atk, h = t.hp; C.kill(m, t); C.buff(m, a * n, h * n); } } },
  { id: 'az_tzitzimitl', name: 'Призванный бес', tribe: 'az', tier: 3, atk: 4, hp: 3, text: '<b>Клич:</b> приносит в жертву ваше существо слева от себя — другие ваши существа получают +{1}/+{1}.',
    fx: { play(R, m, n) { if (sacLeft(R, m)) for (const t of R.others(m)) R.buff(t, n, n); } } },
  { id: 'az_obsidian', name: 'Гадюка', tribe: 'az', tier: 4, atk: 3, hp: 4, kw: ['poison'], text: '<b>Жертва:</b> случайное ваше существо без Яда получает Яд.',
    gtext: '<b>Жертва:</b> два случайных ваших существа без Яда получают Яд.',
    fx: { gone(R, m, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.others(m, (x) => !x.kw.poison)); if (t) R.give(t, 'poison'); } } } },
  { id: 'az_quetzal', name: 'Горгулья', tribe: 'az', tier: 4, atk: 4, hp: 5, kw: ['shield'], text: 'После вашей жертвы получает +{2}/+{1}.',
    fx: { sacr(R, m, n) { R.buff(m, 2 * n, n); } } },
  { id: 'az_huitzil', name: 'Ведьма шабаша', tribe: 'az', tier: 5, atk: 5, hp: 6, text: 'После вашей жертвы ваши существа Ковена получают +{1}/+{1}.',
    fx: { sacr(R, m, n) { for (const t of R.P.board) if (CARD[t.id].tribe === 'az') R.buff(t, n, n); } } },
  { id: 'az_mictlan', name: 'Чернокнижник', tribe: 'az', tier: 5, atk: 4, hp: 7, text: 'Ваши <b>Жертвы</b> срабатывают ещё раз.', gtext: 'Ваши <b>Жертвы</b> срабатывают ещё 2 раза.' },
  { id: 'az_coatlicue', name: 'Праматерь ведьм', tribe: 'az', tier: 6, atk: 6, hp: 6, text: '<b>Жертва:</b> ваши существа получают +{2}/+{2}.',
    fx: { gone(R, m, n) { for (const t of R.others(m)) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'az_tezcat', name: 'Чёрное зеркало', tribe: 'az', tier: 6, atk: 6, hp: 8, text: '<b>В начале боя:</b> уничтожает ваше существо слева от себя — ваши существа получают +{2}/+{2}.',
    fx: { soc(C, s, m, n) { const t = C.left(m); if (!t) return; C.trig(m); C.kill(m, t); for (const x of C.alive(s)) if (x !== t) C.buff(x, 2 * n, 2 * n); } } },

  // ---------- НЕЙТРАЛЬНЫЕ: есть в каждой партии ----------
  { id: 'ne_merchant', name: 'Торговец', tribe: 'ne', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> следующее существо, которое вы купите в этом ходу, стоит на {1} золотой меньше.',
    gtext: '<b>Клич:</b> следующее существо, которое вы купите в этом ходу, стоит на 2 золотых меньше.',
    fx: { play(R, m, n) { R.cheap(n); } } },
  { id: 'ne_egg', name: 'Драконье яйцо', tribe: 'ne', tier: 1, atk: 0, hp: 3, text: '<b>Пока в руке:</b> в конце хода получает +{2}/+{2}.',
    fx: { hand(R, m, n) { R.buff(m, 2 * n, 2 * n); } } },
  { id: 'ne_golem', name: 'Глиняный голем', tribe: 'ne', tier: 2, atk: 3, hp: 3, merge: true, text: '<b>Слияние.</b>' },
  { id: 'ne_seeker', name: 'Кладоискатель', tribe: 'ne', tier: 2, atk: 3, hp: 3, text: '<b>В начале хода:</b> первое обновление витрины бесплатно.',
    gtext: '<b>В начале хода:</b> два первых обновления витрины бесплатны.',
    fx: { sot(R, m, n) { R.freeRoll(n); } } },
  { id: 'ne_carto', name: 'Картограф', tribe: 'ne', tier: 3, atk: 2, hp: 3, text: '<b>Клич:</b> Раскопки: существо уровня вашей таверны.',
    gtext: '<b>Клич:</b> дважды Раскопки: существо уровня вашей таверны.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ tier: R.P.tier }); } } },
  { id: 'ne_alch', name: 'Алхимик', tribe: 'ne', tier: 3, atk: 3, hp: 3, text: '<b>Клич:</b> соседние существа получают свойства друг друга и +{1}/+{1}.',
    fx: { play(R, m, n) {
      const nb = R.neighbors(m);
      const all = {};
      for (const t of nb) for (const k of KW_IDS) if (t.kw[k]) all[k] = 1;
      for (const t of nb) { for (const k of Object.keys(all)) if (!t.kw[k]) R.give(t, k); R.buff(t, n, n); }
    } } },
  { id: 'ne_dawn', name: 'Утренний звонарь', tribe: 'ne', tier: 3, atk: 3, hp: 4, text: 'Эффекты «<b>В начале хода</b>» ваших существ срабатывают ещё раз.', gtext: 'Эффекты «<b>В начале хода</b>» ваших существ срабатывают ещё 2 раза.' },
  { id: 'ne_dusk', name: 'Вечерний фонарщик', tribe: 'ne', tier: 4, atk: 3, hp: 6, text: 'Эффекты «<b>В конце хода</b>» ваших существ срабатывают ещё раз.', gtext: 'Эффекты «<b>В конце хода</b>» ваших существ срабатывают ещё 2 раза.' },
  { id: 'ne_djinn', name: 'Звездочёт', tribe: 'ne', tier: 4, atk: 4, hp: 4, text: '<b>Клич:</b> Раскопки: существо уровнем выше вашей таверны (на высшем — того же).',
    gtext: '<b>Клич:</b> дважды Раскопки: существо уровнем выше вашей таверны.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ tier: nextTier(R.G, R.P) }); } } },
  { id: 'ne_manticore', name: 'Мантикора', tribe: 'ne', tier: 5, atk: 4, hp: 6, text: '<b>В начале боя:</b> два случайных ваших существа без Яда получают Яд.',
    gtext: '<b>В начале боя:</b> четыре случайных ваших существа без Яда получают Яд.',
    fx: { soc(C, s, m, n) { for (let i = 0; i < 2 * n; i++) { const t = C.rand(C.alive(s).filter((x) => !x.kw.poison)); if (t) { if (!i) C.trig(m); C.give(t, 'poison'); } } } } },
  { id: 'ne_dragon', name: 'Подрывник', tribe: 'ne', tier: 5, atk: 5, hp: 6, text: '<b>Посмертие:</b> наносит {2} урона всем существам противника.',
    fx: { dr(C, s, m, n) { C.zapAll(m, 1 - s, 2 * n); } } },
  { id: 'ne_kraken', name: 'Кракен', tribe: 'ne', tier: 6, atk: 7, hp: 9, text: '<b>В начале боя:</b> два раза наносит {4} урона случайному существу противника.',
    fx: { soc(C, s, m, n) { for (let i = 0; i < 2; i++) { const t = C.rand(C.alive(1 - s)); if (t) { if (!i) C.trig(m); C.dmg(m, t, 4 * n); } } } } },

  // ---------- новые существа старых фракций ----------
  { id: 'gr_oracle', name: 'Летописец', tribe: 'gr', tier: 2, atk: 2, hp: 3, text: '<b>Клич:</b> Раскопки: существо Рыцарей.',
    gtext: '<b>Клич:</b> дважды Раскопки: существо Рыцарей.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ tribe: 'gr' }); } } },
  { id: 'gr_midas', name: 'Королевский казначей', tribe: 'gr', tier: 3, atk: 3, hp: 3, text: '<b>В конце хода:</b> в следующем ходу вы получаете ещё {1} золотой.',
    gtext: '<b>В конце хода:</b> в следующем ходу вы получаете ещё 2 золотых.',
    fx: { eot(R, m, n) { R.bank(n); } } },
  { id: 'gr_talos', name: 'Живые доспехи', tribe: 'gr', tier: 4, atk: 3, hp: 4, kw: ['shield'], merge: true, text: '<b>Слияние.</b>' },
  { id: 'no_einherjar', name: 'Павший воин', tribe: 'no', tier: 2, atk: 3, hp: 2, merge: true, mdr: 'skel', text: '<b>Слияние.</b> <b>Посмертие:</b> призывает Призрачного воина {2}/{2}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_skel', n > 1); } } },
  { id: 'no_mimir', name: 'Голова мудреца', tribe: 'no', tier: 3, atk: 3, hp: 4, text: '<b>Клич:</b> Раскопки: существо с Посмертием.',
    gtext: '<b>Клич:</b> дважды Раскопки: существо с Посмертием.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ dr: true }); } } },
  { id: 'no_dwarf', name: 'Северный кузнец', tribe: 'no', tier: 3, atk: 3, hp: 4, text: '<b>В конце хода:</b> ваши существа с Посмертием и существа в вашей руке получают +{1}/+{1}.',
    fx: { eot(R, m, n) { for (const t of R.P.board.filter(hasDr)) R.buff(t, n, n); for (const t of R.P.hand) if (!t.sp) R.buff(t, n, n); } } },
  { id: 'eg_thoth', name: 'Монах-переписчик', tribe: 'eg', tier: 2, atk: 2, hp: 3, text: '<b>Клич:</b> Раскопки: существо Ордена.',
    gtext: '<b>Клич:</b> дважды Раскопки: существо Ордена.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ tribe: 'eg' }); } } },
  { id: 'eg_canopic', name: 'Святые мощи', tribe: 'eg', tier: 3, atk: 1, hp: 4, kw: ['reborn'], merge: true, text: '<b>Слияние.</b>' },
  { id: 'eg_khepri', name: 'Аббат монастыря', tribe: 'eg', tier: 4, atk: 4, hp: 5, text: 'Когда ваше существо возрождается, оно получает +{2}/+{2}.',
    fx: { reborned(C, s, m, n, t) { if (live(t)) C.buff(t, 2 * n, 2 * n); } } },
  { id: 'sl_skazitel', name: 'Эльф-сказитель', tribe: 'sl', tier: 2, atk: 2, hp: 3, text: '<b>Клич:</b> Раскопки: существо Эльфов.',
    gtext: '<b>Клич:</b> дважды Раскопки: существо Эльфов.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ tribe: 'sl' }); } } },
  { id: 'sl_emelya', name: 'Лесной меняла', tribe: 'sl', tier: 3, atk: 3, hp: 4, text: '<b>В начале хода:</b> вы получаете {1} золотой, а если у вас 4 существа Эльфов и больше — ещё {1}.',
    fx: { sot(R, m, n) { R.gold(n * (R.P.board.filter(isTr('sl')).length >= 4 ? 2 : 1)); } } },
  { id: 'sl_sivka', name: 'Единорог', tribe: 'sl', tier: 4, atk: 3, hp: 3, kw: ['wind', 'regen'], merge: true, text: '<b>Слияние.</b>' },

  // ---------- призванные (в пул не входят) ----------
  { id: 'tk_hito', name: 'Скелет', tribe: 'jp', tier: 1, atk: 1, hp: 1, token: true, text: '' },
  { id: 'tk_inu', name: 'Костяной пёс', tribe: 'jp', tier: 1, atk: 2, hp: 4, kw: ['taunt'], token: true, text: '' },
  { id: 'tk_orochi', name: 'Зомби', tribe: 'jp', tier: 1, atk: 3, hp: 3, token: true, text: '' },
);

// ---------- ЗАКЛИНАНИЯ ТАВЕРНЫ ----------
// Иногда появляются в витрине (одно, справа). Покупаются за свою цену и действуют сразу. В пул не входят.
// can(P) — почему нельзя купить (пустая строка — можно), cast(R) — действие.
const needBoard = (P) => (P.board.length ? '' : 'Нужно существо на столе');
const SPELL_LIST = [
  { id: 'sp_coin', name: 'Клад', tier: 1, cost: 1, text: 'В следующем ходу вы получаете 2 золотых.', cast(R) { R.bank(2); } },
  { id: 'sp_wind', name: 'Попутный ветер', tier: 1, cost: 1, text: 'Два следующих обновления витрины в этом ходу бесплатны.', cast(R) { R.freeRoll(2); } },
  { id: 'sp_plan', name: 'Чертёж', tier: 1, cost: 1, text: 'Улучшение таверны дешевле на 2 золотых.', can: (P) => (P.tier >= (P.tmax || 6) ? 'Таверна уже на высшем уровне' : ''), cast(R) { R.upDisc(2); } },
  { id: 'sp_bless', name: 'Благословение', tier: 2, cost: 1, text: 'Случайное ваше существо получает +2/+2.', can: needBoard, cast(R) { R.buff(R.rand(R.P.board), 2, 2); } },
  { id: 'sp_omen', name: 'Вещий сон', tier: 2, cost: 3, text: 'Раскопки: существо уровня вашей таверны.', can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.discover({ tier: R.P.tier }); } },
  { id: 'sp_amulet', name: 'Оберег', tier: 3, cost: 2, text: 'Случайное ваше существо без Щита получает Щит.', can: (P) => (P.board.some((m) => !m.kw.shield) ? '' : 'Нет существа без Щита'), cast(R) { R.give(R.rand(R.P.board.filter((m) => !m.kw.shield)), 'shield'); } },
  { id: 'sp_feast', name: 'Пир', tier: 3, cost: 3, text: 'Ваши существа получают +1/+1.', can: needBoard, cast(R) { for (const t of R.P.board) R.buff(t, 1, 1); } },
  { id: 'sp_relic', name: 'Золотая находка', tier: 4, cost: 5, text: 'Раскопки: золотое существо уровнем ниже вашей таверны.', can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.discover({ tier: Math.max(1, R.P.tier - 1), gold: true }); } },
  { id: 'sp_venom', name: 'Змеиный яд', tier: 5, cost: 3, text: 'Случайное ваше существо без Яда получает Яд.', can: (P) => (P.board.some((m) => !m.kw.poison) ? '' : 'Нет существа без Яда'), cast(R) { R.give(R.rand(R.P.board.filter((m) => !m.kw.poison)), 'poison'); } },
  { id: 'sp_horn', name: 'Боевой рог', tier: 6, cost: 4, text: 'Ваши существа получают +2/+2.', can: needBoard, cast(R) { for (const t of R.P.board) R.buff(t, 2, 2); } },
];

// ---------- новые герои ----------
HERO_LIST.push(
  { id: 'amaterasu', name: 'Мортимер', title: 'некромант', tribe: 'jp', armor: 12, power: { name: 'Зов из могилы', cost: 1, text: 'Призывает на ваш стол Скелета с атакой и здоровьем, равными уровню вашей таверны.' } },
  { id: 'susanoo', name: 'Вальдрик', title: 'рыцарь-призрак', tribe: 'jp', armor: 7, power: { name: 'Вой ветра', cost: null, text: 'В начале боя наносит 1 урон трём случайным существам противника.' } },
  { id: 'izanami', name: 'Изабо', title: 'королева призраков', tribe: 'jp', armor: 7, power: { name: 'Неупокоенные', cost: null, text: 'Когда в бою погибает первое ваше существо, призывает Скелета с атакой и здоровьем, равными уровню вашей таверны.' } },
  { id: 'tonatiuh', name: 'Гризельда', title: 'верховная ведьма', tribe: 'az', armor: 9, power: { name: 'Кровавый обряд', cost: 1, text: 'Приносит в жертву ваше крайнее левое существо, крайнее правое получает его атаку и здоровье.' } },
  { id: 'tlaloc', name: 'Агата', title: 'ведьма дождя', tribe: 'az', armor: 8, power: { name: 'Ливень', cost: null, text: 'После вашей жертвы случайное ваше существо получает +2/+1.' } },
  { id: 'xochiquetzal', name: 'Розамунда', title: 'ведьма цветов', tribe: 'az', armor: 11, power: { name: 'Цветочная дань', cost: 0, text: 'Приносит в жертву ваше крайнее левое существо, вы получаете 4 золотых.' } },
  { id: 'hermes', name: 'Бертран', title: 'рыцарь-торговец', tribe: 'gr', armor: 12, power: { name: 'Ярмарка', cost: null, text: 'В витрине на одно существо больше.' } },
  { id: 'freya', name: 'Астрид', title: 'дева-воительница', tribe: 'no', armor: 5, power: { name: 'Золотые слёзы', cost: 2, text: 'В следующем ходу вы получаете 3 золотых.' } },
  { id: 'thoth', name: 'Отец Бенедикт', title: 'летописец ордена', tribe: 'eg', t7: true, armor: 11, power: { name: 'Летопись', cost: null, text: 'Улучшение таверны стоит на 2 золотых больше, зато после него — Раскопки: существо прежнего уровня.' } },
  { id: 'sadko', name: 'Лиор', title: 'эльфийский бард', tribe: 'sl', armor: 8, power: { name: 'Тайник', cost: null, text: 'Неистраченный золотой переходит в следующий ход.' } },
);
