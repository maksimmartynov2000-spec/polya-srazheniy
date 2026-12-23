// ===================== БОЙ =====================
// Бой идёт сам: стороны по очереди атакуют слева направо, цель — случайное существо противника
// (сначала — с Провокацией). Урон одновременный. Погибшие уходят со стола, срабатывают Посмертия, Возрождение.
// Результат — журнал событий (по нему экран показывает бой) и итог: победитель и урон герою проигравшего
// (уровень таверны победителя + уровни его выживших существ).
//
// side: { board: [существа], tier, hero, pw — ключ силы героя (id или id + '2'), tide — Прилив,
//   perk — что дают Дары (perkSide), om — знамения боя, casts — заклинаний за партию, round — номер хода }.
// Существо: { u, id, atk, hp, g, kw: {…}, dr: [...], rel: [реликвии] }. В бою ещё mhp — сколько здоровья можно восстановить
// (здоровье в начале боя плюс усиления), nofx — копия от Расщепления: без эффектов.

const live = (m) => !m.dead && m.hp > 0;
const snap = (m) => {
  const o = { u: m.u, id: m.id, atk: m.atk, hp: m.hp, g: m.g || 0, kw: Object.assign({}, m.kw), dr: (m.dr || []).slice() };
  if (m.rel && m.rel.length) o.rel = m.rel.map((x) => ({ id: x.id, lv: x.lv }));
  if (m.eq && m.eq.length) o.eq = m.eq.map((x) => ({ id: x.id }));
  if (m.nofx) o.nofx = 1;
  if (m.gr) o.gr = m.gr;
  return o;
};

// признаки, ради которых бой каждый раз просматривает стол: если ни у кого в бою их нет, просмотр пропускается
const FIGHT_FLAGS = ['fallen', 'huntX', 'silenceHunt', 'lastX', 'luck', 'guard', 'reflect', 'rush', 'lastStand'];

// quiet — без журнала (пробные бои ботов): итог тот же
function runCombat(sideA, sideB, seed, quiet) {
  const st = { s: seed >>> 0 };
  const r = rngFrom(st, 's');
  const sides = [sideA, sideB];
  const B = sides.map((S, s) => (S.board || []).map((m) => Object.assign(snap(m), { s, att: false, mhp: m.hp, ou: m.u })));
  // что останется навсегда (по номеру существа на столе), Добыча, «сразу атакуют», Вождь павших
  const perm = [{}, {}], prey = [0, 0], rush = [], blood = [0, 0];
  const flag = (m, k) => !m.nofx && CARD[m.id][k];
  const fallen = [0, 1].map((s) => sum(B[s], (m) => (flag(m, 'fallen') ? CARD[m.id].fallen * (m.g ? 2 : 1) : 0)));
  // ключ силы героя стороны: у героя одна из двух сил (id или id + '2')
  const pk = (s) => sides[s].pw || sides[s].hero;
  const has = (m, key) => !m.nofx && CARD[m.id].fx[key];
  const log = quiet ? { push() {} } : [];
  // on — какие обработчики и признаки вообще есть в этом бою
  const on = Object.create(null);
  const note = (m) => { const c = CARD[m.id]; for (const k in c.fx) on[k] = 1; for (const k of FIGHT_FLAGS) if (c[k]) on[k] = 1; if (m.id === 'no_norns') on.norns = 1; if (m.id === 'gb_fate') on.fate = 1; if (m.rel && m.rel.length) on.rel = 1; };
  for (const l of B) l.forEach(note);
  const q = []; // отложенные срабатывания: «получив урон», «потеряло Щит»
  let uid = 1000000;

  const onBoard = (s) => B[s].filter((m) => !m.dead);   // стоят на столе (в том числе уже смертельно раненные)
  const C = {
    log,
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
      const s = t.s;
      if (on.healed) q.push(() => { for (const f of C.alive(s)) if (has(f, 'healed')) { C.trig(f); fx(f, 'healed', t); } });
    },
    // Прилив этой стороны (Пираты)
    tide: (s) => sides[s].tide || 0,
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
      t.id = id; t.g = 0; t.atk = c.atk; t.hp = c.hp; t.mhp = c.hp; t.kw = {}; t.dr = []; t.nofx = 1; delete t.rel; delete t.eq; delete t.gr;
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
      if (!live(t) || onBoard(m.s).length >= RULES.maxBoard) return;
      log.push({ e: 'zap', f: m.u, s: m.s, t: t.u });
      C.summonFor(m.s, m, t.id, t.g, 1, true, (x) => { x.atk = t.atk; x.hp = t.hp; x.mhp = t.hp; x.kw = Object.assign({}, t.kw); x.dr = (t.dr || []).slice(); if (t.eq) x.eq = t.eq; x.ou = null; if (t.nofx) x.nofx = 1; });
      t.left = 1; t.hp = 0;
      log.push({ e: 'hit', u: t.u, d: 0, hp: 0 });
      settle(m.s);
    },
    // Двойник: становится копией существа t (числа, свойства, эффекты)
    copyOf(m, t) {
      m.id = t.id; m.g = t.g; m.atk = t.atk; m.hp = t.hp; m.mhp = t.hp; m.kw = Object.assign({}, t.kw); m.dr = (t.dr || []).slice();
      if (t.nofx) m.nofx = 1;
      note(m);
      if (!quiet) log.push({ e: 'xf', u: m.u, m: snap(m) });
    },
    give(m, k) { if (m.kw[k]) return; m.kw[k] = 1; log.push({ e: 'kw', u: m.u, k, v: 1 }); },
    take(m, k) { if (!m.kw[k]) return; delete m.kw[k]; log.push({ e: 'kw', u: m.u, k, v: 0 }); },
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
      let idx = B[s].indexOf(m);
      if (idx < 0) idx = B[s].length; else if (!m.dead) idx++;
      const out = [];
      for (let i = 0; i < (count || 1); i++) {
        if (onBoard(s).length >= RULES.maxBoard) break;
        const t = mk(id, g, s);
        if (back && m && m.ou != null) t.ou = m.ou;
        if (prep) prep(t);
        B[s].splice(idx, 0, t);
        if (!quiet) log.push({ e: 'sum', s, i: B[s].slice(0, idx).filter((x) => !x.dead).length, m: snap(t) });
        idx++;
        out.push(t);
        if (!back && pk(s) === 'amaterasu2') { log.push({ e: 'hero', s }); C.buff(t, 2, 2); }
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
    const m = { u: uid++, id, atk: c.atk * k, hp: c.hp * k, mhp: c.hp * k, g: g ? 1 : 0, kw, dr: [], s, att: false };
    note(m);
    return m;
  }
  function fx(m, key, extra) {
    const f = CARD[m.id].fx[key];
    if (!f || m.nofx) return;
    for (let j = 0; j < (m.g ? 2 : 1); j++) f(C, m.s, m, 1, extra); // золотое — ещё раз
  }

  // by — кому засчитать убийство (по умолчанию src); возвращает, сколько урона сберегла Каменная кожа
  function hit(t, amt, src, by) {
    if (amt <= 0 || !live(t)) return 0;
    if (t.kw.shield) {
      if (t.kw.shield > 1) { t.kw.shield--; log.push({ e: 'kw', u: t.u, k: 'shield', v: t.kw.shield }); return 0; }
      delete t.kw.shield;
      log.push({ e: 'kw', u: t.u, k: 'shield', v: 0 });
      const s = t.s;
      if (on.shieldLost) q.push(() => { for (const f of C.alive(s)) if (has(f, 'shieldLost')) { C.trig(f); fx(f, 'shieldLost', t); } });
      return 0;
    }
    // Каменная кожа: вдвое меньше урона, с округлением вверх
    let saved = 0;
    if (t.kw.stone) { const a2 = Math.ceil(amt / 2); saved = amt - a2; amt = a2; }
    t.hp -= amt;
    log.push(saved ? { e: 'hit', u: t.u, d: amt, hp: t.hp, st: 1 } : { e: 'hit', u: t.u, d: amt, hp: t.hp });
    if (src && src.kw && src.kw.poison) {
      if (t.hp > 0) { t.hp = 0; log.push({ e: 'hit', u: t.u, d: 0, hp: 0, poison: 1 }); }
      // Яд одноразовый — пропадает, как только нанёс урон существу (Щит его не тратит)
      delete src.kw.poison; log.push({ e: 'kw', u: src.u, k: 'poison', v: 0 });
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
    if (pk(ks) === 'ranulf2' && blood[ks]++ < 3) { log.push({ e: 'hero', s: ks }); C.perm(k, 1, 0); }
    k.kc = (k.kc || 0) + 1;
    if (live(k) && has(k, 'kill')) { C.trig(k); fx(k, 'kill', d); }
    if (on.fkill) for (const f of C.alive(ks)) if (has(f, 'fkill')) { C.trig(f); fx(f, 'fkill', k); }
  }
  // Последний удар: погибший бьёт убийцу (а если тот погиб — случайное существо противника).
  // Хранительница клятв и Дар «Зал героев» — ещё раз, Белый медведь — дважды, Исполин вьюги — всех сразу
  function lastBlow(d) {
    const s = d.s;
    if (!d.kw.last || d.silent || d.left || !(d.atk > 0)) return;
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

  const iz = [0, 0], fr = [0, 0], lone = [0, 0];
  // Пряхи судьбы и Дар «Нить судьбы» складываются: +1 за карту, +2 за золотую, +1 за Дар
  const moreDr = (s) => (!on.norns ? 0 : sum(C.alive(s), (m) => (m.id === 'no_norns' && !m.nofx ? (m.g ? 2 : 1) : 0))) + ((sides[s].perk && +sides[s].perk.dr) || 0);

  // разобрать последствия: срабатывания, гибель, Посмертия, Возрождение — пока что-то происходит
  function settle(first) {
    for (let guard = 0; guard < 500; guard++) {
      while (q.length) q.shift()();
      let dead = null;
      for (let j = 0; j < 2; j++) { const l = B[j ? 1 - first : first]; for (let i = 0; i < l.length; i++) if (l[i].hp <= 0 && !l[i].dead) (dead || (dead = [])).push(l[i]); }
      if (!dead) return;
      for (const d of dead) { d.dead = true; log.push({ e: 'die', u: d.u }); }
      for (const d of dead) credit(d);
      for (const d of dead) if (d.kw.last) lastBlow(d);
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
        if (pk(s) === 'izanami' && !iz[s]) {
          iz[s] = 1;
          const lv = sides[s].tier || 1;
          log.push({ e: 'hero', s });
          const t = C.summonFor(s, d, 'tk_hito', 0)[0];
          if (t && lv > 1) C.buff(t, lv - 1, lv - 1);
        }
        // Гретта: первое погибшее навсегда получает +1/+1
        if (pk(s) === 'gretta' && !iz[s] && d.ou != null) { iz[s] = 1; log.push({ e: 'hero', s }); C.perm(d, 1, 1); }
        // вторые силы героев: Хель, Фрейя, Морриган
        if (pk(s) === 'hel2') { const t = r.pick(C.alive(s)); if (t) { log.push({ e: 'hero', s }); C.buff(t, 1, 0); } }
        if (pk(s) === 'freya2' && (fr[s] || 0) < 2) { fr[s] = (fr[s] || 0) + 1; const t = r.pick(C.alive(s).filter((x) => !x.kw.shield)); if (t) { log.push({ e: 'hero', s }); C.give(t, 'shield'); } }
        if (pk(s) === 'morrigan2') { const t = r.pick(C.alive(1 - s)); if (t) { log.push({ e: 'hero', s }); C.dmg(null, t, 1, s); } }
        // Расщепление: две копии с половиной атаки и здоровья, без свойств и эффектов
        if (d.kw.split && !mute) {
          const a2 = Math.ceil(d.atk / 2), h2 = Math.max(1, Math.ceil((d.mhp || 1) / 2));
          C.summonFor(s, d, d.id, d.g, 2, false, (t) => { t.atk = a2; t.hp = h2; t.mhp = h2; t.kw = {}; t.nofx = 1; });
        }
        if (d.kw.reborn && !mute) {
          const c = CARD[d.id];
          const t = C.summonFor(s, d, d.id, d.g, 1, true)[0];
          if (t) {
            if (!c.rebornFull) t.hp = 1;
            delete t.kw.reborn;
            if (c.rebornShield || (sides[s].perk && sides[s].perk.rebSh)) t.kw.shield = 1;
            if (!quiet) { const e = log[log.length - 1]; e.m = snap(t); e.reborn = 1; }
            // «Когда ваше существо возрождается» (Аббат монастыря)
            if (on.reborned) q.push(() => { for (const f of C.alive(s)) if (has(f, 'reborned')) { C.trig(f); fx(f, 'reborned', t); } });
          }
        }
      }
      for (const s of [0, 1]) B[s] = B[s].filter((m) => !m.dead);
      loneStand();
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

  function nextAttacker(s) {
    const l = B[s];
    let any = null;
    for (let i = 0; i < l.length; i++) { const m = l[i]; if (m.dead || m.hp <= 0 || m.atk <= 0) continue; if (!m.att) return m; if (!any) any = m; }
    if (any) for (const x of l) x.att = false; // все атаковали — круг заново
    return any;
  }

  function attack(a, depth) {
    const s = a.s;
    const en = C.alive(1 - s);
    if (!en.length || !live(a)) return;
    // Скрытность: таких не атакуют (если скрыты все — можно)
    let pool = en;
    let hid = 0, tau = 0;
    for (const x of en) { if (x.kw.stealth) hid++; if (x.kw.taunt) tau++; }
    if (hid && hid < en.length) pool = en.filter((x) => !x.kw.stealth);
    const taunts = tau ? pool.filter((x) => x.kw.taunt) : null;
    const cand = taunts && taunts.length ? taunts : pool;
    let t = flag(a, 'weakest') ? cand.reduce((b, x) => (x.hp < b.hp ? x : b)) : r.pick(cand);
    // Небесный заступник: первые атаки по другим вашим существам принимает на себя
    const g = on.guard && C.alive(t.s).find((x) => x !== t && flag(x, 'guard') && (x.gk || 0) < CARD[x.id].guard * (x.g ? 2 : 1));
    if (g) { g.gk = (g.gk || 0) + 1; C.trig(g); t = g; }
    log.push({ e: 'att', u: a.u, t: t.u });
    if (a.kw.stealth) C.take(a, 'stealth');
    const da = a.atk, dt = t.atk;
    const nb = flag(a, 'cleave') ? C.near(t) : [];
    a.kc = 0;
    const saved = hit(t, da, a);
    if (!flag(a, 'ranged')) hit(a, dt, t);
    for (const x of nb) { log.push({ e: 'zap', f: a.u, s, t: x.u }); hit(x, da, a); }
    // Хозяин горы: сбережённое Каменной кожей получает атаковавший
    if (saved > 0 && on.reflect && live(a) && C.alive(t.s).some((x) => flag(x, 'reflect'))) { log.push({ e: 'zap', f: t.u, s: t.s, t: a.u, k: 'stone' }); hit(a, saved, null, t); }
    // Шипы: атаковавший получает ещё 2 урона за уровень таверны хозяина шипов
    if (t.kw.thorns && live(a)) { log.push({ e: 'zap', f: t.u, s: t.s, t: a.u, k: 'thorns' }); hit(a, 2 * (sides[t.s].tier || 1), null, t); }
    // Регенерация: выжившие в схватке восстанавливают 2 здоровья за уровень таверны
    for (const x of [a, t]) if (x.kw.regen && live(x)) C.heal(x, 2 * (sides[x.s].tier || 1));
    if (live(a) && has(a, 'afterAtt')) { C.trig(a); fx(a, 'afterAtt'); }
    // реликвия «Клык вампира»
    if (on.rel && live(a)) { const k = relLv(a, 'r_fang'); if (k) { C.trig(a); C.buff(a, k, k); } }
    settle(s);
    // Неутомимый охотник: убив, сразу атакует снова
    if (flag(a, 'chain') && a.kc > 0 && live(a) && (depth || 0) < 6 && C.alive(1 - s).length) attack(a, (depth || 0) + 1);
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
    const h = pk(s);
    if (h === 'thor') { const t = r.pick(C.alive(1 - s)); if (t) { log.push({ e: 'hero', s }); C.dmg(null, t, 3, s); settle(s); } }
    if (h === 'isis') { const t = r.pick(C.alive(s).filter((x) => !x.kw.reborn)); if (t) { log.push({ e: 'hero', s }); C.give(t, 'reborn'); } }
    // вторые силы и герои Пиратов
    const my = C.alive(s), en = C.alive(1 - s);
    const top = (l, f) => l.reduce((b, x) => (b && f(b) >= f(x) ? b : x), null);
    if (h === 'athena2' && my.length && !my[0].kw.shield) { log.push({ e: 'hero', s }); C.give(my[0], 'shield'); }
    if (h === 'thor2') { const t = top(my, (x) => x.atk); if (t) { log.push({ e: 'hero', s }); C.buff(t, 2, 2); if (!t.kw.wind) C.give(t, 'wind'); } }
    if (h === 'ra2' && en.some((x) => x.atk > 1)) { log.push({ e: 'hero', s }); for (const t of en) if (t.atk > 1) C.setAtk(t, t.atk - 1); }
    if (h === 'isis2' && my.length && !my[0].kw.regen) { log.push({ e: 'hero', s }); C.give(my[0], 'regen'); }
    if (h === 'babayaga2') { const t = r.pick(en.filter((x) => x.atk > 1)); if (t) { log.push({ e: 'hero', s }); C.setAtk(t, Math.floor(t.atk / 2)); } }
    if (h === 'rostam2' && my.length) { log.push({ e: 'hero', s }); C.buff(my[0], 3, 3); }
    if (h === 'pele' && en.length) { log.push({ e: 'hero', s }); for (const t of r.shuffle(en.slice()).slice(0, 2)) C.dmg(null, t, 2, s); settle(s); }
    // Гримбольд, Ровена
    if (h === 'grimbold' && my.length && !my[0].kw.stone) { log.push({ e: 'hero', s }); C.give(my[0], 'stone'); }
    if (h === 'rowena2') { const t = top(my, (x) => -x.hp); if (t) { log.push({ e: 'hero', s }); C.buff(t, 2, 2); if (!t.kw.stealth) C.give(t, 'stealth'); } }
    // герои 23.12.2026: Грымза, Дарина, Торвальд, Лукан, Ядвига, Освальд
    if (h === 'grymza2' && en.length) { log.push({ e: 'hero', s }); const x = C.dice(null, s); C.dmg(null, r.pick(en), x, s); settle(s); }
    if (h === 'darina2' && en.length) { log.push({ e: 'hero', s }); C.dmg(null, en[0], 2 * (sides[s].tier || 1), s); settle(s); }
    if (h === 'torvald2' && my.length) { log.push({ e: 'hero', s }); C.buff(my[0], 0, 2 * (sides[s].tier || 1)); }
    if (h === 'lukan' && my.length && (sides[s].round || 0) % 3 === 0) { log.push({ e: 'hero', s }); for (const t of my) C.buff(t, 2, 2); }
    if (h === 'jadwiga2') { const t = top(en, (x) => x.hp), n = sides[s].tier || 1; if (t) { log.push({ e: 'hero', s }); C.buff(t, -n, -Math.min(n, t.hp - 1)); } }
    if (h === 'osvald2' && my.length && my.length < en.length) { log.push({ e: 'hero', s }); for (const t of my) C.buff(t, 2, 2); }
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
    if (!pk || !(pk.sh || pk.a || pk.h || pk.lastL || pk.rebL || (pk.stone && C.alive(s).some((m) => m.kw.stone))) || !C.alive(s).length) continue;
    log.push({ e: 'perk', s });
    C.alive(s).slice(0, pk.sh).forEach((m) => C.give(m, 'shield'));
    if (pk.a || pk.h) for (const m of C.alive(s)) C.buff(m, pk.a, pk.h);
    if (pk.lastL) for (const m of C.alive(s).filter((x) => !x.kw.last).slice(0, pk.lastL)) C.give(m, 'last');
    if (pk.rebL) for (const m of C.alive(s).filter((x) => !x.kw.reborn).slice(0, pk.rebL)) C.give(m, 'reborn');
    if (pk.stone) for (const m of C.alive(s)) if (m.kw.stone) C.buff(m, 2 * pk.stone, 2 * pk.stone);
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
  if (on.soc) for (const s of [turn, 1 - turn]) {
    for (const m of B[s].slice()) {
      if (live(m) && has(m, 'soc')) { C.trig(m); fx(m, 'soc'); settle(s); }
    }
  }
  // Вальдрик: крайнее левое существо сразу атакует
  for (const s of [turn, 1 - turn]) if (pk(s) === 'susanoo') { const m = C.alive(s).find((x) => x.atk > 0); if (m && C.alive(1 - s).length) { log.push({ e: 'hero', s }); C.buff(m, 3, 0); attack(m); } }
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
  if (quiet) return { w, dmg, perm, prey };
  return { w, dmg, log, left: [a0.map(snap), a1.map(snap)], perm, prey };
}
