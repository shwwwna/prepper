// Draws the app icons from public/favicon.svg and the link preview from the real app.
// Run with `npm run images`, then commit public/.
import { mkdir, readFile } from 'node:fs/promises';
import { serve, browser } from '../test/serve.mjs';

const site = await serve();
const b = await browser();
const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const out = (f) => new URL(`../public/${f}`, import.meta.url).pathname;
await mkdir(out('icons'), { recursive: true });
for (const [file, size, art] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, 0.8], ['apple-touch-icon', 180, 0.92]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  const square = file.startsWith('icon-1') || file === 'icon-512';
  await p.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:${square ? 'transparent' : '#c3ddd0'}">${svg.replace('<svg ', `<svg width="${size * art}" height="${size * art}" style="display:block" `)}`);
  await p.screenshot({ path: out(`icons/${file}.png`), omitBackground: true });
  await p.close();
}

const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, timezoneId: 'Asia/Manila', reducedMotion: 'reduce' });
const p = await ctx.newPage();
await p.addInitScript(() => localStorage.setItem('prepper-v1', JSON.stringify({ v: 1, started: true, home: { adults: 2, children: 2, babies: 0, dogs: 0, cats: 0 }, days: 7, have: { water: 112, rice: 9, sardines: 28, meat: 28, noodles: 28, crackers: 56, milk: 3 } })));
await p.goto(site.url);
await p.addStyleTag({ content: `
  .work, .foot, .parts, #theme, .skip, .toast { display: none !important; }
  .page { display: block !important; max-width: none !important; padding: 0 !important; }
  .top { padding: 0 !important; position: absolute; left: 64px; top: 40px; } .brand { font-size: 40px; }
  .leaf { position: absolute !important; left: 64px; right: 64px; top: 132px !important; height: 440px; margin: 0 !important; padding: 56px 48px 0 !important; }
  #ask { font-size: 34px; width: 430px; font-weight: 700; }
  .leaf__num { font-size: 250px !important; margin-top: 34px; } .leaf__until { display: none; }
  .cal { position: absolute; right: 48px; top: 66px; width: 540px; }
  .cal__head { font-size: 22px; } .cal__days span { font-size: 42px; padding: 17px 0; } .cal__days span::before { inset-block: 13px; }` });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: out('og.jpg'), type: 'jpeg', quality: 86 });
await b.close();
site.close();
