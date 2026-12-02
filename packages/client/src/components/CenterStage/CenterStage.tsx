import React from 'react';
import {
  getCellConfig,
  getPlayerLiquidationValue,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import {
  AlertTriangle,
  Check,
  Dices,
  Gavel,
  Handshake,
  KeyRound,
  Skull,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getAvatarEmoji } from '../../utils/boardLayout';
import { PropertyCardView } from './PropertyCardView';

const DICE_DOTS: Record<number, string> = {
  1: '⚀',
  2: '⚁',
  3: '⚂',
  4: '⚃',
  5: '⚄',
  6: '⚅',
};

export const CenterStage: React.FC = () => {
  const { game, selectedCellId, dispatch, openTradeModal, selectCell } =
    useGameStore();

  if (!game) return null;

  const currentPlayer = game.players[game.turnIndex];
  const isHumanTurn = !currentPlayer.isBot;
  const currentCell = getCellConfig(UKRAINE_BOARD, currentPlayer.position);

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

  return (
    <div
      style={{ gridRow: '2 / 11', gridColumn: '2 / 11' }}
      className="bg-gradient-to-b from-slate-950/95 via-slate-900/95 to-slate-950/95 border border-slate-800 m-0.5 sm:m-1 rounded-xl flex flex-col justify-between p-2 sm:p-4 overflow-y-auto"
    >
      {/* Top Row: Turn Status + Dice */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-sm sm:text-base border border-white/80 shrink-0 shadow"
            style={{ backgroundColor: currentPlayer.color }}
          >
            {getAvatarEmoji(currentPlayer.avatar)}
          </span>
          <div className="truncate">
            <div className="text-xs sm:text-sm font-extrabold text-white truncate">
              {currentPlayer.name}
              {currentPlayer.isBot && (
                <span className="ml-1.5 text-[10px] font-semibold text-sky-300 bg-sky-950 px-1.5 py-0.5 rounded">
                  БОТ
                </span>
              )}
            </div>
            <div className="text-[11px] font-bold text-emerald-400">
              {currentPlayer.balance} ₴
              {currentPlayer.inJail && (
                <span className="ml-1.5 text-amber-400">• У В’язниці</span>
              )}
            </div>
          </div>
        </div>

        {/* Dice Display */}
        {game.lastDice && (
          <div className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 px-2.5 py-1 rounded-xl">
            <span className="text-2xl sm:text-3xl leading-none text-white">
              {DICE_DOTS[game.lastDice[0]]}
            </span>
            <span className="text-2xl sm:text-3xl leading-none text-white">
              {DICE_DOTS[game.lastDice[1]]}
            </span>
            <span className="text-xs font-extrabold text-amber-300 ml-1">
              ={game.lastDice[0] + game.lastDice[1]}
            </span>
          </div>
        )}
      </div>

      {/* Drawn Card Banner */}
      {game.lastCard && (
        <div className="my-1.5 bg-amber-500/15 border border-amber-400/40 rounded-xl px-3 py-2 flex items-start justify-between gap-2">
          <div className="text-xs">
            <div className="font-extrabold text-amber-300">
              🃏 {game.lastCard.deck === 'CHANCE' ? 'ШАНС' : 'СКАРБНИЦЯ'}:{' '}
              {game.lastCard.title}
            </div>
            <div className="text-slate-200 text-[11px] mt-0.5">
              {game.lastCard.description}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              dispatch({ type: 'DISMISS_CARD', playerId: currentPlayer.id })
            }
            className="text-slate-400 hover:text-white p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Middle Interactive Stage */}
      <div className="flex-1 flex items-center justify-center py-1.5">
        {/* 1. AUCTION ARENA */}
        {game.phase === 'AUCTION' && auction && activeBidder ? (
          <div className="w-full max-w-sm bg-slate-900 border-2 border-amber-400/70 rounded-xl p-3 space-y-2.5 shadow-xl">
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
                className="px-2 py-0.5 rounded text-white font-bold"
                style={{ backgroundColor: activeBidder.color }}
              >
                {activeBidder.name} ({activeBidder.balance} ₴)
              </span>
            </div>

            {!activeBidder.isBot && (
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
                      className="bg-amber-400 hover:bg-amber-300 disabled:opacity-30 text-slate-950 font-extrabold text-xs py-2 rounded-lg transition"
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
                  className="bg-slate-800 hover:bg-rose-900/70 text-slate-200 font-bold text-xs py-2 rounded-lg border border-slate-700 transition"
                >
                  Пас
                </button>
              </div>
            )}
          </div>
        ) : game.phase === 'TRADE_OFFER' && trade && tradeFrom && tradeTo ? (
          /* 2. TRADE OFFER REVIEW */
          <div className="w-full max-w-sm bg-slate-900 border-2 border-sky-500/70 rounded-xl p-3 space-y-2.5 shadow-xl text-xs">
            <div className="font-extrabold text-sky-300 flex items-center gap-1.5 text-sm">
              <Handshake className="w-4 h-4" /> Пропозиція обміну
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

            {!tradeTo.isBot ? (
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'ACCEPT_TRADE', playerId: tradeTo.id })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-2 rounded-lg"
                >
                  <Check className="w-4 h-4" /> Прийняти ({tradeTo.name})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'REJECT_TRADE', playerId: tradeTo.id })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-2 rounded-lg"
                >
                  <X className="w-4 h-4" /> Відхилити
                </button>
              </div>
            ) : (
              <div className="text-center text-sky-300 animate-pulse py-1">
                🤖 {tradeTo.name} обмірковує пропозицію...
              </div>
            )}
          </div>
        ) : game.phase === 'DEBT_RESOLUTION' && debt && debtor ? (
          /* 3. DEBT RESOLUTION PANEL */
          <div className="w-full max-w-sm bg-rose-950/50 border-2 border-rose-500/80 rounded-xl p-3 space-y-2.5 shadow-xl text-xs">
            <div className="flex items-center gap-1.5 text-rose-300 font-extrabold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Необхідно погасити борг: {debt.amount} ₴
            </div>
            <p className="text-slate-200 text-[11px]">
              Причина: <strong>{debt.reason}</strong>. Оберіть свої міста на дошці або у списку гравців, щоб продати будинки чи закласти ділянки.
            </p>
            <div className="bg-slate-950/80 rounded-lg p-2 flex justify-between items-center">
              <span>Готівка зараз:</span>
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

            {/* Quick clickable list of debtor's unmortgaged properties */}
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
              {UKRAINE_BOARD.cells
                .filter((c) => game.properties[c.id]?.ownerId === debtor.id)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCell(c.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                      game.properties[c.id]?.isMortgaged
                        ? 'bg-slate-900 text-slate-500 border-slate-800'
                        : 'bg-slate-800 text-amber-200 border-amber-500/40 hover:bg-slate-700'
                    }`}
                  >
                    {c.shortName}
                  </button>
                ))}
            </div>

            {!debtor.isBot && (
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={debtor.balance < debt.amount}
                  onClick={() =>
                    dispatch({
                      type: 'PAY_PENDING_DEBT',
                      playerId: debtor.id,
                    })
                  }
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 text-slate-950 font-extrabold py-2 rounded-lg transition"
                >
                  Сплатити {debt.amount} ₴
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
                    getPlayerLiquidationValue(game, UKRAINE_BOARD, debtor.id) >=
                    debt.amount
                      ? 'У вас ще є активи для продажу!'
                      : 'Активи вичерпано'
                  }
                  className="inline-flex items-center gap-1 bg-rose-700 hover:bg-rose-600 text-white font-bold px-3 py-2 rounded-lg transition"
                >
                  <Skull className="w-3.5 h-3.5" /> Банкрут
                </button>
              </div>
            )}
          </div>
        ) : (
          /* 4. DEFAULT INSPECTED OR ACTIVE PROPERTY CARD */
          <PropertyCardView game={game} cellId={selectedCellId} />
        )}
      </div>

      {/* Bottom Row: Primary Turn Controls */}
      <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
        {isHumanTurn ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {game.phase === 'JAIL_DECISION' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'ROLL_DICE', playerId: currentPlayer.id })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-xl shadow transition"
                >
                  <Dices className="w-4 h-4" /> Кинути на дубль
                </button>
                <button
                  type="button"
                  disabled={currentPlayer.balance < 50}
                  onClick={() =>
                    dispatch({
                      type: 'PAY_JAIL_FINE',
                      playerId: currentPlayer.id,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 font-bold text-xs py-2.5 px-3 rounded-xl transition"
                >
                  Штраф 50 ₴
                </button>
                {currentPlayer.jailFreeCards > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'USE_JAIL_CARD',
                        playerId: currentPlayer.id,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs py-2.5 px-3 rounded-xl transition"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Картка
                  </button>
                )}
              </>
            )}

            {game.phase === 'ROLL_DICE' && (
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: 'ROLL_DICE', playerId: currentPlayer.id })
                }
                className="w-full sm:w-auto min-w-[200px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold text-sm sm:text-base py-2.5 px-6 rounded-xl shadow-lg transition"
              >
                <Dices className="w-5 h-5" />
                Кинути кубики
              </button>
            )}

            {game.phase === 'BUY_DECISION' && (
              <>
                <button
                  type="button"
                  disabled={currentPlayer.balance < (currentCell.price ?? 0)}
                  onClick={() =>
                    dispatch({
                      type: 'BUY_PROPERTY',
                      playerId: currentPlayer.id,
                    })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-slate-950 font-extrabold text-xs sm:text-sm py-2.5 px-4 rounded-xl shadow transition"
                >
                  Купити «{currentCell.shortName}» ({currentCell.price} ₴)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'DECLINE_PROPERTY',
                      playerId: currentPlayer.id,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition"
                >
                  <Gavel className="w-4 h-4" />
                  {game.settings.enableAuctions ? 'На аукціон' : 'Пропустити'}
                </button>
              </>
            )}

            {game.phase === 'MANAGEMENT' && (
              <>
                <button
                  type="button"
                  onClick={() => openTradeModal()}
                  className="inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition"
                >
                  <Handshake className="w-4 h-4" /> Обмін
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'END_TURN', playerId: currentPlayer.id })
                  }
                  className="flex-1 sm:flex-initial min-w-[170px] inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-extrabold text-xs sm:text-sm py-2.5 px-6 rounded-xl shadow transition"
                >
                  {game.canRollAgain && !currentPlayer.inJail
                    ? '🎲 Кинути ще раз (Дубль!)'
                    : 'Завершити хід →'}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="text-center text-xs font-semibold text-sky-300 py-1.5 animate-pulse">
            🤖 Хід виконує {currentPlayer.name}...
          </div>
        )}

        {/* Compact Last Event Ticker */}
        {game.logs[0] && (
          <div className="text-[11px] text-slate-400 text-center truncate px-1">
            {game.logs[0].text}
          </div>
        )}
      </div>
    </div>
  );
};
