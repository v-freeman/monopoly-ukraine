class SoundFX {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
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
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playDice(): void {
    this.tone(240, 0.05, 'triangle', 0, 0.07);
    this.tone(330, 0.05, 'triangle', 0.06, 0.07);
    this.tone(420, 0.07, 'triangle', 0.12, 0.09);
  }

  playStep(): void {
    this.tone(310, 0.035, 'triangle', 0, 0.045);
    this.tone(480, 0.025, 'sine', 0.012, 0.03);
  }

  playBuy(): void {
    this.tone(523.25, 0.12, 'sine', 0, 0.08);
    this.tone(659.25, 0.12, 'sine', 0.08, 0.08);
    this.tone(783.99, 0.2, 'sine', 0.16, 0.1);
  }

  playMoney(): void {
    this.tone(880, 0.09, 'sine', 0, 0.07);
    this.tone(1174.66, 0.18, 'sine', 0.07, 0.08);
  }

  playAuction(): void {
    this.tone(440, 0.08, 'square', 0, 0.04);
  }

  playAlert(): void {
    this.tone(220, 0.18, 'sawtooth', 0, 0.06);
    this.tone(185, 0.25, 'sawtooth', 0.15, 0.06);
  }

  playWin(): void {
    this.tone(523.25, 0.15, 'triangle', 0, 0.1);
    this.tone(659.25, 0.15, 'triangle', 0.13, 0.1);
    this.tone(783.99, 0.15, 'triangle', 0.26, 0.1);
    this.tone(1046.5, 0.4, 'triangle', 0.39, 0.12);
  }

  playTurnNotify(): void {
    this.tone(587.33, 0.11, 'sine', 0, 0.08);
    this.tone(880, 0.22, 'sine', 0.1, 0.09);
  }
}

export const soundFX = new SoundFX();
