import React, {useEffect, useState} from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  iapService,
  type IapCatalog,
  type RemoveAdsPlan,
} from '../../services/iapService';
import {colors, radii} from '../../theme';
import {CheckIcon, ShieldIcon} from '../icons/Icons';
import {AppText, PillButton} from '../ui';

type Props = {
  visible: boolean;
  onClose: () => void;
  onPurchased: (plan: RemoveAdsPlan) => void;
  onRestoreDone: (restored: boolean) => void;
  onError: (message: string) => void;
};

/**
 * Two-tier Remove Ads paywall sheet (Monthly ₹100/mo subscription + Lifetime ₹500
 * non-consumable) that launches Google Play's native billing bottom sheet.
 */
const RemoveAdsSheet = ({
  visible,
  onClose,
  onPurchased,
  onRestoreDone,
  onError,
}: Props) => {
  const [selectedPlan, setSelectedPlan] = useState<RemoveAdsPlan>('lifetime');
  const [catalog, setCatalog] = useState<IapCatalog>(() =>
    iapService.getCachedCatalog(),
  );
  const [busy, setBusy] = useState(false);

  const backdropOpacity = useSharedValue(0);
  const translateY = useSharedValue(420);

  useEffect(() => {
    if (visible) {
      setBusy(false);
      backdropOpacity.value = withTiming(1, {duration: 220});
      translateY.value = withSpring(0, {damping: 18, stiffness: 180});
      iapService
        .loadCatalog()
        .then(setCatalog)
        .catch(() => {});
    } else {
      backdropOpacity.value = withTiming(0, {duration: 180});
      translateY.value = withTiming(420, {
        duration: 180,
        easing: Easing.in(Easing.cubic),
      });
    }
  }, [backdropOpacity, translateY, visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{translateY: translateY.value}],
  }));

  if (!visible) {
    return null;
  }

  const isLifetime = selectedPlan === 'lifetime';
  const ctaPrice = isLifetime
    ? catalog.lifetimePrice
    : `${catalog.monthlyPrice}/mo`;

  const handleContinue = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    await iapService.purchasePlan(selectedPlan, outcome => {
      setBusy(false);
      if (outcome.status === 'success') {
        onClose();
        onPurchased(outcome.plan);
      } else if (outcome.status === 'error') {
        onError(outcome.message);
      }
    });
  };

  const handleRestore = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    const res = await iapService.syncEntitlements();
    setBusy(false);
    if (!res.verifiedWithStore) {
      onError('Could not connect to Google Play to check past purchases.');
      return;
    }
    onClose();
    onRestoreDone(res.removeAds);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View style={[styles.sheet, sheetStyle]}>
          <SafeAreaView edges={['bottom']} style={styles.sheetInner}>
            <View style={styles.badgeCircle}>
              <ShieldIcon size={30} color={colors.accent} />
            </View>

            <AppText variant="h1" color={colors.text} style={styles.title}>
              Go Ad-Free
            </AppText>
            <AppText
              variant="body"
              color={colors.textMuted}
              style={styles.subtitle}>
              Removes banner & between-level ads. Optional rewarded ads stay
              available for lives and hints.
            </AppText>

            <View style={styles.plans}>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={busy}
                onPress={() => setSelectedPlan('lifetime')}
                style={[
                  styles.planCard,
                  isLifetime ? styles.planCardActive : styles.planCardIdle,
                ]}>
                <View style={styles.planLeft}>
                  <View style={styles.planTitleRow}>
                    <AppText variant="h3" color={colors.text}>
                      Lifetime
                    </AppText>
                    <View style={styles.bestBadge}>
                      <AppText variant="captionBold" color={colors.accentText}>
                        BEST VALUE
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color={colors.textMuted}>
                    Pay once, ad-free forever
                  </AppText>
                </View>

                <View style={styles.planRight}>
                  <AppText variant="h2" color={colors.accent}>
                    {catalog.lifetimePrice}
                  </AppText>
                  <View
                    style={[
                      styles.radio,
                      isLifetime ? styles.radioActive : styles.radioIdle,
                    ]}>
                    {isLifetime ? (
                      <CheckIcon size={13} color={colors.accentText} />
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={busy}
                onPress={() => setSelectedPlan('monthly')}
                style={[
                  styles.planCard,
                  !isLifetime ? styles.planCardActive : styles.planCardIdle,
                ]}>
                <View style={styles.planLeft}>
                  <AppText variant="h3" color={colors.text}>
                    Monthly
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    Auto-renews monthly · Cancel anytime
                  </AppText>
                </View>

                <View style={styles.planRight}>
                  <AppText variant="h2" color={colors.text}>
                    {catalog.monthlyPrice}
                    <AppText variant="caption" color={colors.textMuted}>
                      /mo
                    </AppText>
                  </AppText>
                  <View
                    style={[
                      styles.radio,
                      !isLifetime ? styles.radioActive : styles.radioIdle,
                    ]}>
                    {!isLifetime ? (
                      <CheckIcon size={13} color={colors.accentText} />
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.actions}>
              <PillButton
                label={busy ? 'Opening Google Play…' : `Continue · ${ctaPrice}`}
                variant="accent"
                height={58}
                disabled={busy}
                onPress={handleContinue}
              />

              <View style={styles.footerRow}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  disabled={busy}
                  onPress={handleRestore}
                  style={styles.linkTouch}>
                  <AppText variant="captionBold" color={colors.primaryLight}>
                    Restore purchases
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}
                  disabled={busy}
                  onPress={onClose}
                  style={styles.linkTouch}>
                  <AppText variant="captionBold" color={colors.textMuted}>
                    Not now
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.cardLg,
    borderTopRightRadius: radii.cardLg,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetInner: {
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 18,
    alignItems: 'center',
  },
  badgeCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.surfaceDeep,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 20,
  },
  plans: {
    width: '100%',
    gap: 12,
    marginBottom: 20,
  },
  planCard: {
    width: '100%',
    minHeight: 78,
    backgroundColor: colors.surfaceDeep,
    borderRadius: radii.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  planCardActive: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  planCardIdle: {
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  planLeft: {
    flex: 1,
    gap: 4,
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bestBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill(18),
  },
  planRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    backgroundColor: colors.accent,
  },
  radioIdle: {
    borderWidth: 2,
    borderColor: colors.border,
  },
  actions: {
    width: '100%',
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  linkTouch: {
    minHeight: 48,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default RemoveAdsSheet;
