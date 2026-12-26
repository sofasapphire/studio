// --- объединение копий с двух устройств: побеждает более поздняя правка записи ---
export const COLLECTIONS = ['clients', 'shoots', 'packages', 'scripts', 'types', 'tasks', 'settings', 'columns', 'promos', 'certs', 'reviews', 'content', 'expenses'];
export const emptyData = () => ({ v: 1, ...Object.fromEntries(COLLECTIONS.map((c) => [c, []])) });
export function merge(a, b) {
  const out = { v: 1 };
  for (const c of COLLECTIONS) {
    const map = new Map();
    for (const x of [...(a[c] || []), ...(b[c] || [])]) {
      const old = map.get(x.id);
      if (!old || (x.updatedAt || 0) > (old.updatedAt || 0)) map.set(x.id, x);
    }
    out[c] = [...map.values()].sort((x, y) => (x.id < y.id ? -1 : 1));
  }
  return out;
}
