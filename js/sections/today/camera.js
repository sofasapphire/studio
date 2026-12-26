// Пиксельный фотик для виджета на главной. Одна буква — один пиксель.
import { html } from '../../core/ui.js';
const ART = ['....KKKKK........', '...KLLLLLK..RRR..', '.KKKKKKKKKKKKKKK.', 'KLLLLLLLLLLLLLWLK', 'KLLLLLKKKKKLLLLLK', 'KLLLLKGGGGGKLLLLK', 'KDDDDKGWWGGKDDDDK', 'KDDDDKGWGGGKDDDDK', 'KDDDDKGGGGGKDDDDK', 'KLLLLLKKKKKLLLLLK', 'KLLLLLLLLLLLLLLLK', '.KKKKKKKKKKKKKKK.'];
const INK = { K: '#1d1b2e', L: '#a99cf5', D: '#8b7de0', G: '#5a4fb0', W: '#f3f0ff', R: '#e88bb0' };
export const camera = () => html`<svg class="pixel" viewBox="0 0 17 12" shape-rendering="crispEdges" role="img" aria-label="Фотоаппарат">${ART.flatMap((row, y) => [...row].map((c, x) => (INK[c] ? html`<rect x="${x}" y="${y}" width="1" height="1" fill="${INK[c]}"/>` : '')))}</svg>`;
