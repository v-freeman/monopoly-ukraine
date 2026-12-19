import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';

export function useOnlinePoller(): void {
  const onlineTransport = useGameStore((s) => s.onlineTransport);
  const lobbyCode = useGameStore((s) => s.onlineLobby?.roomCode ?? null);
  const onlineGameCode = useGameStore((s) =>
    s.game?.mode === 'ONLINE' ? s.game.roomId : null
  );
  const pollPhpRoomOnce = useGameStore((s) => s.pollPhpRoomOnce);

  const activeRoomCode = onlineGameCode || lobbyCode;

  useEffect(() => {
    if (onlineTransport !== 'php' || !activeRoomCode) return;

    let cancelled = false;
    let timerId: number | undefined;

    const loop = async () => {
      await pollPhpRoomOnce();
      if (!cancelled) {
        timerId = window.setTimeout(loop, 1000);
      }
    };

    timerId = window.setTimeout(loop, 900);

    return () => {
      cancelled = true;
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, [onlineTransport, activeRoomCode, pollPhpRoomOnce]);
}
