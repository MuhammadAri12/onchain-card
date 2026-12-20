// Styled QR code for OnChain Card: rounded modules joined into lines, rounded finder eyes,
// a ring in the middle, dark holographic ink on a light holographic glass tile.
// Needs qrcodejs (window.QRCode) for the matrix. Error correction H keeps it scannable with the ring.
(function () {
  let n = 0;
  function matrix(text) {
    const el = document.createElement("div");
    const q = new QRCode(el, { text, width: 64, height: 64, correctLevel: QRCode.CorrectLevel.H });
    const m = q._oQRCode, size = m.getModuleCount(), rows = [];
    for (let r = 0; r < size; r++) { const row = []; for (let c = 0; c < size; c++) row.push(m.isDark(r, c)); rows.push(row); }
    return rows;
  }
  window.qrStyledSVG = function (text, opt = {}) {
    const M = matrix(text), size = M.length, pad = 3, V = size + pad * 2, id = "oq" + (n++);
    const eyes = [[0, 0], [0, size - 7], [size - 7, 0]];
    const inEye = (r, c) => eyes.some(([er, ec]) => r >= er && r < er + 7 && c >= ec && c < ec + 7);
    const mid = size / 2, hole = size * .13;
    const inHole = (r, c) => Math.hypot(r + .5 - mid, c + .5 - mid) < hole + .45;
    const on = (r, c) => r >= 0 && c >= 0 && r < size && c < size && M[r][c] && !inEye(r, c) && !inHole(r, c);
    let dots = "", lines = "";
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      if (!on(r, c)) continue;
      const x = c + pad + .5, y = r + pad + .5;
      dots += `M${x - .4} ${y}a.4 .4 0 1 0 .8 0a.4 .4 0 1 0 -.8 0`;
      if (on(r, c + 1)) lines += `M${x} ${y}h1`;
      if (on(r + 1, c)) lines += `M${x} ${y}v1`;
    }
    const eye = eyes.map(([r, c]) => { const x = c + pad, y = r + pad;
      return `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1.9" fill="none" stroke="url(#${id}i)" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".95" fill="url(#${id}i)"/>`; }).join("");
    const cx = mid + pad;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${V} ${V}" role="img" aria-label="${opt.label || "QR code"}" style="display:block;width:100%;height:auto">
<defs>
<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3fbff"/><stop offset=".5" stop-color="#eafdf4"/><stop offset="1" stop-color="#fde8f4"/></linearGradient>
<linearGradient id="${id}s" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}i" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${V}" y2="${V}"><stop offset="0" stop-color="#0e7490"/><stop offset=".5" stop-color="#0f766e"/><stop offset="1" stop-color="#be185d"/></linearGradient>
</defs>
<rect width="${V}" height="${V}" rx="${V * .09}" fill="url(#${id}b)"/>
<rect width="${V}" height="${V}" rx="${V * .09}" fill="url(#${id}s)" opacity=".55"/>
<rect x=".15" y=".15" width="${V - .3}" height="${V - .3}" rx="${V * .088}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width=".3"/>
<path d="${lines}" stroke="url(#${id}i)" stroke-width=".8" stroke-linecap="round" fill="none"/>
<path d="${dots}" fill="url(#${id}i)"/>
${eye}
<circle cx="${cx}" cy="${cx}" r="${hole * .6}" fill="none" stroke="url(#${id}i)" stroke-width="1"/>
</svg>`;
  };
  // PNG download of a styled QR
  window.qrStyledPNG = function (svg, px = 1024) {
    return new Promise((ok, no) => {
      const img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = px; c.getContext("2d").drawImage(img, 0, 0, px, px); URL.revokeObjectURL(url); ok(c.toDataURL("image/png")); };
      img.onerror = no; img.src = url;
    });
  };
})();
