// ===================== БОЙ =====================
// Бой идёт сам: стороны по очереди атакуют слева направо, цель — случайное существо противника
// (сначала — с Провокацией). Урон одновременный. Погибшие уходят со стола, срабатывают Посмертия, Возрождение.
// Результат — журнал событий (по нему экран показывает бой) и итог: победитель и урон герою проигравшего
// (уровень таверны победителя + уровни его выживших существ).
//
// side: { board: [существа], hand — существа с Засадой в руке, tier, hero, pws — силы героя { ключ: 1 или 2 (усиленная) },
//   grave — Кладбище (id карт), moon — сегодня полнолуние, perk — что дают Дары (perkSide), om — знамения боя,
//   casts — заклинаний за партию, round — номер хода, miss — сколько здоровья не хватает герою до полного }.
// Существо: { u, id, atk, hp, g, kw: {…}, dr: [...], rel: [реликвии], eq: [вещи], sc: [боевые свитки], fed — сытый дракон }.
// В бою ещё: mhp — полное здоровье (на начало боя плюс усиления), rec — накопленная Отдача, beast — обратился, und — поднят
// с Кладбища, nofx — копия без эффектов (Расщепление, Вальгалла).

const live = (m) => !m.dead && m.hp > 0;
const snap = (m) => {
  const kw = {};
  for (const k in m.kw) if (m.kw[k]) kw[k] = m.kw[k];
  const o = { u: m.u, id: m.id, atk: m.atk, hp: m.hp, g: m.g || 0, kw, dr: (m.dr || []).slice() };
  if (m.rel && m.rel.length) o.rel = m.rel.map((x) => ({ id: x.id, lv: x.lv }));
  if (m.eq && m.eq.length) o.eq = m.eq.map((x) => Object.assign({}, x, { lv: x.lv || 0 })); // с числами: копия существа носит настоящие вещи
  if (m.sc && m.sc.length) o.sc = m.sc.slice();
  for (const k of ['nofx', 'rec', 'beast', 'und', 'fed']) if (m[k]) o[k] = m[k];
  return o;
};

// признаки, ради которых бой каждый раз просматривает стол: если ни у кого в бою их нет, просмотр пропускается
const FIGHT_FLAGS = ['fallen', 'lastX', 'rush', 'lastStand', 'ambX', 'ambRushAll', 'leechX', 'allLeech', 'keepOver', 'recShare', 'recKeep', 'valhBuff', 'valhAll', 'read2', 'readNear', 'socX', 'keepAll', 'keepOwn', 'moonAll', 'guarded', 'spill', 'robX', 'breathAll', 'valhX'];

// что карта приносит в бой: обработчики и признаки (запоминается — карты не меняются)
const NOTES = new Map();
function notesOf(id) {
  let l = NOTES.get(id);
  if (!l) {
    const c = CARD[id];
    l = Object.keys(c.fx).concat(FIGHT_FLAGS.filter((k) => c[k]));
    if (id === 'no_norns') l.push('norns');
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
  u: m.u, id: m.id, atk: m.atk, hp: m.hp, a0: m.atk, g: m.g || 0, kw: kwAll(m.kw), dr: m.dr ? m.dr.slice() : [],
  rel: m.rel && m.rel.length ? m.rel.map((x) => ({ id: x.id, lv: x.lv })) : undefined, eq: m.eq && m.eq.length ? m.eq.map((x) => ({ id: x.id, lv: x.lv || 0, a: x.a, h: x.h })) : undefined,
  sc: m.sc && m.sc.length ? m.sc.slice() : undefined, nofx: m.nofx ? 1 : 0, fed: m.fed ? 1 : 0,
  s, att: false, mhp: m.hp, ou, dead: false, left: 0, killer: null, stun: 0, rec: 0, sav: 0, beast: 0, und: 0,
  cnt: 0, kc: 0, mir: 0, vh: 0, over: 0, refl: 0, refN: 0, set: setsMask(m), sg: 0, its: itsMask(m), free: 0, once: 0,
});

// все ключи, о которых спрашивает бой: заранее в одном объекте — так быстрее
const FIGHT_ON = Object.fromEntries(FIGHT_FLAGS.concat(['norns', 'rel', 'healed', 'hheal', 'sum', 'raised', 'turned', 'read', 'stole', 'ambF', 'shieldLost', 'foeDie', 'fkill', 'struck', 'friendDie', 'reborned', 'breathed', 'soc']).map((k) => [k, 0]));
const VALH_MAX = 7; // сколько героев вмещает Вальгалла за бой
// quiet — без журнала (пробные бои ботов): итог тот же
function runCombat(sideA, sideB, seed, quiet) {
  const st = { s: seed >>> 0 };
  const r = rngFrom(st, 's');
  const sides = [sideA, sideB];
  const B = sides.map((S, s) => (S.board || []).map((m) => fighter(m, s, m.u)));
  // что останется навсегда (по номеру существа на столе), «сразу атакуют», Вождь павших
  const perm = [{}, {}], rush = [];
  const flag = (m, k) => !m.nofx && CARD[m.id][k];
  const start = (s, k) => sum(B[s], (m) => (flag(m, k) ? +CARD[m.id][k] * (m.g ? 2 : 1) : 0)); // признак k у вышедших на бой
  const fallen = [0, 1].map((s) => start(s, 'fallen'));
  // силы героя стороны: 0 — такой нет, 1 — есть, 2 — усиленная (рост героя)
  const PW = sides.map((S) => S.pws || (S.pw || S.hero ? { [S.pw || S.hero]: 1 } : {}));
  const pw = (s, k) => PW[s][k] || 0;
  // Засада: кто ещё сидит в руке и сколько уже вышло; грабёж — золото на следующий ход; здоровье, возвращённое герою
  const amb = sides.map((S, s) => (S.hand || []).map((m) => fighter(m, s, m.u))), ambN = [0, 0];
  const loot = [0, 0], healed = [0, 0], kills = [0, 0];
  const has = (m, key) => !m.nofx && CARD[m.id].fx[key];
  // сколько всего даёт признак k у живых стороны s (золотые — вдвое)
  const sumFlag = (s, k) => (on[k] ? sum(C.alive(s), (f) => (flag(f, k) ? +CARD[f.id][k] * (f.g ? 2 : 1) : 0)) : 0);
  const anyFlag = (s, k) => !!on[k] && C.alive(s).some((f) => flag(f, k));
  const goldFlag = (s, k) => !!on[k] && C.alive(s).some((f) => f.g && flag(f, k)); // то, что умеет только золотой
  const nf = (s, k) => (sides[s].nf && sides[s].nf[k]) || 0; // заклинания «в этом бою»: Тризна, Обвал, Запах крови, Ночная трапеза
  const pk = (s, k) => (sides[s].perk && sides[s].perk[k]) || 0;
  const cnt = [{}, {}], nth = (s, k, max) => { const c = cnt[s][k] || 0; if (c >= max) return false; cnt[s][k] = c + 1; return true; };
  // Кладбище, полнолуние, Вальгалла (кто в ней, открывалась ли) — у каждой стороны свои
  const grave = sides.map((S) => (S.grave || []).slice()), moon = sides.map((S) => !!S.moon);
  // усиления, полученные в бою (по номеру существа на столе), — чтобы сохранить их: Ветеран, Летописец, «Летопись битв», «Память клинка».
  // keepOf — какая их доля (до 1 — всё) останется у каждого существа; считается один раз, по составу в начале боя
  const got = [{}, {}], keepOf = [{}, {}];
  let keeping = false;
  [0, 1].forEach((s) => {
    const all = start(s, 'keepAll') + 0.5 * pk(s, 'mem');
    for (const m of B[s].concat(amb[s])) {
      const n = Math.min(1, all + (flag(m, 'keepOwn') || 0) + relLv(m, 'r_book'));
      if (n && m.ou != null) { keepOf[s][m.ou] = n; keeping = true; }
    }
  });
  const gain = (m, a, h) => { const x = got[m.s][m.ou] || (got[m.s][m.ou] = { a: 0, h: 0 }); x.a += a; x.h += h; };
  const valh = [[], []], opened = [0, 0], valhB = [0, 1].map((s) => start(s, 'valhBuff')), valhA = [0, 1].map((s) => start(s, 'valhAll')), valhS = [0, 1].map((s) => B[s].some((m) => m.g && flag(m, 'valhAll'))), valhN = [0, 1].map((s) => start(s, 'valhX')); // valhN — сколько раз ещё откроется (Валькирия)
  const lead = sides.map((S, s) => B[s].slice(0, 2)), wolf = B.map((l) => l.find((m) => isTribe(m, 'in'))); // кто стоял первым и вторым в начале боя; крайний левый Оборотень
  let calm = 0, tired = 0; // атак подряд без гибели; ступень усталости (1 — Вампиризм вдвое слабее, 2 — не лечит)
  const deadLog = [[], []]; // кто погиб, по порядку (для Гретты)
  const log = quiet ? { push() {} } : [];
  // on — какие обработчики и признаки вообще есть в этом бою
  const on = Object.assign({}, FIGHT_ON);
  const note = (m) => { for (const k of notesOf(m.id)) on[k] = 1; if (m.rel && m.rel.length) on.rel = 1; };
  for (const l of B) l.forEach(note);
  for (const l of amb) l.forEach(note);
  // кто поднимется или вернётся в бою, тоже может принести обработчики — их отмечает mk
  const q = []; // отложенные срабатывания: «получив урон», «потеряло Щит»
  let uid = 1000000;
  // сообщить всем живым своим: у кого есть обработчик key — сработает (после текущего удара)
  const tell = (s, key, x, but) => { if (on[key]) q.push(() => { for (const f of C.alive(s)) if (f !== but && has(f, key)) { C.trig(f); fx(f, key, x); } }); };

  const onBoard = (s) => B[s].filter((m) => !m.dead);   // стоят на столе (в том числе уже смертельно раненные)
  const C = {
    log,
    pw,
    rand: r.pick,
    alive(s) { const l = B[s], a = []; for (let i = 0; i < l.length; i++) { const m = l[i]; if (!m.dead && m.hp > 0) a.push(m); } return a; },
    trig(m) { log.push({ e: 'trig', u: m.u }); },
    // tmp — чужие числа и удвоения: такое усиление навсегда не остаётся (иначе оно удваивалось бы от боя к бою)
    buff(m, a, h, tmp) { if (!m) return; if (keeping && !tmp && m.ou != null) gain(m, a, h); m.atk = Math.max(0, m.atk + a); m.hp += h; if (h > 0 && m.mhp != null) m.mhp += h; log.push({ e: 'buf', u: m.u, atk: m.atk, hp: m.hp }); },
    // восстановить здоровье: не выше mhp, а Вампиризм (over) — и сверх полного, но не больше ещё одного такого же запаса
    // (t.over — сколько уже набрано сверх); «Когда ваше существо восстанавливает здоровье» — после; still — без этого (Ночной граф)
    heal(t, n, over, still) {
      if (!t || !live(t) || !(n > 0)) return;
      const room = Math.max(0, t.mhp - t.hp), ex = over ? Math.min(Math.max(0, n - room), Math.max(0, t.mhp - 2 * t.over)) : 0, h = Math.min(n, room) + ex;
      // Прародитель: чему уже некуда деться, то достаётся случайному врагу
      if (over && n > h && anyFlag(t.s, 'spill')) { const e = r.pick(C.alive(1 - t.s)), w = Math.ceil((n - h) * (goldFlag(t.s, 'spill') ? 1 : 0.5)); if (e) { log.push({ e: 'zap', f: t.u, s: t.s, t: e.u, k: 'spill' }); hit(e, w, null, t); } }
      if (h <= 0) return;
      t.hp += h;
      if (ex) t.mhp = t.hp;
      log.push({ e: 'heal', u: t.u, n: h, hp: t.hp, lc: over ? 1 : 0, ov: ex });
      const s = t.s;
      const first = ex > 0 && !t.over; // впервые за бой — сверх полного
      t.over += ex;
      if (over && nf(s, 'thirst') && isTribe(t, 'va')) C.healHero(s, nf(s, 'thirst'), t);
      if (!still) tell(s, 'healed', { t, n: h, over: ex, first });
    },
    // живые соседи существа на его стороне
    near(m) { const a = C.alive(m.s); const i = a.indexOf(m); return i < 0 ? [] : [a[i - 1], a[i + 1]].filter(Boolean); },
    setAtk(m, v) { m.atk = v; log.push({ e: 'buf', u: m.u, atk: m.atk, hp: m.hp }); },
    // навсегда: усиление, которое останется на существе и после боя
    perm(m, a, h) {
      if (!m) return;
      if (live(m)) { C.buff(m, a, h); if (keeping && m.ou != null) gain(m, -a, -h); } // это и так навсегда
      if (m.ou == null) return;
      const p = perm[m.s][m.ou] || (perm[m.s][m.ou] = { a: 0, h: 0 });
      p.a += a; p.h += h;
      log.push({ e: 'perm', u: m.u, a, h });
    },
    casts: (s) => sides[s].casts || 0,
    tier: (s) => sides[s].tier || 1,
    // заморозить: t пропустит свою первую атаку
    freeze(m, t) { if (!t) return; C.point(m, t); t.stun = 1; log.push({ e: 'stun', u: t.u, v: 1 }); },
    // сколько здоровья не хватает герою стороны до полного (уже с учётом возвращённого в этом бою)
    miss: (s) => Math.max(0, (sides[s].miss || 0) - healed[s]),
    // грабёж: золото хозяину стороны в следующем ходу
    loot(s, n, m) { loot[s] += n; log.push({ e: 'loot', s, n, u: m ? m.u : null }); },
    // герой восстанавливает здоровье в бою: не выше полного
    healHero(s, n, m) {
      const k = Math.min(n, C.miss(s));
      if (!(k > 0)) return 0;
      healed[s] += k;
      log.push({ e: 'hhp', s, n: k, u: m ? m.u : null });
      tell(s, 'hheal', k);
      return k;
    },
    // самое-самое живое существо стороны s по оценке f
    top(s, f) { let b = null, v = -Infinity; for (const x of C.alive(s)) { const y = f(x); if (y > v) { v = y; b = x; } } return b; },
    // луч от m к t без урона
    point(m, t) { log.push({ e: 'zap', f: m.u, s: m.s, t: t.u }); },
    // t до конца боя становится обычной картой id (Свиток жабы)
    turnInto(m, t, id) {
      const c = CARD[id];
      if (bossHurt(t, m)) return;
      C.point(m, t);
      Object.assign(t, { id, g: 0, atk: c.atk, hp: c.hp, mhp: c.hp, kw: kwAll({}), dr: [], nofx: 1, rel: undefined, eq: undefined, sc: undefined, rec: 0, beast: 0, fed: 0, set: 0, its: 0 });
      if (!quiet) log.push({ e: 'xf', u: t.u, m: snap(t) });
    },
    // Двойник: становится копией существа t (числа, свойства, эффекты)
    copyOf(m, t) {
      m.id = t.id; m.g = t.g; m.atk = t.atk; m.hp = t.hp; m.mhp = t.hp; m.kw = Object.assign({}, t.kw); m.dr = (t.dr || []).slice();
      if (t.nofx) m.nofx = 1;
      m.beast = t.beast; m.set = t.set; m.its = t.its;
      note(m);
      if (!quiet) log.push({ e: 'xf', u: m.u, m: snap(m) });
    },
    // force — боссы и сокровища Похода: дают и чужую механику
    give(m, k, force) {
      if (!m || m.kw[k] || (!force && !kwOk(m, k))) return;
      m.kw[k] = 1;
      log.push({ e: 'kw', u: m.u, k, v: 1 });
      if (k === 'were' && moon[m.s]) q.push(() => C.turn(m));
    },
    // Свиток натиска: атаковать вне очереди и без ответа
    dash(m) { m.free++; rush.push(m); },
    // смыть все свойства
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
    // уничтожить существо: Щит не спасает
    kill(src, t) {
      if (!t || !live(t) || bossHurt(t, src)) return;
      log.push({ e: 'zap', f: src.u, s: src.s, t: t.u });
      log.push({ e: 'hit', u: t.u, d: t.hp, hp: 0 });
      t.hp = 0;
    },
    // ---- Оборотни: стать зверем ----
    turn(t) {
      if (!t || !live(t) || t.beast || !t.kw.were) return;
      const b = 7 * pk(t.s, 'beast');
      t.beast = 1;
      t.atk = t.atk * 2 + b; t.hp = Math.max(t.hp, t.mhp) + b; t.mhp = t.hp;
      log.push({ e: 'beast', u: t.u, m: quiet ? null : snap(t) });
      if (!t.kw.shield && ((t.g && flag(t, 'beastCleave')) || goldFlag(t.s, 'moonAll') || (on.rel && relLv(t, 'r_fur')))) C.give(t, 'shield');
      if (flag(t, 'beastRush')) { rush.push(t); if (t.g) rush.push(t); }
      tell(t.s, 'turned', t);
    },
    // ---- Гномы: накопить Отдачу ----
    recoil(t, n) { if (!t || !live(t) || !(n > 0)) return; t.rec += n; log.push({ e: 'rec', u: t.u, n: t.rec }); },
    // ---- Нежить: Кладбище ----
    grave: (s) => grave[s],
    // Жнец душ: погибший враг — на ваше Кладбище
    bury(s, id) { if (CARD[id].token || grave[s].includes(id)) return; buryIn(grave[s], id); },
    // поднять n самых сильных с Кладбища (id — именно это существо, например погибшего врага); пусто — Скелет
    raise(s, m, n = 1, prep = null, id = null) {
      const out = [];
      for (let i = 0; i < n; i++) {
        if (!hasRoom(onBoard(s), sides[s].max)) break;
        const x = id || grave[s].shift() || 'tk_hito';
        const t = C.summonFor(s, m, x, 0, 1, false, (y) => { y.und = 1; if (prep) prep(y); })[0];
        if (!t) break;
        const b = pk(s, 'raise');
        if (b) C.buff(t, 5 * b, 5 * b);
        out.push(t);
        tell(s, 'raised', t);
      }
      return out;
    },
    // ---- Разбойники: украсть у t вещь, свойство или часть атаки ----
    rob(m, t) {
      if (!m || !t || !live(m) || !live(t)) return;
      log.push({ e: 'zap', f: m.u, s: m.s, t: t.u, k: 'steal' });
      const e = (t.eq || []).length ? t.eq.pop() : null;
      const kws = kwList(t).filter((k) => !KW_BODY.includes(k) && !m.kw[k] && kwOk(m, k));
      let what = 'atk';
      if (e) {
        const it = ITEM[e.id], [ea, eh] = eqAH(e, t.s);
        what = e.id;
        (m.eq || (m.eq = [])).push(e);
        const a = Math.min(ea, t.atk), h = Math.min(eh, t.hp - 1);
        C.buff(t, -a, -h, 1); t.mhp = Math.max(1, t.mhp - h);
        C.buff(m, ea, eh, 1);
        if (it.kw) { C.take(t, it.kw); C.give(m, it.kw); }
        remask(t); remask(m);
      } else if (kws.length) {
        what = r.pick(kws);
        C.take(t, what); C.give(m, what);
      } else {
        const a = Math.min(t.atk, sides[m.s].tier || 1);
        if (!a) return;
        C.buff(t, -a, 0); C.buff(m, a, 0);
      }
      log.push({ e: 'steal', u: m.u, t: t.u, w: what });
      tell(m.s, 'stole', m);
    },
    // призвать рядом с существом m: на место погибшего или справа от живого.
    // back — это Возрождение, а не призыв: «когда вы призываете» не срабатывает; prep — поправить существо до показа
    summonFor(s, m, id, g, count, back, prep) {
      let idx = m === 'first' ? 0 : B[s].indexOf(m);
      if (m === 'first') idx = 0; else if (idx < 0) idx = B[s].length; else if (!m.dead) idx++;
      const out = [];
      for (let i = 0; i < (count || 1); i++) {
        if (!hasRoom(onBoard(s), sides[s].max)) break;
        const zc = pw(s, 'amaterasu2');
        let g2 = g;
        if (!back && zc) { cnt[s].mir = (cnt[s].mir || 0) + 1; if (cnt[s].mir % (4 - zc) === 0) { if (!g) { g2 = 1; log.push({ e: 'hero', s }); } } }
        const t = mk(id, g2, s);
        if (g2 && !g) t.mir = 1;
        if (back && m && m.ou != null) t.ou = m.ou;
        if (prep) { const a = t.atk, h = t.hp; prep(t); if (t.mir && (t.atk !== a || t.hp !== h)) { t.atk *= 2; t.hp *= 2; t.mhp *= 2; } }
        B[s].splice(idx, 0, t);
        if (!quiet) log.push({ e: 'sum', s, i: B[s].slice(0, idx).filter((x) => !x.dead).length, m: snap(t) });
        idx++;
        out.push(t);
        // Дар «Некрополь»: призванные +1/+1
        if (!back && pk(s, 'sum')) C.buff(t, pk(s, 'sum'), pk(s, 'sum'));
        if (!back) tell(s, 'sum', t, t);
        if (moon[s] && t.kw.were) q.push(() => C.turn(t));
        if (!back && on.rush && C.alive(s).some((f) => flag(f, 'rush'))) { if (!t.kw.shield && goldFlag(s, 'rush')) C.give(t, 'shield'); rush.push(t); }
      }
      return out;
    },
  };

  // сколько числами дала вещь e (в пробных боях чисел может не быть) и какие приёмы теперь у существа
  const eqAH = (e, s) => { if (Number.isFinite(e.a) && Number.isFinite(e.h)) return [e.a, e.h]; const l = itemAH(e.id, sides[s].tier || 1), x = e.lv ? FINE : 0; return [l[0] + x, l[1] + x]; };
  const remask = (m) => { m.set = setsMask(m); m.its = itsMask(m); };
  // Фамильный перстень: вещи погибшего d (кроме самого перстня) — случайному из своих, от чисел — треть
  function inherit(d) {
    const l = (d.eq || []).filter((e) => e.id !== 'it_ring'), t = l.length ? C.rand(C.alive(d.s).filter((x) => x !== d)) : null;
    if (!t) return;
    d.eq = undefined;
    log.push({ e: 'heir', u: d.u, t: t.u, l: l.map((e) => ({ id: e.id, lv: e.lv || 0 })) });
    for (const e of l) { const [a, h] = eqAH(e, d.s).map((v) => Math.ceil(v / 3)); (t.eq || (t.eq = [])).push(Object.assign({}, e, { a, h })); C.buff(t, a, h, 1); if (ITEM[e.id].kw) C.give(t, ITEM[e.id].kw); }
    remask(t);
  }

  function mk(id, g, s) {
    const c = CARD[id], k = g ? 2 : 1;
    const kw = {};
    for (const x of cardKw(id, g)) kw[x] = 1;
    const m = fighter({ u: uid++, id, atk: c.atk * k, hp: c.hp * k, g: g ? 1 : 0, kw }, s, undefined);
    note(m);
    return m;
  }
  function fx(m, key, extra) {
    if (m.nofx) return;
    const f = CARD[m.id].fx[key];
    if (f) for (let j = 0; j < (m.g ? 2 : 1); j++) f(C, m.s, m, 1, extra); // золотое — ещё раз
  }

  // Засада: на место погибшего d выходит следующее существо из руки — и крадёт у случайного врага
  const ambMax = (s) => AMB_MAX + pw(s, 'reynar2') + (pw(s, 'reynar') > 1 ? 1 : 0) + pk(s, 'amb') + sumFlag(s, 'ambX');
  function ambush(d) {
    const s = d.s;
    if (!amb[s].length || !hasRoom(onBoard(s), sides[s].max) || ambN[s] >= ambMax(s)) return;
    const t = amb[s].shift();
    let at = B[s].indexOf(d);
    if (at < 0) at = B[s].length;
    B[s].splice(at, 0, t);
    ambN[s]++;
    if (!quiet) log.push({ e: 'sum', s, i: B[s].slice(0, at).filter((x) => !x.dead).length, m: snap(t), amb: 1 });
    const pb = pk(s, 'ambB');
    if (pb) C.buff(t, 6 * pb, 6 * pb);
    if (moon[s] && t.kw.were) q.push(() => C.turn(t));
    // Ловкач: крадут ещё раз
    for (let j = 1 + sumFlag(s, 'robX'); j > 0; j--) q.push(() => { const e = r.pick(C.alive(1 - s)); if (e) C.rob(t, e); });
    if (has(t, 'amb')) q.push(() => { if (live(t)) { C.trig(t); fx(t, 'amb', d); } });
    if (pw(s, 'reynar')) { log.push({ e: 'hero', s }); C.buff(t, 3, 3); }
    if (on.ambF) q.push(() => { for (const f of C.alive(s)) if (f !== t && live(t) && has(f, 'ambF')) { C.trig(f); fx(f, 'ambF', t); } });
    if (!t.kw.shield && goldFlag(s, 'ambRushAll')) C.give(t, 'shield');
    if (on.ambX) for (const f of C.alive(s)) if (f !== t && f.g && f.id === 'rb_shadow') { C.trig(f); C.buff(t, 5, 5); }
    if (flag(t, 'ambRush') || anyFlag(s, 'ambRushAll')) rush.push(t);
    if (t.g && flag(t, 'ambRush')) rush.push(t);
  }
  // Вальгалла: стол опустел — кто убил врага Последним ударом, возвращается с 1 здоровьем и сразу атакует (раз за бой)
  function valhalla(s) {
    if (opened[s] > valhN[s] || !valh[s].length || C.alive(s).length) return false;
    opened[s]++;
    log.push({ e: 'valh', s, n: valh[s].length });
    const b = valhB[s], l = valh[s];
    valh[s] = [];
    for (const d of l) {
      const t = C.summonFor(s, null, d.id, d.g, 1, true, (x) => { x.atk = d.atk + b; x.hp = (nf(s, 'valh') ? Math.max(1, d.atk * nf(s, 'valh')) : 1) + b; x.mhp = x.hp; x.kw = kwAll(Object.assign({}, valhS[s] ? { shield: 1 } : {}, valhN[s] ? { last: 1 } : {})); x.nofx = 1; x.valh = 1; x.beast = d.beast; })[0];
      if (t) rush.push(t);
    }
    return true;
  }

  // сокровище «Пепел феникса»: стол опустел — двое самых сильных павших возвращаются с полным здоровьем и сразу атакуют (раз за бой)
  const ash = [[], []], risen = [0, 0];
  function phoenix(s) {
    if (risen[s] || !pk(s, 'phx') || !ash[s].length || C.alive(s).length) return;
    risen[s] = 1;
    log.push({ e: 'perk', s });
    for (const d of ash[s].sort((a, b) => b.atk + b.mhp - a.atk - a.mhp).slice(0, 2)) {
      const t = C.summonFor(s, null, d.id, d.g, 1, true, (x) => { x.atk = d.atk; x.hp = d.mhp; x.mhp = d.mhp; x.beast = d.beast; })[0];
      if (t) rush.push(t);
    }
  }
  // Дар «Последний резерв»: стол опустел — из руки выходит самое сильное и сразу атакует (раз за бой, после Вальгаллы)
  const resDone = [0, 0];
  function reserve(s) {
    const m = pk(s, 'res') && sides[s].res;
    if (!m || resDone[s] || C.alive(s).length) return;
    resDone[s] = 1;
    const t = fighter(m, s, m.u);
    note(t);
    B[s].push(t);
    log.push({ e: 'perk', s });
    if (!quiet) log.push({ e: 'sum', s, i: onBoard(s).length - 1, m: snap(t), amb: 1, res: 1 });
    rush.push(t);
  }

  // босса Похода не уничтожить и не превратить одним махом: вместо этого он теряет четверть полного здоровья
  function bossHurt(t, src) {
    if (!CARD[t.id].boss) return false;
    const d = Math.ceil(t.mhp / 4);
    if (src) log.push({ e: 'zap', f: src.u, s: src.s, t: t.u });
    t.hp -= d;
    log.push({ e: 'hit', u: t.u, d, hp: t.hp });
    if (t.hp <= 0 && !t.killer && src && src.s !== t.s) t.killer = src;
    return true;
  }
  // by — кому засчитать убийство (по умолчанию src)
  function hit(t, amt, src, by, pierce) {
    if (amt <= 0 || !live(t)) return;
    // Король на престоле: пока жива стража, урона не получает
    if (on.guarded && flag(t, 'guarded') && C.alive(t.s).length > 1) { log.push({ e: 'note', u: t.u, t: 'Под защитой стражи' }); return; }
    // Свиток отражения: первый урон от врага получает сам этот враг
    // — просто урон: без Яда, Вампиризма и второго отражения (src у него нет); боссу — не больше четверти полного здоровья
    if (t.refl && src && src.s !== t.s && live(src)) {
      t.refl--;
      log.push({ e: 'note', u: t.u, t: 'Отражено' });
      log.push({ e: 'zap', f: t.u, s: t.s, t: src.u, k: 'mirror' });
      hit(src, CARD[src.id].boss ? Math.min(amt, Math.ceil(src.mhp / 4)) : amt, null, t);
      return;
    }
    if (t.kw.shield) {
      if (pierce) q.push(() => { if (live(t)) hit(t, amt, src, by); }); // Осадный молот: Щит снят, а удар всё равно прошёл
      t.kw.shield = 0;
      log.push({ e: 'kw', u: t.u, k: 'shield', v: 0 });
      // Комплект стража: один раз за бой Щит возвращается
      if (t.set & 4 && !t.sg) { t.sg = 1; q.push(() => { if (live(t)) { C.trig(t); C.give(t, 'shield'); } }); }
      tell(t.s, 'shieldLost', t);
      return;
    }
    // Каменная кожа: вдвое меньше урона, с округлением вверх; задержанное копится как Отдача
    let saved = 0;
    if (t.kw.stone) { const a2 = Math.ceil(amt / 2); saved = amt - a2; amt = a2; t.sav += saved; }
    t.hp -= amt;
    log.push(saved ? { e: 'hit', u: t.u, d: amt, hp: t.hp, st: 1 } : { e: 'hit', u: t.u, d: amt, hp: t.hp });
    if (src && src.kw && src.kw.poison) {
      if (t.hp > 0 && !bossHurt(t, src)) { t.hp = 0; log.push({ e: 'hit', u: t.u, d: 0, hp: 0, poison: 1 }); }
      // Яд одноразовый — пропадает, как только нанёс урон существу (Щит его не тратит)
      src.kw.poison = 0; if (!src.dead) log.push({ e: 'kw', u: src.u, k: 'poison', v: 0 });
    }
    const k = by || src;
    if (t.hp <= 0 && !t.killer && k && k.s !== t.s) t.killer = k;
    if (saved && t.hp > 0) {
      const n = saved * (1 + (flag(t, 'recX') ? (t.g ? 2 : 1) : 0) + (goldFlag(t.s, 'recKeep') ? 1 : 0) + pk(t.s, 'rec') + (on.rel && relLv(t, 'r_heart') ? 1 : 0));
      C.recoil(t, n);
      if (on.recShare && flag(t, 'recShare')) for (const x of t.g ? C.alive(t.s) : C.near(t)) if (x !== t) C.recoil(x, n);
    }
    // Вампиризм: столько же здоровья тому, кто нанёс урон, — если он выжил
    if (src && src.kw && src.s !== t.s && (src.kw.leech || (on.allLeech && anyFlag(src.s, 'allLeech')))) {
      const n = amt * (1 + sumFlag(src.s, 'leechX') + pk(src.s, 'leech') + (on.rel && relLv(src, 'r_chalice') ? 1 : 0));
      q.push(() => { if (live(src)) C.heal(src, tired ? (tired > 1 ? 0 : Math.floor(n / 2)) : n, true); });
    }
    if (t.hp > 0) {
      if (t.kw.were && !t.beast) q.push(() => { const was = t.beast; C.turn(t); if (!was && t.beast && isTribe(t, 'in')) for (let j = nf(t.s, 'scent'); j > 0; j--) rush.push(t); });
      if (has(t, 'hurt')) q.push(() => { if (live(t)) { C.trig(t); fx(t, 'hurt'); } });
    }
  }

  // кто кого убил: «когда ваше существо убивает», Костяной царь, Вождь павших
  function credit(d) {
    if (d.left) return;
    const s = d.s, k = d.killer;
    if (fallen[s] && d.ou != null) C.perm(d, fallen[s], fallen[s]);
    if (on.foeDie) for (const f of C.alive(1 - s)) if (has(f, 'foeDie')) { C.trig(f); fx(f, 'foeDie', d); }
    if (!k || k.s === s) return;
    const ks = k.s;
    // Ранульф: вожак убил — сосед справа атакует; Вальдрик: первый убитый поднимается на вашей стороне
    if (pw(ks, 'ranulf2') && k === wolf[ks] && live(k)) { const a = C.alive(ks), i = a.indexOf(k), l = [a[i + 1], pw(ks, 'ranulf2') > 1 ? a[i - 1] : null].filter((x) => x && x.atk + x.rec > 0); if (l.length) { log.push({ e: 'hero', s: ks }); rush.push(...l); } }
    if (pw(ks, 'susanoo') && nth(ks, 'rise', pw(ks, 'susanoo'))) q.push(() => { log.push({ e: 'hero', s: ks }); if (!C.raise(ks, live(k) ? k : null, 1, null, d.id).length) cnt[ks].rise--; });
    // Марика: первые убийства за бой
    if (kills[ks] < pw(ks, 'marika2')) { log.push({ e: 'hero', s: ks }); C.loot(ks, 1, k); }
    kills[ks]++;
    k.kc++;
    // Дар «Боевой клич» и реликвия «Боевое знамя»: рост навсегда за убийство
    if (live(k) && pk(ks, 'slay')) C.perm(k, pk(ks, 'slay'), pk(ks, 'slay'));
    if (on.rel && live(k)) { const n = relLv(k, 'r_banner'); if (n) { C.trig(k); for (const x of [k].concat(C.near(k))) C.perm(x, n, n); } }
    // Комплект сборщика: золото за убитых
    if (k.set & 8) C.loot(ks, 1, k);
    // Комплект тени: убив, снова в Скрытность
    if (k.set & 2 && live(k)) C.give(k, 'stealth');
    if (live(k) && has(k, 'kill')) { C.trig(k); fx(k, 'kill', d); }
    if (on.fkill) for (const f of C.alive(ks)) if (has(f, 'fkill')) { C.trig(f); fx(f, 'fkill', k); }
  }
  // Последний удар: погибший бьёт убийцу (а если тот погиб — случайное существо противника). Убил — попадает в Вальгаллу.
  // Хранительница клятв — ещё раз, Дар «Зал героев» — ещё раз вполсилы, Белый медведь — дважды, Исполин вьюги — всех сразу
  function lastBlow(d) {
    const s = d.s;
    if (d.left || !(d.atk > 0)) return;
    if (!d.kw.last) return;
    // Сигрун: Последний удар первых погибших — ещё раз; Клятва мести — сильнее
    const word = pw(s, 'hel2') && nth(s, 'word', 2 * pw(s, 'hel2')) ? 1 : 0, dmg = d.atk + pk(s, 'lastP') * (sides[s].tier || 1);
    if (word) log.push({ e: 'hero', s });
    const x = 1 + word + (on.rel && relLv(d, 'r_axe') ? 1 : 0) + pk(s, 'lastX') + (flag(d, 'last2') ? (d.g ? 2 : 1) : 0) + (d.g && flag(d, 'lastAll') ? 1 : 0) + sumFlag(s, 'lastX');
    const full = x - pk(s, 'lastX') - (on.rel && relLv(d, 'r_axe') ? 1 : 0); // повторы от Дара «Зал героев» и Топора налётчика — вполсилы
    for (let i = 0; i < x; i++) {
      const en = C.alive(1 - s), h = i < full ? dmg : Math.ceil(dmg / 2);
      if (!en.length) break;
      const k = d.killer, l = flag(d, 'lastAll') ? en : [k && k.s !== s && live(k) ? k : r.pick(en)];
      l.forEach((t, j) => { log.push({ e: 'zap', f: d.u, s, t: t.u, k: j ? 'lasts' : 'last' }); hit(t, h, null, d); if (t.hp <= 0) d.vh = 1; });
      if (valhA[s]) d.vh = 1;
      if (on.struck) for (const f of C.alive(s)) if (has(f, 'struck')) { C.trig(f); fx(f, 'struck', d); }
    }
    if (d.vh && opened[s] <= valhN[s] && (!d.nofx || d.valh) && valh[s].length < VALH_MAX) valh[s].push({ id: d.id, g: d.g, atk: d.atk, beast: d.beast });
  }

  // что делает сила героя, когда погибло его существо d (по порядку гибели)
  function heroDeath(d) {
    const s = d.s, lv = sides[s].tier || 1, k = d.killer && d.killer.s !== s && live(d.killer) ? d.killer : null;
    const h1 = () => log.push({ e: 'hero', s });
    if (pw(s, 'susanoo2') && k && lead[s].slice(0, pw(s, 'susanoo2')).includes(d)) { h1(); C.point(d, k); C.buff(k, -Math.floor(k.atk / 2), -Math.floor(k.hp / 2)); }
    if (pw(s, 'zhil') && nth(s, 'shot', pw(s, 'zhil')) && k) { h1(); C.dmg(null, k, 3 * lv, s); }
  }

  const lone = [0, 0];
  // Пряхи судьбы и Дар «Нить судьбы» складываются: +1 за карту, +2 за золотую, +1 за Дар
  const moreSoc = (s) => (!on.socX ? 0 : sumFlag(s, 'socX')) + pk(s, 'soc');
  const moreDr = (s) => (!on.norns ? 0 : sum(C.alive(s), (m) => (m.id === 'no_norns' && !m.nofx ? (m.g ? 2 : 1) : 0))) + pk(s, 'dr');

  // разобрать последствия: срабатывания, гибель, Посмертия, Возрождение — пока что-то происходит
  function settle(first) {
    for (let guard = 0; guard < 500; guard++) {
      while (q.length) q.shift()();
      let dead = null;
      for (let j = 0; j < 2; j++) { const l = B[j ? 1 - first : first]; for (let i = 0; i < l.length; i++) if (l[i].hp <= 0 && !l[i].dead) (dead || (dead = [])).push(l[i]); }
      if (!dead) return;
      for (const d of dead) {
        d.dead = true;
        if (d.left) continue;
        deadLog[d.s].push(d.id);
        if (pk(d.s, 'phx') && !risen[d.s]) ash[d.s].push(d);
        if (!tired) calm = 0;
        log.push({ e: 'die', u: d.u, dust: d.und });
      }
      for (const d of dead) credit(d);
      for (const d of dead) if (!d.left) heroDeath(d);
      for (const d of dead) if (d.kw.last) lastBlow(d);
      // «Обвал»: всё, что задержала Каменная кожа погибшего Гнома, — случайному врагу
      for (const d of dead) if (d.sav > 0 && !d.left && nf(d.s, 'fall') && isTribe(d, 'cn')) for (let j = nf(d.s, 'fall'); j > 0; j--) { const t = r.pick(C.alive(1 - d.s)); if (t) { log.push({ e: 'zap', f: d.u, s: d.s, t: t.u, k: 'fall' }); hit(t, d.sav, null, d); } }
      for (const d of dead) {
        const s = d.s, more = moreDr(s);
        if (d.left) continue;
        if (!d.nofx && hasDr(d)) log.push({ e: 'dr', u: d.u, s });
        // своё Посмертие: 1 + (золотое) + «ещё раз»; переданные Слиянием — 1 + «ещё раз»
        const f = d.nofx ? null : CARD[d.id].fx.dr;
        if (f) for (let i = 0, t = 1 + (d.g ? 1 : 0) + more; i < t; i++) f(C, s, d, 1);
        for (let i = 0; i < 1 + more; i++) for (const x of d.dr) if (EXTRA_DR[x]) EXTRA_DR[x].run(C, s, d);
        if (on.friendDie) for (const g of C.alive(s)) if (has(g, 'friendDie')) { C.trig(g); fx(g, 'friendDie', d); }
        // реликвия «Череп предка»
        if (on.rel) for (const g of C.alive(s)) { const k = relLv(g, 'r_skull'); if (k) { C.trig(g); C.perm(g, k, k); } }
        // силы героев: Изабо, Астрид, Вивиана
        if (pw(s, 'izanami') && hasRoom(onBoard(s), sides[s].max) && nth(s, 'iz', pw(s, 'izanami'))) { log.push({ e: 'hero', s }); C.raise(s, d); }
        if (pw(s, 'freya2') && nth(s, 'fr', 2 * pw(s, 'freya2'))) { const t = r.pick(C.alive(s).filter((x) => !x.kw.shield)); if (t) { log.push({ e: 'hero', s }); C.give(t, 'shield'); } }
        if (pw(s, 'morrigan2')) { const t = r.pick(C.alive(1 - s)); if (t) { log.push({ e: 'hero', s }); C.dmg(null, t, pw(s, 'morrigan2'), s); } }
        // Расщепление: две копии с половиной атаки и здоровья, без свойств и эффектов
        if (d.kw.split) {
          const a2 = Math.ceil(d.atk / 2), h2 = Math.max(1, Math.ceil((d.mhp || 1) / 2));
          C.summonFor(s, d, d.id, d.g, 2, false, (t) => { t.atk = a2; t.hp = h2; t.mhp = h2; t.kw = kwAll({}); t.nofx = 1; t.und = d.und; });
        }
        if (d.kw.reborn) {
          const t = C.summonFor(s, d, d.id, d.g, 1, true)[0];
          if (t) {
            t.hp = 1;
            t.kw.reborn = 0;
            t.und = d.und;
            if (!quiet) { const e = log[log.length - 1]; e.m = snap(t); e.reborn = 1; }
            tell(s, 'reborned', t);
          }
        }
        if (d.its & 4) inherit(d);
        ambush(d);
        // на Кладбище — после всего: поднять самого себя Посмертием нельзя
        if (d.ou != null && !d.und && !d.nofx && !CARD[d.id].token && !grave[s].includes(d.id)) buryIn(grave[s], d.id);
      }
      for (const s of [0, 1]) B[s] = B[s].filter((m) => !m.dead);
      if (!q.length) { valhalla(first); valhalla(1 - first); reserve(first); reserve(1 - first); phoenix(first); phoenix(1 - first); }
      loneStand();
    }
  }
  // Последний берсерк: остался один на своей стороне — раз за бой +8/+8 и Ярость
  function loneStand() {
    if (!on.lastStand) return;
    for (const s of [0, 1]) {
      const a = C.alive(s);
      if (lone[s] || a.length !== 1 || !flag(a[0], 'lastStand')) continue;
      const m = a[0], x = CARD[m.id].lastStand * (m.g ? 2 : 1);
      lone[s] = 1; C.trig(m); C.buff(m, x, x); C.give(m, 'wind');
    }
  }

  function nextAttacker(s) {
    const l = B[s];
    let any = null;
    for (let i = 0; i < l.length; i++) { const m = l[i]; if (m.dead || m.hp <= 0 || m.atk + m.rec <= 0) continue; if (!m.att) return m; if (!any) any = m; }
    if (any) for (const x of l) x.att = false; // все атаковали — круг заново
    return any;
  }
  // сколько урона нанесёт удар m: атака и вся накопленная Отдача — она тратится (у Хозяина горы — нет)
  function blow(m) {
    const n = m.atk + m.rec;
    if (m.rec && !anyFlag(m.s, 'recKeep')) { m.rec = 0; log.push({ e: 'rec', u: m.u, n: 0, hit: 1 }); }
    return n;
  }

  function attack(a, depth) {
    const s = a.s;
    const en = C.alive(1 - s);
    if (!en.length || !live(a)) return;
    if (a.stun) { a.stun = 0; if (a.free) a.free--; log.push({ e: 'stun', u: a.u, v: 0 }); return; } // заморожен свитком: первая атака пропущена
    // Скрытность: таких не атакуют (если других нет — можно)
    const seen = en.filter((x) => !x.kw.stealth), pool = seen.length ? seen : en;
    const taunts = pool.filter((x) => x.kw.taunt);
    const t = r.pick(taunts.length ? taunts : pool);
    log.push({ e: 'att', u: a.u, t: t.u });
    const dark = a.kw.stealth && a.its & 1 ? 1.5 : 1; // Плащ: удар из Скрытности в полтора раза сильнее
    if (a.kw.stealth) C.take(a, 'stealth');
    if (dark > 1) log.push({ e: 'note', u: a.u, t: 'Удар из тени ×1,5' });
    // Глубокий ров: первая атака противника — мимо
    if (nth(1 - s, 'moat', 2 * pw(1 - s, 'brigitta2'))) { log.push({ e: 'hero', s: 1 - s }); log.push({ e: 'miss', u: a.u, t: t.u }); settle(s); return; }
    if (has(a, 'att')) { C.trig(a); fx(a, 'att', t); }
    // Дар «Право первого удара»: первая атака — без ответа
    const safe = a.free || free1[s];
    if (a.free) a.free--; else free1[s] = false;
    const rec = a.rec, da = Math.ceil(blow(a) * dark), dt = safe ? 0 : blow(t);
    // бьёт и обоих соседей цели: рубака с Отдачей, Проклятый рыцарь зверем; Рыцарский комплект — одного соседа, треть урона
    const full = (rec && flag(a, 'recCleave')) || (a.beast && flag(a, 'beastCleave')), dn = full ? da : Math.ceil(da / 3);
    const nb = rec && a.g && flag(a, 'recCleave') ? C.alive(1 - s).filter((x) => x !== t) : full ? C.near(t) : a.set & 1 ? [r.pick(C.near(t))].filter(Boolean) : []; // золотой рубака с Отдачей — всех
    a.kc = 0;
    const pr = a.its & 2;
    if (pr && t.kw.shield) log.push({ e: 'note', u: a.u, t: 'Пробивает Щит' });
    hit(t, da, a, null, pr);
    hit(a, dt, t);
    for (const x of nb) { log.push({ e: 'zap', f: a.u, s, t: x.u }); hit(x, dn, a, null, pr); }
    // Шипы: атаковавший получает ещё 2 урона за уровень таверны хозяина шипов
    if (t.kw.thorns && live(a)) { log.push({ e: 'zap', f: t.u, s: t.s, t: a.u, k: 'thorns' }); hit(a, 2 * (sides[t.s].tier || 1), null, t); }
    if (live(a) && has(t, 'atd')) { C.trig(t); fx(t, 'atd', a); }
    // Регенерация: выжившие в схватке восстанавливают 2 здоровья за уровень таверны
    for (const x of [a, t]) if (x.kw.regen && live(x)) C.heal(x, 2 * (sides[x.s].tier || 1));
    if (live(a) && has(a, 'afterAtt')) { C.trig(a); fx(a, 'afterAtt'); }
    // реликвия «Клык вампира»
    if (on.rel && live(a)) { const k = 2 * relLv(a, 'r_fang'); if (k) { C.trig(a); C.buff(a, k, k); } }
    settle(s);
    // Неутомимый охотник: убив, сразу атакует снова
    if (flag(a, 'chain') && a.kc > 0 && live(a) && (depth || 0) < 6 && C.alive(1 - s).length) { if (a.g) C.buff(a, 5, 5); attack(a, (depth || 0) + 1); }
  }
  // «сразу атакует»: призванные при Хозяине склепа, вышедшие из Засады, вернувшиеся из Вальгаллы
  function doRush() {
    let n = 0;
    while (rush.length && n < 40) { const x = rush.shift(); if (live(x) && x.atk + x.rec > 0 && C.alive(1 - x.s).length) { n++; attack(x); } }
    return n;
  }

  const n0 = onBoard(0).length, n1 = onBoard(1).length;
  // Дар «Право первого удара»: ходит первым; есть у обоих — как обычно
  const f0 = pk(0, 'first') > 0, f1 = pk(1, 'first') > 0, free1 = [f0, f1];
  let turn = f0 !== f1 ? (f0 ? 0 : 1) : n0 > n1 ? 0 : n1 > n0 ? 1 : r.int(2);
  if (!quiet) log.push({ e: 'init', b: [B[0].map(snap), B[1].map(snap)], first: turn, moon: moon.map(Number), max: sides.map((S) => S.max || RULES.maxBoard) });

  // заклинания «в этом бою» — видно обоим
  for (const s of [turn, 1 - turn]) if (sides[s].nf) log.push({ e: 'nf', s, l: Object.keys(sides[s].nf) });
  // сокровище «Плащ первого удара»: первая атака каждого существа — без ответа
  for (const s of [0, 1]) if (pk(s, 'firstA')) for (const m of B[s]) m.free = 1;
  // ---- начало боя: сначала герои, потом существа (сторона, что ходит первой, — раньше) ----
  for (const s of [turn, 1 - turn]) {
    const lv = sides[s].tier || 1;
    const h1 = () => log.push({ e: 'hero', s });
    const my = () => C.alive(s), en = () => C.alive(1 - s);
    const top = (l, f) => l.reduce((b, x) => (b && f(b) >= f(x) ? b : x), null);
    // n первых подходящих существ, по порядку: у усиленной силы — вдвое больше
    const firsts = (k, l, f) => { const a = l.slice(0, pw(s, k)); if (a.length) { h1(); a.forEach(f); } };
    const edge = (k, kw) => { if (pw(s, k)) firsts(k, my().filter((x, i) => i < pw(s, k) && !x.kw[kw]), (t) => C.give(t, kw)); };
    for (let j = pw(s, 'thor'); j > 0; j--) { const t = r.pick(en()); if (!t) break; h1(); C.dmg(null, t, 3, s); settle(s); }
    edge('athena2', 'shield');
    if (pw(s, 'thor2')) { const t = top(my(), (x) => x.atk), n = pw(s, 'thor2') > 1 ? 5 : 2; if (t) { h1(); C.buff(t, n, n); C.give(t, 'wind'); } }
    // Гримбольд: у крайних левых Гномов уже накоплена Отдача
    if (pw(s, 'grimbold')) firsts('grimbold', my().filter((x) => isTribe(x, 'cn')), (t) => { C.give(t, 'stone'); C.recoil(t, 3 * lv); });
    if (pw(s, 'grimbold2') && my().some((x) => x.kw.stone)) { h1(); for (const t of my()) if (t.kw.stone) C.recoil(t, 2 * lv * pw(s, 'grimbold2')); }
    if (pw(s, 'rowena2')) { const l = my().filter((x) => !x.kw.stealth).sort((a, b) => a.hp - b.hp).slice(0, 2 * pw(s, 'rowena2')); if (l.length) { h1(); for (const t of l) C.give(t, 'stealth'); } }
    if (pw(s, 'darina2')) { firsts('darina2', en(), (t) => C.dmg(null, t, 2 * lv, s)); settle(s); }
    if (pw(s, 'jadwiga2')) firsts('jadwiga2', en().sort((a, b) => b.hp - a.hp), (t) => C.buff(t, -Math.min(lv, t.atk), -Math.min(lv, t.hp - 1)));
    if (pw(s, 'ranulf')) { firsts('ranulf', my().filter((x) => isTribe(x, 'in') && !x.beast).sort((a, b) => b.atk - a.atk), (t) => { C.give(t, 'were'); C.turn(t); }); settle(s); }
    if (pw(s, 'tlaloc2')) firsts('tlaloc2', r.shuffle(en().filter((x) => kwList(x).some((k) => !KW_BODY.includes(k)))), (t) => C.strip(t));
    if (pw(s, 'veles2') && hasRoom(onBoard(s), sides[s].max)) { const n = 2 * lv * pw(s, 'veles2'); h1(); C.summonFor(s, null, 'tk_beast', 0, 1, false, (t) => { t.atk = n; t.hp = n; t.mhp = n; }); }
    if (pw(s, 'brigitta') && hasRoom(onBoard(s), sides[s].max)) { const n = 5 * lv * pw(s, 'brigitta'); h1(); C.summonFor(s, 'first', 'tk_wall', 0, 1, false, (t) => { t.hp = n; t.mhp = n; }); }
    if (pw(s, 'severin2') && my().length && en().length) { const t = top(en(), (x) => x.hp), m = top(my(), (x) => -x.hp), n = Math.min(lv * pw(s, 'severin2'), t.hp - 1); if (n > 0) { h1(); C.point(m, t); C.buff(t, 0, -n); C.buff(m, 0, n); } }
    if (pw(s, 'maui2') && my().length) { const t = top(en(), (x) => x.atk), n = t ? Math.min(lv * pw(s, 'maui2'), t.atk) : 0; if (n > 0) { h1(); C.point(my()[0], t); C.buff(t, -n, 0); C.buff(my()[0], n, 0); } }
    // Казимир: крайние левые Вампиры — Щит и здоровье
    if (pw(s, 'kazimir2')) firsts('kazimir2', my().filter((x) => isTribe(x, 'va')), (t) => { C.give(t, 'leech'); C.give(t, 'shield'); });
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
  // Дары игрока (модуль): Щит крайним левым, прибавка всем
  for (const s of [turn, 1 - turn]) {
    const p = sides[s].perk;
    if (!p || !(p.sh || p.a || p.h || p.trek) || !C.alive(s).length) continue;
    log.push({ e: 'perk', s });
    // сокровища Похода: Двойник полководца, Меч королей, Кровавая клятва, Венец луны, Гнев небес
    if (p.twin) { const m = C.alive(s)[0]; C.summonFor(s, m, m.id, m.g, 1, false, (t) => { t.atk = m.atk; t.hp = m.hp; t.mhp = m.hp; t.kw = Object.assign({}, m.kw); t.dr = m.dr.slice(); }); }
    if (p.king) { const [m, x] = C.alive(s); if (x) { C.point(x, m); C.buff(m, x.atk, x.hp, 1); } }
    if (p.blood) for (const m of C.alive(s)) C.give(m, 'leech', 1);
    if (p.moonA) for (const m of C.alive(s)) m.kw.were = 1;
    if (p.storm) { for (const t of C.alive(1 - s)) C.dmg(null, t, 3 * (sides[s].tier || 1), s); settle(s); }
    C.alive(s).slice(0, p.sh).forEach((m) => C.give(m, 'shield'));
    if (p.a || p.h) for (const m of C.alive(s)) C.buff(m, p.a, p.h);
  }
  // реликвии в начале боя: «Цепь побратимов», «Перчатка вора», «Воровской крюк», «Корона полководца»
  if (on.rel) for (const s of [turn, 1 - turn]) {
    for (const m of C.alive(s)) {
      if (!relLv(m, 'r_chain')) continue;
      const l = kwList(m).filter((k) => !KW_BODY.includes(k)), nb = C.near(m).filter((x) => l.some((k) => !x.kw[k]));
      if (!nb.length) continue;
      C.trig(m);
      for (const t of nb) for (const k of l) C.give(t, k);
    }
    for (const m of C.alive(s)) {
      for (let k = relLv(m, 'r_thief'); k > 0; k--) {
        const t = C.top(1 - s, (x) => x.atk);
        if (!t || !(t.atk > 0)) break;
        const x = Math.ceil(t.atk / 2);
        C.trig(m);
        log.push({ e: 'zap', f: m.u, s, t: t.u });
        C.setAtk(t, t.atk - x);
        C.buff(m, x, 0, 1);
      }
    }
    for (const m of C.alive(s)) for (let k = relLv(m, 'r_hook'); k > 0; k--) { const t = r.pick(C.alive(1 - s)); if (t && live(m)) { C.trig(m); C.rob(m, t); } }
    for (const m of C.alive(s)) {
      const k = relLv(m, 'r_crownw') * (C.alive(s).length - 1);
      if (k > 0) { C.trig(m); C.buff(m, k, k); }
    }
  }
  // полнолуние: все с Обращением — сразу звери
  for (const s of [turn, 1 - turn]) if (moon[s] && C.alive(s).some((m) => m.kw.were && !m.beast)) {
    log.push({ e: 'moon', s });
    for (const m of C.alive(s)) C.turn(m);
    settle(s);
  }
  // боевые свитки: кто получил — читает
  const reads = (s, m, id) => { C.trig(m); log.push({ e: 'read', u: m.u, id }); SCROLL[id].read(C, s, m); tell(s, 'read', m); settle(s); };
  for (const s of [turn, 1 - turn]) for (const m of B[s].slice()) {
    if (!m.sc) continue;
    for (const id of m.sc) for (let j = 0, k = 1 + sumFlag(s, 'read2'); j < k; j++) {
      if (!live(m) || !C.alive(1 - s).length) break;
      reads(s, m, id);
      // Чтец-эхо: то, что прочёл соседний Маг (у золотого — любой ваш), читает и он
      if (on.readNear) for (const x of C.alive(s)) if (x !== m && live(x) && flag(x, 'readNear') && (x.g || C.near(x).includes(m)) && C.alive(1 - s).length) reads(s, x, id);
    }
    m.sc = undefined;
  }
  // дыхание: сытый дракон обжигает двух случайных врагов
  for (const s of [turn, 1 - turn]) for (const m of B[s].slice()) {
    if (!m.fed || !isTribe(m, 'pe')) continue;
    for (let j = 0, k = 1 + (flag(m, 'breath2') ? (m.g ? 2 : 1) : 0); j < k; j++) {
      const l = r.shuffle(C.alive(1 - s)).slice(0, anyFlag(s, 'breathAll') ? 99 : BREATH_N);
      if (!live(m) || !l.length) break;
      C.trig(m);
      log.push({ e: 'breath', u: m.u, t: l.map((x) => x.u) });
      for (const t of l) hit(t, anyFlag(s, 'breathAll') && !goldFlag(s, 'breathAll') ? Math.ceil(breathOf(sides[s].tier) / 2) : breathOf(sides[s].tier), m);
      tell(s, 'breathed', m);
      settle(s);
    }
    m.fed = 0;
  }
  if (on.soc) for (const s of [turn, 1 - turn]) {
    for (const m of B[s].slice()) {
      // «В начале боя»: 1 + (золотое) + «ещё раз» (Полковой трубач, «Королевские трубы»)
      const f = live(m) && has(m, 'soc');
      if (!f) continue;
      const id = m.id;
      C.trig(m);
      for (let j = 0, k = (m.g ? 2 : 1) + moreSoc(s); j < k && live(m) && m.id === id; j++) f(C, s, m, 1);
      settle(s);
    }
  }
  // реликвия «Сапоги гонца»: атакует раньше всех
  if (on.rel) for (const s of [turn, 1 - turn]) for (const m of B[s]) if (live(m) && relLv(m, 'r_boots')) { C.trig(m); rush.push(m); }
  settle(turn);
  loneStand(); // вышел на бой один — усиление сразу, до первой атаки

  // ---- атаки по очереди ----
  let attacks = 0;
  // усталость: началась — уже не проходит, иначе две стороны, которые лечат себя, бились бы до предела в 400 атак
  const did = (n) => {
    attacks += n; calm += n;
    if (tired > 1 || calm < (tired ? RULES.tireEnd : RULES.tireAt)) return;
    tired++; calm = 0;
    if (B.some((l) => l.some((m) => live(m) && (m.kw.leech || (on.allLeech && anyFlag(m.s, 'allLeech')))))) log.push({ e: 'tired', n: tired });
  };
  did(doRush());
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
    for (let i = 0; i < times; i++) { if (live(a) && C.alive(1 - turn).length) { attack(a); did(1); } }
    did(doRush());
    turn = 1 - turn;
  }

  const a0 = C.alive(0), a1 = C.alive(1);
  const w = a0.length && !a1.length ? 0 : a1.length && !a0.length ? 1 : -1;
  const surv = w < 0 ? [] : (w === 0 ? a0 : a1);
  const dmg = w < 0 ? 0 : (sides[w].tier || 1) + sum(surv, (m) => CARD[m.id].tier);
  // усиления, полученные в бою, остаются навсегда (доля keepOf, с округлением вверх)
  if (keeping) for (const s of [0, 1]) for (const u of Object.keys(keepOf[s])) {
    const x = got[s][u], n = keepOf[s][u];
    if (!x) continue;
    const a = Math.max(0, Math.ceil(n * x.a)), h = Math.max(0, Math.ceil(n * x.h));
    if (!a && !h) continue;
    const p = perm[s][u] || (perm[s][u] = { a: 0, h: 0 }), t = C.alive(s).find((m) => m.ou === +u);
    p.a += a; p.h += h;
    if (t) log.push({ e: 'perm', u: t.u, a, h });
  }
  log.push({ e: 'end', w, dmg });
  const out = { w, dmg, perm, loot, heal: healed, grave, fell: deadLog };
  return quiet ? out : Object.assign(out, { log, left: [a0.map(snap), a1.map(snap)] });
}
