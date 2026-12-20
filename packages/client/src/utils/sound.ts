const VOLUME_STORAGE_KEY = 'monopoly_ua_sound_volume_v1';

function loadVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) return 0.75;
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0 && num <= 1) return num;
    return 0.75;
  } catch {
    return 0.75;
  }
}

class SoundFX {
  private ctx: AudioContext | null = null;
  public enabled = true;
  private _volume = loadVolume();

  get volume(): number {
    return this._volume;
  }

  setVolume(val: number): void {
    this._volume = Math.max(0, Math.min(1, val));
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(this._volume));
    } catch {
      // ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || this._volume <= 0.001 || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    gainVal = 0.08
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const scaledGain = Math.max(0.001, gainVal * this._volume);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(scaledGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playDice(): void {
    this.tone(210, 0.04, 'triangle', 0, 0.08);
    this.tone(295, 0.04, 'triangle', 0.045, 0.08);
    this.tone(240, 0.04, 'triangle', 0.09, 0.07);
    this.tone(360, 0.05, 'triangle', 0.14, 0.09);
    this.tone(440, 0.06, 'sine', 0.19, 0.07);
  }

  playStep(): void {
    this.tone(310, 0.035, 'triangle', 0, 0.05);
    this.tone(480, 0.025, 'sine', 0.012, 0.035);
  }

  playCardFlip(): void {
    this.tone(340, 0.06, 'sine', 0, 0.05);
    this.tone(520, 0.08, 'triangle', 0.05, 0.07);
    this.tone(680, 0.1, 'sine', 0.1, 0.06);
  }

  playBuy(): void {
    this.tone(523.25, 0.12, 'sine', 0, 0.09);
    this.tone(659.25, 0.12, 'sine', 0.08, 0.09);
    this.tone(783.99, 0.2, 'sine', 0.16, 0.11);
  }

  playMonopoly(): void {
    this.tone(523.25, 0.12, 'triangle', 0, 0.11);
    this.tone(659.25, 0.12, 'triangle', 0.09, 0.11);
    this.tone(783.99, 0.14, 'triangle', 0.18, 0.12);
    this.tone(1046.5, 0.32, 'sine', 0.28, 0.13);
  }

  playEvent(): void {
    this.tone(440, 0.12, 'sine', 0, 0.08);
    this.tone(554.37, 0.12, 'sine', 0.1, 0.09);
    this.tone(659.25, 0.22, 'triangle', 0.2, 0.1);
  }

  playMoney(): void {
    this.tone(880, 0.08, 'sine', 0, 0.08);
    this.tone(1174.66, 0.16, 'sine', 0.06, 0.09);
    this.tone(1567.98, 0.14, 'sine', 0.12, 0.06);
  }

  playAuction(): void {
    this.tone(380, 0.05, 'square', 0, 0.045);
    this.tone(520, 0.07, 'triangle', 0.06, 0.06);
  }

  playAlert(): void {
    this.tone(220, 0.18, 'sawtooth', 0, 0.06);
    this.tone(185, 0.25, 'sawtooth', 0.15, 0.06);
  }

  playWin(): void {
    this.tone(523.25, 0.15, 'triangle', 0, 0.11);
    this.tone(659.25, 0.15, 'triangle', 0.13, 0.11);
    this.tone(783.99, 0.15, 'triangle', 0.26, 0.11);
    this.tone(1046.5, 0.42, 'triangle', 0.39, 0.13);
  }

  playTurnNotify(): void {
    this.tone(587.33, 0.11, 'sine', 0, 0.09);
    this.tone(880, 0.22, 'sine', 0.1, 0.1);
  }
}

export const soundFX = new SoundFX();
