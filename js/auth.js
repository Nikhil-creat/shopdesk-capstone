// Simulated authentication for a demo. Real apps must verify on a server.
import { store } from './store.js';

async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function authenticate(mode, name, password) {
  const users = store.get('users', {});
  const key = name.trim().toLowerCase();
  const found = Object.hasOwn(users, key) ? users[key] : null;
  if (mode === 'register') {
    if (found) throw new Error('That username is already registered.');
    const salt = crypto.randomUUID();
    users[key] = { salt, hash: await hash(salt + password) };
    store.set('users', users);
  } else if (!found || found.hash !== await hash(found.salt + password)) {
    throw new Error('Wrong username or password.');
  }
  store.set('session', key);
  return key;
}

export const currentUser = () => store.get('session', null);
export const logout = () => store.remove('session');
