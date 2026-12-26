// Этапы съёмки и процент готовности.
export const STAGES = [
  { id: 'lead', name: 'Заявка', pct: 0 },
  { id: 'booked', name: 'Бронь', pct: 15 },
  { id: 'prepaid', name: 'Предоплата', pct: 30 },
  { id: 'shot', name: 'Снято', pct: 45 },
  { id: 'culled', name: 'Отбор', pct: 60 },
  { id: 'edited', name: 'Обработано', pct: 80 },
  { id: 'delivered', name: 'Отдано', pct: 90 },
  { id: 'done', name: 'Скачано', pct: 100 },
];
export const stageIndex = (id) => STAGES.findIndex((s) => s.id === id);
export const stageOf = (s) => STAGES[stageIndex(s.stage)] || STAGES[0];
export const atLeast = (s, id) => stageIndex(s.stage) >= stageIndex(id);
