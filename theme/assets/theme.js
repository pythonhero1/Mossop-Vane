// Mossop & Vane. Small behaviours only; every page works as plain links and forms without this file.
const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const scent = { cobalt: 'fig', tomato: 'tomato-leaf', butter: 'lemon' }; // the candle is sold by scent, and each scent has a jar in one of the shop’s colours

// ---- see the shop in one colour
function tint(to, save) {
  const only = $$('[data-filters] input[name$="option.colour"]:checked'), look = only.length === 1 ? slug(only[0].value) : to; // a colour filter wins over the shop's colour
  root.dataset.tint = to; if (save) try { localStorage.setItem('tint', to); } catch { /* private browsing */ }
  for (const b of $$('[data-tint-to]')) b.setAttribute('aria-pressed', b.dataset.tintTo === to);
  for (const card of $$('.card')) {
    const pics = $$('img[data-look]', card); if (pics.length < 2) continue; const pick = pics.find(i => [look, scent[look]].includes(slug(i.dataset.look))) || pics[0];
    for (const i of pics) i.style.display = i === pick ? 'block' : 'none';
    const a = $('a', card), url = new URL(a.href); pick === pics[0] ? url.searchParams.delete('variant') : pick.dataset.variant && url.searchParams.set('variant', pick.dataset.variant); a.href = url;
  }
  const rail = $('.rail'); if (rail && save) rail.scrollTo({ left: 0, behavior: 'smooth' });
}

// ---- dialogs: menu, search and bag
const wide = matchMedia('(min-width: 821px)');
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tint-to]'); if (t) return tint(t.dataset.tintTo, true);
  const o = e.target.closest('[data-open]'); if (o) { const d = document.getElementById(o.dataset.open); if (d?.showModal) { e.preventDefault(); d.showModal(); o.setAttribute('aria-expanded', 'true'); d.addEventListener('close', () => o.setAttribute('aria-expanded', 'false'), { once: true }); } return; }
  if (e.target.closest('[data-close]') || e.target.tagName === 'DIALOG') return e.target.closest('dialog')?.close();
  for (const d of $$('.filter[open]')) if (!d.contains(e.target)) d.open = false;
});

// ---- the bag
const base = window.Shopify?.routes?.root || '/', part = async html => new DOMParser().parseFromString(html, 'text/html');
async function drawBag(sections, count) {
  const doc = await part(Object.values(sections)[0]), fresh = $('[data-bag]', doc), at = document.activeElement?.closest('[data-line]')?.dataset.line, had = document.activeElement?.dataset?.qty;
  for (const b of $$('[data-bag]')) { b.replaceChildren(...[...fresh.cloneNode(true).childNodes]); if (b.hasAttribute('data-bag-page')) $('.bag-top', b)?.remove(); }
  for (const n of $$('[data-bag-count]')) { n.textContent = count; n.hidden = !count; n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }
  if (at) ($(`[data-line="${CSS.escape(at)}"] [data-qty]:nth-of-type(${had > 1 ? 2 : 1})`) || $('.drawer[open] .shut'))?.focus();
}
const bagSection = () => $('#bag').dataset.section;
const send = async (path, body) => { const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ ...body, sections: bagSection(), sections_url: location.pathname }) }), j = await r.json(); if (!r.ok) throw new Error(j.description || j.message); return j; };
const oops = m => { for (const p of $$('[data-bag-error]')) p.textContent = m; };
async function change(line, quantity) { line.classList.add('busy'); try { const j = await send('cart/change.js', { id: line.dataset.line, quantity }); await drawBag(j.sections, j.item_count); } catch (e) { line.classList.remove('busy'); oops(e.message); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-qty]'); if (b) { e.preventDefault(); change(b.closest('[data-line]'), +b.dataset.qty); } });
document.addEventListener('change', e => { if (e.target.name === 'updates[]') change(e.target.closest('[data-line]'), Math.max(0, +e.target.value || 0)); });

// The part of a 3D model called “Colour” takes the colour the customer has picked.
function paint(m) { const c = $('.swatches :checked', m?.closest('[data-stage]') || document), hex = c && getComputedStyle(root).getPropertyValue('--' + slug(c.value)).trim(); if (m?.loaded && hex && m.closest('[data-item]')) for (const x of m.model.materials) if (x.name.startsWith('Colour')) x.pbrMetallicRoughness.setBaseColorFactor(hex); }

// ---- product page
const item = $('[data-item]');
if (item) {
  const variants = JSON.parse($('[data-variants]', item).textContent), words = JSON.parse($('[data-words]', item).textContent), form = $('[data-buy]', item), add = $('[data-add]', item), stock = $('[data-stock]', item);
  const picked = () => $$('[data-option]', item).map(f => $('input:checked', f)?.value), find = o => variants.find(v => v.options.every((x, i) => x === o[i]));
  const show = first => {
    const o = picked(), v = o.length ? find(o) : variants[0]; for (const f of $$('[data-option]', item)) $('[data-picked]', f).textContent = $('input:checked', f).value;
    const pic = $$('[data-pic]', item), want = pic.find(p => o.some(x => slug(x) === p.dataset.pic)); if (want?.hidden) { const was = pic.find(p => !p.hidden); want.hidden = false; want.classList.add('come'); const done = () => { if (!want.hidden) was.hidden = true; want.classList.remove('come'); }; want.addEventListener('animationend', done, { once: true }); setTimeout(done, 900); }
    paint($('model-viewer', item));
    add.disabled = !v?.available; add.textContent = !v ? words.none : v.available ? words.add : words.sold; stock.textContent = !v?.available ? '' : v.left <= 0 ? words.back : v.left === 1 ? words.one : v.left <= 5 ? words.few.replace('#', v.left) : words.stock;
    if (!v) return; $('[data-id]', item).value = v.id; $('[data-price]', item).innerHTML = (v.was ? `<span class="price sale"><span class="sr">${words.now}</span> <b>${v.price}</b> <span class="sr">${words.was}</span> <s>${v.was}</s></span>` : `<span class="price">${v.price}</span>`) + `<small>${words.tax}</small>`;
    if (!first) { const u = new URL(location); u.searchParams.set('variant', v.id); history.replaceState(null, '', u); }
  };
  const asked = new URLSearchParams(location.search).get('variant'), v = variants.find(x => String(x.id) === asked); if (v) { $$('[data-option]', item).forEach((f, i) => { const r = $$('input', f).find(r => r.value === v.options[i]); if (r) r.checked = true; }); show(true); }
  item.addEventListener('change', e => { if (e.target.closest('[data-option]')) show(); });
  item.addEventListener('click', e => { const s = e.target.closest('[data-step]'); if (s) { const q = $('#qty'); q.value = Math.max(1, +q.value + +s.dataset.step); } });
  form.addEventListener('submit', async e => { e.preventDefault(); add.setAttribute('aria-busy', 'true'); try { const j = await send('cart/add.js', { id: +$('[data-id]', item).value, quantity: +$('#qty').value || 1 }), c = await (await fetch(base + 'cart.js')).json(); await drawBag(j.sections, c.item_count); oops(''); const d = $('#bag'); if (!d.open) d.showModal(); } catch (err) { stock.textContent = err.message; } add.removeAttribute('aria-busy'); });
}
const goes = $('[data-goes]'); if (goes) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); fetch(goes.dataset.goes).then(r => r.text()).then(part).then(d => { const n = $('[data-goes]', d); if (n?.children.length) { goes.replaceChildren(...n.childNodes); tint(root.dataset.tint); } }).catch(() => {}); } }, { rootMargin: '500px' }).observe(goes);

// ---- turn it round in 3D. Nothing is downloaded until somebody asks.
document.addEventListener('click', e => {
  const b = e.target.closest('[data-turn]'); if (!b) return; const stage = b.closest('[data-stage]'), box = $('[data-stage-pic]', stage), had = $('model-viewer', box), help = $('[data-turn-help]', box), label = $('span', b); b.dataset.go ||= label.textContent;
  if (had) { had.remove(); box.classList.remove('turned'); help.hidden = true; label.textContent = b.dataset.go; return; }
  window.Shopify?.loadFeatures?.([{ name: 'model-viewer-ui', version: '1.0', onLoad: () => {} }]); const m = $('[data-model]', box).content.cloneNode(true).firstElementChild; for (const [k, v] of Object.entries({ 'camera-controls': '', 'auto-rotate': '', 'rotation-per-second': '24deg', 'shadow-intensity': '1', 'shadow-softness': '.8', exposure: '.9', 'touch-action': 'pan-y', 'interaction-prompt': 'none', 'camera-orbit': '-28deg 74deg auto' })) m.setAttribute(k, v); m.addEventListener('load', () => paint(m)); box.classList.add('turned'); box.append(m); help.hidden = false; label.textContent = b.dataset.back;
});

// ---- filters and sorting, without reloading the page
async function results(url, push = true) { const box = $('[data-results]'); box.classList.add('busy'); const open = $$('.filter', box).findIndex(d => d.open), name = document.activeElement?.name, value = document.activeElement?.value; const d = await part(await (await fetch(url)).text()), n = $('[data-results]', d); if (!n) return location.assign(url); box.replaceChildren(...n.childNodes); box.classList.remove('busy'); if (push) history.pushState(null, '', url); const f = $$('.filter', box)[open]; if (f && wide.matches) f.open = true; if (name) $$(`[name="${CSS.escape(name)}"]`, box).find(i => i.type !== 'checkbox' || i.value === value)?.focus(); tint(root.dataset.tint); }
const ask = form => { const q = new URLSearchParams(); for (const [k, v] of new FormData(form)) if (v !== '') q.append(k, v); if (q.get('sort_by') === $('select', form).options[0].value) q.delete('sort_by'); return location.pathname + (q.size ? '?' + q : ''); };
document.addEventListener('change', e => { const f = e.target.closest('[data-filters]'); if (f) results(ask(f)); }); document.addEventListener('submit', e => { if (e.target.matches('[data-filters]')) { e.preventDefault(); results(ask(e.target)); } });
document.addEventListener('click', e => { const a = e.target.closest('.chips a, .none a'); if (a) { e.preventDefault(); results(a.getAttribute('href')); } }); if ($('[data-filters]')) addEventListener('popstate', () => results(location.href, false));

// ---- search as you type
const box = $('[data-suggest]'); if (box) { const out = $('[data-suggest-out]'), start = out.innerHTML; let timer, last = 0; box.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(async () => { const q = box.value.trim(), n = ++last; if (q.length < 2) return out.innerHTML = start; const d = await part(await (await fetch(`${box.dataset.suggest}?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=6&section_id=predictive-search`)).text()); if (n === last) { out.replaceChildren(...($('.shopify-section', d) || d.body).childNodes); tint(root.dataset.tint); } }, 160); }); }

// ---- the room
const room = $('[data-room]');
if (room) {
  const view = $('[data-room-view]', room), night = $('.night', room), get = () => { if (night.dataset.src) { night.srcset = night.dataset.srcset; night.src = night.dataset.src; delete night.dataset.src; } }; view.scrollLeft = (view.scrollWidth - view.clientWidth) * .52;
  const sw = $('[data-lamps]', room); for (const ev of ['pointerenter', 'focus', 'touchstart']) sw.addEventListener(ev, get, { passive: true }); sw.addEventListener('click', async () => { const on = sw.getAttribute('aria-checked') !== 'true'; get(); sw.setAttribute('aria-checked', on); await night.decode().catch(() => {}); on ? root.dataset.lamps = 'on' : delete root.dataset.lamps; });
  room.addEventListener('click', e => { const b = e.target.closest('.spot button'); for (const x of $$('.spot button', room)) x.setAttribute('aria-expanded', x === b && x.getAttribute('aria-expanded') !== 'true'); }); room.addEventListener('keydown', e => { if (e.key === 'Escape') for (const x of $$('.spot button', room)) x.setAttribute('aria-expanded', 'false'); });
  const head = $('[data-head]'); new IntersectionObserver(([x]) => head.classList.toggle('stuck', !x.isIntersecting)).observe($('.room-words', room));
}
tint(root.dataset.tint);
