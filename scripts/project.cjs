const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

process.chdir(path.resolve(__dirname, '..'));

function run(executable, args, options = {}) {
  const result = spawnSync(executable, args, { stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${executable} ${args[0]} failed (${result.signal || result.status}).`);
  }
  return result.stdout;
}

function gitOutput(...args) {
  return run('git', args, { stdio: ['inherit', 'pipe', 'inherit'], encoding: 'utf8' }).trim();
}

function dev() {
  if (process.platform === 'win32') {
    run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', './dev.ps1']);
  } else {
    run('bash', ['dev.sh']);
  }
}

function updateCacheKeys() {
  for (const page of ['index.html', 'capture.html']) {
    const html = fs.readFileSync(page, 'utf8');
    const updated = html.replace(
      /((?:src|href)=")([^"?]+\.(?:js|css))(?:\?[^" ]*)?"/g,
      (match, prefix, asset) => {
        if (/^(?:[a-z]+:|\/\/)/i.test(asset) || asset === 'tracks.local.js') return match;
        const source = fs.readFileSync(asset, 'utf8').replace(/\r\n/g, '\n');
        const hash = createHash('sha256').update(source).digest('hex').slice(0, 12);
        return `${prefix}${asset}?v=${hash}"`;
      }
    );
    if (updated !== html) fs.writeFileSync(page, updated);
  }
}

function build() {
  dev();
  run(process.execPath, ['scripts/render-previews.cjs']);
  updateCacheKeys();
}

function test() {
  const tests = fs.readdirSync('tests')
    .filter(file => /\.test\.[cm]?js$/.test(file))
    .map(file => path.join('tests', file));
  if (!tests.length) throw new Error('No automated tests found.');
  run(process.execPath, ['--test', ...tests]);
}

function commit(message, allowEmpty = false) {
  if (!message?.trim()) throw new Error('Usage: make commit MSG="Your commit message"');
  run('git', ['add', '--all']);
  if (allowEmpty && !gitOutput('diff', '--cached', '--name-only')) return;
  run('git', ['commit', '-m', message]);
}

function checkMain() {
  if (gitOutput('branch', '--show-current') !== 'main') {
    throw new Error('Run deploy from the main branch.');
  }
}

function deploy() {
  checkMain();
  if (gitOutput('status', '--porcelain')) {
    throw new Error('Commit your changes before deploying.');
  }
  test();
  run('git', ['push', 'origin', 'main']);
  console.log('GitHub Pages: https://github.com/gabrsar/putsputs/actions');
}

try {
  switch (process.argv[2]) {
    case 'build': build(); break;
    case 'test': test(); break;
    case 'dev': dev(); break;
    case 'commit': commit(process.env.PUTSPUTS_COMMIT_MESSAGE); break;
    case 'deploy': deploy(); break;
    case 'publish':
      checkMain();
      build();
      commit(process.env.PUTSPUTS_COMMIT_MESSAGE, true);
      deploy();
      break;
    default: throw new Error('Use make build, test, dev, commit or deploy.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
