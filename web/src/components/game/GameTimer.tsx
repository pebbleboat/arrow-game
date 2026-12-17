import {memo, useEffect, useRef, useState} from 'react';
import {colors} from '@theme/colors';
import {AppText} from '../ui';

type Props = {
  running: boolean;
  resetKey: string | number;
};

export function formatTimeMMSS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

const GameTimer = memo(({running, resetKey}: Props) => {
  const accumulatedRef = useRef(0);
  const startedAtRef = useRef<number | null>(running ? Date.now() : null);
  const [displayMs, setDisplayMs] = useState(0);

  useEffect(() => {
    accumulatedRef.current = 0;
    startedAtRef.current = running ? Date.now() : null;
    setDisplayMs(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  useEffect(() => {
    if (running) {
      startedAtRef.current = Date.now();
      const id = setInterval(() => {
        const active =
          startedAtRef.current !== null ? Date.now() - startedAtRef.current : 0;
        setDisplayMs(accumulatedRef.current + active);
      }, 1000);
      return () => {
        if (startedAtRef.current !== null) {
          accumulatedRef.current += Date.now() - startedAtRef.current;
          startedAtRef.current = null;
        }
        clearInterval(id);
      };
    }

    if (startedAtRef.current !== null) {
      accumulatedRef.current += Date.now() - startedAtRef.current;
      startedAtRef.current = null;
      setDisplayMs(accumulatedRef.current);
    }
  }, [running]);

  return (
    <AppText variant="stat" color={colors.text}>
      {formatTimeMMSS(displayMs)}
    </AppText>
  );
});

export default GameTimer;
