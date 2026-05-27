import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = 'http://localhost:4200/';
let browserOpened = false;

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
].filter(Boolean);

function openInChrome(targetUrl) {
  if (browserOpened) {
    return;
  }
  browserOpened = true;

  const chromePath = chromeCandidates.find((candidate) => existsSync(candidate));
  if (chromePath) {
    spawn(chromePath, [targetUrl], { detached: true, stdio: 'ignore' }).unref();
    return;
  }

  const platform = process.platform;
  if (platform === 'win32') {
    spawn('cmd', ['/c', 'start', 'chrome', targetUrl], { detached: true, stdio: 'ignore', shell: true }).unref();
  } else if (platform === 'darwin') {
    spawn('open', ['-a', 'Google Chrome', targetUrl], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [targetUrl], { detached: true, stdio: 'ignore' }).unref();
  }
}

function tryOpenBrowser(output) {
  if (browserOpened) {
    return;
  }
  if (/localhost:4200|Local:\s+http/i.test(output)) {
    setTimeout(() => openInChrome(url), 800);
  }
}

const ngServe = spawn('ng', ['serve'], {
  cwd: rootDir,
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: true,
  env: { ...process.env, BROWSER: 'none' },
});

ngServe.stdout.on('data', (chunk) => {
  const text = chunk.toString();
  process.stdout.write(text);
  tryOpenBrowser(text);
});

ngServe.stderr.on('data', (chunk) => {
  const text = chunk.toString();
  process.stderr.write(text);
  tryOpenBrowser(text);
});

ngServe.on('close', (code) => {
  process.exit(code ?? 0);
});

process.on('SIGINT', () => {
  ngServe.kill('SIGINT');
});

process.on('SIGTERM', () => {
  ngServe.kill('SIGTERM');
});
