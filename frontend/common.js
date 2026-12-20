// Dipakai bersama oleh index.html dan card.html
const THEMES = [["#7c3aed", "#1e1b4b"], ["#0ea5e9", "#0c4a6e"], ["#f43f5e", "#4c0519"], ["#10b981", "#022c22"]];

// RPC publik read-only: dipakai saat orang memindai QR tanpa wallet
const READ_RPC = {
  11155111: "https://ethereum-sepolia-rpc.publicnode.com",
  31337: "http://127.0.0.1:8545",
};
const EXPLORER = { 11155111: "https://sepolia.etherscan.io", 31337: "" };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const short = (a) => a ? a.slice(0, 6) + "…" + a.slice(-4) : "";

// Preview SVG di browser (sama persis dengan SVG hologram on-chain di CardNFT.sol)
function cardSVG({ name, title, skills, links, theme = 0 }, id = "?") {
  const [a, b] = THEMES[theme] || THEMES[0];
  // ID unik per kartu: beberapa kartu bisa tampil di satu halaman
  const u = Math.random().toString(36).slice(2, 8), g = "g" + u, h = "h" + u, s = "s" + u, p = "p" + u;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 340">
<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<linearGradient id="${h}" x1="0" y1="0" x2="1" y2=".7"><stop offset="0" stop-color="#00e5ff"/><stop offset=".25" stop-color="#7dffcf"/><stop offset=".5" stop-color="#fff27a"/><stop offset=".75" stop-color="#ff8ad8"/><stop offset="1" stop-color="#6ad7ff"/></linearGradient>
<linearGradient id="${s}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".7" stop-color="#000" stop-opacity="0"/></linearGradient>
<pattern id="${p}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="1" height="7" fill="#fff" opacity=".07"/></pattern></defs>
<rect width="600" height="340" rx="24" fill="url(#${g})"/>
<rect width="600" height="340" rx="24" fill="url(#${h})" opacity=".38"/>
<rect width="600" height="340" rx="24" fill="url(#${p})"/>
<rect width="600" height="340" rx="24" fill="url(#${s})"/>
<rect x="490" y="40" width="70" height="50" rx="10" fill="url(#${h})" opacity=".9"/>
<path d="M490 57h70M490 73h70M513 40v50M537 40v50" stroke="#000" stroke-opacity=".18"/>
<circle cx="525" cy="275" r="28" fill="url(#${h})" opacity=".75"/><circle cx="525" cy="275" r="18" fill="none" stroke="#fff" stroke-opacity=".5"/>
<rect x="1" y="1" width="598" height="338" rx="23" fill="none" stroke="#fff" stroke-opacity=".35"/>
<text x="40" y="70" font-family="monospace" font-size="14" fill="#fff" opacity=".75">ON-CHAIN CARD #${id}</text>
<text x="40" y="150" font-family="sans-serif" font-size="40" font-weight="700" fill="#fff">${esc(name || "Your Name")}</text>
<text x="40" y="190" font-family="sans-serif" font-size="20" fill="#fff" opacity=".9">${esc(title)}</text>
<text x="40" y="250" font-family="monospace" font-size="15" fill="#fff">${esc(skills)}</text>
<text x="40" y="300" font-family="monospace" font-size="12" fill="#fff" opacity=".75">${esc(links)}</text>
</svg>`;
}
function readContract() {
  const { address, abi, chainId } = window.CARD_CONFIG;
  const provider = new ethers.JsonRpcProvider(READ_RPC[chainId]);
  return new ethers.Contract(address, abi, provider);
}

// Alamat resmi situs. QR dan tautan selalu memakai domain ini,
// kecuali saat dijalankan di komputer sendiri (localhost) untuk pengujian.
const SITE_URL = "https://onchain.ariwzz.site/";
function siteBase() {
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === "file:" ? location.href : SITE_URL;
}
function cardUrl(id) {
  // Folder + query: tidak diubah oleh fitur "clean URL" hosting mana pun
  return new URL(`card/?id=${id}`, siteBase()).href;
}

function setStatus(el, msg, cls = "") {
  el.className = "status " + cls;
  el.innerHTML = msg;
}

// Cari MetaMask lewat EIP-6963 (aman bila ada beberapa wallet terpasang), fallback ke window.ethereum
function getMetaMask() {
  return new Promise((resolve) => {
    const found = [];
    const onAnnounce = (ev) => found.push(ev.detail);
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    setTimeout(() => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
      const mm = found.find((p) => p.info?.rdns === "io.metamask") || found[0];
      resolve(mm?.provider || window.ethereum || null);
    }, 400);
  });
}

const CHAIN_PARAMS = {
  11155111: { chainName: "Sepolia", nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
    rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"], blockExplorerUrls: ["https://sepolia.etherscan.io"] },
  31337: { chainName: "Hardhat Local", nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
    rpcUrls: ["http://127.0.0.1:8545"] },
};

// Pindah jaringan; kalau belum ada di MetaMask, tambahkan otomatis
async function ensureChain(eth, chainId) {
  const hex = "0x" + chainId.toString(16);
  if ((await eth.request({ method: "eth_chainId" })) === hex) return;
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
  } catch (e) {
    if (e.code === 4902 || e?.data?.originalError?.code === 4902) {
      await eth.request({ method: "wallet_addEthereumChain", params: [{ chainId: hex, ...CHAIN_PARAMS[chainId] }] });
    } else throw e;
  }
}

function errMsg(e) {
  // ethers v6 membungkus error MetaMask ("could not coalesce error"); ambil pesan aslinya
  const inner = e?.error?.data?.message || e?.error?.message || e?.info?.error?.data?.message
    || e?.info?.error?.message || e?.data?.message;
  if (/insufficient funds/i.test(inner || e?.message || ""))
    return "Not enough ETH for gas. Top up this account and try again.";
  if (/nonce/i.test(inner || ""))
    return "Nonce mismatch (usually after the local node restarts). In MetaMask: Settings → Advanced → Clear activity tab data, then try again.";
  if (inner) return inner;
  return e?.shortMessage || e?.reason || e?.info?.error?.message || e?.message || String(e);
}

// ethers (≈500 KB) is loaded only when it is needed: when the wallet connects,
// or quietly once the page is idle, so the first visit stays light.
let _ethersP = null;
function loadEthers() {
  if (window.ethers) return Promise.resolve(window.ethers);
  if (_ethersP) return _ethersP;
  _ethersP = new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/ethers@6.13.4/dist/ethers.umd.min.js";
    s.async = true; s.crossOrigin = "anonymous";
    s.onload = () => ok(window.ethers);
    s.onerror = () => { _ethersP = null; fail(new Error("Could not load ethers.js. Check your internet connection and try again.")); };
    document.head.appendChild(s);
  });
  return _ethersP;
}