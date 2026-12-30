// Regole di allenamento
// Facili: Easy run e Lungo senza variazioni. Tutte le altre categorie sono intense.
export function isHard(cats, id) {
  const c = cats.find((x) => x.id === id);
  if (!c) return false;
  const m = (cats.find((x) => x.id === c.parent_id) || c).name.toLowerCase();
  const long = m === 'lungo' && c.name.toLowerCase() !== 'lungo con variazioni';
  return !(long || m === 'easy run' || m === 'lento');
}
