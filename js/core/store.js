// Хранилище: данные в памяти, зашифрованная копия на устройстве и в закрытом репозитории.
import { newHeader, deriveKey, seal, open, toB64, fromB64 } from './crypto.js';
import { checkRepo, readFile, writeFile } from './github.js';
import { planChanges, plannedTasks, emptyData, merge, alive, norm, todayISO, COLLECTIONS } from '../rules/index.js';

const FILE = 'data.enc.json', PLAN = 'content.json';
const idb = new Promise((ok, no) => {
  const r = indexedDB.open('sofa-sistema', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = async (mode, fn) => {
  const db = await idb;
  return new Promise((ok, no) => { const t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
};
const get = (k) => tx('readonly', (s) => s.get(k));
const put = (k, v) => tx('readwrite', (s) => s.put(v, k));
const del = (k) => tx('readwrite', (s) => s.delete(k));

export let data = null;
export const sync = { state: 'local', error: '' }; // local | wait | busy | ok | error
let key, header, conn = null, onChange = () => {}, timer, running = null, version = 0;
export const setListener = (fn) => { onChange = fn; };
export const isConnected = () => !!conn;
export const repoName = () => (conn ? conn.repo : '');
export const uid = () => crypto.randomUUID();
export const hasVault = async () => !!(await get('box'));

let writes = Promise.resolve();
// В файле рядом с данными лежит rec: пароль, зашифрованный кодом восстановления.
const headerOf = (box) => ({ v: box.v, iter: box.iter, salt: box.salt, ...(box.rec && { rec: box.rec }) });
const sealed = async (d) => { const box = await seal(key, header, d); if (header.rec) box.rec = header.rec; return box; };
const persist = () => {
  const run = async () => put('box', await sealed(data));
  writes = writes.then(run, run);
  return writes;
};
const setState = (state, error = '') => { sync.state = state; sync.error = error; onChange('sync'); };

export async function create(password) {
  header = newHeader(); key = await deriveKey(password, header); data = emptyData();
  await persist();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
}
async function load(k, box) {
  data = merge(await open(k, box), emptyData()); key = k; header = headerOf(box);
  const c = await get('conn'); conn = c ? await open(key, c) : null;
  syncNow();
}
export async function unlock(password, remember) {
  const box = await get('box'), k = await deriveKey(password, box);
  await load(k, box);
  if (remember) await put('key', k); else await del('key');
}
export async function unlockRemembered() {
  const [k, box] = [await get('key'), await get('box')];
  if (!k || !box) return false;
  try { await load(k, box); return true; } catch { await del('key'); return false; }
}
export async function lock() { await del('key'); location.reload(); }
export async function wipe() { await writes; for (const k of ['box', 'conn', 'key']) await del(k); location.reload(); }

// Подключение к репозиторию. Если там уже есть данные, пароль должен быть тот же, что на первом устройстве.
export async function connect(password, c) {
  if (key) { try { await open(await deriveKey(password, header), await get('box')); } catch { throw new Error('Пароль не подошёл'); } }
  await checkRepo(c);
  const remote = await readFile(c, FILE);
  let next = data || emptyData(), h = header, k = key;
  if (remote) {
    h = headerOf(remote.json);
    if (header && header.rec && header.salt === h.salt && header.rec.at > (h.rec ? h.rec.at : 0)) h.rec = header.rec;
    k = await deriveKey(password, h);
    let theirs; try { theirs = await open(k, remote.json); } catch { throw new Error('Пароль не подошёл к данным в репозитории'); }
    next = merge(next, theirs);
  } else {
    if (!k) { h = newHeader(); k = await deriveKey(password, h); }
    const seed = await readFile(c, 'seed.json');
    if (seed) next = merge(next, seed.json);
  }
  const remembered = await get('key');
  data = next; header = h; key = k; conn = c;
  await persist(); await put('conn', await seal(key, header, c));
  if (remembered) await put('key', key);
  await syncNow(); onChange('data');
}
export async function connectCode(password) {
  const h = newHeader(), k = await deriveKey(password, h);
  try { await open(await deriveKey(password, header), await get('box')); } catch { throw new Error('Пароль не подошёл'); }
  return 'sofa:' + toB64(new TextEncoder().encode(JSON.stringify(await seal(k, h, conn))));
}
export async function connectByCode(password, code) {
  let box; try { box = JSON.parse(new TextDecoder().decode(fromB64(code.trim().replace(/^sofa:/, '')))); } catch { throw new Error('Код скопирован не полностью'); }
  let c; try { c = await open(await deriveKey(password, box), box); } catch { throw new Error('Пароль не подошёл'); }
  await connect(password, c);
}

const same = (a, b) => JSON.stringify(COLLECTIONS.map((c) => a[c])) === JSON.stringify(COLLECTIONS.map((c) => b[c]));
async function cycle(attempt = 0) {
  const remote = await readFile(conn, FILE);
  let theirs = emptyData();
  if (remote) {
    if (remote.json.salt !== header.salt) throw new Error('В репозитории данные с другим паролем');
    theirs = await open(key, remote.json);
    if (remote.json.rec && remote.json.rec.at > (header.rec ? header.rec.at : 0)) header.rec = remote.json.rec;
  }
  const recNew = (header.rec ? header.rec.at : 0) !== (remote && remote.json.rec ? remote.json.rec.at : 0);
  const merged = merge(data, theirs), changed = !same(merged, merge(data, emptyData())), started = version;
  data = merged; await persist();
  if (changed) onChange('data');
  if (!remote || recNew || !same(merged, merge(theirs, emptyData()))) {
    try { await writeFile(conn, FILE, await sealed(merged), remote && remote.sha); } catch (e) {
      if ((e.status === 409 || e.status === 422) && attempt < 4) return cycle(attempt + 1);
      throw e;
    }
  }
  if (version !== started) return cycle(0);
}
// Контент-план и задачи от Claude лежат рядом с данными отдельным файлом: их готовит Claude после согласования. Читаем после объединения, чтобы не затереть отметки с другого устройства.
async function pullPlan() {
  let plan; try { plan = await readFile(conn, PLAN); } catch (e) { if (e instanceof SyntaxError) { console.warn('Контент-план не прочитан', e.message); return; } throw e; }
  const list = plan ? planChanges(data, plan.json) : [], tasks = plan ? plannedTasks(data, plan.json) : []; if (!list.length && !tasks.length) return;
  for (const r of list) await save('content', r);
  for (const t of tasks) await save('tasks', t);
  await cycle(); onChange('data');
}
export function syncNow() {
  clearTimeout(timer);
  if (!conn) return Promise.resolve();
  if (running) return running;
  setState('busy');
  running = cycle().then(pullPlan).then(() => setState('ok'), (e) => {
    if (e instanceof TypeError || !navigator.onLine) setState('wait', 'Нет связи, отправлю позже'); else setState('error', e.message);
  }).finally(() => { running = null; });
  return running;
}

// Сохранить запись: обновляет время правки, пишет на устройство, через пару секунд отправляет в репозиторий.
export async function save(collection, record) {
  const list = data[collection] || (data[collection] = []), i = list.findIndex((x) => x.id === record.id);
  const old = i >= 0 ? list[i] : { createdOn: todayISO() };
  const next = { ...old, ...record, id: record.id || uid(), updatedAt: Math.max(Date.now(), (old.updatedAt || 0) + 1) };
  if (i >= 0) list[i] = next; else list.push(next);
  version++;
  await persist();
  if (conn) { clearTimeout(timer); timer = setTimeout(syncNow, 2500); if (!running) setState('wait'); }
  return next;
}
export const remove = (collection, id) => save(collection, { id, deleted: true });

// --- код восстановления: 24 знака, 120 случайных бит ---
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const cleanCode = (c) => c.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
export const hasRecovery = () => !!(header && header.rec);
export async function makeRecovery(password) {
  try { await open(await deriveKey(password, header), await get('box')); } catch { throw new Error('Пароль не подошёл'); }
  const code = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => ABC[b % 32]).join(''), h = newHeader();
  header.rec = { ...(await seal(await deriveKey(code, h), h, { password })), at: Date.now() };
  version++; await persist(); await syncNow();
  return code.match(/.{4}/g).join('-');
}
// Без conn ищем на этом устройстве, с conn — в закрытом репозитории.
export async function recoverPassword(code, c) {
  let box;
  if (c) { await checkRepo(c); const r = await readFile(c, FILE); if (!r) throw new Error('В репозитории ещё нет данных'); box = r.json; } else box = await get('box');
  if (!box.rec) throw new Error('Код восстановления не был создан');
  try { return (await open(await deriveKey(cleanCode(code), box.rec), box.rec)).password; } catch { throw new Error('Код не подошёл'); }
}

// Клиент или вид с тем же названием уже есть: берём его, чтобы загрузка не создавала повторов.
function matchByName(inc) {
  const links = { clients: [['shoots', 'clientId'], ['tasks', 'clientId'], ['certs', 'buyerId'], ['certs', 'recipientId'], ['reviews', 'clientId'], ['clients', 'referredBy']], types: [['shoots', 'typeId'], ['packages', 'typeId'], ['scripts', 'typeId'], ['certs', 'typeId']] };
  for (const col of ['clients', 'types']) {
    const move = new Map();
    inc[col] = (inc[col] || []).filter((x) => {
      if (x.deleted) return true;
      const same = alive(data[col]).find((y) => norm(y.name) === norm(x.name));
      // Одинаковые виды объединит tidyTypes: там остаётся стандартный вид, на него ссылаются акции и тексты.
      const gone = (data[col] || []).some((y) => y.id === x.id && y.deleted);
      if (same && same.id !== x.id && (col === 'clients' || gone)) { move.set(x.id, same.id); return false; }
      if (!same && gone) { const id = uid(); move.set(x.id, id); x.id = id; }
      return true;
    });
    for (const [c, f] of links[col]) for (const r of inc[c] || []) if (move.has(r[f])) r[f] = move.get(r[f]);
  }
}

export const exportBox = () => get('box');
export async function importFile(json, password) {
  let incoming = json;
  if (json.ct) { try { incoming = await open(await deriveKey(password, json), json); } catch { throw new Error('Пароль не подошёл к этой копии'); } }
  if (!Array.isArray(incoming.shoots) && !Array.isArray(incoming.scripts)) throw new Error('Это не файл системы');
  matchByName(incoming);
  data = merge(data, incoming); version++;
  await persist(); syncNow(); onChange('data');
}
