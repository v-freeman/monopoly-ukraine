export type ColorGroup =
  | 'brown'
  | 'lightBlue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkBlue';

export type CellType =
  | 'START'
  | 'STREET'
  | 'RAILROAD'
  | 'UTILITY'
  | 'TAX'
  | 'CHANCE'
  | 'CHEST'
  | 'JAIL'
  | 'FREE_PARKING'
  | 'GO_TO_JAIL';

export interface CellConfig {
  id: number;
  name: string;
  shortName: string;
  region?: string;
  type: CellType;
  group?: ColorGroup;
  price?: number;
  mortgageValue?: number;
  houseCost?: number;
  /** [base, 1 house, 2 houses, 3 houses, 4 houses, hotel] for STREET; [1..4 owned] for RAILROAD */
  rent?: number[];
  taxAmount?: number;
}

export type CardEffectType =
  | 'GAIN_MONEY'
  | 'PAY_MONEY'
  | 'PAY_PER_BUILDING'
  | 'MOVE_TO'
  | 'MOVE_STEPS'
  | 'GO_TO_JAIL'
  | 'GET_OUT_OF_JAIL_CARD'
  | 'COLLECT_FROM_PLAYERS'
  | 'PAY_TO_PLAYERS';

export interface CardConfig {
  id: number;
  deck: 'CHANCE' | 'CHEST';
  title: string;
  description: string;
  effect: CardEffectType;
  amount?: number;
  perHouse?: number;
  perHotel?: number;
  targetCellId?: number;
  steps?: number;
}

export interface BoardConfig {
  id: string;
  title: string;
  currencySymbol: string;
  cells: CellConfig[];
  chanceCards: CardConfig[];
  chestCards: CardConfig[];
}

export type HouseBuildMode = 'ANYWHERE' | 'ON_LANDING';

export type HouseBuildLimit = 'ONE_PER_CELL' | 'ONE_PER_TURN' | 'UNLIMITED';

export type JailRentRule = 'COLLECT' | 'FREEZE';

export interface GameSettings {
  startingCash: number;
  salary: number;
  enableAuctions: boolean;
  doubleRentOnMonopoly: boolean;
  freeParkingJackpot: boolean;
  houseBuildMode: HouseBuildMode;
  houseBuildLimit: HouseBuildLimit;
  jailRentRule: JailRentRule;
  /** Fast game mode: 2-3 random starter cities per player + hotel after 3 houses */
  fastMode?: boolean;
  /** Starter blitz draft: players take turns picking 2 starting cities */
  starterDraft?: boolean;
  /** Optional turn/auction timer in seconds (0 = disabled) */
  turnTimerSeconds?: number;
  /** Seasonal regional events triggering periodically during the match */
  seasonalEvents?: boolean;
  /** Optional match time limit in minutes (0 = unlimited) */
  gameTimeLimitMinutes?: number;
  /** Limit trading to at most 1 trade proposal and 1 counter-offer per turn */
  limitTradesPerTurn?: boolean;
  /** Whether mortgaged properties can be traded/sold to other players (default true) */
  allowTradeMortgaged?: boolean;
  /** Optional bank loan rule: 1x emergency +300 ₴ repaid at 75 ₴ over 5 START passes */
  enableBankLoan?: boolean;
}

export type SeasonalEventId =
  | 'TOURIST_SEASON'
  | 'TAX_HOLIDAY'
  | 'CONSTRUCTION_BOOM'
  | 'TRANSPORT_BOOM';

export interface ActiveSeasonalEvent {
  id: SeasonalEventId;
  emoji: string;
  title: string;
  description: string;
  startedTurn: number;
  endsTurn: number;
}

export type BotPersonality = 'balanced' | 'aggressive' | 'cautious';

export interface Player {
  id: string;
  name: string;
  color: string;
  avatar: string;
  balance: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  jailFreeCards: number;
  isBankrupt: boolean;
  isBot: boolean;
  botPersonality?: BotPersonality;
  isConnected: boolean;
  hasUsedLoan?: boolean;
  loanRemainingPayments?: number;
}

export interface PropertyState {
  ownerId: string | null;
  /** 0 = no buildings, 1..4 = houses, 5 = hotel */
  houses: number;
  isMortgaged: boolean;
}

export interface PendingDebt {
  debtorId: string;
  creditorId: string | 'BANK';
  amount: number;
  reason: string;
  /** Optional cell ID if this debt is rent for a specific property */
  cellId?: number;
  /** Phase to return to once debt is paid */
  resumePhase: 'MANAGEMENT' | 'END_TURN_AUTO';
}

export interface AuctionState {
  cellId: number;
  currentBid: number;
  highestBidderId: string | null;
  /** Players still participating in bidding */
  participantIds: string[];
  /** Whose turn it is to bid or pass in the auction */
  currentBidderId: string;
}

export interface TradeOffer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  requestCash: number;
  offerPropertyIds: number[];
  requestPropertyIds: number[];
  offerJailCards: number;
  requestJailCards: number;
  /** How many counter-offers have been exchanged in this negotiation */
  counterCount?: number;
}

export interface RejectedTradeMemory {
  fromPlayerId: string;
  toPlayerId: string;
  requestedCellId: number;
  lastTurn: number;
  rejectCount: number;
  lastOfferCash: number;
  lastOfferPropertyIds: number[];
}

export interface TurnOrderRollEntry {
  playerId: string;
  dice: [number, number] | null;
  sum: number | null;
  /** Roll sums across round 1 and any tie-breaker rounds */
  history: number[];
}

export interface TurnOrderState {
  round: number;
  rolls: TurnOrderRollEntry[];
  currentRollerId: string | null;
  isFinalized: boolean;
}

export interface StarterDraftState {
  order: string[];
  currentPickerIndex: number;
  remainingPicksByPlayer: Record<string, number>;
}

export type TurnPhase =
  | 'TURN_ORDER_ROLL'
  | 'STARTER_DRAFT'
  | 'JAIL_DECISION'
  | 'ROLL_DICE'
  | 'BUY_DECISION'
  | 'AUCTION'
  | 'DEBT_RESOLUTION'
  | 'TRADE_OFFER'
  | 'MANAGEMENT'
  | 'GAME_OVER';

export interface GameLogEntry {
  id: string;
  turn: number;
  timestamp: number;
  text: string;
  type: 'info' | 'money' | 'property' | 'card' | 'alert' | 'trade' | 'auction' | 'chat';
}

export interface RoomReaction {
  id: string;
  playerId: string;
  emoji: string;
  text?: string;
  timestamp: number;
}

export interface NetWorthSnapshot {
  turn: number;
  values: Record<string, number>;
}

export interface GameStats {
  netWorthHistory: NetWorthSnapshot[];
  biggestRent?: {
    amount: number;
    payerId: string;
    ownerId: string;
    cellId: number;
  } | null;
  rentEarnedByCell: Record<number, number>;
  auctionsWonByPlayer: Record<string, number>;
  tradesCompletedByPlayer: Record<string, number>;
  bankruptcyTurnByPlayer: Record<string, number>;
}

export interface GameState {
  roomId: string;
  mode: 'LOCAL' | 'ONLINE';
  settings: GameSettings;
  turnIndex: number;
  turnNumber: number;
  phase: TurnPhase;
  doublesStreak: number;
  canRollAgain: boolean;
  lastDice: [number, number] | null;
  previousPosition: number | null;
  freeParkingPot: number;
  bankHousesLeft: number;
  bankHotelsLeft: number;
  /** Cell IDs where the active player has already built a house/hotel during the current turn */
  builtCellIdsThisTurn?: number[];
  /** Number of trade proposals initiated during the current turn */
  tradeOffersThisTurn?: number;
  /** Number of counter-offers sent during the current turn */
  counterOffersThisTurn?: number;
  players: Player[];
  properties: Record<number, PropertyState>;
  decks: {
    chance: number[];
    chest: number[];
  };
  lastCard: CardConfig | null;
  turnOrder?: TurnOrderState | null;
  starterDraft?: StarterDraftState | null;
  pendingDebt: PendingDebt | null;
  activeAuction: AuctionState | null;
  activeTrade: TradeOffer | null;
  rejectedTrades?: RejectedTradeMemory[];
  winnerId: string | null;
  activeEvent?: ActiveSeasonalEvent | null;
  startedAt?: number;
  logs: GameLogEntry[];
  reactions?: RoomReaction[];
  stats?: GameStats;
}

export interface PlayerSetupInput {
  id?: string;
  name: string;
  color: string;
  avatar: string;
  isBot: boolean;
  botPersonality?: BotPersonality;
}

export type GameAction =
  | {
      type: 'ROLL_TURN_ORDER';
      playerId: string;
      forcedDice?: [number, number];
    }
  | { type: 'START_FIRST_TURN'; playerId: string }
  | { type: 'DRAFT_PICK_CELL'; playerId: string; cellId: number }
  | { type: 'ROLL_DICE'; playerId: string; forcedDice?: [number, number] }
  | { type: 'PAY_JAIL_FINE'; playerId: string }
  | { type: 'USE_JAIL_CARD'; playerId: string }
  | { type: 'BUY_PROPERTY'; playerId: string }
  | { type: 'DECLINE_PROPERTY'; playerId: string }
  | { type: 'AUCTION_BID'; playerId: string; amount: number }
  | { type: 'AUCTION_PASS'; playerId: string }
  | { type: 'BUILD_HOUSE'; playerId: string; cellId: number }
  | { type: 'BUILD_GROUP_HOUSE'; playerId: string; group: ColorGroup }
  | { type: 'SELL_HOUSE'; playerId: string; cellId: number }
  | { type: 'MORTGAGE_PROPERTY'; playerId: string; cellId: number }
  | { type: 'UNMORTGAGE_PROPERTY'; playerId: string; cellId: number }
  | { type: 'PAY_PENDING_DEBT'; playerId: string }
  | { type: 'TAKE_BANK_LOAN'; playerId: string }
  | { type: 'DECLARE_BANKRUPTCY'; playerId: string }
  | { type: 'SURRENDER'; playerId: string }
  | {
      type: 'PROPOSE_TRADE';
      playerId: string;
      offer: Omit<TradeOffer, 'id' | 'fromPlayerId' | 'counterCount'>;
    }
  | {
      type: 'COUNTER_TRADE';
      playerId: string;
      offer: Omit<TradeOffer, 'id' | 'fromPlayerId' | 'counterCount'>;
    }
  | { type: 'ACCEPT_TRADE'; playerId: string }
  | { type: 'REJECT_TRADE'; playerId: string }
  | { type: 'CANCEL_TRADE'; playerId: string }
  | { type: 'DISMISS_CARD'; playerId: string }
  | { type: 'SEND_REACTION'; playerId: string; emoji: string; text?: string }
  | { type: 'SEND_CHAT'; playerId: string; text: string }
  | { type: 'END_BY_TIME_LIMIT'; playerId: string }
  | { type: 'END_TURN'; playerId: string };
