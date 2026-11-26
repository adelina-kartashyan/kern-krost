/**
 * Crust crunch on add to cart: three ~0.5 s bites cut from a real recording
 * ("Bite in crunchy bread", freesound_community on Pixabay), cleaned and
 * normalised. A random bite plays each time, so it never sounds canned.
 * Only ever played when the visitor has switched sound on (off by default).
 * The file is fetched lazily the first time sound is used.
 */
import { asset } from "@/lib/format";

let ctx: AudioContext | null = null;
let crunch: Promise<AudioBuffer[]> | null = null;
const FILES = ["/sounds/crunch-1.mp3", "/sounds/crunch-2.mp3", "/sounds/crunch-3.mp3"];

function getCtx() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function loadCrunch(ac: AudioContext) {
  crunch ??= Promise.all(
    FILES.map((f) =>
      fetch(asset(f))
        .then((r) => r.arrayBuffer())
        .then((data) => ac.decodeAudioData(data))
        .catch(() => null),
    ),
  ).then((list) => list.filter((b): b is AudioBuffer => b !== null));
  return crunch;
}

/** Warm up the sound (call when the visitor turns sound on). */
export function preloadCrunch() {
  const ac = getCtx();
  if (ac) void loadCrunch(ac);
}

export function playCrackle(volume = 0.7) {
  const ac = getCtx();
  if (!ac) return;
  void loadCrunch(ac).then((buffers) => {
    if (!buffers.length) return;
    const buffer = buffers[Math.floor(Math.random() * buffers.length)];
    try {
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = 0.94 + Math.random() * 0.12; // slight variation, never identical
      const gain = ac.createGain();
      gain.gain.value = volume;
      src.connect(gain).connect(ac.destination);
      src.start();
    } catch {
      /* stay silent */
    }
  });
}

/** Short haptic tap on phones that support it (Android). */
export function haptic(pattern: number | number[] = 12) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
}

/** Soft two-note counter bell for a new order in the bakery view. */
export function playChime(volume = 0.25) {
  const ac = getCtx();
  if (!ac) return;
  try {
    const t0 = ac.currentTime;
    [
      [880, 0],
      [1318.5, 0.14],
    ].forEach(([freq, delay]) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t0 + delay);
      gain.gain.linearRampToValueAtTime(volume, t0 + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.9);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0 + delay);
      osc.stop(t0 + delay + 1);
    });
  } catch {
    /* stay silent */
  }
}
