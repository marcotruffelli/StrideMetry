// Default categories
import { S } from '../core/state.js';
import { sb } from '../core/supabase.js';
import { load } from '../data/load.js';

// Default categories and initial population function
const DEF = [
  ['Easy run', '#4C9BE8', []],
  ['Long run', '#2F5BEA', ['Steady long run', 'Long run with surges']],
  ['Progression run', '#16A37F', []],
  [
    'Intervals',
    '#E8452C',
    ['100 m', '200 m', '400 m', '800 m', '1 km', '2 km', '3 km', '4 minutes', 'Stride pace']
  ],
  ['Race/Distance test', '#111827', []],
  ['Steady-state run', '#1FD2FF', []],
  ['Threshold', '#B34700', []]
];

export async function seedCats() {
  if (S.cats.length) return;
  const {
    data: { user }
  } = await sb.auth.getUser();
  for (const [i, [n, c, subs]] of DEF.entries()) {
    const { data } = await sb
      .from('categories')
      .insert({
        user_id: user.id,
        name: n,
        color_hex: c,
        sort_order: i
      })
      .select('id')
      .single();

    if (data && subs.length) {
      await sb.from('categories').insert(
        subs.map((x, j) => ({
          user_id: user.id,
          name: x,
          color_hex: c,
          parent_id: data.id,
          sort_order: j
        }))
      );
    }
  }
  await load();
}
