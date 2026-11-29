// Ember Clash — audio.js
// All sound is synthesized with WebAudio: no audio files, no network.
// Short percussive blips for hits, a whoosh for specials, a low bell for KO.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  blip(frequency, duration, type, volume, slideTo) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst(duration, volume, lowpass) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  playJab() {
    this.blip(220, 0.07, 'square', 0.25, 110);
    this.noiseBurst(0.05, 0.2, 3000);
  }

  playKick() {
    this.blip(140, 0.12, 'square', 0.35, 60);
    this.noiseBurst(0.09, 0.3, 1800);
  }

  playSpecial() {
    this.noiseBurst(0.35, 0.4, 5200);
    this.blip(90, 0.4, 'sawtooth', 0.3, 320);
  }

  playBlock() {
    this.blip(520, 0.06, 'triangle', 0.22, 380);
  }

  playHit() {
    this.blip(180, 0.1, 'square', 0.4, 70);
    this.noiseBurst(0.08, 0.35, 2400);
  }

  playKo() {
    this.blip(392, 0.5, 'sine', 0.4, 196);
    this.blip(523, 0.7, 'sine', 0.3, 262);
    this.noiseBurst(0.4, 0.35, 1200);
  }

  playRoundStart() {
    this.blip(523, 0.12, 'triangle', 0.35);
    setTimeout(() => this.blip(784, 0.2, 'triangle', 0.35), 130);
  }

  playJump() {
    this.blip(300, 0.09, 'sine', 0.15, 520);
  }

  // A slow, quiet bass pulse under the fight — started once, on first input.
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const bassline = [55, 55, 65.4, 49, 55, 55, 82.4, 73.4];
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      const note = bassline[this.musicStep % bassline.length];
      this.musicStep++;
      this.blip(note, 0.42, 'triangle', 0.12, note * 0.98);
    }, 460);
  }
}
