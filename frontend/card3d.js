// Efek 3D kartu: kartu miring mengikuti pointer di atas area panggungnya, lalu kembali ke pose diam.
// Pada sentuhan, kartu ikut jari selama disentuh. Dengan reduced motion, kartu diam di pose miringnya.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX = 14; // derajat
  document.querySelectorAll("[data-card3d]").forEach((card) => {
    const stage = card.closest(".c3d-stage") || card.parentElement;
    const rest = () => {
      card.classList.remove("is-active");
      card.style.removeProperty("--rx"); card.style.removeProperty("--ry");
      card.style.removeProperty("--gx"); card.style.removeProperty("--gy");
    };
    if (still) return;
    let raf = 0;
    const move = (e) => {
      const r = card.getBoundingClientRect();
      const x = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
      const y = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        card.classList.add("is-active");
        card.style.setProperty("--ry", `${((x - 0.5) * 2 * MAX).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${((0.5 - y) * 2 * MAX * 0.75).toFixed(2)}deg`);
        card.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      });
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", rest);
    stage.addEventListener("pointercancel", rest);
    stage.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") rest(); });
  });
})();
