// Лист рисунков: карточки (знак-«наклейка» на цвете фракции), знаки фракций, портреты героев, сцены — одной картинкой.
// node tools/sheet.js gr eg            — существа и заклинания этих фракций → .work/sheet-gr-eg.png
// node tools/sheet.js gr_hoplite sp_coin — отдельные карты
// node tools/sheet.js signs | heroes | scenes | all
// --out=путь.png — куда сохранить; --big — крупнее (для разбора мелочей)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v === undefined ? true : v]; }));

// код рисунков игры (src/js до 45-ui) — в vm, без браузера
const dir = path.join(ROOT, 'src/js');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f < '45').sort();
const ctx = vm.createContext({ console });
vm.runInContext(files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n')
  + '\n;globalThis.__X = { CARD, TRIBES, TRIBE_IDS, HERO, GLYPH, SCENE, artURL, heroArt, sceneURL, glyph, SHORT_NAME };', ctx);
const X = ctx.__X;
const css = fs.readFileSync(path.join(ROOT, 'src/style.css'), 'utf8');
const col = {};
for (const m of css.matchAll(/--(\w\w)(2?): (#[0-9A-Fa-f]{6})/g)) if (!col[m[1] + m[2]]) col[m[1] + m[2]] = m[3];

const S = opt.big ? 2 : 1;
const tile = (c) => {
  const t = c.spell ? 'sp' : c.tribe;
  const nm = X.SHORT_NAME[c.id] || c.name;
  return `<div class="t" style="background:linear-gradient(${col[t]},${col[t + '2']})"><img src="${X.artURL(c.id)}"><b>${nm}</b>`
    + `<i>${c.tier}${c.token ? '·ж' : ''}${c.spell ? '·з' : ''}</i>${c.tr ? `<span class="tr" style="background:${col[c.tr]}">${X.glyph('t_' + c.tr)}</span>` : ''}<small>${c.id}</small></div>`;
};
let body = '';
const want = args.length ? args : ['all'];
const all = want.includes('all');
const groups = all ? X.TRIBE_IDS.concat(['ne', 'sp']) : want.filter((a) => /^[a-z]{2}$/.test(a));
for (const g of groups) {
  const cards = Object.values(X.CARD).filter((c) => (g === 'sp' ? c.spell && !c.tr : (c.tribe === g && !c.spell) || c.tr === g)).sort((a, b) => (a.spell - b.spell) || (a.tier - b.tier));
  body += `<h2>${g} · ${X.TRIBES[g] ? X.TRIBES[g].name : 'заклинания'} (${cards.length})</h2><div class="row">${cards.map(tile).join('')}</div>`;
}
const ids = want.filter((a) => X.CARD[a]);
if (ids.length) body += `<div class="row">${ids.map((i) => tile(X.CARD[i])).join('')}</div>`;
if (all || want.includes('signs')) {
  body += `<h2>Знаки фракций</h2><div class="row">${X.TRIBE_IDS.concat(['ne']).map((t) => `<div class="sg" style="background:${col[t]}">${X.glyph('t_' + t)}<b>${X.TRIBES[t].name}</b></div>`).join('')}`
    + `<div class="sg" style="background:#2A2F45">${X.glyph('logo')}<b>logo</b></div></div>`;
}
if (all || want.includes('heroes')) {
  body += `<h2>Герои</h2><div class="row">${Object.values(X.HERO).map((h) => `<div class="hp" style='background:${X.sceneURL(h.tribe)} center/cover'>${X.heroArt(h.id)}<b>${h.name}</b><small>${h.title}</small></div>`).join('')}</div>`;
}
if (all || want.includes('scenes')) {
  body += `<h2>Сцены</h2><div class="row">${Object.keys(X.SCENE).map((t) => `<div class="sc" style='background:${X.sceneURL(t)} center/cover'><b>${t}</b></div>`).join('')}</div>`;
}
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:12px;background:#EFE8DA;font:12px -apple-system,system-ui,sans-serif;color:#222;width:${1180 * S}px}
h2{font-size:${15 * S}px;margin:14px 0 6px}.row{display:flex;flex-wrap:wrap;gap:${8 * S}px}
.t{position:relative;width:${86 * S}px;height:${118 * S}px;border-radius:${10 * S}px;box-shadow:0 2px 5px rgba(0,0,0,.3);display:flex;flex-direction:column;align-items:center;color:#fff;overflow:hidden}
.t img{width:${74 * S}px;height:${74 * S}px;margin-top:${6 * S}px}.t b{font-size:${12 * S}px;text-shadow:0 1px 2px rgba(0,0,0,.5);margin-top:${2 * S}px}
.t i{position:absolute;left:${4 * S}px;top:${2 * S}px;font-style:normal;font-weight:700;font-size:${11 * S}px}.t small{font-size:${8 * S}px;opacity:.85;margin-top:auto;margin-bottom:${3 * S}px}
.t .tr{position:absolute;right:${3 * S}px;top:${3 * S}px;width:${18 * S}px;height:${18 * S}px;border-radius:50%;border:1px solid #fff}.t .tr svg{width:100%;height:100%}
.gl{fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.gl .f{fill:#fff;stroke:none}.gl .fo{fill:#fff;fill-opacity:.25}
.sg{width:${96 * S}px;height:${110 * S}px;border-radius:12px;display:flex;flex-direction:column;align-items:center;color:#fff;padding-top:8px}.sg svg{width:${70 * S}px;height:${70 * S}px}
.hp{width:${120 * S}px;height:${150 * S}px;border-radius:10px;display:flex;flex-direction:column;align-items:center;overflow:hidden;box-shadow:0 2px 5px rgba(0,0,0,.3)}
.hp svg{width:${110 * S}px;height:${110 * S}px}.hp b{background:#fffc;padding:0 4px;border-radius:4px}.hp small{background:#fffc;padding:0 4px;border-radius:4px;font-size:10px}
.hp .gl.hart{stroke:none}.gl .cg-o *{stroke:var(--ink);stroke-width:1.8;fill:none}.gl .cg-o .fo{fill:var(--c2);fill-opacity:1}.gl .cg-o .f{fill:var(--c3);stroke:var(--ink);stroke-width:1}
.sc{width:${240 * S}px;height:${192 * S}px;border-radius:10px}.sc b{background:#fffc;padding:2px 6px;border-radius:4px}
</style><body>${body}</body>`;
const out = opt.out || path.join(ROOT, '.work', 'sheet-' + want.join('-').slice(0, 40) + '.png');
fs.mkdirSync(path.dirname(out), { recursive: true });
const htmlPath = out.replace(/\.png$/, '.html');
fs.writeFileSync(htmlPath, html);
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200 * S, height: 800 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.resolve(htmlPath));
  await p.waitForTimeout(300);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  console.log(out);
})();
