// Лист рисунков: существа, заклинания и герои на сценах своих фракций и арены боя — одной картинкой.
// node tools/sheet.js no jp             — существа этих фракций → .work/sheet-no-jp.png
// node tools/sheet.js jp_boneking sp_coin    — отдельные карты
// node tools/sheet.js heroes | spells | guests | signs | arenas | all
// --w=86 — ширина рисунка; --out=путь.png — куда сохранить
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));

// код рисунков игры (src/js до 45-ui) — в vm, без браузера
const dir = path.join(ROOT, 'src/js');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '45').sort();
const ctx = vm.createContext({ console });
vm.runInContext(files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n')
  + '\n;globalThis.__X = { CARD, TRIBES, TRIBE_IDS, HERO, FIGS, HERO_FIG, figSVG, CSC_SKY, cscSVG, glyph, SHORT_NAME, cardIs, ARENAS, arenaSVG };', ctx);
const X = ctx.__X;
const W = +(opt.w || 130), uri = (s) => 'data:image/svg+xml,' + encodeURIComponent(s);
const cards = Object.values(X.CARD), want = args.length ? args : ['all'], all = want.includes('all');

const tile = (art, scene, name, note) => `<div class="t" style='background-image:url("${uri(X.cscSVG(X.CSC_SKY[scene] ? scene : 'ne'))}")'>`
  + `${art ? `<img src="${uri(art)}">` : '<i>нет рисунка</i>'}<b>${name}</b><small>${note}</small></div>`;
const cardTile = (c) => face(c, c.id) + (!c.spell && !c.boss && opt.beast !== '0' ? face(c, c.id + '_b') : '');
const face = (c, k) => tile(X.figSVG(k, 264), c.item ? 'it' : c.spell ? 'sp' : c.tribe, X.SHORT_NAME[c.id] || c.name,
  `${k} · ${c.tier}${c.token ? ' жетон' : ''}`);
let body = '';
const row = (title, html) => { body += `<h2>${title}</h2><div class="row">${html}</div>`; };
for (const g of all ? X.TRIBE_IDS.concat('ne') : want.filter((a) => X.TRIBES[a])) {
  const l = cards.filter((c) => !c.spell && c.tribe === g).sort((a, b) => a.tier - b.tier);
  row(`${g} · ${X.TRIBES[g].name} (${l.length})`, l.map(cardTile).join(''));
}
const ids = want.filter((a) => X.CARD[a]);
if (ids.length) row('Карты', ids.map((i) => cardTile(X.CARD[i])).join(''));
if (all || want.includes('spells')) row('Заклинания и вещи', cards.filter((c) => c.spell).map(cardTile).join(''));
if (all || want.includes('heroes')) row('Герои', Object.values(X.HERO).map((h) => tile(X.HERO_FIG[h.id] && X.figSVG(h.id, 264, 1), h.tribe, h.name, h.title)).join(''));
if (all || want.includes('guests')) row('Гости таверны', Object.keys(X.FIGS).filter((k) => k.startsWith('gs_')).map((k) => tile(X.figSVG(k, 264), 'ne', k, '')).join(''));
if (all || want.includes('signs')) row('Знаки фракций', X.TRIBE_IDS.concat('ne').map((t) => `<div class="sg">${X.glyph('t_' + t)}${X.TRIBES[t].name}</div>`).join(''));
if (all || want.includes('arenas')) row('Арены', X.ARENAS.map((a) => `<div><img src="${uri(X.arenaSVG(a.id, 393, 852))}" width="196"><br>${a.name}</div>`).join(''));

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:12px;background:#DDD6C8;font:12px -apple-system,system-ui,sans-serif;color:#222;width:1236px}
h2{font-size:15px;margin:14px 0 6px}.row{display:flex;flex-wrap:wrap;gap:6px}
.t{position:relative;width:${W}px;height:${W + 30}px;border-radius:10px;overflow:hidden;background-size:cover}
.t img{display:block;width:${W}px;height:${W}px}.t b,.t small{display:block;text-align:center;background:#000B;color:#fff;font-weight:400;height:15px;line-height:15px;overflow:hidden;white-space:nowrap}.t small{font-size:9px;opacity:.9}
.sg{width:96px;background:#4A3A2A;color:#fff;border-radius:10px;text-align:center;padding:8px 0}.sg svg{display:block;width:60px;height:60px;margin:0 auto 4px}
.gl{fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.gl .f{fill:#fff;stroke:none}.gl .fo{fill:#fff;fill-opacity:.25}
</style><body>${body}</body>`;
const out = opt.out || path.join(ROOT, '.work', 'sheet-' + want.join('-').slice(0, 40) + '.png');
fs.mkdirSync(path.dirname(out), { recursive: true });
const htmlPath = out.replace(/\.png$/, '.html');
fs.writeFileSync(htmlPath, html);
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1260, height: 800 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(htmlPath));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  console.log(out);
})();
