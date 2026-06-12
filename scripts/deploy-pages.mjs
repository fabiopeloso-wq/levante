// Deploy: dist/ als orphan-Commit auf den gh-pages-Branch pushen.
// Aufruf: npm run deploy (baut vorher via predeploy-Kette in package.json)

import { execSync } from 'node:child_process';
import { rmSync, existsSync } from 'node:fs';

const REMOTE = 'https://github.com/fabiopeloso-wq/levante.git';
const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });

if (!existsSync('dist/index.html')) {
  console.error('dist/ fehlt — zuerst npm run build');
  process.exit(1);
}

rmSync('dist/.git', { recursive: true, force: true });
run('git init -b gh-pages', 'dist');
run('git add -A', 'dist');
run('git commit -m "Deploy LEVANTE"', 'dist');
run(`git push -f ${REMOTE} gh-pages`, 'dist');
rmSync('dist/.git', { recursive: true, force: true });
console.log('Deployed → https://fabiopeloso-wq.github.io/levante/');
