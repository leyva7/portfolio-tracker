/* ---------- «i» buttons: the long explanations live in a sheet, not inside the cards ---------- */
const INFO = {};
/** A small «i» button that opens `html` in a sheet titled `title`. The key is a hash of the content, so re-renders reuse it. */
function ib(title, html) {
  let h = 0; const s = title + '|' + html; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const k = 'i' + (h >>> 0).toString(36); INFO[k] = { title, html };
  return `<button type="button" class="ibtn" data-info="${k}" aria-label="More information: ${esc(title)}" title="More information">i</button>`;
}
function openInfo(k) {
  const x = INFO[k]; if (!x) return;
  openModal(`<div class="panel-h"><h2>${esc(x.title)}</h2><button class="btn ghost" type="button" data-close>Close</button></div><div class="info-body">${x.html}</div>`);
}
