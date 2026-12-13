import { useGameStore } from '../core/game-state/useGameStore';

type AmbienceMode = 'menu' | 'home' | 'market' | 'train' | 'castle' | 'forest' | 'chambers' | 'silent';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private currentAmbience: AmbienceMode = 'silent';
  private ambienceTimer: number | null = null;
  private stepCooldown = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.syncVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public syncVolumes(): void {
    const s = useGameStore.getState().settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(s.masterVolume, now, 0.05);
    this.musicGain.gain.setTargetAtTime(s.musicVolume * 0.45, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(s.sfxVolume * 0.7, now, 0.05);
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setAmbience(mode: AmbienceMode): void {
    if (this.currentAmbience === mode) return;
    this.currentAmbience = mode;
    if (this.ambienceTimer !== null) {
      window.clearInterval(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (mode === 'silent') return;

    const triggerPad = () => {
      const ctx = this.ensureContext();
      if (!ctx || !this.musicGain || ctx.state !== 'running') return;

      // Original pentatonic/celestial chord progressions per environment
      const chords: Record<Exclude<AmbienceMode, 'silent'>, number[][]> = {
        menu: [
          [220, 277.18, 329.63, 440],
          [196, 246.94, 293.66, 392],
          [174.61, 220, 261.63, 349.23],
        ],
        home: [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 440.0],
          [196.0, 246.94, 293.66, 392.0],
        ],
        market: [
          [293.66, 369.99, 440.0, 587.33],
          [261.63, 329.63, 392.0, 523.25],
          [246.94, 293.66, 369.99, 493.88],
        ],
        train: [
          [220.0, 293.66, 329.63, 440.0],
          [196.0, 293.66, 392.0, 493.88],
        ],
        castle: [
          [246.94, 293.66, 369.99, 493.88],
          [220.0, 277.18, 329.63, 440.0],
          [196.0, 246.94, 329.63, 392.0],
        ],
        forest: [
          [174.61, 220.0, 261.63, 329.63],
          [164.81, 196.0, 246.94, 329.63],
        ],
        chambers: [
          [146.83, 174.61, 220.0, 261.63],
          [130.81, 164.81, 196.0, 246.94],
        ],
      };

      const set = chords[mode];
      const chord = set[Math.floor(Math.random() * set.length)];
      const now = ctx.currentTime;

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.055 / chord.length, now + 1.1);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

        osc.connect(gain);
        gain.connect(this.musicGain!);
        osc.start(now);
        osc.stop(now + 4.6);
      });

      // Occasional celesta sparkle note
      if (Math.random() > 0.35) {
        const note = chord[Math.floor(Math.random() * chord.length)] * 2;
        const sparkle = ctx.createOscillator();
        const sGain = ctx.createGain();
        sparkle.type = 'sine';
        sparkle.frequency.setValueAtTime(note, now + 0.6);
        sGain.gain.setValueAtTime(0.0001, now + 0.6);
        sGain.gain.linearRampToValueAtTime(0.035, now + 0.65);
        sGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
        sparkle.connect(sGain);
        sGain.connect(this.musicGain!);
        sparkle.start(now + 0.6);
        sparkle.stop(now + 2.2);
      }
    };

    triggerPad();
    this.ambienceTimer = window.setInterval(triggerPad, 3800);
  }

  public playFootstep(sprint = false): void {
    const nowMs = performance.now();
    const interval = sprint ? 260 : 400;
    if (nowMs - this.stepCooldown < interval) return;
    this.stepCooldown = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = 95 + Math.random() * 25;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSpellCast(spellId: string): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const baseFreq = spellId === 'lumis' ? 520 : spellId === 'kinetis' ? 360 : 440;
    const osc = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    shimmer.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.28);

    shimmer.frequency.setValueAtTime(baseFreq * 1.5, now);
    shimmer.frequency.exponentialRampToValueAtTime(baseFreq * 0.85, now + 0.35);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    shimmer.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    shimmer.start(now);
    osc.stop(now + 0.45);
    shimmer.stop(now + 0.45);
  }

  public playChime(pitchMultiplier = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(f * pitchMultiplier, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playDoorUnlock(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const rumble = ctx.createOscillator();
    const rGain = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(75, now);
    rumble.frequency.linearRampToValueAtTime(110, now + 1.1);
    rGain.gain.setValueAtTime(0.001, now);
    rGain.gain.linearRampToValueAtTime(0.12, now + 0.2);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);

    rumble.connect(filter);
    filter.connect(rGain);
    rGain.connect(this.sfxGain);
    rumble.start(now);
    rumble.stop(now + 1.45);

    this.playChime(1.25);
  }

  public playUIClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }
}

export const audioEngine = new AudioEngine();
