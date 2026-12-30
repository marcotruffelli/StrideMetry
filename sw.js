const C = 'StrideMetry-v11';
const A = [
  './',
  'index.html',
  'manifest.json',
  'icon.png',
  'css/base.css',
  'css/components.css',
  'css/layout.css',
  'css/theme.css',
  'css/views/confronto.css',
  'css/views/corse.css',
  'css/views/diario.css',
  'css/views/gare.css',
  'css/views/login.css',
  'css/views/oggi.css',
  'js/config.js',
  'js/core/app.js',
  'js/core/router.js',
  'js/core/state.js',
  'js/core/supabase.js',
  'js/core/vendor.js',
  'js/data/load.js',
  'js/data/queries.js',
  'js/domain/classify.js',
  'js/domain/metric-defs.js',
  'js/domain/metrics.js',
  'js/domain/models.js',
  'js/domain/training.js',
  'js/i18n/en.js',
  'js/i18n/index.js',
  'js/i18n/it.js',
  'js/main.js',
  'js/services/activities.js',
  'js/services/categories.js',
  'js/services/fit.js',
  'js/services/garmin-api.js',
  'js/services/sync-daily.js',
  'js/services/sync.js',
  'js/ui/categories.js',
  'js/ui/chart.js',
  'js/ui/help.js',
  'js/ui/period-nav.js',
  'js/ui/theme.js',
  'js/ui/trend-card.js',
  'js/utils/dates.js',
  'js/utils/dom.js',
  'js/utils/format.js',
  'js/utils/stats.js',
  'js/views/confronto/corse.js',
  'js/views/confronto/index.js',
  'js/views/confronto/mode-toggle.js',
  'js/views/confronto/periodi.js',
  'js/views/corse/dettaglio.js',
  'js/views/corse/fit-chart.js',
  'js/views/corse/index.js',
  'js/views/corse/load-chart.js',
  'js/views/diario.js',
  'js/views/gare/form.js',
  'js/views/gare/index.js',
  'js/views/gare/preparazione.js',
  'js/views/login.js',
  'js/views/oggi/index.js',
  'js/views/oggi/recovery.js',
  'js/views/opzioni.js',
  'js/views/shared.js'
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(A))));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const k = r.clone();
        caches.open(C).then((c) => c.put(e.request, k));
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});
