// Runs Shopify's own theme checker, with its recommended rules, over theme/.
import { check } from '@shopify/theme-check-node'; import { relative } from 'node:path';
const root = new URL('../theme', import.meta.url).pathname, found = await check(root, 'theme-check:recommended'), level = ['error', 'warning', 'info'];
for (const o of found) console.log(`${level[o.severity]}  ${relative(root, o.uri.replace('file://', ''))}:${o.start.line + 1}  ${o.check}  ${o.message.slice(0, 200)}`);
const n = s => found.filter(o => o.severity === s).length; console.log(`${n(0)} errors, ${n(1)} warnings, ${n(2)} notes`); process.exitCode = found.length ? 1 : 0;
