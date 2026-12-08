// For-photographers page: hero phone demo, chaos-to-sorted scene, tilting live dashboard with
// count-ups, a chat that plays out, icons that draw, card tilt and glare, and an aperture
// companion that follows you down the page. Needs motion.js. Nothing runs for reduced motion.
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function rand(seed) { var x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }
  function onVisible(el, cb, threshold) {
    if (!el) return;
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); cb(); } }, { threshold: threshold || 0.3 });
    io.observe(el);
  }

  var frames = [], layouts = [], ticking = false;
  function frame() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; frames.forEach(function (f) { f(); }); });
  }
  function layout() { layouts.forEach(function (f) { f(); }); frame(); }
  window.addEventListener("scroll", frame, { passive: true });
  window.addEventListener("resize", layout);

  // ---------- hero: phone and chips arrive, then the gallery searches for numbers ----------
  var hero = $(".p-hero");
  if (hero) {
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("go"); }); });
    setTimeout(function () { hero.classList.add("settled"); }, 3200);
    var typed = $(".pg-typed", hero), caret = $(".pg-caret", hero);
    var figs = $$(".pg-grid figure", hero), cartN = $(".pg-cart-n", hero);
    var searches = [["56, 57", ["0056", "0057"]], ["60", ["0060"]], ["54, 58, 61", ["0054", "0058", "0061"]]];
    var si = 0;
    function demo() {
      if (document.hidden || hero.getBoundingClientRect().bottom < 0) { setTimeout(demo, 1500); return; }
      var s = searches[si++ % searches.length], text = s[0], i = 0;
      caret.style.opacity = 1;
      figs.forEach(function (f) { f.classList.remove("hit", "dim"); });
      (function type() {
        if (i <= text.length) { typed.textContent = text.slice(0, i++); setTimeout(type, 160); return; }
        figs.forEach(function (f) { var hit = s[1].indexOf(f.dataset.n) > -1; f.classList.toggle("hit", hit); f.classList.toggle("dim", !hit); });
        setTimeout(function () {
          cartN.textContent = s[1].length + (s[1].length === 1 ? " photo" : " photos");
          var c = cartN.parentNode; c.classList.add("bump"); setTimeout(function () { c.classList.remove("bump"); }, 450);
        }, 650);
        setTimeout(function () { typed.textContent = ""; figs.forEach(function (f) { f.classList.remove("hit", "dim"); }); }, 4200);
        setTimeout(demo, 5000);
      })();
    }
    setTimeout(demo, 2600);

    // The gold words wave every few seconds.
    var em = $("h1 em", hero);
    if (em) setTimeout(function () {
      $$(".w > span", em).forEach(function (s, i) { s.style.setProperty("--hop", (i * 0.1).toFixed(2) + "s"); });
      setInterval(function () {
        if (document.hidden || window.scrollY > window.innerHeight) return;
        em.classList.remove("wave"); void em.offsetWidth; em.classList.add("wave");
      }, 7000);
    }, 3000);

    // Chips drift against the mouse.
    if (finePointer) hero.addEventListener("pointermove", function (e) {
      var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      $$(".float-chip", hero).forEach(function (c, i) {
        var depth = [14, -18, 10][i] || 10;
        c.style.setProperty("--fx", (x * depth).toFixed(1) + "px");
        c.style.setProperty("--fy", (y * depth).toFixed(1) + "px");
      });
    });
  }

  // ---------- chaos to sorted ----------
  var sorted = $(".sorted");
  if (sorted) {
    sorted.classList.add("is-scene");
    var board = $(".sorted-board", sorted), notes = $$(".note", sorted), start = [];
    layouts.push(function () {
      notes.forEach(function (n) { n.style.transform = "none"; });
      var b = board.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      start = notes.map(function (n, i) {
        var r = n.getBoundingClientRect();
        return {
          // scatter around the board, but never over the heading on the left
          x: Math.max((cx - (r.left + r.width / 2)) * 0.5 + (rand(i + 1) - 0.5) * b.width * 0.8, b.left - r.left - (window.innerWidth > 900 ? 30 : 0)),
          y: (cy - (r.top + r.height / 2)) * 0.45 + (rand(i + 11) - 0.5) * b.height * 0.9,
          r: (rand(i + 21) - 0.5) * 44
        };
      });
    });
    frames.push(function () {
      var r = sorted.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = clamp(-r.top / Math.max(r.height - vh, 1), 0, 1);
      notes.forEach(function (n, i) {
        var s = start[i]; if (!s) return;
        var k = ease(clamp((p * 1.4 - i * 0.05) / 0.7, 0, 1)), q = 1 - k;
        n.style.transform = "translate(" + (s.x * q).toFixed(1) + "px," + (s.y * q).toFixed(1) + "px) rotate(" + (s.r * q).toFixed(2) + "deg)";
        n.style.zIndex = String(k >= 1 ? 1 : 2 + notes.length - i);
        n.style.setProperty("--k", k.toFixed(3));
      });
    });
  }

  // ---------- icons draw; cards stagger ----------
  $$("svg.draw").forEach(function (svg) {
    $$("path, rect", svg).forEach(function (p) { p.setAttribute("pathLength", "1"); });
    if (!svg.closest(".reveal")) { svg.classList.add("reveal"); }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { svg.classList.add("in"); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(svg);
  });

  // ---------- dashboard: tilts flat, then goes live and counts up ----------
  var dash = $(".dash");
  if (dash) {
    var tiles = $$(".tile b[data-count]", dash);
    tiles.forEach(function (b) { b.textContent = (b.dataset.prefix || "") + "0"; });
    frames.push(function () {
      var r = dash.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var t = ease(clamp((vh - r.top) / (vh * 0.8), 0, 1)), q = 1 - t;
      dash.style.transform = "translateY(" + (60 * q).toFixed(1) + "px) rotateX(" + (48 * q).toFixed(2) + "deg) scale(" + (0.9 + 0.1 * t).toFixed(3) + ")";
    });
    onVisible(dash, function () {
      dash.classList.add("live");
      tiles.forEach(function (b, i) {
        var to = parseInt(b.dataset.count, 10), pre = b.dataset.prefix || "", t0 = null, ms = 1600 + i * 150;
        function fmt(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
        setTimeout(function () {
          requestAnimationFrame(function tick(t) {
            if (!t0) t0 = t;
            var k = Math.min((t - t0) / ms, 1);
            b.textContent = pre + fmt(Math.round(to * ease(k)));
            if (k < 1) requestAnimationFrame(tick);
          });
        }, 300 + i * 120);
      });
    }, 0.55);
  }

  // ---------- venue monitor: tilts upright, then photos change like the real player ----------
  var tv = $(".tv");
  if (tv) {
    frames.push(function () {
      var r = tv.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var t = ease(clamp((vh - r.top) / (vh * 0.85), 0, 1)), q = 1 - t;
      tv.style.transform = "translateY(" + (70 * q).toFixed(1) + "px) rotateX(" + (36 * q).toFixed(2) + "deg) scale(" + (0.92 + 0.08 * t).toFixed(3) + ")";
    });
    var polas = $$(".pola", tv);
    var pool = ["1511895426328-dc8714191300", "1530103862676-de8c9debad1d", "1490730141103-6cac27aaab94", "1461896836934-ffe607ba8211",
      "1529156069898-49953e39b3ac", "1516627145497-ae6968895b74", "1506377247377-2a5b3b417ebb", "1504151932400-72d4384f04b3",
      "1491013516836-7db643ee125a", "1500530855697-b586d89ba3ee", "1544005313-94ddf0286df2", "1494790108377-be9c29b29330"];
    function src(id) { return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=420&q=70"; }
    pool.forEach(function (id) { var im = new Image(); im.src = src(id); }); // warm the cache
    var next = 6, num = 60, tvOn = false;
    var tio = new IntersectionObserver(function (es) { tvOn = es[0].isIntersecting; }, { threshold: 0.2 });
    tio.observe(tv);
    // The screen alternates: photo collage, new photos, then the description slide.
    var dots = document.createElement("span");
    dots.className = "tv-dots";
    dots.innerHTML = "<i class='on'></i><i></i><i></i>";
    $(".tv-screen", tv).appendChild(dots);
    var step = 0, timer;
    function newPhotos() {
      polas.forEach(function (p, i) {
        setTimeout(function () {
          p.classList.add("out");
          setTimeout(function () {
            $("img", p).src = src(pool[next++ % pool.length]);
            var n = ("000" + (num++)).slice(-4);
            $("figcaption", p).textContent = "#" + n + " · DSC_" + (7810 + num * 7);
            p.classList.toggle("out", false);
          }, 650);
        }, i * 140);
      });
    }
    function show(k) {
      step = k % 3;
      tv.classList.toggle("info", step === 2);
      if (step === 1) newPhotos();
      $$("i", dots).forEach(function (d, i) { d.classList.toggle("on", i === step); });
      clearTimeout(timer);
      timer = setTimeout(tick, step === 2 ? 11000 : 6500);
    }
    function tick() {
      if (!tvOn || document.hidden) { timer = setTimeout(tick, 1000); return; }
      show(step + 1);
    }
    timer = setTimeout(tick, 6500);
    tv.addEventListener("click", function () { show(step === 2 ? 0 : 2); });
  }

  // ---------- chat plays out ----------
  var chat = $(".chat-body");
  if (chat) {
    var msgs = $$(".msg", chat);
    msgs.forEach(function (m) { m.classList.add("wait"); });
    onVisible(chat, function () {
      var i = 0;
      (function next() {
        var m = msgs[i++]; if (!m) return;
        if (m.classList.contains("in")) {
          var dots = document.createElement("p");
          dots.className = "msg in typing";
          dots.setAttribute("aria-hidden", "true");
          dots.innerHTML = "<i></i><i></i><i></i>";
          chat.insertBefore(dots, m);
          setTimeout(function () { dots.remove(); m.classList.remove("wait"); setTimeout(next, 700); }, 1000 + Math.min(m.textContent.length * 12, 900));
        } else { m.classList.remove("wait"); setTimeout(next, 900); }
      })();
    }, 0.45);
  }

  // ---------- card tilt + glare ----------
  if (finePointer) $$(".f-card, .kit-card").forEach(function (c) {
    c.classList.add("glare");
    c.addEventListener("pointermove", function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      c.style.setProperty("--rx", ((0.5 - y) * 5).toFixed(2) + "deg");
      c.style.setProperty("--ry", ((x - 0.5) * 6).toFixed(2) + "deg");
    });
    c.addEventListener("pointerleave", function () { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
  });

  // ---------- aperture companion ----------
  var comp = document.createElement("a");
  comp.className = "aperture-buddy";
  comp.href = "#pilot";
  comp.setAttribute("aria-label", "Join the pilot");
  var blades = "";
  for (var b = 0; b < 6; b++) blades += '<path d="M24 24 L24 7 A17 17 0 0 1 38.7 15.5 Z" transform="rotate(' + (b * 60) + ' 24 24)"/>';
  comp.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" class="ring"/><g class="blades">' + blades + '</g><circle cx="24" cy="24" r="6" class="hole"/></svg><span class="buddy-say" aria-hidden="true"></span>';
  document.body.appendChild(comp);
  var say = $(".buddy-say", comp), svgB = $(".blades", comp), hole = $(".hole", comp), sayTimer;
  var lines = [
    ["#sorted", "Keep scrolling. Watch it tidy up."],
    ["#how", "Four steps. That's it."],
    ["#parents", "Buyers find their photos in seconds."],
    ["#types", "Pick the event type. The words follow."],
    ["#setup", "Eleven screens, then you sell."],
    ["#editor", "Edit first. Apply when ready."],
    ["#screens", "Every screen sells for you."],
    ["#tonight", "Sales, live, every day."],
    ["#assistant", "Just ask."],
    ["#kit", "Screens and prints, from admin."],
    ["#pilot", "Ready when you are."]
  ];
  function speak(t) { say.textContent = t; comp.classList.add("talking"); clearTimeout(sayTimer); sayTimer = setTimeout(function () { comp.classList.remove("talking"); }, 2800); }
  function snap() { comp.classList.remove("snap"); void comp.offsetWidth; comp.classList.add("snap"); }
  lines.forEach(function (l) {
    var el = $(l[0]); if (!el) return;
    onVisible(el, function () { speak(l[1]); if (l[0] === "#pilot") snap(); }, l[0] === "#sorted" ? 0.15 : 0.35);
  });
  var lastY = window.scrollY, open = 0, idle;
  frames.push(function () {
    var y = window.scrollY, v = Math.abs(y - lastY); lastY = y;
    comp.classList.toggle("shown", y > window.innerHeight * 0.6);
    open += (clamp(v / 40, 0, 1) - open) * 0.35; // the aperture opens when you scroll fast
    svgB.style.transform = "rotate(" + (y * 0.25).toFixed(1) + "deg)";
    hole.setAttribute("r", (6 + open * 8).toFixed(2));
    clearTimeout(idle);
    idle = setTimeout(function () { open = 0; hole.setAttribute("r", "6"); }, 200);
  });
  comp.addEventListener("click", snap);

  window.addEventListener("load", layout);
  layout();
})();

// Admin walkthrough: the step list switches the admin mockup. It works without motion too;
// with motion it also changes step by itself while it is on screen, types fields and counts up.
(function () {
  "use strict";
  var box = document.getElementById("setup");
  if (!box) return;
  var items = Array.prototype.slice.call(box.querySelectorAll(".setup-steps li"));
  var panels = Array.prototype.slice.call(box.querySelectorAll(".adm-panel"));
  var side = Array.prototype.slice.call(box.querySelectorAll(".adm-side span"));
  var dots = Array.prototype.slice.call(box.querySelectorAll(".adm-dots i"));
  var moving = document.documentElement.classList.contains("motion") &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window;
  var step = 0, timer, jobs = [], seen = false, held = false;

  function later(fn, ms) { jobs.push(setTimeout(fn, ms)); }
  function play(panel) {
    jobs.forEach(clearTimeout); jobs = [];
    var at = 250;
    Array.prototype.slice.call(panel.querySelectorAll(".adm-type")).forEach(function (el) {
      var text = el.getAttribute("data-text");
      if (!moving) { el.textContent = text; return; }
      el.textContent = ""; el.classList.add("typing");
      text.split("").forEach(function (ch, i) { later(function () { el.textContent += ch; }, at + i * 45); });
      at += text.length * 45 + 200;
      later(function () { el.classList.remove("typing"); }, at);
    });
    Array.prototype.slice.call(panel.querySelectorAll("[data-count]")).forEach(function (el) {
      var end = +el.getAttribute("data-count"), pre = el.getAttribute("data-prefix") || "";
      var show = function (v) { el.textContent = pre + Math.round(v).toLocaleString("en-ZA"); };
      if (!moving) { show(end); return; }
      for (var k = 0; k <= 30; k++) (function (k) { later(function () { show(end * (1 - Math.pow(1 - k / 30, 3))); }, 300 + k * 40); })(k);
    });
  }
  function show(k) {
    step = (k + panels.length) % panels.length;
    items.forEach(function (li, i) { li.classList.toggle("on", i === step); });
    var cap = box.querySelector(".setup-caption"), cur = items[step];
    if (cap) cap.innerHTML = "<b>" + cur.querySelector("b").innerHTML + "</b>" + cur.querySelector("em").innerHTML;
    panels.forEach(function (p, i) { p.classList.toggle("on", i === step); });
    dots.forEach(function (d, i) { d.classList.toggle("on", i === step); });
    side.forEach(function (s) { s.classList.toggle("on", (" " + (s.getAttribute("data-for") || "") + " ").indexOf(" " + step + " ") > -1); });
    play(panels[step]);
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!moving || held) return;
    timer = setTimeout(function () {
      if (seen && !document.hidden) show(step + 1); else schedule();
    }, 6000);
  }
  items.forEach(function (li, i) {
    li.querySelector("button").addEventListener("click", function () { held = true; show(i); });
  });
  if (moving) {
    new IntersectionObserver(function (es) {
      var was = seen; seen = es[0].isIntersecting;
      if (seen && !was) show(step);
    }, { threshold: 0.35 }).observe(box.querySelector(".adm"));
  }
  show(0);
})();


// Event types: each type button shows its words in the small gallery, then how a buyer finds
// photos (face search button, or a photo number for types without face search). It works without
// motion too; with motion it also moves to the next type by itself while it is on screen.
(function () {
  "use strict";
  var box = document.querySelector(".type-demo");
  if (!box) return;
  var buttons = Array.prototype.slice.call(box.querySelectorAll(".type-chips button"));
  var data = Array.prototype.slice.call(box.querySelectorAll(".tg-data i"));
  var card = box.querySelector(".tg");
  var slots = Array.prototype.slice.call(card.querySelectorAll("[data-k]"));
  var tiles = Array.prototype.slice.call(card.querySelectorAll(".tg-grid i"));
  var hint = card.querySelector("[data-k=hint]");
  var result = card.querySelector(".tg-result");
  var pool = JSON.parse(box.querySelector(".tg-data").getAttribute("data-pool") || "[]");
  var moving = !window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window;
  var cur = 0, jobs = [], visible = false, held = false, nextAt = 0;

  function later(fn, ms) { jobs.push(setTimeout(fn, ms)); }
  function stop() { jobs.forEach(clearTimeout); jobs = []; card.classList.remove("swap", "tap", "scan", "detect", "found", "typing", "byNumber"); }
  function fill(i) {
    var d = data[i];
    slots.forEach(function (el) { el.textContent = d.getAttribute("data-" + el.getAttribute("data-k")); });
    card.style.setProperty("--h", String((i * 47 + 20) % 360));
    tiles.forEach(function (t, k) {
      t.classList.remove("hit");
      t.setAttribute("data-n", String(40 + i * 6 + k).padStart(4, "0"));
      var same = !!data[i].getAttribute("data-find") && k === (i + 4) % 6;
      var f = pool[(i * 5 + (same ? (i + 1) % 6 : k)) % pool.length], img = t.querySelector("img"), face = t.querySelector(".tg-face");
      if (!f) return;
      img.style.transform = same ? "scaleX(-1)" : "";
      f = same ? [f[0], 100 - f[1], f[2], f[3]] : f;
      var src = "https://images.unsplash.com/photo-" + f[0] + "?auto=format&fit=crop&w=320&h=240&q=70";
      if (img.getAttribute("src") !== src) {
        img.classList.remove("ok");
        img.onload = function () { img.classList.add("ok"); };
        img.src = src;
      }
      face.style.setProperty("--fx", f[1] + "%");
      face.style.setProperty("--fy", f[2] + "%");
      face.style.setProperty("--fs", f[3] + "%");
    });
    result.textContent = "";
  }
  function find(i) {
    var face = !!data[i].getAttribute("data-find");
    var hits = face ? [(i + 1) % 6, (i + 4) % 6] : [(i + 2) % 6];
    if (face) {
      later(function () { card.classList.add("tap"); }, 900);
      later(function () { card.classList.remove("tap"); card.classList.add("scan", "detect"); }, 1150);
    } else {
      var n = tiles[hits[0]].getAttribute("data-n");
      later(function () { card.classList.add("typing", "byNumber"); hint.textContent = ""; }, 900);
      n.split("").forEach(function (c, k) { later(function () { hint.textContent += c; }, 1050 + k * 140); });
    }
    later(function () {
      card.classList.remove("scan", "detect");
      hits.forEach(function (k) { tiles[k].classList.add("hit"); });
      result.textContent = face ? hits.length + " photos found" : "Photo " + tiles[hits[0]].getAttribute("data-n");
      card.classList.add("found");
    }, 2500);
  }
  function show(i) {
    stop();
    cur = (i + data.length) % data.length;
    buttons.forEach(function (b, k) { b.classList.toggle("on", k === cur); b.setAttribute("aria-pressed", k === cur ? "true" : "false"); });
    if (!moving) { fill(cur); return; }
    card.classList.add("swap");
    later(function () { fill(cur); card.classList.remove("swap"); find(cur); }, 300);
    nextAt = Date.now() + 5800;
  }
  function tick() {
    if (moving && visible && !held && !document.hidden && Date.now() >= nextAt) show(cur + 1);
  }
  buttons.forEach(function (b, k) {
    b.addEventListener("click", function () { show(k); nextAt = Date.now() + 9000; });
  });
  box.addEventListener("mouseenter", function () { held = true; });
  box.addEventListener("mouseleave", function () { held = false; nextAt = Math.max(nextAt, Date.now() + 1500); });
  if (moving) {
    new IntersectionObserver(function (es) {
      var was = visible; visible = es[0].isIntersecting;
      if (visible && !was) show(cur);
    }, { threshold: 0.35 }).observe(box);
    setInterval(tick, 250);
  } else {
    show(0);
  }
})();
