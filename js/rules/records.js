// Чтение записей: без удалённых, по id, вместе со стандартными.
export const alive = (list) => (list || []).filter((x) => !x.deleted);
export const typesOf = (d) => alive(d.types).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
export const byId = (list, id) => alive(list).find((x) => x.id === id);
// Стандартные записи живут в коде; правка или удаление сохраняется под тем же id и побеждает.
export function withDefaults(defaults, list) {
  const own = new Map((list || []).map((x) => [x.id, x]));
  return [...defaults.map((x) => ({ ...x, ...own.get(x.id) })), ...(list || []).filter((x) => !defaults.some((y) => y.id === x.id))]
    .filter((x) => !x.deleted).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}
