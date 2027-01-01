// Comparison Item: Periods or Runs
import { S } from '../../core/state.js';
import { runCompare } from './corse.js';
import { modeToggle } from './mode-toggle.js';
import { compare } from './periodi.js';

export function cmpView() {
  if (S.cmode === 'runs') {
    runCompare();
  } else {
    compare();
    modeToggle();
  }
}
