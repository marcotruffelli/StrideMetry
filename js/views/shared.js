// Elements common to Today, Diary, and Detail
import { fix } from '../utils/format.js';

export const head = (t) => {
  document.querySelector('#h').textContent = t;
};

export const sum = (a) => a.reduce((s, v) => s + v, 0);

export const km = (L) => sum(L.map((a) => a.total_distance_m)) / 1000;

export const hours = (L) => sum(L.map((a) => a.total_time_s)) / 3600;

export const area = (v) => {
  if (v.length < 2) return '';
  const lo = Math.min(...v);
  const k = Math.max(...v) - lo || 1;
  const p = v.map((y, i) => `${(i / (v.length - 1)) * 100},${38 - ((y - lo) / k) * 34}`).join(' ');
  return `<svg class="area" viewBox="0 0 100 40" preserveAspectRatio="none"><polygon points="0,40 ${p} 100,40"/><polyline points="${p}"/></svg>`;
};

export const bars = (items, fmt = (v) => fix(v, v < 10 ? 1 : 0)) => {
  const max = Math.max(...items.map((i) => i[1] || 0), 1);
  return `<div class="bars">${items.map(([l, v, color], i) => `<div><small>${v ? fmt(v) : ''}</small><i class="${i === items.length - 1 ? 'now' : ''}" style="height:${((v || 0) / max) * 100}%${color ? `;background:${color}` : ''}"></i><span>${l}</span></div>`).join('')}</div>`;
};
