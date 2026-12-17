/* GeoAttend Pro — UI prototype behaviour (no network, no CDN). */
(function () {
  var q = location.search;
  if (/[?&]full\b/.test(q)) document.documentElement.classList.add("full");
  if (/[?&]embed\b/.test(q)) document.documentElement.classList.add("embed");
  var GA = (window.GA = {});
  var LAT0 = 23.793, LNG0 = 90.415, M = 3;
  var KX = (111320 * Math.cos((LAT0 * Math.PI) / 180)) / M, KY = 111320 / M;
  var NS = "http://www.w3.org/2000/svg";
  function px(lat, lng) { return [1000 + (lng - LNG0) * KX, 1000 - (lat - LAT0) * KY]; }
  function inv(x, y) { return [LAT0 - (y - 1000) / KY, LNG0 + (x - 1000) / KX]; }
  GA.hav = function (a, b, c, d) {
    var R = 6371000, t = Math.PI / 180, dl = (c - a) * t, dg = (d - b) * t;
    var h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dg / 2) * Math.sin(dg / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  GA.off = function (lat, lng, dx, dy) { return [lat + dy / 111320, lng + dx / (111320 * Math.cos((lat * Math.PI) / 180))]; };
  function rng(seed) { return function () { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* Drawn-map component. Real app will use Leaflet + OpenStreetMap tiles; this keeps the prototype fully offline. */
  GA.map = function (host, o) {
    var W = host.clientWidth || 390, H = host.clientHeight || 300;
    var L = o.locations || [];
    var svg = el("svg", { preserveAspectRatio: "xMidYMid slice" });
    host.innerHTML = "";
    host.classList.add("geomap");
    host.appendChild(svg);
    var vb;
    function fit() {
      var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
      function inc(x, y, r) { minx = Math.min(minx, x - r); maxx = Math.max(maxx, x + r); miny = Math.min(miny, y - r); maxy = Math.max(maxy, y + r); }
      L.forEach(function (l) { var p = px(l.lat, l.lng); inc(p[0], p[1], l.r / M); });
      if (o.user) { var u = px(o.user.lat, o.user.lng); inc(u[0], u[1], 6); }
      var cx, cy, vw, vh;
      if (o.span) { var c = px(o.center[0], o.center[1]); cx = c[0]; cy = c[1]; vw = o.span / M; vh = (vw * H) / W; }
      else {
        var pad = o.pad == null ? 0.16 : o.pad;
        var bw = Math.max(maxx - minx, o.minSpan || 200) * (1 + pad * 2), bh = Math.max(maxy - miny, (o.minSpan || 200) * 0.6) * (1 + pad * 2);
        var s = Math.min(W / bw, H / bh);
        vw = W / s; vh = H / s; cx = (minx + maxx) / 2; cy = (miny + maxy) / 2 + (o.shiftY || 0) * vh;
      }
      if (vw > 1900) { vh = (vh * 1900) / vw; vw = 1900; }
      if (vh > 1900) { vw = (vw * 1900) / vh; vh = 1900; }
      cx = Math.min(2000 - vw / 2, Math.max(vw / 2, cx)); cy = Math.min(2000 - vh / 2, Math.max(vh / 2, cy));
      vb = { x: cx - vw / 2, y: cy - vh / 2, w: vw, h: vh, s: W / vw };
      svg.setAttribute("viewBox", vb.x + " " + vb.y + " " + vb.w + " " + vb.h);
    }
    fit();
    el("image", { href: "assets/img/map-gulshan.svg", x: 0, y: 0, width: 2000, height: 2000 }, svg);
    var ov = el("g", {}, svg);
    var drag = null;
    function render() {
      while (ov.firstChild) ov.removeChild(ov.firstChild);
      var s = vb.s;
      L.forEach(function (l) {
        var p = px(l.lat, l.lng);
        var cls = "gc" + (l.id === o.selected ? " sel" : "") + (l.active === false ? " off" : "") + (l.state ? " " + l.state : "");
        var c = el("circle", { cx: p[0], cy: p[1], r: l.r / M, "class": cls }, ov);
        c.style.cursor = o.editable ? "move" : "pointer";
        if (o.onselect) c.addEventListener("click", function () { o.onselect(l.id); });
        if (l.dots) {
          var R = rng(l.id.length * 977 + l.dots);
          var cols = ["#12A150", "#12A150", "#12A150", "#12A150", "#E8920A"];
          for (var i = 0; i < l.dots; i++) {
            var a = R() * 6.283, d = Math.sqrt(R()) * (l.r / M) * 0.88;
            el("circle", { cx: p[0] + Math.cos(a) * d, cy: p[1] + Math.sin(a) * d, r: 3.4 / s, fill: cols[Math.floor(R() * cols.length)], stroke: "#fff", "stroke-width": 1.2 / s }, ov);
          }
        }
      });
      if (o.user) {
        var u = px(o.user.lat, o.user.lng);
        if (o.userLine) {
          var t = L.filter(function (z) { return z.id === o.userLine; })[0], tp = px(t.lat, t.lng);
          var dx = u[0] - tp[0], dy = u[1] - tp[1], dist = Math.sqrt(dx * dx + dy * dy), rr = t.r / M;
          if (dist > rr) {
            el("line", { x1: u[0], y1: u[1], x2: tp[0] + (dx / dist) * rr, y2: tp[1] + (dy / dist) * rr, stroke: "#E8920A", "stroke-width": 2.5 / s, "stroke-dasharray": 7 / s + " " + 5 / s, "stroke-linecap": "round" }, ov);
          }
        }
        el("circle", { cx: u[0], cy: u[1], r: (o.user.acc || 8) / M, fill: "rgba(30,123,224,.2)", stroke: "rgba(30,123,224,.5)", "stroke-width": 1 / s }, ov);
        el("circle", { cx: u[0], cy: u[1], r: 14 / s, fill: "rgba(30,123,224,.22)" }, ov);
        el("circle", { cx: u[0], cy: u[1], r: 8 / s, fill: "#1E7BE0", stroke: "#fff", "stroke-width": 3 / s }, ov);
      }
      L.forEach(function (l) {
        var p = px(l.lat, l.lng);
        var g = el("g", { transform: "translate(" + p[0] + " " + p[1] + ") scale(" + 1 / s + ")" }, ov);
        g.style.cursor = o.editable ? "grab" : "pointer";
        var col = l.active === false ? "#7B8BA5" : l.id === o.selected ? "#0D47A1" : "#1565C0";
        el("ellipse", { cx: 0, cy: 1, rx: 9, ry: 3.5, fill: "rgba(0,0,0,.22)" }, g);
        el("path", { d: "M0 0 C-8 -11 -15 -17 -15 -25 A15 15 0 1 1 15 -25 C15 -17 8 -11 0 0Z", fill: col, stroke: "#fff", "stroke-width": 2.5 }, g);
        el("circle", { cx: 0, cy: -25, r: 6, fill: "#fff" }, g);
        if (o.labels !== false && (W >= 500 || l.id === o.selected)) {
          var txt = l.name + (o.showRadius === false ? "" : "  ·  " + l.r + " m");
          var w = txt.length * 6.1 + 18;
          var pxl = (p[0] - vb.x) * s; var flip = pxl + 20 + w > W - 56 && pxl - (w + 20) > 8; var lg = el("g", { transform: W < 500 ? "translate(" + (-w / 2) + " -58)" : "translate(" + (flip ? -(w + 20) : (o.labelDx == null ? 20 : o.labelDx)) + " -42)" }, g);
          el("rect", { x: 0, y: 0, width: w, height: 24, rx: 12, fill: "#fff", stroke: "rgba(13,71,161,.18)", "stroke-width": 1 }, lg);
          var t2 = el("text", { x: 11, y: 16, "font-size": 11.5, "font-weight": 700, fill: l.active === false ? "#7B8BA5" : "#0F2342" }, lg);
          t2.textContent = txt;
        }
        if (o.onselect) g.addEventListener("click", function () { o.onselect(l.id); });
        if (o.editable && l.id === o.selected) {
          g.addEventListener("pointerdown", function (ev) { drag = l; svg.setPointerCapture(ev.pointerId); ev.preventDefault(); });
        }
      });
    }
    function toUnits(ev) {
      var r = svg.getBoundingClientRect();
      var sc = Math.max(r.width / vb.w, r.height / vb.h);
      var ox = (r.width - vb.w * sc) / 2, oy = (r.height - vb.h * sc) / 2;
      return [vb.x + (ev.clientX - r.left - ox) / sc, vb.y + (ev.clientY - r.top - oy) / sc];
    }
    svg.addEventListener("pointermove", function (ev) {
      if (!drag) return;
      var u = toUnits(ev), ll = inv(u[0], u[1]);
      drag.lat = +ll[0].toFixed(6); drag.lng = +ll[1].toFixed(6);
      render();
      if (o.onchange) o.onchange(drag);
    });
    svg.addEventListener("pointerup", function () { drag = null; });
    render();
    return { render: render, refit: function () { fit(); render(); }, locations: L };
  };

  document.addEventListener("DOMContentLoaded", function () {
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function toast(msg) {
      var t = $(".toast");
      if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
      t.innerHTML = msg; t.classList.add("show");
      clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 2600);
    }
    GA.toast = toast;
    $$(".switch:not(.locked)").forEach(function (s) { s.addEventListener("click", function () { s.classList.toggle("on"); }); });
    $$(".seg").forEach(function (g) { $$("button", g).forEach(function (b) { b.addEventListener("click", function () { $$("button", g).forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); }); }); });
    $$("[data-chips]").forEach(function (g) {
      var single = g.getAttribute("data-chips") === "single";
      $$(".chip", g).forEach(function (c) { c.addEventListener("click", function () { if (single) $$(".chip", g).forEach(function (x) { x.classList.remove("on"); }); c.classList.toggle("on", single ? true : !c.classList.contains("on")); }); });
    });
    $$("[data-toast]").forEach(function (b) { b.addEventListener("click", function (e) { if (b.tagName === "A" && b.getAttribute("href") === "#") e.preventDefault(); toast(b.getAttribute("data-toast")); }); });
    $$(".eye").forEach(function (b) { b.addEventListener("click", function () { var i = b.parentNode.querySelector("input"); i.type = i.type === "password" ? "text" : "password"; }); });
    $$("[data-go]").forEach(function (b) { b.addEventListener("click", function (e) { if (b.classList.contains("off")) { toast("You are outside every allowed circle — move closer to check in."); return; } b.classList.add("pressed"); var u = b.getAttribute("data-go"); setTimeout(function () { location.href = u + (/[?&]embed/.test(q) ? "?embed" : ""); }, 260); }); });
    /* slider <-> number sync */
    $$("[data-range]").forEach(function (r) {
      var n = $(r.getAttribute("data-range"));
      function paint() { var mn = +r.min, mx = +r.max; r.style.setProperty("--p", ((r.value - mn) / (mx - mn)) * 100 + "%"); }
      r.addEventListener("input", function () { n.value = r.value; paint(); r.dispatchEvent(new Event("geo")); });
      n.addEventListener("input", function () { r.value = Math.min(+r.max, +n.value || 0); paint(); r.dispatchEvent(new Event("geo")); });
      paint();
    });
    /* password strength */
    var np = $("#newpw");
    if (np) {
      var rules = { len: /.{8,}/, up: /[A-Z]/, low: /[a-z]/, num: /\d/, sym: /[^A-Za-z0-9]/ };
      var upd = function () {
        var v = np.value, sc = 0;
        for (var k in rules) { var ok = rules[k].test(v); var rl = $('[data-rule="' + k + '"]'); if (rl) rl.classList.toggle("ok", ok); if (ok) sc++; }
        var st = $(".strength"); if (st) st.className = "strength s" + (v ? Math.max(1, sc - 1) : 0);
        var m = $("#match"); var cf = $("#confirmpw"); if (m && cf) m.classList.toggle("ok", v.length > 0 && v === cf.value);
      };
      np.addEventListener("input", upd); var cf2 = $("#confirmpw"); if (cf2) cf2.addEventListener("input", upd); upd();
    }
    /* tabs for report type */
    $$("[data-fill]").forEach(function (b) { b.addEventListener("click", function () { var t = $(b.getAttribute("data-fill")); if (t) t.value = b.getAttribute("data-val"); }); });
  });
})();

/* v1.0.3: language dropdown (prototype only - remembers the choice for this browser) */
(function(){var K="ga_proto_lang";function apply(){var v="en";try{v=localStorage.getItem(K)||"en";}catch(e){}document.querySelectorAll("[data-langsel]").forEach(function(s){s.value=v;});}
document.addEventListener("change",function(e){var s=e.target;if(!s.matches||!s.matches("[data-langsel]"))return;try{localStorage.setItem(K,s.value);}catch(x){}apply();if(window.GA&&GA.toast)GA.toast("Language: "+s.options[s.selectedIndex].text+(s.value==="en"?"":" (prototype shows English text)"));});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",apply);else apply();})();
