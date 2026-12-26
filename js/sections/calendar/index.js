// Календарь. Нажатие на свободное время открывает новое дело с этим временем, оттуда можно перейти к съёмке.
import { $ } from '../../core/ui.js';
import { go } from '../../core/router.js';
import { calendarView, HOUR } from './view.js';
// После кнопки «Сегодня»: прокрутить к текущему времени и подсветить сегодняшний день.
let jump = false;
const showToday = () => {
  const line = $('.nowline'), s = $('[data-scroll]'); if (line && s) s.scrollTop = line.offsetTop - s.clientHeight / 2;
  document.querySelectorAll('.cell.now, .whead .now, .mini .now').forEach((x) => x.classList.add('flash'));
};
export default {
  routes: { calendar: calendarView },
  ready() {
    const s = $('[data-scroll]'); if (s) { const first = Math.min(8 * HOUR, ...[...s.querySelectorAll('.block')].map((x) => x.offsetTop)); s.scrollTop = Math.max(0, first - 12); }
    if (jump) { jump = false; showToday(); }
  },
  actions: {
    'cal-today'(b) { jump = true; go(b.dataset.to); },
    slot(col, e) {
      if (e.target.closest('a')) return;
      const m = Math.max(0, Math.min(1410, Math.floor(((e.clientY - col.getBoundingClientRect().top) / HOUR) * 2) * 30));
      go(`#/task/new?date=${col.dataset.date}&time=${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    },
  },
};
