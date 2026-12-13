// All sound is synthesised with WebAudio — no audio files, no network.
// Gentle filtered-noise water underneath, and small one-shots for the cast,
// the plop, the bite, the reel and the catch. M toggles mute.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startWater();
    return true;
  }

  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** Looping lagoon water: low-passed noise breathing on a slow LFO. */
  function startWater() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(3);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(master);
    src.start();
    lfo.start();
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq, vol, type = 'bandpass', delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur + 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    castWhoosh() { noiseBurst(0.35, 1400, 0.16); },
    plop() { tone(320, 0.16, 'sine', 0.22, 90); noiseBurst(0.12, 700, 0.1, 'lowpass'); },
    nibble() { tone(660, 0.07, 'sine', 0.08); },
    bite() { tone(1180, 0.12, 'triangle', 0.22); tone(1560, 0.16, 'triangle', 0.2, null, 0.09); },
    perfect() {
      // A bright two-note chime for a perfect strike.
      tone(1568, 0.16, 'triangle', 0.2);
      tone(2093, 0.28, 'triangle', 0.18, null, 0.08);
    },
    hook() { noiseBurst(0.18, 900, 0.2); tone(240, 0.2, 'sawtooth', 0.06, 420); },
    reelClick() { noiseBurst(0.03, 2600, 0.05, 'highpass'); },
    splash(big) { noiseBurst(big ? 0.5 : 0.25, 800, big ? 0.28 : 0.14, 'lowpass'); },
    snap() { noiseBurst(0.08, 3400, 0.3, 'highpass'); tone(900, 0.25, 'square', 0.05, 180); },
    escape() { tone(520, 0.3, 'sine', 0.12, 260); },
    coin() { tone(1320, 0.09, 'square', 0.07); tone(1760, 0.14, 'square', 0.07, null, 0.07); },
    buy() { tone(880, 0.1, 'triangle', 0.16); tone(1174, 0.12, 'triangle', 0.16, null, 0.08); tone(1568, 0.2, 'triangle', 0.16, null, 0.16); },
    deny() { tone(196, 0.18, 'square', 0.08); },
    catchFanfare(rare) {
      const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
      notes.forEach((n, i) => tone(n, 0.34, 'triangle', 0.18, null, i * 0.11));
    },
    dayEnd() { [392, 330, 262].forEach((n, i) => tone(n, 0.5, 'sine', 0.14, null, i * 0.22)); },
  };
}
