// ===================== УКАЗАТЕЛИ ПО ДАННЫМ =====================
// CARD — существа, призванные и заклинания по id; POOL_IDS — кто входит в общий пул (без призванных и заклинаний).

const CARD = {};
for (const c of CARD_LIST) { c.kw = c.kw || []; c.fx = c.fx || {}; CARD[c.id] = c; }
// заклинания — тоже в CARD (их показывают те же витрина и окна), но с пометкой spell
for (const sp of SPELL_LIST) { Object.assign(sp, { spell: true, tribe: 'sp', atk: 0, hp: 0, kw: [], fx: {} }); CARD[sp.id] = sp; }
const SPELL = {};
for (const sp of SPELL_LIST) SPELL[sp.id] = sp;
const POOL_IDS = CARD_LIST.filter((c) => !c.token).map((c) => c.id);

// есть ли у существа Посмертие (своё или полученное)
function hasDr(m) { return !!(CARD[m.id].fx.dr || (m.dr && m.dr.length)); }

// текст карты с учётом золота (числа {k} удваиваются)
function cardText(id, golden) {
  const c = CARD[id];
  if (golden && c.gtext) return c.gtext;
  return (c.text || '').replace(/\{(\d+)\}/g, (_, k) => String(golden ? 2 * k : +k));
}

const HERO = {};
for (const h of HERO_LIST) HERO[h.id] = h;
