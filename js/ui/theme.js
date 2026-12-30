// Tema chiaro, scuro, automatico
export function applyTheme(t) {
  try {
    if (t) localStorage.setItem('theme', t);
    t = localStorage.getItem('theme') || 'auto';
  } catch {
    t = t || 'auto';
  }
  document.documentElement.dataset.theme = t;
  return t;
}
