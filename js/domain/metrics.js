// Metriche pulite sui lap di lavoro

// Calcola le metriche "pulite" sui soli lap di lavoro (passo, EF, falcata, deriva, recupero FC)
export function metrics(L) {
  const W = L.filter((l) => l.user_role === 'work' && l.duration_s > 0);
  if (!W.length) return null;

  const calc = (a) => {
    const T = a.reduce((s, l) => s + l.duration_s, 0);
    const D = a.reduce((s, l) => s + l.distance_m, 0);
    const w = (k) => {
      const x = a.filter((l) => l[k]);
      const t = x.reduce((s, l) => s + l.duration_s, 0);
      return t ? x.reduce((s, l) => s + l[k] * l.duration_s, 0) / t : null;
    };
    const hr = w('avg_hr');
    const cad = w('avg_cadence_spm');
    const v = D / T;
    return {
      T,
      D,
      hr,
      cad,
      pace: 1000 / v,
      stride: cad ? (v * 60) / cad : null,
      cv: cad ? cad / v : null,
      ef: hr ? (v * 60) / hr : null
    };
  };

  const m = calc(W);
  let drift = null;
  if (W.length >= 2) {
    const h = Math.ceil(W.length / 2);
    const a = calc(W.slice(0, h));
    const b = calc(W.slice(h));
    if (a.ef && b.ef) drift = ((a.ef - b.ef) / a.ef) * 100;
  }

  const dr = [];
  L.forEach((l, i) => {
    const r = L[i + 1];
    if (l.user_role === 'work' && r && r.user_role === 'rest' && l.max_hr && r.avg_hr) {
      dr.push(l.max_hr - r.avg_hr);
    }
  });
  const RS = L.filter((l) => l.user_role === 'rest' && l.avg_hr && l.duration_s > 0);
  const rt = RS.reduce((s, l) => s + l.duration_s, 0);

  return {
    dist: m.D,
    time: m.T,
    hr: m.hr,
    cad: m.cad,
    pace: m.pace,
    stride: m.stride,
    cv: m.cv,
    ef: m.ef,
    drift,
    rec_drop: dr.length ? dr.reduce((a, b) => a + b, 0) / dr.length : null,
    rec_hr: rt ? RS.reduce((s, l) => s + l.avg_hr * l.duration_s, 0) / rt : null
  };
}
