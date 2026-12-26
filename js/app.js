import * as store from './store.js';
import { html, $, toast, copy, icon, nick } from './ui.js';
import { byId, alive, todayISO, stageIndex, loyaltyOf, settingsOf, fmtDate, moneyOf, plural } from './logic.js';
import { unlockView, setupView, forgotView, recoveredView } from './views/lock.js';
import { todayView } from './views/today.js';
import { calendarView } from './views/calendar.js';
import { listView, shootView, shootForm } from './views/shoots.js';
import { clientsView, clientsList, filter, resetFilter, clientView, clientForm } from './views/clients.js';
import { scriptsView, packageForm, scriptForm } from './views/scripts.js';
import { calcView, calcUpdate, calcLink } from './views/calc.js';
import { dupsView } from './views/dups.js';
import { typeMoves, sameClients, sameShoots, joined, dupCount } from './dups.js';
import { statsView } from './views/stats.js';
import { settingsView } from './views/settings.js';

const main = $('#main'), nav = $('#nav');
let vault = false, dirtyForm = false, lastHash = '', found = null;
const go = (h) => { if (location.hash === h) render(); else location.hash = h; };

nav.innerHTML = html`${[['today', 'Сегодня', 'today'], ['calendar', 'Календарь', 'cal'], ['shoot/new', 'Новая съёмка', 'plus'], ['clients', 'Клиенты', 'people'], ['scripts', 'Скрипты', 'chat']]
  .map(([h, t, i]) => html`<a href="#/${h}" data-nav="${h}" class="${i === 'plus' ? 'plus' : ''}">${icon(i)}<span>${t}</span></a>`)}`;

function route() {
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), [a = '', id, mode] = path.split('/'), q = new URLSearchParams(qs), d = store.data;
  if (a === 'shoot') return id === 'new' || mode === 'edit' ? shootForm(d, id, q) : shootView(d, id);
  if (a === 'client') return id === 'new' || mode === 'edit' ? clientForm(d, id) : clientView(d, id);
  if (a === 'package') return packageForm(d, id, q);
  if (a === 'script') return scriptForm(d, id, q);
  return ({ calendar: calendarView, shoots: listView, clients: clientsView, scripts: scriptsView, calc: calcView, stats: statsView, dups: dupsView, settings: settingsView }[a] || todayView)(d, id, q);
}
function render() {
  const same = lastHash === location.hash, y = scrollY; lastHash = location.hash; dirtyForm = false;
  nav.hidden = !store.data;
  if (!store.data && location.hash === '#/forgot') { main.innerHTML = forgotView(vault); return; }
  if (!store.data) { main.innerHTML = vault ? unlockView() : setupView(location.hash.includes('/code')); return; }
  main.innerHTML = route();
  const a = location.hash.replace(/^#\//, '').split(/[/?]/)[0] || 'today', tab = { shoots: 'calendar', shoot: location.hash.includes('new') ? 'shoot/new' : 'calendar', client: 'clients', package: 'scripts', script: 'scripts', calc: 'scripts', stats: 'today' }[a] || a;
  nav.querySelectorAll('a').forEach((x) => (x.dataset.nav === tab ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  showSync(); const f = $('[data-form=shoot]'); if (f) hints(f);
  const k = $('[data-form=calc]'); if (k) calcUpdate(k, store.data, '');
  scrollTo(0, same ? y : 0);
}
function showSync() {
  const el = $('#sync'); if (!el) return;
  el.className = store.sync.state; el.textContent = { local: 'только здесь', wait: 'ждёт отправки', busy: 'обновляю', ok: '', error: 'ошибка' }[store.sync.state]; el.title = store.sync.error;
}
store.setListener((what) => {
  if (what === 'sync') { showSync(); if (store.sync.state === 'error') toast(store.sync.error); return; }
  tidyTypes().then(() => { if (!dirtyForm) render(); });
});

// --- повторы ---
async function moveType(from, to) {
  for (const col of ['shoots', 'packages', 'scripts']) for (const x of alive(store.data[col])) if (x.typeId === from) await store.save(col, { id: x.id, typeId: to });
  if (byId(store.data.types, from)) await store.remove('types', from);
}
async function tidyTypes() { for (const m of typeMoves(store.data)) await moveType(m.from, m.to); }
async function joinShoots(a, b) { await store.save('shoots', joined(a, b)); await store.remove('shoots', b.id); }

// --- нажатия ---
async function setStage(id, stage) {
  const s = byId(store.data.shoots, id), t = todayISO(), r = { id, stage };
  if (stageIndex(stage) >= stageIndex('delivered')) r.deliveredOn = s.deliveredOn || t; else Object.assign(r, { deliveredOn: '', remindedOn: '', endRemindedOn: '' });
  r.downloadedOn = stage === 'done' ? s.downloadedOn || t : '';
  await store.save('shoots', r);
}
const actions = {
  async stage(b) { await setStage(b.dataset.id, b.dataset.stage); render(); },
  async mark(b) { await store.save('shoots', { id: b.dataset.id, [b.dataset.field]: todayISO() }); render(); },
  copy(b) { copy($('.msg', b.parentElement).textContent); },
  async 'task-done'(b) { const t = byId(store.data.tasks, b.dataset.id); await store.save('tasks', { id: t.id, done: !t.done }); render(); },
  async unpay(b) { const s = byId(store.data.shoots, b.dataset.id); if (confirm('Убрать эту оплату?')) { await store.save('shoots', { id: s.id, payments: s.payments.filter((p) => p.id !== b.dataset.pay) }); render(); } },
  async uncomment(b) { const s = byId(store.data.shoots, b.dataset.id); if (confirm('Удалить комментарий?')) { await store.save('shoots', { id: s.id, comments: s.comments.filter((p) => p.id !== b.dataset.com) }); render(); } },
  async cancel(b) { const s = byId(store.data.shoots, b.dataset.id); await store.save('shoots', { id: s.id, cancelled: !s.cancelled }); render(); },
  async del(b) { if (!confirm('Удалить?')) return; await store.remove(b.dataset.col, b.dataset.id); if (b.dataset.to) go(b.dataset.to); else render(); },
  async 'dups-all'() {
    if (!confirm('Объединить точные повторы?')) return;
    for (const [keep, ...rest] of sameClients(store.data)) for (const c of rest) {
      await store.save('clients', joined(byId(store.data.clients, keep.id), c));
      for (const s of alive(store.data.shoots)) if (s.clientId === c.id) await store.save('shoots', { id: s.id, clientId: keep.id });
      await store.remove('clients', c.id);
    }
    for (let p; (p = sameShoots(store.data).sure[0]);) await joinShoots(...p);
    render(); toast('Готово');
  },
  async 'dup-join'(b) { if (!confirm('Объединить эти съёмки?')) return; await joinShoots(byId(store.data.shoots, b.dataset.a), byId(store.data.shoots, b.dataset.b)); render(); },
  async 'dup-keep'(b) { const s = byId(store.data.shoots, b.dataset.a); await store.save('shoots', { id: s.id, notDup: [...(s.notDup || []), b.dataset.b] }); render(); },
  'clients-reset'() { resetFilter(); render(); },
  async sync() { await store.syncNow(); render(); if (store.sync.state === 'ok') toast('Всё обновлено'); },
  async export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(await store.exportBox())], { type: 'application/json' })); a.download = `studio-${todayISO()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  lock: () => store.lock(),
  async wipe() { if (confirm(store.isConnected() && store.sync.state === 'ok' ? 'Стереть данные с этого устройства? В репозитории они останутся.' : 'Данные есть только на этом устройстве или ещё не отправлены. Стереть безвозвратно?')) await store.wipe(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) actions[b.dataset.act](b); });

// --- формы ---
const num = (v) => (v === '' || v == null ? '' : Number(v));
async function findClient(name) {
  const n = name.trim(), c = alive(store.data.clients).find((x) => x.name.toLowerCase() === n.toLowerCase());
  return c || store.save('clients', { name: n });
}
const forms = {
  async unlock(v) { try { await store.unlock(v.password, !!v.remember); } catch { throw new Error('Пароль не подошёл'); } await tidyTypes(); render(); },
  async setup(v) { if (v.password !== v.again) throw new Error('Пароли не совпали'); await store.create(v.password); go('#/settings'); },
  async 'setup-code'(v) { await store.connectByCode(v.password, v.code); go('#/today'); render(); },
  async recover(v) {
    const conn = v.repo ? { repo: v.repo.trim(), token: v.token.trim() } : null;
    found = { conn, password: await store.recoverPassword(v.code, conn) }; main.innerHTML = recoveredView(found.password);
  },
  async recovered() { const { conn, password } = found; if (conn) await store.connect(password, conn); else await store.unlock(password, false); found = null; go('#/today'); render(); },
  async recovery(v, f) {
    const code = await store.makeRecovery(v.password), box = f.closest('.panel');
    box.innerHTML = html`<h2>Твой код восстановления</h2><p class="msg code">${code}</p><button class="btn small" data-act="copy">Скопировать</button><p class="hint">Показываю один раз. Сохрани его отдельно от пароля: в заметке на телефоне или на бумаге.</p>`;
  },
  async connect(v) { await store.connect(v.password, { repo: v.repo.trim(), token: v.token.trim() }); render(); toast('Подключено'); },
  async code(v) { const c = await store.connectCode(v.password); await copy(c); },
  async import(v) { let j; try { j = JSON.parse(await v.file.text()); } catch { throw new Error('Не получилось прочитать файл'); } await store.importFile(j, v.password); await tidyTypes(); const n = alive(store.data.shoots).length; if (dupCount(store.data)) go('#/dups'); else if (n) go('#/stats'); else render(); toast(`Загружено. Съёмок в базе: ${n}`); },
  async shoot(v, f) {
    const old = byId(store.data.shoots, f.dataset.id), prev = old && byId(store.data.clients, old.clientId);
    const c = prev && prev.name === v.client.trim() ? prev : await findClient(v.client);
    const shares = [[v.who1, v.per1], [v.who2, v.per2]].filter(([, p]) => Number(p)).map(([who, percent]) => ({ who, percent: Number(percent) }));
    const r = { clientId: c.id, date: v.date, time: v.time, typeId: v.typeId, packageId: v.packageId, place: v.place, price: num(v.price), hours: num(v.hours), discount: num(v.discount), deadline: v.deadline, gallery: v.gallery.trim(), galleryUntil: v.galleryUntil, shares };
    if (old) { r.id = old.id; if (old.date !== v.date) r.prepSentOn = ''; if ((old.galleryUntil || '') !== v.galleryUntil) r.endRemindedOn = ''; } else Object.assign(r, { stage: 'lead', payments: [], comments: [] });
    const s = await store.save('shoots', r); go(`#/shoot/${s.id}`);
  },
  async client(v, f) { const s = await store.save('clients', { ...(f.dataset.id && { id: f.dataset.id }), ...v, name: v.name.trim(), discount: num(v.discount), telegram: nick(v.telegram), instagram: nick(v.instagram) }); go(`#/client/${s.id}`); },
  async pay(v, f) {
    const s = byId(store.data.shoots, f.dataset.id);
    await store.save('shoots', { id: s.id, payments: [...(s.payments || []), { id: store.uid(), amount: Number(v.amount), date: todayISO() }] });
    if (['lead', 'booked'].includes(s.stage)) await setStage(s.id, 'prepaid');
    render();
  },
  async comment(v, f) { const s = byId(store.data.shoots, f.dataset.id); await store.save('shoots', { id: s.id, comments: [...(s.comments || []), { id: store.uid(), date: todayISO(), text: v.text.trim() }] }); render(); },
  async calc(v, f) { go(calcLink(f)); },
  async 'type-join'(v) { if (!v.from || !v.to || v.from === v.to) throw new Error('Выбери два разных вида'); await moveType(v.from, v.to); render(); toast('Объединено'); },
  async task(v) { await store.save('tasks', v); render(); toast('Добавлено'); },
  async package(v, f) { await store.save('packages', { ...(f.dataset.id && { id: f.dataset.id }), ...v, price: num(v.price), hours: num(v.hours) }); go('#/scripts'); },
  async script(v, f) { await store.save('scripts', { ...(f.dataset.id && { id: f.dataset.id }), ...v }); go('#/scripts?t=texts'); },
  async settings(v) {
    const loyalty = [0, 1, 2].filter((i) => Number(v['from' + i])).map((i) => ({ from: Number(v['from' + i]), percent: Number(v['percent' + i]) || 0 }));
    const r = { id: 'main', currency: v.currency.trim() || 'BYN', loyalty };
    for (const k of ['prepayPercent', 'deliveryDays', 'deliveryWarn', 'prepDays', 'downloadAfter', 'galleryWarn', 'reviewAfter']) r[k] = Number(v[k]) || 0;
    await store.save('settings', r); render(); toast('Сохранено');
  },
  async types(v) {
    for (const t of alive(store.data.types)) { const name = v['name:' + t.id], color = v['color:' + t.id]; if (name && (name !== t.name || color !== t.color)) await store.save('types', { id: t.id, name, color }); }
    if (v.newName.trim()) await store.save('types', { name: v.newName.trim(), color: v.newColor });
    render(); toast('Сохранено');
  },
};
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, err = $('.err', f), b = f.querySelector('button:not([type=button])'); if (b.disabled) return;
  if (err) err.textContent = ''; b.disabled = true;
  try { await forms[f.dataset.form](Object.fromEntries(new FormData(f)), f); } catch (x) {
    const text = x instanceof TypeError ? 'Нет связи с GitHub' : x.message; if (err) err.textContent = text; else toast(text);
  } finally { b.disabled = false; }
});

// --- подсказки в форме съёмки: занятая дата, постоянный клиент, цена пакета ---
function hints(f) {
  const d = store.data, day = f.date.value, others = alive(d.shoots).filter((s) => !s.cancelled && s.date === day && day && s.id !== f.dataset.id);
  $('#date-hint').textContent = others.length ? `В этот день уже есть: ${others.map((s) => [(byId(d.clients, s.clientId) || {}).name, s.time].filter(Boolean).join(' в ')).join(', ')}` : '';
  const c = alive(d.clients).find((x) => x.name.toLowerCase() === f.client.value.trim().toLowerCase()), l = c && loyaltyOf(d, c.id, f.dataset.id);
  $('#client-hint').textContent = l && (l.count || l.percent) ? `Уже ${l.count} ${plural(l.count, 'съёмка', 'съёмки', 'съёмок')}, скидка ${l.percent}%` : '';
  return l;
}
document.addEventListener('input', (e) => {
  const f = e.target.form, n = e.target.name;
  if (e.target.closest('[data-clients]')) { filter[n] = e.target.value; $('#clients-list').innerHTML = clientsList(store.data); return; }
  if (!f) return; dirtyForm = true;
  if (f.dataset.form === 'calc') { calcUpdate(f, store.data, n); return; }
  if (f.dataset.form !== 'shoot') return;
  const l = hints(f);
  if (n === 'client' && !f.dataset.id) f.discount.value = l && l.percent ? l.percent : '';
  if (n === 'packageId') { const p = byId(store.data.packages, f.packageId.value); if (p) { f.price.value = p.price; f.hours.value = p.hours; if (p.typeId) f.typeId.value = p.typeId; } }
});

addEventListener('hashchange', render);
addEventListener('online', () => store.syncNow());
document.addEventListener('visibilitychange', () => { if (store.data) { store.syncNow(); if (!document.hidden && !dirtyForm) render(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
(async () => { vault = await store.hasVault(); if (vault && await store.unlockRemembered()) await tidyTypes(); render(); })();
