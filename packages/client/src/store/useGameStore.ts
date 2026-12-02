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

export interface TokenMovement {
  playerId: string;
  path: number[];
  stepIndex: number;
  stepDurationMs: number;
}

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

function buildMovementPath(prev: GameState, next: GameState): number[] {
  const prevPlayer = prev.players[prev.turnIndex];
  const nextPlayer = next.players[prev.turnIndex];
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

export const useGameStore = create<GameStore>((set, get) => ({
  game: null,
  hasSavedGame: Boolean(loadSavedGame()),
  selectedCellId: 0,
  movingToken: null,
  isTradeModalOpen: false,
  tradePartnerId: null,
  isRulesModalOpen: false,
  soundEnabled: true,
  botSpeedMs: 650,

  startNewGame: (players, settings) => {
    const newGame = createInitialGameState(players, settings, UKRAINE_BOARD);
    persistGame(newGame);
    set({
      game: newGame,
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
        selectedCellId: activePos,
        movingToken: null,
      });
    }
  },

  exitToMenu: () => {
    set({ game: null, movingToken: null, isTradeModalOpen: false });
  },

  clearSavedGame: () => {
    persistGame(null);
    set({ game: null, movingToken: null, hasSavedGame: false });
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

  dispatch: (action) => {
    const prev = get().game;
    if (!prev) return;

    const next = applyGameAction(prev, action, UKRAINE_BOARD);
    if (next === prev) return;

    let nextMovingToken: TokenMovement | null = null;
    let nextSelectedCell = get().selectedCellId;

    if (action.type === 'ROLL_DICE') {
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
            : Math.max(60, Math.min(baseStepMs, Math.floor(1800 / stepsCount)));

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
      // Non-dice contextual audio feedback
      if (next.phase === 'GAME_OVER' && prev.phase !== 'GAME_OVER') {
        soundFX.playWin();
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

      if (next.activeAuction) {
        nextSelectedCell = next.activeAuction.cellId;
      }
    }

    persistGame(next);
    set({
      game: next,
      hasSavedGame: true,
      selectedCellId: nextSelectedCell,
      movingToken: nextMovingToken,
    });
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

  closeTradeModal: () => set({ isTradeModalOpen: false, tradePartnerId: null }),

  openRulesModal: () => set({ isRulesModalOpen: true }),

  closeRulesModal: () => set({ isRulesModalOpen: false }),

  toggleSound: () =>
    set((s) => {
      const nextVal = !s.soundEnabled;
      soundFX.enabled = nextVal;
      return { soundEnabled: nextVal };
    }),

  setBotSpeed: (ms) => set({ botSpeedMs: ms }),
}));
