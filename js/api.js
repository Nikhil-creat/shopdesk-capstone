const SAMPLE = [
  { id: 's1', title: 'Sample Backpack', price: 39.5, category: 'bags' },
  { id: 's2', title: 'Sample Headphones', price: 59, category: 'electronics' }
];

export async function seedProducts() {
  try {
    const res = await fetch('https://fakestoreapi.com/products', { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(res.status);
    const items = await res.json();
    return { items: items.map((p) => ({ id: String(p.id), title: p.title, price: p.price, category: p.category, image: p.image })), offline: false };
  } catch {
    return { items: SAMPLE, offline: true };
  }
}
