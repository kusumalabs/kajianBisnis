<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dashboard Kajian Bisnis</title>
<link rel="icon" href="favicon.ico?v=<?= filemtime(FCPATH . 'favicon.ico') ?>" sizes="any">
<link rel="icon" type="image/png" href="assets/favicon-32.png?v=<?= filemtime(FCPATH . 'assets/favicon-32.png') ?>">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<script>
// Pilihan user, atau mengikuti setelan perangkat jika belum pernah memilih
(function(){
  var t = null;
  try { t = localStorage.getItem('tema'); } catch (e) {}
  if (t !== 'dark' && t !== 'light') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
})();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link href="assets/app.css?v=<?= filemtime(FCPATH . 'assets/app.css') ?>" rel="stylesheet">
</head>
<body>
<aside class="side">
  <div class="brand"><img src="assets/logo.png" alt="ASDP" height="40"><span>Dashboard<br>Kajian Bisnis</span></div>
  <nav id="sidenav" aria-label="Menu utama"></nav>
  <div class="guest" id="guest-card" hidden>
    <b><span id="guest-ic"></span>Mode Guest</b>
    <p>Anda bisa melihat data kajian secara live. Login untuk menambah atau mengubah data.</p>
    <button type="button" class="btn primary sm" data-login>Login</button>
  </div>
</aside>

<div class="main">
  <header class="topbar">
    <div class="brand"><img src="assets/logo.png" alt="ASDP" height="34"></div>
    <span class="mode" id="mode" hidden><span id="mode-ic"></span>Mode Guest</span>
    <span class="live" id="live"></span>
    <button type="button" class="ib" id="tema"></button>
    <div id="akun"></div>
  </header>

  <main>
    <section class="hero">
      <svg class="ombak" viewBox="0 0 900 160" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
        <defs><linearGradient id="g"><stop stop-color="#00AEEF" stop-opacity="0"/><stop offset=".45" stop-color="#00AEEF"/><stop offset=".75" stop-color="#00B3BD"/><stop offset="1" stop-color="#8DC63F"/></linearGradient></defs>
        <g fill="none" stroke="url(#g)" stroke-width="2"><path d="M300 128C420 60 500 170 620 104S800 40 910 84"/><path d="M300 142C430 78 510 180 630 118S800 58 910 100"/><path d="M300 156C440 96 520 190 640 132S800 76 910 116"/><path d="M300 170C450 114 530 200 650 146S800 94 910 132"/></g>
      </svg>
      <div><h1 id="h-title"></h1><p id="h-sub"></p></div>
      <button type="button" class="btn white" id="add" hidden></button>
    </section>

    <section class="stats" id="stats" aria-label="Ringkasan data"></section>

    <section class="card" aria-label="Data">
      <div class="filters">
        <div id="cb-tahun"></div>
        <div id="cb-cabang"></div>
        <div id="cb-pelabuhan"></div>
        <div class="field cari">
          <label class="lbl" for="q" id="q-l"></label>
          <div class="search-w"><span id="q-ic"></span><input id="q" class="inp" type="search" autocomplete="off"></div>
        </div>
      </div>
      <div class="chips" id="chips" hidden></div>
      <div class="tw" id="tw" tabindex="0" role="region" aria-label="Tabel data"><table id="tbl"><thead id="thead"></thead><tbody id="tbody"></tbody></table></div>
      <div class="foot">
        <span id="info" aria-live="polite"></span>
        <nav class="pager" id="pager" aria-label="Halaman"></nav>
        <label class="sz">Baris per halaman
          <select id="size" class="inp"><option value="20">20</option><option value="50">50</option><option value="100">100</option><option value="0">Semua</option></select>
        </label>
      </div>
    </section>
  </main>
</div>

<nav id="botnav" aria-label="Menu utama"></nav>
<div class="ov" id="ov" hidden><div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="m-t"></div></div>
<div id="toasts" aria-live="polite"></div>

<datalist id="dl-cabang"></datalist>
<datalist id="dl-pelabuhan"></datalist>

<script>var SESI = <?= json_encode($sesi, JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR) ?>;</script>
<script src="assets/app.js?v=<?= filemtime(FCPATH . 'assets/app.js') ?>"></script>
</body>
</html>
