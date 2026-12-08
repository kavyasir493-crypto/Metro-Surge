import { PowerUpType } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;

  private musicEnabled = true;
  private sfxEnabled = true;
  private volume = 0.7;
  private isPlayingRun = false;
  private runCompleteAudio: HTMLAudioElement | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.28 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.65 : 0;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public applySettings(musicEnabled: boolean, sfxEnabled: boolean, volume: number): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.28 : 0, this.ctx.currentTime, 0.03);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.65 : 0, this.ctx.currentTime, 0.03);
    }
    if (this.runCompleteAudio) {
      this.runCompleteAudio.volume = this.sfxEnabled ? this.volume : 0;
      if (!this.sfxEnabled) {
        this.runCompleteAudio.pause();
      }
    }
  }

  public startMusic(): void {
    this.isPlayingRun = true;
    if (!this.ctx || this.musicTimer !== null) return;

    // Upbeat 136 BPM metro-funk synth bass & arpeggio groove
    const bassNotes = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
    const leadNotes = [440, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25];

    const stepMs = 220;
    this.musicTimer = window.setInterval(() => {
      if (!this.isPlayingRun || !this.musicEnabled || !this.ctx || !this.musicGain) return;
      if (this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime;
      const idx = this.stepIndex % bassNotes.length;

      // Bass pulse
      const bassOsc = this.ctx.createOscillator();
      const bassEnv = this.ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(bassNotes[idx], now);
      bassEnv.gain.setValueAtTime(0.24, now);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      bassOsc.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.2);

      // Kick on even beats
      if (this.stepIndex % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kickEnv = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(128, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.11);
        kickEnv.gain.setValueAtTime(0.32, now);
        kickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        kick.connect(kickEnv);
        kickEnv.connect(this.musicGain);
        kick.start(now);
        kick.stop(now + 0.13);
      }

      // Syncopated synth arp
      if (this.stepIndex % 2 === 1 || this.stepIndex % 4 === 0) {
        const lead = this.ctx.createOscillator();
        const leadEnv = this.ctx.createGain();
        lead.type = 'sine';
        lead.frequency.setValueAtTime(leadNotes[(this.stepIndex * 3) % leadNotes.length], now);
        leadEnv.gain.setValueAtTime(0.11, now);
        leadEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        lead.connect(leadEnv);
        leadEnv.connect(this.musicGain);
        lead.start(now);
        lead.stop(now + 0.17);
      }

      this.stepIndex++;
    }, stepMs);
  }

  public stopMusic(): void {
    this.isPlayingRun = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playVote(combo: number = 0): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(1.45, 1 + (combo % 10) * 0.035);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880 * pitchBoost, now);
    osc.frequency.setValueAtTime(1318.5 * pitchBoost, now + 0.055);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playJump(superSneakers: boolean = false): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(superSneakers ? 260 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(superSneakers ? 690 : 490, now + 0.16);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playSlide(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(700, now);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playLaneSwitch(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(390, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playPowerUp(type: PowerUpType): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const base =
      type === 'jetpack'
        ? 440
        : type === 'shield'
          ? 392
          : type === 'multiplier'
            ? 523.25
            : 493.88;
    const notes = [base, base * 1.25, base * 1.5, base * 2];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playShieldBreak(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playCrash(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Low thud + noise burst
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.41);

    const bufSize = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.3, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    noise.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
  }

  public playUiClick(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playRunCompleteAudio(): void {
    if (!this.sfxEnabled) return;
    try {
      if (!this.runCompleteAudio) {
        this.runCompleteAudio = new Audio('/assets/aistudio/ghee-khatam-by-vayne_c3ba7891.mp3');
      }
      this.runCompleteAudio.volume = Math.max(0, Math.min(1, this.volume));
      this.runCompleteAudio.currentTime = 0;
      this.runCompleteAudio.play().catch(() => {});
    } catch {
      // Audio autoplay policy fallback
    }
  }

  public stopRunCompleteAudio(): void {
    if (this.runCompleteAudio) {
      this.runCompleteAudio.pause();
      this.runCompleteAudio.currentTime = 0;
    }
  }

  private modiVoiceAudio: HTMLAudioElement | null = null;

  public playModiVoice(): void {
    if (!this.sfxEnabled) return;
    try {
      if (!this.modiVoiceAudio) {
        this.modiVoiceAudio = new Audio('/assets/aistudio/modi_sound.mp3');
      }
      this.modiVoiceAudio.volume = Math.max(0, Math.min(1, this.volume));
      this.modiVoiceAudio.currentTime = 0;
      this.modiVoiceAudio.play().catch(() => {});
    } catch {
      // Audio autoplay policy fallback
    }
  }

  public stopModiVoice(): void {
    if (this.modiVoiceAudio) {
      this.modiVoiceAudio.pause();
      this.modiVoiceAudio.currentTime = 0;
    }
  }
}

export const soundEngine = new SoundEngine();
