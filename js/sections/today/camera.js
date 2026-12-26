// Пиксельный фотик для виджета на главной: сетка 36 на 27, рисуется фигурами. Цвета — в INK.
import { html } from '../../core/ui.js';
const W = 36, H = 27, INK = { k: '#34305a', a: '#fbfaff', b: '#e6e1fa', c: '#cfc7f3', d: '#8f83d8', e: '#7468c4', l: '#4a4287', m: '#6b61b8', n: '#a79df0', w: '#ffffff', p: '#f0a9c4', y: '#ffe3a3' };
const grid = Array.from({ length: H }, () => Array(W).fill(''));
const dot = (x, y, c) => { if (grid[y] && x >= 0 && x < W) grid[y][x] = c; };
// Прямоугольник со срезанными углами: r — сколько пикселей срезать.
const box = (x, y, w, h, c, r = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) >= r) dot(x + i, y + j, c); } };
const disc = (cx, cy, r, c) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) dot(x, y, c); };
box(12, 1, 12, 6, 'k', 2); box(13, 2, 10, 5, 'b', 1); box(15, 3, 6, 2, 'w'); // видоискатель
box(5, 3, 5, 3, 'k', 1); box(6, 4, 3, 2, 'p'); // кнопка спуска
box(27, 3, 5, 3, 'k', 1); box(28, 4, 3, 2, 'c'); // колёсико
box(1, 5, 34, 21, 'k', 2); box(2, 6, 32, 19, 'a', 1); // корпус
box(2, 11, 32, 9, 'd'); for (let y = 11; y < 20; y++) for (let x = 2; x < 34; x++) if ((x + y) % 2 && y % 2) dot(x, y, 'e'); // накладка
box(2, 22, 32, 2, 'b'); box(3, 24, 30, 1, 'c'); // тень снизу
box(4, 8, 4, 2, 'y'); box(29, 8, 2, 2, 'p'); // лампочки
disc(17.5, 15.5, 8.6, 'k'); disc(17.5, 15.5, 7.5, 'b'); disc(17.5, 15.5, 6.2, 'k'); disc(17.5, 15.5, 5.2, 'l'); disc(17.5, 16.2, 3.8, 'm'); disc(18, 17.2, 2.2, 'n'); // объектив
box(14, 12, 3, 2, 'w'); box(14, 14, 1, 1, 'w'); box(20, 18, 1, 1, 'w'); // блики
const runs = grid.flatMap((row, y) => { const out = []; row.forEach((c, x) => { const last = out.at(-1); if (!c) return; if (last && last.c === c && last.x + last.n === x) last.n += 1; else out.push({ x, y, n: 1, c }); }); return out; });
export const camera = () => html`<svg class="pixel" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" role="img" aria-label="Фотоаппарат">${runs.map((r) => html`<rect x="${r.x}" y="${r.y}" width="${r.n}" height="1" fill="${INK[r.c]}"/>`)}</svg>`;
