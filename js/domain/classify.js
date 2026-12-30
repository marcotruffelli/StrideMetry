// Ruolo dei lap e tipo di allenamento
import { S } from '../core/state.js';
import { cvar, med } from '../utils/stats.js';

function classify0(L) {
  if (!L.length) return L;

  // Se il file ha step strutturati da allenamento, mappa direttamente l'intensità
  if (L.some((l) => l.step != null)) {
    const M = {
      warmup: 'warmup',
      active: 'work',
      rest: 'rest',
      recovery: 'rest',
      cooldown: 'cooldown',
      interval: 'work'
    };
    L.forEach((l) => {
      l.user_role = M[l.original_intensity] || 'work';
    });
    return L;
  }

  const P = (l) => l.avg_pace_sec_km || 999;

  // Euristica per lap marcati manualmente
  if (L.some((l) => l.trigger === 'manual') && L.length >= 3) {
    const mid = L.slice(1, -1);
    const mp = med(mid.map(P));
    L.forEach((l) => {
      l.user_role = 'work';
    });
    if (P(L[0]) > mp * 1.1) L[0].user_role = 'warmup';
    if (P(L.at(-1)) > mp * 1.1) L.at(-1).user_role = 'cooldown';
    L.forEach((l) => {
      if (l.user_role === 'work' && mid.includes(l) && (P(l) > mp * 1.12 || l.duration_s < mp * 0.4)) {
        l.user_role = 'rest';
      }
    });
    if (L.filter((l) => l.user_role === 'work').length < 2) {
      L.forEach((l, i) => {
        l.user_role = i && i < L.length - 1 ? 'work' : l.user_role;
      });
    }
    return L;
  }

  // Fallback per lap automatici/non strutturati
  const mp = med(
    L.slice(2, -1)
      .map(P)
      .concat(L.length < 4 ? L.map(P) : [])
  );
  L.forEach((l) => {
    l.user_role = 'work';
  });
  if (L.length >= 5 && P(L.at(-1)) > mp * 1.08) L.at(-1).user_role = 'cooldown';
  return L;
}

// Rifinisce riscaldamento iniziale e defaticamento finale sulle corse non strutturate
export function classify(L) {
  const structured = L.some((l) => l.step != null);
  classify0(L);
  if (!structured && L.length >= 3) {
    const nw = L.length >= 4 ? 2 : 1;
    L.forEach((l, i) => {
      if (i < nw) l.user_role = 'warmup';
    });
    L.at(-1).user_role = 'cooldown';
  }
  return L;
}

// Classifica automaticamente la tipologia di allenamento (ripetute, lungo, progressivo, lento)
export function detectType(L) {
  const W = L.filter((l) => l.user_role === 'work');
  const RS = L.filter((l) => l.user_role === 'rest');
  const tot = L.reduce((s, l) => s + l.distance_m, 0);
  const dur = L.reduce((s, l) => s + l.duration_s, 0);

  if (W.length >= 3 && RS.length >= 2) {
    const md = med(W.map((l) => l.distance_m));
    const mt = med(W.map((l) => l.duration_s));
    const D = [
      [100, '100 m'],
      [200, '200 m'],
      [400, '400 m'],
      [800, '800 m'],
      [1000, '1 km'],
      [2000, '2 km'],
      [3000, '3 km']
    ];
    const byTime =
      Math.abs(mt - 240) <= 30 &&
      cvar(W.map((l) => l.duration_s)) < 0.04 &&
      cvar(W.map((l) => l.distance_m)) > 0.06;
    const hit = D.find(([d]) => Math.abs(md - d) <= d * 0.15);
    const sub = byTime ? '4 minuti' : hit ? hit[1] : null;
    return {
      macro: 'Ripetute',
      sub,
      tag: sub ? `${W.length}x${sub.replace(' ', '')}` : `${W.length} ripetute`
    };
  }

  if (tot >= 12000 || dur >= 5400) {
    return {
      macro: 'Lungo',
      sub: cvar(W.map((l) => l.avg_pace_sec_km || 0)) > 0.05 ? 'Lungo con variazioni' : 'Lungo costante'
    };
  }

  if (W.length >= 4) {
    const k = Math.max(1, Math.floor(W.length / 3));
    const pa = (a) => a.reduce((s, l) => s + (l.avg_pace_sec_km || 0), 0) / a.length;
    if (
      pa(W.slice(0, k)) > pa(W.slice(-k)) * 1.05 &&
      W.every((l, i) => !i || l.avg_pace_sec_km <= W[i - 1].avg_pace_sec_km * 1.03)
    ) {
      return { macro: 'Progressivo' };
    }
  }

  return { macro: 'Lento' };
}

// Mappa tipologia rilevata sull'ID della categoria configurata dall'utente
const ALIAS = {
  lento: ['easy run', 'lento'],
  ripetute: ['ripetute'],
  lungo: ['lungo'],
  progressivo: ['progressivo']
};

export const catFor = (d) => {
  if (!d) return null;
  const nm = ALIAS[d.macro.toLowerCase()] || [d.macro.toLowerCase()];
  const m = S.cats.find((c) => !c.parent_id && nm.includes(c.name.toLowerCase()));
  if (!m) return null;
  const x = d.sub && S.cats.find((c) => c.parent_id === m.id && c.name.toLowerCase() === d.sub.toLowerCase());
  return (x || m).id;
};
