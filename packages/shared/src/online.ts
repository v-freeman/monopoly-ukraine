import { BotPersonality, GameAction, GameSettings, GameState } from './types';

export interface LobbySeat {
  playerId: string;
  name: string;
  color: string;
  avatar: string;
  isBot: boolean;
  botPersonality?: BotPersonality;
  isHost: boolean;
  isConnected: boolean;
}

export interface RoomLobbyState {
  roomCode: string;
  status: 'LOBBY' | 'IN_GAME';
  hostPlayerId: string;
  seats: LobbySeat[];
  settings: GameSettings;
  lanIpv4List: string[];
}

export interface RoomSyncPayload {
  lobby: RoomLobbyState;
  myPlayerId: string;
  gameState: GameState | null;
}

export type AckResult<T = undefined> = T extends undefined
  ? { ok: true } | { ok: false; error: string }
  : { ok: true; data: T } | { ok: false; error: string };

export interface ClientToServerEvents {
  create_room: (
    payload: {
      sessionToken: string;
      name: string;
      color: string;
      avatar: string;
    },
    cb: (res: AckResult<RoomSyncPayload>) => void
  ) => void;

  join_room: (
    payload: {
      roomCode: string;
      sessionToken: string;
      name: string;
      color: string;
      avatar: string;
    },
    cb: (res: AckResult<RoomSyncPayload>) => void
  ) => void;

  reconnect_room: (
    payload: {
      roomCode: string;
      sessionToken: string;
    },
    cb: (res: AckResult<RoomSyncPayload>) => void
  ) => void;

  leave_room: (payload: { roomCode: string; sessionToken: string }) => void;

  lobby_update_profile: (payload: {
    roomCode: string;
    sessionToken: string;
    name?: string;
    color?: string;
    avatar?: string;
  }) => void;

  lobby_add_bot: (payload: { roomCode: string; sessionToken: string }) => void;

  lobby_update_bot: (payload: {
    roomCode: string;
    sessionToken: string;
    botPlayerId: string;
    name?: string;
    color?: string;
    avatar?: string;
    botPersonality?: BotPersonality;
  }) => void;

  lobby_remove_seat: (payload: {
    roomCode: string;
    sessionToken: string;
    targetPlayerId: string;
  }) => void;

  lobby_update_settings: (payload: {
    roomCode: string;
    sessionToken: string;
    settings: Partial<GameSettings>;
  }) => void;

  lobby_start_game: (
    payload: { roomCode: string; sessionToken: string },
    cb: (res: AckResult) => void
  ) => void;

  game_action: (
    payload: {
      roomCode: string;
      sessionToken: string;
      action: GameAction;
    },
    cb?: (res: AckResult) => void
  ) => void;

  host_toggle_bot_takeover: (payload: {
    roomCode: string;
    sessionToken: string;
    targetPlayerId: string;
  }) => void;
}

export interface ServerToClientEvents {
  room_updated: (lobby: RoomLobbyState) => void;
  game_updated: (payload: {
    gameState: GameState;
    lastActionType?: GameAction['type'];
  }) => void;
  room_closed: (reason: string) => void;
}
