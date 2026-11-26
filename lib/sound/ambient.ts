"use client";

/**
 * Quiet background sounds for 3am: rain on the window, a soft fan, or a
 * slow lo-fi loop. All generated live with Web Audio (no files, nothing
 * fetched), so they work offline and cost nothing to download.
 */
export type Ambient = "none" | "rain" | "fan" | "lofi";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let stopFns: (() => void)[] = [];

function ac() {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(c: AudioContext, seconds: number, color: "pink" | "brown") {
  const buf = c.createBuffer(2, Math.ceil(c.sampleRate * seconds), c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (color === "brown") {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else {
        b0 = 0.997 * b0 + w * 0.029591;
        b1 = 0.985 * b1 + w * 0.032534;
        b2 = 0.95 * b2 + w * 0.048056;
        d[i] = (b0 + b1 + b2 + w * 0.05) * 1.4;
      }
    }
  }
  return buf;
}

function loop(c: AudioContext, buf: AudioBuffer, dest: AudioNode) {
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(dest);
  src.start();
  return () => src.stop();
}

function rain(c: AudioContext, out: AudioNode) {
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 500;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 3800;
  const g = c.createGain();
  g.gain.value = 0.55;
  hp.connect(lp).connect(g).connect(out);
  const stopBed = loop(c, noiseBuffer(c, 6, "pink"), hp);
  // individual drops tapping the glass
  const drop = c.createBuffer(1, Math.ceil(c.sampleRate * 0.02), c.sampleRate);
  const dd = drop.getChannelData(0);
  for (let i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (dd.length / 6));
  const timer = setInterval(() => {
    for (let k = 0; k < 3; k++) {
      const s = c.createBufferSource();
      s.buffer = drop;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2500 + Math.random() * 4000;
      const dg = c.createGain();
      dg.gain.value = 0.15 + Math.random() * 0.25;
      const pan = c.createStereoPanner();
      pan.pan.value = Math.random() * 2 - 1;
      s.connect(bp).connect(dg).connect(pan).connect(out);
      s.start(c.currentTime + Math.random() * 0.25);
    }
  }, 250);
  return () => {
    stopBed();
    clearInterval(timer);
  };
}

function fan(c: AudioContext, out: AudioNode) {
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 420;
  const g = c.createGain();
  g.gain.value = 0.8;
  // slow "whoosh" as the fan oscillates
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.18;
  const lfoG = c.createGain();
  lfoG.gain.value = 0.25;
  lfo.connect(lfoG).connect(g.gain);
  lfo.start();
  lp.connect(g).connect(out);
  const stopBed = loop(c, noiseBuffer(c, 6, "brown"), lp);
  const hum = c.createOscillator();
  hum.frequency.value = 96;
  const hg = c.createGain();
  hg.gain.value = 0.012;
  hum.connect(hg).connect(out);
  hum.start();
  return () => {
    stopBed();
    lfo.stop();
    hum.stop();
  };
}

function lofi(c: AudioContext, out: AudioNode) {
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1100;
  const bus = c.createGain();
  bus.gain.value = 0.5;
  bus.connect(lp).connect(out);
  // Fmaj7 – Em7 – Dm7 – Cmaj7, very slow
  const chords = [
    [174.6, 220, 261.6, 329.6],
    [164.8, 196, 246.9, 293.7],
    [146.8, 174.6, 220, 261.6],
    [130.8, 164.8, 196, 246.9],
  ];
  let i = 0;
  const play = () => {
    const t = c.currentTime;
    for (const f of chords[i % chords.length]) {
      const o = c.createOscillator();
      o.type = "triangle";
      o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.003); // a little wow & flutter
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + 3.7);
    }
    i++;
  };
  play();
  const timer = setInterval(play, 3400);
  // vinyl crackle
  const crackle = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
  const cd = crackle.getChannelData(0);
  for (let k = 0; k < cd.length; k++) cd[k] = Math.random() < 0.0007 ? (Math.random() * 2 - 1) * 0.6 : (Math.random() * 2 - 1) * 0.004;
  const stopCrackle = loop(c, crackle, out);
  return () => {
    clearInterval(timer);
    stopCrackle();
  };
}

export function playAmbient(kind: Ambient, volume: number) {
  stopAmbient();
  if (kind === "none" || typeof window === "undefined") return;
  const c = ac();
  master = c.createGain();
  master.gain.setValueAtTime(0.0001, c.currentTime);
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * 0.5), c.currentTime + 2.5); // fade in softly
  master.connect(c.destination);
  const out = master;
  stopFns.push(kind === "rain" ? rain(c, out) : kind === "fan" ? fan(c, out) : lofi(c, out));
}

export function setAmbientVolume(volume: number) {
  if (master && ctx) master.gain.setTargetAtTime(Math.max(0.0002, volume * 0.5), ctx.currentTime, 0.3);
}

export function stopAmbient() {
  if (master && ctx) {
    const m = master;
    m.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
    setTimeout(() => m.disconnect(), 1200);
  }
  const fns = stopFns;
  stopFns = [];
  setTimeout(() => fns.forEach((f) => f()), 1200);
  master = null;
}
