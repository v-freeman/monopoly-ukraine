import { useEffect, useRef } from 'react';
import {
  computeNextBotAction,
  GameAction,
  GameState,
  getActiveActorId,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { canControlPlayer, useGameStore } from '../store/useGameStore';

function computeTimeoutAction(state: GameState, actorId: string): GameAction | null {
  switch (state.phase) {
    case 'TURN_ORDER_ROLL':
      if (state.turnOrder?.isFinalized) {
        return { type: 'START_FIRST_TURN', playerId: actorId };
      }
      return { type: 'ROLL_TURN_ORDER', playerId: actorId };
    case 'JAIL_DECISION':
    case 'ROLL_DICE':
      return { type: 'ROLL_DICE', playerId: actorId };
    case 'BUY_DECISION':
      return { type: 'DECLINE_PROPERTY', playerId: actorId };
    case 'AUCTION':
      return { type: 'AUCTION_PASS', playerId: actorId };
    case 'TRADE_OFFER':
      return { type: 'REJECT_TRADE', playerId: actorId };
    case 'MANAGEMENT':
      return { type: 'END_TURN', playerId: actorId };
    case 'DEBT_RESOLUTION': {
      // Reuse bot logic to safely liquidate or declare bankruptcy on timeout
      const tempState: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === actorId ? { ...p, isBot: true } : p
        ),
      };
      return computeNextBotAction(tempState, UKRAINE_BOARD);
    }
    default:
      return null;
  }
}

export function useTurnTimer(): void {
  const game = useGameStore((s) => s.game);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const onlineLobby = useGameStore((s) => s.onlineLobby);
  const movingToken = useGameStore((s) => s.movingToken);
  const dispatch = useGameStore((s) => s.dispatch);
  const toggleHostBotTakeover = useGameStore((s) => s.toggleHostBotTakeover);
  const setTurnSecondsLeft = useGameStore((s) => s.setTurnSecondsLeft);

  const deadlineRef = useRef<number | null>(null);
  const firedForKeyRef = useRef<string | null>(null);

  const limitSeconds = game?.settings.turnTimerSeconds ?? 0;
  const actorId = game ? getActiveActorId(game) : null;
  const actor = game?.players.find((p) => p.id === actorId) ?? null;

  // Shorter limit for fast auction bidding (half of turn timer, min 20s)
  const effectiveLimit =
    limitSeconds > 0
      ? game?.phase === 'AUCTION'
        ? Math.max(20, Math.round(limitSeconds * 0.5))
        : limitSeconds
      : 0;

  const timerKey =
    game && effectiveLimit > 0 && game.phase !== 'GAME_OVER' && actor && !actor.isBot
      ? `${game.turnNumber}:${game.phase}:${actor.id}:${game.activeAuction?.currentBid ?? ''}:${game.activeTrade?.id ?? ''}:${game.turnOrder?.round ?? ''}`
      : null;

  useEffect(() => {
    if (!timerKey || !game || !actor || movingToken) {
      deadlineRef.current = null;
      setTurnSecondsLeft(null);
      return;
    }

    deadlineRef.current = Date.now() + effectiveLimit * 1000;
    firedForKeyRef.current = null;
    setTurnSecondsLeft(effectiveLimit);

    const interval = window.setInterval(() => {
      const deadline = deadlineRef.current;
      if (!deadline) return;
      const remainingMs = deadline - Date.now();
      const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
      setTurnSecondsLeft(remainingSec);

      if (remainingMs <= 0 && firedForKeyRef.current !== timerKey) {
        const latestGame = useGameStore.getState().game;
        if (!latestGame || latestGame.phase === 'GAME_OVER') return;
        const latestActorId = getActiveActorId(latestGame);
        const latestActor = latestGame.players.find(
          (p) => p.id === latestActorId
        );
        if (!latestActor || latestActor.isBot) return;

        if (canControlPlayer(latestGame, myPlayerId, latestActor)) {
          firedForKeyRef.current = timerKey;
          const autoAction = computeTimeoutAction(latestGame, latestActor.id);
          if (autoAction) {
            dispatch(autoAction);
          }
        } else if (
          remainingMs <= -3000 &&
          latestGame.mode === 'ONLINE' &&
          myPlayerId &&
          onlineLobby?.hostPlayerId === myPlayerId
        ) {
          // Host auto-enables bot takeover after 3s grace if remote player is AFK
          firedForKeyRef.current = timerKey;
          toggleHostBotTakeover(latestActor.id);
        }
      }
    }, 500);

    return () => {
      window.clearInterval(interval);
    };
  }, [
    timerKey,
    effectiveLimit,
    Boolean(movingToken),
    myPlayerId,
    onlineLobby?.hostPlayerId,
    dispatch,
    toggleHostBotTakeover,
    setTurnSecondsLeft,
  ]);
}
