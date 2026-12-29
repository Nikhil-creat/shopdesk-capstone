import { store } from './store.js';
import { authenticate, currentUser, logout } from './auth.js';
import { seedProducts } from './api.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const say = (text) => { $('#status').textContent = text; };
let products = [];
let cart = {};
let editing = null;

const persist = () => { store.set('products', products); store.set(`cart:${currentUser()}`, cart); };

function render() {
  const select = $('#category');
  const chosen = select.value;
  const categories = [...new Set(products.map((p) => p.category))];
  select.replaceChildren(el('option', { value: '', textContent: 'All' }), ...categories.map((c) => el('option', { value: c, textContent: c })));
  select.value = categories.includes(chosen) ? chosen : '';
  const q = $('#search').value.toLowerCase();
  const sort = $('#sort').value;
  const shown = products.filter((p) => p.title.toLowerCase().includes(q) && (!select.value || p.category === select.value));
  if (sort) shown.sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price));
  $('#grid').replaceChildren(...shown.map((p) => {
    const action = (label, run) => {
      const b = el('button', { type: 'button', textContent: label, onclick: run });
      b.setAttribute('aria-label', `${label}: ${p.title}`);
      return b;
    };
    const item = el('li', {}, el('h3', { textContent: p.title }), el('p', { textContent: `$${p.price.toFixed(2)} · ${p.category}` }),
      action('Add to cart', () => { cart[p.id] = (cart[p.id] || 0) + 1; persist(); render(); say(`${p.title} added to cart`); }),
      action('Edit', () => openEditor(p)),
      action('Delete', () => { products = products.filter((x) => x !== p); delete cart[p.id]; persist(); render(); say(`${p.title} deleted`); }));
    if (p.image) item.prepend(el('img', { src: p.image, alt: '', loading: 'lazy' }));
    return item;
  }));
  $('#cart').textContent = Object.values(cart).reduce((a, b) => a + b, 0);
}

function openEditor(product) {
  editing = product;
  const form = $('#product-form');
  form.reset();
  if (product) for (const key of ['title', 'price', 'category']) form.elements[key].value = product[key];
  $('#editor').showModal();
}

async function start() {
  const user = currentUser();
  $('#auth').hidden = Boolean(user);
  $('#app').hidden = $('#userbar').hidden = !user;
  if (!user) return;
  $('#who').textContent = user;
  cart = store.get(`cart:${user}`, {});
  products = store.get('products', null);
  if (!products) {
    say('Loading catalog…');
    const { items, offline } = await seedProducts();
    products = items;
    if (!offline) persist();
    say(offline ? 'Store server unreachable. Showing sample products.' : 'Catalog loaded');
  }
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
  const data = Object.fromEntries(new FormData(e.target));
  const values = { title: data.title.trim(), price: Number(data.price), category: data.category.trim() };
  if (editing) Object.assign(editing, values);
  else products.unshift({ id: crypto.randomUUID(), ...values });
  persist(); render(); say('Product saved');
});
$('#logout').addEventListener('click', () => { logout(); say('Logged out'); start(); });
$('#new').addEventListener('click', () => openEditor(null));
$('#cancel').addEventListener('click', () => $('#editor').close());
for (const id of ['#search', '#category', '#sort']) $(id).addEventListener('input', render);
start();
