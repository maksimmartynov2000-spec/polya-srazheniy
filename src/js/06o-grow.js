// ===================== РОСТ ГЕРОЯ (G.mods.h): на GROW_ROUND-м ходу одно из двух улучшений силы =====================
// up — сила действует вдвое (текст — поле up у силы, 06n-heroes), sec — открывается и вторая сила героя,
// cheap — сила на 1 золотой дешевле, twice — её можно применить дважды за ход, gift — после неё растёт случайное существо.
const GROW_ROUND = 6;
const POW_UP = {}; // ключ силы → текст усиленной
for (const h of HERO_LIST) { if (h.power.up) POW_UP[h.id] = h.power.up; if (h.power2.up) POW_UP[h.id + '2'] = h.power2.up; }
// силы, которые позже открываются не так, как написано в них самих
const POW_SEC = {
  rostam2: 'У вас появляется яйцо: пять ходов оно съедает по случайному существу из витрины, а потом из него вылупится дракон с их атакой и здоровьем.',
};
const GROW_LIST = {
  up: { name: 'Мастерство' },
  sec: { name: 'Вторая сила' },
  cheap: { name: 'Сноровка', text: 'Ваша сила стоит на 1 золотой меньше.' },
  twice: { name: 'Второе дыхание', text: 'Вашу силу можно применять дважды за ход.' },
  gift: { name: 'Пример для всех', text: 'После каждого применения силы случайное ваше существо получает +2/+2.' },
};

// ===================== ГОСТИ ТАВЕРНЫ (G.mods.g): с GUEST_FROM-го хода, каждые GUEST_EVERY =====================
// Гость один на всех, у каждого своё решение: одно из двух предложений или отказ. cost — золото, hp — здоровье;
// why(G, P) — почему сейчас нельзя; run(R, P, G) — что произойдёт; bot(G, P) — чего это стоит в золотых (для ботов).
const GUEST_FROM = 5, GUEST_EVERY = 3;
const needOnBoard = (G, P) => (P.board.length ? '' : 'Нужно существо на столе');
const needInHand = (G, P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : '');
const GUEST_LIST = [
  { id: 'smith', name: 'Бродячий кузнец', text: 'Развернул походную наковальню прямо у очага.', deals: [
    { name: 'Наточить клинки', cost: 2, text: 'Все ваши существа получают +2 к атаке.', why: needOnBoard, run(R, P) { for (const m of P.board) R.buff(m, 2, 0); }, bot: (G, P) => 0.45 * P.board.length },
    { name: 'Подогнать доспех', cost: 2, text: 'Ваше крайнее левое существо получает +0/+3 за каждый уровень таверны и Провокацию.', why: needOnBoard, run(R, P) { const m = P.board[0]; R.buff(m, 0, 3 * P.tier); if (!m.kw.taunt) R.give(m, 'taunt'); }, bot: (G, P) => 0.9 + 0.35 * P.tier },
  ] },
  { id: 'seer', name: 'Слепая провидица', text: 'Говорит, что видит сквозь стены таверны.', deals: [
    { name: 'Указать путь', cost: 2, text: 'Раскопки: существо уровня вашей таверны.', run(R, P) { R.discover({ tier: P.tier }); }, bot: () => 3.4 },
    { name: 'Перетасовать судьбу', cost: 0, text: 'Три бесплатных обновления витрины.', run(R) { R.freeRoll(3); }, bot: () => 1.8 },
  ] },
  { id: 'taxman', name: 'Сборщик налогов', text: 'Достал гроссбух и вежливо кашлянул.', deals: [
    { name: 'Заплатить вперёд', cost: 3, text: 'В следующем ходу вы получаете 5 золотых.', run(R) { R.bank(5); }, bot: () => 3.7 },
    { name: 'Поторговаться', cost: 0, hp: 3, text: 'Вы теряете 3 здоровья и сразу получаете 3 золотых.', run(R) { R.gold(3); }, bot: (G, P) => (P.hp > 18 ? 1.6 : -5) },
  ] },
  { id: 'healer', name: 'Странствующий лекарь', text: 'Пахнет травами и чем-то подозрительно крепким.', deals: [
    { name: 'Крепкий отвар', cost: 2, text: 'Ваш герой восстанавливает 6 здоровья.', why: (G, P) => (P.hp >= RULES.hp ? 'Вы и так здоровы' : ''), run(R) { R.heal(6); }, bot: (G, P) => Math.min(6, RULES.hp - P.hp) * (P.hp < 14 ? 0.7 : 0.35) },
    { name: 'Вторая жизнь', cost: 3, text: 'Ваше существо с наибольшей атакой без Возрождения получает его.', why: (G, P) => (P.board.some((m) => !m.kw.reborn) ? '' : 'Нет существа без Возрождения'), run(R, P) { R.give(P.board.filter((m) => !m.kw.reborn).reduce((b, m) => (b && b.atk >= m.atk ? b : m), null), 'reborn'); }, bot: () => 3.3 },
  ] },
  { id: 'peddler', name: 'Коробейник', text: 'В коробе звенит, шуршит и один раз чихнуло.', deals: [
    { name: 'Две вещи наугад', cost: 3, text: 'Вы получаете в руку две случайные вещи Гильдии.', why: needInHand, run(R) { R.forgeRand(); R.forgeRand(); }, bot: (G, P) => (P.board.length ? 3.2 : 0) },
    { name: 'Свитки по дешёвке', cost: 1, text: 'Вы получаете в руку случайное заклинание не выше уровня вашей таверны.', why: needInHand, run(R) { R.giveSpell(); }, bot: () => 1.5 },
  ] },
  { id: 'recruiter', name: 'Вербовщик', text: 'Уверяет, что его люди лучшие по эту сторону гор.', deals: [
    { name: 'Отборный боец', cost: 4, text: 'В вашу руку попадает случайное существо уровнем выше таверны (на высшем — того же).', why: needInHand, run(R, P, G) { R.drawTo(nextTier(G, P)); }, bot: (G, P) => 3.4 + 0.25 * P.tier },
    { name: 'Двое новобранцев', cost: 2, text: 'В вашу руку попадают два случайных существа 2-го уровня.', why: needInHand, run(R) { R.drawTo(2); R.drawTo(2); }, bot: (G) => (G.round < 8 ? 3 : 1.6) },
  ] },
  { id: 'minstrel', name: 'Заезжий менестрель', text: 'Настраивает лютню и требует тишины.', deals: [
    { name: 'Застольная песня', cost: 1, text: 'По одному случайному существу каждой фракции на вашем столе получает +2/+2.', why: (G, P) => needOnBoard(G, P) || (Object.keys(tribeCount(P)).length ? '' : 'На столе одни Наёмники'), run(R, P) { for (const t of Object.keys(tribeCount(P))) R.buff(R.rand(P.board.filter((m) => isTribe(m, t))), 2, 2); }, bot: (G, P) => 0.75 * Object.keys(tribeCount(P)).length },
    { name: 'Походный марш', cost: 3, text: 'Ваше крайнее левое существо получает Ярость.', why: (G, P) => (P.board.length && !P.board[0].kw.wind ? '' : 'Крайнему левому Ярость не нужна'), run(R, P) { R.give(P.board[0], 'wind'); }, bot: (G, P) => (P.board.length ? Math.min(5, P.board[0].atk / 5) : 0) },
  ] },
  { id: 'brewer', name: 'Странствующий алхимик', text: 'Просит не трясти склянки и не дышать.', deals: [
    { name: 'Эликсир перемен', cost: 1, text: 'Ваше крайнее левое существо превращается в случайное существо уровнем выше. Его усиления остаются.', why: (G, P) => (P.board.length && CARD[P.board[0].id].tier < maxTier(G, P) ? '' : 'Крайнее левое уже высшего уровня'), run(R, P) { R.morph(P.board[0]); }, bot: (G, P) => (P.board.length ? (P.tier - CARD[P.board[0].id].tier >= 1 && !P.board[0].g ? 2.6 : 0) : 0) },
    { name: 'Эликсир силы', cost: 4, text: 'Атака вашего крайнего правого существа удваивается.', why: needOnBoard, run(R, P) { const m = P.board[P.board.length - 1]; R.buff(m, m.atk, 0); }, bot: (G, P) => (P.board.length ? P.board[P.board.length - 1].atk * 0.35 : 0) },
  ] },
  { id: 'mentor', name: 'Старый наставник', text: 'Молча оглядел ваше войско и вздохнул.', deals: [
    { name: 'Урок для слабых', cost: 0, text: 'Ваше существо с самым низким уровнем получает +N/+N, где N — номер хода.', why: needOnBoard, run(R, P) { R.buff(P.board.reduce((b, m) => (b && CARD[b.id].tier <= CARD[m.id].tier ? b : m), null), R.G.round, R.G.round); }, bot: (G) => 0.8 + 0.18 * G.round },
    { name: 'Урок для всех', cost: 4, text: 'Все ваши существа получают прибавку к атаке и здоровью — половину уровня вашей таверны (с округлением вверх).', why: needOnBoard, run(R, P) { const n = Math.ceil(P.tier / 2); for (const m of P.board) R.buff(m, n, n); }, bot: (G, P) => 0.4 * Math.ceil(P.tier / 2) * P.board.length },
  ] },
  { id: 'puppeteer', name: 'Кукольник', text: 'Одна из кукол подозрительно похожа на вас.', deals: [
    { name: 'Кукла-двойник', cost: 6, text: 'В вашу руку попадает точная копия вашего самого сильного существа — со всеми усилениями.', why: (G, P) => needOnBoard(G, P) || needInHand(G, P), run(R, P, G) { oweCard(G, P, snap(strongest(P.board)), 1); }, bot: (G, P) => 2 + 0.16 * sum([strongest(P.board)].filter(Boolean), (m) => m.atk + m.hp) },
    { name: 'Подмена', cost: 1, text: 'Каждое существо в вашей витрине меняется на другое — уровнем выше вашей таверны (на высшем — того же).', why: (G, P) => (P.shop.some((m) => !m.sp) ? '' : 'Витрина пуста'),
      run(R, P, G) { const nt = nextTier(G, P); for (const m of P.shop.filter((x) => !x.sp)) { const id = poolPick(G, (c) => c.tier === nt); if (id) shopSwap(G, P, m, id); } }, bot: (G, P) => (P.gold > 3 ? 2.6 : 0) },
  ] },
  { id: 'gilder', name: 'Позолотчик', text: 'Блестит весь — от бровей до сапог.', deals: [
    { name: 'Сусальное золото', cost: 7, text: 'Ваше крайнее левое обычное существо становится золотым.', why: (G, P) => (P.board.some((m) => !m.g && inPool(m.id)) ? '' : 'Нет обычного существа'), run(R, P, G) { gild(G, P, P.board.find((m) => !m.g && inPool(m.id))); }, bot: (G, P) => 2.5 + 0.9 * sum(P.board.filter((m) => !m.g && inPool(m.id)).slice(0, 1), (m) => CARD[m.id].tier) },
    { name: 'Золотая пыль', cost: 1, text: 'Случайное существо в вашей витрине становится золотым. Купить его можно за обычную цену.', why: (G, P) => (P.shop.some((m) => !m.sp && !m.g) ? '' : 'В витрине нет обычных существ'), run(R, P, G) { gild(G, P, R.rand(P.shop.filter((m) => !m.sp && !m.g))); }, bot: (G, P) => (P.gold > 3 ? 4 : 0) },
  ] },
  { id: 'antiquary', name: 'Антиквар', text: 'Сдувает пыль и клянётся, что вещь подлинная.', deals: [
    { name: 'Реликвия без ярлыка', cost: 4, text: 'Выберите одну из трёх реликвий и наденьте её на своё существо.', run(R, P, G) { offerRelics(G, P, G.round >= 11 ? 2 : 1); }, bot: () => 4.2 },
    { name: 'Дар не глядя', cost: 3, text: 'Вы получаете случайный малый Дар навсегда.', run(R, P, G) { grantPerk(G, P, R.rand(perkPool(G, P, 1)).id, 'guest'); }, bot: (G) => (G.round < 9 ? 4 : 2.6) },
  ] },
  // гости фракций (tr): заходят, только если хотя бы одна из двух есть в партии; их дела полезны любому столу, а механику фракции дают только своим
  { id: 'carver', tr: ['cn', 'no'], name: 'Сказитель рун', text: 'Чертит углём на столешнице и бормочет старые клятвы.', deals: [
    { name: 'Высечь руну', cost: 2, text: 'Ваше крайнее левое существо получает +1/+2 за каждый уровень таверны, а если это Гном — ещё и Каменную кожу.', why: needOnBoard,
      run(R, P) { R.give(P.board[0], 'stone'); R.buff(P.board[0], P.tier, 2 * P.tier); }, bot: (G, P) => 1.2 + 0.6 * P.tier },
    { name: 'Клятва у очага', cost: 1, text: 'Два ваших крайних левых существа получают +3/+2, а Северяне — ещё и Последний удар.', why: needOnBoard,
      run(R, P) { for (const m of P.board.slice(0, 2)) { R.give(m, 'last'); R.buff(m, 3, 2); } }, bot: () => 2.4 },
  ] },
  { id: 'herbalist', tr: ['az', 'in'], name: 'Болотная травница', text: 'Из котомки что-то капает, а за окном завыли.', deals: [
    { name: 'Наспех сваренное', cost: 1, text: 'Котёл сразу варит зелье из того, что в нём есть, а сверху травница бросает своё: +2/+2 за каждый уровень таверны.', why: (G, P) => (!P.board.some((m) => isTribe(m, 'az')) ? 'Нужно существо Ковена на столе' : !(P.pot || []).length ? 'Котёл пуст' : needInHand(G, P)),
      run(R, P, G) { const z = brewAll(G, P, 1); if (z) { z.a += 2 * P.tier; z.h += 2 * P.tier; } }, bot: (G, P) => 2 + 0.6 * P.tier },
    { name: 'Волчья ягода', cost: 1, text: 'Ваше крайнее левое существо получает +3/+3, а если это Оборотень — ещё и Обращение, и сегодня для вас полнолуние.', why: needOnBoard,
      run(R, P) { const m = P.board[0]; if (isTribe(m, 'in')) { R.moon(); R.give(m, 'were'); } R.buff(m, 3, 3); }, bot: (G, P) => 2 + (isTribe(P.board[0] || {}, 'in') ? 0.3 * P.tier + 0.5 * P.board.filter((m) => m.kw.were).length : 0) },
  ] },
  { id: 'digger', tr: ['jp', 'rb'], name: 'Гробокопатель', text: 'Опёрся на лопату и огляделся: нет ли стражи.', deals: [
    { name: 'Вскрыть могилу', cost: 3, text: 'В вашу руку попадает копия самого сильного существа с вашего Кладбища. На Кладбище его больше нет.', why: (G, P) => (!(P.grave || []).length ? 'Кладбище пусто' : needInHand(G, P)),
      run(R) { const id = R.unbury(); if (id) R.bring(id); }, bot: (G, P) => ((P.grave || []).length ? 1 + 0.9 * CARD[P.grave[0]].tier : 0) },
    { name: 'Спрятать в кустах', cost: 1, text: 'Самое сильное существо в вашей руке получает +5/+5, а если это Разбойник — ещё и Засаду.', why: (G, P) => (P.hand.some((m) => !m.sp) ? '' : 'В руке нет существа'),
      run(R, P) { const m = strongest(P.hand.filter((x) => !x.sp)); R.give(m, 'amb'); R.buff(m, 5, 5); }, bot: () => 2.6 },
  ] },
  { id: 'stranger', tr: ['va', 'pe'], name: 'Бледный незнакомец', text: 'Не снял капюшон и не отбрасывает тени.', deals: [
    { name: 'Поцелуй в шею', cost: 0, hp: 3, text: 'Вы теряете 3 здоровья, а два ваших крайних левых существа получают +4/+4, и Вампиры — ещё и Вампиризм.', why: needOnBoard,
      run(R, P) { for (const m of P.board.slice(0, 2)) { R.give(m, 'leech'); R.buff(m, 4, 4); } }, bot: (G, P) => (P.hp > 14 ? 2.4 : -3) },
    { name: 'Ужин при свечах', cost: 1, text: 'Ваш крайний левый Дракон поглощает самое сильное существо витрины. Нет Драконов — крайнее левое существо получает +3/+3.', why: (G, P) => (!P.board.length ? 'Нужно существо на столе' : P.board.some((m) => isTribe(m, 'pe')) && !P.shop.some((x) => !x.sp) ? 'Витрина пуста' : ''),
      run(R, P) { const m = P.board.find((x) => isTribe(x, 'pe')); if (m) R.consume(m, 'best'); else R.buff(P.board[0], 3, 3); }, bot: (G, P) => 1.4 + (P.board.some((m) => isTribe(m, 'pe')) ? 0.4 * P.tier : 0) },
  ] },
  { id: 'scribe', tr: ['ce', 'me'], name: 'Писарь с ярмарки', text: 'Разложил на столе товар и трижды его пересчитал.', deals: [
    { name: 'Свитки на вес', cost: 2, text: 'Два раза Раскопки: боевой свиток.', why: (G, P) => (P.board.concat(P.hand).some((m) => !m.sp && isTribe(m, 'ce')) ? needInHand(G, P) : 'Свитки читают только Маги'), run(R) { R.discover({ sp: 'scroll' }); R.discover({ sp: 'scroll' }); }, bot: (G, P) => (P.board.length ? 2.6 : 0) },
    { name: 'Вещь на заказ', cost: 2, text: 'Раскопки: вещь. Ваше крайнее левое существо получает +2/+2.', why: (G, P) => needOnBoard(G, P) || needInHand(G, P), run(R, P) { R.buff(P.board[0], 2, 2); R.discover({ sp: 'item' }); }, bot: () => 2.7 },
  ] },
];
const GUEST = {};
for (const g of GUEST_LIST) GUEST[g.id] = g;
const guestTurn = (G) => !!(G.mods && G.mods.g) && G.round >= GUEST_FROM && (G.round - GUEST_FROM) % GUEST_EVERY === 0;
