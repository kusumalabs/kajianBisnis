(function(){
'use strict';

var NOW = String(new Date().getFullYear());
var DS = {
  pelabuhan: { short: 'Pelabuhan', ic: 'doc', add: 'Tambah Kajian', sub: 'Kajian investasi program kerja pelabuhan, per cabang dan tahun.' },
  kapal:     { short: 'Kapal', ic: 'ship', add: 'Tambah Kajian', sub: 'Kajian investasi program kerja kapal, per tahun.' },
  users:     { short: 'Pengguna', ic: 'user', add: 'Tambah Pengguna', sub: 'Akun yang bisa login ke dashboard, beserta rolenya.' },
  roles:     { short: 'Role', ic: 'shield', add: 'Tambah Role', sub: 'Tentukan menu dan aksi yang boleh dipakai setiap role.' }
};
var GRUP = [['Dashboard', ['pelabuhan', 'kapal']], ['Pengaturan', ['users', 'roles']]];
var MENU = SESI.menu, AKSI = SESI.aksi, MENUS = Object.keys(MENU), AKSIS = Object.keys(AKSI);
var POLL_MS = 30000;   // jeda penyegaran data otomatis
function blankFilter(){ return { tahun: '', cabang: '', pelabuhan: '', q: '' }; }
var S = { ds: 'pelabuhan', user: null, akses: [], csrf: '', size: 20, page: 1, data: {}, err: {}, fs: {} };
MENUS.forEach(function(k){ S.data[k] = null; S.err[k] = ''; S.fs[k] = blankFilter(); });   // data null = belum dimuat
var $ = function(s, r){ return (r || document).querySelector(s); };
function F(){ return S.fs[S.ds]; }
function rows(){ return S.data[S.ds] || []; }
function isPel(){ return S.ds === 'pelabuhan'; }
function isKajian(ds){ ds = ds || S.ds; return ds === 'pelabuhan' || ds === 'kapal'; }
function boleh(aksi, menu){ return S.akses.indexOf((menu || S.ds) + '.' + aksi) > -1; }
function url(ds){ return (isKajian(ds) ? 'api/kajian/' : 'api/') + ds; }


/* ---------- util ---------- */
var IC = {
  chev:'<polyline points="6 9 12 15 18 9"/>',
  search:'<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  edit:'<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  trash:'<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  check:'<polyline points="20 6 9 17 4 12"/>',
  x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><rect x="9" y="10" width="6" height="5" rx="1"/>',
  info:'<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  ship:'<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/>',
  user:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  key:'<circle cx="8" cy="15" r="5"/><path d="M11.5 11.5L21 2M17 6l3 3"/>',
  eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  login:'<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>'
};
function icon(n, sz){ sz = sz || 18; return '<svg class="ic" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }
function esc(s){ return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function uniq(a){ var m = {}; a.forEach(function(v){ if (v !== '' && v !== null && v !== undefined) m[String(v)] = 1; }); return Object.keys(m).sort(function(x, y){ return x.localeCompare(y, 'id'); }); }
function nf(n, d){ return new Intl.NumberFormat('id-ID', { maximumFractionDigits: d }).format(n); }
function fmtRp(v){ if (v === null || v === '' || v === undefined) return '-'; if (typeof v !== 'number') return esc(v); return (v < 0 ? '<span class="neg">-Rp ' + nf(Math.abs(v), 2) + '</span>' : 'Rp ' + nf(v, 2)); }
function fmtPct(v){ if (v === null || v === '' || v === undefined) return '-'; return nf(v, 2) + '%'; }
function fmtPlain(v){ if (v === null || v === '' || v === undefined) return '-'; if (typeof v === 'number') return nf(v, 2); return esc(v); }
function safeUrl(u){ return /^https?:\/\/\S+$/i.test(u || ''); }
function toComma(v){ return (v === null || v === undefined || v === '') ? '' : String(v).replace('.', ','); }

function api(method, url, body){
  return fetch(url, {
    method: method,
    headers: { 'Accept': 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-CSRF-TOKEN': S.csrf },
    body: body ? JSON.stringify(body) : undefined
  }).catch(function(){ throw new Error('Tidak dapat terhubung ke server.'); }).then(function(r){
    return r.json().catch(function(){ return null; }).then(function(d){
      if (r.ok && d) return d;
      var e = new Error((d && d.message) || 'Terjadi kesalahan di server. Coba lagi.');
      // 403 tanpa pesan = token CSRF kedaluwarsa, artinya sesi di server sudah habis
      e.expired = r.status === 401 || (r.status === 403 && !(d && d.message));
      e.ditolak = r.status === 403 && !e.expired;
      throw e;
    });
  });
}
function setSesi(d){
  S.user = d.user; S.csrf = d.csrf; S.akses = d.akses;
  MENUS.forEach(function(k){ if (!boleh('lihat', k)) S.data[k] = null; });   // jangan simpan data yang aksesnya sudah dicabut
}
function segarkanSesi(){ return api('GET', 'api/sesi').then(setSesi); }
/** Menyamakan menu dan tombol dengan hak akses terbaru di server. */
function cekSesi(){
  var lama = JSON.stringify([S.user, S.akses]), login = !!S.user;
  return segarkanSesi().then(function(){
    if (JSON.stringify([S.user, S.akses]) === lama) return;
    if (login && !S.user){ closeModal(); toast('Sesi berakhir. Anda kembali ke mode guest.', 'er'); }
    go(S.ds);
  });
}
function handleErr(e){
  if (!e.expired) toast(e.message, 'er');
  if (e.expired || e.ditolak){ closeModal(); cekSesi().catch(function(){}); }
}

/* ---------- toast ---------- */
function toast(msg, type){
  var d = document.createElement('div');
  d.className = 'toast ' + (type || '');
  d.innerHTML = icon(type === 'er' ? 'info' : 'check') + '<span>' + esc(msg) + '</span>';
  $('#toasts').appendChild(d);
  setTimeout(function(){ if (d.parentNode) d.parentNode.removeChild(d); }, 4500);
}

/* ---------- modal ---------- */
var lastFocus = null;
function openModal(html, ukuran){
  lastFocus = document.activeElement;
  var sh = $('#sheet');
  sh.className = 'sheet' + (ukuran ? ' ' + ukuran : '');
  sh.innerHTML = html;
  $('#ov').hidden = false;
  var f = sh.querySelector('input:not([type=hidden]),textarea,select,button');
  if (f) setTimeout(function(){ f.focus(); }, 30);
  return sh;
}
function closeModal(){
  $('#ov').hidden = true; $('#sheet').innerHTML = '';
  if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
}
$('#ov').addEventListener('mousedown', function(e){ if (e.target === this) closeModal(); });
$('#ov').addEventListener('click', function(e){ if (e.target.closest && e.target.closest('[data-close]')) closeModal(); });
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape') closeMenus();
  if ($('#ov').hidden) return;
  if (e.key === 'Escape'){ closeModal(); return; }
  if (e.key === 'Tab'){
    var els = $('#sheet').querySelectorAll('button:not([disabled]),input,select,textarea,a[href]');
    if (!els.length) return;
    var first = els[0], last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  }
});

/* ---------- combobox (dropdown + search) ---------- */
function makeCombo(id, label, onChange){
  var root = $('#' + id);
  root.className = 'field';
  root.innerHTML = '<span class="lbl" id="' + id + '-l">' + esc(label) + '</span>' +
    '<button type="button" class="cb-btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="' + id + '-l ' + id + '-v"><span class="cb-val" id="' + id + '-v"></span>' + icon('chev') + '</button>' +
    '<div class="cb-panel" hidden><input type="text" class="cb-search" placeholder="Cari..." aria-label="Cari ' + esc(label) + '" autocomplete="off"><ul class="cb-list" role="listbox"></ul></div>';
  var btn = root.querySelector('.cb-btn'), panel = root.querySelector('.cb-panel'), search = root.querySelector('.cb-search'), list = root.querySelector('.cb-list'), valEl = root.querySelector('.cb-val');
  var c = { opts: [], value: '', shown: [], act: 0 };

  function lbl(){ for (var i = 0; i < c.opts.length; i++) if (c.opts[i].v === c.value) return c.opts[i].l; return c.opts.length ? c.opts[0].l : ''; }
  // Filter yang sedang dipakai diberi tanda supaya terlihat beda dari "Semua"
  // nilai terpilih tampil sebagai chip di bawah, di tombol cukup terbaca pembaca layar
  function show(){ valEl.innerHTML = esc(label) + (c.value !== '' ? '<span class="vh">: ' + esc(lbl()) + '</span>' : ''); btn.classList.toggle('on', c.value !== ''); }
  function paint(){
    var q = search.value.trim().toLowerCase();
    c.shown = c.opts.filter(function(o){ return !q || o.l.toLowerCase().indexOf(q) > -1; });
    if (c.act >= c.shown.length) c.act = 0;
    if (!c.shown.length){ list.innerHTML = '<li class="cb-empty" role="option" aria-disabled="true">Tidak ada hasil</li>'; return; }
    list.innerHTML = c.shown.map(function(o, i){
      return '<li role="option" data-i="' + i + '" aria-selected="' + (o.v === c.value) + '" class="' + (o.v === c.value ? 'sel ' : '') + (i === c.act ? 'act' : '') + '"><span>' + esc(o.l) + '</span>' + (o.v === c.value ? icon('check', 16) : '') + '</li>';
    }).join('');
  }
  function open(){ panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); search.value = ''; c.act = 0; paint(); search.focus(); }
  function close(){ panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  function pick(o){ if (!o) return; c.value = o.v; show(); close(); btn.focus(); onChange(o.v); }

  btn.addEventListener('click', function(){ panel.hidden ? open() : close(); });
  search.addEventListener('input', function(){ c.act = 0; paint(); });
  search.addEventListener('keydown', function(e){
    if (e.key === 'ArrowDown'){ e.preventDefault(); c.act = Math.min(c.act + 1, c.shown.length - 1); paint(); scrollAct(); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); c.act = Math.max(c.act - 1, 0); paint(); scrollAct(); }
    else if (e.key === 'Enter'){ e.preventDefault(); pick(c.shown[c.act]); }
    else if (e.key === 'Escape'){ e.stopPropagation(); close(); btn.focus(); }
  });
  function scrollAct(){ var a = list.querySelector('.act'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); }
  list.addEventListener('click', function(e){ var li = e.target.closest('li[data-i]'); if (li) pick(c.shown[Number(li.getAttribute('data-i'))]); });
  document.addEventListener('click', function(e){ if (!root.contains(e.target)) close(); });

  return {
    setOptions: function(o){ c.opts = o; show(); },
    setValue: function(v){ c.value = v; show(); }
  };
}

var cbT = makeCombo('cb-tahun', 'Tahun', function(v){ F().tahun = v; S.page = 1; render(); });
var cbC = makeCombo('cb-cabang', 'Cabang', function(v){ F().cabang = v; S.page = 1; refreshPelabuhan(); render(); });
var cbP = makeCombo('cb-pelabuhan', 'Pelabuhan', function(v){ F().pelabuhan = v; S.page = 1; render(); });
$('#q-ic').innerHTML = icon('search');

function refreshOptions(){
  if (!isKajian()) return;
  var f = F();
  var yrs = uniq(rows().map(function(r){ return r.tahun; }));
  if (yrs.indexOf(NOW) < 0) yrs.push(NOW);
  yrs.sort(function(a, b){ return Number(b) - Number(a); });
  cbT.setOptions([{ v: '', l: 'Semua Tahun' }].concat(yrs.map(function(y){ return { v: y, l: y }; })));
  cbT.setValue(f.tahun);
  if (!isPel()) return;
  var cab = uniq(rows().map(function(r){ return r.cabang; }));
  if (f.cabang && cab.indexOf(f.cabang) < 0) f.cabang = '';
  cbC.setOptions([{ v: '', l: 'Semua Cabang' }].concat(cab.map(function(y){ return { v: y, l: y }; })));
  cbC.setValue(f.cabang);
  refreshPelabuhan();
  $('#dl-cabang').innerHTML = cab.map(function(v){ return '<option value="' + esc(v) + '">'; }).join('');
  $('#dl-pelabuhan').innerHTML = uniq(rows().map(function(r){ return r.pelabuhan; })).map(function(v){ return '<option value="' + esc(v) + '">'; }).join('');
}
function refreshPelabuhan(){
  var f = F();
  var src = f.cabang ? rows().filter(function(r){ return r.cabang === f.cabang; }) : rows();
  var p = uniq(src.map(function(r){ return r.pelabuhan; }));
  if (f.pelabuhan && p.indexOf(f.pelabuhan) < 0) f.pelabuhan = '';
  cbP.setOptions([{ v: '', l: 'Semua Pelabuhan' }].concat(p.map(function(y){ return { v: y, l: y }; })));
  cbP.setValue(f.pelabuhan);
}

/* ---------- navigasi ---------- */
function navBtn(k, label){
  var on = S.ds === k;
  return '<button type="button" class="nav-i' + (on ? ' on' : '') + '" data-nav="' + k + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(DS[k].ic, 20) + '<span>' + esc(label) + '</span></button>';
}
function renderNav(){
  var bisa = function(k){ return boleh('lihat', k); };
  $('#sidenav').innerHTML = GRUP.map(function(g){
    var ks = g[1].filter(bisa);
    return ks.length ? '<div class="nav-h">' + g[0] + '</div>' + ks.map(function(k){ return navBtn(k, MENU[k]); }).join('') : '';
  }).join('');
  $('#botnav').innerHTML = MENUS.filter(bisa).map(function(k){ return navBtn(k, DS[k].short); }).join('');
}
function renderAuth(){
  var u = S.user;
  $('#guest-card').hidden = $('#mode').hidden = !!u;
  $('#akun').innerHTML = !u ? '<button type="button" class="btn primary sm" data-login>' + icon('login') + 'Login</button>' :
    '<button type="button" class="akun-b" data-menu aria-haspopup="true" aria-expanded="false" aria-label="Menu akun ' + esc(u.nama) + '"><span class="ava" aria-hidden="true">' + esc(u.nama.charAt(0).toUpperCase()) + '</span>' +
    '<span class="akun-t"><b>' + esc(u.nama) + '</b><small>' + esc(u.role) + '</small></span>' + icon('chev', 16) + '</button>' +
    '<div class="akun-m" hidden><p><b>' + esc(u.nama) + '</b><br>' + esc(u.email) + '</p>' +
    '<button type="button" data-pw>' + icon('key') + 'Ganti password</button><button type="button" data-logout>' + icon('logout') + 'Logout</button></div>';
}
function closeMenus(){
  var m = $('.akun-m'); if (!m) return;
  m.hidden = true; $('[data-menu]').setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', function(e){
  if (!e.target.closest) return;
  var b = e.target.closest('[data-nav]'), m = e.target.closest('[data-menu]');
  if (m){ var p = $('.akun-m'); p.hidden = !p.hidden; m.setAttribute('aria-expanded', String(!p.hidden)); return; }
  closeMenus();
  if (b) go(b.getAttribute('data-nav'));
  else if (e.target.closest('[data-login]')) openLogin();
  else if (e.target.closest('[data-pw]')) openPassword();
  else if (e.target.closest('[data-logout]')) api('POST', 'api/logout').then(function(d){
    setSesi(d); go(S.ds); toast('Anda telah logout dan kembali ke mode guest.');
  }).catch(handleErr);
});

function go(ds){
  if (!MENU[ds] || !boleh('lihat', ds)) ds = MENUS.filter(function(k){ return boleh('lihat', k); })[0] || 'pelabuhan';
  var ada = boleh('lihat', ds);
  S.ds = ds; S.page = 1; S.err[ds] = '';
  history.replaceState(null, '', '#' + ds);   // halaman tetap sama setelah dimuat ulang
  $('#h-title').textContent = MENU[ds];
  $('#h-sub').textContent = DS[ds].sub;
  $('#add').hidden = !boleh('tambah');
  $('#add').innerHTML = icon('plus') + '<span>' + DS[ds].add + '</span>';

  $('#cb-tahun').hidden = !isKajian();
  $('#cb-cabang').hidden = $('#cb-pelabuhan').hidden = !isPel();
  $('#stats').hidden = !isKajian();
  $('#q').value = F().q;
  $('#q-l').textContent = isKajian() ? 'Cari program kerja' : 'Cari';
  $('#q').placeholder = { users: 'Nama atau email', roles: 'Nama role' }[ds] || 'Ketik nama program kerja';

  if (!ada) S.err[ds] = 'Role Anda belum punya akses ke menu mana pun. Hubungi administrator.';
  refreshOptions(); renderNav(); renderAuth(); render();
  if (ada) load(ds);
}

/* ---------- login ---------- */
function openLogin(){
  openModal('<form id="f-login" class="login" novalidate>' +
    '<img src="assets/logo.png" alt="ASDP" height="44">' +
    '<h2 id="m-t">Login ke Dashboard</h2>' +
    '<p class="muted">Setelah login, menu dan tombol mengikuti hak akses role Anda.</p>' +
    '<div class="field"><label class="lbl" for="em">Email</label><input id="em" class="inp" type="email" autocomplete="username" aria-describedby="pw-e"></div>' +
    '<div class="field"><label class="lbl" for="pw">Password</label>' +
    '<div class="pw-wrap"><input id="pw" class="inp" type="password" autocomplete="current-password" aria-describedby="pw-e"><button type="button" class="link-btn" id="pw-t">Tampilkan</button></div></div>' +
    '<div class="err" id="pw-e" role="alert"></div>' +
    '<button type="submit" class="btn primary" id="pw-go">Login</button>' +
    '<button type="button" class="btn ghost" data-close>Lanjut sebagai guest</button></form>', 'sm');
  segarkanSesi().catch(function(){});   // halaman yang lama terbuka butuh token CSRF baru
  $('#pw-t').addEventListener('click', function(){
    var i = $('#pw'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; this.textContent = show ? 'Sembunyikan' : 'Tampilkan';
  });
  $('#f-login').addEventListener('submit', function(e){
    e.preventDefault();
    var em = $('#em').value.trim(), pw = $('#pw').value, er = $('#pw-e'), b = $('#pw-go');
    if (!em || !pw){ er.textContent = 'Email dan password wajib diisi.'; $(em ? '#pw' : '#em').focus(); return; }
    b.disabled = true; b.textContent = 'Memeriksa...';
    api('POST', 'api/login', { email: em, password: pw }).then(function(d){
      setSesi(d); closeModal(); go(S.ds); toast('Selamat datang, ' + S.user.nama + '.', 'ok');
    }).catch(function(err){
      b.disabled = false; b.textContent = 'Login';
      er.textContent = err.expired ? 'Halaman kedaluwarsa. Muat ulang lalu coba lagi.' : err.message; $('#pw').select();
    });
  });
}


/* ---------- ringkasan (mengikuti filter) ---------- */
function renderStats(all){
  if (!isKajian()) return;
  var thn = F().tahun, judul = thn ? ' tahun ' + esc(thn) : '', th = {}, h = { 'Layak': 0, 'Tidak Layak': 0, '': 0 }, n = function(k){ return uniq(all.map(function(r){ return r[k]; })).length; };
  all.forEach(function(r){ h[r.hasil || '']++; });
  var seg = [['Layak', 'ok', h['Layak']], ['Tidak Layak', 'no', h['Tidak Layak']], ['Belum diisi', 'na', h['']]];
  // Grafik tidak ikut filter tahun supaya tahun terpilih bisa dibandingkan dengan tahun lain
  filtered(true).forEach(function(r){ th[r.tahun] = (th[r.tahun] || 0) + 1; });
  // Lima tahun terbaru yang ada datanya, bukan lima tahun kalender
  var ys = Object.keys(th).sort().slice(-5), max = Math.max.apply(null, ys.map(function(y){ return th[y]; }));
  $('#stats').innerHTML =
    '<div class="stat"><h2>Total kajian' + judul + '</h2><div class="big">' + nf(all.length, 0) + '</div><p>' + (isPel() ? n('pelabuhan') + ' pelabuhan di ' + n('cabang') + ' cabang' : n('penyusun') + ' penyusun') + '</p></div>' +
    '<div class="stat"><h2>Hasil kelayakan' + judul + '</h2><div class="split" aria-hidden="true">' + seg.map(function(s){ return s[2] ? '<i class="' + s[1] + '" style="flex:' + s[2] + '"></i>' : ''; }).join('') + '</div>' +
      '<ul class="leg">' + seg.map(function(s){ return '<li><i class="' + s[1] + '"></i>' + s[0] + '<b>' + s[2] + '</b></li>'; }).join('') + '</ul></div>' +
    '<div class="stat"><h2>Kajian 5 tahun terakhir</h2>' + (ys.length ? '<div class="bars' + (ys.indexOf(thn) > -1 ? ' pilih' : '') + '">' + ys.map(function(y){
      return '<div' + (y === thn ? ' class="on"' : '') + ' title="' + y + ': ' + th[y] + ' kajian"><b>' + th[y] + '</b><i style="height:' + Math.max(3, Math.round(th[y] / max * 40)) + 'px"></i><span>' + y + '</span></div>';
    }).join('') + '</div>' : '<p>Tidak ada data</p>') + '</div>';
}

/* ---------- filter + render ---------- */
function filtered(semuaTahun){
  var f = F(), q = f.q.trim().toLowerCase();
  if (!isKajian()) return rows().filter(function(r){ return !q || (r.nama + ' ' + (r.email || '')).toLowerCase().indexOf(q) > -1; });
  return rows().filter(function(r){
    if (!semuaTahun && f.tahun && String(r.tahun) !== f.tahun) return false;
    if (isPel() && f.cabang && r.cabang !== f.cabang) return false;
    if (isPel() && f.pelabuhan && r.pelabuhan !== f.pelabuhan) return false;
    if (q && r.program.toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function cols(){
  var act = boleh('ubah') || boleh('hapus') ? [{ k: 'act', l: 'Aksi', c: 'act' }] : [];
  if (S.ds === 'users') return [{ k: 'nama', l: 'Nama', c: 'judul' }, { k: 'role', l: 'Role' }, { k: 'aktif', l: 'Status' }].concat(act);
  if (S.ds === 'roles') return [{ k: 'nama', l: 'Role', c: 'judul' }, { k: 'akses', l: 'Hak akses', c: 'wide' }, { k: 'jumlah_user', l: 'Pengguna', c: 'num' }].concat(act);
  var c = [{ k: 'no', l: 'No', c: 'num' }, { k: 'tahun', l: 'Tahun' }, { k: 'program', l: 'Program kerja', c: 'judul' }];
  if (isPel()) c.push({ k: 'pelabuhan', l: 'Pelabuhan', c: 'plb' });
  return c.concat([
    { k: 'investasi', l: 'Nilai investasi', c: 'num' }, { k: 'hasil', l: 'Hasil' }, { k: 'payback', l: 'Payback', c: 'num' },
    { k: 'npv', l: 'NPV', c: 'num' }, { k: 'irr', l: 'IRR', c: 'num' }, { k: 'wacc', l: 'WACC', c: 'num' }, { k: 'link', l: 'Link' }
  ], act);
}
function dua(atas, bawah){ return '<div class="dua"><span>' + esc(atas || '-') + '</span>' + (bawah ? '<small>' + esc(bawah) + '</small>' : '') + '</div>'; }
function ringkasAkses(r){
  if (r.master) return '<span class="badge br">' + icon('check', 14) + 'Akses penuh</span>';
  return MENUS.map(function(m){
    var a = AKSIS.filter(function(x){ return r.akses.indexOf(m + '.' + x) > -1; });
    return a.length ? '<span class="tag"><b>' + esc(MENU[m]) + '</b> ' + (a.length === AKSIS.length ? 'semua aksi' : a.map(function(x){ return AKSI[x].toLowerCase(); }).join(', ')) + '</span>' : '';
  }).join('') || '<span class="muted">Belum ada akses</span>';
}
function tombolAksi(r){
  if (r.terkunci) return '<span class="kunci" title="' + (r.master ? 'Role master selalu punya akses penuh' : 'Aksesnya melebihi akses Anda') + '">' + icon('lock', 16) + 'Terkunci</span>';
  var nama = esc(r.program || r.nama), h = '', diri = S.ds === 'users' && S.user && r.id === S.user.id;
  if (boleh('ubah')) h += S.ds === 'roles' ? '<button type="button" class="btn ghost sm" data-act="edit" data-row="' + r.id + '" aria-label="Edit akses ' + nama + '">' + icon('edit', 16) + 'Edit akses</button>'
    : '<button type="button" class="ib" data-act="edit" data-row="' + r.id + '" title="Ubah" aria-label="Ubah ' + nama + '">' + icon('edit') + '</button>';
  if (boleh('hapus') && !diri) h += '<button type="button" class="ib del" data-act="del" data-row="' + r.id + '" title="Hapus" aria-label="Hapus ' + nama + '">' + icon('trash') + '</button>';
  return '<div class="aksi">' + h + '</div>';
}
function cell(k, r){
  switch (k){
    case 'nama': return dua(r.nama, r.email || r.keterangan);
    case 'program': return dua(r.program, r.penyusun && 'Penyusun: ' + r.penyusun);
    case 'pelabuhan': return dua(r.pelabuhan, r.cabang && 'Cabang ' + r.cabang);
    case 'akses': return ringkasAkses(r);
    case 'aktif': return r.aktif ? '<span class="badge ok">' + icon('check', 14) + 'Aktif</span>' : '<span class="badge na">Nonaktif</span>';
    case 'investasi': case 'npv': return fmtRp(r[k]);
    case 'irr': case 'wacc': return fmtPct(r[k]);
    case 'payback': return fmtPlain(r[k]);
    case 'hasil':
      if (r.hasil === 'Layak') return '<span class="badge ok">' + icon('check', 14) + 'Layak</span>';
      if (r.hasil === 'Tidak Layak') return '<span class="badge no">' + icon('x', 14) + 'Tidak Layak</span>';
      return '-';
    case 'link': return safeUrl(r.link) ? '<a href="' + esc(r.link) + '" target="_blank" rel="noopener noreferrer" aria-label="Buka dokumen ' + esc(r.program) + '">Buka</a>' : '-';
    case 'act': return tombolAksi(r);
    default: return (r[k] === '' || r[k] === null || r[k] === undefined) ? '-' : esc(r[k]);
  }
}
function render(){
  var cs = cols(), f = F();
  renderChips(f);
  $('#thead').innerHTML = '<tr>' + cs.map(function(c){ return '<th scope="col" class="' + (c.c || '') + '">' + c.l + '</th>'; }).join('') + '</tr>';
  if (S.data[S.ds] === null){
    $('#tbody').innerHTML = '<tr><td colspan="' + cs.length + '" class="empty">' + esc(S.err[S.ds] || 'Memuat data...') + '</td></tr>';
    $('#info').textContent = $('#stats').innerHTML = $('#pager').innerHTML = '';
    return;
  }
  var all = filtered(), total = all.length;
  var size = S.size === 0 ? (total || 1) : S.size;
  var pages = Math.max(1, Math.ceil(total / size));
  if (S.page > pages) S.page = pages;
  var start = (S.page - 1) * size, slice = all.slice(start, start + size);
  if (!total){
    $('#tbody').innerHTML = '<tr><td colspan="' + cs.length + '" class="empty">' + (rows().length ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada data.') + '</td></tr>';
    $('#info').textContent = '0 data';
  } else {
    $('#tbody').innerHTML = slice.map(function(r){
      return '<tr>' + cs.map(function(c){
        var isi = cell(c.k, r);
        return '<td data-label="' + c.l + '" class="' + (c.c || '') + (isi === '-' ? ' nil' : '') + '">' + isi + '</td>';
      }).join('') + '</tr>';
    }).join('');
    $('#info').textContent = 'Menampilkan ' + (start + 1) + '-' + (start + slice.length) + ' dari ' + total + ' data';
  }
  renderStats(all); renderPager(pages);
}

function renderPager(pages){
  var el = $('#pager');
  if (pages <= 1 || S.size === 0){ el.innerHTML = ''; return; }
  var h = '<button type="button" class="pg" data-p="' + (S.page - 1) + '"' + (S.page === 1 ? ' disabled' : '') + ' aria-label="Halaman sebelumnya">Sebelumnya</button>';
  var set = {}; set[1] = 1; set[pages] = 1;
  for (var i = S.page - 2; i <= S.page + 2; i++) if (i >= 1 && i <= pages) set[i] = 1;
  var prev = 0;
  Object.keys(set).map(Number).sort(function(a, b){ return a - b; }).forEach(function(p){
    if (prev && p - prev > 1) h += '<span class="pg" style="border:0;background:none;cursor:default">...</span>';
    h += '<button type="button" class="pg' + (p === S.page ? ' on' : '') + '" data-p="' + p + '"' + (p === S.page ? ' aria-current="page"' : '') + '>' + p + '</button>';
    prev = p;
  });
  h += '<button type="button" class="pg" data-p="' + (S.page + 1) + '"' + (S.page === pages ? ' disabled' : '') + ' aria-label="Halaman berikutnya">Berikutnya</button>';
  el.innerHTML = h;
}
$('#pager').addEventListener('click', function(e){
  var b = e.target.closest('[data-p]'); if (!b || b.disabled) return;
  S.page = Number(b.getAttribute('data-p')); render();
  $('#tw').scrollTop = 0; $('#tw').scrollIntoView();
});
$('#size').addEventListener('change', function(){ S.size = Number(this.value); S.page = 1; render(); });
var qT;
$('#q').addEventListener('input', function(){ var v = this.value; clearTimeout(qT); qT = setTimeout(function(){ F().q = v; S.page = 1; render(); }, 200); });
/* chip filter aktif: klik x untuk menghapus satu filter, atau hapus semua */
var CHIP = { tahun: 'Tahun', cabang: 'Cabang', pelabuhan: 'Pelabuhan' };
function renderChips(f){
  var ks = Object.keys(CHIP).filter(function(k){ return f[k]; });
  $('#chips').hidden = !ks.length;
  $('#chips').innerHTML = ks.map(function(k){
    var t = CHIP[k] + ': ' + f[k];
    return '<button type="button" class="chip" data-k="' + k + '" aria-label="Hapus filter ' + esc(t) + '">' + esc(t) + icon('x', 14) + '</button>';
  }).join('') + (ks.length > 1 ? '<button type="button" class="chip-all" data-k="*">Hapus semua</button>' : '');
}
$('#chips').addEventListener('click', function(e){
  var b = e.target.closest('[data-k]'); if (!b) return;
  var k = b.getAttribute('data-k');
  if (k === '*') S.fs[S.ds] = blankFilter(); else F()[k] = '';
  if (k === '*') $('#q').value = '';
  S.page = 1; refreshOptions(); render();
  var n = $('#chips').querySelector('.chip'); (n || $('#q')).focus();
});

/* ---------- tabel: aksi ---------- */
var FORM = { pelabuhan: openForm, kapal: openForm, users: openUser, roles: openRole };
$('#tbody').addEventListener('click', function(e){
  var b = e.target.closest('[data-act]'); if (!b) return;
  var id = Number(b.getAttribute('data-row')), r = rows().filter(function(x){ return x.id === id; })[0];
  if (r) (b.getAttribute('data-act') === 'edit' ? FORM[S.ds] : openDelete)(r);
});
$('#add').addEventListener('click', function(){ FORM[S.ds](null); });

/* ---------- form tambah / edit ---------- */
function fld(id, label, val, o){
  o = o || {};
  var inp;
  if (o.area) inp = '<textarea id="' + id + '" class="inp" ' + (o.req ? 'aria-required="true"' : '') + ' aria-describedby="' + id + '-e">' + esc(val) + '</textarea>';
  else if (o.select) inp = '<select id="' + id + '" class="inp"' + (o.req ? ' aria-required="true"' : '') + ' aria-describedby="' + id + '-e">' + o.select.map(function(p){ return '<option value="' + p[0] + '"' + (String(val) === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select>';
  else inp = '<input id="' + id + '" class="inp" type="' + (o.type || 'text') + '" value="' + esc(val) + '"' + (o.list ? ' list="' + o.list + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.req ? ' aria-required="true"' : '') + ' aria-describedby="' + id + '-e" autocomplete="' + (o.ac || 'off') + '">';
  return '<div class="field' + (o.full ? ' full' : '') + '"><label class="lbl" for="' + id + '">' + esc(label) + (o.req ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</label>' + inp + '<div class="err" id="' + id + '-e" role="alert"></div></div>';
}
function openForm(r){
  var e = !!r, ds = S.ds, pel = ds === 'pelabuhan'; r = r || {};
  var baru = e ? 0 : 1;   // data lama dari Excel boleh disimpan walau belum lengkap
  var title = (e ? 'Ubah Kajian ' : 'Tambah Kajian ') + DS[ds].short;
  openModal('<form id="f-data" novalidate>' +
    '<div class="sh-h"><h2 id="m-t">' + title + '</h2><button type="button" class="ib" data-close aria-label="Tutup">' + icon('x', 20) + '</button></div>' +
    '<p class="muted">Kolom bertanda <span class="req">*</span> wajib diisi.</p>' +
    '<div class="fgrid">' +
    fld('d-tahun', 'Tahun', e ? r.tahun : NOW, { req: 1, mode: 'numeric' }) +
    fld('d-hasil', 'Hasil Kelayakan', r.hasil || '', { req: baru, select: [['', 'Pilih...'], ['Layak', 'Layak'], ['Tidak Layak', 'Tidak Layak']] }) +
    (pel ? fld('d-cabang', 'Cabang', r.cabang || '', { req: baru, list: 'dl-cabang' }) +
           fld('d-pelabuhan', 'Pelabuhan', r.pelabuhan || '', { req: baru, list: 'dl-pelabuhan' }) : '') +
    fld('d-program', 'Program Kerja', r.program || '', { req: 1, area: 1, full: 1 }) +
    fld('d-penyusun', 'Penyusun', r.penyusun || '', { req: baru }) +
    fld('d-investasi', 'Nilai Investasi (Rp)', toComma(r.investasi), { mode: 'decimal', ph: 'contoh: 250000000000' }) +
    fld('d-payback', 'Payback Periode', toComma(r.payback), { ph: 'contoh: 7,5' }) +
    fld('d-npv', 'NPV (Rp)', toComma(r.npv), { mode: 'decimal' }) +
    fld('d-irr', 'IRR (%)', toComma(r.irr), { mode: 'decimal', ph: 'contoh: 13,25' }) +
    fld('d-wacc', 'WACC (%)', toComma(r.wacc), { mode: 'decimal', ph: 'contoh: 9,5' }) +
    fld('d-link', 'Link', r.link || '', { full: 1, ph: 'https://...' }) +
    '</div>' +
    '<div class="sh-f"><button type="button" class="btn ghost" data-close>Batal</button><button type="submit" class="btn primary" id="d-go">' + (e ? 'Simpan Perubahan' : 'Simpan') + '</button></div></form>');

  $('#f-data').addEventListener('submit', function(ev){
    ev.preventDefault();
    var v = function(id){ return $('#' + id).value.trim(); };
    var keys = ['tahun', 'hasil', 'program', 'penyusun', 'investasi', 'npv', 'irr', 'wacc', 'link', 'payback'];
    if (pel) keys.push('cabang', 'pelabuhan');
    var p = {};
    keys.forEach(function(k){ p[k] = v('d-' + k); });
    var errs = {}, numRe = /^[-+]?[\d.,]+$/;
    if (!/^\d{4}$/.test(p.tahun)) errs['d-tahun'] = 'Isi tahun 4 digit.';
    if (baru && !p.hasil) errs['d-hasil'] = 'Pilih hasil kelayakan.';
    if (baru && pel && !p.cabang) errs['d-cabang'] = 'Cabang wajib diisi.';
    if (baru && pel && !p.pelabuhan) errs['d-pelabuhan'] = 'Pelabuhan wajib diisi.';
    if (!p.program) errs['d-program'] = 'Program Kerja wajib diisi.';
    if (baru && !p.penyusun) errs['d-penyusun'] = 'Penyusun wajib diisi.';
    if (p.investasi && !numRe.test(p.investasi.replace(/rp|\s/ig, ''))) errs['d-investasi'] = 'Isi dengan angka.';
    ['npv', 'irr', 'wacc'].forEach(function(k){ if (p[k] && !numRe.test(p[k].replace(/%|rp|\s/ig, ''))) errs['d-' + k] = 'Isi dengan angka.'; });
    if (p.link && !safeUrl(p.link)) errs['d-link'] = 'Link harus diawali http:// atau https://';
    keys.forEach(function(k){
      var id = 'd-' + k; $('#' + id + '-e').textContent = errs[id] || ''; $('#' + id).setAttribute('aria-invalid', errs[id] ? 'true' : 'false');
    });
    var bad = Object.keys(errs);
    if (bad.length){ $('#' + bad[0]).focus(); return; }
    var btn = $('#d-go'); btn.disabled = true; btn.textContent = 'Menyimpan...';
    api(e ? 'PUT' : 'POST', url(ds) + (e ? '/' + r.id : ''), p).then(function(rs){
      S.data[ds] = rs; closeModal(); refreshOptions(); render();
      toast(e ? 'Data berhasil diperbarui.' : 'Data berhasil ditambahkan.', 'ok');
    }).catch(function(err){ btn.disabled = false; btn.textContent = e ? 'Simpan Perubahan' : 'Simpan'; handleErr(err); });
  });
}

/* ---------- hapus ---------- */
function openDelete(r){
  var ds = S.ds;
  var meta = esc([r.email, r.role, r.keterangan, r.pelabuhan, r.cabang, r.tahun].filter(Boolean).join(' - '));
  openModal('<div class="sh-h"><h2 id="m-t">Hapus ' + ({ users: 'pengguna', roles: 'role' }[ds] || 'kajian') + ' ini?</h2><button type="button" class="ib" data-close aria-label="Tutup">' + icon('x', 20) + '</button></div>' +
    '<p>Data berikut akan dihapus permanen:</p>' +
    '<p style="margin-top:8px;font-weight:600">' + esc(r.program || r.nama) + '</p>' +
    '<p class="muted">' + meta + '</p>' +
    '<div class="sh-f"><button type="button" class="btn ghost" data-close>Batal</button><button type="button" class="btn danger" id="del-go">' + icon('trash') + 'Ya, Hapus</button></div>', 'sm');
  $('#del-go').addEventListener('click', function(){
    var b = this; b.disabled = true; b.textContent = 'Menghapus...';
    api('DELETE', url(ds) + '/' + r.id).then(function(rs){
      S.data[ds] = rs; closeModal(); refreshOptions(); render(); toast('Data berhasil dihapus.', 'ok');
    }).catch(function(err){ b.disabled = false; b.innerHTML = icon('trash') + 'Ya, Hapus'; handleErr(err); });
  });
}

/* ---------- user, role & password ---------- */
function formSederhana(judul, isi, kirim){
  openModal('<form id="f-x" novalidate><div class="sh-h"><h2 id="m-t">' + judul + '</h2><button type="button" class="ib" data-close aria-label="Tutup">' + icon('x', 20) + '</button></div>' +
    '<div class="fgrid">' + isi + '</div><div class="err" id="x-e" role="alert" style="margin-top:12px"></div>' +
    '<div class="sh-f"><button type="button" class="btn ghost" data-close>Batal</button><button type="submit" class="btn primary" id="x-go">Simpan</button></div></form>');
  $('#f-x').addEventListener('submit', function(ev){
    ev.preventDefault();
    var b = $('#x-go'); b.disabled = true; $('#x-e').textContent = '';
    kirim().catch(function(err){
      b.disabled = false;
      if (err.expired || err.ditolak) handleErr(err); else $('#x-e').textContent = err.message;
    });
  });
}
function simpanAkun(ds, r, p, pesan){
  return api(r ? 'PUT' : 'POST', url(ds) + (r ? '/' + r.id : ''), p).then(function(rs){
    S.data[ds] = rs; closeModal(); render(); toast(pesan, 'ok');
    return cekSesi().catch(function(){});   // akun atau role sendiri bisa ikut berubah
  });
}
function openUser(r){
  var u = r || { nama: '', email: '', role_id: '', aktif: 1 };
  api('GET', 'api/users/role').then(function(rs){
    formSederhana(r ? 'Ubah Pengguna' : 'Tambah Pengguna',
      fld('u-nama', 'Nama', u.nama, { req: 1 }) +
      fld('u-email', 'Email', u.email, { req: 1, type: 'email' }) +
      fld('u-role_id', 'Role', u.role_id, { req: 1, select: [['', 'Pilih role...']].concat(rs.map(function(x){ return [String(x.id), esc(x.nama)]; })) }) +
      fld('u-aktif', 'Status', u.aktif, { req: 1, select: [['1', 'Aktif'], ['0', 'Nonaktif: tidak bisa login']] }) +
      fld('u-password', r ? 'Password baru (kosongkan jika tetap)' : 'Password (minimal 8 karakter)', '', { req: !r, type: 'password', ac: 'new-password', full: 1 }),
      function(){
        var p = {};
        ['nama', 'email', 'role_id', 'aktif', 'password'].forEach(function(k){ p[k] = $('#u-' + k).value; });
        return simpanAkun('users', r, p, 'Pengguna berhasil disimpan.');
      });
  }).catch(handleErr);
}
function openRole(r){
  var x = r || { nama: '', keterangan: '', akses: ['pelabuhan.lihat', 'kapal.lihat'] };
  formSederhana(r ? 'Edit Role dan Akses' : 'Tambah Role',
    fld('r-nama', 'Nama role', x.nama, { req: 1 }) +
    fld('r-ket', 'Keterangan', x.keterangan, {}) +
    '<div class="full"><h3>Hak akses</h3><p class="muted">Aksi yang dicentang boleh dipakai role ini. Yang tidak dicentang ditolak.</p>' +
    '<table class="mx"><thead><tr><th scope="col">Menu</th>' + AKSIS.map(function(a){ return '<th scope="col">' + AKSI[a] + '</th>'; }).join('') + '<th scope="col">Semua</th></tr></thead><tbody>' +
    MENUS.map(function(m){
      return '<tr><th scope="row">' + esc(MENU[m]) + '</th>' + AKSIS.map(function(a){
        var k = m + '.' + a;
        return '<td><label><input type="checkbox" data-k="' + k + '" aria-label="' + esc(MENU[m]) + ': ' + AKSI[a] + '"' + (x.akses.indexOf(k) > -1 ? ' checked' : '') + (boleh(a, m) ? '' : ' disabled') + '></label></td>';
      }).join('') + '<td><label><input type="checkbox" data-semua aria-label="' + esc(MENU[m]) + ': semua aksi"></label></td></tr>';
    }).join('') + '</tbody></table></div>',
    function(){
      var a = [].map.call(document.querySelectorAll('.mx [data-k]:checked'), function(c){ return c.getAttribute('data-k'); });
      return simpanAkun('roles', r, { nama: $('#r-nama').value, keterangan: $('#r-ket').value, akses: a }, 'Role berhasil disimpan.');
    });
  [].forEach.call(document.querySelectorAll('.mx tbody tr'), function(tr){
    var cs = [].slice.call(tr.querySelectorAll('[data-k]:not([disabled])')), semua = $('[data-semua]', tr), lihat = $('[data-k$=".lihat"]', tr);
    function sinkron(){ var n = tr.querySelectorAll('[data-k]:checked').length; semua.checked = n === AKSIS.length; semua.indeterminate = n > 0 && n < AKSIS.length; }
    semua.disabled = !cs.length;
    tr.addEventListener('change', function(e){
      var c = e.target;
      if (c === semua){ var isi = cs.some(function(y){ return !y.checked; }); cs.forEach(function(y){ y.checked = isi; }); }
      else if (c === lihat && !c.checked) cs.forEach(function(y){ y.checked = false; });   // aksi lain butuh menu yang terlihat
      else if (c.checked) lihat.checked = true;
      sinkron();
    });
    sinkron();
  });
}
function openPassword(){
  formSederhana('Ganti Password',
    fld('p-lama', 'Password lama', '', { req: 1, type: 'password', ac: 'current-password', full: 1 }) +
    fld('p-baru', 'Password baru (minimal 8 karakter)', '', { req: 1, type: 'password', ac: 'new-password', full: 1 }),
    function(){
      return api('POST', 'api/password', { password_lama: $('#p-lama').value, password: $('#p-baru').value }).then(function(d){
        setSesi(d); closeModal(); toast('Password berhasil diganti.', 'ok');
      });
    });
}

/* ---------- tema (nilai awal dipasang di <head> supaya tidak berkedip) ---------- */
function setTema(t){
  var label = t === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
  document.documentElement.dataset.theme = t;
  $('#tema').innerHTML = icon(t === 'dark' ? 'sun' : 'moon', 20);
  $('#tema').title = label; $('#tema').setAttribute('aria-label', label);
}
$('#tema').addEventListener('click', function(){
  var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTema(t);
  try { localStorage.setItem('tema', t); } catch (e) {}
});
setTema(document.documentElement.dataset.theme);

/* ---------- init ---------- */
function live(ok, teks){ $('#live').className = 'live' + (ok ? '' : ' mati'); $('#live').textContent = teks; }
function load(ds){
  return api('GET', url(ds)).then(function(rs){
    if (!boleh('lihat', ds)) return;
    live(true, 'Live, diperbarui ' + new Date().toLocaleTimeString('id-ID'));
    if (JSON.stringify(rs) === JSON.stringify(S.data[ds])) return;
    S.data[ds] = rs;
    if (ds === S.ds){ refreshOptions(); render(); }
  }).catch(function(err){
    if (err.expired || err.ditolak){ cekSesi().catch(function(){}); return; }
    live(false, 'Gagal memperbarui data');
    S.err[ds] = 'Gagal memuat data: ' + err.message;
    if (ds === S.ds && S.data[ds] === null) render();
  });
}
setSesi(SESI);
$('#guest-ic').innerHTML = $('#mode-ic').innerHTML = icon('eye');
go(location.hash.slice(1));
setInterval(function(){
  if (document.hidden) return;
  (S.user ? cekSesi().catch(function(){}) : Promise.resolve()).then(function(){ if (boleh('lihat')) load(S.ds); });
}, POLL_MS);
})();
