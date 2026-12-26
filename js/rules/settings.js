// Настройки по умолчанию. Сохранённые лежат в data.settings (id: main).
export const DEFAULTS = {
  id: 'main', currency: 'BYN', prepayPercent: 30, deliveryDays: 10, deliveryWarn: 3,
  prepDays: 2, downloadAfter: 3, reviewAfter: 3, leadAfter: 2, galleryWarn: 3,
  loyalty: [{ from: 1, percent: 5 }, { from: 3, percent: 10 }],
};
export const settingsOf = (d) => ({ ...DEFAULTS, ...((d.settings || []).find((x) => x.id === 'main') || {}) });
