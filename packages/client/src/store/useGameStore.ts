import { create } from 'zustand';
import {
  applyGameAction,
  createInitialGameState,
  GameAction,
  GameSettings,
  GameState,
  PlayerSetupInput,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { soundFX } from '../utils/sound';

const STORAGE_KEY = 'monopoly_ukraine_saved_game_v1';

function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed && Array.isArray(parsed.players) && parsed.properties) {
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
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface GameStore {
  game: GameState | null;
  hasSavedGame: boolean;
  selectedCellId: number;
  isTradeModalOpen: boolean;
  tradePartnerId: string | null;
  soundEnabled: boolean;
  botSpeedMs: number;

  startNewGame: (
    players: PlayerSetupInput[],
    settings: Partial<GameSettings>
  ) => void;
  resumeSavedGame: () => void;
  exitToMenu: () => void;
  clearSavedGame: () => void;
  importGameJson: (jsonText: string) => boolean;
  exportGameJson: () => string | null;

  dispatch: (action: GameAction) => void;
  selectCell: (cellId: number) => void;
  openTradeModal: (partnerId?: string) => void;
  closeTradeModal: () => void;
  toggleSound: () => void;
  setBotSpeed: (ms: number) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: null,
  hasSavedGame: Boolean(loadSavedGame()),
  selectedCellId: 0,
  isTradeModalOpen: false,
  tradePartnerId: null,
  soundEnabled: true,
  botSpeedMs: 650,

  startNewGame: (players, settings) => {
    const newGame = createInitialGameState(players, settings, UKRAINE_BOARD);
    persistGame(newGame);
    set({
      game: newGame,
      hasSavedGame: true,
      selectedCellId: 0,
      isTradeModalOpen: false,
    });
  },

  resumeSavedGame: () => {
    const saved = loadSavedGame();
    if (saved) {
      const activePos = saved.players[saved.turnIndex]?.position ?? 0;
      set({
        game: saved,
        selectedCellId: activePos,
      });
    }
  },

  exitToMenu: () => {
    set({ game: null, isTradeModalOpen: false });
  },

  clearSavedGame: () => {
    persistGame(null);
    set({ game: null, hasSavedGame: false });
  },

  importGameJson: (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText) as GameState;
      if (!parsed || !Array.isArray(parsed.players) || !parsed.properties) {
        return false;
      }
      persistGame(parsed);
      set({
        game: parsed,
        hasSavedGame: true,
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

  dispatch: (action) => {
    const prev = get().game;
    if (!prev) return;

    const next = applyGameAction(prev, action, UKRAINE_BOARD);
    if (next === prev) return;

    // Trigger contextual audio feedback
    if (next.phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
      soundFX.playWin();
    } else if (action.type === 'ROLL_DICE') {
      soundFX.playDice();
      if (next.phase === 'DEBT_RESOLUTION') {
        soundFX.playAlert();
      }
    } else if (
      action.type === 'BUY_PROPERTY' ||
      action.type === 'BUILD_HOUSE' ||
      action.type === 'ACCEPT_TRADE'
    ) {
      soundFX.playBuy();
    } else if (action.type === 'AUCTION_BID') {
      soundFX.playAuction();
    } else if (action.type === 'PAY_PENDING_DEBT') {
      soundFX.playMoney();
    } else if (action.type === 'DECLARE_BANKRUPTCY') {
      soundFX.playAlert();
    }

    // Automatically focus inspected cell when active player moves or auction starts
    let nextSelectedCell = get().selectedCellId;
    if (action.type === 'ROLL_DICE') {
      const activePlayer = next.players[next.turnIndex];
      if (activePlayer) nextSelectedCell = activePlayer.position;
    } else if (next.activeAuction) {
      nextSelectedCell = next.activeAuction.cellId;
    }

    persistGame(next);
    set({
      game: next,
      hasSavedGame: true,
      selectedCellId: nextSelectedCell,
    });
  },

  selectCell: (cellId) => set({ selectedCellId: cellId }),

  openTradeModal: (partnerId) =>
    set({
      isTradeModalOpen: true,
      tradePartnerId: partnerId ?? null,
    }),

  closeTradeModal: () => set({ isTradeModalOpen: false, tradePartnerId: null }),

  toggleSound: () =>
    set((s) => {
      const nextVal = !s.soundEnabled;
      soundFX.enabled = nextVal;
      return { soundEnabled: nextVal };
    }),

  setBotSpeed: (ms) => set({ botSpeedMs: ms }),
}));
