// All sound is synthesised with WebAudio: no audio files, no network.
// The context is created on the first user gesture, so it never blocks a
// screenshot run (which has no gesture and stays silent).
export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let crowdSrc = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // A soft looped crowd bed: filtered noise, kept very quiet.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      crowdSrc = ctx.createBufferSource();
      crowdSrc.buffer = buffer;
      crowdSrc.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 480;
      filter.Q.value = 0.6;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.015;
      crowdSrc.connect(filter).connect(crowdGain).connect(ctx.destination);
      crowdSrc.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freqA, freqB, seconds, type, gainValue) {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, c.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), c.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + seconds);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    kick() {
      blip(160, 55, 0.12, 'sine', 0.5);
    },
    whistle(long) {
      const c = ensure();
      if (!c) return;
      blip(2350, 2350, long ? 0.7 : 0.25, 'square', 0.08);
      setTimeout(() => blip(2350, 2350, long ? 0.5 : 0.18, 'square', 0.08), long ? 750 : 300);
    },
    cheer() {
      const c = ensure();
      if (!c || !crowdGain) return;
      crowdGain.gain.cancelScheduledValues(c.currentTime);
      crowdGain.gain.setValueAtTime(0.22, c.currentTime);
      crowdGain.gain.exponentialRampToValueAtTime(0.02, c.currentTime + 2.2);
      blip(520, 780, 0.5, 'triangle', 0.12);
    },
    click() {
      blip(700, 500, 0.06, 'triangle', 0.15);
    },
  };
}
