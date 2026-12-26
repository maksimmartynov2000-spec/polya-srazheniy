// ===================== БОЙ =====================
// Бой идёт сам: стороны по очереди атакуют слева направо, цель — случайное существо противника
// (сначала — с Провокацией). Урон одновременный. Погибшие уходят со стола, срабатывают Посмертия, Возрождение.
// Результат — журнал событий (по нему экран показывает бой) и итог: победитель и урон герою проигравшего
// (уровень таверны победителя + уровни его выживших существ).
//
// side: { board: [существа], hand — существа с Засадой в руке, tier, hero, pws — силы героя { ключ: 1 или 2 (усиленная) },
//   tide — Прилив, perk — что дают Дары (perkSide), om — знамения боя, casts — заклинаний за партию, round — номер хода,
//   miss — сколько здоровья не хватает герою до полного, volt — сила молнии, накопленная навсегда, place — место боя }.
// Существо: { u, id, atk, hp, g, kw: {…}, dr: [...], rel: [реликвии] }. В бою ещё mhp — сколько здоровья можно восстановить
// (здоровье в начале боя плюс усиления), nofx — копия от Расщепления: без эффектов.

const live = (m) => !m.dead && m.hp > 0;
const snap = (m) => {
  const kw = {};
  for (const k in m.kw) if (m.kw[k]) kw[k] = m.kw[k];
  const o = { u: m.u, id: m.id, atk: m.atk, hp: m.hp, g: m.g || 0, kw, dr: (m.dr || []).slice() };
  if (m.rel && m.rel.length) o.rel = m.rel.map((x) => ({ id: x.id, lv: x.lv }));
  if (m.eq && m.eq.length) o.eq = m.eq.map((x) => ({ id: x.id }));
  if (m.nofx) o.nofx = 1;
  if (m.gr) o.gr = m.gr;
  if (m.fl) o.fl = m.fl;
  if (m.sm) o.sm = 1;
  if (m.burn) o.burn = m.burn;
  if (m.rd) o.rd = Object.assign({}, m.rd, { kw: Object.assign({}, m.rd.kw), dr: (m.rd.dr || []).slice(), add: m.rd.add.slice() });
  return o;
};

// признаки, ради которых бой каждый раз просматривает стол: если ни у кого в бою их нет, просмотр пропускается
const FIGHT_FLAGS = ['fallen', 'huntX', 'silenceHunt', 'lastX', 'luck', 'guard', 'reflect', 'rush', 'lastStand', 'ambX', 'ambRushAll', 'bigAll', 'allThirst',
  'bridge', 'cover', 'chapel', 'save', 'fireUp', 'spread', 'burnWeak', 'burnAll', 'boltN', 'boltAll', 'needLess', 'attCharge'];

// что карта приносит в бой: обработчики и признаки (запоминается — карты не меняются)
const NOTES = new Map();
function notesOf(id) {
  let l = NOTES.get(id);
  if (!l) {
    const c = CARD[id];
    l = Object.keys(c.fx).concat(FIGHT_FLAGS.filter((k) => c[k]));
    if (id === 'no_norns') l.push('norns');
    if (id === 'gb_fate') l.push('fate');
    NOTES.set(id, l);
  }
  return l;
}
// свойства бойца: тоже один набор ключей, чего нет — 0. Список настоящих — kwList
const KW_NONE = Object.fromEntries(KW_IDS.map((k) => [k, 0]));
const kwAll = (kw) => Object.assign({}, KW_NONE, kw);
const kwList = (m) => Object.keys(m.kw).filter((k) => m.kw[k]);
// боец: у всех один и тот же набор полей — так бой идёт заметно быстрее (на телефоне боты ходят вдвое меньше времени)
const fighter = (m, s, ou) => ({
  u: m.u, id: m.id, atk: m.atk, hp: m.hp, g: m.g || 0, kw: kwAll(m.kw), dr: m.dr ? m.dr.slice() : [],
  rel: m.rel && m.rel.length ? m.rel.map((x) => ({ id: x.id, lv: x.lv })) : undefined, eq: m.eq && m.eq.length ? m.eq.map((x) => ({ id: x.id })) : undefined,
  nofx: m.nofx ? 1 : 0, gr: m.gr || 0, fl: m.fl || 0, sm: m.sm ? 1 : 0, burn: m.burn || 0,
  rd: m.rd ? Object.assign({}, m.rd, { kw: Object.assign({}, m.rd.kw), dr: (m.rd.dr || []).slice(), add: m.rd.add.slice() }) : null,
  s, att: false, mhp: m.hp, ou, dead: false, left: 0, killer: null, silent: 0, jail: null, stun: 0, bo: null, bsrc: null, bs: 0,
  cnt: 0, kc: 0, gk: 0, gk1: 0, sv: 0, ch: 0, br: 0, ch1: 0, back1: 0, off: 0, mir: 0, cr: 0, fa: 0,
});

// все ключи, о которых спрашивает бой: заранее в одном объекте — так быстрее
const FIGHT_ON = Object.fromEntries(FIGHT_FLAGS.concat(['norns', 'fate', 'rel', 'storm', 'fires', 'healed', 'hheal', 'luckyC', 'sum', 'offed', 'bolt', 'ambF', 'shieldLost', 'foeDie', 'fkill', 'struck', 'burnt', 'friendDie', 'reborned', 'nbAtt', 'soc']).map((k) => [k, 0]));
const KW_BODY = ['build', 'big', 'ride', 'amb']; // это не «свойство», которое можно смыть: чем существо является
const KW_SELF = ['build', 'big', 'ride']; // а это ещё и нельзя передать другому (поглощение, Слияние, Алхимик): дракон, съев Баллисту, Постройкой не становится
// quiet — без журнала (пробные бои ботов): итог тот же
function runCombat(sideA, sideB, seed, quiet) {
  const st = { s: seed >>> 0 };
  const r = rngFrom(st, 's');
  const sides = [sideA, sideB];
  const B = sides.map((S, s) => (S.board || []).map((m) => fighter(m, s, m.u)));
  // что останется навсегда (по номеру существа на столе), Добыча, «сразу атакуют», Вождь павших
  const perm = [{}, {}], prey = [0, 0], rush = [];
  const flag = (m, k) => !m.nofx && CARD[m.id][k];
  const fallen = [0, 1].map((s) => sum(B[s], (m) => (flag(m, 'fallen') ? CARD[m.id].fallen * (m.g ? 2 : 1) : 0)));
  // силы героя стороны: 0 — такой нет, 1 — есть, 2 — усиленная (рост героя)
  const PW = sides.map((S) => S.pws || (S.pw || S.hero ? { [S.pw || S.hero]: 1 } : {}));
  const pw = (s, k) => PW[s][k] || 0;
  // Засада: кто ещё сидит в руке и сколько уже вышло; грабёж — золото на следующий ход; сколько здоровья вернула Жажда
  const amb = sides.map((S, s) => (S.hand || []).map((m) => fighter(m, s, m.u))), ambN = [0, 0];
  const loot = [0, 0], healed = [0, 0], kills = [0, 0], gone = [0, 0], struck1 = [0, 0];
  const has = (m, key) => !m.nofx && (CARD[m.id].fx[key] || (m.rd && CARD[m.rd.id].fx[key]));
  // признак самого существа или его всадника; сколько всего даёт признак k у живых стороны s (золотые — вдвое)
  const flag2 = (m, k) => flag(m, k) || (m.rd && !m.nofx && CARD[m.rd.id][k]);
  const sumFlag = (s, k) => (on[k] ? sum(C.alive(s), (f) => (flag(f, k) ? CARD[f.id][k] * (f.g ? 2 : 1) : 0)) : 0);
  const anyFlag = (s, k) => !!on[k] && C.alive(s).some((f) => flag(f, k));
  const pk = (s, k) => (sides[s].perk && sides[s].perk[k]) || 0;
  // Гроза: заряды туч, прибавка к силе молнии навсегда (на выходе — volt), сколько раз ударила; счётчики сил героев за бой
  const cloud = [0, 0], volt = [0, 0], bolts = [0, 0], burnt = [0, 0], cnt = [{}, {}], nth = (s, k, max) => { const c = cnt[s][k] || 0; if (c >= max) return false; cnt[s][k] = c + 1; return true; };
  const stormy = sides.map((S, s) => B[s].concat(S.hand || []).some((m) => isTribe(m, 'bu')) || pw(s, 'velimira') > 0 || !!(S.perk && (S.perk.cloud || S.perk.volt2)));
  let begun = false, attN = 0; // была ли уже атака (до неё молнии и огонь не действуют) и сколько всего атак
  const lead = sides.map((S, s) => B[s].slice(0, 2)); // кто стоял первым и вторым в начале боя
  const deadLog = [[], []]; // кто погиб, по порядку (для Гретты)
  const log = quiet ? { push() {} } : [];
  // on — какие обработчики и признаки вообще есть в этом бою
  const on = Object.assign({}, FIGHT_ON);
  const note = (m) => { for (const k of notesOf(m.id)) on[k] = 1; if (m.rel && m.rel.length) on.rel = 1; if (m.rd) for (const k of notesOf(m.rd.id)) on[k] = 1; };
  for (const l of B) l.forEach(note);
  for (const l of amb) l.forEach(note);
  const q = []; // отложенные срабатывания: «получив урон», «потеряло Щит»
  let uid = 1000000;

  const onBoard = (s) => B[s].filter((m) => !m.dead);   // стоят на столе (в том числе уже смертельно раненные)
  const C = {
    log,
    pw,
    rand: r.pick,
    alive(s) { const l = B[s], a = []; for (let i = 0; i < l.length; i++) { const m = l[i]; if (!m.dead && m.hp > 0) a.push(m); } return a; },
    trig(m) { log.push({ e: 'trig', u: m.u }); },
    buff(m, a, h) { if (!m) return; m.atk = Math.max(0, m.atk + a); m.hp += h; if (h > 0 && m.mhp != null) m.mhp += h; log.push({ e: 'buf', u: m.u, atk: m.atk, hp: m.hp }); },
    // восстановить здоровье (не выше mhp); «Когда ваше существо восстанавливает здоровье» — после
    heal(t, n) {
      if (!t || !live(t) || !(n > 0)) return;
      const h = Math.min(n, (t.mhp == null ? t.hp : t.mhp) - t.hp);
      if (h <= 0) return;
      t.hp += h;
      log.push({ e: 'heal', u: t.u, n: h, hp: t.hp });
      if (t.burn && !anyFlag(1 - t.s, 'burnAll')) { t.burn = 0; log.push({ e: 'burn', u: t.u, n: 0 }); }
      const s = t.s;
      if (on.healed) q.push(() => { for (const f of C.alive(s)) if (has(f, 'healed')) { C.trig(f); fx(f, 'healed', t); } });
    },
    // Прилив этой стороны (Пираты)
    tide: (s) => sides[s].tide || 0,
    // живые соседи того, кто сам уже без здоровья (для Собора)
    near2(m) { return C.nearDead(m); },
    // живые соседи существа на его стороне
    near(m) { const a = C.alive(m.s); const i = a.indexOf(m); return i < 0 ? [] : [a[i - 1], a[i + 1]].filter(Boolean); },
    setAtk(m, v) { m.atk = v; log.push({ e: 'buf', u: m.u, atk: m.atk, hp: m.hp }); },
    // навсегда: усиление, которое останется на существе и после боя (Охота, закалка, Вождь павших)
    perm(m, a, h) {
      if (!m) return;
      if (live(m)) C.buff(m, a, h);
      if (m.ou == null) return;
      const p = perm[m.s][m.ou] || (perm[m.s][m.ou] = { a: 0, h: 0 });
      p.a += a; p.h += h;
      log.push({ e: 'perm', u: m.u, a, h });
    },
    casts: (s) => sides[s].casts || 0,
    // сколько здоровья не хватает герою стороны до полного (уже с учётом возвращённого в этом бою)
    miss: (s) => Math.max(0, (sides[s].miss || 0) - healed[s]),
    // грабёж: золото хозяину стороны в следующем ходу
    loot(s, n, m) { loot[s] += n; log.push({ e: 'loot', s, n, u: m ? m.u : null }); },
    // герой восстанавливает здоровье в бою (Жажда, Казимир): не выше полного; free — без предела THIRST_MAX за бой
    healHero(s, n, m, free) {
      let k = Math.min(n, C.miss(s));
      if (!free) k = Math.min(k, THIRST_MAX - healed[s]);
      if (!(k > 0)) return 0;
      healed[s] += k;
      log.push({ e: 'hhp', s, n: k, u: m ? m.u : null });
      if (on.hheal) q.push(() => { for (const f of C.alive(s)) if (has(f, 'hheal')) { C.trig(f); fx(f, 'hheal', k); } });
      return k;
    },
    // самое-самое живое существо стороны s по оценке f
    top(s, f) { let b = null, v = -Infinity; for (const x of C.alive(s)) { const y = f(x); if (y > v) { v = y; b = x; } } return b; },
    // луч от m к t без урона
    point(m, t) { log.push({ e: 'zap', f: m.u, s: m.s, t: t.u }); },
    // кубик (Гоблины): бросает m со стороны s; 5 и 6 — «Когда у вас выпадает удача»
    dice(m, s) {
      const l = C.alive(s), six = on.fate && l.some((x) => x.id === 'gb_fate' && !x.nofx);
      const x = rollDice(r, (on.luck ? sum(l, (y) => (flag(y, 'luck') ? CARD[y.id].luck * (y.g ? 2 : 1) : 0)) : 0) + ((sides[s].perk && sides[s].perk.luck) || 0), six);
      log.push({ e: 'dice', u: m ? m.u : null, s, n: x });
      if (x >= DICE_LUCK && on.luckyC) q.push(() => { for (const f of C.alive(s)) if (has(f, 'luckyC')) { C.trig(f); fx(f, 'luckyC'); } });
      return x;
    },
    // Гоблин-фокусник: t до конца боя становится обычной картой id
    turnInto(m, t, id) {
      const c = CARD[id];
      C.point(m, t);
      t.id = id; t.g = 0; t.atk = c.atk; t.hp = c.hp; t.mhp = c.hp; t.kw = kwAll({}); t.dr = []; t.nofx = 1; t.rel = undefined; t.eq = undefined; t.gr = 0; t.rd = null; t.bo = null; t.fl = 0;
      if (!quiet) log.push({ e: 'xf', u: t.u, m: snap(t) });
    },
    // Небесный паладин: Щит выдерживает два удара
    shield2(t) { if (!t.kw.shield) return; t.kw.shield = 2; log.push({ e: 'kw', u: t.u, k: 'shield', v: 2 }); },
    // Рыцарь-поединщик: бьются по очереди, пока одно не погибнет
    duel(m, t) {
      for (let i = 0; i < 60 && live(m) && live(t); i++) {
        if (!m.atk && !t.atk) break;
        log.push({ e: 'att', u: m.u, t: t.u });
        const da = m.atk, dt = t.atk;
        hit(t, da, m); hit(m, dt, t);
      }
      settle(m.s);
    },
    // Капитан абордажа: существо противника переходит к вам на этот бой — у вас появляется такое же, у противника оно тихо уходит
    steal(m, t) {
      if (!live(t) || !hasRoom(onBoard(m.s), t)) return;
      log.push({ e: 'zap', f: m.u, s: m.s, t: t.u });
      C.summonFor(m.s, m, t.id, t.g, 1, true, (x) => { x.atk = t.atk; x.hp = t.hp; x.mhp = t.hp; x.kw = Object.assign({}, t.kw); x.dr = (t.dr || []).slice(); if (t.eq) x.eq = t.eq; x.ou = null; if (t.nofx) x.nofx = 1; if (t.fl) x.fl = t.fl; if (t.rd) { x.rd = t.rd; x.bo = t.bo; } });
      t.left = 1; t.hp = 0;
      log.push({ e: 'hit', u: t.u, d: 0, hp: 0 });
      settle(m.s);
    },
    // Двойник: становится копией существа t (числа, свойства, эффекты)
    copyOf(m, t) {
      m.id = t.id; m.g = t.g; m.atk = t.atk; m.hp = t.hp; m.mhp = t.hp; m.kw = Object.assign({}, t.kw); m.dr = (t.dr || []).slice();
      if (t.nofx) m.nofx = 1;
      m.fl = t.fl;
      if (t.rd) { m.rd = Object.assign({}, t.rd); m.bo = Object.assign({}, t.bo); }
      fitBig(onBoard(m.s), m);
      note(m);
      if (!quiet) log.push({ e: 'xf', u: m.u, m: snap(m) });
    },
    // ближайшие живые соседи погибшего (он ещё в ряду)
    nearDead(d) {
      const l = B[d.s], i = l.indexOf(d), out = [];
      if (i < 0) return out;
      for (let j = i - 1; j >= 0; j--) if (live(l[j])) { out.push(l[j]); break; }
      for (let j = i + 1; j < l.length; j++) if (live(l[j])) { out.push(l[j]); break; }
      return out;
    },
    // n разных случайных живых существ стороны s
    some: (s, n) => r.shuffle(C.alive(s)).slice(0, n),
    get attN() { return attN; },
    rush(m) { if (live(m) && !rush.includes(m)) rush.push(m); },
    // Темница: t заперт, пока жив m; освобождается сам, когда m погибнет
    locked: (t) => !!(t.jail && live(t.jail)),
    lock(m, t) { if (!t || C.locked(t)) return; t.jail = m; log.push({ e: 'jail', u: t.u, by: m.u }); },
    // ---- Гроза ----
    charge(s, n, m) { if (!(n > 0)) return; stormy[s] = true; on.storm = 1; cloud[s] += n; log.push({ e: 'cloud', s, n: cloud[s], need: needOf(s), u: m ? m.u : null }); },
    voltUp(s, n, m) { volt[s] += n; log.push({ e: 'volt', s, n, u: m ? m.u : null }); },
    // молния вне очереди (Буревестник, Гоблин-громоотвод): до первой атаки ждёт её
    bolt(s, m) { stormy[s] = true; on.storm = 1; if (begun) q.push(() => strike(s, m)); else late.push([s, m]); },
    // ---- Огонь ----
    ignite(src, t, n, s) {
      if (!t || !live(t) || !(n > 0)) return;
      const w = src ? src.s : s;
      if (t.s === w) return;
      const k = n + sumFlag(w, 'fireUp') + 2 * pk(w, 'fire');
      t.burn = (t.burn || 0) + k; t.bsrc = src && !src.storm ? src : null; t.bs = w;
      on.fires = 1;
      log.push({ e: 'burn', u: t.u, n: t.burn, f: src ? src.u : null, s: w });
    },
    // ---- Наездники ----
    // посадить всадника r на своё существо t: и бонус его фракции
    seat(t, r2) {
      if (!live(t) || !canCarry(t)) return false;
      putRider(t, r2);
      note(t);
      log.push({ e: 'mount', u: t.u, m: quiet ? null : snap(t) });
      bonus(t);
      return true;
    },
    give(m, k) { if (m.kw[k]) return; m.kw[k] = 1; log.push({ e: 'kw', u: m.u, k, v: 1 }); },
    // смыть все свойства (кроме того, чем существо является: Постройка, Громадина)
    strip(m) { for (const k of kwList(m)) if (!KW_BODY.includes(k)) C.take(m, k); },
    take(m, k) { if (!m.kw[k]) return; m.kw[k] = 0; log.push({ e: 'kw', u: m.u, k, v: 0 }); },
    dmg(src, t, amt, heroSide) {
      if (!t || !live(t)) return;
      log.push({ e: 'zap', f: src ? src.u : null, s: src ? src.s : heroSide, t: t.u });
      hit(t, amt, src);
    },
    zapAll(src, s, amt) { for (const t of C.alive(s)) C.dmg(src, t, amt); },
    // живое существо слева от m (на его стороне)
    left(m) { const a = C.alive(m.s); const i = a.indexOf(m); return i > 0 ? a[i - 1] : null; },
    // уничтожить своё существо (Шолотль, Тескатлипока): Щит не спасает
    kill(src, t) {
      if (!t || !live(t)) return;
      log.push({ e: 'zap', f: src.u, s: src.s, t: t.u });
      log.push({ e: 'hit', u: t.u, d: t.hp, hp: 0 });
      t.hp = 0;
    },
    // призвать рядом с существом m: на место погибшего или справа от живого.
    // back — это Возрождение, а не призыв: «когда вы призываете» не срабатывает; prep — поправить существо до показа
    summonFor(s, m, id, g, count, back, prep) {
      let idx = m === 'first' ? 0 : B[s].indexOf(m);
      if (m === 'first') idx = 0; else if (idx < 0) idx = B[s].length; else if (!m.dead) idx++;
      const out = [];
      for (let i = 0; i < (count || 1); i++) {
        if (!hasRoom(onBoard(s))) break;
        const zc = pw(s, 'amaterasu2');
        let g2 = g;
        if (!back && zc && hasRoom(onBoard(s))) { cnt[s].mir = (cnt[s].mir || 0) + 1; if (cnt[s].mir % (4 - zc) === 0) { if (!g) { g2 = 1; log.push({ e: 'hero', s }); } } }
        const t = mk(id, g2, s);
        if (g2 && !g) t.mir = 1;
        if (back && m && m.ou != null) t.ou = m.ou;
        if (back && m && m.sm) t.sm = 1;
        if (prep) { prep(t); if (t.mir) { t.atk *= 2; t.hp *= 2; t.mhp *= 2; } }
        if (!hasRoom(onBoard(s), t)) break; // Громадине нужно два места
        B[s].splice(idx, 0, t);
        if (!quiet) log.push({ e: 'sum', s, i: B[s].slice(0, idx).filter((x) => !x.dead).length, m: snap(t) });
        idx++;
        out.push(t);
        // Дар «Некрополь»: призванные +1/+1
        if (!back && sides[s].perk && sides[s].perk.sum) C.buff(t, sides[s].perk.sum, sides[s].perk.sum);
        if (!back && on.sum) q.push(() => { for (const f of C.alive(s)) if (f !== t && has(f, 'sum')) { C.trig(f); fx(f, 'sum', t); } });
        if (!back && on.rush && C.alive(s).some((f) => flag(f, 'rush'))) rush.push(t);
      }
      return out;
    },
  };

  function mk(id, g, s) {
    const c = CARD[id], k = g ? 2 : 1;
    const kw = {};
    for (const x of c.kw) kw[x] = 1;
    const m = fighter({ u: uid++, id, atk: c.atk * k, hp: c.hp * k, g: g ? 1 : 0, kw, fl: kw.build ? 1 : 0 }, s, undefined);
    note(m);
    return m;
  }
  function fx(m, key, extra) {
    if (m.nofx) return;
    const f = CARD[m.id].fx[key], f2 = m.rd && CARD[m.rd.id].fx[key], g2 = m.rd && m.rd.g;
    if (f) for (let j = 0; j < (m.g ? 2 : 1); j++) f(C, m.s, m, 1, extra); // золотое — ещё раз
    if (f2) for (let j = 0; j < (g2 ? 2 : 1); j++) f2(C, m.s, m, 1, extra); // умение всадника действует у пары
  }

  // ---- бонус скакуна: по фракциям того, на ком едут (Всадница тысячи земель — по всем фракциям стола) ----
  function bonus(m) {
    const rc = CARD[m.rd.id], x = bonX(m), n = sides[m.s].tier || 1;
    if (rc.bonX) C.give(m, 'shield');
    m.bo = {};
    for (const t of bonTribes(m, C.alive(m.s))) {
      const b = MOUNT[t];
      if (b.kw) C.give(m, b.kw);
      if (b.k) m.bo[b.k] = x;
      if (b.soc) b.soc(C, m.s, m, n, x);
    }
    if (m.bo.dash && !begun) for (let i = 0; i < m.bo.dash; i++) rush.push(m);
  }
  // скакун погиб: всадник пересаживается на соседа (Владыка степи, Рогнеда) или встаёт рядом пешим
  function dismount(d) {
    const s = d.s, rd = d.rd;
    const r2 = { u: rd.u, id: rd.id, atk: rd.atk, hp: rd.hp, g: rd.g, kw: Object.assign({}, rd.kw), dr: (rd.dr || []).slice() };
    d.rd = null;
    const hop = CARD[rd.id].hop || nth(s, 'hop', pw(s, 'rogneda') > 1 ? 3 : pw(s, 'rogneda'));
    const to = hop ? C.nearDead(d).find(canCarry) : null;
    if (to) { if (!CARD[rd.id].hop) log.push({ e: 'hero', s }); C.seat(to, r2); return; }
    if (hop && !CARD[rd.id].hop) cnt[s].hop--; // не на кого — попытка не потрачена
    const t = C.summonFor(s, d, rd.id, rd.g, 1, true, (x) => { x.atk = rd.atk; x.hp = rd.hp; x.mhp = rd.hp; x.kw = kwAll(r2.kw); x.dr = r2.dr; x.off = 1; })[0];
    if (!t) return;
    const pb = pk(s, 'offB');
    if (pb) { C.buff(t, 8 * pb, 8 * pb); C.give(t, 'shield'); }
    if (on.offed) q.push(() => { for (const f of C.alive(s)) if (has(f, 'offed')) { C.trig(f); fx(f, 'offed', t); } });
    const pr = pw(s, 'rogneda2');
    if (pr) log.push({ e: 'hero', s });
    if (pr > 1) C.give(t, 'shield');
    if (pr || flag(t, 'offRush')) rush.push(t);
  }

  // ---- Гроза: сколько зарядов нужно, сила, удар ----
  const late = []; // молнии, которые ждут первой атаки
  const needOf = (s) => Math.max(2, STORM_NEED - sumFlag(s, 'needLess') - pw(s, 'velimira'));
  function strike(s, m) {
    const en = C.alive(1 - s);
    if (!en.length) return;
    const n = voltOf(sides[s].tier, (sides[s].volt || 0) + volt[s] + 2 * pk(s, 'volt2'));
    const hits = anyFlag(s, 'boltAll') ? en : r.shuffle(en).slice(0, STORM_HITS + sumFlag(s, 'boltN') + pk(s, 'volt2'));
    bolts[s]++;
    log.push({ e: 'bolt', s, t: hits.map((t) => t.u), n, u: m ? m.u : null });
    let kill = 0;
    for (const t of hits) { hit(t, n, null); if (t.hp <= 0) kill = 1; }
    if (kill && pw(s, 'velimira2') && nth(s, 'vel', 2 * pw(s, 'velimira2'))) { log.push({ e: 'hero', s }); C.voltUp(s, 2); }
    if (on.bolt) for (const f of C.alive(s)) if (has(f, 'bolt')) { C.trig(f); fx(f, 'bolt'); }
  }
  // туча заряжена — молния; вернёт true, если ударила
  function stormGo() {
    if (!begun || !on.storm) return false;
    for (const s of [0, 1]) if (stormy[s] && cloud[s] >= needOf(s) && C.alive(1 - s).length) { cloud[s] -= needOf(s); log.push({ e: 'cloud', s, n: cloud[s], need: needOf(s), u: null }); strike(s); return true; }
    return false;
  }
  // ожог: горящий теряет здоровье
  function scorch(x) { if (!x.burn || !live(x)) return; log.push({ e: 'scorch', u: x.u }); hit(x, x.burn, null, x.bsrc && x.bsrc.s !== x.s ? x.bsrc : null); }
  // Засада: на место погибшего d выходит следующее существо из руки
  const ambMax = (s) => AMB_MAX + pw(s, 'reynar2') + (pw(s, 'reynar') > 1 ? 1 : 0) + ((sides[s].perk && sides[s].perk.amb) || 0) + (on.ambX ? sum(C.alive(s), (f) => (flag(f, 'ambX') ? CARD[f.id].ambX * (f.g ? 2 : 1) : 0)) : 0);
  function ambush(d) {
    const s = d.s, i = amb[s].length ? amb[s].findIndex((m) => hasRoom(onBoard(s), m)) : -1;
    if (i < 0 || ambN[s] >= ambMax(s)) return;
    const t = amb[s].splice(i, 1)[0];
    let at = B[s].indexOf(d);
    if (at < 0) at = B[s].length;
    B[s].splice(at, 0, t);
    ambN[s]++;
    if (!quiet) log.push({ e: 'sum', s, i: B[s].slice(0, at).filter((x) => !x.dead).length, m: snap(t), amb: 1 });
    const pb = sides[s].perk && sides[s].perk.ambB;
    if (pb) C.buff(t, 6 * pb, 6 * pb);
    if (has(t, 'amb')) q.push(() => { if (live(t)) { C.trig(t); fx(t, 'amb', d); } });
    if (on.ambF) q.push(() => { for (const f of C.alive(s)) if (f !== t && live(t) && has(f, 'ambF')) { C.trig(f); fx(f, 'ambF', t); } });
    if (flag(t, 'ambRush') || (on.ambRushAll && C.alive(s).some((f) => flag(f, 'ambRushAll')))) rush.push(t);
  }

  // by — кому засчитать убийство (по умолчанию src); возвращает, сколько урона сберегла Каменная кожа
  function hit(t, amt, src, by) {
    if (amt <= 0 || !live(t)) return 0;
    if (t.kw.shield) {
      if (t.kw.shield > 1) { t.kw.shield--; log.push({ e: 'kw', u: t.u, k: 'shield', v: t.kw.shield }); return 0; }
      t.kw.shield = 0;
      log.push({ e: 'kw', u: t.u, k: 'shield', v: 0 });
      const s = t.s;
      if (pw(s, 'ra') && nth(s, 'ra', pw(s, 'ra'))) q.push(() => { if (live(t)) { log.push({ e: 'hero', s }); C.give(t, 'shield'); } });
      if (on.shieldLost) q.push(() => { for (const f of C.alive(s)) if (has(f, 'shieldLost')) { C.trig(f); fx(f, 'shieldLost', t); } });
      return 0;
    }
    // Бастион: соседи получают меньше урона
    if (on.cover) { let k = 0; for (const x of C.near(t)) if (flag(x, 'cover')) k += CARD[x.id].cover * floorsOf(x) * (x.g ? 2 : 1); if (k) amt = Math.max(1, amt - k); }
    // Каменная кожа: вдвое меньше урона, с округлением вверх
    let saved = 0;
    if (t.kw.stone) { const a2 = Math.ceil(amt / 2); saved = amt - a2; amt = a2; }
    t.hp -= amt;
    log.push(saved ? { e: 'hit', u: t.u, d: amt, hp: t.hp, st: 1 } : { e: 'hit', u: t.u, d: amt, hp: t.hp });
    if (src && src.kw && src.kw.poison) {
      if (t.hp > 0) { t.hp = 0; log.push({ e: 'hit', u: t.u, d: 0, hp: 0, poison: 1 }); }
      // Яд одноразовый — пропадает, как только нанёс урон существу (Щит его не тратит)
      src.kw.poison = 0; log.push({ e: 'kw', u: src.u, k: 'poison', v: 0 });
    }
    // Кафедральный собор: сосед остаётся с 1 здоровьем
    if (t.hp <= 0 && on.save) {
      const c = C.near2(t).find((x) => flag(x, 'save') && (x.sv || 0) < floorsOf(x) * (x.g ? 2 : 1));
      if (c) { c.sv = (c.sv || 0) + 1; C.trig(c); t.hp = 1; log.push({ e: 'save', u: t.u, by: c.u }); }
    }
    const k = by || src;
    if (t.hp <= 0 && !t.killer && k && k.s !== t.s) t.killer = k;
    if (t.hp > 0 && has(t, 'hurt')) q.push(() => { if (live(t)) { C.trig(t); fx(t, 'hurt'); } });
    return saved;
  }

  // Охота — во сколько раз больше (Жрец кровавой луны, Дар «Вечная охота»)
  const huntX = (s, k) => 1 + (!on.huntX ? 0 : sum(C.alive(s), (f) => (f !== k && flag(f, 'huntX') ? (f.g ? 2 : 1) : 0))) + ((sides[s].perk && sides[s].perk.hunt) || 0);
  // кто кого убил: Охота и Добыча, «когда ваше существо убивает», Король волков, Костяной царь, Ведьма возмездия, Вождь павших
  function credit(d) {
    if (d.left) return;
    const s = d.s, k = d.killer;
    if (fallen[s] && d.ou != null) C.perm(d, fallen[s], fallen[s]);
    if (on.foeDie) for (const f of C.alive(1 - s)) if (has(f, 'foeDie')) { C.trig(f); fx(f, 'foeDie', d); }
    if (!k || k.s === s) return;
    const ks = k.s;
    if (k.kw.hunt) {
      prey[ks]++;
      const x = huntX(ks, k) * (k.g ? 2 : 1);
      if (live(k)) C.trig(k);
      C.perm(k, x, x);
      if (on.silenceHunt && C.alive(ks).some((f) => flag(f, 'silenceHunt'))) { d.silent = 1; log.push({ e: 'mute', u: d.u, by: k.u }); }
    }
    // Ранульф: вожак убил — сосед справа атакует; Вальдрик: первый убитый встаёт на вашу сторону
    if (pw(ks, 'ranulf2') && k === lead[ks][0] && live(k)) { const a = C.alive(ks), x = a[a.indexOf(k) + 1]; if (x && !isBuild(x) && x.atk > 0 && nth(ks, 'pack', 3 * pw(ks, 'ranulf2'))) { log.push({ e: 'hero', s: ks }); rush.push(x); } }
    if (pw(ks, 'susanoo') && d.atk > 0 && nth(ks, 'rise', pw(ks, 'susanoo'))) q.push(() => { log.push({ e: 'hero', s: ks }); if (!C.summonFor(ks, live(k) ? k : null, 'tk_hito', 0, 1, false, (t) => { t.atk = d.atk; t.hp = 1; t.mhp = 1; }).length) cnt[ks].rise--; });
    if (k.bo && k.bo.gold && !k.gk1) { k.gk1 = 1; C.loot(ks, k.bo.gold, k); }
    // Марика и Казимир: первые убийства за бой; Жажда — здоровье герою (у Прародителя — у всех и без предела)
    if (kills[ks] < pw(ks, 'marika2')) { log.push({ e: 'hero', s: ks }); C.loot(ks, 1, k); }
    if (kills[ks] < 2 * pw(ks, 'kazimir2') && C.miss(ks)) { log.push({ e: 'hero', s: ks }); C.healHero(ks, 1, k); }
    kills[ks]++;
    const all = on.allThirst && C.alive(ks).some((f) => flag(f, 'allThirst'));
    if (k.kw.thirst || all) C.healHero(ks, k.g ? 2 : 1, k, all);
    k.kc = (k.kc || 0) + 1;
    if (live(k) && has(k, 'kill')) { C.trig(k); fx(k, 'kill', d); }
    if (on.fkill) for (const f of C.alive(ks)) if (has(f, 'fkill')) { C.trig(f); fx(f, 'fkill', k); }
  }
  // Последний удар: погибший бьёт убийцу (а если тот погиб — случайное существо противника).
  // Хранительница клятв и Дар «Зал героев» — ещё раз, Белый медведь — дважды, Исполин вьюги — всех сразу
  function lastBlow(d) {
    const s = d.s;
    if (d.silent || d.left || !(d.atk > 0)) return;
    if (!d.kw.last) { if (!nth(s, 'word', 2 * pw(s, 'hel2'))) return; log.push({ e: 'hero', s }); }
    let x = 1 + ((sides[s].perk && sides[s].perk.lastX) || 0) + (flag(d, 'last2') ? (d.g ? 2 : 1) : 0);
    if (on.lastX) x += sum(C.alive(s), (f) => (flag(f, 'lastX') ? (f.g ? 2 : 1) : 0));
    for (let i = 0; i < x; i++) {
      const en = C.alive(1 - s);
      if (!en.length) break;
      const k = d.killer, l = flag(d, 'lastAll') ? en : [k && k.s !== s && live(k) ? k : r.pick(en)];
      l.forEach((t, j) => { log.push({ e: 'zap', f: d.u, s, t: t.u, k: j ? 'lasts' : 'last' }); hit(t, d.atk, null, d); });
      if (on.struck) for (const f of C.alive(s)) if (has(f, 'struck')) { C.trig(f); fx(f, 'struck', d); }
    }
  }

  // что делает сила героя, когда погибло его существо d (по порядку гибели)
  function heroDeath(d) {
    const s = d.s, lv = sides[s].tier || 1, k = d.killer && d.killer.s !== s && live(d.killer) ? d.killer : null;
    const h1 = () => log.push({ e: 'hero', s });
    if (pw(s, 'susanoo2') && k && lead[s].slice(0, pw(s, 'susanoo2')).includes(d)) { h1(); C.point(d, k); C.buff(k, -Math.floor(k.atk / 2), -Math.floor(k.hp / 2)); }
    if (pw(s, 'baltazar2') && nth(s, 'ash', pw(s, 'baltazar2')) && k) { h1(); C.point(d, k); C.strip(k); const n = Math.min(k.atk, 2 * lv); if (n) C.buff(k, -n, 0); }
    if (pw(s, 'zhil') && nth(s, 'shot', pw(s, 'zhil')) && k) { h1(); C.dmg(null, k, 3 * lv, s); }
    if (pw(s, 'pele2') && C.alive(1 - s).length && nth(s, 'boom', pw(s, 'pele2'))) { h1(); for (const t of r.shuffle(C.alive(1 - s)).slice(0, 3)) C.dmg(null, t, lv, s); }
    if (pw(s, 'ursula2') && isBig(d) && C.alive(1 - s).length && nth(s, 'fall', pw(s, 'ursula2'))) { const t = r.pick(C.alive(1 - s)), n = Math.max(1, Math.ceil((d.mhp || 1) / 2)), l = [t].concat(C.near(t)); h1(); for (const x of l) C.dmg(d, x, n); }
  }

  const iz = [0, 0], fr = [0, 0], lone = [0, 0], solo = [0, 0];
  // Пряхи судьбы и Дар «Нить судьбы» складываются: +1 за карту, +2 за золотую, +1 за Дар
  const moreDr = (s) => (!on.norns ? 0 : sum(C.alive(s), (m) => (m.id === 'no_norns' && !m.nofx ? (m.g ? 2 : 1) : 0))) + ((sides[s].perk && +sides[s].perk.dr) || 0);

  // разобрать последствия: срабатывания, гибель, Посмертия, Возрождение — пока что-то происходит
  function settle(first) {
    for (let guard = 0; guard < 500; guard++) {
      while (q.length) q.shift()();
      let dead = null;
      for (let j = 0; j < 2; j++) { const l = B[j ? 1 - first : first]; for (let i = 0; i < l.length; i++) if (l[i].hp <= 0 && !l[i].dead) (dead || (dead = [])).push(l[i]); }
      if (!dead) { if (stormGo()) continue; return; }
      let gone1 = 0;
      for (const d of dead) { d.dead = true; if (d.left) continue; gone1++; deadLog[d.s].push(d.id); log.push({ e: 'die', u: d.u }); }
      for (const d of dead) if (d.left) log.push({ e: 'die', u: d.u });
      // каждая гибель — заряд обеим тучам
      if (gone1) for (const s of [first, 1 - first]) if (stormy[s]) C.charge(s, gone1);
      for (const d of dead) credit(d);
      for (const d of dead) if (!d.left) heroDeath(d);
      // горящий погиб: огонь переходит на соседей
      if (on.fires) for (const d of dead) {
        if (!d.burn || d.left || d.bs === d.s) continue;
        const w = d.bs;
        burnt[w]++;
        const n = d.burn + sumFlag(w, 'spread') + 2 * pw(w, 'ksantia2');
        for (const x of C.nearDead(d)) if ((x.burn || 0) < n) { x.burn = n; x.bs = w; x.bsrc = d.bsrc; log.push({ e: 'burn', u: x.u, n, f: d.u, s: w, sp: 1 }); }
        if (on.burnt) for (const f of C.alive(w)) if (has(f, 'burnt')) { C.trig(f); fx(f, 'burnt', d); }
      }
      for (const d of dead) if (d.kw.last || pw(d.s, 'hel2')) lastBlow(d);
      for (const d of dead) {
        const s = d.s, more = moreDr(s);
        if (d.left) continue;
        // Король волков: у такого существа не срабатывают только его Посмертия, Возрождение и Расщепление
        const mute = !!d.silent, dies = !mute && !d.nofx && hasDr(d);
        if (dies) log.push({ e: 'dr', u: d.u, s });
        if (!mute) {
          // своё Посмертие: 1 + (золотое) + «ещё раз»; переданные Слиянием — 1 + «ещё раз»
          const f = d.nofx ? null : CARD[d.id].fx.dr;
          if (f) for (let i = 0, t = 1 + (d.g ? 1 : 0) + more; i < t; i++) f(C, s, d, 1);
          for (let i = 0; i < 1 + more; i++) for (const x of d.dr) if (EXTRA_DR[x]) EXTRA_DR[x].run(C, s, d);
        }
        if (on.friendDie) for (const f of C.alive(s)) if (has(f, 'friendDie')) { C.trig(f); fx(f, 'friendDie', d); }
        // реликвия «Череп предка»
        if (on.rel) for (const f of C.alive(s)) { const k = relLv(f, 'r_skull'); if (k) { C.trig(f); C.buff(f, k, k); } }
        // Идзанами: первое погибшее существо призывает Скелета по уровню таверны
        if (iz[s] < pw(s, 'izanami')) {
          iz[s]++;
          const lv = sides[s].tier || 1;
          log.push({ e: 'hero', s });
          const t = C.summonFor(s, d, 'tk_hito', 0)[0];
          if (t && lv > 1) C.buff(t, lv - 1, lv - 1);
        }
        // вторые силы героев: Хель, Фрейя, Морриган
        if (fr[s] < 2 * pw(s, 'freya2')) { fr[s]++; const t = r.pick(C.alive(s).filter((x) => !x.kw.shield)); if (t) { log.push({ e: 'hero', s }); C.give(t, 'shield'); } }
        if (pw(s, 'morrigan2')) { const t = r.pick(C.alive(1 - s)); if (t) { log.push({ e: 'hero', s }); C.dmg(null, t, pw(s, 'morrigan2'), s); } }
        // место «Старое кладбище»: на место первого погибшего встаёт Скелет
        if (!gone[s]++ && sides[s].place === 'grave') { const lv = sides[s].tier || 1; C.summonFor(s, d, 'tk_hito', 0, 1, false, (t) => { t.atk = lv; t.hp = lv; t.mhp = lv; }); }
        // всадник: скакун Нежити оставляет Скелета, сам всадник пересаживается или встаёт пешим
        if (d.rd) {
          if (d.bo && d.bo.bone) { const lv = (sides[s].tier || 1) * d.bo.bone; C.summonFor(s, d, 'tk_hito', 0, 1, false, (t) => { t.atk = lv; t.hp = lv; t.mhp = lv; }); }
          d.atk = Math.max(0, d.atk - d.rd.atk);
          for (const k of d.rd.add) d.kw[k] = 0;
          dismount(d);
        }
        // Придорожная часовня: первый погибший сосед возвращается
        if (on.chapel && !d.nofx && !d.back1) {
          const c = C.nearDead(d).find((x) => flag(x, 'chapel') && (x.ch || 0) < (x.g ? 2 : 1));
          if (c && hasRoom(onBoard(s), d)) {
            c.ch = (c.ch || 0) + 1; C.trig(c); log.push({ e: 'zap', f: c.u, s, t: d.u, k: 'bless' });
            const h = Math.max(1, Math.ceil((d.mhp || 1) * Math.min(3, floorsOf(c)) / 3));
            C.summonFor(s, d, d.id, d.g, 1, true, (t) => { t.atk = d.atk; t.hp = h; t.mhp = h; t.back1 = 1; if (d.fl) t.fl = d.fl; });
          }
        }
        // Расщепление: две копии с половиной атаки и здоровья, без свойств и эффектов
        if (d.kw.split && !mute) {
          const a2 = Math.ceil(d.atk / 2), h2 = Math.max(1, Math.ceil((d.mhp || 1) / 2));
          C.summonFor(s, d, d.id, d.g, 2, false, (t) => { t.atk = a2; t.hp = h2; t.mhp = h2; t.kw = kwAll({}); t.nofx = 1; });
        }
        if (d.kw.reborn && !mute) {
          const c = CARD[d.id];
          const t = C.summonFor(s, d, d.id, d.g, 1, true)[0];
          if (t) {
            if (!c.rebornFull) t.hp = 1;
            t.kw.reborn = 0;
            if (c.rebornShield || (sides[s].perk && sides[s].perk.rebSh)) t.kw.shield = 1;
            if (!quiet) { const e = log[log.length - 1]; e.m = snap(t); e.reborn = 1; }
            // «Когда ваше существо возрождается» (Аббат монастыря)
            if (on.reborned) q.push(() => { for (const f of C.alive(s)) if (has(f, 'reborned')) { C.trig(f); fx(f, 'reborned', t); } });
          }
        }
        ambush(d);
      }
      for (const s of [0, 1]) B[s] = B[s].filter((m) => !m.dead);
      loneStand();
      // Освальд: остался один — враги теряют половину атаки
      for (const s of [0, 1]) if (begun && pw(s, 'osvald2') && !solo[s] && C.alive(s).length === 1 && C.alive(1 - s).length) {
        const m = C.alive(s)[0]; solo[s] = 1; log.push({ e: 'hero', s });
        for (const t of C.alive(1 - s)) if (t.atk > 1) C.setAtk(t, Math.ceil(t.atk / 2));
        if (pw(s, 'osvald2') > 1) { C.give(m, 'shield'); C.give(m, 'wind'); }
      }
    }
  }
  // Последний берсерк: остался один на своей стороне — раз за бой (и после Возрождения тоже один) +8/+8 и Ярость
  function loneStand() {
    if (!on.lastStand) return;
    for (const s of [0, 1]) {
      const a = C.alive(s);
      if (lone[s] || a.length !== 1 || !flag(a[0], 'lastStand')) continue;
      const m = a[0], x = CARD[m.id].lastStand * (m.g ? 2 : 1);
      lone[s] = 1; C.trig(m); C.buff(m, x, x); C.give(m, 'wind');
    }
  }

  let inBridge = false;
  function nextAttacker(s) {
    const l = B[s];
    let any = null;
    for (let i = 0; i < l.length; i++) { const m = l[i]; if (m.dead || m.hp <= 0 || m.atk <= 0 || m.kw.build || C.locked(m)) continue; if (!m.att) return m; if (!any) any = m; }
    if (any) for (const x of l) x.att = false; // все атаковали — круг заново
    return any;
  }

  function attack(a, depth) {
    const s = a.s;
    const en = C.alive(1 - s);
    if (!en.length || !live(a) || a.kw.build || C.locked(a)) return;
    if (a.stun) { a.stun = 0; log.push({ e: 'stun', u: a.u, v: 0 }); return; } // Освин: оглушён — первая атака пропущена
    // Скрытность и Темница: таких не атакуют (если других нет — можно)
    let pool = en;
    let hid = 0, tau = 0;
    for (const x of en) { if (x.kw.stealth || x.jail) hid++; if (x.kw.taunt) tau++; }
    if (hid) { const l = en.filter((x) => !C.locked(x)), l2 = l.filter((x) => !x.kw.stealth); pool = l2.length ? l2 : l.length ? l : en; }
    const taunts = tau ? pool.filter((x) => x.kw.taunt) : null;
    const cand = taunts && taunts.length ? taunts : pool;
    let t = flag(a, 'weakest') ? cand.reduce((b, x) => (x.hp < b.hp ? x : b)) : r.pick(cand);
    // Небесный заступник: первые атаки по другим вашим существам принимает на себя
    const g = on.guard && C.alive(t.s).find((x) => x !== t && flag(x, 'guard') && (x.gk || 0) < CARD[x.id].guard * (x.g ? 2 : 1));
    if (g) { g.gk = (g.gk || 0) + 1; C.trig(g); t = g; }
    attN++;
    if (!begun) { begun = true; for (const [w, m] of late) q.push(() => strike(w, m)); }
    log.push({ e: 'att', u: a.u, t: t.u });
    if (a.kw.stealth) C.take(a, 'stealth');
    // Глубокий ров: первая атака противника — мимо
    if (nth(1 - s, 'moat', pw(1 - s, 'brigitta2'))) { log.push({ e: 'hero', s: 1 - s }); log.push({ e: 'miss', u: a.u, t: t.u }); struck1[s] = 1; settle(s); return; }
    const beside = C.near(a), bo = a.bo || {};
    // Поджог и другие эффекты «атакуя» — до удара: погибнет цель — огонь перейдёт дальше
    if (a.kw.fire) C.ignite(a, t, sides[s].tier || 1);
    if (has(a, 'att')) { C.trig(a); fx(a, 'att', t); }
    // место «Турнирное поле»: первая атака стороны — двойной урон; Повелительница костров: горящий бьёт вдвое слабее
    let da = a.atk * (sides[s].place === 'joust' && !struck1[s] ? 2 : 1);
    if (a.burn && anyFlag(1 - s, 'burnWeak')) da = Math.ceil(da / 2);
    const dt = t.atk;
    struck1[s] = 1;
    // Великий мечник, Одноглазый великан и скакун-Великан бьют обоих соседей цели, Громадина — одного (с Держателем неба — обоих),
    // Торбранд: самое здоровое существо — тоже
    const wide = pw(s, 'torbrand2') && C.top(s, (x) => x.hp) === a ? pw(s, 'torbrand2') : 0;
    let nb = flag(a, 'cleave') || bo.sweep || wide > 1 || (a.kw.big && anyFlag(s, 'bigAll')) ? C.near(t) : [];
    if (!nb.length && (a.kw.big || wide)) { const x = r.pick(C.near(t)); nb = x ? [x] : []; }
    const burnNb = bo.breath ? C.near(t) : null;
    a.kc = 0;
    const stoneT = t.kw.stone;
    const saved = hit(t, da, a);
    // без ответного урона: стрелки, Конный копейщик (первая атака), Эльдар (первые атаки стороны)
    let free = flag(a, 'ranged');
    if (!free && dt > 0 && flag2(a, 'charge1') && !a.ch1) { a.ch1 = 1; free = 1; }
    if (!free && dt > 0 && nth(s, 'raid', 2 * pw(s, 'eldar2'))) { log.push({ e: 'hero', s }); free = 1; }
    if (!free) hit(a, dt, t);
    for (const x of nb) { log.push({ e: 'zap', f: a.u, s, t: x.u }); hit(x, da, a); }
    if (burnNb) for (const x of burnNb) C.dmg(a, x, (sides[s].tier || 1) * bo.breath);
    // Хозяин горы: сбережённое Каменной кожей получает атаковавший; Гримбольд: урон тому, кто ударил по Каменной коже
    if (saved > 0 && live(a) && anyFlag(t.s, 'reflect')) { log.push({ e: 'zap', f: t.u, s: t.s, t: a.u, k: 'stone' }); hit(a, saved, null, t); }
    if (stoneT && live(a) && pw(t.s, 'grimbold2')) { log.push({ e: 'hero', s: t.s }); log.push({ e: 'zap', f: t.u, s: t.s, t: a.u, k: 'stone' }); hit(a, (sides[t.s].tier || 1) * pw(t.s, 'grimbold2'), null, t); }
    // Шипы: атаковавший получает ещё 2 урона за уровень таверны хозяина шипов
    if (t.kw.thorns && live(a)) { log.push({ e: 'zap', f: t.u, s: t.s, t: a.u, k: 'thorns' }); hit(a, 2 * (sides[t.s].tier || 1), null, t); }
    if (live(a) && has(t, 'atd')) { C.trig(t); fx(t, 'atd', a); }
    // огонь: горящие участники схватки (с Первым пламенем — все горящие) теряют здоровье
    if (on.fires) { const all = [0, 1].filter((w) => anyFlag(1 - w, 'burnAll')); for (const x of all.length ? C.alive(0).concat(C.alive(1)) : [t, a]) if (x === t || x === a || all.includes(x.s)) scorch(x); }
    // Регенерация: выжившие в схватке восстанавливают 2 здоровья за уровень таверны
    for (const x of [a, t]) if (x.kw.regen && live(x)) C.heal(x, 2 * (sides[x.s].tier || 1));
    if (live(a) && has(a, 'afterAtt')) { C.trig(a); fx(a, 'afterAtt'); }
    // реликвия «Клык вампира»
    if (on.rel && live(a)) { const k = relLv(a, 'r_fang'); if (k) { C.trig(a); C.buff(a, k, k); } }
    // туча: скакун Повелителей бури и Вечная гроза
    if (bo.charge) C.charge(s, bo.charge, a);
    if (on.attCharge) for (const w of [s, 1 - s]) { const k = sumFlag(w, 'attCharge'); if (k) C.charge(w, k); }
    // Постройки рядом с атаковавшим стреляют
    if (on.nbAtt) for (const x of beside) if (live(x) && has(x, 'nbAtt')) { C.trig(x); fx(x, 'nbAtt', { a, t }); }
    // Освин: гром после каждой пятой атаки в бою
    for (const w of [s, 1 - s]) if (pw(w, 'osvin') && attN % 5 === 0) { const x = r.pick(C.alive(1 - w)); if (x) { log.push({ e: 'hero', s: w }); C.dmg(null, x, 2 * (sides[w].tier || 1) * pw(w, 'osvin'), w); } }
    settle(s);
    // Неутомимый охотник: убив, сразу атакует снова
    if (flag(a, 'chain') && a.kc > 0 && live(a) && (depth || 0) < 6 && C.alive(1 - s).length) attack(a, (depth || 0) + 1);
    // Подъёмный мост: другой сосед моста атакует следом
    if (on.bridge && !inBridge) for (const x of beside) {
      if (!live(x) || !flag(x, 'bridge') || (x.br || 0) >= floorsOf(x) * (x.g ? 2 : 1)) continue;
      const o = C.near(x).find((y) => y !== a && !isBuild(y) && y.atk > 0 && !C.locked(y));
      if (!o || !C.alive(1 - s).length) continue;
      x.br = (x.br || 0) + 1; C.trig(x); inBridge = true; attack(o, 6); inBridge = false;
    }
  }
  // призванные при Хозяине склепа — атакуют сразу
  function doRush() {
    let n = 0;
    while (rush.length && n < 40) { const x = rush.shift(); if (live(x) && x.atk > 0 && C.alive(1 - x.s).length) { n++; attack(x); } }
    return n;
  }

  const n0 = onBoard(0).length, n1 = onBoard(1).length;
  let turn = n0 > n1 ? 0 : n1 > n0 ? 1 : r.int(2);
  if (!quiet) log.push({ e: 'init', b: [B[0].map(snap), B[1].map(snap)], first: turn });

  // ---- начало боя: сначала герои, потом существа (сторона, что ходит первой, — раньше) ----
  for (const s of [turn, 1 - turn]) {
    const lv = sides[s].tier || 1;
    // сила k: сколько раз сработать (усиленная — 2); f вернула false — никого не нашлось, и вспышки героя нет
    const hero = (k, f) => { for (let j = pw(s, k); j > 0; j--) if (f(pw(s, k)) === false) break; };
    const h1 = () => log.push({ e: 'hero', s });
    const my = () => C.alive(s), en = () => C.alive(1 - s);
    const top = (l, f) => l.reduce((b, x) => (b && f(b) >= f(x) ? b : x), null);
    // n первых подходящих существ, по порядку
    const firsts = (k, l, f) => { const a = l.slice(0, pw(s, k)); if (a.length) { h1(); a.forEach(f); } };
    hero('thor', () => { const t = r.pick(en()); if (!t) return false; h1(); C.dmg(null, t, 3, s); settle(s); });
    hero('ra', () => { const t = r.pick(my().filter((x) => !x.kw.shield)); if (!t) return false; h1(); C.give(t, 'shield'); });
    hero('isis', () => { const t = r.pick(my().filter((x) => !x.kw.reborn)); if (!t) return false; h1(); C.give(t, 'reborn'); });
    // вторые силы и герои Пиратов
    if (pw(s, 'athena2')) firsts('athena2', my().filter((x, i) => i < pw(s, 'athena2') && !x.kw.shield), (t) => C.give(t, 'shield'));
    if (pw(s, 'thor2')) { const t = top(my(), (x) => x.atk), n = pw(s, 'thor2') > 1 ? 5 : 2; if (t) { h1(); C.buff(t, n, n); if (!t.kw.wind) C.give(t, 'wind'); } }
    if (pw(s, 'ra2') && en().some((x) => x.atk > 1)) { h1(); for (const t of en()) if (t.atk > 1) C.setAtk(t, Math.max(1, t.atk - pw(s, 'ra2'))); }
    if (pw(s, 'isis2')) firsts('isis2', my().filter((x, i) => i < pw(s, 'isis2') && !x.kw.regen), (t) => C.give(t, 'regen'));
    if (pw(s, 'babayaga2')) { const l = r.shuffle(en().filter((x) => x.atk > 1)); firsts('babayaga2', l, (t) => C.setAtk(t, Math.floor(t.atk / 2))); }
    if (pw(s, 'pele') && en().length) { h1(); for (const t of r.shuffle(en()).slice(0, 2 * pw(s, 'pele'))) C.dmg(null, t, 2, s); settle(s); }
    // Гримбольд, Ровена
    if (pw(s, 'grimbold')) firsts('grimbold', my().filter((x, i) => i < pw(s, 'grimbold') && !x.kw.stone), (t) => C.give(t, 'stone'));
    if (pw(s, 'rowena2')) { const l = my().filter((x) => !x.kw.stealth).sort((a, b) => a.hp - b.hp).slice(0, 2 * pw(s, 'rowena2')); if (l.length) { h1(); for (const t of l) C.give(t, 'stealth'); } }
    // герои 23.12.2026: Грымза, Дарина, Торвальд, Лукан, Ядвига, Освальд
    hero('grymza2', () => { if (!en().length) return false; h1(); const x = C.dice(null, s); C.dmg(null, r.pick(en()), x, s); settle(s); });
    if (pw(s, 'darina2')) { firsts('darina2', en(), (t) => C.dmg(null, t, 2 * lv, s)); settle(s); }
    if (pw(s, 'lukan') && (sides[s].round || 0) % (pw(s, 'lukan') > 1 ? 1 : 2) === 0) { const l = my().filter((x) => !x.kw.hunt); if (l.length) { h1(); for (const t of l) C.give(t, 'hunt'); } }
    if (pw(s, 'jadwiga2')) firsts('jadwiga2', en().sort((a, b) => b.hp - a.hp), (t) => C.buff(t, -Math.min(lv, t.atk), -Math.min(lv, t.hp - 1)));
    // герои 26.12.2026
    if (pw(s, 'ranulf')) firsts('ranulf', my().filter((x) => !x.kw.hunt && !isBuild(x)).sort((a, b) => b.atk - a.atk), (t) => C.give(t, 'hunt'));
    if (pw(s, 'tlaloc2')) { const kws = (x) => kwList(x).filter((k) => !KW_BODY.includes(k)).length; firsts('tlaloc2', en().filter(kws).sort((a, b) => kws(b) - kws(a)), (t) => C.strip(t)); }
    if (pw(s, 'veles2') && hasRoom(onBoard(s))) { const n = 2 * lv * pw(s, 'veles2'); h1(); C.summonFor(s, null, 'tk_beast', 0, 1, false, (t) => { t.atk = n; t.hp = n; t.mhp = n; }); }
    if (pw(s, 'brigitta') && hasRoom(onBoard(s))) { const n = 5 * lv * pw(s, 'brigitta'); h1(); C.summonFor(s, 'first', 'tk_wall', 0, 1, false, (t) => { t.hp = n; t.mhp = n; }); }
    if (pw(s, 'osvin2')) firsts('osvin2', r.shuffle(en().filter((x) => x.atk > 0 && !isBuild(x))), (t) => { t.stun = 1; log.push({ e: 'stun', u: t.u, v: 1 }); });
    if (pw(s, 'ksantia')) firsts('ksantia', en().reverse(), (t) => C.ignite(null, t, lv, s));
    if (pw(s, 'severin2') && my().length && en().length) { const t = top(en(), (x) => x.hp), m = top(my(), (x) => -x.hp), n = Math.min(lv * pw(s, 'severin2'), t.hp - 1); if (n > 0) { h1(); C.point(m, t); C.buff(t, 0, -n); C.buff(m, 0, n); } }
    if (pw(s, 'torbrand')) { const l = en(), n = lv * pw(s, 'torbrand'), a = [...new Set([l[0], l[l.length - 1]])].filter((x) => x && x.atk > 1); if (a.length) { h1(); for (const t of a) C.setAtk(t, Math.max(1, t.atk - n)); } }
  }
  // место боя: одно правило для обеих сторон
  for (const s of [turn, 1 - turn]) {
    const p = sides[s].place, lv = sides[s].tier || 1, my = C.alive(s);
    if (!p || !my.length || !['castle', 'forest', 'pass', 'mine'].includes(p)) continue;
    log.push({ e: 'perk', s, t: 'place' });
    const last = my[my.length - 1];
    if (p === 'castle') { C.buff(my[0], 0, 2 * lv); C.give(my[0], 'taunt'); }
    if (p === 'forest') C.give(last, 'stealth');
    if (p === 'mine') C.give(last, 'stone');
    if (p === 'pass') { for (const t of new Set([my[0], last])) hit(t, lv, null); settle(s); }
  }
  // знамения боя (у обеих сторон одни и те же)
  for (const s of [turn, 1 - turn]) {
    const om = sides[s].om || [];
    if (!om.length || !C.alive(s).length) continue;
    log.push({ e: 'perk', s, t: 'omen' });
    if (om.includes('o_fire')) { for (const t of C.alive(s)) hit(t, 1, null); settle(s); }
    const my = () => C.alive(s);
    if (om.includes('o_storm')) { const t = r.pick(my().filter((x) => !x.kw.wind)); if (t) C.give(t, 'wind'); }
    if (om.includes('o_ghosts')) { const l = my().filter((x) => !x.kw.reborn); if (l.length) C.give(l[l.length - 1], 'reborn'); }
    if (om.includes('o_venom')) { const t = r.pick(my().filter((x) => !x.kw.poison)); if (t) C.give(t, 'poison'); }
    if (om.includes('o_hunt') && my().length) { const t = my().reduce((b, x) => (b.atk >= x.atk ? b : x)); const n = sides[s].tier || 1; C.buff(t, n, n); }
  }
  // Дары игрока (модуль): Щит крайним левым, прибавка всем, Клятва мести, Обет, Недра
  for (const s of [turn, 1 - turn]) {
    const pk = sides[s].perk;
    if (!pk || !(pk.sh || pk.a || pk.h || pk.lastL || pk.rebL || (pk.stone && C.alive(s).some((m) => m.kw.stone)) || (pk.big && C.alive(s).some(isBig)) || (pk.wall && C.alive(s).some(isBuild)) || (pk.pair && C.alive(s).some(isPair)) || pk.cloud || pk.blaze) || !C.alive(s).length) continue;
    log.push({ e: 'perk', s });
    C.alive(s).slice(0, pk.sh).forEach((m) => C.give(m, 'shield'));
    if (pk.a || pk.h) for (const m of C.alive(s)) C.buff(m, pk.a, pk.h);
    if (pk.lastL) for (const m of C.alive(s).filter((x) => !x.kw.last).slice(0, pk.lastL)) C.give(m, 'last');
    if (pk.rebL) for (const m of C.alive(s).filter((x) => !x.kw.reborn).slice(0, pk.rebL)) C.give(m, 'reborn');
    if (pk.stone) for (const m of C.alive(s)) if (m.kw.stone) C.buff(m, 2 * pk.stone, 2 * pk.stone);
    if (pk.big) for (const m of C.alive(s)) if (isBig(m)) C.buff(m, 5 * pk.big, 5 * pk.big);
    // Гарнизон, Крепкие стремена, Грозовой фронт, Лесной пожар
    if (pk.wall) for (const m of C.alive(s)) if (!isBuild(m) && C.near(m).some(isBuild)) C.buff(m, 6 * pk.wall, 6 * pk.wall);
    if (pk.pair) for (const m of pairsOn(C.alive(s))) C.buff(m, 4 * pk.pair, 4 * pk.pair);
    if (pk.cloud) C.charge(s, 2 * pk.cloud);
    if (pk.blaze) for (const t of C.some(1 - s, 2 * pk.blaze)) C.ignite(null, t, 8, s);
  }
  // реликвии в начале боя: «Боевое знамя» (соседи +1/+2 за ступень), «Перчатка вора», «Тотем рода», «Корона полководца»
  if (on.rel) for (const s of [turn, 1 - turn]) {
    for (const m of C.alive(s)) {
      const k = relLv(m, 'r_banner');
      if (!k) continue;
      const nb = C.near(m);
      if (!nb.length) continue;
      C.trig(m);
      for (const t of nb) C.buff(t, k, 2 * k);
    }
    for (const m of C.alive(s)) {
      const k = relLv(m, 'r_thief');
      if (!k) continue;
      const t = r.pick(C.alive(1 - s).filter((x) => x.atk > 0));
      if (!t) continue;
      const x = Math.min(t.atk, 2 * k);
      C.trig(m);
      log.push({ e: 'zap', f: m.u, s, t: t.u });
      C.setAtk(t, t.atk - x);
      C.buff(m, x, 0);
    }
    for (const m of C.alive(s)) {
      const k = relLv(m, 'r_totem');
      if (!k) continue;
      const tr = tribesOf(CARD[m.id]), l = C.alive(s).filter((x) => x !== m && tr.some((t) => isTribe(x, t)));
      if (!l.length) continue;
      C.trig(m);
      for (const t of l) C.buff(t, k, k);
    }
    for (const m of C.alive(s)) {
      const k = relLv(m, 'r_crownw');
      if (!k) continue;
      C.trig(m);
      for (const t of C.alive(s)) C.buff(t, k, 0);
    }
  }
  // пары: бонус скакуна
  for (const s of [turn, 1 - turn]) for (const m of B[s].slice()) if (m.rd && live(m)) { C.trig(m); bonus(m); settle(s); }
  if (on.soc) for (const s of [turn, 1 - turn]) {
    for (const m of B[s].slice()) {
      if (live(m) && has(m, 'soc')) { C.trig(m); fx(m, 'soc'); settle(s); }
    }
  }
  loneStand(); // вышел на бой один — усиление сразу, до первой атаки

  // ---- атаки по очереди ----
  let attacks = doRush();
  while (attacks < 400) {
    if (!B[0].some(live) || !B[1].some(live)) break;
    let a = nextAttacker(turn);
    if (!a) {
      a = nextAttacker(1 - turn);
      if (!a) break; // никто не может атаковать — ничья
      turn = 1 - turn;
    }
    a.att = true;
    const times = a.kw.wind ? 2 : 1;
    for (let i = 0; i < times; i++) { if (live(a) && C.alive(1 - turn).length) { attack(a); attacks++; } }
    attacks += doRush();
    turn = 1 - turn;
  }

  const a0 = C.alive(0), a1 = C.alive(1);
  const w = a0.length && !a1.length ? 0 : a1.length && !a0.length ? 1 : -1;
  const surv = w < 0 ? [] : (w === 0 ? a0 : a1);
  const dmg = w < 0 ? 0 : (sides[w].tier || 1) + sum(surv, (m) => CARD[m.id].tier);
  log.push({ e: 'end', w, dmg });
  const out = { w, dmg, perm, prey, loot, heal: healed, volt, bolts, burnt, fell: deadLog };
  return quiet ? out : Object.assign(out, { log, left: [a0.map(snap), a1.map(snap)] });
}
