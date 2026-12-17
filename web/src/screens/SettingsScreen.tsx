import {colors} from '@theme/colors';
import {HapticIcon, SoundIcon} from '../components/icons/Icons';
import {AppText, Card} from '../components/ui';
import {useAppActions, useAppState} from '../context/AppContext';

const Toggle = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    style={{
      width: 50,
      height: 30,
      borderRadius: 15,
      backgroundColor: checked ? colors.accent : colors.border,
      padding: 3,
      display: 'flex',
      alignItems: 'center',
      justifyContent: checked ? 'flex-end' : 'flex-start',
      transition: 'background-color 150ms ease',
      flexShrink: 0,
    }}>
    <span
      style={{
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: colors.text,
        display: 'block',
      }}
    />
  </button>
);

const SettingsScreen = () => {
  const {state} = useAppState();
  const {setSoundEnabled, setHapticsEnabled} = useAppActions();

  return (
    <div className="scroll-area" style={{padding: '16px 20px 28px'}}>
      <AppText variant="h1" color={colors.text} style={{marginBottom: 4}}>
        Settings
      </AppText>
      <br />
      <AppText
        variant="body"
        color={colors.textMuted}
        style={{marginBottom: 20}}>
        Audio and vibration preferences
      </AppText>

      <Card style={{display: 'flex', flexDirection: 'column', gap: 16}}>
        <div
          style={{
            minHeight: 48,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}>
            <SoundIcon size={22} color={colors.text} />
            <div style={{flex: 1, display: 'flex', flexDirection: 'column'}}>
              <AppText variant="bodyBold" color={colors.text}>
                Sound effects
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Arrow clear, combo pitch, and win chimes
              </AppText>
            </div>
          </div>
          <Toggle
            checked={state.settings.soundEnabled}
            onChange={setSoundEnabled}
            label="Sound effects"
          />
        </div>

        <div
          style={{
            height: 1,
            backgroundColor: colors.border,
            opacity: 0.45,
          }}
        />

        <div
          style={{
            minHeight: 48,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}>
            <HapticIcon size={22} color={colors.text} />
            <div style={{flex: 1, display: 'flex', flexDirection: 'column'}}>
              <AppText variant="bodyBold" color={colors.text}>
                Haptic feedback
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                Tactile vibration on supported mobile browsers
              </AppText>
            </div>
          </div>
          <Toggle
            checked={state.settings.hapticsEnabled}
            onChange={setHapticsEnabled}
            label="Haptic feedback"
          />
        </div>
      </Card>

      <div style={{textAlign: 'center', marginTop: 28}}>
        <AppText variant="caption" color={colors.lockedText}>
          Vectra · v1.0.7 · YouTube Playables
        </AppText>
      </div>
    </div>
  );
};

export default SettingsScreen;
