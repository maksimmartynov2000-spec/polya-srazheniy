// ===================== БОЙ =====================
// Бой идёт сам: стороны по очереди атакуют слева направо, цель — случайное существо противника
// (сначала — с Провокацией). Урон одновременный. Погибшие уходят со стола, срабатывают Посмертия, Возрождение.
// Результат — журнал событий (по нему экран показывает бой) и итог: победитель и урон герою проигравшего
// (уровень таверны победителя + уровни его выживших существ).
//
// side: { board: [существа], tier, hero }. Существо: { u, id, atk, hp, g, kw: {…}, dr: [...] }.

const live = (m) => !m.dead && m.hp > 0;
const snap = (m) => ({ u: m.u, id: m.id, atk: m.atk, hp: m.hp, g: m.g || 0, kw: Object.assign({}, m.kw), dr: (m.dr || []).slice() });

function runCombat(sideA, sideB, seed) {
  const st = { s: seed >>> 0 };
  const r = rngFrom(st, 's');
  const sides = [sideA, sideB];
  const B = sides.map((S, s) => (S.board || []).map((m) => Object.assign(snap(m), { s, att: false })));
  const log = [];
  const q = []; // отложенные срабатывания: «получив урон», «потеряло Эгиду»
  let uid = 1000000;

  const onBoard = (s) => B[s].filter((m) => !m.dead);   // стоят на столе (в том числе уже смертельно раненные)
  const C = {
    log,
    rand: r.pick,
    alive: (s) => B[s].filter(live),
    trig(m) { log.push({ e: 'trig', u: m.u }); },
    buff(m, a, h) { if (!m) return; m.atk = Math.max(0, m.atk + a); m.hp += h; log.push({ e: 'buf', u: m.u, atk: m.atk, hp: m.hp }); },
    // Нефрит в бою — по силе Нефрита этой стороны
    jade(s, t, k) { if (!t) return; const j = sides[s].jade || { a: 1, h: 1 }; C.buff(t, j.a * (k || 1), j.h * (k || 1)); },
    setAtk(m, v) { m.atk = v; log.push({ e: 'buf', u: m.u, atk: m.atk, hp: m.hp }); },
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
    // уничтожить своё существо (Шолотль, Тескатлипока): Эгида не спасает
    kill(src, t) {
      if (!t || !live(t)) return;
      log.push({ e: 'zap', f: src.u, s: src.s, t: t.u });
      log.push({ e: 'hit', u: t.u, d: t.hp, hp: 0 });
      t.hp = 0;
    },
    // призвать рядом с существом m: на место погибшего или справа от живого.
    // back — это Возрождение, а не призыв: «когда вы призываете» не срабатывает
    summonFor(s, m, id, g, count, back) {
      let idx = B[s].indexOf(m);
      if (idx < 0) idx = B[s].length; else if (!m.dead) idx++;
      const out = [];
      for (let i = 0; i < (count || 1); i++) {
        if (onBoard(s).length >= RULES.maxBoard) break;
        const t = mk(id, g, s);
        B[s].splice(idx, 0, t);
        log.push({ e: 'sum', s, i: B[s].slice(0, idx).filter((x) => !x.dead).length, m: snap(t) });
        idx++;
        out.push(t);
        if (!back) q.push(() => { for (const f of C.alive(s)) if (f !== t && CARD[f.id].fx.sum) { C.trig(f); fx(f, 'sum', t); } });
      }
      return out;
    },
  };

  function mk(id, g, s) {
    const c = CARD[id], k = g ? 2 : 1;
    const kw = {};
    for (const x of c.kw) kw[x] = 1;
    return { u: uid++, id, atk: c.atk * k, hp: c.hp * k, g: g ? 1 : 0, kw, dr: [], s, att: false };
  }
  function fx(m, key, extra) {
    const f = CARD[m.id].fx[key];
    if (!f) return;
    if (m.g && sides[m.s].rep) { for (let j = 0; j < 2; j++) f(C, m.s, m, 1, extra); } // золотое — ещё раз
    else f(C, m.s, m, m.g ? 2 : 1, extra);
  }

  function hit(t, amt, src) {
    if (amt <= 0 || !live(t)) return;
    if (t.kw.shield) {
      delete t.kw.shield;
      log.push({ e: 'kw', u: t.u, k: 'shield', v: 0 });
      const s = t.s;
      q.push(() => { for (const f of C.alive(s)) if (CARD[f.id].fx.shieldLost) { C.trig(f); fx(f, 'shieldLost', t); } });
      return;
    }
    t.hp -= amt;
    log.push({ e: 'hit', u: t.u, d: amt, hp: t.hp });
    if (t.hp > 0 && src && src.kw && src.kw.poison) { t.hp = 0; log.push({ e: 'hit', u: t.u, d: 0, hp: 0, poison: 1 }); }
    if (t.hp > 0 && CARD[t.id].fx.hurt) q.push(() => { if (live(t)) { C.trig(t); fx(t, 'hurt'); } });
  }

  const iz = [0, 0];
  // Пряхи судьбы и Дар «Нить судьбы»: с правил версии 4 складываются (+1 за карту, +2 за золотую, +1 за Дар), раньше — самая сильная
  const moreDr = (s) => {
    let sum = 0, mx = 0;
    for (const m of C.alive(s)) if (m.id === 'no_norns') { const v = m.g ? 2 : 1; sum += v; mx = Math.max(mx, v); }
    const pk = (sides[s].perk && +sides[s].perk.dr) || 0;
    return sides[s].stack ? sum + pk : Math.max(mx, pk ? 1 : 0);
  };

  // разобрать последствия: срабатывания, гибель, Посмертия, Возрождение — пока что-то происходит
  function settle(first) {
    for (let guard = 0; guard < 500; guard++) {
      while (q.length) q.shift()();
      const dead = [];
      for (const s of [first, 1 - first]) for (const m of B[s]) if (!m.dead && m.hp <= 0) dead.push(m);
      if (!dead.length) { if (q.length) continue; return; }
      for (const d of dead) { d.dead = true; log.push({ e: 'die', u: d.u }); }
      for (const d of dead) {
        const s = d.s, more = moreDr(s);
        if (hasDr(d)) log.push({ e: 'dr', u: d.u, s });
        if (sides[s].stack) {
          // своё Посмертие: 1 + (золотое) + «ещё раз»; переданные Слиянием — 1 + «ещё раз»
          const f = CARD[d.id].fx.dr;
          if (f) for (let i = 0, t = 1 + (d.g ? 1 : 0) + more; i < t; i++) f(C, s, d, 1);
          for (let i = 0; i < 1 + more; i++) for (const x of d.dr) if (EXTRA_DR[x]) EXTRA_DR[x].run(C, s, d);
        } else for (let i = 0; i < 1 + more; i++) {
          fx(d, 'dr');
          for (const x of d.dr) if (EXTRA_DR[x]) EXTRA_DR[x].run(C, s, d);
        }
        for (const f of C.alive(s)) if (CARD[f.id].fx.friendDie) { C.trig(f); fx(f, 'friendDie', d); }
        // Идзанами: первое погибшее существо призывает Огонёк по уровню таверны
        if (sides[s].hero === 'izanami' && !iz[s]) {
          iz[s] = 1;
          const lv = sides[s].tier || 1;
          log.push({ e: 'hero', s });
          const t = C.summonFor(s, d, 'tk_hito', 0)[0];
          if (t && lv > 1) C.buff(t, lv - 1, lv - 1);
        }
        if (d.kw.reborn) {
          const c = CARD[d.id];
          const t = C.summonFor(s, d, d.id, d.g, 1, true)[0];
          if (t) {
            if (!c.rebornFull) t.hp = 1;
            delete t.kw.reborn;
            if (c.rebornShield) t.kw.shield = 1;
            const e = log[log.length - 1]; e.m = snap(t); e.reborn = 1;
          }
        }
      }
      for (const s of [0, 1]) B[s] = B[s].filter((m) => !m.dead);
    }
  }

  function nextAttacker(s) {
    const list = C.alive(s).filter((m) => m.atk > 0);
    if (!list.length) return null;
    let m = list.find((x) => !x.att);
    if (!m) { for (const x of B[s]) x.att = false; m = list[0]; }
    return m;
  }

  function attack(a) {
    const s = a.s;
    const en = C.alive(1 - s);
    if (!en.length || !live(a)) return;
    const taunts = en.filter((t) => t.kw.taunt);
    const t = r.pick(taunts.length ? taunts : en);
    log.push({ e: 'att', u: a.u, t: t.u });
    const da = a.atk, dt = t.atk;
    hit(t, da, a);
    hit(a, dt, t);
    settle(s);
  }

  const n0 = onBoard(0).length, n1 = onBoard(1).length;
  let turn = n0 > n1 ? 0 : n1 > n0 ? 1 : r.int(2);
  log.push({ e: 'init', b: [B[0].map(snap), B[1].map(snap)], first: turn });

  // ---- начало боя: сначала герои, потом существа (сторона, что ходит первой, — раньше) ----
  for (const s of [turn, 1 - turn]) {
    const h = sides[s].hero;
    if (h === 'thor') { const t = r.pick(C.alive(1 - s)); if (t) { log.push({ e: 'hero', s }); C.dmg(null, t, 3, s); settle(s); } }
    if (h === 'isis') { const t = r.pick(C.alive(s).filter((x) => !x.kw.reborn)); if (t) { log.push({ e: 'hero', s }); C.give(t, 'reborn'); } }
    if (h === 'susanoo' && C.alive(1 - s).length) { log.push({ e: 'hero', s }); for (const t of r.shuffle(C.alive(1 - s)).slice(0, 3)) C.dmg(null, t, 1, s); settle(s); }
  }
  // Дары игрока (модуль): Эгида крайним левым, прибавка всем
  for (const s of [turn, 1 - turn]) {
    const pk = sides[s].perk;
    if (!pk || !(pk.sh || pk.a || pk.h)) continue;
    log.push({ e: 'perk', s });
    C.alive(s).slice(0, pk.sh).forEach((m) => C.give(m, 'shield'));
    if (pk.a || pk.h) for (const m of C.alive(s)) C.buff(m, pk.a, pk.h);
  }
  for (const s of [turn, 1 - turn]) {
    for (const m of B[s].slice()) {
      if (live(m) && CARD[m.id].fx.soc) { C.trig(m); fx(m, 'soc'); settle(s); }
    }
  }

  // ---- атаки по очереди ----
  let attacks = 0;
  while (attacks < 400) {
    if (!C.alive(0).length || !C.alive(1).length) break;
    let a = nextAttacker(turn);
    if (!a) {
      a = nextAttacker(1 - turn);
      if (!a) break; // никто не может атаковать — ничья
      turn = 1 - turn;
    }
    a.att = true;
    const times = a.kw.wind ? 2 : 1;
    for (let i = 0; i < times; i++) { if (live(a) && C.alive(1 - turn).length) { attack(a); attacks++; } }
    turn = 1 - turn;
  }

  const a0 = C.alive(0), a1 = C.alive(1);
  const w = a0.length && !a1.length ? 0 : a1.length && !a0.length ? 1 : -1;
  const surv = w < 0 ? [] : (w === 0 ? a0 : a1);
  const dmg = w < 0 ? 0 : (sides[w].tier || 1) + sum(surv, (m) => CARD[m.id].tier);
  log.push({ e: 'end', w, dmg });
  return { w, dmg, log, left: [a0.map(snap), a1.map(snap)] };
}
