// Рисует значки приложения из одного SVG: icon-512.png, icon-192.png, apple-touch-icon.png
// и icon-maskable-512.png (рисунок в «безопасной зоне» — Android обрезает такой значок кругом).
// Запуск: node tools/icons.js   (нужен Playwright). Значки лежат в репозитории; перерисовывать — только если меняется рисунок.
// Рисунок: ночное небо, золотой храм (тот же, что на главном экране игры), четыре звезды — четыре мифологии.
const { chromium } = require('playwright');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const svg = (scale) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#26305A"/><stop offset=".7" stop-color="#141A2C"/><stop offset="1" stop-color="#0C1020"/></radialGradient>
    <linearGradient id="au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4D58A"/><stop offset="1" stop-color="#C9973C"/></linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <g fill="#F4D58A" opacity=".85"><circle cx="104" cy="112" r="7"/><circle cx="408" cy="112" r="7"/><circle cx="72" cy="214" r="5"/><circle cx="440" cy="214" r="5"/></g>
    <g transform="translate(256 268) scale(7.4) translate(-24 -24)" fill="none" stroke="url(#au)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 17L24 6l19 11z" fill="#C9973C" fill-opacity=".35"/>
      <path d="M7 17h34M10 21v15M17 21v15M24 21v15M31 21v15M38 21v15M6 39h36M4 43h40"/>
    </g>
  </g>
</svg>`;

(async () => {
  const browser = await chromium.launch();
  for (const [name, size, scale] of [['icon-512.png', 512, 1], ['icon-192.png', 192, 1], ['apple-touch-icon.png', 180, 1], ['icon-maskable-512.png', 512, 0.78]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(scale)}`);
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(ROOT, name), clip: { x: 0, y: 0, width: size, height: size } });
    await page.close();
    console.log('  ✓ ' + name);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
