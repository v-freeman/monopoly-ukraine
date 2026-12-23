import React from 'react';
import {
  canMortgageProperty,
  canSellHouse,
  COLOR_GROUP_META,
  getCellConfig,
  getGroupCells,
  getPlayerLiquidationValue,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import {
  AlertTriangle,
  Check,
  Dices,
  Gavel,
  Handshake,
  Lock,
  MinusCircle,
  Play,
  RefreshCw,
  Skull,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { canControlPlayer, useGameStore } from '../../store/useGameStore';
import { getContrastTextColor } from '../../utils/boardLayout';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { CityCoatOfArms } from '../Common/CityCoatOfArms';
import { PropertyCardView } from './PropertyCardView';

const DICE_DOTS: Record<number, string> = {
  1: '⚀',
  2: '⚁',
  3: '⚂',
  4: '⚃',
  5: '⚄',
  6: '⚅',
};

interface InteractiveStagePanelProps {
  fullWidth?: boolean;
  includeCardBanner?: boolean;
}

export const InteractiveStagePanel: React.FC<InteractiveStagePanelProps> = ({
  fullWidth = false,
  includeCardBanner = false,
}) => {
  const {
    game,
    myPlayerId,
    selectedCellId,
    movingToken,
    dispatch,
    selectCell,
    openTradeModal,
    openCounterTradeModal,
  } = useGameStore();

  if (!game) return null;

  const currentPlayer = game.players[game.turnIndex];
  const isMoving = Boolean(movingToken);

  const showCardBanner =
    Boolean(game.lastCard) &&
    (!movingToken ||
      movingToken.path
        .slice(1, movingToken.stepIndex + 1)
        .some((c, idx) => c === movingToken.path[idx]));

  const auction = game.activeAuction;
  const activeBidder = auction
    ? game.players.find((p) => p.id === auction.currentBidderId)
    : null;
  const highestBidder = auction?.highestBidderId
    ? game.players.find((p) => p.id === auction.highestBidderId)
    : null;

  const trade = game.activeTrade;
  const tradeFrom = trade
    ? game.players.find((p) => p.id === trade.fromPlayerId)
    : null;
  const tradeTo = trade
    ? game.players.find((p) => p.id === trade.toPlayerId)
    : null;

  const debt = game.pendingDebt;
  const debtor = debt
    ? game.players.find((p) => p.id === debt.debtorId)
    : null;

  const containerWidthClass = fullWidth ? 'w-full' : 'w-full max-w-sm';
  const selectedCell = getCellConfig(UKRAINE_BOARD, selectedCellId);
  const isCardPrimaryCenter =
    includeCardBanner &&
    showCardBanner &&
    Boolean(game.lastCard) &&
    !isMoving &&
    game.phase === 'MANAGEMENT' &&
    (selectedCell.type === 'CHANCE' || selectedCell.type === 'CHEST');

  return (
    <div
      className={`w-full flex flex-col items-center justify-center space-y-2.5 ${
        fullWidth ? 'space-y-3' : ''
      }`}
    >
      {/* Drawn Chance / Chest Card centered right where the Property Card sits */}
      {includeCardBanner && showCardBanner && game.lastCard && !isCardPrimaryCenter && (
        <div
          key={`card-banner-${game.lastCard.deck}-${game.lastCard.id}-${game.turnNumber}`}
          className={`${containerWidthClass} animate-card-flip bg-gradient-to-b from-amber-500/20 to-slate-900/95 border-2 border-amber-400/60 rounded-xl px-3.5 py-2.5 shadow-xl flex items-start justify-between gap-2 text-center`}
        >
          <div className="flex-1 text-xs">
            <div className="font-extrabold text-amber-300 uppercase tracking-wide">
              {game.lastCard.deck === 'CHANCE' ? '❓ ШАНС' : '🎁 СКАРБНИЦЯ'}:{' '}
              {game.lastCard.title}
            </div>
            <div className="text-slate-100 text-xs mt-1 leading-snug">
              {game.lastCard.description}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              dispatch({ type: 'DISMISS_CARD', playerId: currentPlayer.id })
            }
            className="text-slate-400 hover:text-white p-0.5 shrink-0"
            title="Закрити картку"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isCardPrimaryCenter && game.lastCard ? (
        <div
          key={`card-primary-${game.lastCard.deck}-${game.lastCard.id}-${game.turnNumber}`}
          className={`${containerWidthClass} animate-card-flip bg-slate-900/95 border-2 border-amber-400/75 rounded-xl shadow-2xl overflow-hidden text-center`}
        >
          <div
            className={`px-3 py-2.5 flex items-center justify-between gap-2 ${
              game.lastCard.deck === 'CHANCE'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950'
                : 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white'
            }`}
          >
            <span className="w-5" />
            <span className="text-xs sm:text-sm font-black uppercase tracking-wider">
              {game.lastCard.deck === 'CHANCE'
                ? '❓ Картка «Шанс»'
                : '🎁 Громадська скарбниця'}
            </span>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'DISMISS_CARD', playerId: currentPlayer.id })
              }
              className="p-0.5 rounded hover:bg-black/15 transition"
              title="Закрити картку"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 sm:p-5 space-y-2.5">
            <div className="text-base sm:text-lg font-extrabold text-amber-300 leading-snug">
              {game.lastCard.title}
            </div>
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
              {game.lastCard.description}
            </p>
          </div>
        </div>
      ) : isMoving ? (
        <PropertyCardView
          game={game}
          cellId={selectedCellId}
          fullWidth={fullWidth}
        />
      ) : /* 0. TURN ORDER DICE ROLL-OFF */
      game.phase === 'TURN_ORDER_ROLL' && game.turnOrder ? (
        <div
          className={`${containerWidthClass} bg-slate-900 border-2 border-amber-400/75 rounded-xl p-3 space-y-2.5 shadow-xl text-xs`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-extrabold uppercase text-amber-300 text-xs">
              {game.turnOrder.isFinalized ? (
                <>
                  <Trophy className="w-4 h-4" /> Черговість визначено
                </>
              ) : (
                <>
                  <Dices className="w-4 h-4" /> Жеребкування ходу
                </>
              )}
            </span>
            {game.turnOrder.round > 1 && !game.turnOrder.isFinalized && (
              <span className="text-[10px] font-bold bg-rose-950 text-rose-200 border border-rose-700/60 px-2 py-0.5 rounded-full">
                ⚔️ Розв’язання нічиєї
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-300">
            {game.turnOrder.isFinalized
              ? 'Гравців відсортовано від найбільшої суми кубиків до найменшої:'
              : 'Кожен кидає кубики: у кого більше — ходить першим, у кого менше — останнім.'}
          </p>

          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {[...game.turnOrder.rolls]
              .sort((a, b) => {
                const aHas = a.history.length > 0 ? 1 : 0;
                const bHas = b.history.length > 0 ? 1 : 0;
                if (aHas !== bHas) return bHas - aHas;
                const len = Math.max(a.history.length, b.history.length);
                for (let i = 0; i < len; i++) {
                  const diff = (b.history[i] ?? 0) - (a.history[i] ?? 0);
                  if (diff !== 0) return diff;
                }
                return 0;
              })
              .map((entry, idx) => {
                const p = game.players.find((pl) => pl.id === entry.playerId);
                if (!p) return null;
                const isRollingNow =
                  !game.turnOrder?.isFinalized &&
                  game.turnOrder?.currentRollerId === p.id;
                const rankLabel =
                  idx === 0
                    ? '🥇 1'
                    : idx === 1
                      ? '🥈 2'
                      : idx === 2
                        ? '🥉 3'
                        : `#${idx + 1}`;

                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border ${
                      isRollingNow
                        ? 'bg-amber-400/15 border-amber-400'
                        : game.turnOrder?.isFinalized && idx === 0
                          ? 'bg-emerald-500/15 border-emerald-500/60'
                          : 'bg-slate-950/75 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {(game.turnOrder?.isFinalized ||
                        entry.history.length > 0) && (
                        <span className="text-[11px] font-extrabold text-amber-300 w-7 shrink-0">
                          {rankLabel}
                        </span>
                      )}
                      <PlayerToken3D
                        avatar={p.avatar}
                        color={p.color}
                        variant="pawn"
                        className="w-6 h-6 shrink-0"
                      />
                      <span className="font-bold text-slate-100 truncate">
                        {p.name}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      {entry.dice ? (
                        <div className="inline-flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                          {entry.history.length > 1 && (
                            <span className="text-[10px] text-slate-400 mr-0.5">
                              ({entry.history.slice(0, -1).join('=')})→
                            </span>
                          )}
                          <span className="text-base leading-none text-white">
                            {DICE_DOTS[entry.dice[0]]}
                          </span>
                          <span className="text-base leading-none text-white">
                            {DICE_DOTS[entry.dice[1]]}
                          </span>
                          <span className="font-extrabold text-amber-300 ml-0.5">
                            ={entry.sum}
                          </span>
                        </div>
                      ) : isRollingNow ? (
                        <span className="text-[11px] font-bold text-amber-300 animate-pulse">
                          {entry.history.length > 0
                            ? `Нічия (${entry.history[entry.history.length - 1]}) • Кидає...`
                            : 'Кидає зараз...'}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          {entry.history.length > 0
                            ? `Нічия (${entry.history[entry.history.length - 1]})`
                            : 'Очікує'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>

          {!game.turnOrder.isFinalized ? (
            (() => {
              const roller = game.players.find(
                (p) => p.id === game.turnOrder?.currentRollerId
              );
              return canControlPlayer(game, myPlayerId, roller) && roller ? (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'ROLL_TURN_ORDER', playerId: roller.id })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold py-2.5 px-4 rounded-xl shadow transition"
                >
                  <Dices className="w-4 h-4" />
                  Кинути кубики ({roller.name})
                </button>
              ) : (
                <div className="text-center text-[11px] text-sky-300 animate-pulse pt-0.5">
                  {roller?.isBot
                    ? `🤖 ${roller.name} кидає кубики...`
                    : `⏳ Очікуємо кидок від ${roller?.name ?? 'гравця'}...`}
                </div>
              );
            })()
          ) : canControlPlayer(game, myPlayerId, game.players[0]) ? (
            <button
              type="button"
              onClick={() =>
                dispatch({
                  type: 'START_FIRST_TURN',
                  playerId: game.players[0].id,
                })
              }
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold py-2.5 px-4 rounded-xl shadow transition"
            >
              <Play className="w-4 h-4 fill-current" />
              Почати 1-й хід ({game.players[0].name})
            </button>
          ) : (
            <div className="text-center text-[11px] text-emerald-300 animate-pulse pt-0.5">
              🚀 Першим ходить {game.players[0]?.name}...
            </div>
          )}
        </div>
      ) : /* 0.5. STARTER BLITZ DRAFT */
      game.phase === 'STARTER_DRAFT' && game.starterDraft ? (
        (() => {
          const draft = game.starterDraft;
          const pickerId = draft.order[draft.currentPickerIndex];
          const picker = game.players.find((p) => p.id === pickerId);
          const canPick = canControlPlayer(game, myPlayerId, picker);
          const remaining = pickerId
            ? (draft.remainingPicksByPlayer[pickerId] ?? 0)
            : 0;
          const freeStreets = UKRAINE_BOARD.cells.filter((c) => {
            if (c.type !== 'STREET' || game.properties[c.id]?.ownerId !== null) {
              return false;
            }
            if (picker && c.group) {
              const gCells = getGroupCells(UKRAINE_BOARD, c.group);
              const owned = gCells.filter(
                (gc) => game.properties[gc.id]?.ownerId === picker.id
              ).length;
              if (owned >= gCells.length - 1) return false;
            }
            return true;
          });

          return (
            <div
              className={`${containerWidthClass} bg-slate-900 border-2 border-emerald-400/75 rounded-xl p-3 space-y-2.5 shadow-xl text-xs`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold uppercase text-emerald-300 text-xs">
                  🎯 Бліц-драфт стартових міст
                </span>
                {picker && (
                  <span className="text-[10px] font-bold bg-slate-800 text-amber-300 border border-slate-700 px-2 py-0.5 rounded-full">
                    Залишилось: {remaining}
                  </span>
                )}
              </div>

              {picker && (
                <div className="flex items-center gap-2 bg-slate-950/70 border border-slate-800 rounded-lg px-2.5 py-1.5">
                  <PlayerToken3D
                    avatar={picker.avatar}
                    color={picker.color}
                    variant="pawn"
                    className="w-6 h-6 shrink-0"
                  />
                  <span className="font-bold text-white truncate">
                    Обирає: {picker.name}
                  </span>
                </div>
              )}

              {canPick && picker ? (
                <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pt-0.5">
                  {freeStreets.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'DRAFT_PICK_CELL',
                          playerId: picker.id,
                          cellId: c.id,
                        })
                      }
                      style={{
                        borderLeftColor: c.group
                          ? COLOR_GROUP_META[c.group].hex
                          : '#64748b',
                      }}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-950/90 hover:bg-emerald-950/70 border border-slate-700 hover:border-emerald-400 border-l-4 text-xs font-semibold text-slate-100 transition"
                    >
                      <CityCoatOfArms cellId={c.id} className="w-4 h-4" />
                      <span>{c.shortName}</span>
                      <span className="text-[10px] text-amber-300 font-bold">
                        {c.price}₴
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center text-sky-300 animate-pulse py-3">
                  ⏳ Очікуємо вибір гравця {picker?.name}...
                </div>
              )}
            </div>
          );
        })()
      ) : /* 1. AUCTION ARENA */
      game.phase === 'AUCTION' && auction && activeBidder ? (
        <>
          <div
            className={`${containerWidthClass} bg-slate-900 border-2 border-amber-400/70 rounded-xl p-3 space-y-2.5 shadow-xl`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase text-amber-300">
                <Gavel className="w-4 h-4" /> Аукціон
              </span>
              <span className="text-[11px] text-slate-400">
                Учасників: {auction.participantIds.length}
              </span>
            </div>

            <div className="text-center bg-slate-950/70 rounded-lg p-2 border border-slate-800">
              <div className="text-sm sm:text-base font-extrabold text-white">
                {getCellConfig(UKRAINE_BOARD, auction.cellId).name}
              </div>
              <div className="text-[11px] text-slate-400">
                Номінал: {getCellConfig(UKRAINE_BOARD, auction.cellId).price} ₴
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-black text-amber-400">
                {auction.currentBid > 0
                  ? `${auction.currentBid} ₴`
                  : 'Ставок ще немає'}
              </div>
              {highestBidder && (
                <div className="text-[11px] text-emerald-300 font-semibold">
                  Лідер: {highestBidder.name}
                </div>
              )}
            </div>

            <div className="text-xs text-center font-semibold text-slate-200">
              Слово за:{' '}
              <span
                className="px-2 py-0.5 rounded font-bold"
                style={{
                  backgroundColor: activeBidder.color,
                  color: getContrastTextColor(activeBidder.color),
                }}
              >
                {activeBidder.name} ({activeBidder.balance} ₴)
              </span>
            </div>

            {canControlPlayer(game, myPlayerId, activeBidder) ? (
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[10, 25, 50].map((step) => {
                  const bidAmount =
                    auction.currentBid === 0 ? step : auction.currentBid + step;
                  return (
                    <button
                      key={step}
                      type="button"
                      disabled={activeBidder.balance < bidAmount}
                      onClick={() =>
                        dispatch({
                          type: 'AUCTION_BID',
                          playerId: activeBidder.id,
                          amount: bidAmount,
                        })
                      }
                      className="bg-amber-400 hover:bg-amber-300 disabled:opacity-30 text-slate-950 font-extrabold text-xs py-2.5 sm:py-2 rounded-lg transition"
                    >
                      {bidAmount}₴
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'AUCTION_PASS',
                      playerId: activeBidder.id,
                    })
                  }
                  className="bg-slate-800 hover:bg-rose-900/70 text-slate-200 font-bold text-xs py-2.5 sm:py-2 rounded-lg border border-slate-700 transition"
                >
                  Пас
                </button>
              </div>
            ) : (
              <div className="text-center text-[11px] text-amber-200/80 animate-pulse pt-1">
                {activeBidder.isBot
                  ? `🤖 ${activeBidder.name} обмірковує ставку...`
                  : `⏳ Очікуємо ставку від ${activeBidder.name}...`}
              </div>
            )}
          </div>

          {fullWidth && (
            <PropertyCardView
              game={game}
              cellId={auction.cellId}
              fullWidth={true}
            />
          )}
        </>
      ) : game.phase === 'TRADE_OFFER' && trade && tradeFrom && tradeTo ? (
        /* 2. TRADE OFFER REVIEW */
        <div
          className={`${containerWidthClass} bg-slate-900 border-2 border-sky-500/70 rounded-xl p-3 space-y-2.5 shadow-xl text-xs`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="font-extrabold text-sky-300 flex items-center gap-1.5 text-sm">
              <Handshake className="w-4 h-4" /> Пропозиція обміну
            </div>
            {(trade.counterCount ?? 0) > 0 && (
              <span className="text-[10px] font-extrabold bg-amber-400/20 text-amber-300 border border-amber-400/50 px-2 py-0.5 rounded-full">
                🔄 Зустрічна #{trade.counterCount}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-950/70 p-2 rounded-lg border border-slate-800 space-y-1">
              <div className="font-bold text-white truncate">
                {tradeFrom.name} дає:
              </div>
              {trade.offerCash > 0 && (
                <div className="text-emerald-400 font-bold">
                  +{trade.offerCash} ₴
                </div>
              )}
              {trade.offerJailCards > 0 && (
                <div className="text-amber-300">
                  🎫 Карток в’язниці: {trade.offerJailCards}
                </div>
              )}
              {trade.offerPropertyIds.map((cid) => (
                <div key={cid} className="text-slate-200 truncate">
                  • {getCellConfig(UKRAINE_BOARD, cid).name}
                </div>
              ))}
              {trade.offerCash === 0 &&
                trade.offerJailCards === 0 &&
                trade.offerPropertyIds.length === 0 && (
                  <div className="text-slate-500 italic">Нічого</div>
                )}
            </div>

            <div className="bg-slate-950/70 p-2 rounded-lg border border-slate-800 space-y-1">
              <div className="font-bold text-white truncate">
                {tradeTo.name} дає:
              </div>
              {trade.requestCash > 0 && (
                <div className="text-emerald-400 font-bold">
                  +{trade.requestCash} ₴
                </div>
              )}
              {trade.requestJailCards > 0 && (
                <div className="text-amber-300">
                  🎫 Карток в’язниці: {trade.requestJailCards}
                </div>
              )}
              {trade.requestPropertyIds.map((cid) => (
                <div key={cid} className="text-slate-200 truncate">
                  • {getCellConfig(UKRAINE_BOARD, cid).name}
                </div>
              ))}
              {trade.requestCash === 0 &&
                trade.requestJailCards === 0 &&
                trade.requestPropertyIds.length === 0 && (
                  <div className="text-slate-500 italic">Нічого</div>
                )}
            </div>
          </div>

          {canControlPlayer(game, myPlayerId, tradeTo) ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: 'ACCEPT_TRADE', playerId: tradeTo.id })
                }
                className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-2.5 sm:py-2 px-2 rounded-lg transition"
              >
                <Check className="w-4 h-4 shrink-0" /> Прийняти
              </button>
              {(() => {
                const counterLimitReached = Boolean(
                  game.settings.limitTradesPerTurn &&
                    (game.counterOffersThisTurn ?? 0) >= 1
                );
                return (
                  <button
                    type="button"
                    disabled={counterLimitReached}
                    onClick={() => openCounterTradeModal()}
                    title={
                      counterLimitReached
                        ? 'Ліміт: 1 зустрічна пропозиція за хід уже використана'
                        : 'Змінити умови та надіслати зустрічну пропозицію'
                    }
                    className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1 bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 font-extrabold py-2.5 sm:py-2 px-2 rounded-lg transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Зустрічна
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: 'REJECT_TRADE', playerId: tradeTo.id })
                }
                className="flex-1 min-w-[95px] inline-flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 sm:py-2 px-2 rounded-lg transition"
              >
                <X className="w-4 h-4 shrink-0" /> Відхилити
              </button>
            </div>
          ) : canControlPlayer(game, myPlayerId, tradeFrom) ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-sky-300 animate-pulse">
                {tradeTo.isBot
                  ? `🤖 ${tradeTo.name} обмірковує пропозицію...`
                  : `⏳ Очікуємо відповідь від ${tradeTo.name}...`}
              </span>
              {!tradeTo.isBot && (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'CANCEL_TRADE', playerId: tradeFrom.id })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 shrink-0"
                >
                  Скасувати
                </button>
              )}
            </div>
          ) : (
            <div className="text-center text-sky-300 animate-pulse py-1">
              🤝 {tradeTo.name} розглядає пропозицію від {tradeFrom.name}...
            </div>
          )}
        </div>
      ) : game.phase === 'DEBT_RESOLUTION' && debt && debtor ? (
        /* 3. DEBT RESOLUTION PANEL */
        (() => {
          const debtorCells = UKRAINE_BOARD.cells.filter(
            (c) => game.properties[c.id]?.ownerId === debtor.id
          );
          const isControllableDebtor = canControlPlayer(
            game,
            myPlayerId,
            debtor
          );
          const selectedProp = game.properties[selectedCellId];
          const isSelectedActionable =
            selectedProp?.ownerId === debtor.id &&
            (!selectedProp.isMortgaged || selectedProp.houses > 0);
          const effectiveCellId = isSelectedActionable
            ? selectedCellId
            : (debtorCells.find(
                (c) =>
                  (game.properties[c.id]?.houses ?? 0) > 0 ||
                  !game.properties[c.id]?.isMortgaged
              )?.id ??
              (selectedProp?.ownerId === debtor.id
                ? selectedCellId
                : (debtorCells[0]?.id ?? null)));

          const targetCell =
            effectiveCellId !== null
              ? getCellConfig(UKRAINE_BOARD, effectiveCellId)
              : null;
          const targetProp =
            effectiveCellId !== null
              ? game.properties[effectiveCellId]
              : undefined;
          const sellCheck =
            isControllableDebtor && targetCell
              ? canSellHouse(game, UKRAINE_BOARD, debtor.id, targetCell.id)
              : { ok: false };
          const mortgageCheck =
            isControllableDebtor && targetCell
              ? canMortgageProperty(
                  game,
                  UKRAINE_BOARD,
                  debtor.id,
                  targetCell.id
                )
              : { ok: false };
          const houseRefund = targetCell
            ? Math.floor((targetCell.houseCost ?? 0) / 2)
            : 0;
          const shortage = Math.max(0, debt.amount - debtor.balance);

          // Anti-crisis 1-click helpers: cheapest mortgageable non-monopoly (or any) & cheapest sellable house
          const quickMortgageCell =
            isControllableDebtor && shortage > 0
              ? debtorCells
                  .filter(
                    (c) =>
                      canMortgageProperty(
                        game,
                        UKRAINE_BOARD,
                        debtor.id,
                        c.id
                      ).ok
                  )
                  .sort((a, b) => (a.mortgageValue ?? 0) - (b.mortgageValue ?? 0))[0] ??
                null
              : null;

          const quickSellHouseCell =
            isControllableDebtor && shortage > 0
              ? debtorCells
                  .filter(
                    (c) =>
                      canSellHouse(game, UKRAINE_BOARD, debtor.id, c.id).ok
                  )
                  .sort((a, b) => (a.houseCost ?? 0) - (b.houseCost ?? 0))[0] ??
                null
              : null;

          return (
            <>
              <div
                className={`${containerWidthClass} bg-rose-950/55 border-2 border-rose-500/80 rounded-xl p-3 space-y-2.5 shadow-xl text-xs`}
              >
                <div className="flex items-center gap-1.5 text-rose-300 font-extrabold text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Необхідно погасити борг: {debt.amount} ₴
                </div>
                <p className="text-slate-200 text-[11px]">
                  Причина: <strong>{debt.reason}</strong>. Оберіть своє місто нижче та натисніть <strong>«Продати будинок»</strong> або <strong>«Закласти у банк»</strong>.
                </p>
                <div className="bg-slate-950/80 rounded-lg p-2 flex justify-between items-center">
                  <span>
                    Готівка зараз
                    {shortage > 0 && (
                      <span className="ml-1 text-rose-300 font-semibold">
                        (бракує {shortage} ₴)
                      </span>
                    )}
                    :
                  </span>
                  <span
                    className={`font-extrabold text-sm ${
                      debtor.balance >= debt.amount
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {debtor.balance} / {debt.amount} ₴
                  </span>
                </div>

                {/* Quick Anti-Crisis 1-Click Helper */}
                {isControllableDebtor &&
                  shortage > 0 &&
                  (quickMortgageCell ||
                    quickSellHouseCell ||
                    (game.settings.enableBankLoan && !debtor.hasUsedLoan)) && (
                    <div className="bg-amber-500/10 border border-amber-400/40 rounded-xl p-2 space-y-1.5">
                      <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                        <Zap className="w-3 h-3 shrink-0" />
                        Антикризовий помічник (1 клік)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {game.settings.enableBankLoan && !debtor.hasUsedLoan && (
                          <button
                            type="button"
                            onClick={() =>
                              dispatch({
                                type: 'TAKE_BANK_LOAN',
                                playerId: debtor.id,
                              })
                            }
                            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1 bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-[11px] py-1.5 px-2.5 rounded-lg transition"
                          >
                            🏦 Кредит Банку (+300₴)
                          </button>
                        )}
                        {quickMortgageCell && (
                          <button
                            type="button"
                            onClick={() =>
                              dispatch({
                                type: 'MORTGAGE_PROPERTY',
                                playerId: debtor.id,
                                cellId: quickMortgageCell.id,
                              })
                            }
                            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] py-1.5 px-2.5 rounded-lg transition"
                          >
                            <Lock className="w-3 h-3 shrink-0" />
                            Закласти {quickMortgageCell.shortName} (+
                            {quickMortgageCell.mortgageValue}₴)
                          </button>
                        )}
                        {quickSellHouseCell && (
                          <button
                            type="button"
                            onClick={() =>
                              dispatch({
                                type: 'SELL_HOUSE',
                                playerId: debtor.id,
                                cellId: quickSellHouseCell.id,
                              })
                            }
                            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1 bg-orange-400 hover:bg-orange-300 text-slate-950 font-extrabold text-[11px] py-1.5 px-2.5 rounded-lg transition"
                          >
                            <MinusCircle className="w-3 h-3 shrink-0" />
                            Продати будинок ({quickSellHouseCell.shortName} +
                            {Math.floor((quickSellHouseCell.houseCost ?? 0) / 2)}₴)
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                {debtorCells.length > 0 ? (
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                    {debtorCells.map((c) => {
                      const pState = game.properties[c.id];
                      const isPicked = effectiveCellId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectCell(c.id)}
                          className={`px-2 py-1 rounded text-[11px] font-semibold border transition ${
                            isPicked
                              ? 'ring-2 ring-amber-300 bg-slate-700 text-white border-amber-400'
                              : pState?.isMortgaged
                                ? 'bg-slate-900/80 text-slate-500 border-slate-800 line-through'
                                : 'bg-slate-800 text-amber-200 border-amber-500/40 hover:bg-slate-700'
                          }`}
                        >
                          {c.shortName}
                          {pState && pState.houses > 0 && (
                            <span className="ml-1 text-emerald-300">
                              {pState.houses === 5 ? '🏨' : `•${pState.houses}`}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400 italic">
                    У вас немає ділянок для продажу чи застави.
                  </div>
                )}

                {/* Direct Inline Sell House / Mortgage Action Box */}
                {isControllableDebtor && targetCell && targetProp && (
                  <div className="bg-slate-950/85 border border-slate-700/90 rounded-xl p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {targetCell.group && (
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{
                              backgroundColor:
                                COLOR_GROUP_META[targetCell.group].hex,
                            }}
                          />
                        )}
                        <span className="font-extrabold text-white truncate">
                          {targetCell.name}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                        {targetProp.isMortgaged
                          ? 'Під заставою'
                          : targetProp.houses === 5
                            ? '🏨 Готель'
                            : targetProp.houses > 0
                              ? `🏠 Будинків: ${targetProp.houses}`
                              : `Застава: +${targetCell.mortgageValue} ₴`}
                      </span>
                    </div>

                    {targetProp.isMortgaged ? (
                      <div className="text-[11px] text-slate-400">
                        🔒 Ця ділянка вже закладена — оберіть іншу зі списку вище.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {targetCell.type === 'STREET' &&
                          targetProp.houses > 0 && (
                            <button
                              type="button"
                              disabled={!sellCheck.ok}
                              onClick={() =>
                                dispatch({
                                  type: 'SELL_HOUSE',
                                  playerId: debtor.id,
                                  cellId: targetCell.id,
                                })
                              }
                              className="w-full inline-flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-35 text-slate-950 font-extrabold text-xs py-2 px-3 rounded-lg transition"
                            >
                              <MinusCircle className="w-3.5 h-3.5 shrink-0" />
                              Продати{' '}
                              {targetProp.houses === 5 ? 'готель' : 'будинок'} (+
                              {houseRefund} ₴)
                            </button>
                          )}

                        {!sellCheck.ok &&
                          targetProp.houses > 0 &&
                          sellCheck.reason && (
                            <div className="text-[10px] text-amber-300/90 text-center">
                              {sellCheck.reason}
                            </div>
                          )}

                        <button
                          type="button"
                          disabled={!mortgageCheck.ok}
                          onClick={() =>
                            dispatch({
                              type: 'MORTGAGE_PROPERTY',
                              playerId: debtor.id,
                              cellId: targetCell.id,
                            })
                          }
                          className="w-full inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-30 text-slate-950 font-extrabold text-xs py-2 px-3 rounded-lg transition"
                        >
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          Закласти «{targetCell.shortName}» у банк (+
                          {targetCell.mortgageValue} ₴)
                        </button>

                        {!mortgageCheck.ok && mortgageCheck.reason && (
                          <div className="text-[10px] text-amber-200/80 text-center">
                            {mortgageCheck.reason}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {isControllableDebtor ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={debtor.balance < debt.amount}
                      onClick={() =>
                        dispatch({
                          type: 'PAY_PENDING_DEBT',
                          playerId: debtor.id,
                        })
                      }
                      className="flex-1 min-w-[130px] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 text-slate-950 font-extrabold py-2.5 sm:py-2 px-3 rounded-lg transition"
                    >
                      Сплатити {debt.amount} ₴
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(
                        game.settings.limitTradesPerTurn &&
                          (game.tradeOffersThisTurn ?? 0) >= 1
                      )}
                      onClick={() => openTradeModal()}
                      title={
                        game.settings.limitTradesPerTurn &&
                        (game.tradeOffersThisTurn ?? 0) >= 1
                          ? 'Ліміт: 1 пропозиція обміну за хід уже використана'
                          : 'Запропонувати терміновий обмін іншому гравцю'
                      }
                      className="inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-sky-300 border border-slate-700 font-bold px-2.5 py-2.5 sm:py-2 rounded-lg transition"
                    >
                      <Handshake className="w-3.5 h-3.5" /> Обмін
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'DECLARE_BANKRUPTCY',
                          playerId: debtor.id,
                        })
                      }
                      title={
                        getPlayerLiquidationValue(
                          game,
                          UKRAINE_BOARD,
                          debtor.id
                        ) >= debt.amount
                          ? 'У вас ще є активи для продажу!'
                          : 'Активи вичерпано'
                      }
                      className="inline-flex items-center gap-1 bg-rose-700 hover:bg-rose-600 text-white font-bold px-3 py-2.5 sm:py-2 rounded-lg transition"
                    >
                      <Skull className="w-3.5 h-3.5" /> Банкрут
                    </button>
                  </div>
                ) : (
                  <div className="text-center text-rose-300 animate-pulse pt-1">
                    ⏳ {debtor.name} розпродає активи для погашення боргу...
                  </div>
                )}
              </div>

              {fullWidth && effectiveCellId !== null && (
                <PropertyCardView
                  game={game}
                  cellId={effectiveCellId}
                  fullWidth={true}
                />
              )}
            </>
          );
        })()
      ) : (
        /* 4. DEFAULT INSPECTED OR ACTIVE PROPERTY CARD */
        <PropertyCardView
          game={game}
          cellId={selectedCellId}
          fullWidth={fullWidth}
        />
      )}
    </div>
  );
};
