import {
  getSystemAudioEnabled,
  subscribeSystemAudio,
  subscribeSystemLifecycle,
} from './ytPlayables';

type ClipName = 'clear' | 'wrong' | 'win';

const CLIP_URLS: Record<ClipName, string> = {
  clear: './audio/clear.wav',
  wrong: './audio/wrong.wav',
  win: './audio/win.wav',
};

class WebFeedbackService {
  private ctx: AudioContext | null = null;
  private buffers = new Map<ClipName, AudioBuffer>();
  private loadingPromise: Promise<void> | null = null;
  private systemAudioEnabled = getSystemAudioEnabled();
  private paused = false;
  private lifecycleAttached = false;

  preload(): void {
    if (!this.lifecycleAttached) {
      this.lifecycleAttached = true;
      subscribeSystemAudio(enabled => {
        this.systemAudioEnabled = enabled;
        if (!enabled) {
          this.ctx?.suspend().catch(() => {});
        } else if (!this.paused) {
          this.ctx?.resume().catch(() => {});
        }
      });
      subscribeSystemLifecycle(
        () => {
          this.paused = true;
          this.ctx?.suspend().catch(() => {});
        },
        () => {
          this.paused = false;
          if (this.systemAudioEnabled) {
            this.ctx?.resume().catch(() => {});
          }
        },
      );
    }

    if (this.loadingPromise) {
      return;
    }

    this.loadingPromise = this.loadAllBuffers();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private async loadAllBuffers(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    await Promise.all(
      (Object.keys(CLIP_URLS) as ClipName[]).map(async key => {
        try {
          const resp = await fetch(CLIP_URLS[key]);
          if (!resp.ok) {
            return;
          }
          const arr = await resp.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arr);
          this.buffers.set(key, decoded);
        } catch {
          // Audio is optional; ignore decode/fetch failures.
        }
      }),
    );
  }

  private playClip(name: ClipName, pitch = 1): void {
    if (!this.systemAudioEnabled || this.paused) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const buffer = this.buffers.get(name);
    if (!buffer) {
      this.preload();
      return;
    }
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = pitch;
      gain.gain.value = 0.75;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore playback errors.
    }
  }

  private vibrate(pattern: number | number[], enabled: boolean): void {
    if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) {
      return;
    }
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported browsers.
    }
  }

  playClear(combo: number, soundEnabled: boolean, hapticsEnabled: boolean): void {
    if (soundEnabled) {
      const pitch = Math.min(1.48, 1 + Math.max(0, combo - 1) * 0.06);
      this.playClip('clear', pitch);
    }
    this.vibrate(10, hapticsEnabled);
  }

  playWrong(soundEnabled: boolean, hapticsEnabled: boolean): void {
    if (soundEnabled) {
      this.playClip('wrong', 1);
    }
    this.vibrate([25, 35, 25], hapticsEnabled);
  }

  playWin(soundEnabled: boolean, hapticsEnabled: boolean): void {
    if (soundEnabled) {
      this.playClip('win', 1);
    }
    this.vibrate([15, 30, 35], hapticsEnabled);
  }
}

export const feedback = new WebFeedbackService();
