// Тема: светлая или тёмная (data-theme) и оформление (data-look: '' — спокойное, glow — сияющее). Обычный скрипт до стилей, чтобы экран не мигал. Выбор хранится на устройстве.
(() => {
  const root = document.documentElement, read = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* выбор просто не запомнится */ } };
  const BAR = { light: '#faf8f6', dark: '#131219', glowlight: '#e9e6fb', glowdark: '#180d27' };
  const apply = (theme, look) => {
    root.dataset.theme = theme; root.dataset.look = look; document.querySelector('meta[name=theme-color]').content = BAR[look + theme];
    document.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === `${look}/${theme}`));
  };
  apply(read('theme') === 'dark' ? 'dark' : 'light', read('look') === 'glow' ? 'glow' : '');
  document.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pick]'); if (!pick && !e.target.closest('.theme')) return;
    const [look, theme] = pick ? pick.dataset.pick.split('/') : [root.dataset.look, root.dataset.theme === 'dark' ? 'light' : 'dark'];
    apply(theme, look); keep('theme', theme); keep('look', look);
  });
})();
