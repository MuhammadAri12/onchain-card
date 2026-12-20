// Synthesised sound design for the OnChain Card film, timed to index.html.
// node sfx.mjs out.wav  -> 48 kHz stereo 16-bit WAV, 45 s. Deterministic, no samples downloaded.
import { writeFileSync } from "node:fs";
const SR = 48000, DUR = 45, N = SR * DUR, L = new Float32Array(N), R = new Float32Array(N);
const VL = new Float32Array(N), VR = new Float32Array(N); // reverb send
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const TAU = Math.PI * 2;
function add(i, l, r, send = .3) { if (i < 0 || i >= N) return; L[i] += l; R[i] += r; VL[i] += l * send; VR[i] += r * send; }

// filtered noise sweep: whoosh / riser
function whoosh(t0, dur, f0, f1, gain = .35, pan0 = -.6, pan1 = .6, shape = "bell") {
  let lo = 0, bd = 0; const n = dur * SR | 0, s0 = t0 * SR | 0;
  for (let k = 0; k < n; k++) {
    const x = k / n, fc = f0 * Math.pow(f1 / f0, x), f = 2 * Math.sin(Math.PI * Math.min(fc, 12000) / SR);
    const hi = rnd() - lo - .55 * bd; bd += f * hi; lo += f * bd;
    const env = shape === "rise" ? Math.pow(x, 2.2) * (1 - Math.pow(x, 40)) : Math.pow(Math.sin(Math.PI * x), 1.6);
    const v = bd * env * gain, p = pan0 + (pan1 - pan0) * x;
    add(s0 + k, v * (1 - p) * .7, v * (1 + p) * .7, .35);
  }
}
// tonal bell with soft attack + shimmer partials
function chime(t0, freqs, gain = .12, decay = 1.4, send = .55) {
  const n = (decay * 4) * SR | 0, s0 = t0 * SR | 0;
  freqs.forEach((f, j) => {
    const pan = (j / Math.max(1, freqs.length - 1) - .5) * .8, det = 1 + (j % 2 ? .002 : -.002);
    for (let k = 0; k < n; k++) {
      const tt = k / SR, env = Math.min(1, tt / .006) * Math.exp(-tt / decay);
      const v = (Math.sin(TAU * f * det * tt) + .25 * Math.sin(TAU * f * 2.01 * tt) * Math.exp(-tt * 3) + .1 * Math.sin(TAU * f * 3.98 * tt) * Math.exp(-tt * 6)) * env * gain;
      add(s0 + k, v * (1 - pan), v * (1 + pan), send);
    }
  });
}
// low impact: pitch-dropping sine + noise thump
function hit(t0, gain = .6, f0 = 140, f1 = 45, dur = .9) {
  const n = dur * SR | 0, s0 = t0 * SR | 0; let ph = 0, lo = 0;
  for (let k = 0; k < n; k++) {
    const tt = k / SR, f = f1 + (f0 - f1) * Math.exp(-tt * 18); ph += TAU * f / SR;
    lo += .08 * (rnd() - lo);
    const v = (Math.sin(ph) * Math.exp(-tt * 4.5) + lo * 2.5 * Math.exp(-tt * 30)) * gain;
    add(s0 + k, v, v, .2);
  }
}
// short UI click / key tick
function tick(t0, gain = .1, f = 2600, pan = 0) {
  const n = .03 * SR | 0, s0 = t0 * SR | 0;
  for (let k = 0; k < n; k++) { const tt = k / SR, v = (Math.sin(TAU * f * tt) * .6 + rnd() * .5) * Math.exp(-tt * 260) * gain; add(s0 + k, v * (1 - pan), v * (1 + pan), .15); }
}
function pop(t0, gain = .16, f0 = 900, f1 = 320, pan = 0) {
  const n = .12 * SR | 0, s0 = t0 * SR | 0; let ph = 0;
  for (let k = 0; k < n; k++) { const tt = k / SR, f = f1 + (f0 - f1) * Math.exp(-tt * 45); ph += TAU * f / SR; const v = Math.sin(ph) * Math.min(1, tt / .002) * Math.exp(-tt * 28) * gain; add(s0 + k, v * (1 - pan), v * (1 + pan), .3); }
}
// granular glitter for particles
function sparkle(t0, dur, rate, gain = .05) {
  const cnt = dur * rate | 0;
  for (let c = 0; c < cnt; c++) {
    const st = t0 + (c + (rnd() * .5 + .5)) / rate, f = 3000 + (rnd() * .5 + .5) * 5000, pan = rnd() * .9, n = .05 * SR | 0, s0 = st * SR | 0, gg = gain * (.4 + .6 * Math.abs(rnd()));
    for (let k = 0; k < n; k++) { const tt = k / SR, v = Math.sin(TAU * f * tt) * Math.exp(-tt * 70) * gg; add(s0 + k, v * (1 - pan), v * (1 + pan), .7); }
  }
}
function sweep(t0, dur, f0, f1, gain = .05) {
  const n = dur * SR | 0, s0 = t0 * SR | 0; let ph = 0;
  for (let k = 0; k < n; k++) { const x = k / n, f = f0 + (f1 - f0) * x; ph += TAU * f / SR; const v = Math.sin(ph) * Math.sin(Math.PI * x) * gain * (.7 + .3 * Math.sin(TAU * 9 * x * dur)); add(s0 + k, v, v, .4); }
}
// quiet ambient air bed
function pad() {
  const fr = [110, 164.81, 220, 329.63, 440];
  for (let k = 0; k < N; k++) {
    const tt = k / SR, env = Math.min(1, tt / 2) * Math.min(1, (DUR - tt) / 2.5);
    let l = 0, r = 0; fr.forEach((f, j) => { const a = .5 + .5 * Math.sin(TAU * (.07 + j * .03) * tt + j); l += Math.sin(TAU * f * tt) * a; r += Math.sin(TAU * f * 1.003 * tt) * a; });
    add(k, l * .011 * env, r * .011 * env, .5);
  }
}

/* ---------- timeline (seconds match index.html) ---------- */
pad();
[0.02, .45, .95].forEach((t) => whoosh(t, .35, 900, 3500, .14));
sparkle(.3, 2.3, 22, .035); whoosh(1.0, 1.6, 300, 6000, .22, -.3, .3, "rise");
whoosh(2.38, .35, 1200, 5000, .16); hit(2.6, .45); chime(2.6, [880, 1108.73, 1318.51], .09, 1.2);
const CUTS = [4, 8, 18, 20.5, 26, 31, 35, 36.7, 38.4, 40.1];
CUTS.forEach((c, i) => whoosh(c - .28, .75, 250, 2600, .3, i % 2 ? .6 : -.6, i % 2 ? -.6 : .6));
hit(4.0, .5, 120, 40); chime(4.05, [659.25, 987.77, 1318.51], .1, 1.8); sparkle(4.2, 3.2, 7, .03);
[5.9, 6.08, 6.26, 6.44].forEach((t, i) => pop(t, .1, 1100, 500, (i - 1.5) * .3));
// studio: typing
const type = (s, a, cps) => { for (let i = 1; i <= s.length; i++) if (s[i - 1] !== " ") tick(a + i / cps, .075, 2200 + (i % 5) * 180, -.2); };
type("Your Name", 8.8, 14); type("Web3 Developer", 9.8, 14); type("Solidity, React, UI Design", 11.0, 16); type("github.com/your-name", 12.75, 18);
[11.5, 14.5].forEach((t) => whoosh(t, .35, 900, 3500, .13));
[14.9, 15.9, 16.9].forEach((t, i) => { tick(t, .12, 1800); sparkle(t, .5, 24, .04); chime(t + .05, [1318.51 * Math.pow(2, i / 12 * 2)], .04, .6); });
tick(17.6, .22, 1500); pop(17.6, .15, 600, 200);
// mint
hit(18.0, .7); whoosh(18.3, .4, 600, 2400, .15, .6, .2);
tick(19.4, .22, 1500); pop(19.42, .14, 700, 250); chime(19.6, [1046.5, 1318.51, 1567.98], .08, 1);
[20.75, 21.2, 21.65].forEach((t, i) => { pop(t, .14, 1200, 600, (i - 1) * .5); chime(t, [[1046.5, 1318.51, 1567.98][i]], .1, .8); sparkle(t, .4, 30, .03); });
hit(22.0, .55); chime(22.0, [523.25, 783.99, 1046.5, 1318.51, 1567.98], .07, 2.2); whoosh(22.0, 1.0, 400, 8000, .2, -.8, .8); sparkle(22.0, 1.4, 40, .04);
whoosh(23.0, .6, 500, 3000, .18, .7, -.7);
[24.5, 24.75, 25.0].forEach((t, i) => pop(t, .11, 1000, 450, (i - 1) * .4));
// QR
hit(26.0, .65); whoosh(26.45, .35, 900, 3500, .12);
sweep(27.3, 1.3, 700, 1500, .045); tick(27.3, .08, 3000); chime(28.6, [1567.98, 2093], .08, .9);
// phone
whoosh(30.95, .6, 200, 2000, .25, 0, .4, "bell");
[0, 1, 2, 3, 4, 5].forEach((i) => pop(31.4 + i * .18, .07, 1300, 700, .4));
[32.2, 32.7].forEach((t) => whoosh(t, .35, 900, 3500, .13)); whoosh(33.3, .3, 1200, 4000, .08);
// benefits
[35, 36.7, 38.4].forEach((t, i) => { hit(t, .45, 150, 55, .6); pop(t + .45, .1, 900, 400); chime(t + .25, [[783.99, 880, 1046.5][i]], .05, .7); });
// close
whoosh(40.1, .85, 200, 7000, .28, -.4, .4, "rise"); sparkle(40.1, .85, 50, .04);
hit(40.95, .8, 130, 38, 1.4); chime(40.95, [329.63, 493.88, 659.25, 987.77, 1318.51], .085, 2.8); whoosh(40.95, 1.1, 3000, 400, .18, -.9, .9);
whoosh(41.5, .35, 900, 3500, .1); chime(42.4, [1975.53], .035, .7);

/* ---------- reverb (stereo multi-tap feedback delays) + master ---------- */
const taps = [[.0297, .0371], [.0411, .0437], [.0533, .0491], [.0677, .0723]], fb = .78, damp = .3;
for (const [dl, dr] of taps) {
  const nl = dl * SR | 0, nr = dr * SR | 0, bl = new Float32Array(nl), br = new Float32Array(nr); let il = 0, ir = 0, zl = 0, zr = 0;
  for (let k = 0; k < N; k++) {
    const ol = bl[il], or = br[ir]; zl = ol * (1 - damp) + zl * damp; zr = or * (1 - damp) + zr * damp;
    bl[il] = VL[k] + zl * fb; br[ir] = VR[k] + zr * fb; il = (il + 1) % nl; ir = (ir + 1) % nr;
    L[k] += or * .09; R[k] += ol * .09;
  }
}
let peak = 0; for (let k = 0; k < N; k++) { L[k] = Math.tanh(L[k] * 1.2); R[k] = Math.tanh(R[k] * 1.2); peak = Math.max(peak, Math.abs(L[k]), Math.abs(R[k])); }
const g = .89 / peak, buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let k = 0; k < N; k++) { buf.writeInt16LE(Math.round(L[k] * g * 32767), 44 + k * 4); buf.writeInt16LE(Math.round(R[k] * g * 32767), 46 + k * 4); }
writeFileSync(process.argv[2] || "sfx.wav", buf); console.log("sfx ok, peak", peak.toFixed(3));
