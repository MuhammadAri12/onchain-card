// Animasi scroll, sama di semua layar: tiap blok muncul sekali (memudar sambil naik), blok yang
// berjajar muncul bergiliran, dan garis perunggu di bawah nav menunjukkan seberapa jauh halaman dibaca.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = document.getElementById("scrollBar");
  let praf = 0;
  const nav = document.querySelector("header.nav");
  const place = () => { if (bar && nav) bar.parentElement.style.top = `${Math.round(nav.getBoundingClientRect().height)}px`; };
  addEventListener("resize", place); place();
  const progress = () => { praf = 0; const max = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`; };
  if (bar) { addEventListener("scroll", () => { if (!praf) praf = requestAnimationFrame(progress); }, { passive: true }); addEventListener("resize", progress); progress(); }

  if (still || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("phone-anim");
  const groups = [
    "#studio .grid > *", "#studio .app",
    "#why .split__text > *", "#why .frame",
    "#features .section-head", "#features .card",
    "#faq .stack-4 > *", "#faq .faq__item",
    "footer .closing__cta > *", "footer .closing__links .grid > *",
  ];
  const items = [];
  groups.forEach((sel) => document.querySelectorAll(sel).forEach((el, i) => {
    el.classList.add("pa"); el.style.setProperty("--pa-d", `${Math.min(i, 5) * 70}ms`); items.push(el);
  }));
  // setelah selesai muncul, kelasnya dilepas supaya efek hover kit (kartu terangkat) tetap bekerja
  const show = (el) => { if (el.classList.contains("is-in")) return; el.classList.add("is-in"); setTimeout(() => el.classList.remove("pa", "is-in"), 1100 + parseInt(el.style.getPropertyValue("--pa-d") || 0)); };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }),
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  items.forEach((el) => io.observe(el));
  // pengaman: scroll cepat atau tab di latar bisa melewatkan IntersectionObserver
  // (timer biasa, bukan requestAnimationFrame, karena rAF berhenti di tab yang tidak terlihat)
  let tid = 0;
  const sweep = () => { tid = 0; items.forEach((el) => { if (el.classList.contains("pa") && el.getBoundingClientRect().top < innerHeight * 0.95) show(el); }); };
  addEventListener("scroll", () => { if (!tid) tid = setTimeout(sweep, 60); }, { passive: true });
  document.addEventListener("visibilitychange", sweep);
  addEventListener("hashchange", sweep);
  setTimeout(sweep, 300);
})();

// Visual statis halaman: kartu CONTOH (bukan kartu siapa pun) di hero dan FAQ, dan QR contoh di panel fitur.
// Gerak (masuknya hero, hover, moment) diurus oleh kit di assets/.
(() => {
  const card1 = {
    name: "Your Name", title: "Web3 Developer",
    skills: "Solidity, React, UI Design", links: "linkedin.com/in/your-name", theme: 2,
  };
  const hero = document.getElementById("heroCard");
  if (hero) { hero.innerHTML = cardSVG(card1, "?"); hero.querySelector("svg")?.setAttribute("aria-hidden", "true"); }

  const faq = document.getElementById("faqCard");
  if (faq) { faq.innerHTML = cardSVG(card1, "?"); faq.querySelector("svg")?.setAttribute("aria-hidden", "true"); }

  const qr = document.getElementById("featQr");
  if (qr && window.qrStyledSVG) qr.innerHTML = qrStyledSVG(new URL("#studio", siteBase()).href, { label: "Sample QR code" });
})();

// Navigasi: tandai bagian yang sedang dibaca
(() => {
  const links = [...document.querySelectorAll(".nav__links .nav__link[href^='#']")];
  const map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.removeAttribute("aria-current"));
      map.get(e.target.id)?.setAttribute("aria-current", "page");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
})();