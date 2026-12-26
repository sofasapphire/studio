// Общий поиск. Ищет каждое слово запроса по всем полям записи, телефон — по цифрам в любом написании.
import { alive, byId } from './records.js';
import { norm } from './dups.js';
import { typesOf } from './records.js';
const digits = (v) => String(v || '').replace(/\D/g, '');
export function searchAll(d, query) {
  const words = norm(query).split(' ').filter(Boolean), num = /^[\d\s()+-]{4,}$/.test(query.trim()) ? digits(query).replace(/^(375|80)/, '') : ''; if (norm(query).length < 2) return null;
  const fit = (...parts) => { const t = norm(parts.flat().filter(Boolean).join(' ')); return words.every((w) => t.includes(w)); }, phone = (...v) => num.length >= 4 && v.some((x) => digits(x).includes(num));
  const types = new Map(typesOf(d).map((t) => [t.id, t.name])), name = (id) => (byId(d.clients, id) || {}).name || '', day = (iso) => (iso ? iso.split('-').reverse().join('.') : ''), late = (a, b) => ((a.date || a.soldOn || '') < (b.date || b.soldOn || '') ? 1 : -1);
  return {
    clients: alive(d.clients).filter((c) => fit(c.name, c.phone, c.instagram, c.telegram, c.note, c.about, c.terms, (c.people || []).flatMap((p) => [p.name, p.phone, p.nick, p.instagram])) || phone(c.phone, ...(c.people || []).map((p) => p.phone))).sort((a, b) => (norm(b.name).startsWith(words[0]) - norm(a.name).startsWith(words[0])) || a.name.localeCompare(b.name, 'ru')),
    shoots: alive(d.shoots).filter((s) => fit(name(s.clientId), s.who, s.about, s.place, types.get(s.typeId), day(s.date), (s.comments || []).map((x) => x.text))).sort(late),
    tasks: alive(d.tasks).filter((t) => fit(t.title, t.note, name(t.clientId), day(t.date), (t.checks || []).map((x) => x.text), (t.comments || []).map((x) => x.text))).sort((a, b) => !!a.done - !!b.done || late(a, b)),
    certs: alive(d.certs).filter((c) => fit('сертификат', name(c.buyerId), name(c.recipientId), c.recipient, c.note, day(c.soldOn))).sort(late),
    reviews: alive(d.reviews).filter((r) => fit(r.name, r.text, r.kind)).sort(late),
    content: alive(d.content).filter((x) => fit(x.title, x.text, x.script)).sort(late),
  };
}
