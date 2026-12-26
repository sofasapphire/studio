// Чтение и запись зашифрованного файла в закрытом репозитории.
import { fromB64, toB64 } from './crypto.js';

const api = (conn, path, init = {}) => fetch(`https://api.github.com/repos/${conn.repo}${path && '/' + path}`, {
  ...init, cache: 'no-store',
  headers: { Authorization: `Bearer ${conn.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
});

async function check(r) {
  if (r.ok) return r;
  const text = { 401: 'GitHub не принял ключ доступа', 403: 'У ключа нет прав на репозиторий', 404: 'Репозиторий не найден или ключ его не видит' }[r.status];
  throw Object.assign(new Error(text || `GitHub ответил ошибкой ${r.status}`), { status: r.status });
}
export async function checkRepo(conn) {
  const info = await (await check(await api(conn, ''))).json();
  if (!info.private) throw new Error('Этот репозиторий открытый. Нужен закрытый (private)');
}
export async function readFile(conn, path) {
  const r = await api(conn, `contents/${path}`);
  if (r.status === 404) return null;
  const j = await (await check(r)).json();
  let b64 = j.content;
  if (!b64) b64 = (await (await check(await api(conn, `git/blobs/${j.sha}`))).json()).content;
  return { sha: j.sha, json: JSON.parse(new TextDecoder().decode(fromB64(b64))) };
}
export async function writeFile(conn, path, json, sha) {
  const content = toB64(new TextEncoder().encode(JSON.stringify(json)));
  const r = await api(conn, `contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: 'Сохранение', content, ...(sha ? { sha } : {}) }) });
  return (await (await check(r)).json()).content.sha;
}
