/* ==========================================================================
   شركة الإخلاص للتوريدات العمومية — main.js
   Vanilla JS only. Every block is defensive: a page that lacks a widget
   simply skips it.
   ========================================================================== */
(function () {
  'use strict';

  var WA_MAIN = '201029557498';
  var DESKTOP_QUERY = '(min-width: 992px)';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ----------------------------------------------------------------------
     1. Mobile navigation
     ---------------------------------------------------------------------- */
  function initNav() {
    var toggle = $('.nav-toggle');
    var menu = $('#nav-menu');
    var overlay = $('.nav-overlay');
    var closeBtn = $('.nav-close');
    var header = $('.site-header');
    if (!toggle || !menu) { return; }

    var desktop = window.matchMedia(DESKTOP_QUERY);
    var isOpen = false;
    var lastFocused = null;

    function focusables() {
      return $$('a[href], button:not([disabled]), input, select, textarea', menu)
        .filter(function (el) { return el.offsetParent !== null; });
    }

    function lockScroll(on) {
      var bar = window.innerWidth - document.documentElement.clientWidth;
      if (on) {
        document.body.classList.add('nav-open');
        if (bar > 0) { document.body.style.paddingInlineEnd = bar + 'px'; }
      } else {
        document.body.classList.remove('nav-open');
        document.body.style.paddingInlineEnd = '';
      }
    }

    function open() {
      if (isOpen || desktop.matches) { return; }
      isOpen = true;
      lastFocused = document.activeElement;
      menu.classList.add('is-open');
      menu.removeAttribute('inert');
      if (overlay) { overlay.classList.add('is-open'); }
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'إغلاق القائمة');
      lockScroll(true);
      var f = focusables();
      if (f.length) { f[0].focus(); }
    }

    function close(returnFocus) {
      if (!isOpen) { return; }
      isOpen = false;
      menu.classList.remove('is-open');
      if (overlay) { overlay.classList.remove('is-open'); }
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'فتح القائمة');
      lockScroll(false);
      if (returnFocus !== false) {
        if (lastFocused && document.contains(lastFocused)) { lastFocused.focus(); }
        else { toggle.focus(); }
      }
    }

    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      if (isOpen) { close(); } else { open(); }
    });

    if (closeBtn) { closeBtn.addEventListener('click', function () { close(); }); }
    if (overlay) { overlay.addEventListener('click', function () { close(); }); }

    // Any link inside the panel closes it (same-page anchors included).
    menu.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a') : null;
      if (link && isOpen) { close(false); }
    });

    document.addEventListener('keydown', function (e) {
      if (!isOpen) { return; }
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === 'Tab') {
        var f = focusables();
        if (!f.length) { return; }
        var first = f[0];
        var last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    });

    // Crossing the desktop breakpoint must never leave a locked body behind.
    function handleBreakpoint(mq) {
      if (mq.matches) {
        menu.classList.remove('is-open');
        if (overlay) { overlay.classList.remove('is-open'); }
        toggle.setAttribute('aria-expanded', 'false');
        lockScroll(false);
        isOpen = false;
      }
    }
    if (desktop.addEventListener) { desktop.addEventListener('change', handleBreakpoint); }
    else if (desktop.addListener) { desktop.addListener(handleBreakpoint); }
    handleBreakpoint(desktop);

    // Sticky header shadow
    if (header) {
      var onScroll = function () {
        header.classList.toggle('is-stuck', window.scrollY > 8);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* ----------------------------------------------------------------------
     2. Hero slideshow
     ---------------------------------------------------------------------- */
  function initHero() {
    var wrap = $('.hero-slides');
    if (!wrap) { return; }
    var slides = $$('.hero-slide', wrap);
    var dots = $$('.hero-dot');
    if (slides.length < 2) { return; }

    var index = 0;
    var timer = null;
    var DELAY = 6000;

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle('is-active', n === index); });
      dots.forEach(function (d, n) {
        d.classList.toggle('is-active', n === index);
        d.setAttribute('aria-selected', n === index ? 'true' : 'false');
      });
    }

    function start() {
      if (reduceMotion) { return; }
      stop();
      timer = window.setInterval(function () { show(index + 1); }, DELAY);
    }
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }

    dots.forEach(function (dot, n) {
      dot.addEventListener('click', function () { show(n); start(); });
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else { start(); }
    });

    show(0);
    start();
  }

  /* ----------------------------------------------------------------------
     3. Reveal on scroll
     ---------------------------------------------------------------------- */
  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) { return; }
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        var el = entry.target;
        var delay = parseInt(el.getAttribute('data-delay') || '0', 10);
        window.setTimeout(function () { el.classList.add('is-in'); }, delay);
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------------------
     4. Animated counters
     ---------------------------------------------------------------------- */
  function initCounters() {
    var nums = $$('[data-count]');
    if (!nums.length) { return; }

    function run(el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      if (isNaN(target)) { return; }
      if (reduceMotion) { el.textContent = target + suffix; return; }
      var start = null;
      var DUR = 1400;
      function step(ts) {
        if (start === null) { start = ts; }
        var p = Math.min((ts - start) / DUR, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) { window.requestAnimationFrame(step); }
      }
      window.requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window)) {
      nums.forEach(run);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.4 });
    nums.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------------------
     5. Gallery lightbox
     ---------------------------------------------------------------------- */
  function initLightbox() {
    var items = $$('.gallery-item');
    var box = $('#lightbox');
    if (!items.length || !box) { return; }

    var img = $('#lb-img', box);
    var cap = $('#lb-cap', box);
    var counter = $('#lb-count', box);
    var btnClose = $('.lb-close', box);
    var btnPrev = $('.lb-prev', box);
    var btnNext = $('.lb-next', box);
    var current = 0;
    var lastFocused = null;

    function render(i) {
      current = (i + items.length) % items.length;
      var el = items[current];
      img.src = el.getAttribute('data-full');
      img.alt = el.getAttribute('data-cap') || '';
      if (cap) { cap.textContent = el.getAttribute('data-cap') || ''; }
      if (counter) { counter.textContent = (current + 1) + ' / ' + items.length; }
    }

    function open(i) {
      lastFocused = document.activeElement;
      render(i);
      box.classList.add('is-open');
      box.setAttribute('aria-hidden', 'false');
      document.body.classList.add('nav-open');
      if (btnClose) { btnClose.focus(); }
    }

    function close() {
      box.classList.remove('is-open');
      box.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('nav-open');
      if (lastFocused && document.contains(lastFocused)) { lastFocused.focus(); }
    }

    items.forEach(function (el, i) {
      el.addEventListener('click', function () { open(i); });
    });

    if (btnClose) { btnClose.addEventListener('click', close); }
    if (btnPrev) { btnPrev.addEventListener('click', function () { render(current - 1); }); }
    if (btnNext) { btnNext.addEventListener('click', function () { render(current + 1); }); }

    box.addEventListener('click', function (e) {
      if (e.target === box) { close(); }
    });

    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) { return; }
      if (e.key === 'Escape' || e.key === 'Esc') { close(); }
      // RTL: ArrowLeft moves forward visually, ArrowRight moves back.
      else if (e.key === 'ArrowLeft') { render(current + 1); }
      else if (e.key === 'ArrowRight') { render(current - 1); }
    });

    // Swipe support
    var sx = 0, sy = 0;
    box.addEventListener('touchstart', function (e) {
      sx = e.changedTouches[0].clientX;
      sy = e.changedTouches[0].clientY;
    }, { passive: true });
    box.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
        render(dx < 0 ? current + 1 : current - 1);
      }
    }, { passive: true });
  }

  /* ----------------------------------------------------------------------
     6. Shop: category filter + search
     ---------------------------------------------------------------------- */
  function initShop() {
    var grid = $('#product-grid');
    if (!grid) { return; }

    var products = $$('.product', grid);
    var chips = $$('.filter-bar .chip');
    var search = $('#shop-search');
    var empty = $('#shop-empty');
    var countEl = $('#shop-count');
    var activeCat = 'all';

    function normalize(s) {
      return (s || '')
        .toString()
        .replace(/[ً-ٰٟ]/g, '')   // harakat
        .replace(/[أإآ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
    }

    function apply() {
      var q = normalize(search ? search.value : '');
      var shown = 0;
      products.forEach(function (p) {
        var cat = p.getAttribute('data-cat') || '';
        var hay = normalize(p.getAttribute('data-search') + ' ' + p.textContent);
        var okCat = activeCat === 'all' || cat.split(' ').indexOf(activeCat) !== -1;
        var okQ = !q || hay.indexOf(q) !== -1;
        var visible = okCat && okQ;
        p.classList.toggle('is-hidden', !visible);
        if (visible) { shown++; }
      });
      if (empty) { empty.classList.toggle('is-visible', shown === 0); }
      if (countEl) { countEl.textContent = shown; }
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeCat = chip.getAttribute('data-filter') || 'all';
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        apply();
      });
    });

    if (search) {
      search.addEventListener('input', apply);
      search.addEventListener('search', apply);
    }

    apply();
  }

  /* ----------------------------------------------------------------------
     7. WhatsApp order buttons
     ---------------------------------------------------------------------- */
  function initOrderLinks() {
    $$('[data-order]').forEach(function (link) {
      var name = link.getAttribute('data-order');
      var msg = 'السلام عليكم، أرغب في الاستفسار عن: ' + name + ' — من موقع شركة الإخلاص للتوريدات العمومية.';
      link.setAttribute('href', 'https://wa.me/' + WA_MAIN + '?text=' + encodeURIComponent(msg));
    });
  }

  /* ----------------------------------------------------------------------
     8. Contact form -> WhatsApp
     ---------------------------------------------------------------------- */
  function initContactForm() {
    var form = $('#contact-form');
    if (!form) { return; }
    var status = $('#form-status');

    function setError(field, on) {
      var wrap = field.closest('.field');
      if (wrap) { wrap.classList.toggle('has-error', !!on); }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = form.elements['name'];
      var phone = form.elements['phone'];
      var subject = form.elements['subject'];
      var message = form.elements['message'];
      var ok = true;

      if (!name.value.trim()) { setError(name, true); ok = false; } else { setError(name, false); }

      var digits = phone.value.replace(/[^\d]/g, '');
      if (!/^(00201|201|01)[0-9]{9,10}$/.test(digits) && digits.length < 10) {
        setError(phone, true); ok = false;
      } else { setError(phone, false); }

      if (!message.value.trim()) { setError(message, true); ok = false; } else { setError(message, false); }

      if (!ok) {
        var bad = form.querySelector('.field.has-error input, .field.has-error textarea');
        if (bad) { bad.focus(); }
        return;
      }

      var lines = [
        'طلب جديد من موقع شركة الإخلاص',
        '',
        'الاسم: ' + name.value.trim(),
        'رقم التواصل: ' + phone.value.trim(),
        'الموضوع: ' + (subject && subject.value ? subject.value : 'استفسار عام'),
        '',
        'التفاصيل:',
        message.value.trim()
      ];

      window.open('https://wa.me/' + WA_MAIN + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');

      if (status) {
        status.classList.add('is-visible');
        status.focus && status.focus();
      }
      form.reset();
    });

    $$('input, textarea, select', form).forEach(function (el) {
      el.addEventListener('input', function () { setError(el, false); });
    });
  }

  /* ----------------------------------------------------------------------
     9. Developer widget (footer, bottom-left)
     ---------------------------------------------------------------------- */
  function initDevWidget() {
    var widget = $('#dev-widget');
    if (!widget) { return; }
    var btn = $('.dev-btn', widget);
    var card = $('.dev-card', widget);
    if (!btn || !card) { return; }

    function setOpen(on) {
      widget.classList.toggle('is-open', on);
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      card.setAttribute('aria-hidden', on ? 'false' : 'true');
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!widget.classList.contains('is-open'));
    });

    card.addEventListener('click', function (e) { e.stopPropagation(); });

    document.addEventListener('click', function () {
      if (widget.classList.contains('is-open')) { setOpen(false); }
    });

    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && widget.classList.contains('is-open')) {
        setOpen(false);
        btn.focus();
      }
    });

    setOpen(false);
  }

  /* ----------------------------------------------------------------------
     10. Map embed — Bing needs explicit w/h pixels, so match the container.
     Without this the embed renders at a fixed 1200x520 and shows its own
     scrollbars inside the frame on narrow screens.
     ---------------------------------------------------------------------- */
  function initMap() {
    var frame = $('.map-frame');
    if (!frame) { return; }
    var ifr = $('iframe[data-map]', frame);
    if (!ifr) { return; }

    var base = ifr.getAttribute('data-map');
    var lastW = 0, lastH = 0, timer = null;

    function fit() {
      var w = Math.max(240, Math.round(frame.clientWidth));
      var h = Math.max(240, Math.round(frame.clientHeight));
      if (Math.abs(w - lastW) < 40 && Math.abs(h - lastH) < 40) { return; }
      lastW = w; lastH = h;
      ifr.src = base + '&w=' + w + '&h=' + h;
    }

    fit();
    window.addEventListener('resize', function () {
      window.clearTimeout(timer);
      timer = window.setTimeout(fit, 350);
    });
  }

  /* ----------------------------------------------------------------------
     11. Misc
     ---------------------------------------------------------------------- */
  function initMisc() {
    $$('[data-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  /* ---------------------------------------------------------------------- */
  function boot() {
    initNav();
    initHero();
    initReveal();
    initCounters();
    initLightbox();
    initShop();
    initOrderLinks();
    initContactForm();
    initDevWidget();
    initMap();
    initMisc();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
