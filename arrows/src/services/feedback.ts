import {Platform} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import Sound from 'react-native-sound';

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
      Sound.setCategory('Ambient', true);
      this.clearSound = new Sound('clear.wav', Sound.MAIN_BUNDLE, () => {});
      this.wrongSound = new Sound('wrong.wav', Sound.MAIN_BUNDLE, () => {});
      this.winSound = new Sound('win.wav', Sound.MAIN_BUNDLE, () => {});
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

  playClear(combo: number, soundEnabled: boolean, hapticsEnabled: boolean) {
    if (soundEnabled) {
      const pitch = Math.min(1.48, 1 + Math.max(0, combo - 1) * 0.06);
      this.playClip(this.clearSound, pitch);
    }
    if (hapticsEnabled) {
      try {
        ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
      } catch {
        // Ignore on unsupported devices.
      }
    }
  }

  playWrong(soundEnabled: boolean, hapticsEnabled: boolean) {
    if (soundEnabled) {
      this.playClip(this.wrongSound, 1);
    }
    if (hapticsEnabled) {
      try {
        ReactNativeHapticFeedback.trigger('notificationError', HAPTIC_OPTIONS);
      } catch {
        // Ignore on unsupported devices.
      }
    }
  }

  playWin(soundEnabled: boolean, hapticsEnabled: boolean) {
    if (soundEnabled) {
      this.playClip(this.winSound, 1);
    }
    if (hapticsEnabled) {
      try {
        ReactNativeHapticFeedback.trigger(
          'notificationSuccess',
          HAPTIC_OPTIONS,
        );
      } catch {
        // Ignore on unsupported devices.
      }
    }
  }
}

export const feedback = new FeedbackService();
