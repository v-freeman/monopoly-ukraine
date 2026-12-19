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
  const onlineTransport = useGameStore((s) => s.onlineTransport);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const phpBotDriverId = useGameStore((s) => s.phpBotDriverId);
  const dispatch = useGameStore((s) => s.dispatch);

  useEffect(() => {
    if (!game || game.phase === 'GAME_OVER' || movingToken) return;

    // In Socket.io mode, the Node.js server runs bots centrally.
    // In PHP shared-hosting mode, the designated online player (Host) drives bots.
    if (game.mode === 'ONLINE') {
      const shouldDriveBotsInPhp =
        onlineTransport === 'php' &&
        Boolean(myPlayerId && myPlayerId === phpBotDriverId);
      if (!shouldDriveBotsInPhp) {
        return;
      }
    }

    const actorId = getActiveActorId(game);
    if (!actorId) return;

    const actor = game.players.find((p) => p.id === actorId);
    if (!actor || !actor.isBot || actor.isBankrupt) return;

    const delay =
      game.phase === 'TURN_ORDER_ROLL' && game.turnOrder?.isFinalized
        ? 1800
        : game.phase === 'AUCTION'
          ? Math.max(380, Math.floor(botSpeedMs * 0.65))
          : Math.max(botSpeedMs, game.mode === 'ONLINE' ? 750 : botSpeedMs);

    const timer = window.setTimeout(() => {
      const state = useGameStore.getState();
      if (!state.game || state.movingToken) return;
      const action = computeNextBotAction(state.game, UKRAINE_BOARD);
      if (action) {
        dispatch(action);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    game,
    movingToken,
    botSpeedMs,
    onlineTransport,
    myPlayerId,
    phpBotDriverId,
    dispatch,
  ]);
}
