import { describe, expect, it } from 'vitest';
import {
  applyGameAction,
  calculateRent,
  canBuildHouse,
  computeNextBotAction,
  createInitialGameState,
  UKRAINE_BOARD,
} from '../index';

const SAMPLE_PLAYERS = [
  { name: 'Олена', color: '#EF4444', avatar: 'car', isBot: false },
  { name: 'Богдан', color: '#3B82F6', avatar: 'ship', isBot: true },
  { name: 'Софія', color: '#10B981', avatar: 'plane', isBot: true },
];

describe('Monopoly Ukraine Engine (@monopoly/shared)', () => {
  it('has valid 40-cell Ukraine board configuration', () => {
    expect(UKRAINE_BOARD.cells).toHaveLength(40);
    expect(UKRAINE_BOARD.cells.map((c) => c.id)).toEqual(
      Array.from({ length: 40 }, (_, i) => i)
    );
    expect(UKRAINE_BOARD.cells[1].name).toBe('Ужгород');
    expect(UKRAINE_BOARD.cells[39].name).toBe('Київ');
  });

  it('determines turn order from highest to lowest dice roll including tie-breakers', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    expect(state.phase).toBe('TURN_ORDER_ROLL');
    expect(state.turnOrder?.currentRollerId).toBe('p-1');

    // Round 1: p-1 rolls 3+4=7, p-2 rolls 5+2=7 (tie!), p-3 rolls 1+2=3 (lowest -> last)
    state = applyGameAction(state, {
      type: 'ROLL_TURN_ORDER',
      playerId: 'p-1',
      forcedDice: [3, 4],
    });
    state = applyGameAction(state, {
      type: 'ROLL_TURN_ORDER',
      playerId: 'p-2',
      forcedDice: [5, 2],
    });
    state = applyGameAction(state, {
      type: 'ROLL_TURN_ORDER',
      playerId: 'p-3',
      forcedDice: [1, 2],
    });

    // Tie-breaker round between p-1 and p-2 (p-3 already locked at bottom)
    expect(state.phase).toBe('TURN_ORDER_ROLL');
    expect(state.turnOrder?.isFinalized).toBe(false);
    expect(state.turnOrder?.round).toBe(2);
    expect(state.turnOrder?.currentRollerId).toBe('p-1');

    // p-1 rolls 2+3=5, p-2 rolls 6+5=11 -> p-2 wins 1st, p-1 is 2nd, p-3 is 3rd (last)
    state = applyGameAction(state, {
      type: 'ROLL_TURN_ORDER',
      playerId: 'p-1',
      forcedDice: [2, 3],
    });
    state = applyGameAction(state, {
      type: 'ROLL_TURN_ORDER',
      playerId: 'p-2',
      forcedDice: [6, 5],
    });

    expect(state.turnOrder?.isFinalized).toBe(true);
    expect(state.players.map((p) => p.id)).toEqual(['p-2', 'p-1', 'p-3']);

    // First player (p-2) starts Turn 1
    state = applyGameAction(state, {
      type: 'START_FIRST_TURN',
      playerId: 'p-2',
    });
    expect(state.phase).toBe('ROLL_DICE');
    expect(state.players[state.turnIndex].id).toBe('p-2');
  });

  it('handles buying a city and starting an auction on decline', () => {
    let state = createInitialGameState(
      SAMPLE_PLAYERS,
      undefined,
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    // Player 1 rolls 1 + 2 = 3 -> lands on Чернівці (price 60)
    state = applyGameAction(state, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [1, 2],
    });
    expect(state.players[0].position).toBe(3);
    expect(state.phase).toBe('BUY_DECISION');

    // Player 1 declines -> triggers AUCTION
    state = applyGameAction(state, {
      type: 'DECLINE_PROPERTY',
      playerId: 'p-1',
    });
    expect(state.phase).toBe('AUCTION');
    expect(state.activeAuction?.cellId).toBe(3);
    expect(state.activeAuction?.currentBidderId).toBe('p-1');

    // p-1 passes, p-2 bids 30, p-3 passes -> p-2 wins Чернівці for 30 ₴
    state = applyGameAction(state, { type: 'AUCTION_PASS', playerId: 'p-1' });
    state = applyGameAction(state, {
      type: 'AUCTION_BID',
      playerId: 'p-2',
      amount: 30,
    });
    state = applyGameAction(state, { type: 'AUCTION_PASS', playerId: 'p-3' });

    expect(state.phase).toBe('MANAGEMENT');
    expect(state.properties[3].ownerId).toBe('p-2');
    expect(state.players[1].balance).toBe(1470);
  });

  it('enforces Even Build Rule and doubles rent on unbuilt monopoly', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS);
    // Give p-1 both brown streets: Ужгород (1) and Чернівці (3)
    state.properties[1].ownerId = 'p-1';
    state.properties[3].ownerId = 'p-1';
    state.phase = 'MANAGEMENT';

    // Double rent when 0 houses on monopoly
    expect(calculateRent(state, UKRAINE_BOARD, 3, 7)).toBe(8); // base 4 * 2

    // Build 1 house on Ужгород
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 1).ok).toBe(true);
    state = applyGameAction(state, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 1,
    });
    expect(state.properties[1].houses).toBe(1);

    // Cannot build 2nd house on Ужгород until Чернівці has 1 house
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 1).ok).toBe(false);
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 3).ok).toBe(true);
  });

  it('enforces ON_LANDING house build mode only when standing on the target street', () => {
    let state = createInitialGameState(SAMPLE_PLAYERS, {
      houseBuildMode: 'ON_LANDING',
    });
    // p-1 owns brown monopoly: Ужгород (1) and Чернівці (3)
    state.properties[1].ownerId = 'p-1';
    state.properties[3].ownerId = 'p-1';
    state.players[0].position = 3; // standing on Чернівці (3)
    state.phase = 'MANAGEMENT';

    // Cannot build on Ужгород (1) while standing on Чернівці (3)
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 1).ok).toBe(false);

    // Can build on Чернівці (3) while standing on it, even multiple levels without waiting for Ужгород
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 3).ok).toBe(true);
    state = applyGameAction(state, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 3,
    });
    expect(state.properties[3].houses).toBe(1);
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 3).ok).toBe(true);
    state = applyGameAction(state, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 3,
    });
    expect(state.properties[3].houses).toBe(2);
  });

  it('sends player to Jail after 3 consecutive doubles', () => {
    let state = createInitialGameState(
      SAMPLE_PLAYERS,
      undefined,
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );

    // 1st double: 3+3 -> Тернопіль (6)
    state = applyGameAction(state, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [3, 3],
    });
    state = applyGameAction(state, { type: 'BUY_PROPERTY', playerId: 'p-1' });
    state = applyGameAction(state, { type: 'END_TURN', playerId: 'p-1' });
    expect(state.turnIndex).toBe(0); // extra turn!

    // 2nd double: 2+2 -> В'язниця (just visiting, 10)
    state = applyGameAction(state, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [2, 2],
    });
    expect(state.players[0].inJail).toBe(false);
    state = applyGameAction(state, { type: 'END_TURN', playerId: 'p-1' });

    // 3rd double -> straight to Jail!
    state = applyGameAction(state, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [4, 4],
    });
    expect(state.players[0].inJail).toBe(true);
    expect(state.players[0].position).toBe(10);
    expect(state.canRollAgain).toBe(false);
  });

  it('handles DEBT_RESOLUTION, asset liquidation, and BANKRUPTCY -> GAME_OVER', () => {
    let state = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      undefined,
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    // p-2 owns Київ (39) with a hotel (rent 2000) and Буковель (37)
    state.properties[37] = { ownerId: 'p-2', houses: 5, isMortgaged: false };
    state.properties[39] = { ownerId: 'p-2', houses: 5, isMortgaged: false };
    // p-1 is at 37 with 500 ₴ and owns Ужгород (1)
    state.players[0].position = 37;
    state.players[0].balance = 500;
    state.properties[1].ownerId = 'p-1';

    // p-1 rolls 1+1 -> lands on Київ (39), owes 2000 ₴ to p-2
    state = applyGameAction(state, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [1, 1],
    });
    expect(state.phase).toBe('DEBT_RESOLUTION');
    expect(state.pendingDebt?.amount).toBe(2000);

    // p-1 mortgages Ужгород (+30 ₴), still insufficient, declares bankruptcy
    state = applyGameAction(state, {
      type: 'MORTGAGE_PROPERTY',
      playerId: 'p-1',
      cellId: 1,
    });
    expect(state.players[0].balance).toBe(530);

    state = applyGameAction(state, {
      type: 'DECLARE_BANKRUPTCY',
      playerId: 'p-1',
    });
    expect(state.players[0].isBankrupt).toBe(true);
    expect(state.properties[1].ownerId).toBe('p-2');
    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerId).toBe('p-2');
  });

  it('simulates 250 autonomous bot actions without stalling or errors', () => {
    let state = createInitialGameState([
      {
        name: 'Бот Тарас',
        color: '#EF4444',
        avatar: 'car',
        isBot: true,
        botPersonality: 'aggressive',
      },
      {
        name: 'Бот Леся',
        color: '#3B82F6',
        avatar: 'crown',
        isBot: true,
        botPersonality: 'balanced',
      },
      {
        name: 'Бот Григорій',
        color: '#F59E0B',
        avatar: 'ship',
        isBot: true,
        botPersonality: 'cautious',
      },
    ]);

    for (let step = 0; step < 250; step++) {
      if (state.phase === 'GAME_OVER') break;
      const action = computeNextBotAction(state, UKRAINE_BOARD);
      expect(action).not.toBeNull();
      const next = applyGameAction(state, action!, UKRAINE_BOARD);
      expect(next).not.toBe(state);
      state = next;
    }

    expect(state.turnNumber).toBeGreaterThan(15);
  });
});
