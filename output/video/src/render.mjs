// Render index.html frame by frame with headless Chrome (CDP) and pipe JPEG frames to ffmpeg.
// usage: node render.mjs <out.mp4> [--vertical] [--stills dir] [--fps 30]
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const out = resolve(args[0]);
const vertical = args.includes("--vertical");
const stillsIdx = args.indexOf("--stills");
const stills = stillsIdx > -1 ? resolve(args[stillsIdx + 1]) : null;
const fps = Number(args[args.indexOf("--fps") + 1]) || 30;
const W = vertical ? 1080 : 1920, H = vertical ? 1920 : 1080;
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const page = pathToFileURL(resolve("index.html")).href + "?render" + (vertical ? "&v" : "");
const port = 9300 + Math.floor(Math.random() * 400);
const prof = mkdtempSync(join(tmpdir(), "occ-render-"));

const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
  "--hide-scrollbars", "--force-color-profile=srgb", "--allow-file-access-from-files", `--window-size=${W},${H}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = list.find((x) => x.type === "page"); if (p) ws = p.webSocketDebuggerUrl; } catch {}
  if (!ws) await sleep(200);
}
const sock = new WebSocket(ws); await new Promise((r) => (sock.onopen = r));
let id = 0; const pending = new Map();
sock.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const evalJS = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result?.result?.value; };

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: page });
for (let i = 0; i < 100; i++) { if (await evalJS("!!(window.ready)").catch(() => false)) break; await sleep(150); }
await evalJS("window.ready"); await sleep(600);
const DUR = await evalJS("window.DUR");
const frames = Math.round(DUR * fps);
const STILL_AT = [13.3, 14.2, 17.4];
if (args.includes("--stills-only")) {
  mkdirSync(stills, { recursive: true });
  for (const s of STILL_AT) { await evalJS(`seek(${s}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
    const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 85, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
    writeFileSync(join(stills, `still-${String(s).replace(".", "_")}.jpg`), Buffer.from(shot.result.data, "base64")); }
  sock.close(); chrome.kill(); console.log("stills done"); process.exit(0);
}

const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
if (stills) mkdirSync(stills, { recursive: true });

for (let f = 0; f < frames; f++) {
  const t = f / fps;
  await evalJS(`seek(${t}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`);
  const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 92, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
  const buf = Buffer.from(shot.result.data, "base64");
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (stills) for (const s of STILL_AT) if (Math.abs(t - s) < 0.5 / fps) writeFileSync(join(stills, `still-${String(s).replace(".", "_")}.jpg`), buf);
  if (f % 150 === 0) console.log(`frame ${f}/${frames}`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
sock.close(); chrome.kill();
console.log("done", out, `${frames} frames @ ${fps}fps`);
