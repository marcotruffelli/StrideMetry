// Utility DOM
// Utility DOM e escape HTML per prevenire XSS nei contenuti dinamici
export const $ = (s) => document.querySelector(s);

export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"]/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
      })[c]
  );
