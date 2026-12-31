// ===================== БОССЫ ПОХОДА (версия 47) =====================
// Босс — обычная карта с пометкой boss: в таверне и пуле не бывает (token), числа ему задаёт поход (21-trek).
// У каждого — одно правило, которое меняет весь бой. Правила относительные («половина», «четверть»), поэтому
// одинаково работают и в начале, и в конце похода. Обработчики — те же, что у существ (список — в 10-combat).
// На босса не действуют Яд, превращение и мгновенное уничтожение: вместо этого он теряет четверть полного здоровья.
const half = (n) => Math.ceil(n / 2);
const bossDup = (C, s, m, e, k, more) => C.summonFor(s, m, e.id, e.g, 1, false, (t) => { t.atk = Math.max(0, Math.ceil(e.atk * k)); t.hp = Math.max(1, Math.ceil((more && more.full ? e.mhp : e.hp) * k)); t.mhp = t.hp; if (more) Object.assign(t, more.set || {}); });
const BOSS_LIST = [
  // ---- Северяне ----
  { id: 'b_frost', name: 'Морозная мать', tribe: 'no', atk: 8, hp: 40, text: '<b>В начале боя:</b> замораживает всех врагов — каждый пропускает свою первую атаку.',
    fx: { soc(C, s, m) { for (const t of C.alive(1 - s)) if (!t.stun) C.freeze(m, t); } } },
  { id: 'b_jarl', name: 'Ярл последней битвы', tribe: 'no', atk: 12, hp: 30, text: '<b>В начале боя:</b> все его существа получают Последний удар. Когда погибает его существо, ярл забирает себе его атаку.',
    fx: { soc(C, s) { for (const t of C.alive(s)) C.give(t, 'last', 1); }, friendDie(C, s, m, n, d) { C.buff(m, d.atk, 0); } } },
  // ---- Нежить ----
  { id: 'b_lich', name: 'Владыка могил', tribe: 'jp', atk: 8, hp: 36, text: 'Когда погибает враг, поднимает его на своей стороне — с половиной атаки и здоровья, без эффектов.',
    fx: { foeDie(C, s, m, n, d) { bossDup(C, s, m, d, 0.5, { full: 1, set: { nofx: 1, und: 1 } }); } } },
  { id: 'b_reaper', name: 'Безмолвный жнец', tribe: 'jp', atk: 14, hp: 30, text: 'После каждой своей атаки уничтожает врага с наименьшим здоровьем.',
    fx: { afterAtt(C, s, m) { const t = C.top(1 - s, (x) => -x.hp); if (t) C.kill(m, t); } } },
  // ---- Ковен ----
  { id: 'b_hag', name: 'Матерь трясины', tribe: 'az', atk: 8, hp: 36, text: '<b>В начале боя:</b> превращает самого сильного врага в Жабу 1/1. Когда её здоровье опускается ниже половины — ещё раз.',
    fx: { soc(C, s, m) { const t = C.top(1 - s, (x) => x.atk + x.hp); if (t) C.turnInto(m, t, 'tk_frog'); },
      hurt(C, s, m) { if (m.once || m.hp >= m.mhp / 2) return; m.once = 1; const t = C.top(1 - s, (x) => x.atk + x.hp); if (t) C.turnInto(m, t, 'tk_frog'); } } },
  { id: 'b_cauldron', name: 'Голодный Котёл', tribe: 'az', atk: 6, hp: 40, text: 'Когда погибает любое существо — своё или чужое, получает половину его атаки и здоровья.',
    fx: { friendDie(C, s, m, n, d) { C.buff(m, half(d.atk), half(d.mhp)); }, foeDie(C, s, m, n, d) { C.buff(m, half(d.atk), half(d.mhp)); } } },
  // ---- Маги ----
  { id: 'b_archmage', name: 'Магистр зеркал', tribe: 'ce', atk: 8, hp: 34, text: '<b>В начале боя:</b> призывает копию самого сильного врага — с той же атакой, здоровьем и эффектами.',
    fx: { soc(C, s, m) { const t = C.top(1 - s, (x) => x.atk + x.hp); if (t) { C.point(m, t); bossDup(C, s, m, t, 1); } } } },
  { id: 'b_golem', name: 'Рунный колосс', tribe: 'ce', atk: 10, hp: 30, kw: ['shield'], text: 'После каждой своей атаки снова получает Щит.',
    fx: { afterAtt(C, s, m) { C.give(m, 'shield'); } } },
  // ---- Гномы ----
  { id: 'b_mountain', name: 'Сердце горы', tribe: 'cn', atk: 8, hp: 34, kw: ['stone'], text: 'Получив урон, бросает камень в случайного врага: урон — половина своей атаки.',
    fx: { hurt(C, s, m) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, half(m.atk)); } } },
  { id: 'b_forge', name: 'Железный король', tribe: 'cn', atk: 10, hp: 32, text: '<b>В начале боя:</b> остальные его существа получают Каменную кожу и Провокацию. Когда погибает его существо, король получает Щит.',
    fx: { soc(C, s, m) { for (const t of C.alive(s)) if (t !== m) { C.give(t, 'stone', 1); C.give(t, 'taunt'); } }, friendDie(C, s, m) { C.give(m, 'shield'); } } },
  // ---- Гильдия ----
  { id: 'b_tax', name: 'Барон-мытарь', tribe: 'me', atk: 8, hp: 32, text: '<b>В начале боя:</b> забирает себе половину атаки и здоровья самого сильного врага.',
    fx: { soc(C, s, m) { const t = C.top(1 - s, (x) => x.atk + x.hp); if (!t) return; const a = Math.floor(t.atk / 2), h = Math.floor(t.hp / 2); C.point(m, t); C.buff(t, -a, -h); t.mhp = Math.max(1, t.mhp - h); C.buff(m, a, h); } } },
  { id: 'b_champ', name: 'Чемпион арены', tribe: 'me', atk: 14, hp: 30, chain: 1, text: 'Убив врага, сразу атакует снова.' },
  // ---- Драконы ----
  { id: 'b_dragon', name: 'Пожиратель городов', tribe: 'pe', atk: 12, hp: 36, text: '<b>В начале боя</b> и после каждой своей атаки обжигает всех врагов: урон — пятая часть своей атаки.',
    fx: { soc(C, s, m) { C.zapAll(m, 1 - s, Math.ceil(m.atk / 5)); }, afterAtt(C, s, m) { C.zapAll(m, 1 - s, Math.ceil(m.atk / 5)); } } },
  { id: 'b_twin', name: 'Змей-разрыв', tribe: 'pe', atk: 12, hp: 32, text: '<b>Посмертие:</b> распадается на двух змеев с половиной атаки и здоровья. Те, погибнув, распадаются ещё раз.',
    fx: { dr(C, s, m) { const g = m.once || 0; if (g < 2) C.summonFor(s, m, 'b_twin', 0, 2, false, (t) => { t.atk = half(m.atk); t.hp = half(m.mhp); t.mhp = t.hp; t.once = g + 1; }); } } },
  // ---- Оборотни ----
  { id: 'b_wolf', name: 'Праматерь стаи', tribe: 'in', atk: 10, hp: 30, kw: ['were'], text: 'Обратившись, обращает в зверей и всех своих существ — даже тех, у кого нет Обращения.',
    fx: { turned(C, s, m, n, t) { if (t !== m) return; for (const x of C.alive(s)) { C.give(x, 'were', 1); C.turn(x); } } } },
  { id: 'b_moon', name: 'Луноликий', tribe: 'in', atk: 10, hp: 34, text: '<b>В начале боя:</b> обращает в зверей всех на поле — и своих, и врагов.',
    fx: { soc(C) { for (const s of [0, 1]) for (const x of C.alive(s)) { C.give(x, 'were', 1); C.turn(x); } } } },
  // ---- Разбойники ----
  { id: 'b_shadow', name: 'Король-невидимка', tribe: 'rb', atk: 12, hp: 28, kw: ['stealth'], text: 'После каждой своей атаки снова уходит в Скрытность.',
    fx: { afterAtt(C, s, m) { C.give(m, 'stealth'); } } },
  { id: 'b_thief', name: 'Атаман ста рук', tribe: 'rb', atk: 8, hp: 34, text: '<b>В начале боя:</b> крадёт у каждого врага вещь, а нет вещей — свойство или часть атаки.',
    fx: { soc(C, s, m) { for (const t of C.alive(1 - s)) C.rob(m, t); } } },
  // ---- Вампиры ----
  { id: 'b_count', name: 'Бессмертный граф', tribe: 'va', atk: 10, hp: 30, kw: ['leech'], text: '<b>Посмертие:</b> если жив кто-то из его свиты, возвращается с половиной полного здоровья.',
    fx: { dr(C, s, m) { const h = Math.floor(m.mhp / 2); if (h < 2 || !C.alive(s).length) return; C.summonFor(s, m, 'b_count', 0, 1, true, (t) => { t.atk = m.atk; t.hp = h; t.mhp = h; }); } } },
  { id: 'b_lady', name: 'Алая госпожа', tribe: 'va', atk: 8, hp: 34, allLeech: 1, text: 'Пока она жива, у всех её существ Вампиризм. Когда кто-то из них восстанавливает здоровье, её атака растёт на половину этого.',
    fx: { healed(C, s, m, n, x) { C.buff(m, half(x.n), 0); } } },
  // ---- у Престола ----
  { id: 'b_king', name: 'Король на престоле', tribe: 'ne', atk: 14, hp: 36, guarded: 1, text: 'Пока жив хоть один его страж, король не получает урона. <b>В начале боя:</b> стража получает Провокацию.',
    fx: { soc(C, s, m) { for (const t of C.alive(s)) if (t !== m) C.give(t, 'taunt'); } } },
  { id: 'b_queen', name: 'Королева теней', tribe: 'ne', atk: 12, hp: 34, text: 'Когда погибает её существо, на его место встаёт Тень с половиной его атаки и здоровья.',
    fx: { friendDie(C, s, m, n, d) { if (d.id !== 'tk_shade') C.summonFor(s, d, 'tk_shade', 0, 1, false, (t) => { t.atk = half(d.atk); t.hp = Math.max(1, half(d.mhp)); t.mhp = t.hp; }); } } },
  { id: 'b_echo', name: 'Отражение престола', tribe: 'ne', atk: 10, hp: 34, text: '<b>В начале боя:</b> призывает копии ваших существ с половиной атаки и здоровья — сколько поместится на столе.',
    fx: { soc(C, s, m) { for (const e of C.alive(1 - s)) bossDup(C, s, m, e, 0.5); } } },
];
for (const b of BOSS_LIST) { Object.assign(b, { tier: 5, token: true, boss: 1 }); CARD_LIST.push(b); }
const BOSS = Object.fromEntries(BOSS_LIST.map((b) => [b.id, b]));
