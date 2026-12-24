// Checks product copy against the supplier's facts before a person reads it: node copy/check.mjs [drafts file]
// It can only catch what rules can catch. A person still approves every description, and copy/changes.json records what was changed and why.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, json = f => JSON.parse(readFileSync(here + f)), cfg = json('../move/config.json'), goods = json('../catalog/products.json'), seen = json('seen.json'), handle = s => cfg.handles[s] || s;
const BANNED = ['best', 'perfect', 'proven', 'guaranteed', 'eco-friendly', 'eco friendly', 'sustainable', 'natural', 'handmade', 'hand-made', 'handcrafted', 'luxury', 'premium', 'non-toxic', 'unbreakable', 'waterproof', 'award', 'must-have', 'stunning', 'gorgeous', 'elevate', 'timeless', 'free'];
// Words that make a claim: the claim is only allowed if the supplier's facts say it.
const CLAIMS = { 'steel': 1, 'oak': 1, 'beech': 1, 'stoneware': 1, 'glass': 1, 'wool': 1, 'lambswool': 1, 'cotton': 1, 'feather': 1, 'silicone': 1, 'soy': 1, 'chrome': 1, 'ceramic': 1, 'enamelled': 1, 'dishwasher': 1, 'microwave': 1, 'oven': 1, 'induction': 1, 'watertight': 1, 'yorkshire': 1, 'cooler': 1, 'heatproof': 1, 'packaging': 1, 'fridge': 1, 'turned': 1, 'sideways': 1, 'on its side': 1, 'airtight': 1, 'dimmable': 1, 'outdoor': 1, 'garden': 1, 'picnic': 1, 'bath': 1, 'usb-c': 1, 'assembled': 1, 'included': 1, 'whistles': 1, 'electrician': 1, 'keeps it flat': 1, 'puts the flame out': 1 };
const words = s => s.toLowerCase(), nums = s => [...s.matchAll(/\d+(?:\.\d+)?/g)].map(m => m[0]);
export function check(text, g) {
  const facts = words([g.title, ...Object.entries(g.facts).flat(), ...Object.values(g.scents || {}), ...(g.supplier || [])].join('. ')), look = words(seen[handle(g.slug)] || ''), t = words(text), n = text.split(/\s+/).length, out = [];
  if (n < 40 || n > 70) out.push(`${n} words; the limit is 40 to 70`);
  for (const b of BANNED) if (new RegExp(`\\b${b}\\b`).test(t)) out.push(`uses “${b}”`);
  for (const x of nums(text)) if (!nums(facts).includes(x)) out.push(`the number ${x} is not in the facts`);
  for (const c of Object.keys(CLAIMS)) if (new RegExp(`\\b${c}\\b`).test(t) && !facts.includes(c.replace(/s$/, '')) && !look.includes(c)) out.push(`says “${c}”, which the facts don’t`);
  if (/!/.test(text)) out.push('shouts'); return out;
}
export const run = drafts => { const r = goods.map(g => ({ handle: handle(g.slug), title: g.title, text: drafts[handle(g.slug)], problems: drafts[handle(g.slug)] ? check(drafts[handle(g.slug)], g) : ['missing'] })); const open = {}; for (const x of r) { const k = x.text?.split(' ').slice(0, 3).join(' '); if (open[k]) x.problems.push('opens like ' + open[k]); open[k] = x.title; } return r; };
if (process.argv[1] === new URL(import.meta.url).pathname) { const f = process.argv[2] || 'approved.json', r = run(json(f)), ok = r.filter(x => !x.problems.length).length; for (const x of r.filter(x => x.problems.length)) console.log(`${x.title}\n   ${x.problems.join('\n   ')}`); console.log(`${ok} of ${r.length} pass in ${f}`); if (process.argv[3]) writeFileSync(here + process.argv[3], JSON.stringify(r.map(({ handle, problems }) => ({ handle, problems })), null, 1)); process.exitCode = ok === r.length ? 0 : 1; }
