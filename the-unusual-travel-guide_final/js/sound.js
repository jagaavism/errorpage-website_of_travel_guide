/**
 * Subtle procedural Web Audio API sound engine for Ashbourne Central.
 * Sound is OFF by default and requires explicit visitor activation.
 */
window.AshbourneAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let rainGain = null;
  let staticGain = null;
  let enabled = false;
  let initialized = false;

  function ensureContext() {
    if (initialized) return Boolean(ctx);
    initialized = true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(ctx.destination);

      // Continuous subtle rain + distant railway hum (only audible when masterGain > 0)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.035 * white) / 1.035;
        lastOut = output[i];
        output[i] *= 1.6;
      }

      const rainSource = ctx.createBufferSource();
      rainSource.buffer = noiseBuffer;
      rainSource.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 900;
      rainFilter.Q.value = 0.7;

      rainGain = ctx.createGain();
      rainGain.gain.value = 0.09;

      rainSource.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      rainSource.start();

      // Subtle low railway carriage drone
      const drone = ctx.createOscillator();
      drone.type = "sine";
      drone.frequency.value = 54;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.028;
      drone.connect(droneGain);
      droneGain.connect(masterGain);
      drone.start();

      // Radio static layer (modulated dynamically during tuning)
      const staticSource = ctx.createBufferSource();
      staticSource.buffer = noiseBuffer;
      staticSource.loop = true;
      const staticFilter = ctx.createBiquadFilter();
      staticFilter.type = "highpass";
      staticFilter.frequency.value = 1400;
      staticGain = ctx.createGain();
      staticGain.gain.value = 0;
      staticSource.connect(staticFilter);
      staticFilter.connect(staticGain);
      staticGain.connect(masterGain);
      staticSource.start();

      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function setEnabled(nextState) {
    enabled = Boolean(nextState);
    if (!enabled) {
      if (ctx && masterGain) {
        masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
      }
      return false;
    }

    if (!ensureContext()) {
      enabled = false;
      return false;
    }

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    masterGain.gain.setTargetAtTime(0.65, ctx.currentTime, 0.12);
    return true;
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, endFreq = null) {
    if (!enabled || !ctx || !masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function setRadioStatic(amount01) {
    if (!ctx || !staticGain) return;
    const target = enabled ? Math.max(0, Math.min(1, amount01)) * 0.055 : 0;
    staticGain.gain.setTargetAtTime(target, ctx.currentTime, 0.05);
  }

  return {
    isEnabled: () => enabled,
    setEnabled,
    setRadioStatic,
    playDoorSlide: () => playTone(120, 0.55, "triangle", 0.08, 65),
    playPaperFlip: () => playTone(460, 0.09, "triangle", 0.045, 290),
    playLatchClick: () => playTone(220, 0.11, "square", 0.04, 140),
    playSignalLock: () => {
      playTone(523.25, 0.25, "sine", 0.075);
      setTimeout(() => playTone(659.25, 0.35, "sine", 0.065), 110);
    },
    playErrorBuzz: () => playTone(145, 0.24, "sawtooth", 0.045, 110),
    playKeyClick: () => playTone(680, 0.045, "square", 0.03, 420),
    playLeverPull: () => playTone(180, 0.28, "triangle", 0.075, 95),
    playPrinter: () => {
      [0, 90, 180, 270, 360].forEach((delay, idx) => {
        setTimeout(() => playTone(820 + idx * 30, 0.045, "square", 0.03), delay);
      });
    },
    playBrakeHiss: () => {
      if (!enabled || !ctx || !masterGain) return;
      const now = ctx.currentTime;
      const dur = 0.85;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1900, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + dur);
      filter.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      src.start(now);
    },
    playCameraFocus: () => playTone(92, 0.16, "sine", 0.035, 62)
  };
})();
