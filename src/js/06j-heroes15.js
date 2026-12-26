// ===================== ГЕРОИ ВЕРСИИ 15 (26.12.2026) =====================
// 12 новых героев и обработчики сил (HFX): всё, что делает сила в таверне. Силы в бою — в 10-combat по ключу pw(s, k).
// Больше трёх четвертей сил действуют сами; за золото остались только те, что заметно меняют игру (решение владельца).
// needs — сила держится на механике своей фракции: без неё такого героя не предлагают (heroPools в 20-game).

HERO_LIST.push(
  { id: 'gijom', name: 'Гийом', title: 'королевский зодчий', tribe: 'zo', needs: 'zo', armor: 6,
    power: { name: 'Первый камень', cost: null, text: 'Вы начинаете партию со Сторожевой вышкой на столе.' },
    power2: { name: 'Крепкий фундамент', cost: null, text: 'Ваши Постройки, выставленные из руки, сразу двухэтажные.' } },
  { id: 'brigitta', name: 'Бригитта', title: 'хозяйка каменоломни', tribe: 'zo', armor: 14,
    power: { name: 'Каменный заслон', cost: null, text: 'В начале боя, если есть место, слева встаёт Крепостная стена с Провокацией: 0 атаки и по 5 здоровья за уровень вашей таверны.' },
    power2: { name: 'Глубокий ров', cost: null, text: 'Первая атака противника в каждом бою — мимо.' } },
  { id: 'rogneda', name: 'Рогнеда', title: 'степная воительница', tribe: 'na', needs: 'na', armor: 11,
    power: { name: 'Пересадка', cost: null, text: 'Когда в бою погибает первый ваш скакун, всадник пересаживается на его соседа, если тот без всадника.' },
    power2: { name: 'Из седла в бой', cost: null, text: 'Ваши всадники, сойдя со скакуна в бою, сразу атакуют.' } },
  { id: 'eldar', name: 'Эльдар', title: 'табунщик', tribe: 'na', needs: 'na', armor: 4,
    power: { name: 'Вольные всадники', cost: 2, text: 'Кладёт в вашу руку Юного наездника 1/2 и ещё +1/+1 за каждый уровень таверны выше 1-го.' },
    power2: { name: 'Степной налёт', cost: null, text: 'Первые две атаки ваших существ в бою — без ответного урона.' } },
  { id: 'velimira', name: 'Велимира', title: 'дочь грома', tribe: 'bu', needs: 'bu', armor: 1,
    power: { name: 'Гроза в крови', cost: null, text: 'У вас всегда есть туча, и вашей молнии нужно на один заряд меньше.' },
    power2: { name: 'Громовой раскат', cost: null, text: 'Когда ваша молния кого-то убивает, она навсегда становится сильнее на 2. Не больше двух раз за бой.' } },
  { id: 'osvin', name: 'Освин', title: 'звонарь бури', tribe: 'bu', armor: 9,
    power: { name: 'Громовой колокол', cost: null, text: 'После каждой пятой атаки в бою случайный враг получает урон: 2 за каждый уровень вашей таверны.' },
    power2: { name: 'Оглушительный удар', cost: null, text: 'В начале боя случайный враг оглушён и пропускает свою первую атаку.' } },
  { id: 'ksantia', name: 'Ксантия', title: 'жрица огня', tribe: 'og', needs: 'og', armor: 12,
    power: { name: 'Первая искра', cost: null, text: 'В начале боя поджигает крайнего правого врага: огонь равен уровню вашей таверны.' },
    power2: { name: 'Раздутое пламя', cost: null, text: 'Переходя на соседей, ваш огонь становится сильнее на 2.' } },
  { id: 'baltazar', name: 'Бальтазар', title: 'углежог', tribe: 'og', armor: 8,
    power: { name: 'Дымовая завеса', cost: null, text: 'После проигранного боя ваш герой получает на 1 урон меньше (но не меньше 1).' },
    power2: { name: 'Дотла', cost: null, text: 'Кто убьёт ваше первое погибшее в бою существо, теряет все свойства и по 2 атаки за каждый уровень вашей таверны.' } },
  { id: 'fitil', name: 'Фитиль', title: 'гоблин-изобретатель', tribe: 'gb', armor: 10,
    power: { name: 'Лавка чудес', cost: null, text: 'В начале хода в витрине появляется «Кот в мешке»: за 2 золотых — случайное существо уровня вашей таверны.' },
    power2: { name: 'Вторая сборка', cost: null, text: 'Каждое третье существо, которое вы продали, приносит в вашу руку случайное существо уровнем выше него.' } },
  { id: 'zhil', name: 'Жиль', title: 'вольный стрелок', tribe: 'rb', armor: 8,
    power: { name: 'Меткий выстрел', cost: null, text: 'Когда погибает первое ваше существо, его убийца получает урон: 3 за каждый уровень вашей таверны.' },
    power2: { name: 'Вольная добыча', cost: null, text: 'После выигранного боя в вашу руку попадает случайное заклинание 1-го уровня.' } },
  { id: 'bruna', name: 'Бруна', title: 'великанша-пивоварша', tribe: 'gi', armor: 14,
    power: { name: 'Медовуха', cost: null, text: 'Каждый четвёртый ход (4-й, 8-й, 12-й…) ваше крайнее правое существо получает столько здоровья, какова его атака.' },
    power2: { name: 'Пир горой', cost: null, text: 'Первое за ход проданное существо, у которого не меньше 8 здоровья, приносит ещё 1 золотой.' } },
  { id: 'severin', name: 'Северин', title: 'ночной лекарь', tribe: 'va', armor: 6,
    power: { name: 'Донорская кровь', cost: null, text: 'Когда ваш герой получает урон после боя, ваше крайнее левое существо навсегда получает столько же здоровья.' },
    power2: { name: 'Тихий укус', cost: null, text: 'В начале боя забирает у самого здорового врага столько здоровья, каков уровень вашей таверны, и отдаёт вашему самому слабому здоровьем существу.' } },
);
Object.assign(POW_UP, {
  gijom: 'В вашу руку сразу попадает Подъёмный мост, а Сторожевые вышки стреляют вдвое сильнее.',
  gijom2: 'Ваши Постройки, выставленные из руки, сразу трёхэтажные.',
  brigitta: 'В начале боя, если есть место, слева встаёт Крепостная стена с Провокацией: 0 атаки и по 10 здоровья за уровень вашей таверны.',
  brigitta2: 'Первые две атаки противника в каждом бою — мимо.',
  rogneda: 'Когда в бою погибают первые три ваших скакуна, всадник каждый раз пересаживается на соседа, если тот без всадника.',
  rogneda2: 'Ваши всадники, сойдя со скакуна в бою, получают Щит и сразу атакуют.',
  eldar2: 'Первые четыре атаки ваших существ в бою — без ответного урона.',
  velimira: 'У вас всегда есть туча, и вашей молнии нужно на два заряда меньше.',
  velimira2: 'Когда ваша молния кого-то убивает, она навсегда становится сильнее на 2. Не больше четырёх раз за бой.',
  osvin: 'После каждой пятой атаки в бою случайный враг получает урон: 4 за каждый уровень вашей таверны.',
  osvin2: 'В начале боя два случайных врага оглушены и пропускают свою первую атаку.',
  ksantia: 'В начале боя поджигает двух крайних правых врагов: огонь равен уровню вашей таверны.',
  ksantia2: 'Переходя на соседей, ваш огонь становится сильнее на 4.',
  baltazar: 'После проигранного боя ваш герой получает на 2 урона меньше (но не меньше 1).',
  baltazar2: 'Кто убьёт первое и второе ваши существа, погибшие в бою, теряет все свойства и по 2 атаки за каждый уровень вашей таверны.',
  fitil: 'В начале хода в витрине появляется «Кот в мешке»: теперь за 1 золотой — случайное существо уровня вашей таверны.',
  fitil2: 'Каждое второе существо, которое вы продали, приносит в вашу руку случайное существо уровнем выше него.',
  zhil: 'Когда погибают первые два ваших существа, их убийцы получают урон: 3 за каждый уровень вашей таверны.',
  zhil2: 'После выигранного боя в вашу руку попадают два случайных заклинания 1-го уровня.',
  bruna: 'Каждый второй ход (8-й, 10-й, 12-й…) ваше крайнее правое существо получает столько здоровья, какова его атака.',
  bruna2: 'Первое за ход проданное существо, у которого не меньше 8 здоровья, приносит ещё 3 золотых.',
  severin: 'Когда ваш герой получает урон после боя, ваше крайнее левое существо навсегда получает столько же атаки и здоровья.',
  severin2: 'В начале боя забирает у самого здорового врага 2 здоровья за каждый уровень вашей таверны и отдаёт вашему самому слабому здоровьем существу.',
});

// вторая сила, открытая ростом героя посреди партии: у «начинаете партию с…» — свой текст
const POW_SEC = {
  gijom: 'В вашу руку сразу попадает Сторожевая вышка.',
  rostam2: 'У вас появляется яйцо: пять ходов оно съедает по случайному существу из витрины, а потом из него вылупится дракон с их атакой и здоровьем.',
};

const PAIR_TIER = 4;              // раньше этого уровня пара не становится золотой (Фредерика)
const EGG_TURN = 6, EGG_NEXT = 5; // Драконье яйцо: на каком ходу вылупится первое и через сколько — второе
// самая частая фракция стола (для Тандора)
const topTribe = (P) => { let b = null, n = 0; const c = tribeCount(P); for (const t of Object.keys(c)) if (c[t] > n) { n = c[t]; b = t; } return b; };
// каждый k-й раз: счётчик P[key] дошёл до k — обнулить и сработать
const everyNth = (P, key, k) => { P[key] = (P[key] || 0) + 1; if (P[key] < k) return false; P[key] = 0; return true; };
// первое по условию: самое-самое существо списка
const pickMax = (l, f) => l.reduce((b, x) => (b && f(b) >= f(x) ? b : x), null);

// Силы в таверне: R — помощники (источник — герой), n — 1 или 2 (усиленная ростом героя), x — о ком речь
const HFX = {
  // ---- начало хода ----
  hercules2: { sot(R, n) {
    if (R.G.round % (n > 1 ? 2 : 3)) return;
    const mx = maxTier(R.G, R.P), l = R.P.board.filter((m) => CARD[m.id].tier < mx && !isBuild(m));
    const t = pickMax(l, (m) => -CARD[m.id].tier);
    if (t) R.morph(t);
  } },
  hel: { sot(R, n) { for (let i = 0; i < n; i++) { const t = R.rand(R.P.board.filter((m) => !hasDr(m))); if (t) R.addDr(t, 'shade'); } } },
  rostam2: { sot(R, n) {
    const P = R.P, G = R.G;
    if (!P.egg && G.round === 1) P.egg = { a: 0, h: 0, n: 0, at: EGG_TURN };
    if (!P.egg) return;
    const t = R.rand(P.shop.filter((m) => !m.sp));
    if (t && !P.frozen) { P.shop.splice(P.shop.indexOf(t), 1); P.egg.a += t.atk; P.egg.h += t.hp; P.egg.n++; fxLog(P, { s: 'hero', k: 'egg', id: t.id }); poolReturn(G, t); }
    if (G.round >= P.egg.at) { const e = P.egg; P.egg = null; const m = R.toHand('tk_eggdrake'); if (m) R.buff(m, e.a, e.h); else P.egg = Object.assign(e, { at: G.round + 1 }); }
  } },
  gijom: { sot(R) { if (R.G.round === 1 && R.P.board.length < 1) { if (R.summon('zo_watch', 0)) R.G.pool.zo_watch--; } } },
  fitil: { sot(R) { const P = R.P; if (P.shop.length < SHOP_MAX && !P.shop.some((m) => m.id === 'sp_bag')) { const it = { u: R.G.uid++, id: 'sp_bag', sp: 1 }; P.shop.push(it); P.flash.push(it.u); fxLog(P, { s: 'hero', t: it.u, k: 'card' }); } } },
  bruna: { sot(R, n) { if (R.G.round % (n > 1 ? 2 : 4) || !R.P.board.length) return; const t = R.P.board[R.P.board.length - 1]; if (t.atk) R.buff(t, 0, t.atk); } },
  shmyg: { sot(R, n) { rollDie(R, n); }, roll(R, n) { rollDie(R, n); } },
  zhil2: { sot(R, n) { if (R.G.round > 1 && R.P.won) for (let i = 0; i < n; i++) R.giveSpell(1); } },
  lukan2: { sot(R, n) { if (R.G.round > 1) R.offer((R.P.foeB || []), n + 1); } },
  gretta: { sot(R, n) { if (R.G.round > 1) R.offer((R.P.fell || []).slice(0, n), n); } },
  scheherazade2: { cold(R, n) { for (const m of R.P.shop) if (!m.sp) R.buff(m, 2 * n, 2 * n); } },
  // ---- конец хода ----
  hercules: { eot(R, n) {
    const P = R.P, got = [];
    for (const t of R.shuffle(G_TRIBES(R.G))) { const m = got.length < 2 && R.rand(P.board.filter((x) => isTribe(x, t) && !got.includes(x))); if (m) { got.push(m); R.buff(m, n, n); } }
  } },
  // ---- покупка ----
  hilda2: { buy(R, n, m) { if (everyNth(R.P, 'hb', n > 1 ? 2 : 3) && !m.kw.stone) R.give(m, 'stone'); } },
  // ---- продажа и жертва ----
  tlaloc: { sac(R, n) { if (R.P.sacT <= n) R.addSpell(); } },
  xochiquetzal2: { sac(R, n, m) { const t = R.P.board[0]; if (t && R.P.sacT <= n) R.buff(t, Math.floor(m.atk / 2), Math.floor(m.hp / 2)); } },
  fitil2: { sold(R, n, m) { if (everyNth(R.P, 'hs', n > 1 ? 2 : 3)) R.drawTo(Math.min(maxTier(R.G, R.P), CARD[m.id].tier + 1)); } },
  bruna2: { sold(R, n, m) { if (m.hp >= 8 && !R.P.feast) { R.P.feast = 1; R.gold(n > 1 ? 3 : 1); } } },
  // ---- клич ----
  gijom2: { put(R, n, m) { if (isBuild(m)) while (floorsOf(m) < Math.min(1 + n, flTop(R.P))) R.raise(m, 'free'); } },
};
// Шмыг: кубик решает цену следующего обновления (P.rdie — что выпало)
function rollDie(R, n) { const x = R.dice(); R.P.rdie = x; R.P.rcost = n > 1 ? (x < 3 ? 1 : 0) : x < 2 ? 2 : x < 4 ? 1 : 0; }
const HERO_USE = {}; // силы на кнопке: HERO_USE[ключ] = { why(G, P), run(R, P, G) }
Object.assign(HERO_USE, {
  ivain2: { why: (G, P) => (!P.board.length ? 'Нужно существо на столе' : P.board[P.board.length - 1].slept ? 'Крайнее правое уже спало' : ''),
    run(R, P) { const m = P.board.pop(), rider = dropRider(m); P.sleep = (P.sleep || []).concat([{ m, n: 2 }]); fxLog(P, { s: 'hero', t: m.u, k: 'sleep', id: m.id }); landRider(R.G, P, rider); } }, // всадник не спит: возвращается в руку
  grymza: { why: (G, P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''),
    run(R, P) { const x = R.dice(); if (x < 3 || x > 4) R.giveSpell(); if (x > 2) R.drawTo(P.tier); } },
  kazimir: { why: (G, P) => (P.bn ? 'Сделка уже заключена' : P.hp <= 3 ? 'Здоровья слишком мало' : ''), run(R, P) { P.bn = 3; fxLog(P, { s: 'hero', k: 'deal' }); } },
  kornelia: { why: (G, P) => (!P.board.length ? 'Нужно существо на столе' : isBuild(P.board[0]) ? 'Постройку не вынести' : !inPool(P.board[0].id) ? 'Призванное существо не обменять' : !P.shop.some((m) => !m.sp) ? 'В витрине нет существ' : ''), run(R, P) { R.swap(P.board[0], P.shop.find((m) => !m.sp)); } },
  eldar: { why: (G, P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), run(R, P) { const t = R.bring('na_squire'); if (t && P.tier > 1) R.buff(t, P.tier - 1, P.tier - 1); } },
});
