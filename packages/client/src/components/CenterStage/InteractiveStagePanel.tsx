import React from 'react';
import {
  getCellConfig,
  getPlayerLiquidationValue,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import {
  AlertTriangle,
  Check,
  Gavel,
  Handshake,
  Skull,
  X,
} from 'lucide-react';
import { canControlPlayer, useGameStore } from '../../store/useGameStore';
import { PropertyCardView } from './PropertyCardView';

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

  return (
    <div
      className={`w-full flex flex-col items-center justify-center ${
        fullWidth ? 'space-y-3' : ''
      }`}
    >
      {/* Drawn Card Banner on Mobile below board */}
      {includeCardBanner && showCardBanner && game.lastCard && (
        <div className="w-full bg-amber-500/15 border border-amber-400/40 rounded-xl px-3.5 py-2.5 flex items-start justify-between gap-2">
          <div className="text-xs">
            <div className="font-extrabold text-amber-300">
              🃏 {game.lastCard.deck === 'CHANCE' ? 'ШАНС' : 'СКАРБНИЦЯ'}:{' '}
              {game.lastCard.title}
            </div>
            <div className="text-slate-200 text-xs mt-0.5">
              {game.lastCard.description}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              dispatch({ type: 'DISMISS_CARD', playerId: currentPlayer.id })
            }
            className="text-slate-400 hover:text-white p-0.5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isMoving ? (
        <PropertyCardView
          game={game}
          cellId={selectedCellId}
          fullWidth={fullWidth}
        />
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
                className="px-2 py-0.5 rounded text-white font-bold"
                style={{ backgroundColor: activeBidder.color }}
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

          {canControlPlayer(game, myPlayerId, tradeTo) ? (
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: 'ACCEPT_TRADE', playerId: tradeTo.id })
                }
                className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-2.5 sm:py-2 rounded-lg"
              >
                <Check className="w-4 h-4" /> Прийняти ({tradeTo.name})
              </button>
              <button
                type="button"
                onClick={() =>
                  dispatch({ type: 'REJECT_TRADE', playerId: tradeTo.id })
                }
                className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 sm:py-2 rounded-lg"
              >
                <X className="w-4 h-4" /> Відхилити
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
        <>
          <div
            className={`${containerWidthClass} bg-rose-950/50 border-2 border-rose-500/80 rounded-xl p-3 space-y-2.5 shadow-xl text-xs`}
          >
            <div className="flex items-center gap-1.5 text-rose-300 font-extrabold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Необхідно погасити борг: {debt.amount} ₴
            </div>
            <p className="text-slate-200 text-[11px]">
              Причина: <strong>{debt.reason}</strong>. Оберіть свої міста нижче,
              на дошці або у списку гравців, щоб продати будинки чи закласти
              ділянки.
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

            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              {UKRAINE_BOARD.cells
                .filter((c) => game.properties[c.id]?.ownerId === debtor.id)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectCell(c.id)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                      selectedCellId === c.id
                        ? 'ring-1 ring-amber-300 bg-slate-700 text-white border-amber-400'
                        : game.properties[c.id]?.isMortgaged
                          ? 'bg-slate-900 text-slate-500 border-slate-800'
                          : 'bg-slate-800 text-amber-200 border-amber-500/40 hover:bg-slate-700'
                    }`}
                  >
                    {c.shortName}
                  </button>
                ))}
            </div>

            {canControlPlayer(game, myPlayerId, debtor) ? (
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
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 text-slate-950 font-extrabold py-2.5 sm:py-2 rounded-lg transition"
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
                  className="inline-flex items-center gap-1 bg-rose-700 hover:bg-rose-600 text-white font-bold px-3 py-2.5 sm:py-2 rounded-lg transition"
                >
                  <Skull className="w-3.5 h-3.5" /> Банкрут
                </button>
              </div>
            ) : (
              <div className="text-center text-rose-300 animate-pulse pt-1">
                ⏳ {debtor.name} розпродаж активів для погашення боргу...
              </div>
            )}
          </div>

          {fullWidth && (
            <PropertyCardView
              game={game}
              cellId={selectedCellId}
              fullWidth={true}
            />
          )}
        </>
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
