// Entrance point
import { render } from './core/router.js';
import { sb } from './core/supabase.js';
import { load } from './data/load.js';
import { autoSync } from './services/sync.js';
import { applyTheme } from './ui/theme.js';
import { login } from './views/login.js';

applyTheme();

// Responds to authentication changes by loading data or displaying the login screen
sb.auth.onAuthStateChange(async (_, s) => {
  if (s) {
    await load();
    render();
    autoSync();
  } else {
    login();
  }
});
