import React, {forwardRef} from 'react';
import {
  Share as RNShare,
  StyleSheet,
  TurboModuleRegistry,
  View,
} from 'react-native';
import type RNShareLibType from 'react-native-share';
import ViewShot from 'react-native-view-shot';
import {colors, radii} from '../../theme';
import {ArrowLogoIcon, FlameIcon, StarIcon} from '../icons/Icons';
import {AppText} from '../ui';

type Props = {
  titleLabel: string;
  stars: 1 | 2 | 3;
  elapsedMs: number;
  streakDays: number;
};

export type ShareCardRef = React.ComponentRef<typeof ViewShot>;

export const ShareCard = forwardRef<ShareCardRef, Props>(
  ({titleLabel, stars, elapsedMs, streakDays}, ref) => {
    const timeText = `${(elapsedMs / 1000).toFixed(1)}s`;
    return (
      <View style={styles.hiddenHost} pointerEvents="none">
        <ViewShot
          ref={ref}
          options={{format: 'png', quality: 0.95, result: 'tmpfile'}}>
          <View collapsable={false} style={styles.card}>
            <View style={styles.brandRow}>
              <ArrowLogoIcon size={24} color={colors.accent} />
              <AppText variant="h2" color={colors.text}>
                Vectra
              </AppText>
            </View>

            <View style={styles.starsRow}>
              {[1, 2, 3].map(idx => (
                <StarIcon
                  key={idx}
                  size={36}
                  color={stars >= idx ? colors.accent : colors.border}
                  filled={stars >= idx}
                />
              ))}
            </View>

            <AppText variant="h3" color={colors.textMuted}>
              {titleLabel}
            </AppText>
            <AppText
              variant="statHero"
              color={colors.primaryLight}
              style={styles.time}>
              {timeText}
            </AppText>

            <View style={styles.streakPill}>
              <FlameIcon size={16} color={colors.accent} />
              <AppText variant="captionBold" color={colors.text}>
                {streakDays} day streak
              </AppText>
            </View>
          </View>
        </ViewShot>
      </View>
    );
  },
);

export async function shareScoreCard(
  viewShotRef: React.RefObject<ShareCardRef | null>,
  fallbackMessage: string,
) {
  try {
    if (TurboModuleRegistry.get('RNShare')) {
      const uri = await viewShotRef.current?.capture?.();
      if (uri) {
        const mod = require('react-native-share');
        const shareLib = (mod?.default ?? mod) as typeof RNShareLibType;
        const normalized = uri.startsWith('file://') ? uri : `file://${uri}`;
        await shareLib.open({
          url: normalized,
          type: 'image/png',
          message: fallbackMessage,
        });
        return;
      }
    }
  } catch {
    // User cancelled or file capture failed; fall back to text share only if needed.
  }

  try {
    await RNShare.share({message: fallbackMessage});
  } catch {
    // Ignore cancel.
  }
}

const styles = StyleSheet.create({
  hiddenHost: {
    position: 'absolute',
    left: -9999,
    top: -9999,
  },
  card: {
    width: 340,
    backgroundColor: colors.bg,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.border,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  time: {
    marginTop: 6,
    marginBottom: 16,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
});
