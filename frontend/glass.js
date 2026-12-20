// Interaksi tema kaca, dipakai index.html dan card/index.html:
// 1) cahaya sorot: posisi kursor di atas permukaan kaca ditulis ke --mx/--my (dipakai glass.css)
// 2) aurora latar bergeser pelan mengikuti scroll (--sy), dimatikan bila pengguna memilih kurangi animasi
(() => {
  const SURF = ".card, .frame, .faq__item, .d-win, .view .panel";
  const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
  if (!touch) document.addEventListener("pointermove", (e) => {
    const el = e.target.closest?.(SURF);
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  // di HP / layar sentuh aurora diam: tidak ada kerja tambahan saat scroll
  if (touch || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const au = document.querySelector(".aurora");
  if (!au) return;
  let tid = 0;
  const move = () => { tid = 0; au.style.setProperty("--sy", Math.round(scrollY)); };
  addEventListener("scroll", () => { if (!tid) tid = requestAnimationFrame(move); }, { passive: true });
  move();
})();
