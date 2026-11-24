// Computing Science History — the two base pies (Historical + Peoples).
// Base form (Nov 24, 2026): one slice per YEAR, slice size by item count,
// panel lists the year's items. No exams yet — slice structure
// (Damoni's subclassing) layers on later without touching stored data.
(function () {
  var PALETTE = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#dc2626', '#0891b2', '#65a30d', '#c026d3', '#ea580c', '#4f46e5'];
  var CX = 130, CY = 130, R = 118, IR = 62;

  function polar(cx, cy, r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
  function slicePath(a0, a1) {
    var p0 = polar(CX, CY, R, a0), p1 = polar(CX, CY, R, a1), p2 = polar(CX, CY, IR, a1), p3 = polar(CX, CY, IR, a0);
    var laf = (a1 - a0) > Math.PI ? 1 : 0;
    return 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + R + ' ' + R + ' 0 ' + laf + ' 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + ' A' + IR + ' ' + IR + ' 0 ' + laf + ' 0 ' + p3[0].toFixed(1) + ' ' + p3[1].toFixed(1) + ' Z';
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function makePie(prefix, file, unitLabel) {
    var box = document.getElementById(prefix + '-box');
    var panel = document.getElementById(prefix + '-panel');
    fetch(file, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (data) {
      var groups = (data.years || []).map(function (g, i) {
        return { name: String(g.year), items: g.items || [], color: PALETTE[i % PALETTE.length], w: Math.max((g.items || []).length, 1) };
      });
      var totalW = groups.reduce(function (s, g) { return s + g.w; }, 0);
      var totalItems = groups.reduce(function (s, g) { return s + g.items.length; }, 0);
      var a = -Math.PI / 2;
      groups.forEach(function (g) { g.a0 = a; a += (g.w / totalW) * Math.PI * 2; g.a1 = a; });

      var parts = ['<svg id="' + prefix + '-svg" viewBox="0 0 260 260" class="tp-svg" role="img">'];
      groups.forEach(function (g, i) { parts.push('<path data-i="' + i + '" d="' + slicePath(g.a0, g.a1) + '" fill="' + g.color + '" fill-opacity="0.82" stroke="#fff" stroke-width="1.5"></path>'); });
      parts.push('<circle id="' + prefix + '-tap" cx="' + CX + '" cy="' + CY + '" r="' + IR + '" fill="transparent"></circle>');
      parts.push('<text id="' + prefix + '-num" x="' + CX + '" y="' + (CY - 2) + '" text-anchor="middle" font-size="30" font-weight="700" fill="#0f172a"></text>');
      parts.push('<text id="' + prefix + '-lab" x="' + CX + '" y="' + (CY + 20) + '" text-anchor="middle" font-size="11" fill="#475569"></text>');
      parts.push('</svg>');
      box.innerHTML = parts.join('');

      var svg = document.getElementById(prefix + '-svg');
      var num = document.getElementById(prefix + '-num');
      var lab = document.getElementById(prefix + '-lab');
      var pinned = -1, preview = -1;

      function center(idx) {
        if (idx < 0) { num.textContent = totalItems; lab.textContent = unitLabel; num.setAttribute('fill', '#0f172a'); }
        else { var g = groups[idx]; num.textContent = g.items.length; lab.textContent = g.name + ' \u00B7 items'; num.setAttribute('fill', g.color); }
      }
      function showPanel(idx) {
        if (idx < 0) { panel.innerHTML = '<p class="tp-hint">Tap a year to see its items.</p>'; return; }
        var g = groups[idx];
        var h = '<h3><span class="tp-dot" style="background:' + g.color + '"></span>' + g.name + '</h3>';
        h += '<p class="tp-detail-counts">' + g.items.length + (g.items.length === 1 ? ' item' : ' items') + '</p><ul class="tp-list">';
        g.items.forEach(function (t) { h += '<li>' + esc(t) + '</li>'; });
        panel.innerHTML = h + '</ul>';
      }
      function paint() {
        var active = preview >= 0 ? preview : pinned;
        var paths = svg.querySelectorAll('path');
        for (var k = 0; k < paths.length; k++) paths[k].setAttribute('fill-opacity', active < 0 || k === active ? '0.82' : '0.3');
        center(active);
        showPanel(active);
      }
      function idxFromEvent(e) {
        var rect = svg.getBoundingClientRect();
        var pt = (e.touches && e.touches[0]) || e;
        var x = (pt.clientX - rect.left) * (260 / rect.width) - CX;
        var y = (pt.clientY - rect.top) * (260 / rect.height) - CY;
        if (Math.sqrt(x * x + y * y) < IR) return -2;
        var ang = Math.atan2(y, x); if (ang < -Math.PI / 2) ang += Math.PI * 2;
        for (var i = 0; i < groups.length; i++) if (ang >= groups[i].a0 && ang < groups[i].a1) return i;
        return -1;
      }
      function scrub(e) { var i = idxFromEvent(e); preview = i >= 0 ? i : -1; paint(); }
      svg.addEventListener('pointermove', scrub);
      svg.addEventListener('pointerdown', scrub);
      svg.addEventListener('pointerleave', function () { preview = -1; paint(); });
      svg.addEventListener('click', function (e) {
        var i = idxFromEvent(e);
        if (i === -2) { pinned = -1; }
        else if (i >= 0) { pinned = pinned === i ? -1 : i; }
        preview = -1; paint();
      });
      paint();
    }).catch(function () { box.innerHTML = '<p>Could not load the pie data.</p>'; });
  }

  makePie('hist', 'history-incidents.json', 'incidents');
  makePie('ppl', 'history-peoples.json', 'entries');
})();
