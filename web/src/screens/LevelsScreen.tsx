import {useMemo, useState} from 'react';
import {CHAPTER_SIZE, ECONOMY, getChapterMeta, LIVES_CONFIG} from '@config/game';
import {colors} from '@theme/colors';
import OutOfLivesSheet from '../components/game/OutOfLivesSheet';
import {ChevronLeftIcon, StarIcon} from '../components/icons/Icons';
import {AppText, Card, LivesPill} from '../components/ui';
import {useAppState} from '../context/AppContext';
import type {NavActions} from '../navigation/types';

const LevelsScreen = ({nav}: {nav: NavActions}) => {
  const {state} = useAppState();
  const currentChapterIdx = Math.floor(
    (state.highestUnlockedLevel - 1) / CHAPTER_SIZE,
  );
  const [chapterIndex, setChapterIndex] = useState(currentChapterIdx);
  const [livesSheetLevel, setLivesSheetLevel] = useState<number | null>(null);
  const [showLivesSheet, setShowLivesSheet] = useState(false);

  const meta = getChapterMeta(chapterIndex);
  const maxChapterStars = CHAPTER_SIZE * 3;

  const levels = useMemo(
    () => Array.from({length: CHAPTER_SIZE}, (_, i) => meta.startLevel + i),
    [meta.startLevel],
  );

  const earnedStars = useMemo(
    () => levels.reduce((sum, lvl) => sum + (state.starsByLevel[lvl] ?? 0), 0),
    [levels, state.starsByLevel],
  );

  const progressPct = Math.min(1, earnedStars / maxChapterStars);

  return (
    <div style={{flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
      <div style={{padding: '14px 20px'}}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}>
          <button
            type="button"
            disabled={chapterIndex === 0}
            onClick={() => setChapterIndex(idx => Math.max(0, idx - 1))}
            aria-label="Previous chapter"
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.surface,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: chapterIndex === 0 ? 0.35 : 1,
            }}>
            <ChevronLeftIcon size={20} color={colors.text} />
          </button>

          <div style={{flex: 1, display: 'flex', flexDirection: 'column'}}>
            <AppText variant="h2" color={colors.text}>
              {meta.title}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {meta.name} · {earnedStars} of {maxChapterStars} stars
            </AppText>
          </div>

          <button
            type="button"
            onClick={() => setChapterIndex(idx => idx + 1)}
            aria-label="Next chapter"
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.surface,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <span style={{display: 'inline-flex', transform: 'rotate(180deg)'}}>
              <ChevronLeftIcon size={20} color={colors.text} />
            </span>
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginTop: 12,
          }}>
          <div
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              backgroundColor: colors.surface,
              overflow: 'hidden',
            }}>
            <div
              style={{
                height: 6,
                borderRadius: 3,
                backgroundColor: colors.accent,
                width: `${progressPct * 100}%`,
                transition: 'width 240ms ease',
              }}
            />
          </div>
          <LivesPill
            lives={state.lives}
            livesUpdatedAt={state.livesUpdatedAt}
            onPress={() => {
              if (state.lives < LIVES_CONFIG.maxLives) {
                setLivesSheetLevel(null);
                setShowLivesSheet(true);
              }
            }}
          />
        </div>
      </div>

      <div
        className="scroll-area"
        style={{padding: '6px 20px 24px'}}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: 12,
            justifyItems: 'center',
          }}>
          {levels.map(lvl => {
            const unlocked = lvl <= state.highestUnlockedLevel;
            const isCurrent = lvl === state.currentLevel;
            const stars = state.starsByLevel[lvl] ?? 0;
            const completed = stars > 0;

            return (
              <button
                key={lvl}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  if (state.lives <= 0) {
                    setLivesSheetLevel(lvl);
                    setShowLivesSheet(true);
                    return;
                  }
                  nav.navigateToGame({mode: 'level', levelId: lvl});
                }}
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 34,
                  backgroundColor: isCurrent
                    ? colors.primary
                    : unlocked
                      ? colors.surface
                      : colors.surfaceDeep,
                  border: isCurrent ? `3px solid ${colors.accent}` : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AppText
                  variant="h3"
                  color={unlocked ? colors.text : colors.lockedText}>
                  {lvl}
                </AppText>
                {completed ? (
                  <div style={{display: 'flex', gap: 2, marginTop: 2}}>
                    {[1, 2, 3].map(idx => (
                      <StarIcon
                        key={idx}
                        size={10}
                        color={stars >= idx ? colors.accent : colors.border}
                        filled={stars >= idx}
                      />
                    ))}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>

        <Card style={{marginTop: 20, padding: '16px 18px'}}>
          <AppText variant="bodyBold" color={colors.text}>
            Chapter {chapterIndex + 2} unlocks at level {meta.endLevel + 1}
          </AppText>
          <br />
          <AppText
            variant="caption"
            color={colors.textMuted}
            style={{marginTop: 4}}>
            Reward: {ECONOMY.chapterUnlockRewardCoins} coins on chapter clear
          </AppText>
        </Card>
      </div>

      <OutOfLivesSheet
        visible={showLivesSheet}
        mode="lives"
        onClose={() => {
          setShowLivesSheet(false);
          setLivesSheetLevel(null);
        }}
        onUnlocked={() => {
          const lvl = livesSheetLevel;
          setShowLivesSheet(false);
          setLivesSheetLevel(null);
          if (lvl !== null) {
            nav.navigateToGame({mode: 'level', levelId: lvl});
          }
        }}
      />
    </div>
  );
};

export default LevelsScreen;
