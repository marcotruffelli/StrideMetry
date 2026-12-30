// Voce Diario
import { t, dbText, weekdayNames, monthInitials, locale } from '../i18n/index.js';
import { S } from '../core/state.js';
import { chart } from '../ui/chart.js';
import { ago, isoDay } from '../utils/dates.js';
import { esc } from '../utils/dom.js';
import { fix, fmtDuration } from '../utils/format.js';
import { head, hours, km } from './shared.js';

export function diary() {
  const V = document.querySelector('#view');
  S.month ??= ago(0).slice(0, 7);
  S.year ??= ago(0).slice(0, 4);
  const [y, m] = S.month.split('-').map(Number);
  const first = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const len = new Date(y, m, 0).getDate();
  const cat = (a) => S.cats.find((c) => c.id === a.category_id);
  const cells = Array.from({ length: len }, (_, i) => {
    const d = `${S.month}-${String(i + 1).padStart(2, '0')}`;
    const L = S.acts.filter((a) => a.date === d);
    const chips = L.map(
      (a) =>
        `<button class="chip run" data-id="${a.id}" style="border-left-color:${cat(a)?.color_hex || '#12A8F0'}"><b>${fix(km([a]), 1)}</b><span>${esc(cat(a) ? dbText(cat(a).name) : t('Run'))}</span></button>`
    ).join('');
    return `<div class="day${d === ago(0) ? ' today-cell' : ''}"><small>${i + 1}</small>${chips}</div>`;
  }).join('');

  const Y = S.acts.filter((a) => a.date.startsWith(S.year));
  const days = new Set(Y.map((a) => a.date)).size;
  const weeks = new Set(Y.map((a) => Math.floor((Date.parse(a.date) / 864e5 + 3) / 7)));
  let streak = 0;
  let cur = 0;
  let prev;
  [...weeks]
    .sort((a, b) => a - b)
    .forEach((w) => {
      cur = w === prev + 1 ? cur + 1 : 1;
      prev = w;
      streak = Math.max(streak, cur);
    });
  const month = S.acts.filter((a) => a.date.startsWith(S.month));
  const title = new Date(y, m - 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  head(t('{n} runs in {year}. {days} active days.', { n: Y.length, year: S.year, days }));
  const years = [...new Set([S.year, ...S.acts.map((a) => a.date.slice(0, 4))])].sort().reverse();

  V.innerHTML = `<div class="card"><div class="row"><button class="b g" data-m="-1" aria-label="${t('Previous month')}">◀</button><h2 class="grow">${title}</h2><button class="b g" data-m="1" aria-label="${t('Next month')}">▶</button></div><p class="hint">${t('{n} runs, {km} km, {time} of running. Tap a run to open it.', { n: month.length, km: fix(km(month), 1), time: fmtDuration(hours(month)) })}</p><div class="cal">${weekdayNames()
    .map((d) => `<em>${d}</em>`)
    .join('')}${`<span></span>`.repeat(first)}${cells}</div></div>
<div class="row"><select id="yr" aria-label="${t('Year')}">${years.map((v) => `<option ${v === S.year ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
<div class="bento"><div class="card wide"><h2>${t('Km per month')}</h2><canvas id="ym"></canvas></div><div class="card"><h2>${t('Total')}</h2><p class="big">${fix(km(Y))}<em>km</em></p><p class="hint">${t('{time} of running', { time: fmtDuration(hours(Y)) })}</p></div><div class="card"><h2>${t('Longest streak')}</h2><p class="big">${streak}<em>${t('weeks')}</em></p><p class="hint">${t('in a row with at least one run')}</p></div></div>`;

  chart('ym', {
    type: 'bar',
    data: {
      labels: monthInitials(),
      datasets: [
        {
          label: 'km',
          data: Array.from(
            { length: 12 },
            (_, i) => +km(Y.filter((a) => +a.date.slice(5, 7) === i + 1)).toFixed(1)
          ),
          backgroundColor: '#12A8F0',
          borderRadius: 8
        }
      ]
    },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } } }
  });
  V.querySelectorAll('[data-m]').forEach((b) => {
    b.onclick = () => {
      S.month = isoDay(new Date(y, m - 1 + +b.dataset.m, 1)).slice(0, 7);
      diary();
    };
  });
  V.querySelector('#yr').onchange = (e) => {
    S.year = e.target.value;
    diary();
  };
}
