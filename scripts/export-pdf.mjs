// Export the resume homepage to public/Claudiu_Nicola_Resume.pdf using headless Chrome.
// Run via `npm run pdf` (builds the site first). Set CHROME_PATH to override browser detection.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'public', 'Claudiu_Nicola_Resume.pdf');
const port = Number(process.env.PDF_PORT ?? 4329);
const url = `http://localhost:${port}/`;

const candidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const chrome = candidates.find((p) => existsSync(p));
if (!chrome) {
  console.error('No Chrome/Chromium found. Set CHROME_PATH to your browser binary.');
  process.exit(1);
}

if (!existsSync(path.join(root, 'dist', 'index.html'))) {
  console.error('dist/ is missing. Run `npm run build` first (or use `npm run pdf`).');
  process.exit(1);
}

const astroBin = path.join(root, 'node_modules', '.bin', 'astro');
const server = spawn(astroBin, ['preview', '--port', String(port)], {
  cwd: root,
  stdio: 'ignore',
});

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not start on ${url}`);
}

try {
  await waitForServer();
  execFileSync(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-pdf-header-footer',
      '--virtual-time-budget=5000', // let web fonts and the profile photo load
      `--print-to-pdf=${output}`,
      url,
    ],
    { stdio: 'ignore' },
  );
  const kb = Math.round(statSync(output).size / 1024);
  console.log(`PDF written to ${path.relative(root, output)} (${kb} KB)`);
} finally {
  server.kill();
}
