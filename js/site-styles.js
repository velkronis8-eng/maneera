(function () {
  const SB = window.SB = window.SB || {};

  SB.SITE_CSS = `
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0; background: var(--bg); color: var(--ink);
  font-family: var(--body); font-size: 16px; line-height: 1.6;
  -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
  overflow-x: hidden;
}
img { max-width: 100%; display: block; }
a { color: inherit; text-decoration: none; }
button, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
h1, h2, h3, h4, p, figure, blockquote { margin: 0; }
::selection { background: var(--brand); color: var(--brand-ink); }
:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }
.wrap { width: min(1180px, calc(100% - 48px)); margin: 0 auto; }
section[id], div[id] { scroll-margin-top: 96px; }

.eyebrow {
  display: inline-flex; align-items: center; gap: 10px;
  font-family: var(--mono); font-size: 10.5px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase;
  color: var(--muted);
}
.eyebrow::before { content: ""; width: 26px; height: 1px; background: var(--accent); }
h1, h2, h3, .logo-text, .price-name, .float-card b {
  font-family: var(--display); letter-spacing: var(--tracking);
}

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  min-height: 50px; padding: 0 24px; border-radius: 999px; border: 1px solid transparent;
  background: var(--brand); color: var(--brand-ink); font-size: 13.5px; font-weight: 650;
  line-height: 1; text-align: center; position: relative; overflow: hidden;
  transition: transform .25s cubic-bezier(.2,.7,.2,1), filter .25s ease, background .25s ease, border-color .25s ease, color .25s ease;
}
.btn::after { content: "\\2192"; font-size: 13px; transition: transform .25s ease; }
.btn:hover { transform: translateY(-2px); filter: brightness(1.05); }
.btn:hover::after { transform: translateX(4px); }
.btn:active { transform: translateY(0); }
.btn-ghost { background: transparent; color: var(--ink); border-color: var(--line); }
.btn-ghost::after { content: "\\2197"; }
.btn-ghost:hover { background: var(--surface-2); border-color: var(--ink); filter: none; }
.btn-sm { min-height: 40px; padding: 0 18px; font-size: 12px; }
.btn-invert { background: var(--brand-ink); color: var(--brand); }
.btn-invert:hover { filter: none; opacity: .92; }

/* HEADER */
.site-head {
  position: fixed; left: 0; right: 0; top: 0; z-index: 40;
  border-bottom: 1px solid transparent;
  transition: background .3s ease, border-color .3s ease, backdrop-filter .3s ease;
}
.site-head.is-stuck {
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: blur(18px) saturate(1.3); -webkit-backdrop-filter: blur(18px) saturate(1.3);
  border-bottom-color: var(--line);
}
.head-inner { height: 84px; display: flex; align-items: center; gap: 28px; }
.logo { display: flex; align-items: center; gap: 11px; font-weight: 650; font-size: 16px; min-width: 0; }
.logo-mark {
  width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
  background: var(--brand); color: var(--brand-ink); display: grid; place-items: center;
  font-family: var(--display); font-size: 16px; font-weight: 700;
}
.logo-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 230px; }
.nav { display: flex; align-items: center; gap: 26px; margin-left: auto; font-size: 12.5px; color: var(--ink-2); }
.nav a { padding: 8px 0; position: relative; white-space: nowrap; }
.nav a::after { content: ""; position: absolute; left: 0; right: 100%; bottom: 2px; height: 1px; background: var(--accent); transition: right .25s ease; }
.nav a:hover { color: var(--ink); }
.nav a:hover::after { right: 0; }
.head-actions { display: flex; align-items: center; gap: 10px; margin-left: 6px; }
.burger {
  display: none; width: 40px; height: 40px; border: 1px solid var(--line);
  background: var(--surface); border-radius: 50%; padding: 12px; flex-direction: column; gap: 5px; justify-content: center;
}
.burger span { display: block; height: 1.5px; background: var(--ink); border-radius: 2px; transition: transform .2s; }

/* HERO */
.hero { position: relative; padding: clamp(120px, 14vw, 190px) 0 clamp(56px, 7vw, 104px); overflow: hidden; }
.hero::before {
  content: ""; position: absolute; inset: -20% -10% auto; height: 90%; pointer-events: none;
  background:
    radial-gradient(640px 420px at 78% 18%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 70%),
    radial-gradient(560px 380px at 12% 6%, color-mix(in srgb, var(--brand) 20%, transparent), transparent 72%);
  filter: blur(10px); opacity: .9;
}
.hero::after {
  content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .28; mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.35'/%3E%3C/svg%3E");
}
.hero-grid { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1.06fr) minmax(0, .94fr); gap: clamp(36px, 5vw, 76px); align-items: center; }
.hero-copy { min-width: 0; }
.hero h1 {
  font-size: clamp(48px, 8.4vw, 128px); line-height: .9; font-weight: 700; letter-spacing: -.05em;
  margin: 22px 0 26px; text-wrap: balance; hyphens: none;
}
.lead { font-size: clamp(16px, 1.35vw, 19px); line-height: 1.55; color: var(--ink-2); max-width: 46ch; }
.hero-cta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 32px; }
.hero-facts { list-style: none; padding: 0; margin: 30px 0 0; display: flex; flex-wrap: wrap; gap: 8px 22px; font-family: var(--mono); font-size: 10.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
.hero-facts li { display: flex; align-items: center; gap: 8px; }
.hero-facts li::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--accent); flex-shrink: 0; }
.hero-visual { position: relative; min-width: 0; }
.visual-frame {
  position: relative; overflow: hidden; border-radius: calc(var(--r-lg) + 6px);
  background: var(--surface-2); border: 1px solid var(--line);
  box-shadow: var(--shadow); aspect-ratio: 5 / 4.35;
  transition: transform .8s cubic-bezier(.2,.7,.2,1);
}
.hero-visual:hover .visual-frame { transform: scale(1.015) rotate(-.4deg); }
.visual-frame img { width: 100%; height: 100%; object-fit: cover; }
.float-card {
  position: absolute; left: -18px; bottom: 26px; min-width: 190px;
  background: color-mix(in srgb, var(--surface) 82%, transparent);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--line); border-radius: var(--r);
  padding: 16px 20px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 3px;
}
.float-card span { font-family: var(--mono); font-size: 9px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.float-card b { font-size: 21px; line-height: 1.05; font-weight: 650; }
.float-card::before {
  content: ""; position: absolute; top: 16px; right: 16px; width: 6px; height: 6px;
  border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 18%, transparent);
}

body[data-hero="b"] .hero-grid { grid-template-columns: 1fr; text-align: center; gap: 46px; }
body[data-hero="b"] .hero-copy { max-width: 900px; margin: 0 auto; }
body[data-hero="b"] .hero .eyebrow { justify-content: center; }
body[data-hero="b"] .eyebrow::before { display: none; }
body[data-hero="b"] .lead { margin: 0 auto; }
body[data-hero="b"] .hero-cta, body[data-hero="b"] .hero-facts { justify-content: center; }
body[data-hero="b"] .hero-visual { width: 100%; max-width: 980px; margin: 0 auto; }
body[data-hero="b"] .visual-frame { aspect-ratio: 16 / 8.4; }
body[data-hero="b"] .float-card { left: auto; right: 24px; bottom: 24px; }
body[data-hero="c"] .hero-grid { grid-template-columns: 1fr; gap: 40px; }
body[data-hero="c"] .hero-copy { max-width: 1040px; }
body[data-hero="c"] h1 { font-size: clamp(54px, 8.6vw, 132px); max-width: 17ch; }
body[data-hero="c"] .visual-frame { aspect-ratio: 21 / 8.6; }

/* SECTIONS */
.section { padding: var(--pad-y, clamp(64px, 8vw, 118px)) 0; border-top: 1px solid var(--line); position: relative; }
.section--soft { background: var(--bg-2); }
.sec-head { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: 24px 64px; align-items: end; margin-bottom: clamp(32px, 4vw, 56px); }
.sec-head h2 { font-size: clamp(36px, 5.4vw, 84px); line-height: .94; font-weight: 700; letter-spacing: -.045em; margin-top: 18px; text-wrap: balance; }
.sec-head p { color: var(--ink-2); font-size: 15px; line-height: 1.6; max-width: 42ch; padding-bottom: 10px; }

/* ABOUT */
.about-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: clamp(32px, 5vw, 80px); align-items: start; }
.about-copy h2 { font-size: clamp(34px, 4.8vw, 74px); line-height: .96; font-weight: 700; letter-spacing: -.045em; margin: 16px 0 22px; text-wrap: balance; }
.about-copy p { color: var(--ink-2); max-width: 58ch; margin-bottom: 16px; }
.about-copy .about-lead { font-size: clamp(19px, 1.75vw, 24px); color: var(--ink); line-height: 1.45; letter-spacing: -.015em; }
.about-side { display: flex; flex-direction: column; border-top: 1px solid var(--line-2); }
.about-row { padding: 24px 0; display: flex; gap: 20px; border-bottom: 1px solid var(--line); transition: padding-left .25s ease, border-color .25s ease; }
.about-row:hover { padding-left: 8px; border-bottom-color: var(--line-2); }
.about-row > span { font-family: var(--mono); font-size: 10.5px; color: var(--accent); padding-top: 7px; letter-spacing: .1em; }
.about-row b { display: block; font-size: 17px; font-weight: 650; margin-bottom: 5px; letter-spacing: -.015em; }
.about-row p { font-size: 13.5px; color: var(--muted); line-height: 1.55; margin: 0; }

/* SERVICES */
.services-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.service {
  display: flex; flex-direction: column; min-height: 270px; padding: 24px;
  border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface);
  overflow: hidden; position: relative;
  transition: background .3s ease, color .3s ease, transform .35s cubic-bezier(.2,.7,.2,1), border-color .3s ease;
}
.service::before {
  content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity .35s ease;
  background: radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, var(--accent) 26%, transparent), transparent 62%);
}
.service:hover { transform: translateY(-6px); background: var(--ink); color: var(--bg); border-color: var(--ink); }
.service:hover::before { opacity: .5; }
.service:hover p, .service:hover .s-num { color: color-mix(in srgb, var(--bg) 72%, transparent); }
.service:hover .s-link { color: var(--bg); }
.service .s-num { font-family: var(--mono); font-size: 44px; line-height: 1; font-weight: 600; letter-spacing: -.05em; color: color-mix(in srgb, var(--ink) 16%, transparent); position: relative; transition: color .3s ease; }
.service:hover .s-num { color: color-mix(in srgb, var(--bg) 30%, transparent); }
.service h3 { font-size: 22px; font-weight: 650; margin: 22px 0 10px; line-height: 1.14; letter-spacing: -.025em; position: relative; }
.service p { font-size: 13px; line-height: 1.58; color: var(--muted); margin: 0; position: relative; }
.service .s-link { margin-top: auto; padding-top: 26px; font-family: var(--mono); font-size: 10.5px; letter-spacing: .12em; text-transform: uppercase; font-weight: 600; color: var(--ink); display: flex; align-items: center; gap: 8px; position: relative; }
.service .s-link::after { content: "\\2192"; color: var(--accent); transition: transform .2s; }
.service:hover .s-link::after { transform: translateX(4px); }


/* GALLERY */
.gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.shot { position: relative; overflow: hidden; border-radius: var(--r); border: 1px solid var(--line); background: var(--surface-2); aspect-ratio: 4 / 3; }
.shot:first-child { grid-column: span 2; grid-row: span 2; aspect-ratio: auto; }
.shot img { width: 100%; height: 100%; object-fit: cover; transition: transform 1s cubic-bezier(.2,.7,.2,1); }
.shot:hover img { transform: scale(1.05); }
.shot figcaption {
  position: absolute; left: 14px; bottom: 14px; z-index: 1;
  background: color-mix(in srgb, var(--bg) 78%, transparent);
  backdrop-filter: blur(10px); border: 1px solid var(--line);
  border-radius: 999px; padding: 6px 13px; font-family: var(--mono); font-size: 9.5px; letter-spacing: .08em; text-transform: uppercase; font-weight: 600; color: var(--ink-2);
}

/* PRICING */
.price-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; align-items: stretch; }
.price { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); padding: 26px; transition: transform .3s, border-color .3s; }
.price:hover { transform: translateY(-4px); border-color: var(--line-2); }
.price-note { font-family: var(--mono); font-size: 9.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
.price-name { font-size: 26px; font-weight: 700; letter-spacing: -.03em; margin: 18px 0 6px; }
.price-value { font-family: var(--display); font-size: clamp(30px, 3vw, 44px); line-height: 1; font-weight: 700; color: var(--accent); letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
.price ul { list-style: none; margin: 22px 0 26px; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.price li { font-size: 13px; color: var(--ink-2); display: flex; gap: 10px; align-items: flex-start; line-height: 1.45; }
.price li::before { content: "✳"; color: var(--accent); font-size: 10px; line-height: 1.7; }
.price .btn { margin-top: auto; width: 100%; }
.price.featured { background: var(--ink); border-color: var(--ink); color: var(--bg); box-shadow: var(--shadow); }
.price.featured .price-note, .price.featured .price-value { color: color-mix(in srgb, var(--bg) 62%, transparent); }
.price.featured li { color: color-mix(in srgb, var(--bg) 88%, transparent); }
.price.featured li::before { color: var(--accent); }
.price.featured .btn { background: var(--bg); color: var(--ink); }
.price.featured .btn::after { content: "\\2197"; }

/* TEAM */
.team-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.person { border-top: 1px solid var(--line-2); padding: 24px 0 8px; }
.avatar {
  width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center;
  background: var(--surface-2); border: 1px solid var(--line); color: var(--accent);
  font-family: var(--mono); font-size: 11px; letter-spacing: .04em;
}
.person b { display: block; font-family: var(--display); font-size: 22px; font-weight: 650; letter-spacing: -.03em; margin: 20px 0 8px; }
.person p { font-size: 13px; color: var(--muted); line-height: 1.55; margin: 0; max-width: 34ch; }

/* QUOTES */
.quotes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.quote { border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); padding: 26px; display: flex; flex-direction: column; }
.quote::before { content: "“"; font-family: var(--display); font-size: 54px; line-height: .5; color: var(--accent); height: 26px; }
.quote p { font-size: 15px; line-height: 1.55; color: var(--ink-2); margin: 16px 0 24px; }
.quote span { margin-top: auto; font-family: var(--mono); font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
.quote:first-child { background: var(--ink); border-color: var(--ink); color: var(--bg); }
.quote:first-child p { color: color-mix(in srgb, var(--bg) 88%, transparent); font-size: clamp(18px, 1.8vw, 24px); line-height: 1.4; letter-spacing: -.02em; }
.quote:first-child span { color: color-mix(in srgb, var(--bg) 55%, transparent); }

/* FAQ */
.faq-grid { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: clamp(28px, 5vw, 80px); align-items: start; }
.faq-grid .sec-head { display: block; margin: 0; }
.faq-grid .sec-head p { margin-top: 20px; padding: 0; }
.faq-list { border-top: 1px solid var(--line); }
.faq-item { border-bottom: 1px solid var(--line); }
.faq-item summary {
  list-style: none; cursor: pointer; display: flex; justify-content: space-between; gap: 18px;
  align-items: center; padding: 24px 0; font-size: clamp(16px, 1.4vw, 19px); font-weight: 600; color: var(--ink); letter-spacing: -.01em;
}
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after { content: "+"; font-family: var(--mono); font-size: 18px; color: var(--accent); transition: transform .25s; }
.faq-item[open] summary::after { content: "−"; }
.faq-item p { font-size: 13.5px; line-height: 1.6; color: var(--muted); padding: 0 40px 22px 0; margin: 0; }

/* CTA */
.cta-section { padding: clamp(48px, 6vw, 86px) 0; }
.cta-band {
  background: var(--ink); color: var(--bg); border-radius: var(--r-lg);
  padding: clamp(36px, 5.5vw, 72px); display: flex; align-items: center; justify-content: space-between;
  gap: 32px; flex-wrap: wrap; position: relative; overflow: hidden;
}
.cta-band::after {
  content: ""; position: absolute; right: -120px; top: -160px; width: 420px; height: 420px;
  border: 1px solid currentColor; opacity: .14; border-radius: 50%; pointer-events: none;
}
.cta-band h2 { font-size: clamp(32px, 5.2vw, 76px); line-height: .98; font-weight: 700; letter-spacing: -.04em; max-width: 660px; position: relative; }
.cta-band p { margin-top: 14px; font-size: 14px; opacity: .72; max-width: 480px; position: relative; }
.cta-band .btn { position: relative; flex-shrink: 0; background: var(--bg); color: var(--ink); }
.cta-band .btn::after { content: "\\2197"; }

/* CONTACTS */
.contact-grid { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: clamp(32px, 5vw, 80px); align-items: start; }
.contact-grid h2 { font-size: clamp(34px, 5vw, 76px); line-height: .99; font-weight: 700; letter-spacing: -.04em; margin: 16px 0 18px; text-wrap: balance; }
.contact-list { list-style: none; margin: 30px 0 0; padding: 0; display: flex; flex-direction: column; }
.contact-list li { padding: 16px 0; border-top: 1px solid var(--line); display: grid; grid-template-columns: 100px 1fr; gap: 16px; align-items: baseline; }
.contact-list li:first-child { border-top: 0; }
.contact-list span { font-family: var(--mono); font-size: 9.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
.contact-list a, .contact-list p { font-size: 15px; color: var(--ink); margin: 0; }
.contact-list a:hover { color: var(--accent); }
.form-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: clamp(22px, 3vw, 34px); box-shadow: var(--shadow); }
.form-card form { display: flex; flex-direction: column; gap: 16px; }
.form-card label { display: flex; flex-direction: column; gap: 7px; font-family: var(--mono); font-size: 9.5px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
.form-card input, .form-card textarea {
  width: 100%; background: var(--bg); border: 1px solid var(--line); border-radius: var(--r-sm);
  padding: 12px 14px; font-family: var(--body); font-size: 14px; color: var(--ink); transition: border-color .2s, box-shadow .2s;
}
.form-card textarea { resize: vertical; min-height: 90px; }
.form-card input:focus, .form-card textarea:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 3px color-mix(in srgb, var(--brand) 14%, transparent); }
.form-card .btn { width: 100%; margin-top: 4px; }
.form-card .form-note { font-size: 10.5px; color: var(--muted); line-height: 1.5; margin: 0; }
.form-card .form-ok { font-size: 12px; color: var(--green, #1c9a62); line-height: 1.5; }

/* FOOTER */
.site-foot { border-top: 1px solid var(--line); padding: 44px 0 0; background: var(--bg); position: relative; overflow: hidden; }
.foot-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 32px; flex-wrap: wrap; padding-bottom: 34px; }
.foot-brand { display: flex; flex-direction: column; gap: 10px; max-width: 340px; }
.foot-brand .logo { font-size: 15px; }
.foot-brand p { font-size: 12px; color: var(--muted); line-height: 1.55; margin: 0; }
.foot-nav { display: flex; flex-wrap: wrap; gap: 10px 22px; font-size: 12.5px; color: var(--ink-2); max-width: 380px; }
.foot-nav a:hover { color: var(--accent); }
.foot-contacts { display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; text-align: right; color: var(--ink-2); }
.foot-contacts a:hover { color: var(--accent); }
.foot-bottom { border-top: 1px solid var(--line); padding: 18px 0 20px; display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; font-size: 10px; color: var(--muted); font-family: var(--mono); letter-spacing: .06em; text-transform: uppercase; }
.foot-word {
  font-family: var(--display); font-weight: 700; font-size: clamp(56px, 15.5vw, 230px);
  line-height: .72; letter-spacing: -.06em; white-space: nowrap; color: transparent;
  -webkit-text-stroke: 1px color-mix(in srgb, var(--ink) 30%, transparent);
  padding: 10px 0 6px; user-select: none; pointer-events: none;
}

/* MOTION */
body.motion-on [data-reveal] { opacity: 0; transform: translateY(18px); transition: opacity .85s ease, transform .85s cubic-bezier(.2,.65,.2,1); transition-delay: var(--d, 0ms); }
body.motion-on [data-reveal].is-in { opacity: 1; transform: none; }
body.motion-on[data-motion="lively"] [data-reveal] { transform: translateY(34px) scale(.99); transition-duration: 1.05s; }
body.motion-on[data-motion="lively"] .float-card { animation: floaty 7s ease-in-out infinite; }
body.motion-on[data-motion="lively"] .visual-frame img { transform: scale(1.02); }
@keyframes floaty { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  body.motion-on [data-reveal] { opacity: 1; transform: none; transition: none; }
  .btn, .service, .shot img, .visual-frame { transition: none; }
  .marquee-track { animation: none; }
}

/* RESPONSIVE */
@media (max-width: 1080px) {
  .services-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hero-grid { gap: 36px; }
  .logo-text { max-width: 160px; }
  .nav { gap: 16px; }
}
@media (max-width: 780px) {
  .head-inner { height: 68px; }
  .burger { display: flex; margin-left: auto; }
  .head-actions { margin-left: 0; }
  .head-actions .btn { display: none; }
  .nav {
    display: none; position: fixed; z-index: 45; left: 14px; right: 14px; top: 78px;
    background: var(--surface); border: 1px solid var(--line); border-radius: var(--r);
    padding: 12px; flex-direction: column; align-items: stretch; gap: 0;
    box-shadow: var(--shadow);
  }
  body.nav-open .nav { display: flex; }
  .nav a { padding: 12px 8px; border-bottom: 1px solid var(--line); font-size: 14px; }
  .nav a:last-child { border-bottom: 0; }
  .hero { padding-top: 118px; }
  .hero-grid { grid-template-columns: 1fr; }
  .hero-visual { max-width: 640px; width: 100%; }
  body[data-hero="b"] .hero-visual, body[data-hero="c"] .hero-visual { max-width: 100%; }
  .sec-head { grid-template-columns: 1fr; gap: 12px; }
  .sec-head p { padding-bottom: 0; }
  .about-grid, .contact-grid, .faq-grid { grid-template-columns: 1fr; }
  .price-grid, .team-grid, .quotes { grid-template-columns: 1fr 1fr; }
  .price.featured { grid-column: span 2; }
  .gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .shot:first-child { grid-column: span 2; grid-row: auto; aspect-ratio: 16 / 10; }
  .foot-contacts { text-align: left; }
}
@media (max-width: 640px) {
  .wrap { width: calc(100% - 32px); }
  .hero { padding: 104px 0 46px; }
  .hero h1 { font-size: clamp(36px, 12.5vw, 62px); }
  .hero-visual { max-width: 100%; }
  body[data-hero="b"] .visual-frame, body[data-hero="c"] .visual-frame, .visual-frame { aspect-ratio: 4 / 3.4; border-radius: var(--r-lg); }
  .float-card { left: 10px; bottom: 10px; min-width: 158px; padding: 12px 15px; }
  .float-card b { font-size: 17px; }
  .lead { font-size: 15.5px; }
  .services-grid, .price-grid, .team-grid, .quotes { grid-template-columns: 1fr; }
  .gallery { grid-template-columns: 1fr; }
  .shot:first-child { grid-column: auto; }
  .price.featured { grid-column: auto; }
  .section { padding: 52px 0; }
  .cta-band { padding: 30px 24px; }
  .cta-band .btn { width: 100%; }
  .contact-list li { grid-template-columns: 1fr; gap: 2px; }
  .foot-top { flex-direction: column; }
  .foot-bottom { flex-direction: column; gap: 6px; }
  .hero-facts { gap: 6px 14px; }
  .logo-text { max-width: 180px; }
  .burger { margin-left: 0; }
  .head-inner { gap: 10px; }
  .head-actions { margin-left: auto; }
}
`;
})();
