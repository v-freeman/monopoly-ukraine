import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function useMatchTimer(): number | null {
  const game = useGameStore((s) => s.game);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const onlineLobby = useGameStore((s) => s.onlineLobby);
  const dispatch = useGameStore((s) => s.dispatch);

  const limitMinutes = game?.settings.gameTimeLimitMinutes ?? 0;
  const startedAt = game?.startedAt ?? null;
  const isOver = game?.phase === 'GAME_OVER';

  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!game || limitMinutes <= 0 || !startedAt || isOver) {
      setSecondsLeft(null);
      return;
    }

    const totalMs = limitMinutes * 60 * 1000;
    let triggered = false;

    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((startedAt + totalMs - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);

      if (remaining === 0 && !triggered) {
        triggered = true;
        const canTrigger =
          game.mode === 'LOCAL' ||
          Boolean(myPlayerId && onlineLobby?.hostPlayerId === myPlayerId);
        if (canTrigger) {
          const actorId = myPlayerId ?? game.players[0]?.id ?? 'p-1';
          dispatch({ type: 'END_BY_TIME_LIMIT', playerId: actorId });
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [
    game?.roomId,
    game?.mode,
    limitMinutes,
    startedAt,
    isOver,
    myPlayerId,
    onlineLobby?.hostPlayerId,
    dispatch,
  ]);

  return secondsLeft;
}
