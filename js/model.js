export function normalize(p) {
  const title = String(p?.title ?? '').trim();
  const price = Number(p?.price);
  if (!title || !Number.isFinite(price) || price < 0) return null;
  const stock = Number.isInteger(Number(p.stock)) && Number(p.stock) >= 0 ? Number(p.stock) : 10;
  return {
    id: String(p.id ?? crypto.randomUUID()), title, price, stock,
    category: String(p.category || 'general').trim(),
    description: String(p.description ?? '').slice(0, 500),
    image: String(p.image ?? '').startsWith('https://') ? p.image : '',
    favourite: Boolean(p.favourite)
  };
}
export const cartTotal = (cart, products) => products.reduce((sum, p) => sum + (cart[p.id] || 0) * p.price, 0);
