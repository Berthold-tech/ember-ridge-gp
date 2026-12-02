// Ember Ridge GP — synthesized sound: engine hum, skid, beeps, fanfare.
// One job: WebAudio only, no audio files, nothing loaded over the network.
// Starts on the first user gesture; M toggles mute.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    engineOsc1: null,
    engineOsc2: null,
    engineGain: null,
    skidGain: null,
    muted: false,
    started: false,
  };

  function ensure() {
    if (audio.started) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);

      // Engine: two detuned saws through a lowpass.
      audio.engineOsc1 = audio.ctx.createOscillator();
      audio.engineOsc1.type = 'sawtooth';
      audio.engineOsc2 = audio.ctx.createOscillator();
      audio.engineOsc2.type = 'square';
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      audio.engineGain = audio.ctx.createGain();
      audio.engineGain.gain.value = 0;
      audio.engineOsc1.connect(filter);
      audio.engineOsc2.connect(filter);
      filter.connect(audio.engineGain);
      audio.engineGain.connect(audio.master);
      audio.engineOsc1.start();
      audio.engineOsc2.start();

      // Skid: looped noise through a bandpass.
      const len = audio.ctx.sampleRate * 1;
      const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = audio.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const band = audio.ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1100;
      audio.skidGain = audio.ctx.createGain();
      audio.skidGain.gain.value = 0;
      noise.connect(band);
      band.connect(audio.skidGain);
      audio.skidGain.connect(audio.master);
      noise.start();
      audio.started = true;
    } catch (e) {
      // No audio on this machine: the game stays silent, never crashes.
      audio.started = false;
    }
  }

  function beep(freq, when, duration, type = 'sine', volume = 0.25) {
    if (!audio.started || audio.muted) return;
    const osc = audio.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = audio.ctx.createGain();
    g.gain.setValueAtTime(0, audio.ctx.currentTime + when);
    g.gain.linearRampToValueAtTime(volume, audio.ctx.currentTime + when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + when + duration);
    osc.connect(g);
    g.connect(audio.master);
    osc.start(audio.ctx.currentTime + when);
    osc.stop(audio.ctx.currentTime + when + duration + 0.05);
  }

  return {
    ensure,
    setMuted(m) {
      audio.muted = m;
      if (audio.master) audio.master.gain.value = m ? 0 : 0.5;
    },
    toggleMute() {
      this.setMuted(!audio.muted);
      return audio.muted;
    },
    isMuted() {
      return audio.muted;
    },
    // speedPercent 0..1, offroad/drifting booleans.
    updateEngine(speedPercent, drifting, offroad) {
      if (!audio.started || audio.muted) return;
      const freq = 55 + speedPercent * 165;
      audio.engineOsc1.frequency.setTargetAtTime(freq, audio.ctx.currentTime, 0.05);
      audio.engineOsc2.frequency.setTargetAtTime(freq * 1.5, audio.ctx.currentTime, 0.05);
      audio.engineGain.gain.setTargetAtTime(0.05 + speedPercent * 0.09, audio.ctx.currentTime, 0.1);
      const skid = drifting || offroad ? 0.12 : 0;
      audio.skidGain.gain.setTargetAtTime(skid, audio.ctx.currentTime, 0.08);
    },
    countdownBeep(final) {
      beep(final ? 880 : 440, 0, final ? 0.5 : 0.18, 'sine', 0.3);
    },
    fanfare() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((n, i) => beep(n, i * 0.13, 0.22, 'triangle', 0.28));
    },
    click() {
      beep(660, 0, 0.07, 'square', 0.12);
    },
  };
}
