// Шифрование: ключ из пароля (PBKDF2-SHA256), данные — AES-256-GCM. Общий файл для приложения и бота.
const enc = new TextEncoder(), dec = new TextDecoder();
const ITER = 600000;
export function toB64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
}
export const fromB64 = (s) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0));
export const newHeader = () => ({ v: 1, iter: ITER, salt: toB64(crypto.getRandomValues(new Uint8Array(16))) });
export async function deriveKey(password, header) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: fromB64(header.salt), iterations: header.iter },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(key, header, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
  return { v: header.v, iter: header.iter, salt: header.salt, iv: toB64(iv), ct: toB64(ct) };
}
export async function open(key, box) {
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct));
  return JSON.parse(dec.decode(buf));
}
