// SCSC site motion: scroll reveals, word-by-word headings, photo "develop", parallax,
// a scroll progress line, magnetic buttons, card tilt and a smooth FAQ.
// Plain JavaScript, no libraries. Nothing runs for visitors who prefer reduced motion,
// and without JavaScript every element simply shows as normal.
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;

  var root = document.documentElement;
  root.classList.add("motion");

  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  // ---------- scroll progress line ----------
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);

  // ---------- split headings into words that rise from behind a mask ----------
  function splitWords(el, start, step) {
    if (!el || el.dataset.split) return start;
    el.dataset.split = "1";
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    var d = start;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span");
            w.className = "w";
            w.setAttribute("aria-hidden", "true");
            var inner = document.createElement("span");
            inner.textContent = part;
            inner.style.setProperty("--d", d.toFixed(2) + "s");
            d += step;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      });
    })(el);
    return d;
  }

  // ---------- homepage hero ----------
  var hero = document.querySelector(".hero");
  if (hero) {
    // Move the hero photo into its own layer so it can zoom and drift without moving the text.
    var bg = getComputedStyle(hero).backgroundImage;
    if (bg && bg !== "none") {
      var media = document.createElement("div");
      media.className = "hero-media";
      media.setAttribute("aria-hidden", "true");
      media.style.backgroundImage = bg;
      hero.insertBefore(media, hero.firstChild);
      hero.classList.add("has-media");
    }
    var h1 = hero.querySelector("h1");
    var after = splitWords(h1, 0.35, 0.11);
    var order = [".eyebrow", ".hero-copy", ".hero-actions", ".hero-footer"];
    var delays = [0.15, after + 0.15, after + 0.3, after + 0.45];
    order.forEach(function (sel, i) {
      var el = hero.querySelector(sel);
      if (el) { el.classList.add("hero-in"); el.style.setProperty("--d", delays[i].toFixed(2) + "s"); }
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { hero.classList.add("go"); }); });
    setTimeout(function () { hero.classList.add("settled"); }, 3000);
  }

  // Page heroes on the service, blog and article pages: same word rise, softer.
  $$(".service-hero, .blog-index-hero, .article-hero, .p-hero-copy").forEach(function (ph) {
    var t = splitWords(ph.querySelector("h1"), 0.15, 0.06);
    $$(":scope > :not(h1)", ph).forEach(function (el, i) {
      el.classList.add("hero-in");
      el.style.setProperty("--d", (i === 0 ? 0.05 : t + 0.05 + i * 0.08).toFixed(2) + "s");
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { ph.classList.add("go"); }); });
  });

  // ---------- what reveals on scroll ----------
  var inHero = ".hero, .service-hero, .blog-index-hero, .article-hero, .p-hero, [data-motion-skip]";
  function notInHero(el) { return !el.closest(inHero); }

  // Section headings rise word by word.
  $$("main h2").filter(notInHero).forEach(function (h) {
    if (h.closest(".blog-card")) return;
    splitWords(h, 0, 0.045);
    h.classList.add("split-reveal");
  });
  var quote = document.querySelector(".quote-strip p");
  if (quote) { splitWords(quote, 0, 0.05); quote.classList.add("split-reveal"); }

  // Photos "develop" like a print coming up.
  var photoSel = ".story-card, .founding-image, .about-photo, .blog-card img, .article-figure img";
  $$(photoSel).forEach(function (el) { el.classList.add("develop"); });

  // Everything else fades up, staggered among neighbours.
  var fadeSel = [
    ".section-label", ".eyebrow", ".manifesto-grid p", ".philosophy-words span",
    ".service-row", ".blog-card", ".founding-price", ".founding-lead", ".founding li",
    ".fine-print", ".founding .button", ".about-copy p", ".about-copy .text-link",
    ".faq details", ".contact-copy > *", ".contact-card", ".journal-all-link",
    "main section p", "main section ul", "main section ol", "main section h3",
    "main section .button", "main section details", "main section form",
    "main article p", "main article h3", "main article ul"
  ].join(",");
  $$(fadeSel).forEach(function (el) {
    if (!notInHero(el) || el.classList.contains("split-reveal")) return;
    // Don't double-animate: skip anything inside an element that already animates.
    var p = el.parentElement;
    while (p && p !== document.body) {
      if (p.classList.contains("reveal") || p.classList.contains("develop") || p.classList.contains("split-reveal")) return;
      p = p.parentElement;
    }
    el.classList.add("reveal");
  });

  var io = new IntersectionObserver(function (entries) {
    var shown = entries.filter(function (e) { return e.isIntersecting; })
      .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; });
    shown.forEach(function (e, i) {
      var el = e.target;
      if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", Math.min(i * 0.08, 0.64).toFixed(2) + "s");
      el.classList.add("in");
      io.unobserve(el);
      if (el.classList.contains("founding-price")) countUp(el);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal, .develop, .split-reveal").forEach(function (el) { io.observe(el); });

  // ---------- count the Founding Five price up ----------
  function countUp(el) {
    var m = el.textContent.match(/^(\D*)([\d,]+)(.*)$/);
    if (!m) return;
    var target = parseInt(m[2].replace(/,/g, ""), 10);
    var t0 = null, ms = 1400;
    el.setAttribute("aria-label", el.textContent);
    function fmt(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
    function tick(t) {
      if (!t0) t0 = t;
      var k = Math.min((t - t0) / ms, 1);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = m[1] + fmt(Math.round(target * eased)) + m[3];
      if (k < 1) requestAnimationFrame(tick);
    }
    setTimeout(function () { requestAnimationFrame(tick); }, 250);
  }

  // ---------- scroll-linked: progress line and parallax ----------
  var media = document.querySelector(".hero-media");
  var parallax = $$(".founding-image, .about-photo, .story-card, .quote-strip");
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight;
      var h = document.documentElement.scrollHeight - vh;
      bar.style.transform = "scaleX(" + (h > 0 ? Math.min(y / h, 1) : 0).toFixed(4) + ")";
      if (media && y < vh * 1.2) {
        media.style.setProperty("--py", (y * 0.28).toFixed(1) + "px");
        hero.style.setProperty("--fade", Math.max(1 - y / (vh * 0.75), 0).toFixed(3));
      }
      parallax.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / vh; // -1 .. 1 through the viewport
        el.style.setProperty("--pp", (50 + p * 14).toFixed(2) + "%");
      });
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  // ---------- pointer touches (mouse and trackpad only) ----------
  if (finePointer) {
    // Buttons lean gently toward the cursor.
    $$(".button, .nav-cta").forEach(function (b) {
      b.classList.add("magnetic");
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) / r.width;
        var yy = (e.clientY - r.top - r.height / 2) / r.height;
        b.style.setProperty("--mx", (x * 10).toFixed(1) + "px");
        b.style.setProperty("--my", (yy * 8).toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", function () { b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px"); });
    });
    // Journal cards tilt a touch under the cursor.
    $$(".blog-card").forEach(function (c) {
      c.classList.add("tilt");
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var yy = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty("--rx", (-yy * 4).toFixed(2) + "deg");
        c.style.setProperty("--ry", (x * 5).toFixed(2) + "deg");
      });
      c.addEventListener("pointerleave", function () { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }

  // ---------- FAQ opens and closes smoothly ----------
  $$("details").forEach(function (d) {
    var summary = d.querySelector("summary");
    if (!summary || !d.animate) return;
    var anim = null;
    summary.addEventListener("click", function (e) {
      e.preventDefault();
      if (anim) anim.cancel();
      var start = d.offsetHeight;
      var closing = d.open;
      if (!closing) d.open = true;
      var end = closing ? summary.offsetHeight + parseFloat(getComputedStyle(d).paddingTop) + parseFloat(getComputedStyle(d).paddingBottom) : d.offsetHeight;
      d.style.overflow = "hidden";
      anim = d.animate({ height: [start + "px", end + "px"] }, { duration: 380, easing: "cubic-bezier(.22,.61,.36,1)" });
      anim.onfinish = function () { if (closing) d.open = false; d.style.overflow = ""; anim = null; };
      anim.oncancel = function () { d.style.overflow = ""; };
    });
  });
})();
