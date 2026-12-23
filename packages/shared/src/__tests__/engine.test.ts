import { describe, expect, it } from 'vitest';
import {
  applyGameAction,
  calculateRent,
  canBuildGroupHouse,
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

  it('enforces ON_LANDING house build mode and ONE_PER_CELL / ONE_PER_TURN / UNLIMITED limits', () => {
    // 1. Default ONE_PER_CELL with ON_LANDING: at most 1 house on the landed cell per turn
    let state = createInitialGameState(SAMPLE_PLAYERS, {
      houseBuildMode: 'ON_LANDING',
    });
    state.properties[1].ownerId = 'p-1';
    state.properties[3].ownerId = 'p-1';
    state.players[0].position = 3; // standing on Чернівці (3)
    state.phase = 'MANAGEMENT';

    // Cannot build on Ужгород (1) while standing on Чернівці (3)
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 1).ok).toBe(false);

    // Build 1st house on Чернівці (3) -> allowed
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 3).ok).toBe(true);
    state = applyGameAction(state, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 3,
    });
    expect(state.properties[3].houses).toBe(1);

    // 2nd house on Чернівці (3) in the SAME turn -> blocked by ONE_PER_CELL!
    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 3).ok).toBe(false);

    // 2. UNLIMITED with ON_LANDING: allows multiple levels in one turn
    let unlimitedState = createInitialGameState(SAMPLE_PLAYERS, {
      houseBuildMode: 'ON_LANDING',
      houseBuildLimit: 'UNLIMITED',
    });
    unlimitedState.properties[1].ownerId = 'p-1';
    unlimitedState.properties[3].ownerId = 'p-1';
    unlimitedState.players[0].position = 3;
    unlimitedState.phase = 'MANAGEMENT';

    unlimitedState = applyGameAction(unlimitedState, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 3,
    });
    unlimitedState = applyGameAction(unlimitedState, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 3,
    });
    expect(unlimitedState.properties[3].houses).toBe(2);

    // 3. ONE_PER_CELL with ANYWHERE: allows 1 house on each street of monopoly, blocks 2nd wave in same turn
    let perCellState = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { houseBuildMode: 'ANYWHERE', houseBuildLimit: 'ONE_PER_CELL' },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    perCellState.properties[1].ownerId = 'p-1';
    perCellState.properties[3].ownerId = 'p-1';
    perCellState.phase = 'MANAGEMENT';

    perCellState = applyGameAction(perCellState, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 1,
    });
    perCellState = applyGameAction(perCellState, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 3,
    });
    expect(perCellState.properties[1].houses).toBe(1);
    expect(perCellState.properties[3].houses).toBe(1);
    // Even though houses are now even (1 and 1), building a 2nd house on cell 1 in the same turn is blocked
    expect(canBuildHouse(perCellState, UKRAINE_BOARD, 'p-1', 1).ok).toBe(false);

    // Advance turn to p-2 and back to p-1 -> per-turn limit resets!
    perCellState = applyGameAction(perCellState, {
      type: 'END_TURN',
      playerId: 'p-1',
    });
    perCellState = applyGameAction(perCellState, {
      type: 'ROLL_DICE',
      playerId: 'p-2',
      forcedDice: [1, 3],
    });
    perCellState = applyGameAction(perCellState, {
      type: 'END_TURN',
      playerId: 'p-2',
    });
    perCellState = applyGameAction(perCellState, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [1, 3],
    });
    expect(canBuildHouse(perCellState, UKRAINE_BOARD, 'p-1', 1).ok).toBe(true);

    // 4. ONE_PER_TURN: allows only 1 house across the entire board per turn
    let perTurnState = createInitialGameState(SAMPLE_PLAYERS, {
      houseBuildMode: 'ANYWHERE',
      houseBuildLimit: 'ONE_PER_TURN',
    });
    perTurnState.properties[1].ownerId = 'p-1';
    perTurnState.properties[3].ownerId = 'p-1';
    perTurnState.phase = 'MANAGEMENT';

    perTurnState = applyGameAction(perTurnState, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 1,
    });
    expect(perTurnState.properties[1].houses).toBe(1);
    // Sibling street Чернівці (3) is also blocked until next turn
    expect(canBuildHouse(perTurnState, UKRAINE_BOARD, 'p-1', 3).ok).toBe(false);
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

  it('respects jailRentRule setting (COLLECT vs FREEZE when owner is in Jail)', () => {
    // 1. COLLECT (classic): owner in Jail still collects full rent
    let collectState = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { jailRentRule: 'COLLECT' },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    collectState.properties[3].ownerId = 'p-2'; // Чернівці (base rent 4 ₴)
    collectState.players[1].inJail = true;
    collectState.players[1].position = 10;

    expect(calculateRent(collectState, UKRAINE_BOARD, 3, 3)).toBe(4);
    collectState = applyGameAction(collectState, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [1, 2],
    });
    expect(collectState.players[0].balance).toBe(1496);
    expect(collectState.players[1].balance).toBe(1504);

    // 2. FREEZE: owner in Jail collects 0 ₴ until released
    let freezeState = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { jailRentRule: 'FREEZE' },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    freezeState.properties[3].ownerId = 'p-2'; // Чернівці
    freezeState.players[1].inJail = true;
    freezeState.players[1].position = 10;

    expect(calculateRent(freezeState, UKRAINE_BOARD, 3, 3)).toBe(0);
    freezeState = applyGameAction(freezeState, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [1, 2],
    });
    expect(freezeState.players[0].balance).toBe(1500);
    expect(freezeState.players[1].balance).toBe(1500);
    expect(freezeState.phase).toBe('MANAGEMENT');

    // Once p-2 is out of Jail, rent is collected normally again
    freezeState.players[1].inJail = false;
    expect(calculateRent(freezeState, UKRAINE_BOARD, 3, 3)).toBe(4);
  });

  it('supports COUNTER_TRADE with jail-free cards and bot counter-offers', () => {
    let state = createInitialGameState(
      [
        SAMPLE_PLAYERS[0],
        {
          name: 'Бот Тарас',
          color: '#3B82F6',
          avatar: 'crown',
          isBot: true,
          botPersonality: 'balanced',
        },
      ],
      undefined,
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    state.phase = 'MANAGEMENT';
    state.properties[1].ownerId = 'p-1'; // Ужгород (60 ₴)
    state.properties[6].ownerId = 'p-2'; // Тернопіль (100 ₴)
    state.players[0].jailFreeCards = 1;
    state.players[1].jailFreeCards = 1;

    // p-1 proposes slightly underpriced offer for Тернопіль (100 ₴)
    state = applyGameAction(state, {
      type: 'PROPOSE_TRADE',
      playerId: 'p-1',
      offer: {
        toPlayerId: 'p-2',
        offerCash: 100,
        requestCash: 0,
        offerPropertyIds: [],
        requestPropertyIds: [6],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    expect(state.phase).toBe('TRADE_OFFER');
    expect(state.activeTrade?.counterCount).toBe(0);

    // Bot should send a COUNTER_TRADE asking for slightly more cash
    const botReply = computeNextBotAction(state, UKRAINE_BOARD);
    expect(botReply?.type).toBe('COUNTER_TRADE');
    state = applyGameAction(state, botReply!, UKRAINE_BOARD);
    expect(state.phase).toBe('TRADE_OFFER');
    expect(state.activeTrade?.fromPlayerId).toBe('p-2');
    expect(state.activeTrade?.toPlayerId).toBe('p-1');
    expect(state.activeTrade?.counterCount).toBe(1);
    expect(state.activeTrade!.requestCash).toBeGreaterThan(100);

    // p-1 counters back including their Jail Free Card
    state = applyGameAction(state, {
      type: 'COUNTER_TRADE',
      playerId: 'p-1',
      offer: {
        toPlayerId: 'p-2',
        offerCash: 120,
        requestCash: 0,
        offerPropertyIds: [],
        requestPropertyIds: [6],
        offerJailCards: 1,
        requestJailCards: 0,
      },
    });
    expect(state.activeTrade?.counterCount).toBe(2);
    expect(state.activeTrade?.offerJailCards).toBe(1);

    // Bot accepts the sweetened offer
    const botFinal = computeNextBotAction(state, UKRAINE_BOARD);
    expect(botFinal?.type).toBe('ACCEPT_TRADE');
    state = applyGameAction(state, botFinal!, UKRAINE_BOARD);
    expect(state.phase).toBe('MANAGEMENT');
    expect(state.properties[6].ownerId).toBe('p-1');
    expect(state.players[0].jailFreeCards).toBe(0);
    expect(state.players[1].jailFreeCards).toBe(2);
  });

  it('supports Fast Mode: starter cities without initial monopolies and hotel after 3 houses', () => {
    let state = createInitialGameState(
      SAMPLE_PLAYERS,
      { fastMode: true, houseBuildLimit: 'UNLIMITED' },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );

    // 3 players => 3 random streets each, no player starts with a complete color monopoly
    for (const p of state.players) {
      const owned = UKRAINE_BOARD.cells.filter(
        (c) => c.type === 'STREET' && state.properties[c.id]?.ownerId === p.id
      );
      expect(owned.length).toBe(3);
    }

    // Give p-1 the brown monopoly (1, 3) with 3 houses each and verify 4th build becomes Hotel (5)
    state.properties[1] = { ownerId: 'p-1', houses: 3, isMortgaged: false };
    state.properties[3] = { ownerId: 'p-1', houses: 3, isMortgaged: false };
    state.bankHousesLeft = 26;
    state.bankHotelsLeft = 12;
    state.phase = 'MANAGEMENT';

    expect(canBuildHouse(state, UKRAINE_BOARD, 'p-1', 1).ok).toBe(true);
    state = applyGameAction(state, {
      type: 'BUILD_HOUSE',
      playerId: 'p-1',
      cellId: 1,
    });
    expect(state.properties[1].houses).toBe(5); // Hotel!
    expect(state.bankHotelsLeft).toBe(11);
    expect(state.bankHousesLeft).toBe(29); // +3 houses returned

    // Selling hotel in Fast Mode downgrades back to 3 houses
    state = applyGameAction(state, {
      type: 'SELL_HOUSE',
      playerId: 'p-1',
      cellId: 1,
    });
    expect(state.properties[1].houses).toBe(3);
    expect(state.bankHotelsLeft).toBe(12);
    expect(state.bankHousesLeft).toBe(26);
  });

  it('supports BUILD_GROUP_HOUSE for upgrading an entire monopoly in one action', () => {
    let state = createInitialGameState(
      SAMPLE_PLAYERS,
      { houseBuildLimit: 'ONE_PER_CELL' },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    // Give p-1 lightBlue monopoly (6, 8, 9), houseCost = 50 each -> 150 total
    state.properties[6].ownerId = 'p-1';
    state.properties[8].ownerId = 'p-1';
    state.properties[9].ownerId = 'p-1';
    state.phase = 'MANAGEMENT';

    const check = canBuildGroupHouse(state, UKRAINE_BOARD, 'p-1', 'lightBlue');
    expect(check.ok).toBe(true);
    expect(check.cellIds).toEqual([6, 8, 9]);
    expect(check.totalCost).toBe(150);

    state = applyGameAction(state, {
      type: 'BUILD_GROUP_HOUSE',
      playerId: 'p-1',
      group: 'lightBlue',
    });
    expect(state.properties[6].houses).toBe(1);
    expect(state.properties[8].houses).toBe(1);
    expect(state.properties[9].houses).toBe(1);
    expect(state.players[0].balance).toBe(1350);
    expect(state.bankHousesLeft).toBe(29);

    // Blocked on same turn under ONE_PER_CELL
    expect(canBuildGroupHouse(state, UKRAINE_BOARD, 'p-1', 'lightBlue').ok).toBe(
      false
    );
  });

  it('records SEND_REACTION and tracks GameStats (rent, trades, net worth history)', () => {
    let state = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { turnTimerSeconds: 60 },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    expect(state.stats?.netWorthHistory.length).toBe(1);

    // Send reaction from any non-bankrupt player
    state = applyGameAction(state, {
      type: 'SEND_REACTION',
      playerId: 'p-2',
      emoji: '🔥',
      text: 'Гарний хід!',
    });
    expect(state.reactions?.length).toBe(1);
    expect(state.reactions?.[0].text).toBe('Гарний хід!');

    // Rent payment updates biggestRent and rentEarnedByCell
    state.properties[3].ownerId = 'p-2'; // Чернівці (base rent 4 ₴)
    state = applyGameAction(state, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [1, 2],
    });
    expect(state.stats?.biggestRent?.amount).toBe(4);
    expect(state.stats?.biggestRent?.cellId).toBe(3);
    expect(state.stats?.rentEarnedByCell[3]).toBe(4);

    // End turn records net worth snapshot
    state = applyGameAction(state, { type: 'END_TURN', playerId: 'p-1' });
    expect(state.stats?.netWorthHistory.length).toBe(2);
  });

  it('enforces limitTradesPerTurn (1 trade proposal + 1 counter-offer per turn)', () => {
    let state = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { limitTradesPerTurn: true },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    state.phase = 'MANAGEMENT';
    state.properties[1].ownerId = 'p-1';
    state.properties[3].ownerId = 'p-2';

    // 1st PROPOSE_TRADE succeeds
    state = applyGameAction(state, {
      type: 'PROPOSE_TRADE',
      playerId: 'p-1',
      offer: {
        toPlayerId: 'p-2',
        offerCash: 10,
        requestCash: 0,
        offerPropertyIds: [1],
        requestPropertyIds: [3],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    expect(state.phase).toBe('TRADE_OFFER');
    expect(state.tradeOffersThisTurn).toBe(1);

    // 1st COUNTER_TRADE succeeds
    state = applyGameAction(state, {
      type: 'COUNTER_TRADE',
      playerId: 'p-2',
      offer: {
        toPlayerId: 'p-1',
        offerCash: 0,
        requestCash: 50,
        offerPropertyIds: [3],
        requestPropertyIds: [1],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    expect(state.counterOffersThisTurn).toBe(1);
    expect(state.activeTrade?.fromPlayerId).toBe('p-2');

    // 2nd COUNTER_TRADE in same turn is blocked
    const afterSecondCounter = applyGameAction(state, {
      type: 'COUNTER_TRADE',
      playerId: 'p-1',
      offer: {
        toPlayerId: 'p-2',
        offerCash: 30,
        requestCash: 0,
        offerPropertyIds: [1],
        requestPropertyIds: [3],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    expect(afterSecondCounter.counterOffersThisTurn).toBe(1);
    expect(afterSecondCounter.activeTrade?.fromPlayerId).toBe('p-2');

    // Reject trade -> back to MANAGEMENT, 2nd PROPOSE_TRADE in same turn is blocked
    state = applyGameAction(state, { type: 'REJECT_TRADE', playerId: 'p-1' });
    expect(state.phase).toBe('MANAGEMENT');
    const afterSecondPropose = applyGameAction(state, {
      type: 'PROPOSE_TRADE',
      playerId: 'p-1',
      offer: {
        toPlayerId: 'p-2',
        offerCash: 20,
        requestCash: 0,
        offerPropertyIds: [1],
        requestPropertyIds: [3],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    expect(afterSecondPropose.phase).toBe('MANAGEMENT');
    expect(afterSecondPropose.activeTrade).toBeNull();

    // END_TURN resets trade & counter limits
    state = applyGameAction(state, { type: 'END_TURN', playerId: 'p-1' });
    expect(state.tradeOffersThisTurn).toBe(0);
    expect(state.counterOffersThisTurn).toBe(0);
  });

  it('respects allowTradeMortgaged setting when trading mortgaged properties', () => {
    let state = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { allowTradeMortgaged: false },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    state.phase = 'MANAGEMENT';
    state.properties[1].ownerId = 'p-1';
    state.properties[1].isMortgaged = true;

    // Blocked when allowTradeMortgaged === false
    const blocked = applyGameAction(state, {
      type: 'PROPOSE_TRADE',
      playerId: 'p-1',
      offer: {
        toPlayerId: 'p-2',
        offerCash: 0,
        requestCash: 40,
        offerPropertyIds: [1],
        requestPropertyIds: [],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    expect(blocked.phase).toBe('MANAGEMENT');
    expect(blocked.activeTrade).toBeNull();

    // Allowed when allowTradeMortgaged === true
    state.settings.allowTradeMortgaged = true;
    const allowed = applyGameAction(state, {
      type: 'PROPOSE_TRADE',
      playerId: 'p-1',
      offer: {
        toPlayerId: 'p-2',
        offerCash: 0,
        requestCash: 40,
        offerPropertyIds: [1],
        requestPropertyIds: [],
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    expect(allowed.phase).toBe('TRADE_OFFER');
    expect(allowed.activeTrade?.offerPropertyIds).toEqual([1]);
  });

  it('handles SURRENDER by returning all properties and buildings to the bank', () => {
    let state = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1], SAMPLE_PLAYERS[2]],
      {},
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    state.phase = 'MANAGEMENT';
    state.properties[1].ownerId = 'p-1';
    state.properties[1].houses = 2;
    state.bankHousesLeft -= 2;
    state.properties[3].ownerId = 'p-1';
    state.properties[3].isMortgaged = true;

    state = applyGameAction(state, { type: 'SURRENDER', playerId: 'p-1' });
    expect(state.players[0].isBankrupt).toBe(true);
    expect(state.players[0].balance).toBe(0);
    expect(state.properties[1].ownerId).toBeNull();
    expect(state.properties[1].houses).toBe(0);
    expect(state.properties[3].ownerId).toBeNull();
    expect(state.properties[3].isMortgaged).toBe(false);
    expect(state.bankHousesLeft).toBe(32);
    expect(state.turnIndex).toBe(1);
    expect(state.phase).toBe('ROLL_DICE');

    // Second surrender leaves 1 active player -> GAME_OVER
    state = applyGameAction(state, { type: 'SURRENDER', playerId: 'p-2' });
    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerId).toBe('p-3');
  });

  it('supports STARTER_DRAFT picking 2 cities per player and SEND_CHAT', () => {
    let state = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { starterDraft: true },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    expect(state.phase).toBe('STARTER_DRAFT');

    // p-1 picks Ужгород (1), p-2 picks Луцьк (8), p-1 picks Тернопіль (6), p-2 picks Чернівці (3)
    state = applyGameAction(state, { type: 'DRAFT_PICK_CELL', playerId: 'p-1', cellId: 1 });
    expect(state.properties[1].ownerId).toBe('p-1');
    // p-2 cannot pick already owned cell 1
    const dup = applyGameAction(state, { type: 'DRAFT_PICK_CELL', playerId: 'p-2', cellId: 1 });
    expect(dup.properties[1].ownerId).toBe('p-1');

    state = applyGameAction(state, { type: 'DRAFT_PICK_CELL', playerId: 'p-2', cellId: 8 });
    // p-1 cannot complete brown monopoly (3) during draft
    const blockedMono = applyGameAction(state, { type: 'DRAFT_PICK_CELL', playerId: 'p-1', cellId: 3 });
    expect(blockedMono.properties[3].ownerId).toBeNull();

    state = applyGameAction(state, { type: 'DRAFT_PICK_CELL', playerId: 'p-1', cellId: 6 });
    state = applyGameAction(state, { type: 'DRAFT_PICK_CELL', playerId: 'p-2', cellId: 3 });

    expect(state.phase).toBe('ROLL_DICE');
    expect(state.starterDraft).toBeNull();

    // Chat message logged with type 'chat'
    state = applyGameAction(state, { type: 'SEND_CHAT', playerId: 'p-1', text: 'Всім гарної гри!' });
    expect(state.logs[0].type).toBe('chat');
    expect(state.logs[0].text).toContain('Всім гарної гри!');
  });

  it('supports TAKE_BANK_LOAN (+300 once) and automatic -75 repayment on START pass', () => {
    let state = createInitialGameState(
      [SAMPLE_PLAYERS[0], SAMPLE_PLAYERS[1]],
      { enableBankLoan: true },
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    state.phase = 'MANAGEMENT';
    const initialBalance = state.players[0].balance;

    state = applyGameAction(state, { type: 'TAKE_BANK_LOAN', playerId: 'p-1' });
    expect(state.players[0].balance).toBe(initialBalance + 300);
    expect(state.players[0].hasUsedLoan).toBe(true);
    expect(state.players[0].loanRemainingPayments).toBe(5);

    // Second loan in same match is blocked
    const second = applyGameAction(state, { type: 'TAKE_BANK_LOAN', playerId: 'p-1' });
    expect(second.players[0].balance).toBe(initialBalance + 300);

    // Passing START deducts 75 from 200 salary (+125 net) and decrements remaining payments
    state.phase = 'ROLL_DICE';
    state.players[0].position = 38;
    const beforePass = state.players[0].balance;
    state = applyGameAction(state, {
      type: 'ROLL_DICE',
      playerId: 'p-1',
      forcedDice: [1, 2],
    });
    expect(state.players[0].balance).toBe(beforePass + 125);
    expect(state.players[0].loanRemainingPayments).toBe(4);
  });

  it('bot remembers rejected trades, waits 3 turns, escalates offer, and backs off after 3 rejections', () => {
    let state = createInitialGameState(
      [
        { ...SAMPLE_PLAYERS[0], isBot: true, botPersonality: 'balanced' },
        { ...SAMPLE_PLAYERS[1], isBot: false },
      ],
      {},
      UKRAINE_BOARD,
      'LOCAL',
      'LOCAL-ROOM',
      true
    );
    state.phase = 'MANAGEMENT';
    state.turnIndex = 0;
    state.turnNumber = 1;
    // Give bot 2 of 3 orange streets (16, 18) and human the 3rd (19)
    state.properties[16].ownerId = 'p-1';
    state.properties[18].ownerId = 'p-1';
    state.properties[19].ownerId = 'p-2';
    state.players[0].balance = 2000;

    // 1st offer
    const offer1 = computeNextBotAction(state, UKRAINE_BOARD);
    expect(offer1?.type).toBe('PROPOSE_TRADE');
    if (offer1?.type !== 'PROPOSE_TRADE') return;
    const cash1 = offer1.offer.offerCash;

    state = applyGameAction(state, offer1);
    state = applyGameAction(state, { type: 'REJECT_TRADE', playerId: 'p-2' });
    expect(state.rejectedTrades?.length).toBe(1);
    expect(state.rejectedTrades?.[0].rejectCount).toBe(1);

    // 2 turns later (within 3-turn cooldown): bot should NOT re-propose for cell 19
    state.turnNumber = 3;
    const duringCooldown = computeNextBotAction(state, UKRAINE_BOARD);
    expect(duringCooldown?.type).not.toBe('PROPOSE_TRADE');

    // 3 turns later (turn 4): bot comes back with STRICTLY HIGHER cash offer
    state.turnNumber = 4;
    const offer2 = computeNextBotAction(state, UKRAINE_BOARD);
    expect(offer2?.type).toBe('PROPOSE_TRADE');
    if (offer2?.type !== 'PROPOSE_TRADE') return;
    expect(offer2.offer.offerCash).toBeGreaterThan(cash1);

    // Reject 2nd and 3rd offers
    state = applyGameAction(state, offer2);
    state = applyGameAction(state, { type: 'REJECT_TRADE', playerId: 'p-2' });
    state.turnNumber = 7;
    const offer3 = computeNextBotAction(state, UKRAINE_BOARD);
    expect(offer3?.type).toBe('PROPOSE_TRADE');
    if (offer3?.type !== 'PROPOSE_TRADE') return;
    expect(offer3.offer.offerCash).toBeGreaterThan(offer2.offer.offerCash);
    state = applyGameAction(state, offer3);
    state = applyGameAction(state, { type: 'REJECT_TRADE', playerId: 'p-2' });
    expect(state.rejectedTrades?.[0].rejectCount).toBe(3);

    // After 3 rejections, bot backs off even after 5 turns
    state.turnNumber = 12;
    const afterMaxRejects = computeNextBotAction(state, UKRAINE_BOARD);
    expect(afterMaxRejects?.type).not.toBe('PROPOSE_TRADE');
  });
});
