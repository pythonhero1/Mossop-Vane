// Reads everything the move needs from a WooCommerce store. It only ever reads.
export async function readStore({ url, user, password, since }) {
  const auth = 'Basic ' + Buffer.from(`${user}:${password}`).toString('base64');
  async function get(path, q = {}) {
    const u = new URL(url); u.searchParams.set('rest_route', path); for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
    for (let n = 0; ; n++) {
      const r = await fetch(u, { headers: { authorization: auth } }).catch(e => ({ ok: false, status: e.message }));
      if (r.ok) return { rows: await r.json(), pages: +r.headers.get('x-wp-totalpages') || 1 };
      if (n > 3 || (r.status >= 400 && r.status < 500 && r.status !== 429)) throw new Error(`${path}: ${r.status} ${r.text ? (await r.text()).slice(0, 200) : ''}`);
      await new Promise(f => setTimeout(f, 400 * 2 ** n));
    }
  }
  async function all(path, q = {}) {
    const first = await get(path, { per_page: 100, orderby: 'id', order: 'asc', ...q, page: 1 }), out = [first.rows];
    for (let p = 2; p <= first.pages; p += 3) out.push(...(await Promise.all([p, p + 1, p + 2].filter(x => x <= first.pages).map(page => get(path, { per_page: 100, orderby: 'id', order: 'asc', ...q, page })))).map(r => r.rows));
    return out.flat();
  }
  const orderQuery = since ? { modified_after: since, dates_are_gmt: 'true' } : {};
  const [products, categories, customers, orders, coupons, reviews, pages, posts] = await Promise.all([all('/wc/v3/products', { status: 'any' }), all('/wc/v3/products/categories'), all('/wc/v3/customers', { role: 'all' }), all('/wc/v3/orders', { status: 'any', ...orderQuery }), all('/wc/v3/coupons'), all('/wc/v3/products/reviews', { status: 'all' }), all('/wp/v2/pages', { context: 'edit' }), all('/wp/v2/posts', { context: 'edit' })]);
  for (const p of products.filter(p => p.type === 'variable')) p.variationRows = await all(`/wc/v3/products/${p.id}/variations`, { orderby: 'menu_order' });
  for (const o of orders.filter(o => o.refunds.length)) o.refundRows = (await get(`/wc/v3/orders/${o.id}/refunds`, { per_page: 100 })).rows;
  // Every address the old store tells search engines about, so none can be forgotten.
  const text = async u => (await fetch(u)).text(), locs = t => [...t.matchAll(/<loc>([^<]+)/g)].map(m => m[1].replaceAll('&amp;', '&'));
  const maps = locs(await text(url + '/wp-sitemap.xml')), addresses = [...new Set((await Promise.all(maps.map(async m => locs(await text(m))))).flat().map(u => new URL(u).pathname))];
  return { readAt: new Date().toISOString(), products, categories, customers: customers.filter(c => c.role === 'customer'), orders, coupons, reviews, pages, posts, addresses };
}
