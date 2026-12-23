import React from 'react';
import {
  COLOR_GROUP_META,
  getCellConfig,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import {
  ArrowDown,
  Clock,
  Dices,
  Gavel,
  Handshake,
  KeyRound,
} from 'lucide-react';
import { canControlPlayer, useGameStore } from '../../store/useGameStore';
import { Dice3D } from '../Common/Dice3D';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { InteractiveStagePanel } from './InteractiveStagePanel';

export const CenterStage: React.FC = () => {
  const {
    game,
    myPlayerId,
    selectedCellId,
    movingToken,
    diceRollSeq,
    balanceDeltas,
    turnSecondsLeft,
    boardTheme,
    dispatch,
    finishTokenMovement,
    openTradeModal,
    setRollRangeCells,
  } = useGameStore();

  if (!game) return null;

  const currentPlayer = game.players[game.turnIndex];
  const isHumanTurn = canControlPlayer(game, myPlayerId, currentPlayer);
  const currentCell = getCellConfig(UKRAINE_BOARD, currentPlayer.position);
  const inspectedCell = getCellConfig(UKRAINE_BOARD, selectedCellId);
  const inspectedProp = game.properties[selectedCellId];
  const inspectedOwner = inspectedProp?.ownerId
    ? game.players.find((p) => p.id === inspectedProp.ownerId)
    : null;
  const inspectedGroupHex = inspectedCell.group
    ? COLOR_GROUP_META[inspectedCell.group].hex
    : null;
  const isMoving = Boolean(movingToken);

  const centerBgClasses =
    boardTheme === 'classic'
      ? 'bg-gradient-to-b from-emerald-950/95 via-teal-950/95 to-emerald-950/95 border-emerald-800/80'
      : boardTheme === 'light'
        ? 'bg-gradient-to-b from-slate-900/95 via-slate-800/95 to-slate-900/95 border-slate-400/50'
        : 'bg-gradient-to-b from-slate-950/95 via-slate-900/95 to-slate-950/95 border-slate-800';

  return (
    <div
      style={{ gridRow: '2 / 11', gridColumn: '2 / 11' }}
      className={`${centerBgClasses} border m-0.5 sm:m-1 rounded-xl flex flex-col justify-between p-2 sm:p-4 overflow-y-auto transition-colors`}
    >
      {/* MOBILE Center Hub (< md): Clean 3D Dice + Current Cell Badge (Full Card sits below board!) */}
      <div className="flex md:hidden flex-1 flex-col items-center justify-center gap-2 py-1 text-center">
        {game.lastDice ? (
          <Dice3D dice={game.lastDice} rollSeq={diceRollSeq} size="sm" />
        ) : (
          <div className="text-xs font-semibold text-slate-400">
            🎲 Натисніть «Кинути кубики», щоб розпочати хід
          </div>
        )}

        <div className="flex flex-col items-center gap-1 bg-slate-900/95 border border-slate-700/90 px-3 py-1.5 rounded-xl max-w-full shadow">
          <div className="inline-flex items-center gap-1.5 max-w-full">
            {inspectedGroupHex && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: inspectedGroupHex }}
              />
            )}
            <span className="text-xs font-extrabold text-slate-100 truncate">
              {inspectedCell.name}
            </span>
            {inspectedCell.price && (
              <span className="text-[11px] font-semibold text-amber-300 shrink-0">
                • {inspectedCell.price} ₴
              </span>
            )}
          </div>

          {inspectedProp && (
            inspectedOwner ? (
              <div
                style={{ borderColor: inspectedOwner.color }}
                className="inline-flex items-center gap-1.5 bg-slate-950/90 border px-2 py-0.5 rounded-full max-w-full"
              >
                <PlayerToken3D
                  avatar={inspectedOwner.avatar}
                  color={inspectedOwner.color}
                  variant="pawn"
                  className="w-4 h-4 shrink-0"
                />
                <span className="text-[10px] font-bold text-slate-200 truncate">
                  Власник:{' '}
                  <span style={{ color: inspectedOwner.color }}>
                    {inspectedOwner.name}
                  </span>
                  {inspectedProp.isMortgaged ? ' (Застава)' : ''}
                </span>
              </div>
            ) : (
              <span className="text-[10px] font-semibold text-emerald-400">
                Вільна ділянка
              </span>
            )
          )}
        </div>

        <div className="inline-flex items-center gap-1 text-[10px] text-slate-400">
          <ArrowDown className="w-3 h-3 text-sky-400" />
          <span>Картка та дії під дошкою</span>
        </div>
      </div>

      {/* DESKTOP Middle Interactive Stage (>= md) */}
      <div className="hidden md:flex flex-1 items-center justify-center py-1.5">
        <InteractiveStagePanel fullWidth={false} includeCardBanner={true} />
      </div>

      {/* Bottom Section: Turn Status + Desktop Dice right above Primary Turn Controls */}
      <div className="space-y-1.5 md:space-y-2">
        <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-1.5 md:pt-2.5">
          <div className="flex items-center gap-2 md:gap-2.5 min-w-0">
            <PlayerToken3D
              avatar={currentPlayer.avatar}
              color={currentPlayer.color}
              variant="pawn"
              className="w-8 h-8 md:w-12 md:h-12 shrink-0"
            />
            <div className="truncate">
              <div className="text-xs md:text-base font-extrabold text-white truncate">
                {currentPlayer.name}
                {currentPlayer.isBot && (
                  <span className="ml-1.5 text-[10px] font-semibold text-sky-300 bg-sky-950 px-1.5 py-0.5 rounded">
                    БОТ
                  </span>
                )}
              </div>
              <div className="relative text-[11px] md:text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                <span>{currentPlayer.balance} ₴</span>
                {balanceDeltas
                  .filter((d) => d.playerId === currentPlayer.id)
                  .map((d) => (
                    <span
                      key={d.id}
                      className={`animate-money-badge pointer-events-none text-[10px] md:text-xs font-extrabold px-1.5 py-0.5 rounded-full border shadow-sm ${
                        d.amount > 0
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                          : 'bg-rose-500/20 text-rose-300 border-rose-400/50'
                      }`}
                    >
                      {d.amount > 0 ? `+${d.amount} ₴` : `${d.amount} ₴`}
                    </span>
                  ))}
                {currentPlayer.inJail && (
                  <span className="text-amber-400">• У В’язниці</span>
                )}
              </div>
            </div>
          </div>

          {/* Turn Timer + Desktop 3D Dice Display */}
          <div className="flex items-center gap-2 shrink-0">
            {turnSecondsLeft !== null && (
              <div
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-extrabold tabular-nums ${
                  turnSecondsLeft <= 10
                    ? 'bg-rose-950/90 border-rose-500 text-rose-300 animate-pulse'
                    : turnSecondsLeft <= 20
                      ? 'bg-amber-950/80 border-amber-500/70 text-amber-300'
                      : 'bg-slate-800/90 border-slate-700 text-sky-300'
                }`}
                title="Залишок часу на дію"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{turnSecondsLeft}с</span>
              </div>
            )}

            {game.lastDice && (
              <div className="hidden md:flex shrink-0">
                <Dice3D dice={game.lastDice} rollSeq={diceRollSeq} size="md" />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Primary Turn Controls */}
        <div className="pt-1.5 md:pt-2 border-t border-slate-800/80 space-y-1">
        {isMoving ? (
          <div className="flex items-center justify-center gap-2 py-1">
            <span className="text-[11px] md:text-sm font-bold text-amber-300 animate-pulse truncate">
              🎲 {currentPlayer.name} рухається...
            </span>
            <button
              type="button"
              onClick={finishTokenMovement}
              className="text-[10px] md:text-[11px] font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 px-2 py-1 rounded-lg border border-slate-700 shrink-0 transition"
            >
              Пропустити »
            </button>
          </div>
        ) : isHumanTurn ? (
          <div className="flex flex-wrap items-center justify-center gap-1.5 md:gap-2">
            {game.phase === 'TURN_ORDER_ROLL' && game.turnOrder && (
              !game.turnOrder.isFinalized ? (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'ROLL_TURN_ORDER',
                      playerId: currentPlayer.id,
                    })
                  }
                  className="w-full sm:w-auto min-w-[160px] md:min-w-[210px] inline-flex items-center justify-center gap-1.5 md:gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold text-xs md:text-sm py-2 md:py-2.5 px-4 md:px-6 rounded-xl shadow-lg transition"
                >
                  <Dices className="w-4 h-4 md:w-5 md:h-5" />
                  Жеребкування ({currentPlayer.name})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'START_FIRST_TURN',
                      playerId: currentPlayer.id,
                    })
                  }
                  className="w-full sm:w-auto min-w-[160px] md:min-w-[210px] inline-flex items-center justify-center gap-1.5 md:gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs md:text-sm py-2 md:py-2.5 px-4 md:px-6 rounded-xl shadow-lg transition"
                >
                  🚀 Почати 1-й хід ({currentPlayer.name})
                </button>
              )
            )}

            {game.phase === 'JAIL_DECISION' && (
              <div className="w-full md:w-[80%] mx-auto flex items-center justify-center gap-1.5 md:gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'ROLL_DICE', playerId: currentPlayer.id })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl shadow transition"
                >
                  <Dices className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" /> На дубль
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
                  className="flex-1 inline-flex items-center justify-center gap-1 bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 font-extrabold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl shadow transition"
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
                    className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl shadow transition"
                  >
                    <KeyRound className="w-3.5 h-3.5 shrink-0" /> Картка
                  </button>
                )}
              </div>
            )}

            {game.phase === 'ROLL_DICE' && (
              <button
                type="button"
                onMouseEnter={() => {
                  if (currentPlayer.inJail) return;
                  const cells: { cellId: number; hot: boolean }[] = [];
                  for (let step = 2; step <= 12; step++) {
                    cells.push({
                      cellId: (currentPlayer.position + step) % 40,
                      hot: step >= 6 && step <= 8,
                    });
                  }
                  setRollRangeCells(cells);
                }}
                onMouseLeave={() => setRollRangeCells([])}
                onClick={() => {
                  setRollRangeCells([]);
                  dispatch({ type: 'ROLL_DICE', playerId: currentPlayer.id });
                }}
                title="Кинути кубики (Space / Enter) — наведіть, щоб побачити зону кидка 2–12"
                className="w-full sm:w-auto min-w-[160px] md:min-w-[200px] inline-flex items-center justify-center gap-1.5 md:gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold text-xs md:text-base py-2 md:py-2.5 px-4 md:px-6 rounded-xl shadow-lg transition"
              >
                <Dices className="w-4 h-4 md:w-5 md:h-5" />
                Кинути кубики
                <kbd className="hidden md:inline-block text-[10px] font-bold bg-slate-950/20 px-1.5 py-0.5 rounded">
                  Space
                </kbd>
              </button>
            )}

            {game.phase === 'BUY_DECISION' && (
              <div className="w-full md:w-[80%] mx-auto grid grid-cols-2 gap-1.5 md:gap-2.5">
                <button
                  type="button"
                  disabled={currentPlayer.balance < (currentCell.price ?? 0)}
                  onClick={() =>
                    dispatch({
                      type: 'BUY_PROPERTY',
                      playerId: currentPlayer.id,
                    })
                  }
                  title="Купити ділянку (клавіша B)"
                  className="w-full inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-slate-950 font-extrabold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl shadow transition"
                >
                  Купити ({currentCell.price}₴)
                  <kbd className="hidden md:inline-block text-[10px] font-bold bg-slate-950/20 px-1 py-0.5 rounded">
                    B
                  </kbd>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'DECLINE_PROPERTY',
                      playerId: currentPlayer.id,
                    })
                  }
                  title="Відмовитися / Аукціон (клавіша A)"
                  className="w-full inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl transition"
                >
                  <Gavel className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  {game.settings.enableAuctions ? 'Аукціон' : 'Пас'}
                  <kbd className="hidden md:inline-block text-[10px] font-bold bg-slate-950/50 text-slate-400 px-1 py-0.5 rounded">
                    A
                  </kbd>
                </button>
              </div>
            )}

            {game.phase === 'MANAGEMENT' && (() => {
              const tradeLimitReached = Boolean(
                game.settings.limitTradesPerTurn &&
                  (game.tradeOffersThisTurn ?? 0) >= 1
              );
              return (
              <div className="w-full md:w-[80%] mx-auto grid grid-cols-2 gap-1.5 md:gap-2.5">
                <button
                  type="button"
                  disabled={tradeLimitReached}
                  onClick={() => openTradeModal()}
                  title={
                    tradeLimitReached
                      ? 'Ліміт: 1 пропозиція обміну за хід уже використана'
                      : 'Запропонувати обмін іншому гравцю'
                  }
                  className="w-full inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-sky-300 border border-slate-700 font-bold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl transition"
                >
                  <Handshake className="w-3.5 h-3.5 md:w-4 md:h-4" /> Обмін
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'END_TURN', playerId: currentPlayer.id })
                  }
                  title="Завершити хід (Space / Enter)"
                  className="w-full inline-flex items-center justify-center gap-1 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-extrabold text-[11px] md:text-sm py-2 md:py-2.5 px-3 md:px-6 rounded-xl shadow transition"
                >
                  {game.canRollAgain && !currentPlayer.inJail
                    ? '🎲 Кинути ще раз!'
                    : 'Завершити хід →'}
                  <kbd className="hidden md:inline-block text-[10px] font-bold bg-white/15 px-1.5 py-0.5 rounded">
                    Space
                  </kbd>
                </button>
              </div>
              );
            })()}
          </div>
        ) : (
          <div className="text-center text-[11px] md:text-xs font-semibold text-sky-300 py-1 animate-pulse">
            {currentPlayer.isBot
              ? `🤖 Хід виконує ${currentPlayer.name}...`
              : `⏳ Очікуємо хід гравця ${currentPlayer.name}...`}
          </div>
        )}

        {/* Compact Last Event Ticker */}
        {game.logs[0] && (
          <div className="text-[10px] md:text-[11px] text-slate-400 text-center truncate px-1">
            {game.logs[0].text}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
