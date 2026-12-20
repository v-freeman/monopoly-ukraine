import { useEffect, useRef } from 'react';
import { getActiveActorId, TurnPhase } from '@monopoly/shared';
import { useGameStore } from '../store/useGameStore';
import { soundFX } from '../utils/sound';

const DEFAULT_TITLE = 'Монополія: Міста України';

function getUrgentTitleForPhase(phase: TurnPhase): string {
  switch (phase) {
    case 'AUCTION':
      return '🔨 Твоя ставка! — Монополія';
    case 'TRADE_OFFER':
      return '🤝 Пропозиція обміну! — Монополія';
    case 'DEBT_RESOLUTION':
      return '⚠️ Погасити борг! — Монополія';
    case 'TURN_ORDER_ROLL':
      return '🎲 Жеребкування! — Монополія';
    default:
      return '🔔 Твій хід! — Монополія';
  }
}

export function useTurnNotification(): void {
  const game = useGameStore((s) => s.game);
  const myPlayerId = useGameStore((s) => s.myPlayerId);

  const prevKeyRef = useRef<string | null>(null);

  const actorId = game ? getActiveActorId(game) : null;
  const isMyOnlineAction = Boolean(
    game &&
      game.mode === 'ONLINE' &&
      myPlayerId &&
      game.phase !== 'GAME_OVER' &&
      actorId === myPlayerId
  );

  // 1. Play chime when it newly becomes my turn / urgent prompt in online mode
  useEffect(() => {
    if (!game || !isMyOnlineAction) {
      prevKeyRef.current = null;
      return;
    }

    const actionKey = `${game.turnNumber}:${game.phase}:${game.activeAuction?.currentBid ?? ''}:${game.activeTrade?.id ?? ''}`;
    if (prevKeyRef.current !== actionKey) {
      const wasNull = prevKeyRef.current === null;
      const isUrgentSwitch =
        game.phase === 'AUCTION' ||
        game.phase === 'TRADE_OFFER' ||
        game.phase === 'DEBT_RESOLUTION';
      if (wasNull || isUrgentSwitch) {
        soundFX.playTurnNotify();
      }
      prevKeyRef.current = actionKey;
    }
  }, [
    game?.turnNumber,
    game?.phase,
    game?.activeAuction?.currentBid,
    game?.activeTrade?.id,
    isMyOnlineAction,
  ]);

  // 2. Flash browser tab title while waiting for my online action
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (!game || !isMyOnlineAction) {
      document.title = DEFAULT_TITLE;
      return;
    }

    const alertTitle = getUrgentTitleForPhase(game.phase);
    let showAlert = true;

    const updateTitle = () => {
      if (document.hidden) {
        document.title = showAlert ? alertTitle : DEFAULT_TITLE;
        showAlert = !showAlert;
      } else {
        document.title = alertTitle;
      }
    };

    updateTitle();
    const interval = window.setInterval(updateTitle, 1100);

    const onVisibility = () => {
      if (!document.hidden) {
        document.title = alertTitle;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      document.title = DEFAULT_TITLE;
    };
  }, [game?.phase, isMyOnlineAction]);
}
