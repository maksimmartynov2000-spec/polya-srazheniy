// ===================== УКАЗАТЕЛИ ПО ДАННЫМ =====================
// CARD — существа, призванные и заклинания по id; POOL_IDS — кто входит в общий пул (без призванных и заклинаний).

const CARD = {};
for (const c of CARD_LIST) { c.kw = c.kw || []; c.fx = c.fx || {}; CARD[c.id] = c; }
// заклинания — тоже в CARD (их показывают те же витрина и окна), но с пометкой spell
for (const sp of SPELL_LIST) { Object.assign(sp, { spell: true, tribe: 'sp', atk: 0, hp: 0, kw: [], fx: {} }); CARD[sp.id] = sp; }
const SPELL = {};
for (const sp of SPELL_LIST) SPELL[sp.id] = sp;
// в пуле и существа 7-го уровня (правила версии 9): у старых партий их нет в G.pool, а 7-й уровень открыт не всем
const POOL_IDS = CARD_LIST.filter((c) => !c.token).map((c) => c.id);
const POOL7_IDS = CARD_LIST.filter((c) => !c.token && c.tier === 7).map((c) => c.id);

// есть ли у существа Посмертие (своё или полученное)
function hasDr(m) { return !!(CARD[m.id].fx.dr || (m.dr && m.dr.length)); }

// Золотое существо (с версии 3 партии): его срабатывающие эффекты срабатывают ещё раз с теми же числами;
// в партиях до этого — числа {k} удваивались. GOLD_REP переключает пульт под текущую партию.
let GOLD_REP = true;
const goldRep = (G) => !G || !(G.v < 3);
// правила версии 3 (15.12.2026): 30 здоровья + броня, ограничение урона, золотые «ещё раз»
const rules3 = goldRep;
const fxCard = (c) => Object.keys(c.fx).length > 0;

// текст карты с учётом золота
function cardText(id, golden) {
  const c = CARD[id];
  if (golden && GOLD_REP && c.gtext3) return c.gtext3;
  if (golden && GOLD_REP && c.flat) return c.text; // повтор ничего не добавляет: золотое — только вдвое крепче
  if (golden && GOLD_REP && fxCard(c)) return (c.text || '').replace(/\{(\d+)\}/g, (_, k) => k) + ' <i>Золотое: срабатывает ещё раз.</i>';
  if (golden && c.gtext) return c.gtext;
  return (c.text || '').replace(/\{(\d+)\}/g, (_, k) => String(golden ? 2 * k : +k));
}

const HERO = {};
for (const h of HERO_LIST) HERO[h.id] = h;
