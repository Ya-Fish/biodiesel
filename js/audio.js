/**
 * Web Audio API Sound Engine
 * Synthesizes realistic laboratory SFX & dynamic RPM-modulated Diesel Engine acoustics
 * with zero external audio asset dependencies.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = 1.0;
    this.earmuffDamping = 1.0; // Drops slightly when earmuffs equipped for realism

    // Diesel continuous synthesizer nodes
    this.engineActive = false;
    this.engineGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.noiseGain = null;
    this.noiseSource = null;

    // Stirrer hum
    this.stirOsc = null;
    this.stirGain = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(muted ? 0 : 0.16 * this.earmuffDamping, this.ctx.currentTime, 0.08);
    }
    if (this.stirGain && this.ctx && muted) {
      this.stirGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  setMasterVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
  }

  setEarmuffs(equipped) {
    this.earmuffDamping = equipped ? 0.55 : 1.0;
  }

  playChime(freq = 660, duration = 0.18) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + duration * 0.7);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(freq = 320) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.055);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playAlert(isError = false) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = isError ? [260, 195] : [523, 659, 784];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isError ? 'sawtooth' : 'sine';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  playPour(duration = 1.2) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * duration);
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Filtered noise bursts for liquid glug/pour
      const env = Math.sin((i / len) * Math.PI);
      const glug = 0.65 + 0.35 * Math.sin(i * 0.0045);
      data[i] = (Math.random() * 2 - 1) * env * glug * 0.45;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.linearRampToValueAtTime(1450, now + duration);
    filter.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  updateStirrerHum(rpm) {
    if (!this.ctx || this.muted || rpm < 20) {
      if (this.stirGain && this.ctx) {
        this.stirGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      }
      return;
    }
    if (!this.stirOsc) {
      this.stirOsc = this.ctx.createOscillator();
      this.stirGain = this.ctx.createGain();
      this.stirOsc.type = 'sine';
      this.stirGain.gain.value = 0;
      this.stirOsc.connect(this.stirGain);
      this.stirGain.connect(this.ctx.destination);
      this.stirOsc.start();
    }
    const now = this.ctx.currentTime;
    this.stirOsc.frequency.setTargetAtTime(55 + (rpm / 800) * 95, now, 0.08);
    this.stirGain.gain.setTargetAtTime(0.018, now, 0.08);
  }

  startDieselEngine() {
    this.unlock();
    if (!this.ctx || this.engineActive) return;

    const now = this.ctx.currentTime;
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'square';
    this.engineOsc1.frequency.setValueAtTime(28, now);
    this.engineOsc2.frequency.setValueAtTime(56, now);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(210, now);
    this.engineFilter.Q.value = 2.8;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.setValueAtTime(0.001, now);

    // Mechanical intake/fan air noise
    const bufLen = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) ch[i] = Math.random() * 2 - 1;
    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = noiseBuf;
    this.noiseSource.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(600, now);
    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.setValueAtTime(0.01, now);

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);

    this.noiseSource.connect(noiseFilter);
    noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.ctx.destination);

    this.engineOsc1.start(now);
    this.engineOsc2.start(now);
    this.noiseSource.start(now);
    this.engineActive = true;
  }

  updateDieselEngine(rpm, running, fuelOk) {
    if (!this.ctx || !this.engineActive) return;
    const now = this.ctx.currentTime;
    if (!running || rpm < 60) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.noiseGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    // 4-cylinder 4-stroke firing frequency = (RPM / 60) * 2
    const firingHz = Math.max(14, (rpm / 60) * 2);
    const jitter = fuelOk ? 0 : (Math.random() - 0.5) * 14;
    this.engineOsc1.frequency.setTargetAtTime(firingHz + jitter, now, 0.04);
    this.engineOsc2.frequency.setTargetAtTime((firingHz * 2) + jitter * 0.5, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(160 + (rpm / 3200) * 520, now, 0.05);

    const vol = this.muted ? 0 : (0.11 + (rpm / 3200) * 0.08) * this.earmuffDamping * this.masterVolume;
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);
    this.noiseGain.gain.setTargetAtTime(this.muted ? 0 : (0.015 + (rpm / 3200) * 0.03) * this.earmuffDamping * this.masterVolume, now, 0.06);
  }

  stopDieselEngine() {
    if (!this.engineActive) return;
    try {
      this.engineOsc1.stop();
      this.engineOsc2.stop();
      this.noiseSource.stop();
    } catch (_) {
      // ignore if already stopped
    }
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.noiseSource = null;
    this.engineActive = false;
  }
}

export const soundEngine = new SoundEngine();
