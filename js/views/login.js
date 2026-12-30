// Accesso
import { t } from '../i18n/index.js';
import { sb } from '../core/supabase.js';
import { $ } from '../utils/dom.js';

// Schermata di accesso tramite email e password
export function login() {
  $('#app').innerHTML =
    `<div class="login card"><h1>StrideMetry</h1><input id="em" type="email" placeholder="Email" autocomplete="username"><input id="pw" type="password" placeholder="Password" autocomplete="current-password"><button class="b" id="go" style="width:100%">${t('Sign in')}</button><p id="er" class="hot"></p></div>`;
  $('#go').onclick = async () => {
    const { error } = await sb.auth.signInWithPassword({ email: $('#em').value, password: $('#pw').value });
    if (error) $('#er').textContent = t('Wrong email or password.');
  };
}
