// Builds the downloadable CV (public/cv/Aaftab-Ahmad-Khan-CV.pdf) from cv/resume.html
// with headless Edge or Chrome. Run `npm run cv` after editing the CV, then commit the PDF.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browsers = [
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const browser = browsers.find((b) => existsSync(b));
if (!browser) {
  console.error('build-cv: no Edge/Chrome found; set CHROME_PATH');
  process.exit(1);
}

const source = pathToFileURL(resolve('cv/resume.html')).href;
const out = resolve('public/cv/Aaftab-Ahmad-Khan-CV.pdf');
mkdirSync(resolve('public/cv'), { recursive: true });

execFileSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  '--virtual-time-budget=2000',
  `--print-to-pdf=${out}`,
  source,
]);
console.log(`build-cv: wrote ${out}`);
