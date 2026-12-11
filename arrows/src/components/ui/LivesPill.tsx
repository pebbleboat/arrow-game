import React, {memo, useEffect, useState} from 'react';
import {StyleSheet, TouchableOpacity} from 'react-native';
import {LIVES_CONFIG} from '../../config/game';
import {useAppActions} from '../../context/AppContext';
import {formatLifeCountdown, msUntilNextLife} from '../../services/lives';
import {colors, radii} from '../../theme';
import {HeartIcon} from '../icons/Icons';
import {AppText} from './AppText';

type Props = {
  lives: number;
  livesUpdatedAt: number | null;
  onPress?: () => void;
};

/** Compact live-updating header pill displaying global lives and next refill countdown. */
export const LivesPill = memo(({lives, livesUpdatedAt, onPress}: Props) => {
  const {refreshLives} = useAppActions();
  const isFull = lives >= LIVES_CONFIG.maxLives;
  const [msLeft, setMsLeft] = useState(() =>
    isFull ? 0 : msUntilNextLife({lives, livesUpdatedAt}, Date.now()),
  );

  useEffect(() => {
    if (isFull) {
      setMsLeft(0);
      return;
    }
    const update = () => {
      const remaining = msUntilNextLife({lives, livesUpdatedAt}, Date.now());
      setMsLeft(remaining);
      if (remaining === 0) {
        refreshLives();
      }
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [isFull, lives, livesUpdatedAt, refreshLives]);

  const label = isFull
    ? `${lives}/${LIVES_CONFIG.maxLives}`
    : `${lives}/${LIVES_CONFIG.maxLives} · ${formatLifeCountdown(msLeft)}`;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={!onPress}
      onPress={onPress}
      accessibilityLabel={`Lives ${lives} of ${LIVES_CONFIG.maxLives}`}
      style={styles.pill}>
      <HeartIcon size={16} color={colors.danger} filled />
      <AppText variant="captionBold" color={colors.text}>
        {label}
      </AppText>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: 11,
    paddingVertical: 8,
    minHeight: 40,
    borderRadius: radii.pill(40),
  },
});
