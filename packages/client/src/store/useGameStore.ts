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
import {
  getOrCreateSessionToken,
  getSocket,
  TypedSocket,
} from '../adapters/socketClient';

const STORAGE_KEY = 'monopoly_ukraine_saved_game_v1';
const ONLINE_ROOM_KEY = 'monopoly_ukraine_online_room_v1';

export interface TokenMovement {
  playerId: string;
  path: number[];
  stepIndex: number;
  stepDurationMs: number;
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

function persistGame(state: GameState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(STORAGE_KEY);
    } else if (state.mode === 'LOCAL') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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

  // Stayed inside Jail (failed roll)
  if (prevPlayer.inJail && nextPlayer.inJail) {
    return [];
  }

  // 3rd failed Jail attempt without 50 ₴ cash (position stayed 10, debt created)
  if (
    prevPlayer.inJail &&
    nextPlayer.position === startPos &&
    next.phase === 'DEBT_RESOLUTION'
  ) {
    return [];
  }

  // 3rd consecutive double outside Jail -> sent straight to Jail (10)
  if (
    !prevPlayer.inJail &&
    d1 === d2 &&
    prev.doublesStreak >= 2 &&
    nextPlayer.inJail
  ) {
    return startPos === 10 ? [] : [startPos, 10];
  }

  // Step-by-step clockwise walk for `diceSum` cells
  const path: number[] = [startPos];
  for (let s = 1; s <= diceSum; s++) {
    path.push((startPos + s) % 40);
  }
  const landedPos = (startPos + diceSum) % 40;

  // Secondary movement after landing (Go To Jail cell, or Chance/Chest card)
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

interface GameStore {
  game: GameState | null;
  hasSavedGame: boolean;
  selectedCellId: number;
  movingToken: TokenMovement | null;
  isTradeModalOpen: boolean;
  tradePartnerId: string | null;
  isRulesModalOpen: boolean;
  soundEnabled: boolean;
  botSpeedMs: number;

  // Online Multiplayer State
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
  clearOnlineError: () => void;

  dispatch: (action: GameAction) => void;
  advanceTokenStep: () => void;
  finishTokenMovement: () => void;
  selectCell: (cellId: number) => void;
  openTradeModal: (partnerId?: string) => void;
  closeTradeModal: () => void;
  openRulesModal: () => void;
  closeRulesModal: () => void;
  toggleSound: () => void;
  setBotSpeed: (ms: number) => void;
}

let listenersAttached = false;

export const useGameStore = create<GameStore>((set, get) => {
  function applyStateTransition(
    prev: GameState | null,
    next: GameState,
    actionType?: GameAction['type']
  ): void {
    let nextMovingToken: TokenMovement | null = null;
    let nextSelectedCell = get().selectedCellId;

    if (prev && actionType === 'ROLL_DICE') {
      soundFX.playDice();
      const path = buildMovementPath(prev, next);
      const roller = prev.players[prev.turnIndex];

      if (path.length >= 2 && roller) {
        const stepsCount = path.length - 1;
        const { botSpeedMs } = get();
        const baseStepMs = roller.isBot
          ? botSpeedMs <= 350
            ? 80
            : botSpeedMs <= 700
              ? 115
              : 140
          : 145;
        const stepDurationMs =
          stepsCount === 1
            ? 340
            : Math.max(
                60,
                Math.min(baseStepMs, Math.floor(1800 / stepsCount))
              );

        nextMovingToken = {
          playerId: roller.id,
          path,
          stepIndex: 0,
          stepDurationMs,
        };
        nextSelectedCell = path[0];
      } else {
        if (next.phase === 'DEBT_RESOLUTION') {
          soundFX.playAlert();
        }
        const activePlayer = next.players[next.turnIndex];
        if (activePlayer) nextSelectedCell = activePlayer.position;
      }
    } else {
      if (prev && next.phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
        soundFX.playWin();
      } else if (
        actionType === 'BUY_PROPERTY' ||
        actionType === 'BUILD_HOUSE' ||
        actionType === 'ACCEPT_TRADE'
      ) {
        soundFX.playBuy();
      } else if (actionType === 'AUCTION_BID') {
        soundFX.playAuction();
      } else if (actionType === 'PAY_PENDING_DEBT') {
        soundFX.playMoney();
      } else if (actionType === 'DECLARE_BANKRUPTCY') {
        soundFX.playAlert();
      }

      if (next.activeAuction) {
        nextSelectedCell = next.activeAuction.cellId;
      } else if (!prev) {
        nextSelectedCell = next.players[next.turnIndex]?.position ?? 0;
      }
    }

    if (next.mode === 'LOCAL') {
      persistGame(next);
    }

    set({
      game: next,
      hasSavedGame: next.mode === 'LOCAL' ? true : get().hasSavedGame,
      selectedCellId: nextSelectedCell,
      movingToken: nextMovingToken,
    });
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
        set({
          isConnectingOnline: false,
          onlineError:
            'Не вдалося з’єднатися з онлайн-сервером. Переконайтеся, що сервер запущено (./start.sh).',
        });
      });
    }
    return socket;
  }

  return {
    game: null,
    hasSavedGame: Boolean(loadSavedGame()),
    selectedCellId: 0,
    movingToken: null,
    isTradeModalOpen: false,
    tradePartnerId: null,
    isRulesModalOpen: false,
    soundEnabled: true,
    botSpeedMs: 650,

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

    // --- ONLINE MULTIPLAYER METHODS ---
    createOnlineRoom: (profile) => {
      const socket = ensureSocketBound();
      set({ isConnectingOnline: true, onlineError: null });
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

    joinOnlineRoom: (roomCode, profile) => {
      const clean = roomCode.trim();
      if (!clean) {
        set({ onlineError: 'Введіть 4-значний код кімнати' });
        return;
      }
      const socket = ensureSocketBound();
      set({ isConnectingOnline: true, onlineError: null });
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
            // Clear ?room= URL param cleanly without reloading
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

    reconnectOnlineRoom: (explicitCode) => {
      const code = explicitCode || get().savedOnlineRoomCode;
      if (!code) return;
      const socket = ensureSocketBound();
      set({ isConnectingOnline: true, onlineError: null });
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
      if (code) {
        const socket = ensureSocketBound();
        socket.emit('leave_room', {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
        });
      }
      persistOnlineRoom(null);
      set({
        onlineLobby: null,
        myPlayerId: null,
        savedOnlineRoomCode: null,
        game: get().game?.mode === 'ONLINE' ? null : get().game,
        onlineError: null,
      });
    },

    updateOnlineProfile: (patch) => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      ensureSocketBound().emit('lobby_update_profile', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        ...patch,
      });
    },

    addOnlineBot: () => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      ensureSocketBound().emit('lobby_add_bot', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
      });
    },

    updateOnlineBot: (botPlayerId, patch) => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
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
      ensureSocketBound().emit('lobby_remove_seat', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        targetPlayerId,
      });
    },

    updateOnlineSettings: (settings) => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      ensureSocketBound().emit('lobby_update_settings', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        settings,
      });
    },

    startOnlineGame: () => {
      const code = get().onlineLobby?.roomCode;
      if (!code) return;
      ensureSocketBound().emit(
        'lobby_start_game',
        {
          roomCode: code,
          sessionToken: getOrCreateSessionToken(),
        },
        (res) => {
          if (!res.ok) {
            set({ onlineError: res.error });
          }
        }
      );
    },

    toggleHostBotTakeover: (targetPlayerId) => {
      const code = get().game?.roomId || get().onlineLobby?.roomCode;
      if (!code) return;
      ensureSocketBound().emit('host_toggle_bot_takeover', {
        roomCode: code,
        sessionToken: getOrCreateSessionToken(),
        targetPlayerId,
      });
    },

    clearOnlineError: () => set({ onlineError: null }),

    dispatch: (action) => {
      const prev = get().game;
      if (!prev) return;

      if (prev.mode === 'ONLINE') {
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

    openTradeModal: (partnerId) =>
      set({
        isTradeModalOpen: true,
        tradePartnerId: partnerId ?? null,
      }),

    closeTradeModal: () =>
      set({ isTradeModalOpen: false, tradePartnerId: null }),

    openRulesModal: () => set({ isRulesModalOpen: true }),

    closeRulesModal: () => set({ isRulesModalOpen: false }),

    toggleSound: () =>
      set((s) => {
        const nextVal = !s.soundEnabled;
        soundFX.enabled = nextVal;
        return { soundEnabled: nextVal };
      }),

    setBotSpeed: (ms) => set({ botSpeedMs: ms }),
  };
});
