// Synthesises the video's soundtrack, sample by sample, to a 48 kHz stereo 16-bit WAV.
//
//   node video/sound.mjs <events.json> <out.wav>
//
// events.json is what render.mjs wrote: the length, the card's start and the game's fares and crashes, each at the
// frame it happened. The other cue times match the timeline in scene.html.
import { readFileSync, writeFileSync } from 'node:fs';

const [eventsFile, outFile] = process.argv.slice(2);
const { dur: DUR, card: CARD, events } = JSON.parse(readFileSync(eventsFile, 'utf8'));
const AGENT_AT = 3.2, GAME_AT = 12.0, PROMPT_CHARS = 154, STEP_GAP = 0.92;
const STEP_KINDS = ['ok', 'ok', 'bad', 'ok', 'ok', 'bad', 'ok', 'ok'];   // STEPS in scene.html
const SR = 48000, N = Math.ceil(DUR * SR);
const L = new Float32Array(N), R = new Float32Array(N);

// a tiny deterministic noise source
let seed = 12345;
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// add a voice: fn(localTime) -> sample, for len seconds from t0, panned (-1 left .. 1 right)
function add(t0, len, gain, fn, pan = 0) {
  const s0 = Math.max(0, Math.round(t0 * SR)), s1 = Math.min(N, Math.round((t0 + len) * SR));
  const gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan);
  for (let i = s0; i < s1; i++) { const v = fn((i - s0) / SR); L[i] += v * gl; R[i] += v * gr; }
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

// ---- instruments -------------------------------------------------------------------------------------------------
const kick = (t0, g = 0.9) => { let ph = 0; add(t0, 0.35, g, (t) => { ph += 2 * Math.PI * (45 + 110 * Math.exp(-t * 28)) / SR; return Math.sin(ph) * env(t, 0.002, 0.11); }); };
const hat = (t0, g = 0.12, pan = 0.3) => { let lp = 0; add(t0, 0.06, g, (t) => { const n = noise(); lp += 0.6 * (n - lp); return (n - lp) * env(t, 0.001, 0.015); }, pan); };
const snare = (t0, g = 0.35) => add(t0, 0.2, g, (t) => (noise() * 0.8 + Math.sin(2 * Math.PI * 190 * t) * 0.4) * env(t, 0.001, 0.05));
const bass = (t0, midi, len, g = 0.32) => { let ph = 0, lp = 0; const f = hz(midi); add(t0, len, g, (t) => { ph = (ph + f / SR) % 1; const saw = 2 * ph - 1; lp += 0.08 * (saw - lp); return lp * env(t, 0.005, len * 0.6); }); };
const pluck = (t0, midi, g = 0.14, pan = 0) => { const f = hz(midi); add(t0, 0.35, g, (t) => (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * env(t, 0.003, 0.09), pan); };
const click = (t0, g = 0.16, pan = 0) => add(t0, 0.012, g, (t) => noise() * env(t, 0.0005, 0.003), pan);
const ding = (t0, g = 0.2) => { pluck(t0, 88, g); pluck(t0 + 0.06, 95, g * 0.8); };
const buzz = (t0, g = 0.16) => add(t0, 0.22, g, (t) => Math.sign(Math.sin(2 * Math.PI * 110 * t)) * env(t, 0.005, 0.08));
const coin = (t0, combo, g = 0.2) => {
  const base = 81 + Math.min(5, combo) * 2;
  for (const [dt, m] of [[0, base], [0.07, base + 7]]) {
    const f = hz(m); add(t0 + dt, 0.16, g, (t) => Math.sign(Math.sin(2 * Math.PI * f * t)) * env(t, 0.002, 0.06), 0.1);
  }
};
const crash = (t0) => { kick(t0, 1); let lp = 0; add(t0, 0.5, 0.5, (t) => { const n = noise(); lp += 0.15 * (n - lp); return lp * env(t, 0.002, 0.13); }); };
const whoosh = (t0, len, g = 0.35, up = true) => { let lp = 0; add(t0, len, g, (t) => { const k = up ? t / len : 1 - t / len; const n = noise(); lp += (0.02 + 0.5 * k * k) * (n - lp); return lp * Math.sin(Math.PI * t / len); }); };

// ---- the music: 128 bpm, A minor, the bed thins under the hook and drops out for the card --------------------------
const BEAT = 60 / 128;
const ROOTS = [45, 45, 41, 43];                 // A A F G, a bar each
const ARP = [0, 7, 12, 15, 12, 7, 3, 7];
for (let b = 0; b * BEAT < CARD; b++) {
  const t = b * BEAT, bar = Math.floor(b / 4), beat = b % 4, root = ROOTS[bar % 4];
  const full = t >= AGENT_AT;
  const riser = t >= GAME_AT - 1.0 && t < GAME_AT;      // a breath before the game comes in
  if (!riser) kick(t, full ? 0.85 : 0.6);
  hat(t + BEAT / 2, full ? 0.11 : 0.07, 0.35);
  if (full) hat(t + BEAT / 4, 0.05, -0.35);
  if (full && !riser && (beat === 1 || beat === 3)) snare(t, 0.26);
  if (full && !riser) { bass(t, root, BEAT * 0.9); bass(t + BEAT / 2, root + (beat === 3 ? 7 : 0), BEAT * 0.45, 0.22); }
  if (t >= GAME_AT) for (let k = 0; k < 2; k++) pluck(t + k * BEAT / 2, root + 24 + ARP[(b * 2 + k) % 8], 0.08, k ? 0.4 : -0.4);
}
whoosh(GAME_AT - 1.0, 1.0, 0.3, true);
kick(GAME_AT, 1); snare(GAME_AT, 0.3);

// ---- cues --------------------------------------------------------------------------------------------------------
for (let i = 0; i < PROMPT_CHARS; i += 2) click(0.6 + (2.1 * i) / PROMPT_CHARS, 0.14, (i % 4) - 1.5 > 0 ? 0.2 : -0.2);
add(2.75, 0.12, 0.4, (t) => Math.sin(2 * Math.PI * 90 * t) * env(t, 0.002, 0.04));       // enter
for (let t = AGENT_AT + 0.1; t < AGENT_AT + 6.2; t += 0.045) click(t, 0.05, Math.sin(t * 9) * 0.5); // code streaming
STEP_KINDS.forEach((k, i) => { const t = AGENT_AT + i * STEP_GAP + 0.05; if (t < GAME_AT) (k === 'ok' ? ding : buzz)(t); });
for (const e of events.filter((e) => e.t < CARD)) (e.type === 'fare' ? () => coin(e.t, e.combo) : () => crash(e.t))();
whoosh(CARD - 0.1, 0.9, 0.4, false);
kick(CARD + 0.1, 0.7);
for (const [dt, m] of [[1.4, 76], [1.48, 81], [1.56, 88]]) pluck(CARD + dt, m, 0.18);  // the card comes to rest
for (let i = 0; i < 8; i++) click(CARD + 1.55 + i * 0.09, 0.22);                          // the code typed in

// ---- master: soft clip, write ------------------------------------------------------------------------------------
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const fadeOut = Math.round(0.4 * SR);
for (let i = 0; i < N; i++) {
  const f = i > N - fadeOut ? (N - i) / fadeOut : 1;
  buf.writeInt16LE(Math.round(Math.tanh(L[i] * 0.9) * f * 32000), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.tanh(R[i] * 0.9) * f * 32000), 46 + i * 4);
}
writeFileSync(outFile, buf);
console.log(`sound: ${DUR}s, ${events.length} game cues`);
