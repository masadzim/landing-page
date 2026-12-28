/* Renderer teks AI/pelanggan yang aman — satu sumber untuk halaman admin.
   Prinsip: escape HTML DULU, baru render subset markdown standar.
   Tag mentah dari AI seperti </br> dinormalkan jadi baris baru;
   tag lain (script, img onerror, dll) tampil sebagai teks netral.
   Didukung: paragraf, line break, bullet, numbering, **bold**,
   *italic* / _italic_, __underline__ / <u>, heading #, `kode`,
   ~~coret~~, > kutipan, --- garis, link [teks](https://…) & URL polos. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.formatTeksAI = api.formatTeksAI;
    root.teksPolosAI = api.teksPolosAI;
  }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* Normalkan HTML penulisan yang lazim dari AI jadi markdown/baris baru.
     Hanya tag format tanpa atribut berbahaya yang diterjemahkan;
     sisanya dibiarkan lalu di-escape sehingga tidak bisa menyuntik HTML. */
  function normalkan(teks) {
    return String(teks == null ? '' : teks)
      .replace(/\r\n?/g, '\n')
      .replace(/<\s*\/?\s*br\s*\/?\s*>/gi, '\n')          /* <br> </br> <br/> */
      .replace(/<\s*\/\s*(p|div|li|h[1-6])\s*>/gi, '\n')
      .replace(/<\s*(p|div|h[1-6])(\s[^>]*)?>/gi, '\n')
      .replace(/<\s*li(\s[^>]*)?>/gi, '\n- ')
      .replace(/<\s*(strong|b)(\s[^>]*)?>/gi, '**')
      .replace(/<\s*\/\s*(strong|b)\s*>/gi, '**')
      .replace(/<\s*(em|i)(\s[^>]*)?>/gi, '*')
      .replace(/<\s*\/\s*(em|i)\s*>/gi, '*')
      .replace(/<\s*u(\s[^>]*)?>/gi, '__')
      .replace(/<\s*\/\s*u\s*>/gi, '__')
      .replace(/<\s*(s|strike|del)(\s[^>]*)?>/gi, '~~')
      .replace(/<\s*\/\s*(s|strike|del)\s*>/gi, '~~')
      .replace(/&nbsp;/gi, ' ');
  }

  function inline(s) {
    /* s sudah ter-escape. Kode inline & link dilindungi placeholder
       agar isinya tidak ikut diformat/dirusak aturan lain. */
    var simpan = [];
    function tahan(html) {
      simpan.push(html);
      return '\u0001' + (simpan.length - 1) + '\u0002';
    }
    s = s.replace(/`([^`\n]+)`/g, function (m, isi) {
      return tahan('<code>' + isi + '</code>');
    });
    /* Link markdown: hanya http/https yang jadi tautan. */
    s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/gi, function (m, label, url) {
      return tahan('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>');
    });
    /* URL polos http/https (tanda baca akhir kalimat tidak ikut). */
    s = s.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/gi, function (m, url) {
      return tahan('<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>');
    });
    s = s
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_\n]+)__/g, '<u>$1</u>')
      .replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/(^|[^_\w])_([^_\n]+)_(?![\w])/g, '$1<em>$2</em>');
    return s.replace(/\u0001(\d+)\u0002/g, function (m, i) {
      return simpan[Number(i)] || '';
    });
  }

  function formatTeksAI(teks) {
    var baris = esc(normalkan(teks)).split('\n');
    var html = [];
    var paragraf = [];
    var daftar = null; /* {jenis:'ul'|'ol', items:[]} */

    function tutupParagraf() {
      if (paragraf.length) {
        html.push('<p>' + paragraf.map(inline).join('<br>') + '</p>');
        paragraf = [];
      }
    }
    function tutupDaftar() {
      if (daftar) {
        html.push('<' + daftar.jenis + '>' +
          daftar.items.map(function (it) { return '<li>' + inline(it) + '</li>'; }).join('') +
          '</' + daftar.jenis + '>');
        daftar = null;
      }
    }
    function tutupSemua() { tutupParagraf(); tutupDaftar(); }

    baris.forEach(function (mentah) {
      var b = mentah.trim();
      if (!b) { tutupSemua(); return; }
      var heading = b.match(/^(#{1,4})\s+(.*)$/);
      if (heading) {
        tutupSemua();
        var tingkat = Math.min(heading[1].length + 2, 6); /* # -> h3 dst, kecil */
        html.push('<h' + tingkat + '>' + inline(heading[2]) + '</h' + tingkat + '>');
        return;
      }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(b)) { tutupSemua(); html.push('<hr>'); return; }
      var bullet = b.match(/^[-*•]\s+(.*)$/);
      var nomor = b.match(/^\d{1,3}[.)]\s+(.*)$/);
      if (bullet || nomor) {
        tutupParagraf();
        var jenis = bullet ? 'ul' : 'ol';
        if (!daftar || daftar.jenis !== jenis) { tutupDaftar(); daftar = { jenis: jenis, items: [] }; }
        daftar.items.push((bullet || nomor)[1]);
        return;
      }
      var kutip = b.match(/^&gt;\s?(.*)$/);
      if (kutip) {
        tutupSemua();
        html.push('<blockquote>' + inline(kutip[1]) + '</blockquote>');
        return;
      }
      /* Baris lanjutan menjorok di dalam daftar menempel ke item terakhir. */
      if (daftar && /^\s{2,}\S/.test(mentah)) {
        daftar.items[daftar.items.length - 1] += '<br>' + b;
        return;
      }
      tutupDaftar();
      paragraf.push(b);
    });
    tutupSemua();
    return html.join('');
  }

  /* Versi teks polos untuk cuplikan daftar: tag & penanda markdown dibuang. */
  function teksPolosAI(teks) {
    return normalkan(teks)
      .replace(/<[^>]*>/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/(\*\*|__|\*|_|~~|`)/g, '')
      .replace(/^\s*(#{1,4}|[-*•]|\d{1,3}[.)])\s+/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return { formatTeksAI: formatTeksAI, teksPolosAI: teksPolosAI, escHtmlAI: esc };
});
