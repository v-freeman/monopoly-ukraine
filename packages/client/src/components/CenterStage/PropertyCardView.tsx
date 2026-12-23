import React from 'react';
import {
  canBuildGroupHouse,
  canBuildHouse,
  canMortgageProperty,
  canSellHouse,
  canUnmortgageProperty,
  COLOR_GROUP_META,
  GameState,
  getCellConfig,
  getHousesForHotel,
  getUnmortgageCost,
  hasUnmortgagedMonopoly,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { Building2, Layers, Lock, Unlock, MinusCircle } from 'lucide-react';
import { canControlPlayer, useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { CityCoatOfArms } from '../Common/CityCoatOfArms';

interface PropertyCardViewProps {
  game: GameState;
  cellId: number;
  fullWidth?: boolean;
}

export const PropertyCardView: React.FC<PropertyCardViewProps> = ({
  game,
  cellId,
  fullWidth = false,
}) => {
  const dispatch = useGameStore((s) => s.dispatch);
  const movingToken = useGameStore((s) => s.movingToken);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const cell = getCellConfig(UKRAINE_BOARD, cellId);
  const prop = game.properties[cellId];
  const owner = prop?.ownerId
    ? game.players.find((p) => p.id === prop.ownerId)
    : null;

  const activePlayer = game.players[game.turnIndex];
  const isHumanOwnerActive = Boolean(
    !movingToken &&
      canControlPlayer(game, myPlayerId, activePlayer) &&
      owner?.id === activePlayer.id
  );

  const groupMeta = cell.group ? COLOR_GROUP_META[cell.group] : null;
  const buildCheck =
    isHumanOwnerActive && game.phase === 'MANAGEMENT'
      ? canBuildHouse(game, UKRAINE_BOARD, activePlayer.id, cell.id)
      : { ok: false };
  const groupBuildCheck =
    isHumanOwnerActive && game.phase === 'MANAGEMENT' && cell.group
      ? canBuildGroupHouse(game, UKRAINE_BOARD, activePlayer.id, cell.group)
      : { ok: false, cellIds: [], totalCost: 0, isHotelUpgrade: false };
  const sellCheck =
    isHumanOwnerActive &&
    (game.phase === 'MANAGEMENT' ||
      game.phase === 'DEBT_RESOLUTION' ||
      game.phase === 'BUY_DECISION')
      ? canSellHouse(game, UKRAINE_BOARD, activePlayer.id, cell.id)
      : { ok: false };
  const mortgageCheck =
    isHumanOwnerActive &&
    (game.phase === 'MANAGEMENT' ||
      game.phase === 'DEBT_RESOLUTION' ||
      game.phase === 'BUY_DECISION')
      ? canMortgageProperty(game, UKRAINE_BOARD, activePlayer.id, cell.id)
      : { ok: false };
  const unmortgageCheck =
    isHumanOwnerActive && game.phase === 'MANAGEMENT'
      ? canUnmortgageProperty(game, UKRAINE_BOARD, activePlayer.id, cell.id)
      : { ok: false };

  const housesForHotel = getHousesForHotel(game);
  const isMonopoly =
    owner && cell.group
      ? hasUnmortgagedMonopoly(game, UKRAINE_BOARD, owner.id, cell.group)
      : false;

  return (
    <div
      className={`w-full ${
        fullWidth ? 'max-w-none' : 'max-w-xs sm:max-w-sm'
      } bg-slate-900/95 border border-slate-700 rounded-xl shadow-xl overflow-hidden text-xs sm:text-sm`}
    >
      {/* Header */}
      <div
        className="px-3 py-2 text-center font-bold flex items-center justify-center gap-2.5"
        style={{
          backgroundColor: groupMeta ? groupMeta.hex : '#1e293b',
          color: '#ffffff',
        }}
      >
        {cell.type === 'STREET' && (
          <CityCoatOfArms
            cellId={cell.id}
            className="w-8 h-9 sm:w-9 sm:h-10 drop-shadow"
          />
        )}
        <div className="flex flex-col items-center justify-center min-w-0">
          {cell.region && (
            <span className="text-[10px] uppercase tracking-wider opacity-85 font-semibold">
              {cell.region}
            </span>
          )}
          <span className="text-sm sm:text-base font-extrabold leading-tight truncate">
            {cell.name}
          </span>
        </div>
      </div>

      <div className="p-2.5 sm:p-3 space-y-2">
        {/* Status Row */}
        {prop ? (
          <div className="space-y-1 border-b border-slate-800 pb-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400 shrink-0">
                Ціна: <strong className="text-slate-100">{cell.price} ₴</strong>
              </span>
              {owner ? (
                <span
                  style={{ borderColor: owner.color }}
                  className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-0.5 rounded-full text-[11px] font-bold text-white bg-slate-950 border truncate"
                >
                  <PlayerToken3D
                    avatar={owner.avatar}
                    color={owner.color}
                    variant="pawn"
                    className="w-4 h-4 shrink-0"
                  />
                  <span className="truncate">
                    {owner.name} {prop.isMortgaged ? '(Застава)' : ''}
                  </span>
                </span>
              ) : (
                <span className="text-emerald-400 font-semibold">Вільна ділянка</span>
              )}
            </div>
            {(game.stats?.rentEarnedByCell[cell.id] ?? 0) > 0 && (
              <div className="flex items-center justify-between text-[11px] text-emerald-300/90 bg-emerald-950/35 border border-emerald-800/40 rounded-md px-2 py-0.5">
                <span>📈 Зібрано оренди за партію:</span>
                <strong>{game.stats?.rentEarnedByCell[cell.id]} ₴</strong>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-300 text-center py-2">
            {cell.type === 'START' &&
              `Проходження або зупинка приносить +${game.settings.salary} ₴.`}
            {cell.type === 'JAIL' &&
              'Екскурсія або відбування арешту (штраф за вихід — 50 ₴).'}
            {cell.type === 'FREE_PARKING' &&
              (game.settings.freeParkingJackpot
                ? `Банк паркування зараз: ${game.freeParkingPot} ₴!`
                : 'Безпечна зупинка для відпочинку.')}
            {cell.type === 'GO_TO_JAIL' &&
              'Негайно відправляє гравця до В’язниці без виплати за СТАРТ.'}
            {cell.type === 'CHANCE' && 'Витягніть випадкову картку «Шанс».'}
            {cell.type === 'CHEST' &&
              'Витягніть картку з «Громадської скарбниці».'}
            {cell.type === 'TAX' &&
              `Обов'язковий платіж у бюджет: ${cell.taxAmount} ₴.`}
          </p>
        )}

        {/* Street Rent Table */}
        {cell.type === 'STREET' && cell.rent && (
          <div className="space-y-0.5 text-[11px] sm:text-xs">
            {[
              { label: 'Базова рента', val: cell.rent[0], active: prop?.houses === 0 && !isMonopoly },
              {
                label: 'Повна монополія (×2)',
                val: cell.rent[0] * 2,
                active: prop?.houses === 0 && isMonopoly,
              },
              { label: 'З 1 будинком', val: cell.rent[1], active: prop?.houses === 1 },
              { label: 'З 2 будинками', val: cell.rent[2], active: prop?.houses === 2 },
              { label: 'З 3 будинками', val: cell.rent[3], active: prop?.houses === 3 },
              ...(housesForHotel >= 4
                ? [
                    {
                      label: 'З 4 будинками',
                      val: cell.rent[4],
                      active: prop?.houses === 4,
                    },
                  ]
                : []),
              { label: '🏨 З ГОТЕЛЕМ', val: cell.rent[5], active: prop?.houses === 5 },
            ].map((row, idx) => (
              <div
                key={idx}
                className={`flex justify-between px-1.5 py-0.5 rounded ${
                  row.active && owner && !prop?.isMortgaged
                    ? 'bg-amber-400/20 text-amber-300 font-bold'
                    : 'text-slate-300'
                }`}
              >
                <span>{row.label}</span>
                <span>{row.val} ₴</span>
              </div>
            ))}
            <div className="flex justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800">
              <span>Будинок: {cell.houseCost} ₴</span>
              <span>Застава: {cell.mortgageValue} ₴</span>
            </div>
          </div>
        )}

        {/* Railroad Rent Table */}
        {cell.type === 'RAILROAD' && cell.rent && (
          <div className="space-y-1 text-[11px] text-slate-300">
            <div className="flex justify-between"><span>1 транспортний вузол</span><span>25 ₴</span></div>
            <div className="flex justify-between"><span>2 вузли</span><span>50 ₴</span></div>
            <div className="flex justify-between"><span>3 вузли</span><span>100 ₴</span></div>
            <div className="flex justify-between font-semibold text-amber-300"><span>Усі 4 вузли</span><span>200 ₴</span></div>
          </div>
        )}

        {/* Utility Info */}
        {cell.type === 'UTILITY' && (
          <div className="space-y-1 text-[11px] text-slate-300">
            <div>• 1 підприємство: <strong>сума кубиків × 4 ₴</strong></div>
            <div>• Обидва підприємства: <strong>сума кубиків × 10 ₴</strong></div>
          </div>
        )}

        {/* Management Actions for Human Owner */}
        {isHumanOwnerActive && prop && (
          <div className="grid grid-cols-2 gap-2 pt-1.5">
            {cell.type === 'STREET' && (
              <>
                <button
                  type="button"
                  disabled={!buildCheck.ok}
                  title={buildCheck.reason}
                  onClick={() =>
                    dispatch({
                      type: 'BUILD_HOUSE',
                      playerId: activePlayer.id,
                      cellId: cell.id,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 text-white font-bold text-xs sm:text-[11px] py-2 sm:py-1.5 px-2 rounded-lg transition"
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  {prop.houses === housesForHotel ? 'Готель' : '+Будинок'} ({cell.houseCost}₴)
                </button>

                <button
                  type="button"
                  disabled={!sellCheck.ok}
                  title={sellCheck.reason}
                  onClick={() =>
                    dispatch({
                      type: 'SELL_HOUSE',
                      playerId: activePlayer.id,
                      cellId: cell.id,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 bg-amber-700 hover:bg-amber-600 disabled:opacity-30 text-white font-bold text-xs sm:text-[11px] py-2 sm:py-1.5 px-2 rounded-lg transition"
                >
                  <MinusCircle className="w-3.5 h-3.5 shrink-0" />
                  Продати (+{Math.floor((cell.houseCost ?? 0) / 2)}₴)
                </button>

                {cell.group && groupBuildCheck.ok && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'BUILD_GROUP_HOUSE',
                        playerId: activePlayer.id,
                        group: cell.group!,
                      })
                    }
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs sm:text-[11px] py-2 sm:py-1.5 px-2.5 rounded-lg shadow transition"
                  >
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    {groupBuildCheck.isHotelUpgrade
                      ? `🏨 Готелі на всю монополію (${groupBuildCheck.cellIds.length}× — ${groupBuildCheck.totalCost}₴)`
                      : `+1 рівень на всю монополію (${groupBuildCheck.cellIds.length}× — ${groupBuildCheck.totalCost}₴)`}
                  </button>
                )}
              </>
            )}

            {!prop.isMortgaged ? (
              <button
                type="button"
                disabled={!mortgageCheck.ok}
                title={mortgageCheck.reason}
                onClick={() =>
                  dispatch({
                    type: 'MORTGAGE_PROPERTY',
                    playerId: activePlayer.id,
                    cellId: cell.id,
                  })
                }
                className="col-span-2 inline-flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-amber-300 border border-slate-700 font-semibold text-xs sm:text-[11px] py-2 sm:py-1.5 px-2 rounded-lg transition"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Закласти у банк (+{cell.mortgageValue} ₴)
              </button>
            ) : (
              <button
                type="button"
                disabled={!unmortgageCheck.ok}
                title={unmortgageCheck.reason}
                onClick={() =>
                  dispatch({
                    type: 'UNMORTGAGE_PROPERTY',
                    playerId: activePlayer.id,
                    cellId: cell.id,
                  })
                }
                className="col-span-2 inline-flex items-center justify-center gap-1 bg-sky-700 hover:bg-sky-600 disabled:opacity-30 text-white font-semibold text-xs sm:text-[11px] py-2 sm:py-1.5 px-2 rounded-lg transition"
              >
                <Unlock className="w-3.5 h-3.5 shrink-0" />
                Викупити із застави (-{getUnmortgageCost(cell)} ₴)
              </button>
            )}

            {cell.type === 'STREET' &&
              game.phase === 'MANAGEMENT' &&
              !buildCheck.ok &&
              buildCheck.reason && (
                <div className="col-span-2 text-[11px] text-slate-400 text-center">
                  {buildCheck.reason}
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
};
