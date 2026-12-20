const $ = (id) => document.getElementById(id);
const fields = ["name", "title", "skills", "links"];
let theme = 0, signer, contract, myId = 0n;

// ---- Tema & live preview ----
const THEME_NAMES = ["Purple", "Blue", "Red", "Green"];
THEMES.forEach(([a, b], i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", `Theme ${THEME_NAMES[i] || i + 1}`);
  btn.style.background = `linear-gradient(135deg,${a},${b})`;
  btn.onclick = () => { theme = i; render(); };
  btn.title = THEME_NAMES[i] || "";
  $("themes").appendChild(btn);
});

function data() {
  const d = Object.fromEntries(fields.map((f) => [f, $(f).value.trim()]));
  // rapikan daftar dipisah koma
  d.skills = d.skills.split(",").map((s) => s.trim()).filter(Boolean).join(", ");
  d.links = d.links.split(",").map((s) => s.trim()).filter(Boolean).join(", ");
  d.theme = theme;
  return d;
}

function render() {
  const d = data();
  $("preview").innerHTML = cardSVG(d, myId ? myId.toString() : "?");
  // SVG dibaca sebagai satu gambar, bukan potongan teks yang saling tumpuk
  const svg = $("preview").querySelector("svg");
  if (svg) { svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `Card preview for ${d.name || "a new card"}`); }
  [...$("themes").children].forEach((b, i) => { b.classList.toggle("on", i === theme); b.setAttribute("aria-pressed", String(i === theme)); });
  $("themeName").textContent = THEME_NAMES[theme] || "";
  counts();
  steps();
}

// ---- Bantuan form: hitungan karakter, validasi nama, langkah ----
function counts() {
  document.querySelectorAll(".sf-count").forEach((c) => {
    const el = $(c.dataset.for), max = +el.maxLength;
    c.textContent = `${el.value.length}/${max}`;
    c.classList.toggle("is-near", el.value.length >= max * 0.9);
  });
}
function nameError(show) {
  const bad = show && !$("name").value.trim();
  $("nameErr").hidden = !bad;
  $("name").setAttribute("aria-invalid", String(bad));
  return bad;
}
function steps(done) {
  const state = { wallet: !!signer, fill: !!$("name").value.trim(), mint: myId > 0n || !!done };
  const order = ["wallet", "fill", "mint"];
  const current = order.find((k) => !state[k]);
  document.querySelectorAll("#steps li").forEach((li) => {
    const k = li.dataset.step;
    li.classList.toggle("is-done", !!state[k] && k !== current);
    li.classList.toggle("is-current", k === current);
    if (k === current) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
  });
}
function walletChip(addr) {
  const chip = $("walletChip");
  chip.dataset.state = addr ? "on" : "off";
  const net = { 31337: "Local Hardhat", 11155111: "Sepolia" }[window.CARD_CONFIG?.chainId] || "Ethereum";
  $("walletChipText").textContent = addr ? `${short(addr)} · ${net}` : "Wallet not connected";
  $("connect").textContent = addr ? "Wallet connected" : "Connect wallet";
  $("connect").classList.toggle("is-connected", !!addr);
}
function busy(on, label) {
  const btn = $("mintBtn");
  btn.disabled = on; btn.classList.toggle("is-loading", on); btn.setAttribute("aria-busy", String(on));
  $("mintLabel").textContent = label || (myId > 0n ? "Update card" : "Create NFT card");
}
fields.forEach((f) => $(f).addEventListener("input", () => { render(); if (f === "name" && $("name").value.trim()) nameError(false); }));
$("name").addEventListener("blur", () => nameError(true));
render();

// ---- Wallet ----
async function connect() {
  const st = $("status");
  if (location.protocol === "file:")
    throw new Error("Don't open the file by double-clicking it. Run <code>npm run web</code>, then open <b>http://localhost:5173</b> in a Chrome that has MetaMask.");

  const eth = await getMetaMask();
  if (!eth) throw new Error('MetaMask was not detected in this browser. Open the site in Chrome or Brave with MetaMask installed (<a target=_blank href="https://metamask.io/download/">download</a>).');

  setStatus(st, "Opening MetaMask… check the popup or the fox icon in the toolbar.");
  const accounts = await eth.request({ method: "eth_requestAccounts" });
  if (!accounts?.length) throw new Error("No account was approved.");


  const { chainId, address, abi } = window.CARD_CONFIG;
  await ensureChain(eth, chainId);

  await loadEthers();
  const provider = new ethers.BrowserProvider(eth);
  signer = await provider.getSigner();
  const addr = await signer.getAddress();
  walletChip(addr);

  // Pastikan kontrak benar-benar ada di jaringan ini
  if (!abi.length || /^0x0+$/.test(address) || (await provider.getCode(address)) === "0x") {
    setStatus(st, `Wallet connected ✔, but the contract is not deployed on network ${chainId}. Run <code>npm run deploy:local</code> (or <code>deploy:sepolia</code>), then reload the page.`, "err");
    signer = null;
    return;
  }
  contract = new ethers.Contract(address, abi, signer);
  setStatus(st, `Connected to ${short(addr)} ✔`, "ok");

  // Kalau wallet sudah punya kartu → mode edit
  myId = await contract.cardOf(addr);
  if (myId > 0n) {
    const [c] = await contract.getCard(myId);
    $("name").value = c.name; $("title").value = c.title;
    $("skills").value = c.skills; $("links").value = c.links;
    theme = Number(c.theme);
    busy(false);
    showQR(myId);
  }
  render();
}

$("connect").onclick = () => connect().catch((e) => setStatus($("status"), friendly(e), "err"));
window.ethereum?.on?.("accountsChanged", () => location.reload());
window.ethereum?.on?.("chainChanged", () => location.reload());

function is4100(e) {
  return e?.code === 4100 || e?.error?.code === 4100 || e?.info?.error?.code === 4100
    || /not been authorized/i.test(e?.message || "");
}

function friendly(e) {
  if (is4100(e)) return "MetaMask has not authorized this account. Open MetaMask → three dots → Connected sites, disconnect localhost:5173, then click Connect wallet again.";
  if (e?.code === 4001 || e?.info?.error?.code === 4001) return "The request was rejected in MetaMask.";
  if (e?.code === -32002) return "A request is already pending. Click the MetaMask icon in the browser toolbar.";
  return errMsg(e);
}

// ---- Mint / Update ----
$("form").onsubmit = async (ev) => {
  ev.preventDefault();
  const st = $("status");
  try {
    // cek isi form dulu, sebelum membuka MetaMask
    if (nameError(true)) { $("name").focus(); setStatus(st, "Fill in your name first.", "err"); return; }
    if (!signer) await connect();
    if (!signer) return; // kontrak belum di-deploy, pesan sudah tampil
    const d = data();
    busy(true, "Waiting for MetaMask…");
    setStatus(st, "Confirm the transaction in your wallet…");
    const send = () => (myId > 0n ? contract.update(myId, d) : contract.mint(d));
    let tx;
    try {
      tx = await send();
    } catch (e) {
      if (!is4100(e)) throw e;
      // Izin MetaMask basi: minta izin ulang, buat signer baru, lalu coba sekali lagi
      setStatus(st, "MetaMask is asking for permission again… choose this account, then click Connect.");
      const eth = await getMetaMask();
      await eth.request({ method: "wallet_requestPermissions", params: [{ eth_accounts: {} }] });
      signer = null; await connect();
      if (!signer) return;
      setStatus(st, "Confirm the transaction in your wallet…");
      tx = await send();
    }
    const ex = EXPLORER[window.CARD_CONFIG.chainId];
    busy(true, "Minting card…");
    setStatus(st, `Waiting for confirmation… ${ex ? `<a target=_blank href="${ex}/tx/${tx.hash}">view tx</a>` : ""}`);
    await tx.wait();
    myId = await contract.cardOf(await signer.getAddress());
    setStatus(st, `Done! Card #${myId} is stored on-chain.`, "ok");
    render(); showQR(myId);
    $("qrWrap").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
    $("qrTitle").focus({ preventScroll: true });
  } catch (e) {
    setStatus(st, friendly(e), "err");
  } finally { busy(false); }
};

// ---- QR ----
function showQR(id) {
  const url = cardUrl(id);
  $("qr").innerHTML = qrStyledSVG(url, { label: "QR code that opens your card page" });
  $("viewLink").href = url;
  $("qrWrap").hidden = false;
}
$("dlQr").onclick = async () => {
  const img = await qrStyledPNG($("qr").innerHTML, 1024);
  const a = document.createElement("a");
  a.href = img; a.download = `onchain-card-${myId}.png`; a.click();
};

// Warm up ethers after the page has settled, so Connect wallet feels instant.
window.addEventListener("load", () => {
  const warm = () => loadEthers().catch(() => {});
  if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 6000 }); else setTimeout(warm, 3000);
});