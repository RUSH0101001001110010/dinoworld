/**
 * DINOWORLD sound engine.
 * Every sound is synthesised live with the Web Audio API, so all audio is original
 * and there are no licensing concerns or files to download. A master mute
 * (persisted in progress) silences everything, including speech.
 */
import { progress } from '../game/progress';
import type { Dinosaur } from '../data/dinosaurs';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambience: { stop: () => void } | null = null;
let wantAmbience = false;

function ac(): AudioContext | null {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = progress.get().soundOn ? 0.9 : 0;
    master.connect(ctx.destination);
  }
  return ctx;
}

function on() { return progress.get().soundOn; }

/** Must be called from a user gesture (tap) to unlock audio on mobile. */
export function unlockAudio() {
  const c = ac();
  if (c && c.state === 'suspended') c.resume();
}

progress.subscribe(() => {
  if (master && ctx) master.gain.setTargetAtTime(on() ? 0.9 : 0, ctx.currentTime, 0.05);
  if (!on()) window.speechSynthesis?.cancel();
  if (on() && wantAmbience && !ambience) startAmbience();
});

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; slideTo?: number; delay?: number; attack?: number } = {}) {
  const c = ac(); if (!c || !master || !on()) return;
  const t = c.currentTime + (opts.delay ?? 0);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(opts.slideTo, t + dur);
  const vol = opts.vol ?? 0.2;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + (opts.attack ?? 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function noiseBurst(dur: number, freq: number, q: number, vol: number, delay = 0, type: BiquadFilterType = 'bandpass') {
  const c = ac(); if (!c || !master || !on()) return;
  const t = c.currentTime + delay;
  const s = c.createBufferSource(); s.buffer = noiseBuffer(c, dur + 0.05);
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t); s.stop(t + dur + 0.05);
}

export const sfx = {
  tap() { tone(880, 0.08, { type: 'triangle', vol: 0.12, slideTo: 1200 }); },
  pop() { tone(500, 0.12, { type: 'sine', vol: 0.2, slideTo: 1100 }); },
  back() { tone(700, 0.1, { type: 'triangle', vol: 0.1, slideTo: 420 }); },
  discover() {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.35, { type: 'sine', vol: 0.12, delay: i * 0.09 }));
    noiseBurst(0.6, 6000, 2, 0.05, 0, 'highpass');
  },
  place() { tone(220, 0.2, { type: 'sine', vol: 0.25, slideTo: 440 }); noiseBurst(0.15, 900, 1, 0.1); },
  shake() { noiseBurst(0.12, 1400, 3, 0.12); tone(160, 0.1, { type: 'triangle', vol: 0.08 }); },
  crack() { noiseBurst(0.07, 3200, 6, 0.35); noiseBurst(0.05, 5200, 8, 0.2, 0.04); },
  hatch() {
    noiseBurst(0.35, 2500, 1.5, 0.45);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.14, delay: 0.1 + i * 0.07 }));
  },
  sparkle() { [1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, { type: 'sine', vol: 0.06, delay: i * 0.05 })); },
  collect() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.14, delay: i * 0.08 }));
  },
  celebrate() {
    const notes = [523, 659, 784, 1047, 784, 1047, 1319, 1568];
    notes.forEach((f, i) => tone(f, 0.45, { type: i % 2 ? 'triangle' : 'sine', vol: 0.13, delay: i * 0.12 }));
    for (let i = 0; i < 6; i++) noiseBurst(0.3, 4000 + i * 500, 1, 0.06, 0.3 + i * 0.18, 'highpass');
  },
  /** cute synthesised dinosaur chirp, unique per species */
  chirp(d: Dinosaur, excited = false) {
    const { pitch, syllables, wave } = d.voice;
    const n = excited ? syllables + 1 : syllables;
    for (let i = 0; i < n; i++) {
      const p = pitch * (1 + (i % 2 ? 0.25 : 0) + (excited ? 0.15 : 0));
      tone(p, 0.12, { type: wave, vol: 0.15, slideTo: p * (i === n - 1 ? 1.7 : 1.3), delay: i * 0.12, attack: 0.02 });
      tone(p * 2.01, 0.09, { type: 'sine', vol: 0.04, slideTo: p * 2.6, delay: i * 0.12 + 0.01 });
    }
  },
  mama(happy = false) {
    const base = happy ? 392 : 330;
    tone(base, 0.5, { type: 'triangle', vol: 0.18, slideTo: happy ? base * 1.6 : base * 0.8 });
    tone(base * 1.5, 0.4, { type: 'sine', vol: 0.08, delay: 0.25, slideTo: happy ? base * 2 : base * 1.2 });
  },
};

/* ---------- voices ----------
 * Babies: a child voice when the device has one (Edge "Ana"), otherwise a bright female
 * voice pitched up to sound small and cute. Mama Dino: a warm lady voice at a natural pitch.
 * Voice names differ per platform, so we rank by name patterns and fall back gracefully. */
let voices: SpeechSynthesisVoice[] = [];
function loadVoices() { try { voices = window.speechSynthesis?.getVoices() ?? []; } catch { voices = []; } }
if ('speechSynthesis' in window) { loadVoices(); window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices); }

const CHILD = [/\bana\b/i, /child|kid|junior/i];
const FEMALE = [/aria|jenny|michelle|emma|ava|libby|sonia|natasha/i, /google us english/i, /google uk english female/i, /samantha|karen|moira|tessa|serena|victoria|fiona|allison|susan|zira|hazel|catherine|heera/i, /female|woman|sfg|tpf|tpc/i];
const MALE = /\b(david|mark|guy|george|ryan|daniel|alex|fred|james|ravi|tom|aaron|rishi|male|man)\b/i;

function pick(patterns: RegExp[]): SpeechSynthesisVoice | undefined {
  if (!voices.length) loadVoices();
  const en = voices.filter((v) => /^en/i.test(v.lang) && !MALE.test(v.name));
  for (const p of patterns) {
    const hits = en.filter((v) => p.test(v.name));
    if (hits.length) return hits.find((v) => /natural|online|neural|enhanced|premium/i.test(v.name)) ?? hits.find((v) => /en-US/i.test(v.lang)) ?? hits[0];
  }
  return en[0];
}

/** Shouty caps ("HIIII", "RAAAWR", "VERY") get spelled out letter by letter by speech
 *  engines, so speak them as normal words with stretched letters squeezed down. */
function speakable(text: string) {
  return text
    .replace(/\*[^*]+\*/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '')
    .replace(/\b[A-Z]{2,}\b/g, (w) => w.toLowerCase().replace(/([a-z])\1{2,}/g, '$1'))
    .replace(/([a-zA-Z])\1{2,}/g, '$1');
}

/** Reads a line aloud in the character's own voice (Web Speech API, if available). */
export function speak(text: string, d?: Pick<Dinosaur, 'voice'>, opts: { mama?: boolean } = {}) {
  const st = progress.get();
  if (!st.soundOn || !st.voiceOn || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(speakable(text));
    if (opts.mama) {
      const v = pick(FEMALE);
      if (v) u.voice = v;
      u.pitch = 1.08; u.rate = 0.92;
    } else {
      if (!voices.length) loadVoices();
      const child = voices.find((v) => /^en/i.test(v.lang) && CHILD.some((p) => p.test(v.name)));
      const v = child ?? pick(FEMALE);
      if (v) u.voice = v;
      const p = d?.voice.speechPitch ?? 1.7;
      // a real child voice needs only a little lift; adult voices are pushed up high
      u.pitch = Math.min(2, child ? 1 + (p - 1) * 0.45 : p);
      u.rate = d?.voice.speechRate ?? 1.08;
    }
    u.lang = u.voice?.lang ?? 'en-US';
    u.volume = 1;
    window.speechSynthesis.speak(u);
  } catch { /* speech not available */ }
}
export function stopSpeech() { try { window.speechSynthesis?.cancel(); } catch { /* */ } }

/** Gentle forest ambience: filtered wind/leaves bed + random synthesised bird calls. */
export function startAmbience() {
  wantAmbience = true;
  const c = ac(); if (!c || !master || ambience || !on()) return;
  const bed = c.createBufferSource(); bed.buffer = noiseBuffer(c, 4); bed.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
  const g = c.createGain(); g.gain.value = 0.025;
  const lfo = c.createOscillator(); lfo.frequency.value = 0.12;
  const lfoG = c.createGain(); lfoG.gain.value = 0.012;
  lfo.connect(lfoG).connect(g.gain);
  bed.connect(lp).connect(g).connect(master);
  bed.start(); lfo.start();
  let alive = true;
  const bird = () => {
    if (!alive) return;
    if (on()) {
      const base = 2200 + Math.random() * 1600;
      const n = 2 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) tone(base * (1 + Math.random() * 0.2), 0.09, { type: 'sine', vol: 0.025, slideTo: base * 1.4, delay: i * 0.11 });
    }
    setTimeout(bird, 2500 + Math.random() * 5000);
  };
  setTimeout(bird, 1500);
  ambience = {
    stop() { alive = false; try { bed.stop(); lfo.stop(); } catch { /* */ } },
  };
}

export function stopAmbience() {
  wantAmbience = false;
  ambience?.stop();
  ambience = null;
}
