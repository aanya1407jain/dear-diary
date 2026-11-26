"use client";

/**
 * Tiny procedural sounds (Web Audio): no files to download, nothing to
 * license, and they're quiet by default. Ambient loops (rain, lo-fi) will
 * use Howler + real audio in phase 7.
 */

let ctx: AudioContext | null = null;
let enabled = true;
let volume = 0.35;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}
export function setSoundVolume(v: number) {
  volume = Math.max(0, Math.min(1, v));
}

function ac(): AudioContext | null {
  if (!enabled || typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noise(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * seconds), c.sampleRate);
  const d = buf.getChannelData(0);
  // Pinkish noise: smoother than white, more like paper fibres.
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029591;
    b1 = 0.985 * b1 + w * 0.032534;
    b2 = 0.95 * b2 + w * 0.048056;
    d[i] = (b0 + b1 + b2 + w * 0.05) * 1.6;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  return src;
}

/** A soft paper swish. `speed` 0.5–1.5 changes the length and brightness. */
export function playPageTurn(speed = 1) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const dur = 0.42 / speed;
  const src = noise(c, dur + 0.05);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(900 * speed, t);
  bp.frequency.exponentialRampToValueAtTime(3200 * speed, t + dur * 0.6);
  bp.frequency.exponentialRampToValueAtTime(1400 * speed, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.55 * volume, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

/** Leather creak for the cover: a slow, rough, low wobble. */
export function playCreak() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const dur = 0.75;
  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(70, t);
  osc.frequency.linearRampToValueAtTime(110, t + dur * 0.5);
  osc.frequency.linearRampToValueAtTime(85, t + dur);
  // Stick-slip roughness.
  const lfo = c.createOscillator();
  lfo.frequency.value = 28;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 0.6;
  const amp = c.createGain();
  amp.gain.value = 0;
  lfo.connect(lfoGain).connect(amp.gain);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 600;
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.18 * volume, t + 0.12);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(lp).connect(env).connect(c.destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + dur);
  lfo.stop(t + dur);
  // and a little paper under it
  setTimeout(() => playPageTurn(0.7), 250);
}

/** Brass clasp click. */
export function playClick() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const src = noise(c, 0.06);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2500;
  const g = c.createGain();
  g.gain.setValueAtTime(0.7 * volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  src.connect(hp).connect(g).connect(c.destination);
  src.start(t);
  const ping = c.createOscillator();
  ping.frequency.value = 2300;
  const pg = c.createGain();
  pg.gain.setValueAtTime(0.08 * volume, t);
  pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  ping.connect(pg).connect(c.destination);
  ping.start(t);
  ping.stop(t + 0.12);
}

let lastScratch = 0;
/** A tiny pen-on-paper scratch for typing (opt-in). Rate-limited. */
export function playScratch() {
  const now = performance.now();
  if (now - lastScratch < 45) return;
  lastScratch = now;
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const dur = 0.05 + Math.random() * 0.04;
  const src = noise(c, dur + 0.02);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 3800 + Math.random() * 1800;
  bp.Q.value = 2.5;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22 * volume, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + dur + 0.02);
}

/** Paper being ripped: a fast, rough, bright noise sweep. */
export function playTear() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const dur = 0.55;
  const src = noise(c, dur + 0.05);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(800, t);
  hp.frequency.linearRampToValueAtTime(2600, t + dur);
  const g = c.createGain();
  // stuttery envelope: fibres tearing
  g.gain.setValueAtTime(0.0001, t);
  for (let i = 0; i < 9; i++) {
    const at = t + (i / 9) * dur;
    g.gain.setValueAtTime((0.25 + Math.random() * 0.35) * volume, at);
    g.gain.exponentialRampToValueAtTime(0.05 * volume, at + 0.04);
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(hp).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

/** A soft crackle while something burns. */
export function playBurn() {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  for (let i = 0; i < 60; i++) {
    const t = t0 + 0.3 + Math.random() * 7.4;
    const src = noise(c, 0.03);
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1500 + Math.random() * 3000;
    const g = c.createGain();
    g.gain.setValueAtTime((0.1 + Math.random() * 0.25) * volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + 0.04);
  }
  // low "whoomph" of the flame
  const src = noise(c, 8.2);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 400;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.12 * volume, t0 + 1.5);
  g.gain.setValueAtTime(0.12 * volume, t0 + 6);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 8);
  src.connect(lp).connect(g).connect(c.destination);
  src.start(t0);
  src.stop(t0 + 8.2);
}

/** Wax stamp pressed down: a soft thud. */
export function playStamp() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  o.frequency.setValueAtTime(140, t);
  o.frequency.exponentialRampToValueAtTime(60, t + 0.18);
  const g = c.createGain();
  g.gain.setValueAtTime(0.35 * volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 0.24);
}
