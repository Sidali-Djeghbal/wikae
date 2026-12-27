// The film's sound: a muffled nasheed, recorded effects for what moves (film/sfx, from Pixabay), and
// the recitations. The nasheed is film/nasheed.m4a; without it a synthesized hum takes its place.
//   node site/film/sound.mjs OUT.wav SOUND.json     (render.mjs calls mix() itself)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100, TAU = Math.PI * 2;
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const db = (v) => 10 ** (v / 20), smooth = (p) => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };
function lowpass(a, hz, q = 0.707) {
  const w = (TAU * hz) / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w), n = 1 + al, b0 = (1 - c) / 2 / n, b1 = (1 - c) / n, a1 = (-2 * c) / n, a2 = (1 - al) / n;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < a.length; i++) { const x = a[i], y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] = y; }
  return a;
}
// A small hall: four combs and two all-passes.
function hall(a, wet, scale = 1) {
  const out = new Float32Array(a.length);
  for (const [d, g] of [[1687, 0.8], [1931, 0.79], [2213, 0.77], [2477, 0.75]]) { const n = Math.round(d * scale), b = new Float32Array(n); let k = 0, lp = 0; for (let i = 0; i < a.length; i++) { const y = b[k]; lp += (y - lp) * 0.35; b[k] = a[i] + lp * g; k = (k + 1) % n; out[i] += y * 0.25; } }
  for (const d of [347, 113]) { const b = new Float32Array(d); let k = 0; for (let i = 0; i < a.length; i++) { const y = b[k], v = out[i] + y * 0.6; b[k] = v; out[i] = y - v * 0.6; k = (k + 1) % d; } }
  for (let i = 0; i < a.length; i++) out[i] = a[i] * (1 - wet) + out[i] * wet;
  return out;
}
// The tune, in maqam Kurd on D: [semitones above D, beats]; null is a breath.
const BEAT = 0.92;
const TUNE = [[0, 2], [1, 1], [3, 1], [5, 3], [3, 1], [1, 2], [0, 2], [null, 1], [5, 1.5], [7, 1.5], [8, 2], [7, 1], [5, 1], [3, 1], [5, 3], [null, 1], [7, 1], [8, 1], [10, 2], [8, 1], [7, 1], [5, 2], [3, 1], [1, 1], [0, 3], [null, 1]];
function voice(out, { from, to, base, octave, detune, late, vib, gain, drone }) {
  const notes = []; let t = from + late;
  if (drone != null) for (; t < to; t += 7.4) notes.push([t, 7.1, drone]);
  else for (let i = 0; t < to; i++) { const [s, b] = TUNE[i % TUNE.length]; if (s != null) notes.push([t, b * BEAT, s]); t += b * BEAT; }
  const amps = Array.from({ length: 9 }, (_, h) => { const f = base * 2 ** octave * (h + 1); return (Math.exp(-(((f - 330) / 210) ** 2)) + 0.35 * Math.exp(-(((f - 780) / 260) ** 2)) + 0.12) / (h + 1) ** 0.6; });
  let ph = rand() * 3, pitch = notes[0][2];
  for (let n = 0; n < notes.length; n++) {
    const [at, len, s] = notes[n], next = notes[n + 1], tied = next && next[0] - at - len < 0.01, end = Math.min(to, at + len);
    for (let i = Math.round(at * SR); i < end * SR && i < out.length; i++) {
      const u = i / SR - at;
      pitch += (s - pitch) * 0.00022; // slides from note to note like a voice
      const f = base * 2 ** (octave + (pitch + detune + Math.sin(TAU * vib * u) * 0.16 * smooth((u - 0.5) / 0.8)) / 12);
      ph += (TAU * f) / SR;
      const env = (tied || n === 0 ? 1 : smooth((len - u) / 0.45)) * (notes[n - 1] && at - notes[n - 1][0] - notes[n - 1][1] < 0.01 ? 0.72 + 0.28 * smooth(u / 0.22) : smooth(u / 0.4));
      let v = 0; for (let h = 0; h < 9; h++) v += Math.sin(ph * (h + 1)) * amps[h];
      out[i] += v * env * gain;
    }
  }
}
function hum(spans, length) {
  const out = new Float32Array(length);
  for (const [from, to] of spans) {
    const part = new Float32Array(length), o = { from: from + 0.2, to, base: 146.83 };
    for (const [d, late, vib, g] of [[-0.07, 0, 4.7, 1], [0.05, 0.05, 5.1, 0.9], [0.11, 0.09, 4.4, 0.8], [-0.13, 0.13, 5.4, 0.7]]) { voice(part, { ...o, octave: 0, detune: d, late, vib, gain: g }); voice(part, { ...o, octave: -1, detune: -d, late: late + 0.04, vib, gain: g * 0.8 }); }
    for (const [d, s] of [[0.06, 0], [-0.06, 0], [0.04, 7]]) voice(part, { ...o, octave: -1, detune: d, late: s / 9, vib: 3.8, gain: 0.55, drone: s });
    for (let i = 0; i < length; i++) out[i] += part[i] * smooth((i / SR - from) / 2) * smooth((to - i / SR) / 1.6);
  }
  return hall(lowpass(lowpass(out, 620), 900), 0.45, 1.3);
}
// Recorded effects from film/sfx: [file, start in it, the instant that is heard as the hit, speed, level, seconds kept].
const FX = {
  cord: [["whoosh-cinematic", 1.7, 2.42, 1.25, 0.2, 1.75], ["whoosh-short", 0.03, 0.15, 0.7, 0.07, 0.4]],
  swish: [["whoosh-short", 0.03, 0.15, 0.55, 0.16, 0.45]],
  swipe: [["whoosh-short", 0.03, 0.15, 1.15, 0.08, 0.4], ["click-soft", 0, 0.05, 1.1, 0.06, 0.3]],
  tap: [["click-soft", 0, 0.05, 0.92, 0.14, 0.3]],
  soft: [["pop", 0.06, 0.1, 0.85, 0.12, 0.4]],
  book: [["pop", 0.06, 0.1, 0.48, 0.17, 0.4], ["click-soft", 0, 0.05, 0.7, 0.06, 0.3]],
  line: [["click-soft", 0, 0.05, 1.5, 0.045, 0.2]],
  drop: [["pop", 0.06, 0.1, 0.5, 0.2, 0.5]],
  right: [["chime", 0.36, 0.4, 1, 0.12, 2]],
};
const decode = (file, ...filter) => {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", file, ...filter, "-ac", "2", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1e9 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)); // left, right, left…
};
function effects(cues, frames) {
  const out = new Float32Array(frames * 2), files = new Map();
  let turn = 0;
  for (const c of cues) for (const [name, from, hit, rate, loud, keep] of FX[c.fx]) {
    const speed = rate * (c.pitch ?? 1), level = loud * (c.gain ?? 1);
    if (!files.has(name)) { const a = decode(fileURLToPath(new URL(`sfx/${name}.mp3`, import.meta.url)), "-af", "highpass=f=130"); files.set(name, { a, top: a.reduce((m, v) => Math.max(m, Math.abs(v)), 0) }); }
    const { a, top } = files.get(name), start = Math.round((c.t - (hit - from) / speed) * SR), n = Math.round((keep / speed) * SR);
    // each whoosh crosses from one ear to the other, the next one back
    const way = c.fx === "cord" ? (turn % 2 ? -1 : 1) : 0;
    for (let i = 0; i < n; i++) {
      const at = start + i, src = (from + (i / SR) * speed) * SR, k = Math.floor(src), f = src - k, pan = way * 0.45 * (1 - (2 * i) / n);
      if (at < 0 || at >= frames || 2 * k + 3 >= a.length) continue;
      const g = (level / top) * smooth(i / SR / (c.fx === "cord" ? 0.25 : 0.004)) * smooth((n - i) / SR / 0.25);
      for (let ch = 0; ch < 2; ch++) out[2 * at + ch] += (a[2 * k + ch] * (1 - f) + a[2 * k + 2 + ch] * f) * g * (1 + (ch ? -pan : pan));
    }
    if (c.fx === "cord" && name === "whoosh-short") turn++;
  }
  return out;
}
// Where each stretch of the film picks the nasheed up, in seconds: both begin on a phrase.
const NASHEED = fileURLToPath(new URL("nasheed.m4a", import.meta.url)), PHRASES = [0, 14.2];
function nasheed(spans, frames) {
  const a = decode(NASHEED), out = new Float32Array(frames * 2);
  spans.forEach(([from, to], n) => {
    for (let i = Math.round(from * SR), k = Math.round(PHRASES[n] * SR); i < to * SR && i < frames; i++, k++) for (let ch = 0; ch < 2; ch++) out[2 * i + ch] = (a[2 * k + ch] ?? 0) * smooth((i / SR - from) / 0.5) * smooth((to - i / SR) / 1.2);
  });
  return out;
}
const rms = (a, from, to) => { let s = 0, n = 0; for (let i = Math.round(from * SR) * 2; i < to * SR * 2 && i < a.length; i++, n++) s += a[i] ** 2; return Math.sqrt(s / Math.max(1, n)); };

// Kept in the temp folder, so remixing doesn't download them again.
async function recitation(name) {
  const file = join(tmpdir(), "wikae-recitations", `${name.replaceAll("/", "-")}.mp3`);
  for (let tries = 1; !existsSync(file); tries++) {
    try {
      const res = await fetch(`https://everyayah.com/data/${name}.mp3`);
      if (!res.ok) throw new Error(`${res.status} ${name}`);
      const body = Buffer.from(await res.arrayBuffer());
      mkdirSync(join(tmpdir(), "wikae-recitations"), { recursive: true }); writeFileSync(file, body);
    } catch (e) { if (tries === 5) throw e; await new Promise((r) => setTimeout(r, 2000 * tries)); }
  }
  return file;
}

export async function mix({ duration, cues, recited, hum: spans }, file) {
  const frames = Math.round(duration * SR), out = new Float32Array(frames * 2);
  const under = existsSync(NASHEED) ? nasheed(spans, frames) : hum(spans, frames).reduce((o, v, i) => ((o[2 * i] = o[2 * i + 1] = v), o), new Float32Array(frames * 2));
  const level = db(-26) / rms(under, spans[0][0] + 1, spans[0][1] - 1.5), fx = effects(cues, frames); // well under the effects and the reciters
  // An effect's tail must not run into a recitation either.
  const quiet = (t) => recited.reduce((g, r) => Math.min(g, 1 - smooth((t - r.t + 0.35) / 0.3) * smooth((r.t + r.to - r.from - t) / 0.3)), 1);
  for (let i = 0; i < frames; i++) { const q = quiet(i / SR); for (const j of [2 * i, 2 * i + 1]) out[j] = (under[j] * level + fx[j]) * q; }
  for (const r of recited) {
    const a = decode(await recitation(r.file)).slice(Math.round(r.from * SR) * 2, Math.round(r.to * SR) * 2), n = a.length / 2, g = db(-18) / rms(a, 0.3, n / SR - 0.5), at = Math.round(r.t * SR);
    for (let i = 0; i < n && at + i < frames; i++) for (let ch = 0; ch < 2; ch++) out[2 * (at + i) + ch] += a[2 * i + ch] * g * smooth(i / SR / 0.04) * smooth((n - i) / SR / 0.15);
  }
  const top = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0), k = Math.min(1, 0.92 / top), size = frames * 4, wav = Buffer.alloc(44 + size);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + size, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(size, 40);
  for (let i = 0; i < out.length; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * k)) * 32767), 44 + i * 2);
  writeFileSync(file, wav);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await mix(JSON.parse(readFileSync(process.argv[3], "utf8")), process.argv[2]);
