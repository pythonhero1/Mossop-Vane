// Talks to Shopify's Admin API: waits when asked to slow down, tries again after a dropped connection, and stops on anything it doesn't understand.
export function connect({ url, token, version = '2026-10' }) {
  const stats = { sent: 0, retried: 0, waited: 0 }, sleep = ms => new Promise(f => setTimeout(f, ms));
  async function ask(query, variables, { unsure } = {}) { // unsure: called after a lost reply, to find out whether the work was done
    for (let n = 0; ; n++) {
      stats.sent++; let r, j; try { r = await fetch(`${url}/admin/api/${version}/graphql.json`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-shopify-access-token': token }, body: JSON.stringify({ query, variables }) }); if (r.ok) j = await r.json(); } catch { r = null; }
      if (j && !j.errors) return j.data;
      if (j?.errors?.some(e => e.extensions?.code === 'THROTTLED')) { const c = j.extensions.cost; stats.waited++; await sleep(Math.max(50, (c.requestedQueryCost * 4 - c.throttleStatus.currentlyAvailable) / c.throttleStatus.restoreRate * 1000)); n--; continue; }
      if (j || (r && r.status < 500 && r.status !== 429)) throw new Error(`Shopify refused a request: ${j ? j.errors.map(e => e.message).join('; ') : r.status}`);
      if (n >= 6) throw new Error('Shopify stopped answering. Run the same command again to carry on from here.');
      stats.retried++; await sleep(60 * 2 ** n); if (unsure) { const done = await unsure(); if (done) return done; }
    }
  }
  async function* all(field, args, body) { let after = null; do { const d = await ask(`query($n: Int!, $after: String) { ${field}(first: $n, after: $after${args ? ', ' + args : ''}) { nodes { ${body} } pageInfo { hasNextPage endCursor } } }`, { n: 100, after }), c = d[field]; yield* c.nodes; after = c.pageInfo.hasNextPage ? c.pageInfo.endCursor : null; } while (after); }
  return { ask, stats, list: async (...a) => { const out = []; for await (const x of all(...a)) out.push(x); return out; } };
}
export const must = (result, what) => { const e = [...(result.userErrors || []), ...(result.orderCancelUserErrors || [])]; if (e.length) throw Object.assign(new Error(`${what}: ${e.map(x => x.message).join('; ')}`), { userErrors: e }); return result; };
