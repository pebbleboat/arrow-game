import {LIVES_CONFIG} from '../config/game';

export type LivesState = {
  lives: number;
  livesUpdatedAt: number | null;
};

/** Clamp lives count within [0, maxLives]. */
function clampLives(value: number): number {
  if (!Number.isFinite(value)) {
    return LIVES_CONFIG.maxLives;
  }
  return Math.max(0, Math.min(LIVES_CONFIG.maxLives, Math.floor(value)));
}

/**
 * Resolve offline and active-session life regeneration using a saved timestamp
 * anchor so partial progress toward the next life is preserved cleanly.
 */
export function resolveLivesAt(state: LivesState, nowMs: number): LivesState {
  const safeLives = clampLives(state.lives);

  if (safeLives >= LIVES_CONFIG.maxLives) {
    if (state.lives === LIVES_CONFIG.maxLives && state.livesUpdatedAt === null) {
      return state;
    }
    return {
      lives: LIVES_CONFIG.maxLives,
      livesUpdatedAt: null,
    };
  }

  if (state.livesUpdatedAt === null || !Number.isFinite(state.livesUpdatedAt)) {
    return {
      lives: safeLives,
      livesUpdatedAt: nowMs,
    };
  }

  // Guard against clock jumping backwards.
  if (nowMs < state.livesUpdatedAt) {
    return {
      lives: safeLives,
      livesUpdatedAt: nowMs,
    };
  }

  const elapsed = nowMs - state.livesUpdatedAt;
  const gained = Math.floor(elapsed / LIVES_CONFIG.regenIntervalMs);

  if (gained <= 0) {
    if (safeLives === state.lives) {
      return state;
    }
    return {
      lives: safeLives,
      livesUpdatedAt: state.livesUpdatedAt,
    };
  }

  const nextLives = Math.min(LIVES_CONFIG.maxLives, safeLives + gained);
  if (nextLives >= LIVES_CONFIG.maxLives) {
    return {
      lives: LIVES_CONFIG.maxLives,
      livesUpdatedAt: null,
    };
  }

  return {
    lives: nextLives,
    livesUpdatedAt: state.livesUpdatedAt + gained * LIVES_CONFIG.regenIntervalMs,
  };
}

/** Deduct 1 global life after first catching up any elapsed regeneration. */
export function consumeGlobalLifeAt(
  state: LivesState,
  nowMs: number,
): LivesState {
  const resolved = resolveLivesAt(state, nowMs);
  if (resolved.lives <= 0) {
    return resolved;
  }
  const nextLives = resolved.lives - 1;
  return {
    lives: nextLives,
    livesUpdatedAt:
      resolved.lives === LIVES_CONFIG.maxLives
        ? nowMs
        : resolved.livesUpdatedAt ?? nowMs,
  };
}

/** Grant global lives (e.g. from rewarded ad), capped at maxLives. */
export function addGlobalLivesAt(
  state: LivesState,
  amount: number,
  nowMs: number,
): LivesState {
  const resolved = resolveLivesAt(state, nowMs);
  const safeAmount = Math.max(0, Math.floor(amount));
  const nextLives = Math.min(LIVES_CONFIG.maxLives, resolved.lives + safeAmount);
  if (nextLives >= LIVES_CONFIG.maxLives) {
    return {
      lives: LIVES_CONFIG.maxLives,
      livesUpdatedAt: null,
    };
  }
  return {
    lives: nextLives,
    livesUpdatedAt: resolved.livesUpdatedAt ?? nowMs,
  };
}

/** Refill global lives back to full capacity and stop the regen clock. */
export function refillGlobalLives(): LivesState {
  return {
    lives: LIVES_CONFIG.maxLives,
    livesUpdatedAt: null,
  };
}

/** Milliseconds remaining until the next single life regenerates (0 when full). */
export function msUntilNextLife(state: LivesState, nowMs: number): number {
  const resolved = resolveLivesAt(state, nowMs);
  if (resolved.lives >= LIVES_CONFIG.maxLives || resolved.livesUpdatedAt === null) {
    return 0;
  }
  const elapsed = Math.max(0, nowMs - resolved.livesUpdatedAt);
  return Math.max(0, LIVES_CONFIG.regenIntervalMs - elapsed);
}

/** Format milliseconds as MM:SS countdown. */
export function formatLifeCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
