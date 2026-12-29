import { store } from './store.js';
import { authenticate, currentUser, logout } from './auth.js';
import { seedProducts } from './api.js';
import { normalize, cartTotal } from './model.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const say = (text) => { $('#status').textContent = text; };
const money = (n) => `$${n.toFixed(2)}`;
let products = [];
let cart = {};
let editing = null;

const key = (name) => `${name}:${currentUser()}`;
const persist = () => { store.set('products', products); store.set(key('cart'), cart); };
const commit = (message) => { persist(); render(); say(message); };

function button(label, name, run, disabled = false) {
  const b = el('button', { type: 'button', textContent: label, onclick: run, disabled });
  b.setAttribute('aria-label', `${label}: ${name}`);
  return b;
}

function card(p) {
  const item = el('li', {},
    el('h3', { textContent: p.title }),
    el('p', { textContent: `${money(p.price)} · ${p.category} · ${p.stock} in stock` }),
    el('p', { textContent: p.description }),
    button('Add to cart', p.title, () => { cart[p.id] = (cart[p.id] || 0) + 1; commit(`${p.title} added`); }, (cart[p.id] || 0) >= p.stock),
    button(p.favourite ? 'Unfavourite' : 'Favourite', p.title, () => { p.favourite = !p.favourite; commit('Favourites updated'); }),
    button('Edit', p.title, () => openEditor(p)),
    button('Delete', p.title, () => { products = products.filter((x) => x !== p); delete cart[p.id]; commit(`${p.title} deleted`); }));
  if (p.image) item.prepend(el('img', { src: p.image, alt: '', loading: 'lazy' }));
  return item;
}

function render() {
  const select = $('#category');
  const chosen = select.value;
  const categories = [...new Set(products.map((p) => p.category))];
  select.replaceChildren(el('option', { value: '', textContent: 'All' }), ...categories.map((c) => el('option', { value: c, textContent: c })));
  select.value = categories.includes(chosen) ? chosen : '';
  const q = $('#search').value.toLowerCase();
  const sort = $('#sort').value;
  const shown = products.filter((p) => p.title.toLowerCase().includes(q) && (!select.value || p.category === select.value) && (!$('#favs').checked || p.favourite));
  if (sort) shown.sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price));
  $('#grid').replaceChildren(...shown.map(card));

  const stats = { Products: products.length, Categories: categories.length, 'Low stock': products.filter((p) => p.stock < 5).length, 'Stock value': money(products.reduce((s, p) => s + p.price * p.stock, 0)) };
  $('#stats').replaceChildren(...Object.entries(stats).map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));

  const lines = products.filter((p) => cart[p.id]);
  $('#lines').replaceChildren(...lines.map((p) => el('li', {}, `${p.title} × ${cart[p.id]} `,
    button('Remove one', p.title, () => { cart[p.id] -= 1; if (!cart[p.id]) delete cart[p.id]; commit('Cart updated'); }))));
  $('#total').textContent = money(cartTotal(cart, products));
  $('#checkout').disabled = !lines.length;
  $('#cart').textContent = lines.reduce((s, p) => s + cart[p.id], 0);
  $('#orders').replaceChildren(...store.get(key('orders'), []).map((o) => el('li', { textContent: `${new Date(o.date).toLocaleString()} · ${o.items} items · ${money(o.total)}` })));
}

function openEditor(product) {
  editing = product;
  const form = $('#product-form');
  form.reset();
  $('#ai-status').textContent = '';
  if (product) for (const k of ['title', 'price', 'category', 'stock', 'description']) form.elements[k].value = product[k];
  $('#editor').showModal();
}

async function start() {
  const user = currentUser();
  $('#auth').hidden = Boolean(user);
  $('#app').hidden = $('#userbar').hidden = !user;
  if (!user) return;
  $('#who').textContent = user;
  cart = store.get(key('cart'), {});
  let saved = store.get('products', null);
  if (!saved) {
    say('Loading catalog…');
    const { items, offline } = await seedProducts();
    saved = items;
    say(offline ? 'Store server unreachable. Showing sample products.' : 'Catalog loaded');
  }
  products = saved.map(normalize).filter(Boolean);
  persist();
  render();
}

$('#auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    await authenticate(e.submitter?.value || 'login', form.elements.user.value, form.elements.pass.value);
    form.reset();
    say('Logged in');
    await start();
  } catch (error) { say(error.message); }
});
$('#product-form').addEventListener('submit', (e) => {
  const values = normalize({ ...editing, ...Object.fromEntries(new FormData(e.target)) });
  if (!values) return say('Enter a title and a valid price.');
  if (editing) Object.assign(editing, values);
  else products.unshift(values);
  if (cart[values.id] > values.stock) cart[values.id] = values.stock;
  if (!cart[values.id]) delete cart[values.id];
  commit('Product saved');
});
$('#checkout').addEventListener('click', () => {
  const lines = products.filter((p) => cart[p.id]);
  const order = { date: Date.now(), items: lines.reduce((s, p) => s + cart[p.id], 0), total: cartTotal(cart, products) };
  for (const p of lines) p.stock = Math.max(0, p.stock - cart[p.id]);
  cart = {};
  store.set(key('orders'), [order, ...store.get(key('orders'), [])].slice(0, 10));
  commit('Demo order placed. No payment was taken.');
});
$('#export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(products, null, 2)], { type: 'application/json' }));
  el('a', { href: url, download: 'products.json' }).click();
  URL.revokeObjectURL(url);
});
$('#import').addEventListener('change', async (e) => {
  try {
    const items = JSON.parse(await e.target.files[0].text()).map(normalize).filter(Boolean);
    const byId = new Map([...products, ...items].map((p) => [p.id, p]));
    products = [...byId.values()];
    commit(`Imported ${items.length} products`);
  } catch { say('That file is not a product list.'); }
  e.target.value = '';
});
$('#ai').addEventListener('click', async () => {
  const form = $('#product-form');
  const title = form.elements.title.value.trim();
  const out = $('#ai-status');
  if (!title) { out.textContent = 'Enter a title first.'; return; }
  out.textContent = 'Writing…';
  try {
    const res = await fetch('/api/describe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title, category: form.elements.category.value }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    form.elements.description.value = data.description.slice(0, 500);
    out.textContent = 'Check the text before saving.';
  } catch { out.textContent = 'AI is not available right now.'; }
});
const root = document.documentElement;
root.style.colorScheme = store.get('theme', '');
$('#theme').addEventListener('click', () => {
  const dark = (root.style.colorScheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  root.style.colorScheme = dark ? 'light' : 'dark';
  store.set('theme', root.style.colorScheme);
});
$('#logout').addEventListener('click', () => { logout(); say('Logged out'); start(); });
$('#new').addEventListener('click', () => openEditor(null));
$('#cancel').addEventListener('click', () => $('#editor').close());
for (const id of ['#search', '#category', '#sort', '#favs']) $(id).addEventListener('input', render);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
start();
