#!/usr/bin/env bash
# Runs Lighthouse (phone settings) on five pages, three times each, and keeps the middle result. test/lighthouse.sh <address> <lighthouse program>
set -euo pipefail
O=$(mktemp -d); export CHROME_PATH=${CHROME_PATH:-/opt/pw-browsers/chromium}; H=$(cd "$(dirname "$0")" && pwd)
for i in 1 2 3; do for p in / /collections/tableware /products/halden-table-lamp /blogs/journal/three-colours-one-room /case-study/; do "$2" "$1$p" --quiet --chrome-flags="--headless --no-sandbox" --output=json --output-path="$O/$(echo "$p" | tr / _)$i.json"; done; done
python3 - "$O" "$H/lighthouse.json" <<'P'
import glob, json, sys, statistics as s
N = {'/': 'Home', '/collections/tableware': 'Collection', '/products/halden-table-lamp': 'Product', '/blogs/journal/three-colours-one-room': 'Journal post', '/case-study/': 'Case study'}; g = {k: [] for k in N}
for f in glob.glob(sys.argv[1] + '/*.json'): r = json.load(open(f)); g['/' + r['requestedUrl'].split('/', 3)[3]].append(r)
out = []
for u, rs in g.items():
    K = ('performance', 'accessibility', 'best-practices', 'seo'); c = [round(s.median(100 * r['categories'][k]['score'] for r in rs)) for k in K]; a = lambda k: s.median(r['audits'][k]['numericValue'] for r in rs)
    out.append({'page': N[u], 'scores': c, 'main_content_s': round(a('largest-contentful-paint') / 1000, 1), 'shift': round(a('cumulative-layout-shift'), 3), 'kb': round(a('total-byte-weight') / 1024)}); print(out[-1])
    for i, k in enumerate(K):
        if c[i] < 100: print('   ', k, [x['id'] for x in rs[0]['categories'][k]['auditRefs'] if rs[0]['audits'][x['id']]['score'] is not None and rs[0]['audits'][x['id']]['score'] < .9 and x['weight']])
json.dump(out, open(sys.argv[2], 'w'), indent=1)
P
