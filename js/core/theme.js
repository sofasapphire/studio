// Светлая и чёрная тема. Подключается обычным скриптом до стилей, чтобы экран не мигал. Выбор хранится на устройстве.
(() => {
  const root = document.documentElement, read = () => { try { return localStorage.getItem('theme'); } catch { return ''; } };
  const apply = (dark) => { root.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]').content = dark ? '#131219' : '#faf8f6'; };
  apply(read() === 'dark');
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.theme')) return;
    const dark = root.dataset.theme !== 'dark'; apply(dark); try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* выбор просто не запомнится */ }
  });
})();
