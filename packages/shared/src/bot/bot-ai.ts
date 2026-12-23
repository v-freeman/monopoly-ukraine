import {
  BoardConfig,
  ColorGroup,
  GameAction,
  GameState,
  Player,
  RejectedTradeMemory,
  TradeOffer,
} from '../types';
import {
  getCellConfig,
  getGroupCells,
  isBuyableCell,
  UKRAINE_BOARD,
} from '../config';
import {
  canBuildHouse,
  canMortgageProperty,
  canSellHouse,
  canUnmortgageProperty,
  getHousesForHotel,
  getUnmortgageCost,
  isTradableProperty,
  ownsFullGroup,
} from '../engine/helpers';

export function getActiveActorId(state: GameState): string | null {
  if (state.phase === 'GAME_OVER') return null;
  if (state.phase === 'TURN_ORDER_ROLL' && state.turnOrder) {
    if (state.turnOrder.isFinalized) {
      return state.players[0]?.id ?? null;
    }
    return state.turnOrder.currentRollerId;
  }
  if (state.phase === 'STARTER_DRAFT' && state.starterDraft) {
    return (
      state.starterDraft.order[state.starterDraft.currentPickerIndex] ?? null
    );
  }
  if (state.phase === 'AUCTION' && state.activeAuction) {
    return state.activeAuction.currentBidderId;
  }
  if (state.phase === 'TRADE_OFFER' && state.activeTrade) {
    return state.activeTrade.toPlayerId;
  }
  if (state.phase === 'DEBT_RESOLUTION' && state.pendingDebt) {
    return state.pendingDebt.debtorId;
  }
  return state.players[state.turnIndex]?.id ?? null;
}

function getReserveThreshold(bot: Player): number {
  switch (bot.botPersonality) {
    case 'aggressive':
      return 110;
    case 'cautious':
      return 320;
    default:
      return 200;
  }
}

function completesGroupForPlayer(
  state: GameState,
  board: BoardConfig,
  playerId: string,
  cellId: number
): boolean {
  const cell = getCellConfig(board, cellId);
  if (!cell.group) return false;
  const groupCells = getGroupCells(board, cell.group);
  return groupCells.every(
    (c) => c.id === cellId || state.properties[c.id]?.ownerId === playerId
  );
}

function blocksEnemyMonopoly(
  state: GameState,
  board: BoardConfig,
  botId: string,
  cellId: number
): boolean {
  const cell = getCellConfig(board, cellId);
  if (!cell.group) return false;
  return state.players.some(
    (p) =>
      p.id !== botId &&
      !p.isBankrupt &&
      completesGroupForPlayer(state, board, p.id, cellId)
  );
}

function groupStrategicBonus(group: ColorGroup): number {
  switch (group) {
    case 'orange':
    case 'red':
      return 700;
    case 'yellow':
    case 'green':
    case 'darkBlue':
      return 780;
    case 'lightBlue':
    case 'pink':
      return 550;
    case 'brown':
      return 420;
  }
}

export function evaluateTradeForPlayer(
  state: GameState,
  board: BoardConfig,
  playerId: string,
  trade: TradeOffer
): number {
  const isRecipient = trade.toPlayerId === playerId;
  const partnerId = isRecipient ? trade.fromPlayerId : trade.toPlayerId;

  const cashGained = isRecipient ? trade.offerCash : trade.requestCash;
  const cashGiven = isRecipient ? trade.requestCash : trade.offerCash;
  const propsGained = isRecipient
    ? trade.offerPropertyIds
    : trade.requestPropertyIds;
  const propsGiven = isRecipient
    ? trade.requestPropertyIds
    : trade.offerPropertyIds;
  const cardsGained = isRecipient ? trade.offerJailCards : trade.requestJailCards;
  const cardsGiven = isRecipient ? trade.requestJailCards : trade.offerJailCards;

  let score = cashGained - cashGiven + (cardsGained - cardsGiven) * 40;

  for (const cid of propsGained) {
    const cell = getCellConfig(board, cid);
    const prop = state.properties[cid];
    const baseVal = prop?.isMortgaged
      ? cell.mortgageValue ?? 50
      : (cell.price ?? 100) * 1.15;
    score += baseVal;
  }

  for (const cid of propsGiven) {
    const cell = getCellConfig(board, cid);
    const prop = state.properties[cid];
    const baseVal = prop?.isMortgaged
      ? cell.mortgageValue ?? 50
      : (cell.price ?? 100) * 1.2;
    score -= baseVal;
  }

  // Simulate ownership after trade to evaluate monopoly creation
  const simulatedOwners: Record<number, string | null> = {};
  for (const [k, v] of Object.entries(state.properties)) {
    simulatedOwners[Number(k)] = v.ownerId;
  }
  for (const cid of propsGained) simulatedOwners[cid] = playerId;
  for (const cid of propsGiven) simulatedOwners[cid] = partnerId;

  const allGroups: ColorGroup[] = [
    'brown',
    'lightBlue',
    'pink',
    'orange',
    'red',
    'yellow',
    'green',
    'darkBlue',
  ];

  for (const group of allGroups) {
    const groupCells = getGroupCells(board, group);
    const hadSelfBefore = ownsFullGroup(state, board, playerId, group);
    const hasSelfAfter = groupCells.every(
      (c) => simulatedOwners[c.id] === playerId
    );
    if (!hadSelfBefore && hasSelfAfter) {
      score += groupStrategicBonus(group);
    }

    const hadPartnerBefore = ownsFullGroup(state, board, partnerId, group);
    const hasPartnerAfter = groupCells.every(
      (c) => simulatedOwners[c.id] === partnerId
    );
    if (!hadPartnerBefore && hasPartnerAfter) {
      // Heavy penalty for handing an opponent a full monopoly
      score -= groupStrategicBonus(group) + 180;
    }
  }

  return score;
}

function getTradeThreshold(bot: Player): number {
  return bot.botPersonality === 'aggressive'
    ? -10
    : bot.botPersonality === 'cautious'
      ? 45
      : 15;
}

function tryBuildBotCounterOffer(
  state: GameState,
  board: BoardConfig,
  bot: Player,
  trade: TradeOffer,
  netScore: number,
  threshold: number
): GameAction | null {
  // Limit counter-offer rounds to avoid endless negotiation loops
  if (
    state.settings.limitTradesPerTurn &&
    (state.counterOffersThisTurn ?? 0) >= 1
  ) {
    return null;
  }
  if ((trade.counterCount ?? 0) >= 2) return null;

  const partner = state.players.find(
    (p) => p.id === trade.fromPlayerId && !p.isBankrupt
  );
  if (!partner) return null;

  const deficit = Math.ceil((threshold - netScore + 15) / 10) * 10;
  if (deficit <= 0 || deficit > 350) return null;

  // Invert trade so bot becomes the new sender and partner becomes recipient
  let offerCash = trade.requestCash;
  let requestCash = trade.offerCash;

  let remaining = deficit;
  if (offerCash > 0) {
    const reduceBy = Math.min(offerCash, remaining);
    offerCash -= reduceBy;
    remaining -= reduceBy;
  }
  if (remaining > 0) {
    const maxExtra = Math.max(0, partner.balance - requestCash);
    if (maxExtra < remaining) return null;
    requestCash += remaining;
  }

  // Round cash to clean multiples of 10
  offerCash = Math.max(0, Math.floor(offerCash / 10) * 10);
  requestCash = Math.min(partner.balance, Math.ceil(requestCash / 10) * 10);

  if (offerCash > bot.balance || requestCash > partner.balance) return null;

  const offerPropertyIds = [...trade.requestPropertyIds];
  const requestPropertyIds = [...trade.offerPropertyIds];
  const offerJailCards = Math.min(bot.jailFreeCards, trade.requestJailCards);
  const requestJailCards = Math.min(partner.jailFreeCards, trade.offerJailCards);

  const hasAnything =
    offerCash > 0 ||
    requestCash > 0 ||
    offerPropertyIds.length > 0 ||
    requestPropertyIds.length > 0 ||
    offerJailCards > 0 ||
    requestJailCards > 0;
  if (!hasAnything) return null;

  // Make sure the counter-offer actually changes the terms
  if (
    offerCash === trade.requestCash &&
    requestCash === trade.offerCash &&
    offerJailCards === trade.requestJailCards &&
    requestJailCards === trade.offerJailCards
  ) {
    return null;
  }

  const candidate: TradeOffer = {
    id: 'sim-counter',
    fromPlayerId: bot.id,
    toPlayerId: partner.id,
    offerCash,
    requestCash,
    offerPropertyIds,
    requestPropertyIds,
    offerJailCards,
    requestJailCards,
    counterCount: (trade.counterCount ?? 0) + 1,
  };

  if (evaluateTradeForPlayer(state, board, bot.id, candidate) < threshold) {
    return null;
  }

  return {
    type: 'COUNTER_TRADE',
    playerId: bot.id,
    offer: {
      toPlayerId: partner.id,
      offerCash,
      requestCash,
      offerPropertyIds,
      requestPropertyIds,
      offerJailCards,
      requestJailCards,
    },
  };
}

const TRADE_REJECT_COOLDOWN_TURNS = 3;
const TRADE_MAX_REJECT_BACKOFF_TURNS = 12;

function getRejectionMemory(
  state: GameState,
  botId: string,
  partnerId: string,
  targetCellId: number
): RejectedTradeMemory | undefined {
  return state.rejectedTrades?.find(
    (r) =>
      r.fromPlayerId === botId &&
      r.toPlayerId === partnerId &&
      r.requestedCellId === targetCellId
  );
}

function isTargetOnCooldown(
  state: GameState,
  mem: RejectedTradeMemory | undefined
): boolean {
  if (!mem) return false;
  const elapsed = state.turnNumber - mem.lastTurn;
  if (mem.rejectCount >= 3) {
    return elapsed < TRADE_MAX_REJECT_BACKOFF_TURNS;
  }
  return elapsed < TRADE_REJECT_COOLDOWN_TURNS;
}

function samePropertySet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((val, i) => val === sb[i]);
}

function isWorseOrSameAsRejected(
  mem: RejectedTradeMemory | undefined,
  offerPropertyIds: number[],
  offerCash: number,
  offerJailCards: number
): boolean {
  if (!mem) return false;
  return (
    samePropertySet(offerPropertyIds, mem.lastOfferPropertyIds) &&
    offerCash <= mem.lastOfferCash &&
    offerJailCards === 0
  );
}

function getPersonalityTradeParams(bot: Player): {
  baseCashMult: number;
  cashStepPerReject: number;
  swapStepCash: number;
  maxRejectPartnerFloor: number;
} {
  switch (bot.botPersonality) {
    case 'aggressive':
      return {
        baseCashMult: 1.7,
        cashStepPerReject: 0.25,
        swapStepCash: 60,
        maxRejectPartnerFloor: -140,
      };
    case 'cautious':
      return {
        baseCashMult: 1.35,
        cashStepPerReject: 0.15,
        swapStepCash: 30,
        maxRejectPartnerFloor: -200,
      };
    default:
      return {
        baseCashMult: 1.55,
        cashStepPerReject: 0.2,
        swapStepCash: 45,
        maxRejectPartnerFloor: -170,
      };
  }
}

function tryProposeSmartBotTrade(
  state: GameState,
  board: BoardConfig,
  bot: Player
): GameAction | null {
  // Propose at most one trade per turn to prevent infinite trade loops
  if (
    state.settings.limitTradesPerTurn &&
    (state.tradeOffersThisTurn ?? 0) >= 1
  ) {
    return null;
  }
  const alreadyTradedThisTurn = state.logs.some(
    (l) => l.turn === state.turnNumber && l.type === 'trade'
  );
  if (alreadyTradedThisTurn) return null;

  const reserve = getReserveThreshold(bot);
  const params = getPersonalityTradeParams(bot);
  const allGroups: ColorGroup[] = [
    'orange',
    'red',
    'lightBlue',
    'pink',
    'yellow',
    'brown',
    'darkBlue',
    'green',
  ];

  // 1. Primary goal: complete a color monopoly
  for (const group of allGroups) {
    const groupCells = getGroupCells(board, group);
    const ownedByBot = groupCells.filter(
      (c) => state.properties[c.id]?.ownerId === bot.id
    );
    const missing = groupCells.filter(
      (c) => state.properties[c.id]?.ownerId !== bot.id
    );

    if (missing.length !== 1 || ownedByBot.length < groupCells.length - 1) {
      continue;
    }

    const targetCell = missing[0];
    const targetOwnerId = state.properties[targetCell.id]?.ownerId;
    if (!targetOwnerId) continue;

    const partner = state.players.find(
      (p) => p.id === targetOwnerId && !p.isBankrupt
    );
    if (
      !partner ||
      !isTradableProperty(state, board, partner.id, targetCell.id)
    ) {
      continue;
    }

    const mem = getRejectionMemory(state, bot.id, partner.id, targetCell.id);
    if (isTargetOnCooldown(state, mem)) {
      continue;
    }
    const rejectCount = mem ? Math.min(mem.rejectCount, 2) : 0;

    // Collect bot's tradable singleton streets (never breaking a 2/3 near-monopoly)
    const allBotSingletons = board.cells.filter((c) => {
      if (c.type !== 'STREET' || !c.group || c.group === group) return false;
      if (!isTradableProperty(state, board, bot.id, c.id)) return false;
      const gCells = getGroupCells(board, c.group);
      const botCount = gCells.filter(
        (gc) => state.properties[gc.id]?.ownerId === bot.id
      ).length;
      return botCount === 1;
    });

    // Prioritize streets that help the partner's own color groups!
    const partnerDesired = allBotSingletons.filter((c) => {
      if (!c.group) return false;
      const gCells = getGroupCells(board, c.group);
      const partnerCount = gCells.filter(
        (gc) => state.properties[gc.id]?.ownerId === partner.id
      ).length;
      return partnerCount >= 1;
    });

    // On retries (rejectCount >= 1), try offering a DIFFERENT street or 2-for-1 before repeating
    if (rejectCount >= 1 && allBotSingletons.length >= 2) {
      // Try 2-for-1 city swap (two smaller streets for the target street)
      const sortedSmall = [...allBotSingletons].sort(
        (a, b) => (a.price ?? 100) - (b.price ?? 100)
      );
      const pair = [sortedSmall[0], sortedSmall[1]];
      const pairIds = pair.map((c) => c.id);
      const pairPrice = (pair[0].price ?? 100) + (pair[1].price ?? 100);
      const rawExtra =
        (targetCell.price ?? 150) > pairPrice
          ? Math.min(
              (targetCell.price ?? 150) - pairPrice + rejectCount * params.swapStepCash,
              Math.max(0, bot.balance - reserve)
            )
          : rejectCount >= 2
            ? Math.min(params.swapStepCash, Math.max(0, bot.balance - reserve))
            : 0;
      const extraCash = Math.floor(rawExtra / 10) * 10;

      if (!isWorseOrSameAsRejected(mem, pairIds, extraCash, 0)) {
        const candidate: TradeOffer = {
          id: 'sim-2for1',
          fromPlayerId: bot.id,
          toPlayerId: partner.id,
          offerCash: extraCash,
          requestCash: 0,
          offerPropertyIds: pairIds,
          requestPropertyIds: [targetCell.id],
          offerJailCards: 0,
          requestJailCards: 0,
        };
        const selfScore = evaluateTradeForPlayer(state, board, bot.id, candidate);
        const partnerScore = evaluateTradeForPlayer(
          state,
          board,
          partner.id,
          candidate
        );
        if (
          bot.balance >= extraCash &&
          selfScore > 0 &&
          (!partner.isBot || partnerScore >= params.maxRejectPartnerFloor)
        ) {
          return {
            type: 'PROPOSE_TRADE',
            playerId: bot.id,
            offer: {
              toPlayerId: partner.id,
              offerCash: extraCash,
              requestCash: 0,
              offerPropertyIds: pairIds,
              requestPropertyIds: [targetCell.id],
              offerJailCards: 0,
              requestJailCards: 0,
            },
          };
        }
      }
    }

    // 1-for-1 swap (escalating cash + jail card or switching offered street after rejection)
    if (partnerDesired.length > 0) {
      const freshPick =
        mem && mem.lastOfferPropertyIds.length === 1
          ? partnerDesired.find((c) => c.id !== mem.lastOfferPropertyIds[0])
          : undefined;
      const giveCell = freshPick ?? partnerDesired[0];
      const priceDiff = (targetCell.price ?? 150) - (giveCell.price ?? 150);
      const baseExtra = Math.max(0, priceDiff) + 50;
      const escalatedExtra = baseExtra + rejectCount * params.swapStepCash;
      const minToBeat =
        mem && samePropertySet([giveCell.id], mem.lastOfferPropertyIds)
          ? mem.lastOfferCash + params.swapStepCash
          : 0;
      const desiredExtra = Math.max(escalatedExtra, minToBeat);
      const maxAffordable = Math.max(0, bot.balance - reserve);
      const extraCash = Math.floor(Math.min(desiredExtra, maxAffordable) / 10) * 10;
      const offerJailCards =
        (extraCash < desiredExtra || rejectCount >= 1) &&
        bot.jailFreeCards > 0 &&
        !bot.inJail
          ? 1
          : 0;

      if (!isWorseOrSameAsRejected(mem, [giveCell.id], extraCash, offerJailCards)) {
        const candidate: TradeOffer = {
          id: 'sim-swap',
          fromPlayerId: bot.id,
          toPlayerId: partner.id,
          offerCash: extraCash,
          requestCash: 0,
          offerPropertyIds: [giveCell.id],
          requestPropertyIds: [targetCell.id],
          offerJailCards,
          requestJailCards: 0,
        };

        const selfScore = evaluateTradeForPlayer(state, board, bot.id, candidate);
        const partnerScore = evaluateTradeForPlayer(
          state,
          board,
          partner.id,
          candidate
        );
        if (
          bot.balance >= extraCash &&
          selfScore > 0 &&
          (!partner.isBot || partnerScore >= params.maxRejectPartnerFloor)
        ) {
          return {
            type: 'PROPOSE_TRADE',
            playerId: bot.id,
            offer: {
              toPlayerId: partner.id,
              offerCash: extraCash,
              requestCash: 0,
              offerPropertyIds: [giveCell.id],
              requestPropertyIds: [targetCell.id],
              offerJailCards,
              requestJailCards: 0,
            },
          };
        }
      }
    }

    // Pure Cash Offer (escalating price after each rejection!)
    const cashMult =
      params.baseCashMult + rejectCount * params.cashStepPerReject;
    let cashOffer =
      Math.round(((targetCell.price ?? 150) * cashMult) / 10) * 10;
    if (mem && mem.lastOfferPropertyIds.length === 0) {
      cashOffer = Math.max(cashOffer, mem.lastOfferCash + params.swapStepCash);
    }
    const offerJailCards =
      rejectCount >= 1 && bot.jailFreeCards > 0 && !bot.inJail ? 1 : 0;

    if (
      bot.balance - cashOffer >= reserve + 80 &&
      !isWorseOrSameAsRejected(mem, [], cashOffer, offerJailCards)
    ) {
      const candidate: TradeOffer = {
        id: 'sim-cash',
        fromPlayerId: bot.id,
        toPlayerId: partner.id,
        offerCash: cashOffer,
        requestCash: 0,
        offerPropertyIds: [],
        requestPropertyIds: [targetCell.id],
        offerJailCards,
        requestJailCards: 0,
      };
      const selfScore = evaluateTradeForPlayer(state, board, bot.id, candidate);
      const partnerScore = evaluateTradeForPlayer(
        state,
        board,
        partner.id,
        candidate
      );
      if (
        selfScore > 0 &&
        (!partner.isBot || partnerScore >= params.maxRejectPartnerFloor)
      ) {
        return {
          type: 'PROPOSE_TRADE',
          playerId: bot.id,
          offer: {
            toPlayerId: partner.id,
            offerCash: cashOffer,
            requestCash: 0,
            offerPropertyIds: [],
            requestPropertyIds: [targetCell.id],
            offerJailCards,
            requestJailCards: 0,
          },
        };
      }
    }
  }

  // 2. Secondary goal: acquire a Railroad if bot already owns 2-3 railroads
  const railroads = board.cells.filter((c) => c.type === 'RAILROAD');
  const botRailroads = railroads.filter(
    (c) => state.properties[c.id]?.ownerId === bot.id
  );
  if (botRailroads.length >= 2 && botRailroads.length < railroads.length) {
    const targetRail = railroads.find((c) => {
      const ownerId = state.properties[c.id]?.ownerId;
      if (!ownerId || ownerId === bot.id) return false;
      const partner = state.players.find(
        (p) => p.id === ownerId && !p.isBankrupt
      );
      if (!partner) return false;
      const partnerRails = railroads.filter(
        (r) => state.properties[r.id]?.ownerId === partner.id
      ).length;
      if (partnerRails !== 1 || !isTradableProperty(state, board, partner.id, c.id)) {
        return false;
      }
      const mem = getRejectionMemory(state, bot.id, partner.id, c.id);
      return !isTargetOnCooldown(state, mem);
    });

    if (targetRail) {
      const partnerId = state.properties[targetRail.id].ownerId!;
      const mem = getRejectionMemory(state, bot.id, partnerId, targetRail.id);
      const rejectCount = mem ? Math.min(mem.rejectCount, 2) : 0;
      let cashOffer =
        Math.round(
          ((targetRail.price ?? 200) * (1.4 + rejectCount * 0.2)) / 10
        ) * 10;
      if (mem && mem.lastOfferPropertyIds.length === 0) {
        cashOffer = Math.max(cashOffer, mem.lastOfferCash + 40);
      }
      if (
        bot.balance - cashOffer >= reserve + 150 &&
        !isWorseOrSameAsRejected(mem, [], cashOffer, 0)
      ) {
        return {
          type: 'PROPOSE_TRADE',
          playerId: bot.id,
          offer: {
            toPlayerId: partnerId,
            offerCash: cashOffer,
            requestCash: 0,
            offerPropertyIds: [],
            requestPropertyIds: [targetRail.id],
            offerJailCards: 0,
            requestJailCards: 0,
          },
        };
      }
    }
  }

  // 3. Secondary goal: complete Infrastructure (Utilities 2/2)
  const utilities = board.cells.filter((c) => c.type === 'UTILITY');
  const botUtilities = utilities.filter(
    (c) => state.properties[c.id]?.ownerId === bot.id
  );
  if (botUtilities.length === 1 && utilities.length === 2) {
    const targetUtil = utilities.find((c) => {
      const ownerId = state.properties[c.id]?.ownerId;
      if (!ownerId || ownerId === bot.id) return false;
      const partner = state.players.find(
        (p) => p.id === ownerId && !p.isBankrupt
      );
      if (!partner || !isTradableProperty(state, board, partner.id, c.id)) {
        return false;
      }
      const mem = getRejectionMemory(state, bot.id, partner.id, c.id);
      return !isTargetOnCooldown(state, mem);
    });

    if (targetUtil) {
      const partnerId = state.properties[targetUtil.id].ownerId!;
      const mem = getRejectionMemory(state, bot.id, partnerId, targetUtil.id);
      const rejectCount = mem ? Math.min(mem.rejectCount, 2) : 0;
      let cashOffer =
        Math.round(
          ((targetUtil.price ?? 150) * (1.45 + rejectCount * 0.2)) / 10
        ) * 10;
      if (mem && mem.lastOfferPropertyIds.length === 0) {
        cashOffer = Math.max(cashOffer, mem.lastOfferCash + 30);
      }
      if (
        bot.balance - cashOffer >= reserve + 140 &&
        !isWorseOrSameAsRejected(mem, [], cashOffer, 0)
      ) {
        return {
          type: 'PROPOSE_TRADE',
          playerId: bot.id,
          offer: {
            toPlayerId: partnerId,
            offerCash: cashOffer,
            requestCash: 0,
            offerPropertyIds: [],
            requestPropertyIds: [targetUtil.id],
            offerJailCards: 0,
            requestJailCards: 0,
          },
        };
      }
    }
  }

  return null;
}

export function computeNextBotAction(
  state: GameState,
  board: BoardConfig = UKRAINE_BOARD
): GameAction | null {
  const actorId = getActiveActorId(state);
  if (!actorId) return null;

  const bot = state.players.find((p) => p.id === actorId);
  if (!bot || !bot.isBot || bot.isBankrupt) return null;

  const reserve = getReserveThreshold(bot);

  switch (state.phase) {
    case 'TURN_ORDER_ROLL': {
      if (state.turnOrder?.isFinalized) {
        return { type: 'START_FIRST_TURN', playerId: bot.id };
      }
      return { type: 'ROLL_TURN_ORDER', playerId: bot.id };
    }

    case 'STARTER_DRAFT': {
      const candidates = board.cells.filter((c) => {
        if (c.type !== 'STREET' || state.properties[c.id]?.ownerId !== null) {
          return false;
        }
        if (c.group) {
          const gCells = getGroupCells(board, c.group);
          const already = gCells.filter(
            (gc) => state.properties[gc.id]?.ownerId === bot.id
          ).length;
          if (already >= gCells.length - 1) return false;
        }
        return true;
      });
      if (candidates.length === 0) return null;
      const preferredOrder: ColorGroup[] = [
        'orange',
        'red',
        'yellow',
        'lightBlue',
        'pink',
        'green',
        'darkBlue',
        'brown',
      ];
      candidates.sort((a, b) => {
        const aRank = a.group ? preferredOrder.indexOf(a.group) : 99;
        const bRank = b.group ? preferredOrder.indexOf(b.group) : 99;
        if (aRank !== bRank) return aRank - bRank;
        return (b.price ?? 0) - (a.price ?? 0);
      });
      return {
        type: 'DRAFT_PICK_CELL',
        playerId: bot.id,
        cellId: candidates[0].id,
      };
    }

    case 'JAIL_DECISION': {
      const buyableCells = board.cells.filter(isBuyableCell);
      const unownedCount = buyableCells.filter(
        (c) => state.properties[c.id]?.ownerId === null
      ).length;
      const unownedRatio = unownedCount / buyableCells.length;

      // Early-mid game: pay or use card to keep acquiring cities
      if (unownedRatio > 0.35) {
        if (bot.jailFreeCards > 0) {
          return { type: 'USE_JAIL_CARD', playerId: bot.id };
        }
        if (bot.balance >= reserve + 50) {
          return { type: 'PAY_JAIL_FINE', playerId: bot.id };
        }
      }
      return { type: 'ROLL_DICE', playerId: bot.id };
    }

    case 'ROLL_DICE': {
      return { type: 'ROLL_DICE', playerId: bot.id };
    }

    case 'BUY_DECISION': {
      const cell = getCellConfig(board, bot.position);
      const price = cell.price ?? 0;
      if (bot.balance < price) {
        return { type: 'DECLINE_PROPERTY', playerId: bot.id };
      }

      if (
        completesGroupForPlayer(state, board, bot.id, cell.id) ||
        blocksEnemyMonopoly(state, board, bot.id, cell.id)
      ) {
        return { type: 'BUY_PROPERTY', playerId: bot.id };
      }

      const effectiveReserve =
        cell.type === 'RAILROAD' ? Math.floor(reserve * 0.65) : reserve;
      if (bot.balance - price >= effectiveReserve) {
        return { type: 'BUY_PROPERTY', playerId: bot.id };
      }

      return { type: 'DECLINE_PROPERTY', playerId: bot.id };
    }

    case 'AUCTION': {
      const auction = state.activeAuction;
      if (!auction || auction.currentBidderId !== bot.id) return null;

      if (auction.highestBidderId === bot.id) {
        return null;
      }

      const cell = getCellConfig(board, auction.cellId);
      const basePrice = cell.price ?? 100;
      let mult =
        bot.botPersonality === 'aggressive'
          ? 1.05
          : bot.botPersonality === 'cautious'
            ? 0.75
            : 0.9;

      if (completesGroupForPlayer(state, board, bot.id, cell.id)) {
        mult = 1.8;
      } else if (blocksEnemyMonopoly(state, board, bot.id, cell.id)) {
        mult = 1.4;
      } else if (cell.type === 'RAILROAD') {
        mult = Math.max(mult, 1.1);
      }

      const maxWilling = Math.min(
        Math.round(basePrice * mult),
        Math.max(0, bot.balance - Math.floor(reserve * 0.6))
      );

      const minNextBid = Math.max(10, auction.currentBid + 10);
      if (minNextBid <= maxWilling && bot.balance >= minNextBid) {
        return { type: 'AUCTION_BID', playerId: bot.id, amount: minNextBid };
      }
      return { type: 'AUCTION_PASS', playerId: bot.id };
    }

    case 'TRADE_OFFER': {
      const trade = state.activeTrade;
      if (!trade || trade.toPlayerId !== bot.id) return null;

      const netScore = evaluateTradeForPlayer(state, board, bot.id, trade);
      const threshold = getTradeThreshold(bot);

      if (netScore >= threshold) {
        return { type: 'ACCEPT_TRADE', playerId: bot.id };
      }

      const counterAction = tryBuildBotCounterOffer(
        state,
        board,
        bot,
        trade,
        netScore,
        threshold
      );
      if (counterAction) {
        return counterAction;
      }

      return { type: 'REJECT_TRADE', playerId: bot.id };
    }

    case 'DEBT_RESOLUTION': {
      const debt = state.pendingDebt;
      if (!debt || debt.debtorId !== bot.id) return null;

      if (bot.balance >= debt.amount) {
        return { type: 'PAY_PENDING_DEBT', playerId: bot.id };
      }

      // 1. Mortgage non-monopoly properties first
      for (const cell of board.cells) {
        if (!canMortgageProperty(state, board, bot.id, cell.id).ok) continue;
        const isPartOfMonopoly =
          cell.group && ownsFullGroup(state, board, bot.id, cell.group);
        if (!isPartOfMonopoly) {
          return {
            type: 'MORTGAGE_PROPERTY',
            playerId: bot.id,
            cellId: cell.id,
          };
        }
      }

      // 2. Sell houses evenly starting from lowest houseCost
      const sellableCells = board.cells
        .filter((c) => canSellHouse(state, board, bot.id, c.id).ok)
        .sort((a, b) => (a.houseCost ?? 0) - (b.houseCost ?? 0));

      if (sellableCells.length > 0) {
        return {
          type: 'SELL_HOUSE',
          playerId: bot.id,
          cellId: sellableCells[0].id,
        };
      }

      // 3. Mortgage monopoly properties as last resort
      for (const cell of board.cells) {
        if (canMortgageProperty(state, board, bot.id, cell.id).ok) {
          return {
            type: 'MORTGAGE_PROPERTY',
            playerId: bot.id,
            cellId: cell.id,
          };
        }
      }

      return { type: 'DECLARE_BANKRUPTCY', playerId: bot.id };
    }

    case 'MANAGEMENT': {
      // 1. Unmortgage properties if we have ample surplus cash
      for (const cell of board.cells) {
        if (!canUnmortgageProperty(state, board, bot.id, cell.id).ok) continue;
        const cost = getUnmortgageCost(cell);
        if (bot.balance - cost >= reserve + 200) {
          return {
            type: 'UNMORTGAGE_PROPERTY',
            playerId: bot.id,
            cellId: cell.id,
          };
        }
      }

      // 2. Build houses if we own monopolies and maintain cash cushion
      const targetHouses = getHousesForHotel(state);
      const buildCandidates = board.cells
        .filter((c) => canBuildHouse(state, board, bot.id, c.id).ok)
        .sort((a, b) => {
          const ha = state.properties[a.id]?.houses ?? 0;
          const hb = state.properties[b.id]?.houses ?? 0;
          // Prioritize getting streets up to 3 houses (or hotel threshold)
          if (ha < targetHouses && hb >= targetHouses) return -1;
          if (hb < targetHouses && ha >= targetHouses) return 1;
          return (b.price ?? 0) - (a.price ?? 0);
        });

      for (const cell of buildCandidates) {
        const cost = cell.houseCost ?? 100;
        if (bot.balance - cost >= reserve + 60) {
          return { type: 'BUILD_HOUSE', playerId: bot.id, cellId: cell.id };
        }
      }

      // 3. Consider proposing a smart trade once per turn
      const tradeAction = tryProposeSmartBotTrade(state, board, bot);
      if (tradeAction) {
        return tradeAction;
      }

      return { type: 'END_TURN', playerId: bot.id };
    }

    default:
      return null;
  }
}
