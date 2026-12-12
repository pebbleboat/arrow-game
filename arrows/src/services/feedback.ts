import {Platform, TurboModuleRegistry} from 'react-native';
import type Sound from 'react-native-sound';

type SoundConstructor = typeof Sound;
type HapticModule = typeof import('react-native-haptic-feedback').default;

function loadNativeModule<T>(turboName: string, loader: () => unknown): T | null {
  try {
    if (!TurboModuleRegistry.get(turboName)) {
      return null;
    }
    const mod = loader() as {default?: T} | T | null | undefined;
    return ((mod && typeof mod === 'object' && 'default' in mod ? mod.default : mod) as T) || null;
  } catch {
    return null;
  }
}

const HAPTIC_OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

class FeedbackService {
  private clearSound: Sound | null = null;
  private wrongSound: Sound | null = null;
  private winSound: Sound | null = null;
  private preloaded = false;

  preload() {
    if (this.preloaded) {
      return;
    }
    this.preloaded = true;
    try {
      const SoundMod = loadNativeModule<SoundConstructor>('RNSound', () =>
        require('react-native-sound'),
      );
      if (!SoundMod) {
        return;
      }
      SoundMod.setCategory('Ambient', true);
      this.clearSound = new SoundMod('clear.wav', SoundMod.MAIN_BUNDLE, () => {});
      this.wrongSound = new SoundMod('wrong.wav', SoundMod.MAIN_BUNDLE, () => {});
      this.winSound = new SoundMod('win.wav', SoundMod.MAIN_BUNDLE, () => {});
    } catch {
      // Audio is optional; ignore load failures.
    }
  }

  private playClip(clip: Sound | null, pitch = 1) {
    if (!clip || !clip.isLoaded()) {
      return;
    }
    try {
      clip.stop(() => {
        if (Platform.OS === 'android') {
          clip.setPitch(pitch);
        }
        clip.setVolume(0.75);
        clip.play();
      });
    } catch {
      // Ignore playback errors.
    }
  }

  private triggerHaptic(
    type: 'impactLight' | 'notificationError' | 'notificationSuccess',
    enabled: boolean,
  ) {
    if (!enabled) {
      return;
    }
    try {
      loadNativeModule<HapticModule>('RNHapticFeedback', () =>
        require('react-native-haptic-feedback'),
      )?.trigger(type, HAPTIC_OPTIONS);
    } catch {
      // Ignore on unsupported devices.
    }
  }

  playClear(combo: number, soundEnabled: boolean, hapticsEnabled: boolean) {
    if (soundEnabled) {
      const pitch = Math.min(1.48, 1 + Math.max(0, combo - 1) * 0.06);
      this.playClip(this.clearSound, pitch);
    }
    this.triggerHaptic('impactLight', hapticsEnabled);
  }

  playWrong(soundEnabled: boolean, hapticsEnabled: boolean) {
    if (soundEnabled) {
      this.playClip(this.wrongSound, 1);
    }
    this.triggerHaptic('notificationError', hapticsEnabled);
  }

  playWin(soundEnabled: boolean, hapticsEnabled: boolean) {
    if (soundEnabled) {
      this.playClip(this.winSound, 1);
    }
    this.triggerHaptic('notificationSuccess', hapticsEnabled);
  }
}

export const feedback = new FeedbackService();
