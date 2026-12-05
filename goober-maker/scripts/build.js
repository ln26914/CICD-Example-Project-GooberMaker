// No bundler needed: copy the static site into dist/.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

// TASK: start from an empty dist/ folder
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
// TASK: copy the page and its source files
cpSync('index.html', 'dist/index.html');
cpSync('src', 'dist/src', { recursive: true });
console.log('Built to dist/');
