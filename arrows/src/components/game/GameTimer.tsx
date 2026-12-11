import React, {memo, useEffect, useState} from 'react';
import {colors} from '../../theme';
import {AppText} from '../ui';

type Props = {
  running: boolean;
  startTimestamp: number;
};

export function formatTimeMMSS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * Isolated 1-second timer so ticking never triggers a re-render on GameScreen
 * or the puzzle Board.
 */
const GameTimer = memo(({running, startTimestamp}: Props) => {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    setElapsedMs(Date.now() - startTimestamp);
  }, [startTimestamp]);

  useEffect(() => {
    if (!running) {
      return;
    }
    const id = setInterval(() => {
      setElapsedMs(Date.now() - startTimestamp);
    }, 1000);
    return () => clearInterval(id);
  }, [running, startTimestamp]);

  return (
    <AppText variant="stat" color={colors.text}>
      {formatTimeMMSS(elapsedMs)}
    </AppText>
  );
});

export default GameTimer;
