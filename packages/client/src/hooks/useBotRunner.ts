import { useEffect } from 'react';
import {
  computeNextBotAction,
  getActiveActorId,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { useGameStore } from '../store/useGameStore';

export function useBotRunner(): void {
  const game = useGameStore((s) => s.game);
  const movingToken = useGameStore((s) => s.movingToken);
  const botSpeedMs = useGameStore((s) => s.botSpeedMs);
  const dispatch = useGameStore((s) => s.dispatch);

  useEffect(() => {
    if (
      !game ||
      game.mode === 'ONLINE' ||
      game.phase === 'GAME_OVER' ||
      movingToken
    ) {
      return;
    }

    const actorId = getActiveActorId(game);
    if (!actorId) return;

    const actor = game.players.find((p) => p.id === actorId);
    if (!actor || !actor.isBot || actor.isBankrupt) return;

    const delay =
      game.phase === 'AUCTION'
        ? Math.max(260, Math.floor(botSpeedMs * 0.6))
        : botSpeedMs;

    const timer = window.setTimeout(() => {
      const state = useGameStore.getState();
      if (!state.game || state.movingToken) return;
      const action = computeNextBotAction(state.game, UKRAINE_BOARD);
      if (action) {
        dispatch(action);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [game, movingToken, botSpeedMs, dispatch]);
}
