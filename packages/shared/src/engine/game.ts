import {
  ActiveSeasonalEvent,
  AuctionState,
  BoardConfig,
  CardConfig,
  GameAction,
  GameLogEntry,
  GameSettings,
  GameState,
  GameStats,
  Player,
  PlayerSetupInput,
  PropertyState,
  SeasonalEventId,
  TradeOffer,
} from '../types';
import {
  COLOR_GROUP_META,
  getCellConfig,
  getGroupCells,
  isBuyableCell,
  UKRAINE_BOARD,
} from '../config';
import {
  calculateRent,
  canBuildGroupHouse,
  canBuildHouse,
  canMortgageProperty,
  canSellHouse,
  canUnmortgageProperty,
  getEffectiveHouseCost,
  getHousesForHotel,
  getPlayerNetWorth,
  getUnmortgageCost,
  isTradableProperty,
} from './helpers';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  startingCash: 1500,
  salary: 200,
  enableAuctions: true,
  doubleRentOnMonopoly: true,
  freeParkingJackpot: false,
  houseBuildMode: 'ANYWHERE',
  houseBuildLimit: 'ONE_PER_CELL',
  jailRentRule: 'COLLECT',
  fastMode: false,
  starterDraft: false,
  turnTimerSeconds: 0,
  seasonalEvents: false,
  gameTimeLimitMinutes: 0,
  limitTradesPerTurn: false,
  allowTradeMortgaged: true,
  enableBankLoan: false,
};

const SEASONAL_EVENTS_POOL: {
  id: SeasonalEventId;
  emoji: string;
  title: string;
  description: string;
}[] = [
  {
    id: 'TOURIST_SEASON',
    emoji: '🏖️',
    title: 'Туристичний сезон',
    description: '+25% до оренди на всіх містах',
  },
  {
    id: 'TAX_HOLIDAY',
    emoji: '🏛️',
    title: 'Податкові канікули',
    description: 'Податки на полі знижено на 50%',
  },
  {
    id: 'CONSTRUCTION_BOOM',
    emoji: '🏗️',
    title: 'Будівельний бум',
    description: 'Знижка -20% на будівництво будинків і готелів',
  },
  {
    id: 'TRANSPORT_BOOM',
    emoji: '🚆',
    title: 'Транспортний бум',
    description: '+50% до оренди на вокзалах, портах та інфраструктурі',
  },
];

function updateSeasonalEvent(state: GameState): void {
  if (!state.settings.seasonalEvents) return;

  if (state.activeEvent && state.turnNumber > state.activeEvent.endsTurn) {
    addLog(
      state,
      `🌤️ Подія «${state.activeEvent.title}» завершилася.`,
      'info'
    );
    state.activeEvent = null;
  }

  if (
    !state.activeEvent &&
    state.turnNumber >= 5 &&
    (state.turnNumber - 5) % 8 === 0
  ) {
    const picked =
      SEASONAL_EVENTS_POOL[
        Math.floor(Math.random() * SEASONAL_EVENTS_POOL.length)
      ];
    const event: ActiveSeasonalEvent = {
      ...picked,
      startedTurn: state.turnNumber,
      endsTurn: state.turnNumber + 3,
    };
    state.activeEvent = event;
    addLog(
      state,
      `${event.emoji} ПОДІЯ СЕЗОНУ: «${event.title}» — ${event.description} (на 4 ходи)!`,
      'alert'
    );
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeLog(
  turn: number,
  text: string,
  type: GameLogEntry['type'] = 'info'
): GameLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    turn,
    timestamp: Date.now(),
    text,
    type,
  };
}

export function createInitialGameState(
  playerInputs: PlayerSetupInput[],
  partialSettings?: Partial<GameSettings>,
  board: BoardConfig = UKRAINE_BOARD,
  mode: 'LOCAL' | 'ONLINE' = 'LOCAL',
  roomId = 'LOCAL-ROOM',
  skipTurnOrderRoll = false
): GameState {
  if (playerInputs.length < 2 || playerInputs.length > 6) {
    throw new Error('Кількість гравців має бути від 2 до 6');
  }

  const settings: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    ...partialSettings,
  };

  const players: Player[] = playerInputs.map((input, idx) => ({
    id: input.id ?? `p-${idx + 1}`,
    name: input.name.trim() || `Гравець ${idx + 1}`,
    color: input.color,
    avatar: input.avatar,
    balance: settings.startingCash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    isBankrupt: false,
    isBot: input.isBot,
    botPersonality: input.botPersonality ?? 'balanced',
    isConnected: true,
  }));

  const properties: Record<number, PropertyState> = {};
  for (const cell of board.cells) {
    if (isBuyableCell(cell)) {
      properties[cell.id] = {
        ownerId: null,
        houses: 0,
        isMortgaged: false,
      };
    }
  }

  const initialLogs: GameLogEntry[] = [
    makeLog(
      1,
      skipTurnOrderRoll
        ? `Партію розпочато! Першим ходить ${players[0].name}.`
        : `🎲 Жеребкування черговості ходів! Кидайте кубики — у кого більше, той ходить першим.`,
      'info'
    ),
  ];

  // Fast Mode: deal 2-3 random starter streets to each player (unless Starter Draft is enabled)
  if (settings.fastMode && !settings.starterDraft) {
    const perPlayerCount = players.length <= 4 ? 3 : 2;
    const pool = shuffle(board.cells.filter((c) => c.type === 'STREET'));
    const grantedByPlayer: Record<string, string[]> = {};
    for (const p of players) {
      grantedByPlayer[p.id] = [];
    }

    for (let round = 0; round < perPlayerCount; round++) {
      for (const p of players) {
        const pickIdx = pool.findIndex((cell) => {
          if (!cell.group) return true;
          const groupCells = getGroupCells(board, cell.group);
          const alreadyOwnedInGroup = groupCells.filter(
            (gc) => properties[gc.id]?.ownerId === p.id
          ).length;
          return alreadyOwnedInGroup < groupCells.length - 1;
        });
        if (pickIdx !== -1) {
          const [picked] = pool.splice(pickIdx, 1);
          properties[picked.id].ownerId = p.id;
          grantedByPlayer[p.id].push(picked.shortName);
        }
      }
    }

    const summary = players
      .map((p) => `${p.name}: ${grantedByPlayer[p.id].join(', ')}`)
      .join(' • ');
    initialLogs.unshift(
      makeLog(
        1,
        `⚡ Швидка партія (готель після 3 будинків)! Стартові міста — ${summary}.`,
        'property'
      )
    );
  }

  const initialValues: Record<string, number> = {};
  for (const p of players) {
    let nw = p.balance;
    for (const cell of board.cells) {
      if (properties[cell.id]?.ownerId === p.id) {
        nw += cell.price ?? 0;
      }
    }
    initialValues[p.id] = nw;
  }

  const useImmediateDraft = skipTurnOrderRoll && Boolean(settings.starterDraft);
  const initialDraft = useImmediateDraft
    ? {
        order: players.map((p) => p.id),
        currentPickerIndex: 0,
        remainingPicksByPlayer: Object.fromEntries(
          players.map((p) => [p.id, 2])
        ),
      }
    : null;

  return {
    roomId,
    mode,
    settings,
    turnIndex: 0,
    turnNumber: 1,
    phase: skipTurnOrderRoll
      ? useImmediateDraft
        ? 'STARTER_DRAFT'
        : 'ROLL_DICE'
      : 'TURN_ORDER_ROLL',
    doublesStreak: 0,
    canRollAgain: false,
    lastDice: null,
    previousPosition: null,
    freeParkingPot: 0,
    bankHousesLeft: 32,
    bankHotelsLeft: 12,
    builtCellIdsThisTurn: [],
    tradeOffersThisTurn: 0,
    counterOffersThisTurn: 0,
    players,
    properties,
    decks: {
      chance: shuffle(board.chanceCards.map((c) => c.id)),
      chest: shuffle(board.chestCards.map((c) => c.id)),
    },
    lastCard: null,
    turnOrder: skipTurnOrderRoll
      ? null
      : {
          round: 1,
          rolls: players.map((p) => ({
            playerId: p.id,
            dice: null,
            sum: null,
            history: [],
          })),
          currentRollerId: players[0].id,
          isFinalized: false,
        },
    starterDraft: initialDraft,
    pendingDebt: null,
    activeAuction: null,
    activeTrade: null,
    winnerId: null,
    activeEvent: null,
    startedAt: Date.now(),
    logs: initialLogs,
    reactions: [],
    stats: {
      netWorthHistory: [{ turn: 0, values: initialValues }],
      biggestRent: null,
      rentEarnedByCell: {},
      auctionsWonByPlayer: {},
      tradesCompletedByPlayer: {},
      bankruptcyTurnByPlayer: {},
    },
  };
}

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

const BANK_LOAN_PRINCIPAL = 300;
const BANK_LOAN_INSTALLMENT = 75;
const BANK_LOAN_PAYMENTS = 5;

function payStartSalary(state: GameState, player: Player): void {
  const baseSalary = state.settings.salary;
  if ((player.loanRemainingPayments ?? 0) > 0) {
    const deduction = Math.min(baseSalary, BANK_LOAN_INSTALLMENT);
    const netSalary = baseSalary - deduction;
    player.balance += netSalary;
    player.loanRemainingPayments = (player.loanRemainingPayments ?? 1) - 1;
    addLog(
      state,
      `💸 ${player.name} проходить СТАРТ (+${baseSalary} ₴) та сплачує внесок по кредиту (-${deduction} ₴, залишилось кіл: ${player.loanRemainingPayments}).`,
      'money'
    );
  } else {
    player.balance += baseSalary;
    addLog(
      state,
      `💸 ${player.name} проходить поле СТАРТ і отримує +${baseSalary} ₴!`,
      'money'
    );
  }
}

function addLog(
  state: GameState,
  text: string,
  type: GameLogEntry['type'] = 'info'
): void {
  state.logs.unshift(makeLog(state.turnNumber, text, type));
  if (state.logs.length > 80) {
    state.logs.length = 80;
  }
}

function getCurrentPlayer(state: GameState): Player {
  return state.players[state.turnIndex];
}

function getPlayerById(state: GameState, playerId: string): Player | undefined {
  return state.players.find((p) => p.id === playerId);
}

function ensureStats(state: GameState): GameStats {
  if (!state.stats) {
    state.stats = {
      netWorthHistory: [],
      biggestRent: null,
      rentEarnedByCell: {},
      auctionsWonByPlayer: {},
      tradesCompletedByPlayer: {},
      bankruptcyTurnByPlayer: {},
    };
  }
  return state.stats;
}

function recordNetWorthSnapshot(state: GameState, board: BoardConfig): void {
  const stats = ensureStats(state);
  const values: Record<string, number> = {};
  for (const p of state.players) {
    values[p.id] = p.isBankrupt ? 0 : getPlayerNetWorth(state, board, p.id);
  }
  const last = stats.netWorthHistory[stats.netWorthHistory.length - 1];
  if (last && last.turn === state.turnNumber) {
    last.values = values;
  } else {
    stats.netWorthHistory.push({ turn: state.turnNumber, values });
    if (stats.netWorthHistory.length > 80) {
      // Keep first snapshot + evenly sampled history
      stats.netWorthHistory = [
        stats.netWorthHistory[0],
        ...stats.netWorthHistory.slice(-79),
      ];
    }
  }
}

function recordRentPayment(
  state: GameState,
  payerId: string,
  ownerId: string,
  amount: number,
  cellId?: number
): void {
  if (amount <= 0 || cellId === undefined) return;
  const stats = ensureStats(state);
  stats.rentEarnedByCell[cellId] =
    (stats.rentEarnedByCell[cellId] ?? 0) + amount;
  if (!stats.biggestRent || amount > stats.biggestRent.amount) {
    stats.biggestRent = { amount, payerId, ownerId, cellId };
  }
}

function advanceToNextPlayer(state: GameState, board: BoardConfig): void {
  recordNetWorthSnapshot(state, board);
  const activePlayers = state.players.filter((p) => !p.isBankrupt);
  if (activePlayers.length <= 1) {
    state.winnerId = activePlayers[0]?.id ?? null;
    state.phase = 'GAME_OVER';
    if (activePlayers[0]) {
      addLog(
        state,
        `🏆 ${activePlayers[0].name} перемагає у грі «Монополія: Міста України»!`,
        'alert'
      );
    }
    return;
  }

  let nextIdx = (state.turnIndex + 1) % state.players.length;
  while (state.players[nextIdx].isBankrupt) {
    nextIdx = (nextIdx + 1) % state.players.length;
  }

  state.turnIndex = nextIdx;
  state.turnNumber += 1;
  state.doublesStreak = 0;
  state.canRollAgain = false;
  state.builtCellIdsThisTurn = [];
  state.tradeOffersThisTurn = 0;
  state.counterOffersThisTurn = 0;
  state.lastCard = null;
  state.activeAuction = null;
  state.activeTrade = null;

  const nextPlayer = state.players[nextIdx];
  state.phase = nextPlayer.inJail ? 'JAIL_DECISION' : 'ROLL_DICE';
  updateSeasonalEvent(state);
  addLog(state, `Хід переходить до гравця ${nextPlayer.name}.`, 'info');
}

function chargePlayerOrCreateDebt(
  state: GameState,
  debtorId: string,
  creditorId: string | 'BANK',
  amount: number,
  reason: string,
  cellId?: number
): void {
  const debtor = getPlayerById(state, debtorId);
  if (!debtor || amount <= 0) {
    state.phase = 'MANAGEMENT';
    return;
  }

  if (debtor.balance >= amount) {
    debtor.balance -= amount;
    if (creditorId === 'BANK') {
      if (state.settings.freeParkingJackpot) {
        state.freeParkingPot += amount;
      }
      addLog(state, `${debtor.name} сплачує ${amount} ₴ (${reason}).`, 'money');
    } else {
      const creditor = getPlayerById(state, creditorId);
      if (creditor) {
        creditor.balance += amount;
        recordRentPayment(state, debtorId, creditorId, amount, cellId);
        addLog(
          state,
          `${debtor.name} сплачує ${amount} ₴ ренти гравцю ${creditor.name} (${reason}).`,
          'money'
        );
      }
    }
    state.phase = 'MANAGEMENT';
  } else {
    state.pendingDebt = {
      debtorId,
      creditorId,
      amount,
      reason,
      cellId,
      resumePhase: 'MANAGEMENT',
    };
    state.phase = 'DEBT_RESOLUTION';
    addLog(
      state,
      `⚠️ У ${debtor.name} недостатньо коштів для сплати ${amount} ₴ (${reason}). Потрібно продати будинки або закласти майно!`,
      'alert'
    );
  }
}

function sendPlayerToJail(state: GameState, player: Player, reason: string): void {
  state.previousPosition = player.position;
  player.position = 10;
  player.inJail = true;
  player.jailTurns = 0;
  state.doublesStreak = 0;
  state.canRollAgain = false;
  state.phase = 'MANAGEMENT';
  addLog(state, `🚔 ${player.name} вирушає до В'язниці (${reason}).`, 'alert');
}

function startAuctionIfPossible(
  state: GameState,
  board: BoardConfig,
  cellId: number
): void {
  const cell = getCellConfig(board, cellId);
  const totalPlayers = state.players.length;
  const participantIds: string[] = [];

  for (let offset = 0; offset < totalPlayers; offset++) {
    const p = state.players[(state.turnIndex + offset) % totalPlayers];
    if (!p.isBankrupt && p.balance >= 10) {
      participantIds.push(p.id);
    }
  }

  if (participantIds.length === 0) {
    addLog(
      state,
      `Ніхто не має коштів для участі в аукціоні за «${cell.name}».`,
      'auction'
    );
    state.phase = 'MANAGEMENT';
    return;
  }

  state.activeAuction = {
    cellId,
    currentBid: 0,
    highestBidderId: null,
    participantIds,
    currentBidderId: participantIds[0],
  };
  state.phase = 'AUCTION';
  addLog(
    state,
    `🔨 Розпочато аукціон за «${cell.name}» (стартова ставка від 10 ₴)!`,
    'auction'
  );
}

function drawAndApplyCard(
  state: GameState,
  board: BoardConfig,
  player: Player,
  deckType: 'CHANCE' | 'CHEST'
): void {
  const deckArr = deckType === 'CHANCE' ? state.decks.chance : state.decks.chest;
  const sourceCards =
    deckType === 'CHANCE' ? board.chanceCards : board.chestCards;

  if (deckArr.length === 0) {
    deckArr.push(...shuffle(sourceCards.map((c) => c.id)));
  }

  const cardId = deckArr.shift()!;
  deckArr.push(cardId);

  const card: CardConfig | undefined = sourceCards.find((c) => c.id === cardId);
  if (!card) {
    state.phase = 'MANAGEMENT';
    return;
  }

  state.lastCard = card;
  const deckTitle = deckType === 'CHANCE' ? 'Шанс' : 'Скарбниця';
  addLog(
    state,
    `🃏 ${player.name} тягне картку «${deckTitle}»: ${card.title} — ${card.description}`,
    'card'
  );

  switch (card.effect) {
    case 'GAIN_MONEY': {
      const amt = card.amount ?? 0;
      player.balance += amt;
      state.phase = 'MANAGEMENT';
      break;
    }
    case 'PAY_MONEY': {
      chargePlayerOrCreateDebt(
        state,
        player.id,
        'BANK',
        card.amount ?? 0,
        card.title
      );
      break;
    }
    case 'PAY_PER_BUILDING': {
      let housesCount = 0;
      let hotelsCount = 0;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === player.id) {
          if (prop.houses === 5) hotelsCount += 1;
          else if (prop.houses > 0) housesCount += prop.houses;
        }
      }
      const totalCost =
        housesCount * (card.perHouse ?? 25) +
        hotelsCount * (card.perHotel ?? 100);
      if (totalCost > 0) {
        chargePlayerOrCreateDebt(state, player.id, 'BANK', totalCost, card.title);
      } else {
        addLog(
          state,
          `У ${player.name} немає будівель — платіж 0 ₴.`,
          'info'
        );
        state.phase = 'MANAGEMENT';
      }
      break;
    }
    case 'MOVE_TO': {
      const target = card.targetCellId ?? 0;
      const oldPos = player.position;
      state.previousPosition = oldPos;
      if (target < oldPos) {
        payStartSalary(state, player);
      }
      player.position = target;
      resolveLanding(state, board, player);
      break;
    }
    case 'MOVE_STEPS': {
      const steps = card.steps ?? 0;
      state.previousPosition = player.position;
      player.position = (player.position + steps + 40) % 40;
      resolveLanding(state, board, player);
      break;
    }
    case 'GO_TO_JAIL': {
      sendPlayerToJail(state, player, card.title);
      break;
    }
    case 'GET_OUT_OF_JAIL_CARD': {
      player.jailFreeCards += 1;
      state.phase = 'MANAGEMENT';
      break;
    }
    case 'COLLECT_FROM_PLAYERS': {
      const perPlayer = card.amount ?? 25;
      let collected = 0;
      for (const other of state.players) {
        if (other.id === player.id || other.isBankrupt) continue;
        const paid = Math.min(other.balance, perPlayer);
        other.balance -= paid;
        collected += paid;
      }
      player.balance += collected;
      addLog(
        state,
        `${player.name} отримує загалом ${collected} ₴ від інших гравців.`,
        'money'
      );
      state.phase = 'MANAGEMENT';
      break;
    }
    case 'PAY_TO_PLAYERS': {
      const perPlayer = card.amount ?? 50;
      const recipients = state.players.filter(
        (p) => p.id !== player.id && !p.isBankrupt
      );
      const totalNeeded = perPlayer * recipients.length;
      if (player.balance >= totalNeeded) {
        player.balance -= totalNeeded;
        for (const r of recipients) {
          r.balance += perPlayer;
        }
        addLog(
          state,
          `${player.name} виплачує по ${perPlayer} ₴ кожному гравцю (разом ${totalNeeded} ₴).`,
          'money'
        );
        state.phase = 'MANAGEMENT';
      } else {
        chargePlayerOrCreateDebt(
          state,
          player.id,
          'BANK',
          totalNeeded,
          card.title
        );
      }
      break;
    }
  }
}

function resolveLanding(
  state: GameState,
  board: BoardConfig,
  player: Player
): void {
  const cell = getCellConfig(board, player.position);

  switch (cell.type) {
    case 'START':
    case 'JAIL': {
      state.phase = 'MANAGEMENT';
      break;
    }
    case 'FREE_PARKING': {
      if (state.settings.freeParkingJackpot && state.freeParkingPot > 0) {
        const jackpot = state.freeParkingPot;
        player.balance += jackpot;
        state.freeParkingPot = 0;
        addLog(
          state,
          `🎉 ${player.name} зриває банк Безкоштовного паркування: +${jackpot} ₴!`,
          'money'
        );
      }
      state.phase = 'MANAGEMENT';
      break;
    }
    case 'GO_TO_JAIL': {
      sendPlayerToJail(state, player, 'Поле «Ідіть до в’язниці»');
      break;
    }
    case 'TAX': {
      const baseTax = cell.taxAmount ?? 100;
      const tax =
        state.activeEvent?.id === 'TAX_HOLIDAY'
          ? Math.round(baseTax * 0.5)
          : baseTax;
      chargePlayerOrCreateDebt(
        state,
        player.id,
        'BANK',
        tax,
        state.activeEvent?.id === 'TAX_HOLIDAY'
          ? `${cell.name} (-50% канікули)`
          : cell.name
      );
      break;
    }
    case 'CHANCE': {
      drawAndApplyCard(state, board, player, 'CHANCE');
      break;
    }
    case 'CHEST': {
      drawAndApplyCard(state, board, player, 'CHEST');
      break;
    }
    case 'STREET':
    case 'RAILROAD':
    case 'UTILITY': {
      const prop = state.properties[cell.id];
      if (!prop || prop.ownerId === null) {
        state.phase = 'BUY_DECISION';
      } else if (prop.ownerId === player.id) {
        state.phase = 'MANAGEMENT';
      } else if (prop.isMortgaged) {
        addLog(
          state,
          `${player.name} зупиняється на «${cell.name}», але ділянка під заставою — рента 0 ₴.`,
          'info'
        );
        state.phase = 'MANAGEMENT';
      } else {
        const owner = getPlayerById(state, prop.ownerId);
        if (
          (state.settings.jailRentRule ?? 'COLLECT') === 'FREEZE' &&
          owner?.inJail
        ) {
          addLog(
            state,
            `⛓️ ${player.name} зупиняється на «${cell.name}», але власник ${owner.name} у В'язниці — оренда заморожена (0 ₴).`,
            'info'
          );
          state.phase = 'MANAGEMENT';
        } else {
          const diceSum = state.lastDice
            ? state.lastDice[0] + state.lastDice[1]
            : 7;
          const rent = calculateRent(state, board, cell.id, diceSum);
          chargePlayerOrCreateDebt(
            state,
            player.id,
            prop.ownerId,
            rent,
            `оренда «${cell.name}»`,
            cell.id
          );
        }
      }
      break;
    }
  }
}

function finalizeAuctionWinner(
  state: GameState,
  board: BoardConfig,
  auction: AuctionState
): void {
  const cell = getCellConfig(board, auction.cellId);
  if (auction.highestBidderId && auction.currentBid > 0) {
    const winner = getPlayerById(state, auction.highestBidderId);
    if (winner && winner.balance >= auction.currentBid) {
      winner.balance -= auction.currentBid;
      state.properties[auction.cellId].ownerId = winner.id;
      const stats = ensureStats(state);
      stats.auctionsWonByPlayer[winner.id] =
        (stats.auctionsWonByPlayer[winner.id] ?? 0) + 1;
      addLog(
        state,
        `🔨 ${winner.name} виграє аукціон за «${cell.name}» за ${auction.currentBid} ₴!`,
        'auction'
      );
    }
  } else {
    addLog(
      state,
      `Аукціон за «${cell.name}» завершився без ставок.`,
      'auction'
    );
  }
  state.activeAuction = null;
  state.phase = 'MANAGEMENT';
}

function compareTurnOrderHistory(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    if (vb !== va) return vb - va;
  }
  return 0;
}

export function applyGameAction(
  prevState: GameState,
  action: GameAction,
  board: BoardConfig = UKRAINE_BOARD
): GameState {
  if (prevState.phase === 'GAME_OVER') {
    return prevState;
  }

  const state = cloneState(prevState);
  const currentPlayer = getCurrentPlayer(state);

  switch (action.type) {
    case 'ROLL_TURN_ORDER': {
      const to = state.turnOrder;
      if (
        state.phase !== 'TURN_ORDER_ROLL' ||
        !to ||
        to.isFinalized ||
        to.currentRollerId !== action.playerId
      ) {
        return prevState;
      }

      const roller = getPlayerById(state, action.playerId);
      const entry = to.rolls.find((r) => r.playerId === action.playerId);
      if (!roller || !entry || entry.dice !== null) {
        return prevState;
      }

      const d1 = action.forcedDice
        ? action.forcedDice[0]
        : Math.floor(Math.random() * 6) + 1;
      const d2 = action.forcedDice
        ? action.forcedDice[1]
        : Math.floor(Math.random() * 6) + 1;
      const sum = d1 + d2;

      state.lastDice = [d1, d2];
      entry.dice = [d1, d2];
      entry.sum = sum;
      entry.history.push(sum);

      addLog(
        state,
        `🎲 ${roller.name} кидає на черговість: ${d1} + ${d2} = ${sum}.`,
        'info'
      );

      const nextPending = to.rolls.find((r) => r.dice === null);
      if (nextPending) {
        to.currentRollerId = nextPending.playerId;
        const nextIdx = state.players.findIndex(
          (p) => p.id === nextPending.playerId
        );
        if (nextIdx !== -1) state.turnIndex = nextIdx;
        return state;
      }

      // Check for ties among players sharing identical roll history
      const countsByKey = new Map<string, number>();
      for (const r of to.rolls) {
        const key = r.history.join(',');
        countsByKey.set(key, (countsByKey.get(key) ?? 0) + 1);
      }

      const hasTies =
        to.round < 5 &&
        Array.from(countsByKey.values()).some((count) => count > 1);

      to.rolls.sort((a, b) => compareTurnOrderHistory(a.history, b.history));

      if (hasTies) {
        const tiedNames: string[] = [];
        for (const r of to.rolls) {
          const key = r.history.join(',');
          if ((countsByKey.get(key) ?? 0) > 1) {
            r.dice = null;
            const p = getPlayerById(state, r.playerId);
            if (p) tiedNames.push(p.name);
          }
        }
        to.round += 1;
        const firstTied = to.rolls.find((r) => r.dice === null)!;
        to.currentRollerId = firstTied.playerId;
        const nextIdx = state.players.findIndex(
          (p) => p.id === firstTied.playerId
        );
        if (nextIdx !== -1) state.turnIndex = nextIdx;
        addLog(
          state,
          `⚔️ Нічия між гравцями (${tiedNames.join(', ')}) — додатковий кидок для визначення черговості!`,
          'alert'
        );
        return state;
      }

      // Finalize player turn order from highest roll to lowest roll
      const playerMap = new Map(state.players.map((p) => [p.id, p]));
      state.players = to.rolls
        .map((r) => playerMap.get(r.playerId))
        .filter((p): p is Player => Boolean(p));

      to.isFinalized = true;
      to.currentRollerId = null;
      state.turnIndex = 0;

      const orderSummary = state.players
        .map((p, idx) => `${idx + 1}. ${p.name}`)
        .join(' → ');
      addLog(
        state,
        `🏆 Послідовність ходів визначено: ${orderSummary}!`,
        'alert'
      );
      return state;
    }

    case 'START_FIRST_TURN': {
      if (
        state.phase !== 'TURN_ORDER_ROLL' ||
        !state.turnOrder?.isFinalized ||
        action.playerId !== state.players[0]?.id
      ) {
        return prevState;
      }
      state.turnIndex = 0;
      state.lastDice = null;
      state.turnOrder = null;
      if (state.settings.starterDraft) {
        state.phase = 'STARTER_DRAFT';
        state.starterDraft = {
          order: state.players.map((p) => p.id),
          currentPickerIndex: 0,
          remainingPicksByPlayer: Object.fromEntries(
            state.players.map((p) => [p.id, 2])
          ),
        };
        addLog(
          state,
          `🎯 Бліц-драфт на старті! Кожен гравець по черзі обирає 2 стартові міста. Першим обирає ${state.players[0].name}.`,
          'property'
        );
        return state;
      }
      state.phase = 'ROLL_DICE';
      addLog(
        state,
        `🚀 Гру розпочато! Першим ходить ${state.players[0].name}.`,
        'info'
      );
      return state;
    }

    case 'DRAFT_PICK_CELL': {
      const draft = state.starterDraft;
      if (state.phase !== 'STARTER_DRAFT' || !draft) return prevState;
      const expectedPickerId = draft.order[draft.currentPickerIndex];
      if (!expectedPickerId || action.playerId !== expectedPickerId) {
        return prevState;
      }
      const picker = getPlayerById(state, expectedPickerId);
      if (!picker || picker.isBankrupt) return prevState;

      const cell = getCellConfig(board, action.cellId);
      const prop = state.properties[action.cellId];
      if (!cell || cell.type !== 'STREET' || !prop || prop.ownerId !== null) {
        return prevState;
      }

      // Prevent completing a full color monopoly during starter draft
      if (cell.group) {
        const groupCells = getGroupCells(board, cell.group);
        const alreadyOwned = groupCells.filter(
          (gc) => state.properties[gc.id]?.ownerId === picker.id
        ).length;
        if (alreadyOwned >= groupCells.length - 1) {
          return prevState;
        }
      }

      prop.ownerId = picker.id;
      draft.remainingPicksByPlayer[picker.id] = Math.max(
        0,
        (draft.remainingPicksByPlayer[picker.id] ?? 1) - 1
      );
      addLog(
        state,
        `🎯 ${picker.name} обирає стартове місто «${cell.name}».`,
        'property'
      );

      // Find next player with remaining picks
      const totalPlayers = draft.order.length;
      let nextPickerIdx = -1;
      for (let step = 1; step <= totalPlayers; step++) {
        const candIdx = (draft.currentPickerIndex + step) % totalPlayers;
        const candId = draft.order[candIdx];
        if ((draft.remainingPicksByPlayer[candId] ?? 0) > 0) {
          nextPickerIdx = candIdx;
          break;
        }
      }

      if (nextPickerIdx === -1) {
        state.starterDraft = null;
        state.phase = 'ROLL_DICE';
        state.turnIndex = 0;
        addLog(
          state,
          `🚀 Бліц-драфт завершено! Першим ходить ${state.players[0].name}.`,
          'info'
        );
      } else {
        draft.currentPickerIndex = nextPickerIdx;
        const nextIdx = state.players.findIndex(
          (p) => p.id === draft.order[nextPickerIdx]
        );
        if (nextIdx >= 0) {
          state.turnIndex = nextIdx;
        }
      }
      return state;
    }

    case 'SEND_CHAT': {
      const text = (action.text || '').trim().slice(0, 140);
      if (!text) return prevState;
      const sender = getPlayerById(state, action.playerId);
      const senderName =
        sender?.name ??
        (action.playerId === 'spectator' ? 'Спостерігач' : 'Гравець');
      addLog(state, `💬 ${senderName}: ${text}`, 'chat');
      return state;
    }

    case 'DISMISS_CARD': {
      state.lastCard = null;
      return state;
    }

    case 'SEND_REACTION': {
      const sender = getPlayerById(state, action.playerId);
      if (!sender || sender.isBankrupt) return prevState;
      const emoji = (action.emoji || '').trim().slice(0, 8);
      const text = action.text ? action.text.trim().slice(0, 40) : undefined;
      if (!emoji && !text) return prevState;
      if (!state.reactions) state.reactions = [];
      state.reactions.push({
        id: `react-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        playerId: sender.id,
        emoji,
        text,
        timestamp: Date.now(),
      });
      if (state.reactions.length > 8) {
        state.reactions = state.reactions.slice(-8);
      }
      return state;
    }

    case 'PAY_JAIL_FINE': {
      if (
        state.phase !== 'JAIL_DECISION' ||
        action.playerId !== currentPlayer.id ||
        !currentPlayer.inJail ||
        currentPlayer.balance < 50
      ) {
        return prevState;
      }
      currentPlayer.balance -= 50;
      if (state.settings.freeParkingJackpot) {
        state.freeParkingPot += 50;
      }
      currentPlayer.inJail = false;
      currentPlayer.jailTurns = 0;
      state.phase = 'ROLL_DICE';
      addLog(
        state,
        `🔓 ${currentPlayer.name} сплачує заставу 50 ₴ і виходить із В'язниці.`,
        'money'
      );
      return state;
    }

    case 'USE_JAIL_CARD': {
      if (
        state.phase !== 'JAIL_DECISION' ||
        action.playerId !== currentPlayer.id ||
        !currentPlayer.inJail ||
        currentPlayer.jailFreeCards <= 0
      ) {
        return prevState;
      }
      currentPlayer.jailFreeCards -= 1;
      currentPlayer.inJail = false;
      currentPlayer.jailTurns = 0;
      state.phase = 'ROLL_DICE';
      addLog(
        state,
        `🎫 ${currentPlayer.name} використовує картку безкоштовного виходу з В'язниці!`,
        'card'
      );
      return state;
    }

    case 'ROLL_DICE': {
      if (
        (state.phase !== 'ROLL_DICE' && state.phase !== 'JAIL_DECISION') ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }

      const d1 = action.forcedDice
        ? action.forcedDice[0]
        : Math.floor(Math.random() * 6) + 1;
      const d2 = action.forcedDice
        ? action.forcedDice[1]
        : Math.floor(Math.random() * 6) + 1;
      const sum = d1 + d2;
      const isDouble = d1 === d2;

      state.lastDice = [d1, d2];
      state.lastCard = null;

      // Rolling while inside Jail
      if (currentPlayer.inJail) {
        if (isDouble) {
          currentPlayer.inJail = false;
          currentPlayer.jailTurns = 0;
          state.canRollAgain = false;
          state.doublesStreak = 0;
          state.previousPosition = currentPlayer.position;
          currentPlayer.position = (currentPlayer.position + sum) % 40;
          const cell = getCellConfig(board, currentPlayer.position);
          addLog(
            state,
            `🎲 ${currentPlayer.name} викидає дубль (${d1}+${d2}), виходить із В'язниці та переходить на «${cell.name}»!`,
            'info'
          );
          resolveLanding(state, board, currentPlayer);
          return state;
        }

        currentPlayer.jailTurns += 1;
        if (currentPlayer.jailTurns >= 3) {
          currentPlayer.inJail = false;
          currentPlayer.jailTurns = 0;
          state.canRollAgain = false;
          if (currentPlayer.balance >= 50) {
            currentPlayer.balance -= 50;
            if (state.settings.freeParkingJackpot) {
              state.freeParkingPot += 50;
            }
            state.previousPosition = currentPlayer.position;
            currentPlayer.position = (currentPlayer.position + sum) % 40;
            const cell = getCellConfig(board, currentPlayer.position);
            addLog(
              state,
              `🎲 ${currentPlayer.name} кидає ${d1}+${d2} (3-тя спроба), примусово сплачує 50 ₴ і переходить на «${cell.name}».`,
              'money'
            );
            resolveLanding(state, board, currentPlayer);
          } else {
            addLog(
              state,
              `🎲 ${currentPlayer.name} не викинув дубль утретє і повинен сплатити 50 ₴ штрафу.`,
              'alert'
            );
            chargePlayerOrCreateDebt(
              state,
              currentPlayer.id,
              'BANK',
              50,
              "штраф за вихід із В'язниці"
            );
          }
          return state;
        }

        addLog(
          state,
          `🎲 ${currentPlayer.name} кидає ${d1}+${d2} — не дубль, залишається у В'язниці (${currentPlayer.jailTurns}/3).`,
          'info'
        );
        state.phase = 'MANAGEMENT';
        return state;
      }

      // Normal roll outside Jail
      if (isDouble) {
        state.doublesStreak += 1;
        if (state.doublesStreak >= 3) {
          addLog(
            state,
            `🎲 ${currentPlayer.name} викидає 3-й дубль поспіль (${d1}+${d2})!`,
            'alert'
          );
          sendPlayerToJail(state, currentPlayer, 'перевищення швидкості (3 дублі)');
          return state;
        }
        state.canRollAgain = true;
      } else {
        state.doublesStreak = 0;
        state.canRollAgain = false;
      }

      const oldPos = currentPlayer.position;
      state.previousPosition = oldPos;
      const rawNextPos = oldPos + sum;
      if (rawNextPos >= 40) {
        payStartSalary(state, currentPlayer);
      }

      currentPlayer.position = rawNextPos % 40;
      const landedCell = getCellConfig(board, currentPlayer.position);
      addLog(
        state,
        `🎲 ${currentPlayer.name} кидає ${d1} + ${d2} = ${sum}${
          isDouble ? ' (ДУБЛЬ!)' : ''
        } → «${landedCell.name}».`,
        'info'
      );

      resolveLanding(state, board, currentPlayer);
      return state;
    }

    case 'BUY_PROPERTY': {
      if (
        state.phase !== 'BUY_DECISION' ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }
      const cell = getCellConfig(board, currentPlayer.position);
      const prop = state.properties[cell.id];
      const price = cell.price ?? 0;

      if (!prop || prop.ownerId !== null || currentPlayer.balance < price) {
        return prevState;
      }

      currentPlayer.balance -= price;
      prop.ownerId = currentPlayer.id;
      state.phase = 'MANAGEMENT';
      addLog(
        state,
        `🏠 ${currentPlayer.name} купує «${cell.name}» за ${price} ₴.`,
        'property'
      );
      return state;
    }

    case 'DECLINE_PROPERTY': {
      if (
        state.phase !== 'BUY_DECISION' ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }
      const cell = getCellConfig(board, currentPlayer.position);
      addLog(
        state,
        `${currentPlayer.name} відмовляється купувати «${cell.name}» за номіналом.`,
        'info'
      );
      if (state.settings.enableAuctions) {
        startAuctionIfPossible(state, board, cell.id);
      } else {
        state.phase = 'MANAGEMENT';
      }
      return state;
    }

    case 'AUCTION_BID': {
      const auction = state.activeAuction;
      if (
        state.phase !== 'AUCTION' ||
        !auction ||
        auction.currentBidderId !== action.playerId
      ) {
        return prevState;
      }
      const bidder = getPlayerById(state, action.playerId);
      const minBid = Math.max(10, auction.currentBid + 10);
      if (!bidder || action.amount < minBid || bidder.balance < action.amount) {
        return prevState;
      }

      auction.currentBid = action.amount;
      auction.highestBidderId = bidder.id;
      const cell = getCellConfig(board, auction.cellId);
      addLog(
        state,
        `🔨 ${bidder.name} піднімає ставку за «${cell.name}» до ${action.amount} ₴.`,
        'auction'
      );

      // Filter out other participants who cannot afford the next minimum bid
      const nextMin = auction.currentBid + 10;
      auction.participantIds = auction.participantIds.filter((pid) => {
        if (pid === auction.highestBidderId) return true;
        const p = getPlayerById(state, pid);
        return Boolean(p && !p.isBankrupt && p.balance >= nextMin);
      });

      if (auction.participantIds.length <= 1) {
        finalizeAuctionWinner(state, board, auction);
        return state;
      }

      const currentIdx = auction.participantIds.indexOf(bidder.id);
      const nextIdx = (currentIdx + 1) % auction.participantIds.length;
      auction.currentBidderId = auction.participantIds[nextIdx];
      return state;
    }

    case 'AUCTION_PASS': {
      const auction = state.activeAuction;
      if (
        state.phase !== 'AUCTION' ||
        !auction ||
        auction.currentBidderId !== action.playerId
      ) {
        return prevState;
      }
      const passer = getPlayerById(state, action.playerId);
      const currentIdx = auction.participantIds.indexOf(action.playerId);
      if (currentIdx === -1) return prevState;

      auction.participantIds.splice(currentIdx, 1);
      if (passer) {
        addLog(state, `${passer.name} пасує на аукціоні.`, 'auction');
      }

      if (auction.participantIds.length === 0) {
        finalizeAuctionWinner(state, board, auction);
        return state;
      }

      if (
        auction.participantIds.length === 1 &&
        auction.highestBidderId === auction.participantIds[0]
      ) {
        finalizeAuctionWinner(state, board, auction);
        return state;
      }

      const nextIdx = currentIdx % auction.participantIds.length;
      auction.currentBidderId = auction.participantIds[nextIdx];
      return state;
    }

    case 'BUILD_HOUSE': {
      if (
        state.phase !== 'MANAGEMENT' ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }
      const check = canBuildHouse(state, board, action.playerId, action.cellId);
      if (!check.ok) return prevState;

      const cell = getCellConfig(board, action.cellId);
      const prop = state.properties[action.cellId];
      const cost = getEffectiveHouseCost(state, cell);

      currentPlayer.balance -= cost;
      if (!state.builtCellIdsThisTurn) {
        state.builtCellIdsThisTurn = [];
      }
      state.builtCellIdsThisTurn.push(action.cellId);

      const housesForHotel = getHousesForHotel(state);
      if (prop.houses === housesForHotel) {
        prop.houses = 5;
        state.bankHotelsLeft -= 1;
        state.bankHousesLeft += housesForHotel;
        addLog(
          state,
          `🏨 ${currentPlayer.name} відкриває ГОТЕЛЬ у місті «${cell.name}» (-${cost} ₴)!`,
          'property'
        );
      } else {
        prop.houses += 1;
        state.bankHousesLeft -= 1;
        addLog(
          state,
          `🏗️ ${currentPlayer.name} будує будинок №${prop.houses} у «${cell.name}» (-${cost} ₴).`,
          'property'
        );
      }
      return state;
    }

    case 'BUILD_GROUP_HOUSE': {
      if (
        state.phase !== 'MANAGEMENT' ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }
      const check = canBuildGroupHouse(
        state,
        board,
        action.playerId,
        action.group
      );
      if (!check.ok) return prevState;

      const housesForHotel = getHousesForHotel(state);
      currentPlayer.balance -= check.totalCost;
      if (!state.builtCellIdsThisTurn) {
        state.builtCellIdsThisTurn = [];
      }

      for (const cid of check.cellIds) {
        const prop = state.properties[cid];
        state.builtCellIdsThisTurn.push(cid);
        if (check.isHotelUpgrade) {
          prop.houses = 5;
          state.bankHotelsLeft -= 1;
          state.bankHousesLeft += housesForHotel;
        } else {
          prop.houses += 1;
          state.bankHousesLeft -= 1;
        }
      }

      const groupLabel = COLOR_GROUP_META[action.group]?.name ?? action.group;
      addLog(
        state,
        check.isHotelUpgrade
          ? `🏨 ${currentPlayer.name} відкриває готелі на всій монополії «${groupLabel}» (${check.cellIds.length}×, -${check.totalCost} ₴)!`
          : `🏗️ ${currentPlayer.name} піднімає рівень усієї монополії «${groupLabel}» (+${check.cellIds.length} буд., -${check.totalCost} ₴).`,
        'property'
      );
      return state;
    }

    case 'SELL_HOUSE': {
      if (
        state.phase !== 'MANAGEMENT' &&
        state.phase !== 'DEBT_RESOLUTION' &&
        state.phase !== 'BUY_DECISION'
      ) {
        return prevState;
      }
      if (action.playerId !== currentPlayer.id) return prevState;

      const check = canSellHouse(state, board, action.playerId, action.cellId);
      if (!check.ok) return prevState;

      const cell = getCellConfig(board, action.cellId);
      const prop = state.properties[action.cellId];
      const refund = Math.floor((cell.houseCost ?? 0) / 2);

      const housesForHotel = getHousesForHotel(state);
      if (prop.houses === 5) {
        prop.houses = housesForHotel;
        state.bankHotelsLeft += 1;
        state.bankHousesLeft = Math.max(0, state.bankHousesLeft - housesForHotel);
        currentPlayer.balance += refund;
        addLog(
          state,
          `${currentPlayer.name} продає готель у «${cell.name}» (+${refund} ₴).`,
          'property'
        );
      } else {
        prop.houses -= 1;
        state.bankHousesLeft += 1;
        currentPlayer.balance += refund;
        addLog(
          state,
          `${currentPlayer.name} продає будинок у «${cell.name}» (+${refund} ₴).`,
          'property'
        );
      }
      return state;
    }

    case 'MORTGAGE_PROPERTY': {
      if (
        state.phase !== 'MANAGEMENT' &&
        state.phase !== 'DEBT_RESOLUTION' &&
        state.phase !== 'BUY_DECISION'
      ) {
        return prevState;
      }
      if (action.playerId !== currentPlayer.id) return prevState;

      const check = canMortgageProperty(
        state,
        board,
        action.playerId,
        action.cellId
      );
      if (!check.ok) return prevState;

      const cell = getCellConfig(board, action.cellId);
      const prop = state.properties[action.cellId];
      const val = cell.mortgageValue ?? 0;

      prop.isMortgaged = true;
      currentPlayer.balance += val;
      addLog(
        state,
        `🔒 ${currentPlayer.name} закладає «${cell.name}» у банк (+${val} ₴).`,
        'money'
      );
      return state;
    }

    case 'UNMORTGAGE_PROPERTY': {
      if (
        state.phase !== 'MANAGEMENT' ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }
      const check = canUnmortgageProperty(
        state,
        board,
        action.playerId,
        action.cellId
      );
      if (!check.ok) return prevState;

      const cell = getCellConfig(board, action.cellId);
      const prop = state.properties[action.cellId];
      const cost = getUnmortgageCost(cell);

      currentPlayer.balance -= cost;
      prop.isMortgaged = false;
      addLog(
        state,
        `🔓 ${currentPlayer.name} викуповує «${cell.name}» із застави (-${cost} ₴).`,
        'property'
      );
      return state;
    }

    case 'PAY_PENDING_DEBT': {
      const debt = state.pendingDebt;
      if (
        state.phase !== 'DEBT_RESOLUTION' ||
        !debt ||
        action.playerId !== debt.debtorId
      ) {
        return prevState;
      }
      const debtor = getPlayerById(state, debt.debtorId);
      if (!debtor || debtor.balance < debt.amount) {
        return prevState;
      }

      debtor.balance -= debt.amount;
      if (debt.creditorId === 'BANK') {
        if (state.settings.freeParkingJackpot) {
          state.freeParkingPot += debt.amount;
        }
      } else {
        const creditor = getPlayerById(state, debt.creditorId);
        if (creditor) {
          creditor.balance += debt.amount;
          recordRentPayment(
            state,
            debt.debtorId,
            debt.creditorId,
            debt.amount,
            debt.cellId
          );
        }
      }

      addLog(
        state,
        `✅ ${debtor.name} погашає борг у розмірі ${debt.amount} ₴ (${debt.reason}).`,
        'money'
      );
      state.pendingDebt = null;
      state.phase = 'MANAGEMENT';
      return state;
    }

    case 'TAKE_BANK_LOAN': {
      if (
        !state.settings.enableBankLoan ||
        (state.phase !== 'MANAGEMENT' && state.phase !== 'DEBT_RESOLUTION')
      ) {
        return prevState;
      }
      const borrower = getPlayerById(state, action.playerId);
      if (
        !borrower ||
        borrower.isBankrupt ||
        borrower.hasUsedLoan ||
        (state.phase === 'MANAGEMENT' && borrower.id !== currentPlayer.id) ||
        (state.phase === 'DEBT_RESOLUTION' &&
          state.pendingDebt?.debtorId !== borrower.id)
      ) {
        return prevState;
      }

      borrower.balance += BANK_LOAN_PRINCIPAL;
      borrower.hasUsedLoan = true;
      borrower.loanRemainingPayments = BANK_LOAN_PAYMENTS;
      addLog(
        state,
        `🏦 ${borrower.name} бере екстрений кредит у Банку: +${BANK_LOAN_PRINCIPAL} ₴ (погашення по ${BANK_LOAN_INSTALLMENT} ₴ за ${BANK_LOAN_PAYMENTS} кіл).`,
        'money'
      );
      return state;
    }

    case 'DECLARE_BANKRUPTCY': {
      const debt = state.pendingDebt;
      if (
        state.phase !== 'DEBT_RESOLUTION' ||
        !debt ||
        action.playerId !== debt.debtorId
      ) {
        return prevState;
      }
      const debtor = getPlayerById(state, debt.debtorId);
      if (!debtor) return prevState;

      // Liquidate all buildings at 50%
      const housesForHotel = getHousesForHotel(state);
      for (const cell of board.cells) {
        const prop = state.properties[cell.id];
        if (!prop || prop.ownerId !== debtor.id || prop.houses <= 0) continue;
        const effectiveBuilds =
          prop.houses === 5 ? housesForHotel + 1 : prop.houses;
        const refund = effectiveBuilds * Math.floor((cell.houseCost ?? 0) / 2);
        if (prop.houses === 5) {
          state.bankHotelsLeft += 1;
        } else {
          state.bankHousesLeft += prop.houses;
        }
        prop.houses = 0;
        debtor.balance += refund;
      }

      if (debt.creditorId !== 'BANK') {
        const creditor = getPlayerById(state, debt.creditorId);
        if (creditor) {
          creditor.balance += debtor.balance;
          creditor.jailFreeCards += debtor.jailFreeCards;
          for (const prop of Object.values(state.properties)) {
            if (prop.ownerId === debtor.id) {
              prop.ownerId = creditor.id;
            }
          }
          addLog(
            state,
            `💥 ${debtor.name} оголошує БАНКРУТСТВО! Усі активи та ${debtor.balance} ₴ переходять до ${creditor.name}.`,
            'alert'
          );
        }
      } else {
        for (const prop of Object.values(state.properties)) {
          if (prop.ownerId === debtor.id) {
            prop.ownerId = null;
            prop.houses = 0;
            prop.isMortgaged = false;
          }
        }
        addLog(
          state,
          `💥 ${debtor.name} банкрутує перед Банком! Усі його міста знову стають вільними.`,
          'alert'
        );
      }

      debtor.balance = 0;
      debtor.jailFreeCards = 0;
      debtor.isBankrupt = true;
      state.pendingDebt = null;
      ensureStats(state).bankruptcyTurnByPlayer[debtor.id] = state.turnNumber;

      advanceToNextPlayer(state, board);
      return state;
    }

    case 'SURRENDER': {
      if (state.phase === 'GAME_OVER' || state.phase === 'TURN_ORDER_ROLL') {
        return prevState;
      }
      const quitter = getPlayerById(state, action.playerId);
      if (!quitter || quitter.isBankrupt) return prevState;

      // Return all buildings and properties back to the Bank
      for (const cell of board.cells) {
        const prop = state.properties[cell.id];
        if (!prop || prop.ownerId !== quitter.id) continue;
        if (prop.houses === 5) {
          state.bankHotelsLeft += 1;
        } else if (prop.houses > 0) {
          state.bankHousesLeft += prop.houses;
        }
        prop.ownerId = null;
        prop.houses = 0;
        prop.isMortgaged = false;
      }

      quitter.balance = 0;
      quitter.jailFreeCards = 0;
      quitter.isBankrupt = true;
      ensureStats(state).bankruptcyTurnByPlayer[quitter.id] = state.turnNumber;

      addLog(
        state,
        `🏳️ ${quitter.name} здається і покидає гру! Усі його компанії повертаються до Банку.`,
        'alert'
      );

      if (state.pendingDebt?.debtorId === quitter.id) {
        state.pendingDebt = null;
      }

      if (
        state.activeTrade &&
        (state.activeTrade.fromPlayerId === quitter.id ||
          state.activeTrade.toPlayerId === quitter.id)
      ) {
        state.activeTrade = null;
        if (state.phase === 'TRADE_OFFER') {
          state.phase = state.pendingDebt ? 'DEBT_RESOLUTION' : 'MANAGEMENT';
        }
      }

      if (state.activeAuction) {
        const auc = state.activeAuction;
        auc.participantIds = auc.participantIds.filter(
          (id) => id !== quitter.id
        );
        if (auc.highestBidderId === quitter.id) {
          auc.highestBidderId = null;
          auc.currentBid = 0;
        }
        if (auc.participantIds.length === 0) {
          state.activeAuction = null;
          state.phase = 'MANAGEMENT';
        } else if (
          auc.participantIds.length === 1 &&
          auc.highestBidderId &&
          auc.highestBidderId === auc.participantIds[0]
        ) {
          // Remaining single highest bidder wins immediately
          const winner = getPlayerById(state, auc.highestBidderId);
          const aucCell = getCellConfig(board, auc.cellId);
          if (winner && state.properties[auc.cellId]) {
            winner.balance -= auc.currentBid;
            state.properties[auc.cellId].ownerId = winner.id;
            const st = ensureStats(state);
            st.auctionsWonByPlayer[winner.id] =
              (st.auctionsWonByPlayer[winner.id] ?? 0) + 1;
            addLog(
              state,
              `🔨 ${winner.name} виграє аукціон за «${aucCell.name}» за ${auc.currentBid} ₴!`,
              'auction'
            );
          }
          state.activeAuction = null;
          state.phase = 'MANAGEMENT';
        } else if (auc.currentBidderId === quitter.id) {
          auc.currentBidderId = auc.participantIds[0];
        }
      }

      const remainingPlayers = state.players.filter((p) => !p.isBankrupt);
      if (remainingPlayers.length <= 1) {
        recordNetWorthSnapshot(state, board);
        state.winnerId = remainingPlayers[0]?.id ?? null;
        state.phase = 'GAME_OVER';
        state.activeAuction = null;
        state.activeTrade = null;
        state.pendingDebt = null;
        if (remainingPlayers[0]) {
          addLog(
            state,
            `🏆 ${remainingPlayers[0].name} перемагає у грі «Монополія: Міста України»!`,
            'alert'
          );
        }
        return state;
      }

      if (currentPlayer.id === quitter.id) {
        advanceToNextPlayer(state, board);
      }
      return state;
    }

    case 'PROPOSE_TRADE': {
      if (
        (state.phase !== 'MANAGEMENT' && state.phase !== 'DEBT_RESOLUTION') ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }

      if (
        state.settings.limitTradesPerTurn &&
        (state.tradeOffersThisTurn ?? 0) >= 1
      ) {
        return prevState;
      }

      const {
        toPlayerId,
        offerCash,
        requestCash,
        offerPropertyIds,
        requestPropertyIds,
        offerJailCards,
        requestJailCards,
      } = action.offer;

      const partner = getPlayerById(state, toPlayerId);
      if (
        !partner ||
        partner.isBankrupt ||
        partner.id === currentPlayer.id ||
        offerCash < 0 ||
        requestCash < 0 ||
        offerJailCards < 0 ||
        requestJailCards < 0
      ) {
        return prevState;
      }

      if (
        currentPlayer.balance < offerCash ||
        partner.balance < requestCash ||
        currentPlayer.jailFreeCards < offerJailCards ||
        partner.jailFreeCards < requestJailCards
      ) {
        return prevState;
      }

      const validOffered = offerPropertyIds.every((cid) =>
        isTradableProperty(state, board, currentPlayer.id, cid)
      );
      const validRequested = requestPropertyIds.every((cid) =>
        isTradableProperty(state, board, partner.id, cid)
      );
      if (!validOffered || !validRequested) {
        return prevState;
      }

      const hasAnything =
        offerCash > 0 ||
        requestCash > 0 ||
        offerPropertyIds.length > 0 ||
        requestPropertyIds.length > 0 ||
        offerJailCards > 0 ||
        requestJailCards > 0;
      if (!hasAnything) return prevState;

      const trade: TradeOffer = {
        id: `trade-${Date.now()}`,
        fromPlayerId: currentPlayer.id,
        toPlayerId: partner.id,
        offerCash,
        requestCash,
        offerPropertyIds: [...new Set(offerPropertyIds)],
        requestPropertyIds: [...new Set(requestPropertyIds)],
        offerJailCards,
        requestJailCards,
        counterCount: 0,
      };

      state.activeTrade = trade;
      state.tradeOffersThisTurn = (state.tradeOffersThisTurn ?? 0) + 1;
      state.phase = 'TRADE_OFFER';
      addLog(
        state,
        `🤝 ${currentPlayer.name} пропонує угоду обміну гравцю ${partner.name}.`,
        'trade'
      );
      return state;
    }

    case 'COUNTER_TRADE': {
      const prevTrade = state.activeTrade;
      if (
        state.phase !== 'TRADE_OFFER' ||
        !prevTrade ||
        action.playerId !== prevTrade.toPlayerId
      ) {
        return prevState;
      }

      if (
        state.settings.limitTradesPerTurn &&
        (state.counterOffersThisTurn ?? 0) >= 1
      ) {
        return prevState;
      }

      const {
        toPlayerId,
        offerCash,
        requestCash,
        offerPropertyIds,
        requestPropertyIds,
        offerJailCards,
        requestJailCards,
      } = action.offer;

      // Counter-offer must be directed back to the player who sent the previous offer
      if (toPlayerId !== prevTrade.fromPlayerId) {
        return prevState;
      }

      const sender = getPlayerById(state, action.playerId);
      const partner = getPlayerById(state, toPlayerId);
      if (
        !sender ||
        sender.isBankrupt ||
        !partner ||
        partner.isBankrupt ||
        sender.id === partner.id ||
        offerCash < 0 ||
        requestCash < 0 ||
        offerJailCards < 0 ||
        requestJailCards < 0
      ) {
        return prevState;
      }

      if (
        sender.balance < offerCash ||
        partner.balance < requestCash ||
        sender.jailFreeCards < offerJailCards ||
        partner.jailFreeCards < requestJailCards
      ) {
        return prevState;
      }

      const validOffered = offerPropertyIds.every((cid) =>
        isTradableProperty(state, board, sender.id, cid)
      );
      const validRequested = requestPropertyIds.every((cid) =>
        isTradableProperty(state, board, partner.id, cid)
      );
      if (!validOffered || !validRequested) {
        return prevState;
      }

      const hasAnything =
        offerCash > 0 ||
        requestCash > 0 ||
        offerPropertyIds.length > 0 ||
        requestPropertyIds.length > 0 ||
        offerJailCards > 0 ||
        requestJailCards > 0;
      if (!hasAnything) return prevState;

      const counterTrade: TradeOffer = {
        id: `trade-${Date.now()}`,
        fromPlayerId: sender.id,
        toPlayerId: partner.id,
        offerCash,
        requestCash,
        offerPropertyIds: [...new Set(offerPropertyIds)],
        requestPropertyIds: [...new Set(requestPropertyIds)],
        offerJailCards,
        requestJailCards,
        counterCount: (prevTrade.counterCount ?? 0) + 1,
      };

      state.activeTrade = counterTrade;
      state.counterOffersThisTurn = (state.counterOffersThisTurn ?? 0) + 1;
      state.phase = 'TRADE_OFFER';
      addLog(
        state,
        `🔄 ${sender.name} надсилає зустрічну пропозицію обміну гравцю ${partner.name}.`,
        'trade'
      );
      return state;
    }

    case 'ACCEPT_TRADE': {
      const trade = state.activeTrade;
      if (
        state.phase !== 'TRADE_OFFER' ||
        !trade ||
        action.playerId !== trade.toPlayerId
      ) {
        return prevState;
      }
      const initiator = getPlayerById(state, trade.fromPlayerId);
      const recipient = getPlayerById(state, trade.toPlayerId);
      if (!initiator || !recipient) return prevState;

      if (
        initiator.balance < trade.offerCash ||
        recipient.balance < trade.requestCash
      ) {
        state.activeTrade = null;
        state.phase = state.pendingDebt ? 'DEBT_RESOLUTION' : 'MANAGEMENT';
        return state;
      }

      initiator.balance =
        initiator.balance - trade.offerCash + trade.requestCash;
      recipient.balance =
        recipient.balance - trade.requestCash + trade.offerCash;

      initiator.jailFreeCards =
        initiator.jailFreeCards - trade.offerJailCards + trade.requestJailCards;
      recipient.jailFreeCards =
        recipient.jailFreeCards - trade.requestJailCards + trade.offerJailCards;

      for (const cid of trade.offerPropertyIds) {
        if (state.properties[cid]?.ownerId === initiator.id) {
          state.properties[cid].ownerId = recipient.id;
        }
      }
      for (const cid of trade.requestPropertyIds) {
        if (state.properties[cid]?.ownerId === recipient.id) {
          state.properties[cid].ownerId = initiator.id;
        }
      }

      const stats = ensureStats(state);
      stats.tradesCompletedByPlayer[initiator.id] =
        (stats.tradesCompletedByPlayer[initiator.id] ?? 0) + 1;
      stats.tradesCompletedByPlayer[recipient.id] =
        (stats.tradesCompletedByPlayer[recipient.id] ?? 0) + 1;

      addLog(
        state,
        `🤝 ${recipient.name} приймає пропозицію обміну від ${initiator.name}!`,
        'trade'
      );
      state.activeTrade = null;
      state.phase = state.pendingDebt ? 'DEBT_RESOLUTION' : 'MANAGEMENT';
      return state;
    }

    case 'REJECT_TRADE': {
      const trade = state.activeTrade;
      if (
        state.phase !== 'TRADE_OFFER' ||
        !trade ||
        action.playerId !== trade.toPlayerId
      ) {
        return prevState;
      }
      const recipient = getPlayerById(state, trade.toPlayerId);
      if (recipient) {
        addLog(
          state,
          `${recipient.name} відхиляє пропозицію обміну.`,
          'trade'
        );
      }

      // Record rejection memory so bots wait & escalate instead of repeating the same offer
      if (trade.requestPropertyIds.length > 0) {
        if (!state.rejectedTrades) state.rejectedTrades = [];
        for (const reqCid of trade.requestPropertyIds) {
          const existing = state.rejectedTrades.find(
            (r) =>
              r.fromPlayerId === trade.fromPlayerId &&
              r.toPlayerId === trade.toPlayerId &&
              r.requestedCellId === reqCid
          );
          if (existing) {
            existing.rejectCount += 1;
            existing.lastTurn = state.turnNumber;
            existing.lastOfferCash = trade.offerCash;
            existing.lastOfferPropertyIds = [...trade.offerPropertyIds];
          } else {
            state.rejectedTrades.push({
              fromPlayerId: trade.fromPlayerId,
              toPlayerId: trade.toPlayerId,
              requestedCellId: reqCid,
              lastTurn: state.turnNumber,
              rejectCount: 1,
              lastOfferCash: trade.offerCash,
              lastOfferPropertyIds: [...trade.offerPropertyIds],
            });
          }
        }
        if (state.rejectedTrades.length > 60) {
          state.rejectedTrades = state.rejectedTrades.slice(-60);
        }
      }

      state.activeTrade = null;
      state.phase = state.pendingDebt ? 'DEBT_RESOLUTION' : 'MANAGEMENT';
      return state;
    }

    case 'CANCEL_TRADE': {
      const trade = state.activeTrade;
      if (
        state.phase !== 'TRADE_OFFER' ||
        !trade ||
        action.playerId !== trade.fromPlayerId
      ) {
        return prevState;
      }
      state.activeTrade = null;
      state.phase = state.pendingDebt ? 'DEBT_RESOLUTION' : 'MANAGEMENT';
      return state;
    }

    case 'END_BY_TIME_LIMIT': {
      if (state.phase === 'GAME_OVER') return prevState;
      recordNetWorthSnapshot(state, board);
      const activePlayers = state.players.filter((p) => !p.isBankrupt);
      if (activePlayers.length === 0) return prevState;
      const sorted = [...activePlayers].sort(
        (a, b) =>
          getPlayerNetWorth(state, board, b.id) -
          getPlayerNetWorth(state, board, a.id)
      );
      const winner = sorted[0];
      const bestWorth = getPlayerNetWorth(state, board, winner.id);
      state.winnerId = winner.id;
      state.phase = 'GAME_OVER';
      state.activeAuction = null;
      state.activeTrade = null;
      state.pendingDebt = null;
      addLog(
        state,
        `⏱️ Час партії вийшов! За найбільшим капіталом (${bestWorth} ₴) перемагає ${winner.name}!`,
        'alert'
      );
      return state;
    }

    case 'END_TURN': {
      if (
        state.phase !== 'MANAGEMENT' ||
        action.playerId !== currentPlayer.id
      ) {
        return prevState;
      }

      if (state.canRollAgain && !currentPlayer.inJail) {
        state.canRollAgain = false;
        state.phase = 'ROLL_DICE';
        addLog(
          state,
          `🎲 ${currentPlayer.name} отримує додатковий кидок за дубль!`,
          'info'
        );
        return state;
      }

      advanceToNextPlayer(state, board);
      return state;
    }
  }
}
