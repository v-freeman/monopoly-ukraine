import {
  applyGameAction,
  BotPersonality,
  computeNextBotAction,
  createInitialGameState,
  DEFAULT_GAME_SETTINGS,
  GameAction,
  GameSettings,
  GameState,
  getActiveActorId,
  LobbySeat,
  RoomLobbyState,
  RoomSyncPayload,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { getLanIpv4Addresses } from './network';

const DEFAULT_COLORS = [
  '#EF4444',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#A855F7',
  '#EC4899',
  '#F8FAFC',
];

const DEFAULT_AVATARS = [
  'car',
  'plane',
  'ship',
  'crown',
  'rocket',
  'cosack',
  'rook',
  'coin',
];

const BOT_NAMES = [
  'Бот Богдан',
  'Бот Софія',
  'Бот Тарас',
  'Бот Леся',
  'Бот Остап',
];

export interface InternalSeat extends LobbySeat {
  sessionToken?: string;
  socketIds: Set<string>;
}

export interface RoomRecord {
  roomCode: string;
  status: 'LOBBY' | 'IN_GAME';
  hostPlayerId: string;
  seats: InternalSeat[];
  settings: GameSettings;
  gameState: GameState | null;
  nextSeatSeq: number;
  botTimer: NodeJS.Timeout | null;
  updatedAt: number;
}

export function sanitizeGameStateForClient(state: GameState): GameState {
  return {
    ...state,
    decks: {
      chance: state.decks.chance.map(() => -1),
      chest: state.decks.chest.map(() => -1),
    },
  };
}

export class RoomManager {
  private rooms = new Map<string, RoomRecord>();
  private onLobbyBroadcast?: (roomCode: string, lobby: RoomLobbyState) => void;
  private onGameBroadcast?: (
    roomCode: string,
    gameState: GameState,
    lastActionType?: GameAction['type']
  ) => void;

  constructor(callbacks?: {
    onLobbyBroadcast?: (roomCode: string, lobby: RoomLobbyState) => void;
    onGameBroadcast?: (
      roomCode: string,
      gameState: GameState,
      lastActionType?: GameAction['type']
    ) => void;
  }) {
    this.onLobbyBroadcast = callbacks?.onLobbyBroadcast;
    this.onGameBroadcast = callbacks?.onGameBroadcast;
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 100; attempt++) {
      const code = String(Math.floor(1000 + Math.random() * 9000));
      if (!this.rooms.has(code)) return code;
    }
    return String(Date.now()).slice(-4);
  }

  public toLobbyState(room: RoomRecord): RoomLobbyState {
    return {
      roomCode: room.roomCode,
      status: room.status,
      hostPlayerId: room.hostPlayerId,
      settings: { ...room.settings },
      lanIpv4List: getLanIpv4Addresses(),
      seats: room.seats.map((s) => ({
        playerId: s.playerId,
        name: s.name,
        color: s.color,
        avatar: s.avatar,
        isBot: s.isBot,
        botPersonality: s.botPersonality,
        isHost: s.isHost,
        isConnected: s.isBot ? true : s.socketIds.size > 0,
      })),
    };
  }

  private pickUnusedColor(room: RoomRecord, preferred?: string): string {
    const used = new Set(room.seats.map((s) => s.color));
    if (preferred && !used.has(preferred)) return preferred;
    return DEFAULT_COLORS.find((c) => !used.has(c)) ?? DEFAULT_COLORS[0];
  }

  private pickUnusedAvatar(room: RoomRecord, preferred?: string): string {
    const used = new Set(room.seats.map((s) => s.avatar));
    if (preferred && !used.has(preferred)) return preferred;
    return DEFAULT_AVATARS.find((a) => !used.has(a)) ?? DEFAULT_AVATARS[0];
  }

  public createRoom(params: {
    socketId: string;
    sessionToken: string;
    name: string;
    color: string;
    avatar: string;
  }): RoomSyncPayload {
    const roomCode = this.generateRoomCode();
    const hostPlayerId = 'p-1';
    const hostSeat: InternalSeat = {
      playerId: hostPlayerId,
      name: params.name.trim() || 'Ведучий',
      color: params.color || DEFAULT_COLORS[0],
      avatar: params.avatar || DEFAULT_AVATARS[0],
      isBot: false,
      isHost: true,
      isConnected: true,
      sessionToken: params.sessionToken,
      socketIds: new Set([params.socketId]),
    };

    const room: RoomRecord = {
      roomCode,
      status: 'LOBBY',
      hostPlayerId,
      seats: [hostSeat],
      settings: { ...DEFAULT_GAME_SETTINGS },
      gameState: null,
      nextSeatSeq: 2,
      botTimer: null,
      updatedAt: Date.now(),
    };

    this.rooms.set(roomCode, room);
    return {
      lobby: this.toLobbyState(room),
      myPlayerId: hostPlayerId,
      gameState: null,
    };
  }

  public joinRoom(params: {
    roomCode: string;
    socketId: string;
    sessionToken: string;
    name: string;
    color: string;
    avatar: string;
  }): { ok: true; data: RoomSyncPayload } | { ok: false; error: string } {
    const cleanCode = params.roomCode.trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) {
      return { ok: false, error: `Кімнату #${cleanCode} не знайдено` };
    }

    // Check if returning player with same sessionToken
    const existingSeat = room.seats.find(
      (s) => !s.isBot && s.sessionToken === params.sessionToken
    );
    if (existingSeat) {
      return this.reconnectRoom({
        roomCode: cleanCode,
        socketId: params.socketId,
        sessionToken: params.sessionToken,
      });
    }

    if (room.status !== 'LOBBY' || room.seats.length >= 6) {
      // Allow joining as a live spectator when match already started or room is full
      return {
        ok: true,
        data: {
          lobby: this.toLobbyState(room),
          myPlayerId: 'spectator',
          gameState: room.gameState,
        },
      };
    }

    const playerId = `p-${room.nextSeatSeq++}`;
    const newSeat: InternalSeat = {
      playerId,
      name: params.name.trim() || `Гравець ${room.seats.length + 1}`,
      color: this.pickUnusedColor(room, params.color),
      avatar: this.pickUnusedAvatar(room, params.avatar),
      isBot: false,
      isHost: false,
      isConnected: true,
      sessionToken: params.sessionToken,
      socketIds: new Set([params.socketId]),
    };

    room.seats.push(newSeat);
    room.updatedAt = Date.now();

    const lobby = this.toLobbyState(room);
    this.onLobbyBroadcast?.(room.roomCode, lobby);

    return {
      ok: true,
      data: {
        lobby,
        myPlayerId: playerId,
        gameState: null,
      },
    };
  }

  public reconnectRoom(params: {
    roomCode: string;
    socketId: string;
    sessionToken: string;
  }): { ok: true; data: RoomSyncPayload } | { ok: false; error: string } {
    const cleanCode = params.roomCode.trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) {
      return { ok: false, error: `Кімнату #${cleanCode} більше не активна` };
    }

    const seat = room.seats.find(
      (s) => s.sessionToken === params.sessionToken
    );
    if (!seat) {
      return {
        ok: false,
        error: 'Сесію гравця у цій кімнаті не знайдено',
      };
    }

    seat.socketIds.add(params.socketId);
    seat.isConnected = true;
    room.updatedAt = Date.now();

    if (room.gameState) {
      const gp = room.gameState.players.find((p) => p.id === seat.playerId);
      if (gp) {
        gp.isConnected = true;
      }
      this.onGameBroadcast?.(
        room.roomCode,
        sanitizeGameStateForClient(room.gameState)
      );
    }

    const lobby = this.toLobbyState(room);
    this.onLobbyBroadcast?.(room.roomCode, lobby);

    return {
      ok: true,
      data: {
        lobby,
        myPlayerId: seat.playerId,
        gameState: room.gameState
          ? sanitizeGameStateForClient(room.gameState)
          : null,
      },
    };
  }

  public handleSocketDisconnect(socketId: string): void {
    for (const room of this.rooms.values()) {
      let changed = false;
      for (const seat of room.seats) {
        if (seat.socketIds.delete(socketId)) {
          changed = true;
          seat.isConnected = seat.isBot ? true : seat.socketIds.size > 0;
          if (room.gameState) {
            const gp = room.gameState.players.find(
              (p) => p.id === seat.playerId
            );
            if (gp) {
              gp.isConnected = seat.isConnected;
            }
          }
        }
      }
      if (changed) {
        room.updatedAt = Date.now();
        this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
        if (room.gameState) {
          this.onGameBroadcast?.(
            room.roomCode,
            sanitizeGameStateForClient(room.gameState)
          );
        }
      }
    }
  }

  public leaveRoom(roomCode: string, sessionToken: string): void {
    const room = this.rooms.get(roomCode.trim());
    if (!room) return;
    const seatIdx = room.seats.findIndex(
      (s) => s.sessionToken === sessionToken
    );
    if (seatIdx === -1) return;

    if (room.status === 'LOBBY') {
      const removed = room.seats[seatIdx];
      room.seats.splice(seatIdx, 1);

      const remainingHumans = room.seats.filter((s) => !s.isBot);
      if (remainingHumans.length === 0) {
        this.clearBotTimer(room);
        this.rooms.delete(room.roomCode);
        return;
      }

      if (removed.isHost) {
        remainingHumans[0].isHost = true;
        room.hostPlayerId = remainingHumans[0].playerId;
      }

      this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
    }
  }

  private verifyHostInLobby(
    roomCode: string,
    sessionToken: string
  ): RoomRecord | null {
    const room = this.rooms.get(roomCode.trim());
    if (!room || room.status !== 'LOBBY') return null;
    const hostSeat = room.seats.find(
      (s) => s.playerId === room.hostPlayerId && s.sessionToken === sessionToken
    );
    return hostSeat ? room : null;
  }

  public updateProfile(params: {
    roomCode: string;
    sessionToken: string;
    name?: string;
    color?: string;
    avatar?: string;
  }): void {
    const room = this.rooms.get(params.roomCode.trim());
    if (!room || room.status !== 'LOBBY') return;
    const seat = room.seats.find(
      (s) => s.sessionToken === params.sessionToken
    );
    if (!seat) return;

    if (params.name !== undefined) {
      seat.name = params.name.trim().slice(0, 18) || seat.name;
    }
    if (
      params.color !== undefined &&
      !room.seats.some(
        (other) => other.playerId !== seat.playerId && other.color === params.color
      )
    ) {
      seat.color = params.color;
    }
    if (
      params.avatar !== undefined &&
      !room.seats.some(
        (other) =>
          other.playerId !== seat.playerId && other.avatar === params.avatar
      )
    ) {
      seat.avatar = params.avatar;
    }
    room.updatedAt = Date.now();
    this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
  }

  public addBot(roomCode: string, sessionToken: string): void {
    const room = this.verifyHostInLobby(roomCode, sessionToken);
    if (!room || room.seats.length >= 6) return;

    const botIdx = room.seats.filter((s) => s.isBot).length;
    const playerId = `p-${room.nextSeatSeq++}`;
    room.seats.push({
      playerId,
      name: BOT_NAMES[botIdx % BOT_NAMES.length],
      color: this.pickUnusedColor(room),
      avatar: this.pickUnusedAvatar(room),
      isBot: true,
      botPersonality: 'balanced',
      isHost: false,
      isConnected: true,
      socketIds: new Set(),
    });
    room.updatedAt = Date.now();
    this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
  }

  public updateBot(params: {
    roomCode: string;
    sessionToken: string;
    botPlayerId: string;
    name?: string;
    color?: string;
    avatar?: string;
    botPersonality?: BotPersonality;
  }): void {
    const room = this.verifyHostInLobby(params.roomCode, params.sessionToken);
    if (!room) return;
    const bot = room.seats.find(
      (s) => s.playerId === params.botPlayerId && s.isBot
    );
    if (!bot) return;

    if (params.name !== undefined) {
      bot.name = params.name.trim().slice(0, 18) || bot.name;
    }
    if (
      params.color !== undefined &&
      !room.seats.some(
        (other) => other.playerId !== bot.playerId && other.color === params.color
      )
    ) {
      bot.color = params.color;
    }
    if (
      params.avatar !== undefined &&
      !room.seats.some(
        (other) =>
          other.playerId !== bot.playerId && other.avatar === params.avatar
      )
    ) {
      bot.avatar = params.avatar;
    }
    if (params.botPersonality !== undefined) {
      bot.botPersonality = params.botPersonality;
    }
    room.updatedAt = Date.now();
    this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
  }

  public removeSeat(
    roomCode: string,
    sessionToken: string,
    targetPlayerId: string
  ): void {
    const room = this.verifyHostInLobby(roomCode, sessionToken);
    if (!room || targetPlayerId === room.hostPlayerId) return;

    room.seats = room.seats.filter((s) => s.playerId !== targetPlayerId);
    room.updatedAt = Date.now();
    this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
  }

  public updateSettings(
    roomCode: string,
    sessionToken: string,
    partial: Partial<GameSettings>
  ): void {
    const room = this.verifyHostInLobby(roomCode, sessionToken);
    if (!room) return;
    room.settings = { ...room.settings, ...partial };
    room.updatedAt = Date.now();
    this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
  }

  public startGame(
    roomCode: string,
    sessionToken: string
  ): { ok: true } | { ok: false; error: string } {
    const room = this.verifyHostInLobby(roomCode, sessionToken);
    if (!room) {
      return { ok: false, error: 'Тільки ведучий кімнати може почати гру' };
    }
    if (room.seats.length < 2) {
      return {
        ok: false,
        error: 'Потрібно щонайменше 2 учасники (додайте друга або бота)',
      };
    }

    const playerInputs = room.seats.map((s) => ({
      id: s.playerId,
      name: s.name,
      color: s.color,
      avatar: s.avatar,
      isBot: s.isBot,
      botPersonality: s.botPersonality,
    }));

    const gameState = createInitialGameState(
      playerInputs,
      room.settings,
      UKRAINE_BOARD,
      'ONLINE',
      room.roomCode
    );

    room.status = 'IN_GAME';
    room.gameState = gameState;
    room.updatedAt = Date.now();

    this.onLobbyBroadcast?.(room.roomCode, this.toLobbyState(room));
    this.onGameBroadcast?.(
      room.roomCode,
      sanitizeGameStateForClient(gameState)
    );
    this.scheduleBotIfNeeded(room);

    return { ok: true };
  }

  public handlePlayerAction(params: {
    roomCode: string;
    sessionToken: string;
    action: GameAction;
  }): { ok: true } | { ok: false; error: string } {
    const room = this.rooms.get(params.roomCode.trim());
    if (!room || !room.gameState) {
      return { ok: false, error: 'Активну гру не знайдено' };
    }

    const seat = room.seats.find(
      (s) => s.sessionToken === params.sessionToken
    );
    if (!seat) {
      return { ok: false, error: 'Недійсна сесія гравця' };
    }

    if (params.action.playerId !== seat.playerId) {
      return { ok: false, error: 'Неможливо виконати дію за іншого гравця' };
    }

    // Strip any client-supplied forcedDice so dice rolls are strictly server-generated
    const safeAction: GameAction =
      params.action.type === 'ROLL_DICE'
        ? { type: 'ROLL_DICE', playerId: seat.playerId }
        : params.action.type === 'ROLL_TURN_ORDER'
          ? { type: 'ROLL_TURN_ORDER', playerId: seat.playerId }
          : params.action;

    const prev = room.gameState;
    const next = applyGameAction(prev, safeAction, UKRAINE_BOARD);
    if (next === prev) {
      return { ok: false, error: 'Дія недоступна у поточній фазі ходу' };
    }

    room.gameState = next;
    room.updatedAt = Date.now();

    this.onGameBroadcast?.(
      room.roomCode,
      sanitizeGameStateForClient(next),
      safeAction.type
    );
    this.scheduleBotIfNeeded(room, safeAction.type);
    return { ok: true };
  }

  public toggleBotTakeover(params: {
    roomCode: string;
    sessionToken: string;
    targetPlayerId: string;
  }): void {
    const room = this.rooms.get(params.roomCode.trim());
    if (!room || !room.gameState) return;

    const hostSeat = room.seats.find(
      (s) => s.playerId === room.hostPlayerId && s.sessionToken === params.sessionToken
    );
    if (!hostSeat) return;

    const gp = room.gameState.players.find(
      (p) => p.id === params.targetPlayerId
    );
    if (!gp || gp.isBankrupt) return;

    gp.isBot = !gp.isBot;
    gp.botPersonality = gp.botPersonality ?? 'balanced';

    this.onGameBroadcast?.(
      room.roomCode,
      sanitizeGameStateForClient(room.gameState)
    );
    this.scheduleBotIfNeeded(room);
  }

  private clearBotTimer(room: RoomRecord): void {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
  }

  private scheduleBotIfNeeded(
    room: RoomRecord,
    lastActionType?: GameAction['type']
  ): void {
    this.clearBotTimer(room);
    if (!room.gameState || room.gameState.phase === 'GAME_OVER') return;

    const actorId = getActiveActorId(room.gameState);
    if (!actorId) return;

    const actor = room.gameState.players.find((p) => p.id === actorId);
    if (!actor || !actor.isBot || actor.isBankrupt) return;

    // Allow enough time for 3D pawn step animation after ROLL_DICE or podium reading after TURN_ORDER_ROLL
    const delayMs =
      room.gameState.phase === 'TURN_ORDER_ROLL' &&
      room.gameState.turnOrder?.isFinalized
        ? 1800
        : lastActionType === 'ROLL_DICE'
          ? 1550
          : room.gameState.phase === 'AUCTION'
            ? 520
            : 750;

    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      if (!room.gameState || room.gameState.phase === 'GAME_OVER') return;

      const botAction = computeNextBotAction(room.gameState, UKRAINE_BOARD);
      if (!botAction) return;

      const next = applyGameAction(room.gameState, botAction, UKRAINE_BOARD);
      if (next === room.gameState) return;

      room.gameState = next;
      room.updatedAt = Date.now();
      this.onGameBroadcast?.(
        room.roomCode,
        sanitizeGameStateForClient(next),
        botAction.type
      );
      this.scheduleBotIfNeeded(room, botAction.type);
    }, delayMs);
  }

  public pruneStaleRooms(maxIdleMs = 6 * 60 * 60 * 1000): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.updatedAt > maxIdleMs) {
        this.clearBotTimer(room);
        this.rooms.delete(code);
      }
    }
  }
}
