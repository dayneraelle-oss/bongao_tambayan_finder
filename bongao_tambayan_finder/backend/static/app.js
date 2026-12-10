/* Shared fetch helpers: token in localStorage, JSON by default, FormData as-is. */
function token() { return localStorage.getItem('tf_token'); }
function user() { try { return JSON.parse(localStorage.getItem('tf_user')); } catch { return null; } }
function saveSession(tok, u) {
  localStorage.setItem('tf_token', tok);
  localStorage.setItem('tf_user', JSON.stringify(u));
  paintNav();
}
function logout() { localStorage.removeItem('tf_token'); localStorage.removeItem('tf_user'); location.href = '/home'; }
function paintNav() {
  const u = user();
  document.getElementById('nav-login').style.display = u ? 'none' : '';
  document.getElementById('nav-register').style.display = u ? 'none' : '';
  document.getElementById('nav-logout').style.display = u ? '' : 'none';
  if (u) document.getElementById('nav-user').textContent = u.name;
}
function requireAuth() { if (!token()) location.href = '/login'; }
async function api(path, opts = {}) {
  const headers = {...(opts.headers || {})};
  if (!(opts.body instanceof FormData) && opts.body && !headers['Content-Type'])
    headers['Content-Type'] = 'application/json';
  const r = await fetch(path, {...opts, headers});
  return r.json();
}
async function apiAuth(path, opts = {}) {
  return api(path, {...opts, headers: {...(opts.headers || {}), Authorization: 'Bearer ' + token()}});
}
function escapeHTML(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function cardHTML(b) {
  return `<div class="card">
    ${b.image ? `<img src="/${b.image}" alt="">` : ''}
    <h3><a href="/business/${b.id}">${escapeHTML(b.name)}</a></h3>
    <p>★ ${b.avg_rating} (${b.total_reviews}) · ${escapeHTML(b.category)} · ${escapeHTML(b.barangay || '')}</p>
  </div>`;
}
document.getElementById('nav-logout')?.addEventListener('click', (e) => { e.preventDefault(); logout(); });
paintNav();
