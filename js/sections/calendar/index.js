// Календарь. Нажатие на свободное время открывает новое дело с этим временем, оттуда можно перейти к съёмке.
import { $ } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { calendarView, HOUR } from './view.js';
export default {
  routes: { calendar: calendarView },
  ready() { const s = $('[data-scroll]'); if (s) { const first = Math.min(8 * HOUR, ...[...s.querySelectorAll('.block')].map((x) => x.offsetTop)); s.scrollTop = Math.max(0, first - 12); } },
  actions: {
    slot(col, e) {
      if (e.target.closest('a')) return;
      const m = Math.max(0, Math.min(1410, Math.floor(((e.clientY - col.getBoundingClientRect().top) / HOUR) * 2) * 30));
      go(`#/task/new?date=${col.dataset.date}&time=${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    },
  },
};
