import { build } from 'esbuild';
import { mkdirSync, copyFileSync } from 'fs';
mkdirSync('www', { recursive: true });
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: ['chrome90'], outfile: 'www/app.js' });
for (const f of ['index.html', 'manifest.webmanifest', 'icon.svg', 'sw.js']) copyFileSync(f, 'www/' + f);
console.log('built www/');
