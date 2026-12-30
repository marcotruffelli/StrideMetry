// Wrapper Chart.js
import { Chart } from '../core/vendor.js';

const charts = {};

// Crea o ricrea un grafico Chart.js sincronizzando il colore del testo con il tema
export function chart(id, cfg) {
  charts[id]?.destroy();
  const el = document.getElementById(id);
  if (!el) return;
  const css = getComputedStyle(document.body);
  Chart.defaults.color = css.getPropertyValue('--mut');
  Chart.defaults.font.family = 'Archivo, system-ui, sans-serif';
  Chart.defaults.aspectRatio = 1.5;
  Chart.defaults.font.size = innerWidth >= 900 ? 15 : 12;
  Chart.defaults.scale.grid.color = css.getPropertyValue('--line');
  Chart.defaults.scale.border.display = false;
  Chart.defaults.set('scales.category', { grid: { display: false } });
  Object.assign(Chart.defaults.plugins.tooltip, { padding: 10, cornerRadius: 8, displayColors: false });
  charts[id] = new Chart(el, cfg);
}

export const AC = '#12A8F0';
