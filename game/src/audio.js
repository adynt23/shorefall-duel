// Synthesised sound effects with WebAudio. No audio files are shipped:
// every effect is an oscillator/noise envelope created on first user input.
// In headless screenshot runs the context simply stays suspended and every
// call is a safe no-op.

export function createAudio() {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function resume() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freqStart, freqEnd, seconds, type, volume, delay = 0) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, filterFreq, delay = 0) {
    if (!enabled || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(t0);
  }

  function swing(heavy) {
    noise(heavy ? 0.16 : 0.1, heavy ? 0.20 : 0.13, heavy ? 900 : 1500);
  }
  function hit(heavy) {
    tone(heavy ? 160 : 210, 55, heavy ? 0.22 : 0.14, 'triangle', heavy ? 0.5 : 0.34);
    noise(0.09, 0.22, 700);
  }
  function blocked() {
    tone(420, 300, 0.08, 'square', 0.12);
    noise(0.05, 0.1, 2200);
  }
  function jump() {
    tone(240, 520, 0.14, 'sine', 0.12);
  }
  function projectile() {
    tone(880, 240, 0.22, 'sawtooth', 0.10);
  }
  function ko() {
    tone(300, 40, 0.7, 'triangle', 0.55);
    noise(0.4, 0.3, 500);
    tone(660, 660, 0.12, 'square', 0.14, 0.45);
    tone(880, 880, 0.2, 'square', 0.14, 0.6);
  }
  function roundBell() {
    tone(1180, 1180, 0.3, 'sine', 0.2);
    tone(1560, 1560, 0.42, 'sine', 0.14, 0.05);
  }
  function uiMove() {
    tone(520, 620, 0.06, 'sine', 0.08);
  }
  function uiConfirm() {
    tone(620, 930, 0.12, 'sine', 0.12);
  }
  function setEnabled(value) {
    enabled = value;
  }

  return { resume, swing, hit, blocked, jump, projectile, ko, roundBell, uiMove, uiConfirm, setEnabled, isEnabled: () => enabled };
}
