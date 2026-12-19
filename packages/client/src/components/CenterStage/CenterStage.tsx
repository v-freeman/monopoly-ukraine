import React from 'react';
import {
  COLOR_GROUP_META,
  getCellConfig,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import {
  ArrowDown,
  Dices,
  Gavel,
  Handshake,
  KeyRound,
  X,
} from 'lucide-react';
import { canControlPlayer, useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { InteractiveStagePanel } from './InteractiveStagePanel';

const DICE_DOTS: Record<number, string> = {
  1: '⚀',
  2: '⚁',
  3: '⚂',
  4: '⚃',
  5: '⚄',
  6: '⚅',
};

export const CenterStage: React.FC = () => {
  const {
    game,
    myPlayerId,
    selectedCellId,
    movingToken,
    dispatch,
    finishTokenMovement,
    openTradeModal,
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

  const showCardBanner =
    Boolean(game.lastCard) &&
    (!movingToken ||
      movingToken.path
        .slice(1, movingToken.stepIndex + 1)
        .some((c, idx) => c === movingToken.path[idx]));

  return (
    <div
      style={{ gridRow: '2 / 11', gridColumn: '2 / 11' }}
      className="bg-gradient-to-b from-slate-950/95 via-slate-900/95 to-slate-950/95 border border-slate-800 m-0.5 sm:m-1 rounded-xl flex flex-col justify-between p-2 sm:p-4 overflow-y-auto"
    >
      {/* Top Row: Turn Status + Desktop Dice */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5 md:pb-2.5">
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
            <div className="text-[11px] md:text-sm font-bold text-emerald-400">
              {currentPlayer.balance} ₴
              {currentPlayer.inJail && (
                <span className="ml-1.5 text-amber-400">• У В’язниці</span>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Dice Display */}
        {game.lastDice && (
          <div className="hidden md:flex items-center gap-2 bg-slate-800/90 border border-slate-700 px-3 py-1.5 rounded-xl">
            <span className="text-5xl leading-none text-white">
              {DICE_DOTS[game.lastDice[0]]}
            </span>
            <span className="text-5xl leading-none text-white">
              {DICE_DOTS[game.lastDice[1]]}
            </span>
            <span className="text-base font-extrabold text-amber-300 ml-1">
              ={game.lastDice[0] + game.lastDice[1]}
            </span>
          </div>
        )}
      </div>

      {/* Desktop Drawn Card Banner */}
      {showCardBanner && game.lastCard && (
        <div className="hidden md:flex my-1.5 bg-amber-500/15 border border-amber-400/40 rounded-xl px-3 py-2 items-start justify-between gap-2">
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

      {/* MOBILE Center Hub (< md): Clean Dice + Current Cell Badge (Full Card sits below board!) */}
      <div className="flex md:hidden flex-1 flex-col items-center justify-center gap-2 py-1 text-center">
        {game.lastDice ? (
          <div className="inline-flex items-center gap-2 bg-slate-800/90 border border-slate-700 px-3.5 py-1.5 rounded-xl shadow">
            <span className="text-4xl leading-none text-white">
              {DICE_DOTS[game.lastDice[0]]}
            </span>
            <span className="text-4xl leading-none text-white">
              {DICE_DOTS[game.lastDice[1]]}
            </span>
            <span className="text-sm font-extrabold text-amber-300 ml-0.5">
              ={game.lastDice[0] + game.lastDice[1]}
            </span>
          </div>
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
        <InteractiveStagePanel fullWidth={false} includeCardBanner={false} />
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
              <>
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
                  className="inline-flex items-center justify-center gap-1 bg-amber-400 hover:bg-amber-300 disabled:opacity-35 text-slate-950 font-bold text-[11px] md:text-xs py-2 md:py-2.5 px-2.5 md:px-3 rounded-xl transition"
                >
                  50 ₴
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
                    className="inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] md:text-xs py-2 md:py-2.5 px-2.5 md:px-3 rounded-xl transition"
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
                className="w-full sm:w-auto min-w-[160px] md:min-w-[200px] inline-flex items-center justify-center gap-1.5 md:gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold text-xs md:text-base py-2 md:py-2.5 px-4 md:px-6 rounded-xl shadow-lg transition"
              >
                <Dices className="w-4 h-4 md:w-5 md:h-5" />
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
                  className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 text-slate-950 font-extrabold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl shadow transition"
                >
                  Купити ({currentCell.price}₴)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({
                      type: 'DECLINE_PROPERTY',
                      playerId: currentPlayer.id,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl transition"
                >
                  <Gavel className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  {game.settings.enableAuctions ? 'Аукціон' : 'Пас'}
                </button>
              </>
            )}

            {game.phase === 'MANAGEMENT' && (
              <>
                <button
                  type="button"
                  onClick={() => openTradeModal()}
                  className="inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold text-[11px] md:text-sm py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl transition"
                >
                  <Handshake className="w-3.5 h-3.5 md:w-4 md:h-4" /> Обмін
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatch({ type: 'END_TURN', playerId: currentPlayer.id })
                  }
                  className="flex-1 sm:flex-initial md:min-w-[170px] inline-flex items-center justify-center gap-1 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-extrabold text-[11px] md:text-sm py-2 md:py-2.5 px-3 md:px-6 rounded-xl shadow transition"
                >
                  {game.canRollAgain && !currentPlayer.inJail
                    ? '🎲 Кинути ще раз!'
                    : 'Завершити хід →'}
                </button>
              </>
            )}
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
  );
};
