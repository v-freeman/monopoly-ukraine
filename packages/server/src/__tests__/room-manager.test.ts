import { describe, expect, it } from 'vitest';
import { RoomManager } from '../room-manager';

describe('Online RoomManager (@monopoly/server)', () => {
  it('creates room, joins guest, masks card decks, enforces auth, and reconnects session', () => {
    const rm = new RoomManager();

    // 1. Host creates room
    const created = rm.createRoom({
      socketId: 'sock-host',
      sessionToken: 'secret-host-token',
      name: 'Максим',
      color: '#EF4444',
      avatar: 'car',
    });
    const roomCode = created.lobby.roomCode;
    expect(roomCode).toHaveLength(4);
    expect(created.myPlayerId).toBe('p-1');

    // 2. Friend joins room
    const joined = rm.joinRoom({
      roomCode,
      socketId: 'sock-guest',
      sessionToken: 'secret-guest-token',
      name: 'Олена',
      color: '#3B82F6',
      avatar: 'plane',
    });
    expect(joined.ok).toBe(true);
    if (!joined.ok) return;
    expect(joined.data.myPlayerId).toBe('p-2');
    expect(joined.data.lobby.seats).toHaveLength(2);

    // 3. Guest cannot start game, only Host can
    expect(rm.startGame(roomCode, 'secret-guest-token').ok).toBe(false);
    expect(rm.startGame(roomCode, 'secret-host-token').ok).toBe(true);

    // 4. Reconnect returns sanitized decks (-1 placeholders)
    rm.handleSocketDisconnect('sock-guest');
    const reconnected = rm.reconnectRoom({
      roomCode,
      socketId: 'sock-guest-new',
      sessionToken: 'secret-guest-token',
    });
    expect(reconnected.ok).toBe(true);
    if (!reconnected.ok) return;
    expect(reconnected.data.myPlayerId).toBe('p-2');
    expect(reconnected.data.gameState?.mode).toBe('ONLINE');
    expect(
      reconnected.data.gameState?.decks.chance.every((id) => id === -1)
    ).toBe(true);

    // 5. Security: Guest (p-2) cannot forge an action for Host (p-1)
    const forged = rm.handlePlayerAction({
      roomCode,
      sessionToken: 'secret-guest-token',
      action: { type: 'ROLL_TURN_ORDER', playerId: 'p-1' },
    });
    expect(forged.ok).toBe(false);

    // 6. Host (p-1) rolls turn-order dice legitimately
    const validRoll = rm.handlePlayerAction({
      roomCode,
      sessionToken: 'secret-host-token',
      action: { type: 'ROLL_TURN_ORDER', playerId: 'p-1' },
    });
    expect(validRoll.ok).toBe(true);
  });
});
