// usage: node render.js build | timeline | frames <from> <to> <out.mp4> | still <t> <out.png>
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const FPS = 30, dir = __dirname;

function build() {
  const html = fs.readFileSync(path.join(dir, 'video.src.html'), 'utf8')
    .replace('{{CSS}}', fs.readFileSync(path.join(dir, 'anims.css'), 'utf8'))
    .replace('{{LOU}}', fs.readFileSync(path.join(dir, 'lou-defs.svg.txt'), 'utf8'));
  fs.writeFileSync(path.join(dir, 'video.html'), html);
}

async function open() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', e => console.error('PAGE ERROR', e.message));
  await page.goto('file://' + path.join(dir, 'video.html'));
  await page.evaluate(() => document.fonts.ready);
  return { browser, page };
}

(async () => {
  const [mode, a, b, out] = process.argv.slice(2);
  build();
  const { browser, page } = await open();
  if (mode === 'timeline') {
    const tl = await page.evaluate(() => ({ total: TOTAL, scenes: TIMELINE }));
    fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(tl, null, 1));
    console.log('total', tl.total.toFixed(2), 's,', Math.ceil(tl.total * FPS), 'frames');
  } else if (mode === 'still') {
    await page.evaluate(t => renderAt(t), +a);
    await page.screenshot({ path: b });
  } else if (mode === 'frames') {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = +a; f < +b; f++) {
      await page.evaluate(t => renderAt(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 150 === 0) console.log(out, 'frame', f);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log(out, 'done');
  }
  await browser.close();
})();
