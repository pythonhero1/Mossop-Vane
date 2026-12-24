// Bundles the flat for the theme: node flat/build.mjs
import { build } from 'esbuild'; await build({ entryPoints: [new URL('flat.src.js', import.meta.url).pathname], bundle: true, minify: true, format: 'esm', target: 'es2022', outfile: new URL('../theme/assets/flat-3d.js', import.meta.url).pathname, logLevel: 'warning' }); console.log('flat built');
