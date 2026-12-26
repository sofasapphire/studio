// Хранилище: данные в памяти, зашифрованная копия на устройстве и в закрытом репозитории.
import { newHeader, deriveKey, seal, open, toB64, fromB64 } from './crypto.js';
import { checkRepo, readFile, writeFile } from './github.js';
import { emptyData, merge, todayISO, COLLECTIONS } from './logic.js';

const FILE = 'data.enc.json';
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
const persist = () => {
  const run = async () => put('box', await seal(key, header, data));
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
  data = await open(k, box); key = k; header = { v: box.v, iter: box.iter, salt: box.salt };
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
    h = { v: remote.json.v, iter: remote.json.iter, salt: remote.json.salt };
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
  }
  const merged = merge(data, theirs), changed = !same(merged, merge(data, emptyData())), started = version;
  data = merged; await persist();
  if (changed) onChange('data');
  if (!remote || !same(merged, merge(theirs, emptyData()))) {
    try { await writeFile(conn, FILE, await seal(key, header, merged), remote && remote.sha); } catch (e) {
      if ((e.status === 409 || e.status === 422) && attempt < 4) return cycle(attempt + 1);
      throw e;
    }
  }
  if (version !== started) return cycle(0);
}
export function syncNow() {
  clearTimeout(timer);
  if (!conn) return Promise.resolve();
  if (running) return running;
  setState('busy');
  running = cycle().then(() => setState('ok'), (e) => {
    if (e instanceof TypeError || !navigator.onLine) setState('wait', 'Нет связи, отправлю позже'); else setState('error', e.message);
  }).finally(() => { running = null; });
  return running;
}

// Сохранить запись: обновляет время правки, пишет на устройство, через пару секунд отправляет в репозиторий.
export async function save(collection, record) {
  const list = data[collection], i = list.findIndex((x) => x.id === record.id);
  const old = i >= 0 ? list[i] : { createdOn: todayISO() };
  const next = { ...old, ...record, id: record.id || uid(), updatedAt: Math.max(Date.now(), (old.updatedAt || 0) + 1) };
  if (i >= 0) list[i] = next; else list.push(next);
  version++;
  await persist();
  if (conn) { clearTimeout(timer); timer = setTimeout(syncNow, 2500); if (!running) setState('wait'); }
  return next;
}
export const remove = (collection, id) => save(collection, { id, deleted: true });

export const exportBox = () => get('box');
export async function importFile(json, password) {
  let incoming = json;
  if (json.ct) { try { incoming = await open(await deriveKey(password, json), json); } catch { throw new Error('Пароль не подошёл к этой копии'); } }
  if (!Array.isArray(incoming.shoots) && !Array.isArray(incoming.scripts)) throw new Error('Это не файл системы');
  data = merge(data, incoming); version++;
  await persist(); syncNow(); onChange('data');
}
