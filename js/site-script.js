(function () {
  const SB = window.SB = window.SB || {};

  SB.SITE_JS = `(function () {
  var body = document.body;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  if (body.getAttribute('data-motion') !== 'none' && !reduce) {
    body.classList.add('motion-on');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      items.forEach(function (el) { io.observe(el); });
    } else {
      items.forEach(function (el) { el.classList.add('is-in'); });
    }
  }

  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  if (nav) {
    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        body.classList.remove('nav-open');
        if (burger) burger.setAttribute('aria-expanded', 'false');
      }
    });
  }
  window.addEventListener('resize', function () {
    if (window.innerWidth > 780 && body.classList.contains('nav-open')) {
      body.classList.remove('nav-open');
      if (burger) burger.setAttribute('aria-expanded', 'false');
    }
  });

  var form = document.querySelector('[data-demo-form]');
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var ok = form.querySelector('.form-ok');
      var btn = form.querySelector('button[type="submit"]');
      if (ok) ok.hidden = false;
      if (btn) { btn.textContent = 'Заявка отправлена'; btn.disabled = true; }
      form.querySelectorAll('input, textarea').forEach(function (field) { field.disabled = true; });
    });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();`;
})();
