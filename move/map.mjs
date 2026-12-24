// Turns what was read from WooCommerce into what Shopify needs, and writes down every decision. No network, no clock: the same input always gives the same plan.
const pence = v => Math.round(parseFloat(v || 0) * 100), money = p => (p / 100).toFixed(2), text = h => decode(h.replace(/\[[^\]]*\]/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const decode = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const tidy = h => h.replace(/<!--.*?-->/gs, '').replace(/\[[^\]]*\]/g, '').replace(/ style="[^"]*"/g, '').replace(/<p>(\s|&nbsp;)*<\/p>/g, '').trim();
export const phone = s => { const d = (s || '').replace(/[^\d+]/g, ''); return /^0\d{10}$/.test(d) ? '+44' + d.slice(1) : /^\+\d{10,15}$/.test(d) ? d : null; };
const bag = (p, currencyCode) => ({ shopMoney: { amount: money(p), currencyCode } });
export const key = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function plan(old, cfg, copy = {}) {
  const issues = [], note = (kind, what, did, ref) => issues.push({ kind, what, did, ref });
  const cat = Object.fromEntries(old.categories.map(c => [c.id, c])), top = c => { while (c.parent) c = cat[c.parent]; return c.slug; };
  const collections = Object.entries(cfg.collections).map(([handle, title]) => ({ handle, title }));
  const products = [], variantOf = {}, handleOf = {}, skus = new Map(), redirects = new Map(), to = (path, target) => redirects.set(path.replace(/\/$/, ''), target);

  for (const p of old.products) {
    const c = p.categories.map(x => cat[x.id]).sort((a, b) => (b.parent > 0) - (a.parent > 0))[0], home = c && cfg.collections[top(c)] ? '/collections/' + top(c) : '/collections/all';
    if (cfg.leave[p.slug]) { note('Left behind', `${p.name}: ${cfg.leave[p.slug][0]}`, `Not moved. Its address goes to ${cfg.leave[p.slug][1]}`, p.slug); to('/product/' + p.slug, cfg.leave[p.slug][1]); continue; }
    if (p.status !== 'publish') { note('Left behind', `${p.name} is ${p.status === 'draft' ? 'an unfinished draft' : 'hidden from customers'}`, 'Not moved. Its address goes to the nearest collection', p.slug); to('/product/' + (p.slug || p.id), home); continue; }
    const handle = cfg.handles[p.slug] || p.slug, facts = p.attributes.filter(a => !a.variation).map(a => [a.name, decode(a.options.join(', '))]), opts = p.attributes.filter(a => a.variation).map(a => /colour/i.test(a.name) ? { ...a, options: a.options.slice().sort((x, y) => (y === cfg.leads[handle]) - (x === cfg.leads[handle]) || cfg.colours.indexOf(x) - cfg.colours.indexOf(y)) } : a);
    if (cfg.handles[p.slug]) note('Tidied', `The address /product/${p.slug}/ no longer matched the product`, `Now /products/${handle}, with the old address redirected`, handle);
    let rows = p.type === 'variable' ? p.variationRows : [{ ...p, attributes: [] }];
    // WooCommerce lets one row stand for "any colour". Shopify needs a row for each, so the shared stock is divided.
    rows = rows.flatMap(v => {
      const missing = opts.find(o => !v.attributes.some(a => a.name === o.name)); if (!missing) return [v];
      const n = missing.options.length, q = v.stock_quantity || 0; note('Split', `${p.name} had one row for “any ${missing.name.toLowerCase()}”`, `Made ${n} variants and divided the stock of ${q}. Count these before launch`, handle);
      return missing.options.map((o, i) => ({ ...v, any: true, stock_quantity: Math.floor(q / n) + (i < q % n ? 1 : 0), sku: v.sku.replace(/ANY$/, '') + o.slice(0, 3).toUpperCase(), attributes: [...v.attributes, { name: missing.name, option: o }] }));
    });
    const variants = [];
    for (const v of rows) {
      const names = opts.map(o => { const a = v.attributes.find(a => a.name === o.name).option; return { optionName: o.name, name: o.options.find(x => key(x) === key(a)) || a }; }), label = names.map(n => n.name).join(', ');
      if (v.regular_price === '' || v.regular_price == null) { note('Needs the shop', `${p.name} in ${label} has no price, so nobody could buy it`, 'Left out until the shop sets a price', handle); continue; }
      let sku = v.sku; if (skus.has(sku)) { sku = `${sku}-${label.slice(0, 3).toUpperCase()}`; note('Fixed', `Two products shared the stock code ${v.sku}`, `${p.name} in ${label} is now ${sku}`, handle); } skus.set(sku, handle);
      let stock = v.stock_quantity ?? 0; if (stock < 0) { note('Needs the shop', `${p.name}${label && ' in ' + label} showed ${stock} in stock`, 'Set to 0. Count it before launch', handle); stock = 0; }
      const full = pence(v.regular_price), now = v.on_sale ? pence(v.sale_price) : full, pic = names.find(n => /colour|scent/i.test(n.optionName));
      variants.push({ optionValues: names.length ? names : [{ optionName: 'Title', name: 'Default Title' }], sku, price: money(now), ...(now < full ? { compareAtPrice: money(full) } : {}), taxable: true, inventoryPolicy: v.backorders === 'no' ? 'DENY' : 'CONTINUE', stock, look: pic?.name });
      (variantOf[v.id] ||= []).push({ sku, handle, label });
    }
    const place = v => opts.reduce((n, o) => n * 50 + o.options.indexOf(v.optionValues.find(x => x.optionName === o.name).name), 0); variants.sort((a, b) => place(a) - place(b));
    const leaf = c?.parent ? c.name : cfg.types[c?.slug]?.[p.slug] || cfg.collections[c?.slug], text1 = copy[handle];
    products.push({ handle, collection: top(c), oldId: p.id, input: { handle, title: p.name, descriptionHtml: text1 ? `<p>${text1}</p>` : tidy(p.description), vendor: cfg.vendor, productType: decode(leaf || ''), status: 'ACTIVE', tags: [], productOptions: opts.length ? opts.map((o, i) => ({ name: o.name, position: i + 1, values: o.options.filter(x => variants.some(v => v.optionValues.some(n => n.optionName === o.name && n.name === x))).map(name => ({ name })) })) : [{ name: 'Title', position: 1, values: [{ name: 'Default Title' }] }],
      metafields: [{ namespace: 'custom', key: 'facts', type: 'json', value: JSON.stringify(facts) }, ...facts.filter(([k]) => ['Material', 'Care'].includes(k)).map(([k, value]) => ({ namespace: 'custom', key: key(k), type: 'single_line_text_field', value }))], seo: { title: p.name, description: (text1 || text(p.description)).split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.') } }, variants });
    handleOf[p.id] = handle; to('/product/' + p.slug, '/products/' + handle);
  }

  for (const c of old.categories) { let path = '', x = c; while (x) { path = '/' + x.slug + path; x = cat[x.parent]; } const t = top(c), type = c.parent ? '?filter.p.product_type=' + encodeURIComponent(decode(c.name)).replaceAll('%20', '+') : ''; to('/product-category' + path, cfg.collections[t] ? '/collections/' + t + type : '/collections/all'); }
  const subs = old.categories.filter(c => c.parent).length; note('Tidied', `${old.categories.length} categories, some holding a single product`, `${collections.length} collections. The ${subs} smaller categories became product types that customers can filter by`, 'collections');

  // ---- people: accounts and guests, one record for each email address
  const people = new Map(); let guests = 0, merged = new Set(), badPhones = 0;
  const person = (email, b, account) => { const e = email.trim().toLowerCase(), had = people.get(e); if (!e) return; if (had) { if (!account && !had.account) had.seen++; if (email !== e) merged.add(e); return; } const ph = phone(b.phone); if (b.phone && !ph) badPhones++; if (!account) guests++; people.set(e, { account, seen: 1, input: { email: e, firstName: b.first_name, lastName: b.last_name, ...(ph ? { phone: ph } : {}), ...(b.phone && !ph ? { note: `Phone on the old store: ${b.phone}` } : {}), tags: [account ? 'had-account' : 'guest'], addresses: b.address_1 ? [{ firstName: b.first_name, lastName: b.last_name, address1: b.address_1, city: b.city, zip: b.postcode, countryCode: b.country }] : [] } }); };
  old.customers.forEach(c => person(c.email, { ...c.billing, first_name: c.first_name, last_name: c.last_name }, true)); old.orders.forEach(o => o.billing.email && o.status !== 'failed' && person(o.billing.email, o.billing, false));
  const taken = new Set(); for (const p of people.values()) if (p.input.phone) taken.has(p.input.phone) ? (p.input.note = `Phone on the old store: ${p.input.phone}`, delete p.input.phone) : taken.add(p.input.phone);
  if (merged.size) note('Fixed', `${merged.size} people had typed their email with capitals and without`, 'Joined into one customer each, with all their orders', 'customers');
  if (badPhones) note('Fixed', `${badPhones} phone boxes held words, such as “ask for Amara”`, 'Kept as a note, because Shopify only accepts real numbers', 'customers');
  if (guests) note('Checked', `${guests} people had ordered without an account`, 'Moved as customers too, so their order history is kept', 'customers');
  note('Checked', 'Passwords can’t be moved between platforms', 'Customers sign in with a code sent to their email, so nobody needs a new password', 'customers');

  // ---- orders
  const orders = []; let failed = 0, unknown = 0, penny = 0; const DEAD = ['failed', 'checkout-draft', 'trash'];
  for (const o of old.orders) {
    if (DEAD.includes(o.status)) { failed++; continue; }
    const cur = o.currency, paid = !!o.date_paid, shipping = pence(o.shipping_total) + pence(o.shipping_tax);
    const lineItems = o.line_items.map(l => { const colour = l.meta_data.find(m => /colour|scent/i.test(m.key))?.value, found = variantOf[l.variation_id || l.product_id] || [], v = found.length > 1 ? found.find(f => key(f.label) === key(colour || '')) : found[0], gross = pence(parseFloat(l.subtotal) + parseFloat(l.subtotal_tax)); if (!v) unknown++; return { title: l.parent_name || l.name, ...(v ? { ref: v, sku: v.sku, variantTitle: v.label || undefined } : { sku: l.sku || undefined }), quantity: l.quantity, priceSet: bag(Math.round(gross / l.quantity), cur), taxable: true, requiresShipping: true }; });
    const codes = o.coupon_lines.map(c => c.code.toUpperCase()),  said = Math.round((parseFloat(o.discount_total) + parseFloat(o.discount_tax)) * 100), a = x => ({ firstName: x.first_name, lastName: x.last_name, address1: x.address_1, city: x.city, zip: x.postcode, countryCode: x.country }), at = d => d ? d + 'Z' : undefined;
    // WooCommerce rounds a discount on every line, Shopify rounds it once. What the customer paid decides, so any odd penny goes in the discount.
    const total = pence(o.total), odd = lineItems.reduce((n, l) => n + Math.round(l.priceSet.shopMoney.amount * 100) * l.quantity, 0) + shipping - said - total, off = Math.max(0, said + odd); if (odd) penny++;
    orders.push({ id: o.id, penny: odd !== 0, gone: o.line_items.some(l => !(variantOf[l.variation_id || l.product_id] || []).length), cancelled: o.status === 'cancelled', email: o.billing.email.toLowerCase(), total, refunds: (o.refundRows || []).map(r => ({ id: r.id, amount: Math.abs(pence(r.amount)), note: r.reason, at: at(r.date_created_gmt), lines: r.line_items.filter(l => l.quantity).map(l => ({ index: o.line_items.findIndex(x => x.id === +(l.meta_data.find(m => m.key === '_refunded_item_id')?.value || 0)), quantity: Math.abs(l.quantity) })) })),
      input: { name: cfg.orderPrefix + o.number, sourceIdentifier: 'woo-' + o.id, sourceName: 'woocommerce', processedAt: at(o.date_created_gmt), currency: cur, email: o.billing.email.toLowerCase(), financialStatus: paid ? 'PAID' : 'PENDING', ...(o.status === 'completed' || o.date_completed_gmt ? { fulfillmentStatus: 'FULFILLED' } : {}), taxesIncluded: true, lineItems, ...(o.shipping_lines.length ? { shippingLines: [{ title: o.shipping_lines[0].method_title, priceSet: bag(shipping, cur) }] } : {}), ...(off ? { discountCode: { itemFixedDiscountCode: { code: codes.join('+') || 'DISCOUNT', amountSet: bag(off, cur) } } } : {}), taxLines: [{ title: 'VAT', rate: String(cfg.vat), priceSet: bag(pence(o.total_tax), cur) }], billingAddress: a(o.billing), shippingAddress: a(o.shipping), ...(o.customer_note ? { note: o.customer_note } : {}), tags: ['from-woocommerce'],
        ...(paid ? { transactions: [{ kind: 'SALE', status: 'SUCCESS', gateway: o.payment_method_title || 'manual', processedAt: at(o.date_paid_gmt), amountSet: bag(total, cur) }] } : {}) } });
  }
  if (failed) note('Left behind', `${failed} orders where the payment failed`, 'Not moved. No money was taken', 'orders');
  if (penny) note('Fixed', `${penny} discounted orders would have been a penny out, because the two platforms round differently`, 'The amount the customer paid decides, so every total matches', 'orders');
  if (unknown) note('Checked', `${unknown} order lines were for a product the shop has since deleted`, 'Kept on the order by name, so the totals still add up', 'orders');

  // ---- discounts
  const discounts = [], now = Date.parse(old.readAt);
  for (const c of old.coupons) {
    const code = c.code.toUpperCase(), min = pence(c.minimum_amount);
    if (c.date_expires_gmt && Date.parse(c.date_expires_gmt + 'Z') < now) { note('Left behind', `The code ${code} had expired`, 'Not moved', 'discounts'); continue; }
    if (c.email_restrictions.length) { note('Needs the shop', `The code ${code} only worked for ${c.email_restrictions.length} named email`, 'Left out. Set it up for a customer group in Shopify', 'discounts'); continue; }
    const base = { title: code, code, startsAt: c.date_created_gmt + 'Z', ...(c.date_expires_gmt ? { endsAt: c.date_expires_gmt + 'Z' } : {}), context: { all: 'ALL' }, appliesOncePerCustomer: c.usage_limit_per_user === 1, ...(c.usage_limit ? { usageLimit: c.usage_limit } : {}), ...(min ? { minimumRequirement: { subtotal: { greaterThanOrEqualToSubtotal: money(min) } } } : {}) };
    if (c.free_shipping) discounts.push({ code, kind: 'shipping', input: { ...base, destination: { all: true } } });
    else discounts.push({ code, kind: 'basic', collections: [...new Set(c.product_categories.map(id => top(cat[id])))], products: [...new Set(c.product_ids.flatMap(id => variantOf[id] || []).map(v => v.sku))], input: { ...base, customerGets: { value: c.discount_type === 'percent' ? { percentage: parseFloat(c.amount) / 100 } : { discountAmount: { amount: money(pence(c.amount)), appliesOnEachItem: c.discount_type === 'fixed_product' } } } } });
  }

  // ---- words, reviews and the rest of the addresses
  const pages = [], articles = [];
  for (const p of old.pages) { const t = cfg.pages[p.slug]; if (t === undefined) { if (p.status === 'publish') note('Needs the shop', `The page “${decode(p.title.raw)}” has no home in the new store`, 'Its address goes to the home page', p.slug); to('/' + p.slug, '/'); continue; } to('/' + p.slug, t.startsWith('/') ? t : '/pages/' + t); if (!t.startsWith('/')) pages.push({ title: decode(p.title.raw), handle: t, body: tidy(p.content.raw), isPublished: true, ...(cfg.templates[t] && { templateSuffix: cfg.templates[t] }) }); }
  for (const p of old.posts) { articles.push({ title: decode(p.title.raw), handle: p.slug, body: tidy(p.content.raw), publishDate: p.date_gmt + 'Z', isPublished: true, author: { name: cfg.blog.author } }); to('/blog/' + p.slug, `/blogs/${cfg.blog.handle}/${p.slug}`); }
  const reviews = old.reviews.filter(r => r.status === 'approved' && handleOf[r.product_id]).map(r => ({ handle: 'woo-' + r.id, product: handleOf[r.product_id], rating: r.rating, name: r.reviewer, body: text(r.review), date: r.date_created_gmt.slice(0, 10) })), waiting = old.reviews.length - reviews.length;
  if (waiting) note('Left behind', `${waiting} reviews had never been approved`, 'Not moved', 'reviews');
  for (const a of old.addresses) { const p = a.replace(/\/$/, ''); if (!p || redirects.has(p)) continue; if (/^\/(author|blog\/(category|tag|author))\//.test(p)) { to(p, '/blogs/' + cfg.blog.handle); continue; } note('Needs the shop', `${a} is in the old sitemap but matches nothing`, 'Goes to the home page', a); to(p, '/'); }
  return { collections, products, customers: [...people.values()], orders, discounts, pages, articles, reviews, redirects: [...redirects].map(([path, target]) => ({ path, target })).filter(r => r.path !== r.target), issues };
}
