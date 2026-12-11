// Builds the browser demo into dist-demo/ (see docs/DEMO.md).
//
//   node scripts/demo/build-web-demo.mjs
//
// 1. Exports the web build of the app into dist-demo/app. On the web the photo module is the
//    demo stand-in in src/features/demo, fed by the drawn photos in assets/demo.
// 2. Makes every path relative, so the demo works from any folder of any host.
// 3. Keeps the app from changing the page address, because the host page owns it. Screens still
//    navigate as normal inside the app.
// 4. Writes dist-demo/index.html: the app in a phone frame on wide screens, full screen on phones.

import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(root, 'dist-demo');
const app = join(out, 'app');

rmSync(out, { recursive: true, force: true });
const exported = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', app, '--clear'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (exported.status !== 0) process.exit(exported.status ?? 1);

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

// Asset addresses in the bundle start with "/assets/". Make them relative to the page.
let rewritten = 0;
for (const file of files(join(app, '_expo')).filter((path) => path.endsWith('.js'))) {
  const source = readFileSync(file, 'utf8');
  const changed = source.replaceAll('"/assets/', '"./assets/');
  if (changed.includes('"/_expo/') || changed.includes("'/assets/") || changed.includes('`/assets/')) {
    throw new Error(`${file} still has an absolute path. Look at how it loads files before publishing.`);
  }
  rewritten += source.split('"/assets/').length - 1;
  writeFileSync(file, changed);
}

// The host frame may refuse address changes, and a changed address would break relative paths.
// Expo Router keeps its own navigation state, so it only loses browser back and forward.
const historyShim = `<script>
(function () {
  var h = window.history, noop = function () {};
  try { h.pushState = noop; h.replaceState = noop; h.go = noop; h.back = noop; h.forward = noop; } catch (e) {}
})();
</script>`;

const indexPath = join(app, 'index.html');
let html = readFileSync(indexPath, 'utf8');
html = html
  .replaceAll('src="/_expo/', 'src="./_expo/')
  .replace('href="/favicon.ico"', 'href="./favicon.ico"')
  .replace('<head>', `<head>\n    ${historyShim}`)
  // Phones draw scrollbars only while scrolling. Hide the desktop ones so the frame looks like a phone.
  .replace('</style>', '  * { scrollbar-width: none; }\n      *::-webkit-scrollbar { display: none; }\n    </style>');
if (html.includes('"/_expo/')) throw new Error('index.html still loads a script by absolute path.');
writeFileSync(indexPath, html);
rmSync(join(app, 'metadata.json'), { force: true });

writeFileSync(
  join(out, 'index.html'),
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bin Bunny demo</title>
<meta name="claude:search" content="A clickable browser demo of Bin Bunny, an iPhone app that finds clutter in a photo library and clears it in packs. Tap through welcome, photo access, the scan, the junk report, a pack's review grid and the cleared screen, all on drawn sample photos. Shown inside a phone frame on wide screens and full screen on phones. Also called a prototype or app mock-up.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@700&family=Nunito:wght@400;700&display=swap">
<style>
/* VOICE: friendly product demo, few words.
   IDEA: the phone itself; the page is just a stand for it.
   PICTURE: the running app inside an Ink phone body.
   COLOUR and TYPE: Bin Bunny Cream, Ink and Carrot; Fredoka headings, Nunito text.
   LAYOUT: phone centred with short notes beside it on wide screens; the app alone, full screen, on phones. */
:root{color-scheme:light;--cream:#FFF6E9;--ink:#1B1F3B;--carrot:#FF7A1A;--slate:#5B6178}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;height:100%;background:var(--cream);color:var(--ink);font:16px/1.55 Nunito,system-ui,sans-serif}
.wrap{min-height:100%;display:flex;align-items:center;justify-content:center;gap:56px;padding:32px}
.notes{max-width:330px}
h1{font:700 44px/1.05 Fredoka,system-ui,sans-serif;margin:0 0 14px;text-wrap:balance}
.notes p{margin:0 0 12px;color:var(--slate)}
.notes ul{margin:0;padding-left:20px;color:var(--slate)}
.notes li{margin-bottom:6px}
.tag{display:inline-block;background:var(--carrot);color:var(--ink);font-weight:700;font-size:13px;border-radius:999px;padding:2px 12px;margin-bottom:14px}
.phone{flex:none;width:393px;height:min(852px,calc(100vh - 64px));border:10px solid var(--ink);border-radius:54px;overflow:hidden;background:var(--cream);box-shadow:0 24px 60px rgba(27,31,59,.22)}
iframe{display:block;width:100%;height:100%;border:0}
@media (max-width:760px){
  html,body{overflow:hidden}
  .wrap{display:block;height:100%;padding:0}
  .notes{display:none}
  .phone{width:100%;height:100%;border:0;border-radius:0;box-shadow:none}
}
</style>
</head>
<body>
<div class="wrap">
  <div class="notes">
    <span class="tag">Demo</span>
    <h1>Bin Bunny, clickable demo</h1>
    <p>The real app screens, running in a browser on 90 drawn sample photos. It never sees a real photo library.</p>
    <ul>
      <li>The scan is a nine-second timer, not on-phone recognition.</li>
      <li>The iOS prompts are look-alikes drawn by the demo.</li>
      <li>Deleting only hides photos on this page.</li>
    </ul>
  </div>
  <div class="phone"><iframe src="app/index.html" title="Bin Bunny demo app"></iframe></div>
</div>
</body>
</html>
`,
);

const all = files(out);
const bytes = all.reduce((sum, path) => sum + statSync(path).size, 0);
console.log(`Demo ready in dist-demo/: ${all.length} files, ${(bytes / 1e6).toFixed(2)} MB, ${rewritten} asset paths made relative.`);
