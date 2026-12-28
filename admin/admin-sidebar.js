/* Sidebar admin bersama — satu sumber untuk semua halaman admin.
   Naikkan ?v= di include tiap halaman bila file ini berubah. */
(function () {
  var MENU = [
    { section: 'Utama' },
    { label: 'Overview', icon: 'fa-chart-pie', href: 'dashboard.html#overview', page: 'overview' },
    { label: 'Semua Order', icon: 'fa-receipt', href: 'dashboard.html#orders', page: 'orders', badge: true },
    { section: 'Laporan' },
    { label: 'Produk Terlaris', icon: 'fa-hamburger', href: 'dashboard.html#laporan-produk', page: 'laporan-produk' },
    { label: 'Per Cabang', icon: 'fa-store', href: 'dashboard.html#laporan-cabang', page: 'laporan-cabang' },
    { label: 'Rush Hour', icon: 'fa-clock', href: 'dashboard.html#laporan-rushhour', page: 'laporan-rushhour' },
    { label: 'Trend Revenue', icon: 'fa-chart-line', href: 'dashboard.html#laporan-trend', page: 'laporan-trend' },
    { section: 'Kelola' },
    { label: 'Produk & Varian', icon: 'fa-boxes-stacked', href: 'produk.html' },
    { label: 'Bahan & Resep', icon: 'fa-wheat-awn', href: 'bahan.html' },
    { label: 'Promo', icon: 'fa-tag', href: 'promo.html' },
    { label: 'Cabang', icon: 'fa-code-branch', href: 'cabang.html' },
    { label: 'User & Akses', icon: 'fa-users', href: 'user.html' },
    { label: 'Konten Web', icon: 'fa-photo-film', href: 'konten.html' },
    { label: 'Pengaturan', icon: 'fa-sliders', href: 'setting.html' },
    { label: 'AI Assistant', icon: 'fa-robot', href: 'ai-assistant.html' }
  ];

  var file = (location.pathname.split('/').pop() || 'dashboard.html').toLowerCase();
  var isDashboard = file === 'dashboard.html' || file === '';
  var hashPage = (location.hash || '').replace('#', '');

  function isActive(item) {
    if (isDashboard) return item.page && item.page === (hashPage || 'overview');
    return item.href === file;
  }

  var sesiLokal = null;
  try { sesiLokal = JSON.parse(localStorage.getItem('kf_session') || 'null'); } catch (e) {}
  var identitasCache = null;
  try { identitasCache = JSON.parse(localStorage.getItem('kf_sidebar_identity') || 'null'); } catch (e) {}
  var cacheCocok = identitasCache && (!sesiLokal || !sesiLokal.username || !identitasCache.username ||
    String(identitasCache.username).toLowerCase() === String(sesiLokal.username).toLowerCase());
  var namaAwal = (cacheCocok && identitasCache.nama) || (sesiLokal && (sesiLokal.nama || sesiLokal.username)) || 'Administrator';
  var roleAwal = cacheCocok && identitasCache.roleText ? identitasCache.roleText :
    (sesiLokal ? [sesiLokal.username ? ('@' + sesiLokal.username) : '', sesiLokal.role || '', sesiLokal.idCabang ? ('Cabang: ' + sesiLokal.idCabang) : ''].filter(Boolean).join(' \u00b7 ') : 'Admin');
  var escHtml = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var html = '<aside class="sidebar" id="sidebar">' +
    '<div class="sidebar-header">' +
      '<img src="../kebab-bot.png" alt="Mas Aladin" class="sidebar-logo"/>' +
      '<div class="sidebar-brand"><h2>The Kebab Factory</h2><p>Management System</p></div>' +
    '</div>' +
    '<div class="sidebar-user">' +
      '<div class="user-avatar" id="user-avatar">' + escHtml(namaAwal[0].toUpperCase()) + '</div>' +
      '<div class="user-info"><div class="name" id="user-name">' + escHtml(namaAwal) + '</div>' +
      '<div class="role" id="user-role">' + escHtml(roleAwal || 'Admin') + '</div></div>' +
    '</div>';

  MENU.forEach(function (item) {
    if (item.section) {
      html += '<div class="nav-section">' + item.section + '</div>';
      return;
    }
    html += '<a class="nav-item' + (isActive(item) ? ' active' : '') + '" href="' + item.href + '"' +
      (item.page ? ' data-page="' + item.page + '"' : '') + '>' +
      '<i class="fas ' + item.icon + '"></i> ' + item.label +
      /* Badge order hanya di dashboard: datanya memang dimuat di sana,
         halaman lain tidak perlu fetch tambahan hanya untuk badge. */
      (item.badge && isDashboard ? '<span class="nav-badge" id="badge-pending">0</span>' : '') +
      '</a>';
  });

  html += '<div class="sidebar-footer">' +
    '<button class="btn-logout" id="btn-logout" type="button">' +
    '<i class="fas fa-right-from-bracket"></i> Keluar</button></div></aside>';

  var mount = document.getElementById('admin-sidebar');
  if (!mount) return;
  mount.innerHTML = html;

  /* Keluar: perilaku sama seperti sebelumnya di semua halaman. */
  document.getElementById('btn-logout').addEventListener('click', function () {
    if (!confirm('Yakin keluar?')) return;
    localStorage.removeItem('kf_session');
    localStorage.removeItem('kf_sidebar_identity');
    window.location.href = '../login.html';
  });

  /* Di dashboard, item Overview/Order/Laporan membuka halaman internal
     tanpa reload; di halaman lain tautan hash membawa ke dashboard. */
  if (isDashboard) {
    mount.querySelectorAll('[data-page]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (typeof window.showPage === 'function') {
          e.preventDefault();
          history.replaceState(null, '', '#' + a.getAttribute('data-page'));
          window.showPage(a.getAttribute('data-page'));
        }
      });
    });
  }

  /* Item aktif terlihat tanpa menyembunyikan logo bila tidak perlu:
     geser seminimal mungkin, hanya bila item di luar area terlihat. */
  var sidebar = document.getElementById('sidebar');
  var aktif = sidebar.querySelector('.nav-item.active');
  var pastikanAktifTerlihat = function () {
    if (!aktif) return;
    var footer = sidebar.querySelector('.sidebar-footer');
    var tinggiFooter = footer ? footer.offsetHeight : 0;
    var rectSidebar = sidebar.getBoundingClientRect();
    var rectAktif = aktif.getBoundingClientRect();
    var batasBawah = rectSidebar.bottom - tinggiFooter - 8;
    if (rectAktif.bottom > batasBawah) {
      sidebar.scrollTop += rectAktif.bottom - batasBawah;
    } else if (rectAktif.top < rectSidebar.top + 8) {
      sidebar.scrollTop -= (rectSidebar.top + 8) - rectAktif.top;
    }
  };
  pastikanAktifTerlihat();
  requestAnimationFrame(pastikanAktifTerlihat);
  window.addEventListener('load', pastikanAktifTerlihat);

  /* Identitas user: satu format di semua halaman. */
  try {
    var s = JSON.parse(localStorage.getItem('kf_session') || 'null');
    if (!s) return;
    var tampil = function (nama, username, role, cabang) {
      var n = document.getElementById('user-name'),
          r = document.getElementById('user-role'),
          a = document.getElementById('user-avatar');
      if (n) n.textContent = nama || username || 'Administrator';
      if (r) r.textContent = [username ? ('@' + username) : '', role || '',
        cabang ? ('Cabang: ' + cabang) : ''].filter(Boolean).join(' · ') || 'Admin';
      if (a) a.textContent = (nama || username || 'A')[0].toUpperCase();
      try {
        localStorage.setItem('kf_sidebar_identity', JSON.stringify({
          nama: nama || username || 'Administrator', username: username || '',
          roleText: r ? r.textContent : ''
        }));
      } catch (e) {}
    };
    if (!cacheCocok) tampil(s.nama, s.username, s.role, s.idCabang);
    if (s.sessionToken) {
      fetch('/api/proxy?action=verifySession&sessionToken=' + encodeURIComponent(s.sessionToken))
        .then(function (x) { return x.json(); })
        .then(function (d) {
          if (!d.success || !d.user) return;
          var u = d.user;
          fetch('/api/proxy?action=getCabang')
            .then(function (x) { return x.json(); })
            .then(function (c) {
              var nm = u.idCabang || s.idCabang || '';
              var f = (c.cabang || []).find(function (x) {
                return String(x.idCabang) === String(nm);
              });
              tampil(u.nama, u.username, u.role, f ? f.namaCabang : nm);
            })
            .catch(function () { tampil(u.nama, u.username, u.role, u.idCabang || s.idCabang); });
        })
        .catch(function () {});
    }
  } catch (e) {}
})();
