import { create } from 'zustand';
import {
  applyGameAction,
  BotPersonality,
  createInitialGameState,
  GameAction,
  GameSettings,
  GameState,
  Player,
  PlayerSetupInput,
  RoomLobbyState,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { soundFX } from '../utils/sound';
import { recordCompletedMatch } from '../utils/playerStats';
import {
  getOrCreateSessionToken,
  getSocket,
  TypedSocket,
} from '../adapters/socketClient';
import {
  detectOnlineTransport,
  OnlineTransportMode,
  phpApiCall,
} from '../adapters/phpClient';

const STORAGE_KEY = 'monopoly_ukraine_saved_game_v1';
const ONLINE_ROOM_KEY = 'monopoly_ukraine_online_room_v1';
const THEME_STORAGE_KEY = 'monopoly_ukraine_board_theme_v1';
const PLAYER_ANIM_SPEED_KEY = 'monopoly_ukraine_player_anim_speed_v1';
const ANIMATIONS_ENABLED_KEY = 'monopoly_ukraine_animations_enabled_v1';

function loadAnimationsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(ANIMATIONS_ENABLED_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

function persistAnimationsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(ANIMATIONS_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

function loadPlayerAnimSpeed(): number {
  try {
    const raw = localStorage.getItem(PLAYER_ANIM_SPEED_KEY);
    if (raw === null) return 145;
    const num = Number(raw);
    if (num === 0 || num === 75 || num === 145 || num === 220) return num;
    return 145;
  } catch {
    return 145;
  }
}

function persistPlayerAnimSpeed(ms: number): void {
  try {
    localStorage.setItem(PLAYER_ANIM_SPEED_KEY, String(ms));
  } catch {
    // Ignore storage errors
  }
}

export type BoardTheme = 'dark' | 'classic' | 'light';

function loadBoardTheme(): BoardTheme {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'dark' || raw === 'classic' || raw === 'light') return raw;
    return 'dark';
  } catch {
    return 'dark';
  }
}

function persistBoardTheme(theme: BoardTheme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export interface TokenMovement {
  playerId: string;
  path: number[];
  stepIndex: number;
  stepDurationMs: number;
}

export interface BalanceDelta {
  id: string;
  playerId: string;
  amount: number;
  createdAt: number;
}

export function canControlPlayer(
  game: GameState | null,
  myPlayerId: string | null,
  player?: Player | null
): boolean {
  if (!game || !player || player.isBankrupt || player.isBot) return false;
  if (game.mode === 'ONLINE') {
    return Boolean(myPlayerId && player.id === myPlayerId);
  }
  return true;
}

function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      parsed &&
      parsed.mode !== 'ONLINE' &&
      Array.isArray(parsed.players) &&
      parsed.properties
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

let persistTimerId: number | null = null;
let pendingPersistState: GameState | null = null;

function flushPersistGame(): void {
  if (persistTimerId !== null) {
    window.clearTimeout(persistTimerId);
    persistTimerId = null;
  }
  if (pendingPersistState && pendingPersistState.mode === 'LOCAL') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pendingPersistState));
    } catch {
      // Ignore storage quota errors
    }
    pendingPersistState = null;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPersistGame);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPersistGame();
    }
  });
}

function persistGame(state: GameState | null): void {
  try {
    if (!state) {
      if (persistTimerId !== null) {
        window.clearTimeout(persistTimerId);
        persistTimerId = null;
      }
      pendingPersistState = null;
      localStorage.removeItem(STORAGE_KEY);
    } else if (state.mode === 'LOCAL') {
      pendingPersistState = state;
      if (persistTimerId !== null) {
        window.clearTimeout(persistTimerId);
      }
      persistTimerId = window.setTimeout(flushPersistGame, 450);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function loadSavedOnlineRoom(): string | null {
  try {
    return localStorage.getItem(ONLINE_ROOM_KEY);
  } catch {
    return null;
  }
}

function persistOnlineRoom(roomCode: string | null): void {
  try {
    if (!roomCode) {
      localStorage.removeItem(ONLINE_ROOM_KEY);
    } else {
      localStorage.setItem(ONLINE_ROOM_KEY, roomCode);
    }
  } catch {
    // Ignore storage errors
  }
}

function buildMovementPath(prev: GameState, next: GameState): number[] {
  const prevPlayer = prev.players[prev.turnIndex];
  const nextPlayer = next.players.find((p) => p.id === prevPlayer?.id);
  if (!prevPlayer || !nextPlayer || !next.lastDice) return [];

  const [d1, d2] = next.lastDice;
  const diceSum = d1 + d2;
  const startPos = prevPlayer.position;

  if (prevPlayer.inJail && nextPlayer.inJail) {
    return [];
  }

  if (
    prevPlayer.inJail &&
    nextPlayer.position === startPos &&
    next.phase === 'DEBT_RESOLUTION'
  ) {
    return [];
  }

  if (
    !prevPlayer.inJail &&
    d1 === d2 &&
    prev.doublesStreak >= 2 &&
    nextPlayer.inJail
  ) {
    return startPos === 10 ? [] : [startPos, 10];
  }

  const path: number[] = [startPos];
  for (let s = 1; s <= diceSum; s++) {
    path.push((startPos + s) % 40);
  }
  const landedPos = (startPos + diceSum) % 40;

  if (nextPlayer.inJail && nextPlayer.position === 10) {
    if (landedPos !== 10) {
      path.push(landedPos, 10);
    }
  } else if (nextPlayer.position !== landedPos) {
    if (
      next.lastCard?.effect === 'MOVE_STEPS' &&
      (next.lastCard.steps ?? 0) < 0
    ) {
      const backSteps = Math.abs(next.lastCard.steps ?? 0);
      path.push(landedPos);
      for (let s = 1; s <= backSteps; s++) {
        path.push((landedPos - s + 40) % 40);
      }
    } else {
      path.push(landedPos);
      let cur = landedPos;
      let guard = 0;
      while (cur !== nextPlayer.position && guard < 40) {
        cur = (cur + 1) % 40;
        path.push(cur);
        guard++;
      }
    }
  }

  return path.length >= 2 ? path : [];
}

interface PhpRoomSyncData {
  lobby: RoomLobbyState;
  myPlayerId: string;
  gameState: GameState | null;
  version: number;
  botDriverId?: string;
}

interface GameStore {
  game: GameState | null;
  hasSavedGame: boolean;
  selectedCellId: number;
  highlightedCellIds: number[];
  rollRangeCells: { cellId: number; hot: boolean }[];
  movingToken: TokenMovement | null;
  diceRollSeq: number;
  balanceDeltas: BalanceDelta[];
  turnSecondsLeft: number | null;
  isTradeModalOpen: boolean;
  isCounterTradeMode: boolean;
  tradePartnerId: string | null;
  isRulesModalOpen: boolean;
  isHotkeysModalOpen: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  showRentHeatmap: boolean;
  boardTheme: BoardTheme;
  botSpeedMs: number;
  playerAnimSpeedMs: number;
  animationsEnabled: boolean;

  // Online Multiplayer State (Socket.io or PHP Hosting)
  onlineTransport: OnlineTransportMode | null;
  phpRoomVersion: number;
  phpBotDriverId: string | null;
  onlineLobby: RoomLobbyState | null;
  myPlayerId: string | null;
  savedOnlineRoomCode: string | null;
  isConnectingOnline: boolean;
  onlineError: string | null;

  startNewGame: (
    players: PlayerSetupInput[],
    settings: Partial<GameSettings>
  ) => void;
  resumeSavedGame: () => void;
  exitToMenu: () => void;
  clearSavedGame: () => void;
  importGameJson: (jsonText: string) => boolean;
  exportGameJson: () => string | null;

  // Online Actions
  createOnlineRoom: (profile: {
    name: string;
    color: string;
    avatar: string;
  }) => void;
  joinOnlineRoom: (
    roomCode: string,
    profile: { name: string; color: string; avatar: string }
  ) => void;
  reconnectOnlineRoom: (roomCode?: string) => void;
  leaveOnlineRoom: () => void;
  updateOnlineProfile: (patch: {
    name?: string;
    color?: string;
    avatar?: string;
  }) => void;
  addOnlineBot: () => void;
  updateOnlineBot: (
    botPlayerId: string,
    patch: {
      name?: string;
      color?: string;
      avatar?: string;
      botPersonality?: BotPersonality;
    }
  ) => void;
  removeOnlineSeat: (targetPlayerId: string) => void;
  updateOnlineSettings: (settings: Partial<GameSettings>) => void;
  startOnlineGame: () => void;
  toggleHostBotTakeover: (targetPlayerId: string) => void;
  pollPhpRoomOnce: () => Promise<void>;
  clearOnlineError: () => void;

  dispatch: (action: GameAction) => void;
  advanceTokenStep: () => void;
  finishTokenMovement: () => void;
  selectCell: (cellId: number) => void;
  setHighlightedCellIds: (cellIds: number[]) => void;
  setRollRangeCells: (cells: { cellId: number; hot: boolean }[]) => void;
  setTurnSecondsLeft: (seconds: number | null) => void;
  openTradeModal: (partnerId?: string) => void;
  openCounterTradeModal: () => void;
  closeTradeModal: () => void;
  openRulesModal: () => void;
  closeRulesModal: () => void;
  openHotkeysModal: () => void;
  closeHotkeysModal: () => void;
  toggleHotkeysModal: () => void;
  toggleSound: () => void;
  setSoundVolume: (vol: number) => void;
  toggleRentHeatmap: () => void;
  cycleBoardTheme: () => void;
  setBotSpeed: (ms: number) => void;
  setPlayerAnimSpeed: (ms: number) => void;
  toggleAnimations: () => void;
}

let listenersAttached = false;

export const useGameStore = create<GameStore>((set, get) => {
  function applyStateTransition(
    prev: GameState | null,
    next: GameState,
    actionType?: string | null
  ): void {
    let nextMovingToken: TokenMovement | null = get().movingToken;
    let nextSelectedCell = get().selectedCellId;

    if (prev && actionType === 'ROLL_DICE') {
      soundFX.playDice();
      const path = buildMovementPath(prev, next);
      const roller = prev.players[prev.turnIndex];

      if (path.length >= 2 && roller) {
        const stepsCount = path.length - 1;
        const { botSpeedMs, playerAnimSpeedMs, animationsEnabled } = get();

        if (!animationsEnabled || (!roller.isBot && playerAnimSpeedMs === 0)) {
          nextMovingToken = null;
          nextSelectedCell = path[path.length - 1];
        } else {
          const baseStepMs = roller.isBot
            ? botSpeedMs <= 350
              ? 80
              : botSpeedMs <= 700
                ? 115
                : 140
            : playerAnimSpeedMs;
          const stepDurationMs =
            stepsCount === 1
              ? Math.round(baseStepMs * 2.2)
              : Math.max(
                  45,
                  Math.min(baseStepMs, Math.floor((baseStepMs * 12) / stepsCount))
                );

          nextMovingToken = {
            playerId: roller.id,
            path,
            stepIndex: 0,
            stepDurationMs,
          };
          nextSelectedCell = path[0];
        }
      } else {
        nextMovingToken = null;
        if (next.phase === 'DEBT_RESOLUTION') {
          soundFX.playAlert();
        }
        const activePlayer = next.players[next.turnIndex];
        if (activePlayer) nextSelectedCell = activePlayer.position;
      }
    } else {
      if (prev && next.phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
        soundFX.playWin();
        recordCompletedMatch(next, get().myPlayerId);
      } else if (actionType === 'ROLL_TURN_ORDER') {
        soundFX.playDice();
      } else if (
        actionType === 'BUY_PROPERTY' ||
        actionType === 'BUILD_HOUSE' ||
        actionType === 'BUILD_GROUP_HOUSE' ||
        actionType === 'ACCEPT_TRADE'
      ) {
        soundFX.playBuy();
      } else if (actionType === 'AUCTION_BID') {
        soundFX.playAuction();
      } else if (actionType === 'PAY_PENDING_DEBT') {
        soundFX.playMoney();
      } else if (
        actionType === 'DECLARE_BANKRUPTCY' ||
        actionType === 'SURRENDER'
      ) {
        soundFX.playAlert();
      }

      if (next.activeAuction) {
        nextSelectedCell = next.activeAuction.cellId;
      } else if (!prev) {
        nextMovingToken = null;
        nextSelectedCell = next.players[next.turnIndex]?.position ?? 0;
      }
    }

    if (
      prev &&
      next.lastCard &&
      (next.lastCard.id !== prev.lastCard?.id ||
        next.lastCard.deck !== prev.lastCard?.deck)
    ) {
      soundFX.playCardFlip();
    }

    if (
      prev &&
      next.activeEvent &&
      (next.activeEvent.startedTurn !== prev.activeEvent?.startedTurn ||
        next.activeEvent.id !== prev.activeEvent?.id)
    ) {
      soundFX.playEvent();
    }

    if (next.mode === 'LOCAL') {
      persistGame(next);
    }

    const now = Date.now();
    const newDeltas: BalanceDelta[] = [];
    if (get().animationsEnabled && prev && prev.roomId === next.roomId) {
      for (const nextPlayer of next.players) {
        const prevPlayer = prev.players.find((p) => p.id === nextPlayer.id);
        if (prevPlayer && nextPlayer.balance !== prevPlayer.balance) {
          const diff = nextPlayer.balance - prevPlayer.balance;
          newDeltas.push({
            id: `delta-${now}-${nextPlayer.id}-${Math.random().toString(36).slice(2, 6)}`,
            playerId: nextPlayer.id,
            amount: diff,
            createdAt: now,
          });
        }
      }
    }

    const isDiceRollAction =
      actionType === 'ROLL_DICE' || actionType === 'ROLL_TURN_ORDER';
    const nextDiceRollSeq = isDiceRollAction
      ? get().diceRollSeq + 1
      : get().diceRollSeq;

    const existingDeltas = get().balanceDeltas.filter(
      (d) => now - d.createdAt < 2000
    );
    const mergedDeltas =
      newDeltas.length > 0 ? [...existingDeltas, ...newDeltas] : existingDeltas;

    set({
      game: next,
      hasSavedGame: next.mode === 'LOCAL' ? true : get().hasSavedGame,
      selectedCellId: nextSelectedCell,
      movingToken: nextMovingToken,
      diceRollSeq: nextDiceRollSeq,
      balanceDeltas: mergedDeltas,
    });

    if (newDeltas.length > 0 && typeof window !== 'undefined') {
      const addedIds = new Set(newDeltas.map((d) => d.id));
      window.setTimeout(() => {
        set((state) => ({
          balanceDeltas: state.balanceDeltas.filter((d) => !addedIds.has(d.id)),
        }));
      }, 1950);
    }
  }

  function ensureSocketBound(): TypedSocket {
    const socket = getSocket();
    if (!listenersAttached) {
      listenersAttached = true;

      socket.on('room_updated', (lobby) => {
        set({ onlineLobby: lobby });
      });

      socket.on('game_updated', ({ gameState, lastActionType }) => {
        const prev = get().game;
        applyStateTransition(prev, gameState, lastActionType);
      });

      socket.on('room_closed', (reason) => {
        persistOnlineRoom(null);
        set({
          onlineLobby: null,
          myPlayerId: null,
          savedOnlineRoomCode: null,
          game: get().game?.mode === 'ONLINE' ? null : get().game,
          onlineError: reason,
        });
      });

      socket.on('connect', () => {
        if (get().onlineTransport !== 'socket') return;
        const activeCode =
          get().onlineLobby?.roomCode ||
          (get().game?.mode === 'ONLINE' ? get().game?.roomId : null);
        if (activeCode) {
          socket.emit(
            'reconnect_room',
            {
              roomCode: activeCode,
              sessionToken: getOrCreateSessionToken(),
            },
            (res) => {
              if (res.ok) {
                set({
                  onlineLobby: res.data.lobby,
                  myPlayerId: res.data.myPlayerId,
                  onlineError: null,
                });
                if (res.data.gameState) {
                  applyStateTransition(get().game, res.data.gameState);
                }
              }
            }
          );
        }
      });

      socket.on('connect_error', () => {
        if (get().onlineTransport !== 'socket') return;
        set({
          isConnectingOnline: false,
          onlineError:
            'Не вдалося з’єднатися з онлайн-сервером. Переконайтеся, що сервер запущено.',
        });
      });
    }
    return socket;
  }

  return {
    game: null,
    hasSavedGame: Boolean(loadSavedGame()),
    selectedCellId: 0,
    highlightedCellIds: [],
    rollRangeCells: [],
    movingToken: null,
    diceRollSeq: 0,
    balanceDeltas: [],
    turnSecondsLeft: null,
    isTradeModalOpen: false,
    isCounterTradeMode: false,
    tradePartnerId: null,
    isRulesModalOpen: false,
    isHotkeysModalOpen: false,
    soundEnabled: true,
    soundVolume: soundFX.volume,
    showRentHeatmap: false,
    boardTheme: loadBoardTheme(),
    botSpeedMs: 650,
    playerAnimSpeedMs: loadPlayerAnimSpeed(),
    animationsEnabled: loadAnimationsEnabled(),

    onlineTransport: null,
    phpRoomVersion: 0,
    phpBotDriverId: null,
    onlineLobby: null,
    myPlayerId: null,
    savedOnlineRoomCode: loadSavedOnlineRoom(),
    isConnectingOnline: false,
    onlineError: null,

    startNewGame: (players, settings) => {
      const newGame = createInitialGameState(
        players,
        settings,
        UKRAINE_BOARD,
        'LOCAL'
      );
      persistGame(newGame);
      set({
        game: newGame,
        myPlayerId: null,
        onlineLobby: null,
        hasSavedGame: true,
        selectedCellId: 0,
        movingToken: null,
        isTradeModalOpen: false,
      });
    },

    resumeSavedGame: () => {
      const saved = loadSavedGame();
      if (saved) {
        const activePos = saved.players[saved.turnIndex]?.position ?? 0;
        set({
          game: saved,
          myPlayerId: null,
          onlineLobby: null,
          selectedCellId: activePos,
          movingToken: null,
        });
      }
    },

    exitToMenu: () => {
      set({
        game: null,
        onlineLobby: null,
        movingToken: null,
        isTradeModalOpen: false,
      });
    },

    clearSavedGame: () => {
      const { game } = get();
      if (game?.mode === 'ONLINE') {
        persistOnlineRoom(null);
        set({
          game: null,
          onlineLobby: null,
          myPlayerId: null,
          savedOnlineRoomCode: null,
          movingToken: null,
        });
        return;
      }
      persistGame(null);
      set({ game: null, movingToken: null, hasSavedGame: false });
    },

    importGameJson: (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText) as GameState;
        if (!parsed || !Array.isArray(parsed.players) || !parsed.properties) {
          return false;
        }
        parsed.mode = 'LOCAL';
        persistGame(parsed);
        set({
          game: parsed,
          myPlayerId: null,
          onlineLobby: null,
          hasSavedGame: true,
          movingToken: null,
          selectedCellId: parsed.players[parsed.turnIndex]?.position ?? 0,
        });
        return true;
      } catch {
        return false;
      }
    },

    exportGameJson: () => {
      const { game } = get();
      if (!game) return null;
      return JSON.stringify(game, null, 2);
    },

    // --- ONLINE MULTIPLAYER METHODS (Dual PHP / Socket.io) ---
    createOnlineRoom: async (profile) => {
      set({ isConnectingOnline: true, onlineError: null });
      const transport = await detectOnlineTransport();
      set({ onlineTransport: transport });

      if (transport === 'php') {
        try {
          const res = await phpApiCall<
            | { ok: true; data: PhpRoomSyncData }
            | { ok: false; error: string }
          >('create_room', {
            sessionToken: getOrCreateSessionToken(),
            name: profile.name,
            color: profile.color,
            avatar: profile.avatar,
          });
          set({ isConnectingOnline: false });
          if (res.ok) {
            persistOnlineRoom(res.data.lobby.roomCode);
            set({
              onlineLobby: res.data.lobby,
              myPlayerId: res.data.myPlayerId,
              phpRoomVersion: res.data.version,
              phpBotDriverId: res.data.botDriverId ?? res.data.myPlayerId,
              savedOnlineRoomCode: res.data.lobby.roomCode,
              game: null,
              onlineError: null,
            });
          } else {
            set({ onlineError: res.error });
          }
        } catch (err) {
          set({
            isConnectingOnline: false,
            onlineError:
              err instanceof Error ? err.message : 'Помилка створення кімнати',
          });
        }
        return;
      }

      const socket = ensureSocketBound();
      socket.emit(
        'create_room',
        {
          sessionToken: getOrCreateSessionToken(),
          name: profile.name,
          color: profile.color,
          avatar: profile.avatar,
        },
        (res) => {
          set({ isConnectingOnline: false });
          if (res.ok) {
            persistOnlineRoom(res.data.lobby.roomCode);
            set({
              onlineLobby: res.data.lobby,
              myPlayerId: res.data.myPlayerId,
              savedOnlineRoomCode: res.data.lobby.roomCode,
              game: null,
              onlineError: null,
            });
          } else {
            set({ onlineError: res.error });
          }
        }
      );
    },

    joinOnlineRoom: async (roomCode, profile) => {
      const clean = roomCode.trim();
      if (!clean) {
        set({ onlineError: 'Введіть 4-значний код кімнати' });
        return;
      }
      set({ isConnectingOnline: true, onlineError: null });
      const transport = await detectOnlineTransport();
      set({ onlineTransport: transport });

      if (transport === 'php') {
        try {
          const res = await phpApiCall<
            | { ok: true; data: PhpRoomSyncData }
            | { ok: false; error: string }
          >('join_room', {
            roomCode: clean,
            sessionToken: getOrCreateSessionToken(),
            name: profile.name,
            color: profile.color,
            avatar: profile.avatar,
          });
          set({ isConnectingOnline: false });
          if (res.ok) {
            persistOnlineRoom(res.data.lobby.roomCode);
            if (window.location.search.includes('room=')) {
              window.history.replaceState({}, '', window.location.pathname);
            }
            set({
              onlineLobby: res.data.lobby,
              myPlayerId: res.data.myPlayerId,
              phpRoomVersion: res.data.version,
              phpBotDriverId: res.data.botDriverId ?? null,
              savedOnlineRoomCode: res.data.lobby.roomCode,
              onlineError: null,
            });
            if (res.data.gameState) {
              applyStateTransition(null, res.data.gameState);
            }
          } else {
            set({ onlineError: res.error });
          }
        } catch (err) {
          set({
            isConnectingOnline: false,
            onlineError:
              err instanceof Error ? err.message : 'Помилка підключення',
          });
        }
        return;
      }

      const socket = ensureSocketBound();
      socket.emit(
        'join_room',
        {
          roomCode: clean,
          sessionToken: getOrCreateSessionToken(),
          name: profile.name,
          color: profile.color,
          avatar: profile.avatar,
        },
        (res) => {
          set({ isConnectingOnline: false });
          if (res.ok) {
            persistOnlineRoom(res.data.lobby.roomCode);
            if (window.location.search.includes('room=')) {
              window.history.replaceState({}, '', window.location.pathname);
            }
            set({
              onlineLobby: res.data.lobby,
              myPlayerId: res.data.myPlayerId,
              savedOnlineRoomCode: res.data.lobby.roomCode,
              onlineError: null,
            });
            if (res.data.gameState) {
              applyStateTransition(null, res.data.gameState);
            }
          } else {
            set({ onlineError: res.error });
          }
        }
      );
    },

    reconnectOnlineRoom: async (explicitCode) => {
      const code = explicitCode || get().savedOnlineRoomCode;
      if (!code) return;
      set({ isConnectingOnline: true, onlineError: null });
      const transport = await detectOnlineTransport();
      set({ onlineTransport: transport });

      if (transport === 'php') {
        try {
          const res = await phpApiCall<
            | { ok: true; data: PhpRoomSyncData }
            | { ok: false; error: string }
          >('reconnect_room', {
            roomCode: code,
            sessionToken: getOrCreateSessionToken(),
          });
          set({ isConnectingOnline: false });
          if (res.ok) {
            persistOnlineRoom(res.data.lobby.roomCode);
            set({
              onlineLobby: res.data.lobby,
              myPlayerId: res.data.myPlayerId,
              phpRoomVersion: res.data.version,
              phpBotDriverId: res.data.botDriverId ?? null,
              savedOnlineRoomCode: res.data.lobby.roomCode,
              onlineError: null,
            });
            if (res.data.gameState) {
              applyStateTransition(null, res.data.gameState);
            }
          } else {
            persistOnlineRoom(null);
            set({ savedOnlineRoomCode: null, onlineError: res.error });
          }
        } catch (err) {
          set({
            isConnectingOnline: false,
            onlineError:
              err instanceof Error ? err.message : 'Помилка перепідключення',
          });
        }
        return;
      }

      const socket = ensureSocketBound();
      socket.emit(
        'reconnect_room',
        {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
        },
        (res) => {
          set({ isConnectingOnline: false });
          if (res.ok) {
            persistOnlineRoom(res.data.lobby.roomCode);
            set({
              onlineLobby: res.data.lobby,
              myPlayerId: res.data.myPlayerId,
              savedOnlineRoomCode: res.data.lobby.roomCode,
              onlineError: null,
            });
            if (res.data.gameState) {
              applyStateTransition(null, res.data.gameState);
            }
          } else {
            persistOnlineRoom(null);
            set({
              savedOnlineRoomCode: null,
              onlineError: res.error,
            });
          }
        }
      );
    },

    leaveOnlineRoom: () => {
      const code = get().onlineLobby?.roomCode || get().savedOnlineRoomCode;
      const transport = get().onlineTransport;
      if (code) {
        if (transport === 'php') {
          phpApiCall('leave_room', {
            roomCode: code,
            sessionToken: getOrCreateSessionToken(),
          }).catch(() => {});
        } else if (transport === 'socket') {
          ensureSocketBound().emit('leave_room', {
            roomCode: code,
            sessionToken: getOrCreateSessionToken(),
          });
        }
      }
      persistOnlineRoom(null);
      set({
        onlineLobby: null,
        myPlayerId: null,
        phpRoomVersion: 0,
        phpBotDriverId: null,
        savedOnlineRoomCode: null,
        game: get().game?.mode === 'ONLINE' ? null : get().game,
        onlineError: null,
      });
    },

    updateOnlineProfile: (patch) => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      if (get().onlineTransport === 'php') {
        phpApiCall<{
          ok: boolean;
          lobby?: RoomLobbyState;
          version?: number;
        }>('lobby_update_profile', {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
          ...patch,
        })
          .then((res) => {
            if (res.ok && res.lobby) {
              set({
                onlineLobby: res.lobby,
                phpRoomVersion: res.version ?? get().phpRoomVersion,
              });
            }
          })
          .catch(() => {});
        return;
      }
      ensureSocketBound().emit('lobby_update_profile', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        ...patch,
      });
    },

    addOnlineBot: () => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      if (get().onlineTransport === 'php') {
        phpApiCall<{
          ok: boolean;
          lobby?: RoomLobbyState;
          version?: number;
        }>('lobby_add_bot', {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
        })
          .then((res) => {
            if (res.ok && res.lobby) {
              set({
                onlineLobby: res.lobby,
                phpRoomVersion: res.version ?? get().phpRoomVersion,
              });
            }
          })
          .catch(() => {});
        return;
      }
      ensureSocketBound().emit('lobby_add_bot', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
      });
    },

    updateOnlineBot: (botPlayerId, patch) => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      if (get().onlineTransport === 'php') {
        phpApiCall<{
          ok: boolean;
          lobby?: RoomLobbyState;
          version?: number;
        }>('lobby_update_bot', {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
          botPlayerId,
          ...patch,
        })
          .then((res) => {
            if (res.ok && res.lobby) {
              set({
                onlineLobby: res.lobby,
                phpRoomVersion: res.version ?? get().phpRoomVersion,
              });
            }
          })
          .catch(() => {});
        return;
      }
      ensureSocketBound().emit('lobby_update_bot', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        botPlayerId,
        ...patch,
      });
    },

    removeOnlineSeat: (targetPlayerId) => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      if (get().onlineTransport === 'php') {
        phpApiCall<{
          ok: boolean;
          lobby?: RoomLobbyState;
          version?: number;
        }>('lobby_remove_seat', {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
          targetPlayerId,
        })
          .then((res) => {
            if (res.ok && res.lobby) {
              set({
                onlineLobby: res.lobby,
                phpRoomVersion: res.version ?? get().phpRoomVersion,
              });
            }
          })
          .catch(() => {});
        return;
      }
      ensureSocketBound().emit('lobby_remove_seat', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        targetPlayerId,
      });
    },

    updateOnlineSettings: (settings) => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      if (get().onlineTransport === 'php') {
        phpApiCall<{
          ok: boolean;
          lobby?: RoomLobbyState;
          version?: number;
        }>('lobby_update_settings', {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
          settings,
        })
          .then((res) => {
            if (res.ok && res.lobby) {
              set({
                onlineLobby: res.lobby,
                phpRoomVersion: res.version ?? get().phpRoomVersion,
              });
            }
          })
          .catch(() => {});
        return;
      }
      ensureSocketBound().emit('lobby_update_settings', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        settings,
      });
    },

    startOnlineGame: async () => {
      const lobby = get().onlineLobby;
      if (!lobby) return;

      if (get().onlineTransport === 'php') {
        if (lobby.seats.length < 2) {
          set({ onlineError: 'Потрібно щонайменше 2 учасники' });
          return;
        }
        const playerInputs = lobby.seats.map((s) => ({
          id: s.playerId,
          name: s.name,
          color: s.color,
          avatar: s.avatar,
          isBot: s.isBot,
          botPersonality: s.botPersonality,
        }));
        const initialGameState = createInitialGameState(
          playerInputs,
          lobby.settings,
          UKRAINE_BOARD,
          'ONLINE',
          lobby.roomCode
        );
        try {
          const res = await phpApiCall<{
            ok: boolean;
            error?: string;
            lobby?: RoomLobbyState;
            gameState?: GameState;
            version?: number;
            botDriverId?: string;
          }>('lobby_start_game', {
            roomCode: lobby.roomCode,
            sessionToken: getOrCreateSessionToken(),
            initialGameState,
          });
          if (res.ok && res.gameState) {
            set({
              onlineLobby: res.lobby ?? lobby,
              phpRoomVersion: res.version ?? get().phpRoomVersion + 1,
              phpBotDriverId: res.botDriverId ?? get().phpBotDriverId,
              onlineError: null,
            });
            applyStateTransition(null, res.gameState);
          } else if (!res.ok) {
            set({ onlineError: res.error ?? 'Помилка запуску гри' });
          }
        } catch (err) {
          set({
            onlineError:
              err instanceof Error ? err.message : 'Помилка мережі',
          });
        }
        return;
      }

      ensureSocketBound().emit(
        'lobby_start_game',
        {
          roomCode: lobby.roomCode,
          sessionToken: getOrCreateSessionToken(),
        },
        (res) => {
          if (!res.ok) {
            set({ onlineError: res.error });
          }
        }
      );
    },

    toggleHostBotTakeover: async (targetPlayerId) => {
      const code = get().game?.roomId || get().onlineLobby?.roomCode;
      if (!code) return;

      if (get().onlineTransport === 'php') {
        const curGame = get().game;
        if (!curGame) return;
        const cloned = structuredClone(curGame);
        const target = cloned.players.find((p) => p.id === targetPlayerId);
        if (!target || target.isBankrupt) return;
        target.isBot = !target.isBot;
        target.botPersonality = target.botPersonality ?? 'balanced';

        try {
          const res = await phpApiCall<{
            ok: boolean;
            version?: number;
            gameState?: GameState;
            botDriverId?: string;
          }>('commit_game_state', {
            roomCode: code,
            sessionToken: getOrCreateSessionToken(),
            expectedVersion: get().phpRoomVersion,
            actorId: get().myPlayerId,
            actionType: 'HOST_TOGGLE_BOT',
            nextGameState: cloned,
          });
          if (res.ok && res.gameState) {
            set({
              phpRoomVersion: res.version ?? get().phpRoomVersion + 1,
              phpBotDriverId: res.botDriverId ?? get().phpBotDriverId,
            });
            applyStateTransition(curGame, res.gameState);
          }
        } catch {
          // Next poll will sync
        }
        return;
      }

      ensureSocketBound().emit('host_toggle_bot_takeover', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        targetPlayerId,
      });
    },

    pollPhpRoomOnce: async () => {
      if (get().onlineTransport !== 'php') return;
      const roomCode =
        (get().game?.mode === 'ONLINE' ? get().game?.roomId : null) ||
        get().onlineLobby?.roomCode;
      if (!roomCode) return;

      const sentKnownVersion = get().phpRoomVersion;
      try {
        const res = await phpApiCall<{
          ok: boolean;
          unchanged?: boolean;
          version?: number;
          botDriverId?: string;
          lobby?: RoomLobbyState;
          gameState?: GameState | null;
          lastActionType?: string | null;
        }>('poll', {
          roomCode,
          sessionToken: getOrCreateSessionToken(),
          knownVersion: sentKnownVersion,
        });

        if (!res.ok) return;

        // Ignore out-of-order stale poll response if a local commit already advanced phpRoomVersion
        if (
          typeof res.version === 'number' &&
          res.version < get().phpRoomVersion
        ) {
          return;
        }

        if (res.botDriverId && res.botDriverId !== get().phpBotDriverId) {
          set({ phpBotDriverId: res.botDriverId });
        }

        if (!res.unchanged && typeof res.version === 'number') {
          if (res.version > get().phpRoomVersion) {
            const prevGame = get().game;
            set({
              phpRoomVersion: res.version,
              onlineLobby: res.lobby ?? get().onlineLobby,
            });
            if (res.gameState) {
              applyStateTransition(
                prevGame,
                res.gameState,
                res.lastActionType
              );
            }
          }
        }
      } catch {
        // Transient network hiccup; next 1s poll will recover automatically
      }
    },

    clearOnlineError: () => set({ onlineError: null }),

    dispatch: (action) => {
      const prev = get().game;
      if (!prev) return;

      if (prev.mode === 'ONLINE') {
        if (get().onlineTransport === 'php') {
          const safeAction: GameAction =
            action.type === 'ROLL_DICE'
              ? { type: 'ROLL_DICE', playerId: action.playerId }
              : action.type === 'ROLL_TURN_ORDER'
                ? { type: 'ROLL_TURN_ORDER', playerId: action.playerId }
                : action;

          const next = applyGameAction(prev, safeAction, UKRAINE_BOARD);
          if (next === prev) return;

          const expectedVer = get().phpRoomVersion;
          phpApiCall<{
            ok: boolean;
            conflict?: boolean;
            error?: string;
            version?: number;
            gameState?: GameState;
            botDriverId?: string;
          }>('commit_game_state', {
            roomCode: prev.roomId,
            sessionToken: getOrCreateSessionToken(),
            expectedVersion: expectedVer,
            actorId: safeAction.playerId,
            actionType: safeAction.type,
            nextGameState: next,
          })
            .then(async (res) => {
              if (res.ok && res.gameState) {
                set({
                  phpRoomVersion: res.version ?? expectedVer + 1,
                  phpBotDriverId: res.botDriverId ?? get().phpBotDriverId,
                });
                applyStateTransition(get().game, res.gameState, safeAction.type);
              } else if (res.conflict && res.gameState && res.version) {
                // Concurrent update happened — rebase action once onto authoritative server state
                set({
                  phpRoomVersion: res.version,
                  phpBotDriverId: res.botDriverId ?? get().phpBotDriverId,
                });
                applyStateTransition(get().game, res.gameState);
                const rebased = applyGameAction(
                  res.gameState,
                  safeAction,
                  UKRAINE_BOARD
                );
                if (rebased !== res.gameState) {
                  const retry = await phpApiCall<{
                    ok: boolean;
                    version?: number;
                    gameState?: GameState;
                  }>('commit_game_state', {
                    roomCode: prev.roomId,
                    sessionToken: getOrCreateSessionToken(),
                    expectedVersion: res.version,
                    actorId: safeAction.playerId,
                    actionType: safeAction.type,
                    nextGameState: rebased,
                  });
                  if (retry.ok && retry.gameState) {
                    set({
                      phpRoomVersion: retry.version ?? res.version + 1,
                    });
                    applyStateTransition(
                      get().game,
                      retry.gameState,
                      safeAction.type
                    );
                  }
                }
              } else if (res.error) {
                set({ onlineError: res.error });
              }
            })
            .catch(() => {});
          return;
        }

        const socket = ensureSocketBound();
        socket.emit(
          'game_action',
          {
            roomCode: prev.roomId,
            sessionToken: getOrCreateSessionToken(),
            action,
          },
          (res) => {
            if (!res.ok) {
              set({ onlineError: res.error });
            }
          }
        );
        return;
      }

      const next = applyGameAction(prev, action, UKRAINE_BOARD);
      if (next === prev) return;
      applyStateTransition(prev, next, action.type);
    },

    advanceTokenStep: () => {
      const { movingToken, game } = get();
      if (!movingToken || !game) return;
      const nextIdx = movingToken.stepIndex + 1;
      if (nextIdx >= movingToken.path.length) return;

      const prevCell = movingToken.path[movingToken.stepIndex];
      const nextCell = movingToken.path[nextIdx];

      if (nextCell !== prevCell) {
        soundFX.playStep();
        const mover = game.players.find((p) => p.id === movingToken.playerId);
        if (nextCell === 0 && mover && !mover.inJail) {
          soundFX.playMoney();
        }
      }

      set({
        movingToken: {
          ...movingToken,
          stepIndex: nextIdx,
        },
        selectedCellId: nextCell,
      });
    },

    finishTokenMovement: () => {
      const { movingToken, game } = get();
      if (!movingToken || !game) {
        set({ movingToken: null });
        return;
      }
      if (game.phase === 'DEBT_RESOLUTION') {
        soundFX.playAlert();
      }
      const finalCell = game.activeAuction
        ? game.activeAuction.cellId
        : movingToken.path[movingToken.path.length - 1];
      set({
        movingToken: null,
        selectedCellId: finalCell,
      });
    },

    selectCell: (cellId) => set({ selectedCellId: cellId }),

    setHighlightedCellIds: (cellIds) => set({ highlightedCellIds: cellIds }),

    setRollRangeCells: (cells) => set({ rollRangeCells: cells }),

    setTurnSecondsLeft: (seconds) => set({ turnSecondsLeft: seconds }),

    openTradeModal: (partnerId) =>
      set({
        isTradeModalOpen: true,
        isCounterTradeMode: false,
        tradePartnerId: partnerId ?? null,
      }),

    openCounterTradeModal: () =>
      set({
        isTradeModalOpen: true,
        isCounterTradeMode: true,
        tradePartnerId: null,
      }),

    closeTradeModal: () =>
      set({
        isTradeModalOpen: false,
        isCounterTradeMode: false,
        tradePartnerId: null,
      }),

    openRulesModal: () => set({ isRulesModalOpen: true }),

    closeRulesModal: () => set({ isRulesModalOpen: false }),

    openHotkeysModal: () => set({ isHotkeysModalOpen: true }),

    closeHotkeysModal: () => set({ isHotkeysModalOpen: false }),

    toggleHotkeysModal: () =>
      set((s) => ({ isHotkeysModalOpen: !s.isHotkeysModalOpen })),

    toggleSound: () =>
      set((s) => {
        const nextVal = !s.soundEnabled;
        soundFX.enabled = nextVal;
        return { soundEnabled: nextVal };
      }),

    setSoundVolume: (vol) => {
      soundFX.setVolume(vol);
      if (vol > 0 && !soundFX.enabled) {
        soundFX.enabled = true;
      }
      set({ soundVolume: soundFX.volume, soundEnabled: vol > 0 });
    },

    toggleRentHeatmap: () =>
      set((s) => ({ showRentHeatmap: !s.showRentHeatmap })),

    cycleBoardTheme: () =>
      set((s) => {
        const order: BoardTheme[] = ['dark', 'classic', 'light'];
        const nextTheme =
          order[(order.indexOf(s.boardTheme) + 1) % order.length];
        persistBoardTheme(nextTheme);
        return { boardTheme: nextTheme };
      }),

    setBotSpeed: (ms) => set({ botSpeedMs: ms }),

    setPlayerAnimSpeed: (ms) => {
      persistPlayerAnimSpeed(ms);
      set({ playerAnimSpeedMs: ms });
    },

    toggleAnimations: () =>
      set((s) => {
        const nextVal = !s.animationsEnabled;
        persistAnimationsEnabled(nextVal);
        return {
          animationsEnabled: nextVal,
          movingToken: nextVal ? s.movingToken : null,
          balanceDeltas: nextVal ? s.balanceDeltas : [],
        };
      }),
  };
});
