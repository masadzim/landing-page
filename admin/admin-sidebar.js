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
  /* Cache identitas final (dari verifySession) diikat ke pemilik sesi
     (userId/username) agar tidak menampilkan identitas user lain.
     Cache lama tanpa owner diterima hanya bila username-nya cocok sesi. */
  var kunciSesi = sesiLokal && String(sesiLokal.userId || sesiLokal.username || '').toLowerCase();
  var cacheCocok = !!(identitasCache && kunciSesi && (
    (identitasCache.owner && String(identitasCache.owner).toLowerCase() === kunciSesi) ||
    (!identitasCache.owner && identitasCache.username &&
     String(identitasCache.username).toLowerCase() === kunciSesi)));
  var usernameAwal = sesiLokal && (sesiLokal.username || sesiLokal.userId);
  /* Cache final didahulukan: kf_session tidak menyimpan nama lengkap,
     jadi render dari sesi ('admin') lalu diganti backend ('Administrator')
     adalah kedip yang diperbaiki di sini. Tanpa cache (kunjungan pertama)
     tampilkan sesi apa adanya; setelah verifySession sukses cache terisi. */
  var namaAwal = (cacheCocok && identitasCache.nama) ||
    (sesiLokal && (sesiLokal.nama || usernameAwal)) || 'Administrator';
  var roleAwal = (cacheCocok && identitasCache.roleText) || (sesiLokal ?
    [usernameAwal ? ('@' + usernameAwal) : '', sesiLokal.role ? String(sesiLokal.role).toUpperCase() : '',
     sesiLokal.idCabang ? ('Cabang: ' + sesiLokal.idCabang) : ''].filter(Boolean).join(' \u00b7 ') : 'Admin');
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
    '</div>' +
    '<nav class="sidebar-scroll" id="sidebar-scroll" aria-label="Menu admin">';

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

  html += '</nav><div class="sidebar-footer">' +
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

  /* Item aktif terlihat: scroll hanya di dalam area menu (.sidebar-scroll),
     footer Keluar berada di luar area scroll sehingga tidak menimpa item. */
  var aktif = document.querySelector('#sidebar-scroll .nav-item.active');
  var pastikanAktifTerlihat = function () {
    if (aktif) aktif.scrollIntoView({ block: 'nearest' });
  };
  pastikanAktifTerlihat();
  requestAnimationFrame(pastikanAktifTerlihat);
  window.addEventListener('load', pastikanAktifTerlihat);


  /* ── Swipe sidebar (mobile): geser kanan dari tepi kiri membuka,
     geser kiri menutup, drag mengikuti jari + overlay mengikuti.
     Hanya gerakan horizontal dominan yang diambil alih; scroll
     vertikal konten/menu tidak diganggu. Hamburger tetap bekerja
     (overlay disinkronkan dari class .open). Desktop tidak berubah. */
  var sidebarEl = document.getElementById('sidebar');
  var overlayEl = document.createElement('div');
  overlayEl.className = 'sidebar-overlay';
  overlayEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(overlayEl);

  function sinkronOverlay() {
    overlayEl.classList.toggle('tampil',
      window.innerWidth <= 768 && sidebarEl.classList.contains('open'));
  }
  overlayEl.addEventListener('click', function () {
    sidebarEl.classList.remove('open');
  });
  if (window.MutationObserver) {
    new MutationObserver(sinkronOverlay)
      .observe(sidebarEl, { attributes: true, attributeFilter: ['class'] });
  }
  window.addEventListener('resize', sinkronOverlay);
  sinkronOverlay();

  /* Keputusan akhir gesture, dipisah agar mudah diuji:
     flick cepat menang; selain itu threshold 60px / posisi separuh. */
  function keputusanSwipe(dx, dy, lebar, terbuka, durasiMs) {
    if (Math.abs(dy) > Math.abs(dx)) return terbuka; /* vertikal: jangan ubah */
    var kecepatan = durasiMs > 0 ? dx / durasiMs : 0;
    if (kecepatan > 0.35) return true;
    if (kecepatan < -0.35) return false;
    if (!terbuka) return dx > 60 || dx > lebar / 2;
    return !(dx < -60 || dx < -lebar / 2);
  }
  window.kfKeputusanSwipe = keputusanSwipe;

  var geser = null;
  document.addEventListener('touchstart', function (e) {
    if (window.innerWidth > 768 || e.touches.length !== 1) { geser = null; return; }
    var t = e.touches[0];
    var terbuka = sidebarEl.classList.contains('open');
    /* Tertutup: hanya mulai dari tepi kiri 24px agar tidak merebut
       swipe horizontal konten (tabel, carousel, dsb). */
    if (!terbuka && t.clientX > 24) { geser = null; return; }
    geser = {
      x0: t.clientX, y0: t.clientY, dx: 0, dy: 0,
      terbuka: terbuka, terkunci: false, batal: false,
      mulai: Date.now(), lebar: sidebarEl.offsetWidth || 260
    };
  }, { passive: true });

  document.addEventListener('touchmove', function (e) {
    if (!geser || e.touches.length !== 1) return;
    var t = e.touches[0];
    geser.dx = t.clientX - geser.x0;
    geser.dy = t.clientY - geser.y0;
    if (!geser.terkunci && !geser.batal) {
      if (Math.abs(geser.dy) > 10 && Math.abs(geser.dy) >= Math.abs(geser.dx)) {
        geser.batal = true; /* scroll vertikal menang */
        return;
      }
      if (Math.abs(geser.dx) > 8 && Math.abs(geser.dx) > Math.abs(geser.dy)) {
        geser.terkunci = true;
        sidebarEl.classList.add('sedang-geser');
        overlayEl.classList.add('sedang-geser');
      } else {
        return;
      }
    }
    if (geser.batal || !geser.terkunci) return;
    e.preventDefault(); /* horizontal dominan: jangan ikut scroll */
    var dasar = geser.terbuka ? 0 : -geser.lebar;
    var posisi = Math.max(-geser.lebar, Math.min(0, dasar + geser.dx));
    sidebarEl.style.transform = 'translateX(' + posisi + 'px)';
    var rasio = 1 + posisi / geser.lebar;
    overlayEl.style.opacity = String(rasio);
    overlayEl.style.pointerEvents = rasio > 0.02 ? 'auto' : 'none';
    overlayEl.classList.toggle('tampil', rasio > 0.02);
  }, { passive: false });

  function akhiriGeser() {
    if (!geser) return;
    var g = geser;
    geser = null;
    if (!g.terkunci) return;
    var buka = keputusanSwipe(g.dx, g.dy, g.lebar, g.terbuka, Date.now() - g.mulai);
    sidebarEl.classList.remove('sedang-geser');
    overlayEl.classList.remove('sedang-geser');
    sidebarEl.style.transform = '';
    overlayEl.style.opacity = '';
    overlayEl.style.pointerEvents = '';
    sidebarEl.classList.toggle('open', buka);
    sinkronOverlay();
    /* Drag yang berakhir di atas item menu tidak boleh ikut mengkliknya. */
    if (Math.abs(g.dx) > 10) {
      var tahanKlik = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        document.removeEventListener('click', tahanKlik, true);
      };
      document.addEventListener('click', tahanKlik, true);
      setTimeout(function () {
        document.removeEventListener('click', tahanKlik, true);
      }, 350);
    }
  }
  document.addEventListener('touchend', akhiriGeser, { passive: true });
  document.addEventListener('touchcancel', akhiriGeser, { passive: true });

  /* Identitas user: satu format di semua halaman. */
  try {
    var s = JSON.parse(localStorage.getItem('kf_session') || 'null');
    if (!s) return;
    var tampil = function (nama, username, role, cabang, finalDariBackend) {
      var n = document.getElementById('user-name'),
          r = document.getElementById('user-role'),
          a = document.getElementById('user-avatar');
      if (n) n.textContent = nama || username || 'Administrator';
      username = username || (s && s.userId) || '';
      if (r) r.textContent = [username ? ('@' + username) : '', role ? String(role).toUpperCase() : '',
        cabang ? ('Cabang: ' + cabang) : ''].filter(Boolean).join(' · ') || 'Admin';
      if (a) a.textContent = (nama || username || 'A')[0].toUpperCase();
      /* Hanya identitas final dari backend yang di-cache; render awal dari
         sesi tidak boleh menimpa cache final dengan nama yang lebih miskin. */
      if (finalDariBackend) {
        try {
          localStorage.setItem('kf_sidebar_identity', JSON.stringify({
            owner: String(s.userId || s.username || username || '').toLowerCase(),
            nama: nama || username || 'Administrator', username: username || '',
            roleText: r ? r.textContent : ''
          }));
        } catch (e) {}
      }
    };
    /* Render awal sudah dari cache final / sesi di atas; jangan ditimpa lagi
       sebelum verifySession menjawab, itu sumber kedipnya. */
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
              tampil(u.nama, u.username, u.role, f ? f.namaCabang : nm, true);
            })
            .catch(function () { tampil(u.nama, u.username, u.role, u.idCabang || s.idCabang, true); });
        })
        .catch(function () {});
    }
  } catch (e) {}
})();
