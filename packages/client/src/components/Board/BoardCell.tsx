import React from 'react';
import {
  CellConfig,
  COLOR_GROUP_META,
  Player,
  PropertyState,
} from '@monopoly/shared';
import { Lock } from 'lucide-react';
import { BoardTheme } from '../../store/useGameStore';
import { getCellGridPosition } from '../../utils/boardLayout';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { CityCoatOfArms } from '../Common/CityCoatOfArms';

export type GroupHighlight = 'none' | 'near' | 'monopoly';

interface BoardCellProps {
  cell: CellConfig;
  propState?: PropertyState;
  owner?: Player;
  groupHighlight?: GroupHighlight;
  rentHeatmap?: { amount: number; label: string };
  boardTheme?: BoardTheme;
  activePlayerId?: string;
  rollRangeType?: 'none' | 'normal' | 'hot';
  playersHere: Player[];
  isSelected: boolean;
  isMissingTarget?: boolean;
  isOriginTrail?: boolean;
  isSteppingHere?: boolean;
  isAuctionTarget: boolean;
  onSelect: (cellId: number) => void;
}

function getSpecialIcon(type: CellConfig['type'], cellId: number): string {
  switch (type) {
    case 'START':
      return '🏁';
    case 'JAIL':
      return '⛓️';
    case 'FREE_PARKING':
      return '🅿️';
    case 'GO_TO_JAIL':
      return '🚔';
    case 'RAILROAD':
      if (cellId === 25) return '⚓';
      if (cellId === 35) return '✈️';
      return '🚆';
    case 'UTILITY':
      return cellId === 12 ? '⚡' : '💧';
    case 'CHANCE':
      return '❓';
    case 'CHEST':
      return '🎁';
    case 'TAX':
      return '🏛️';
    default:
      return '';
  }
}

const BoardCellInner: React.FC<BoardCellProps> = ({
  cell,
  propState,
  owner,
  groupHighlight = 'none',
  rentHeatmap,
  boardTheme = 'dark',
  activePlayerId,
  rollRangeType = 'none',
  playersHere,
  isSelected,
  isMissingTarget = false,
  isOriginTrail = false,
  isSteppingHere = false,
  isAuctionTarget,
  onSelect,
}) => {
  const { row, col, edge } = getCellGridPosition(cell.id);
  const isCorner = edge === 'corner';
  const groupColor = cell.group ? COLOR_GROUP_META[cell.group].hex : undefined;
  const houses = propState?.houses ?? 0;
  const isMortgaged = propState?.isMortgaged ?? false;
  const hasPlayers = playersHere.length > 0;

  // Position the color band along the inner side facing the center of the board
  const bandClasses =
    edge === 'bottom'
      ? 'top-0 left-0 right-0 h-[22%] flex-row'
      : edge === 'top'
        ? 'bottom-0 left-0 right-0 h-[22%] flex-row'
        : edge === 'left'
          ? 'top-0 bottom-0 right-0 w-[22%] flex-col'
          : edge === 'right'
            ? 'top-0 bottom-0 left-0 w-[22%] flex-col'
            : '';

  // Keep street content clear of the 22% color band, and shift text aside when a player token stands here
  const contentAreaClasses = groupColor
    ? edge === 'bottom'
      ? hasPlayers
        ? 'pt-[23%] pb-1 sm:pb-2 justify-end'
        : 'pt-[23%] pb-1 justify-center'
      : edge === 'top'
        ? hasPlayers
          ? 'pb-[23%] pt-1 sm:pt-2 justify-start'
          : 'pb-[23%] pt-1 justify-center'
        : edge === 'left'
          ? hasPlayers
            ? 'pr-[23%] pl-1 pt-1 sm:pt-1.5 justify-start'
            : 'pr-[23%] pl-1 justify-center'
          : edge === 'right'
            ? hasPlayers
              ? 'pl-[23%] pr-1 pt-1 sm:pt-1.5 justify-start'
              : 'pl-[23%] pr-1 justify-center'
            : 'justify-center'
    : 'p-1 justify-center';

  // Place player tokens cleanly without covering the street title when possible
  const tokenOverlayClasses = groupColor
    ? edge === 'bottom'
      ? 'items-start pt-[24%]'
      : edge === 'top'
        ? 'items-end pb-[24%]'
        : edge === 'left'
          ? 'items-end pb-1 sm:pb-1.5 pr-[23%]'
          : edge === 'right'
            ? 'items-end pb-1 sm:pb-1.5 pl-[23%]'
            : 'items-center'
    : 'items-center';

  const tokenSizeClasses =
    playersHere.length === 1
      ? 'w-6 h-6 sm:w-11 sm:h-10 md:w-14 md:h-12 lg:w-[70px] lg:h-[58px]'
      : playersHere.length === 2
        ? 'w-4 h-4 sm:w-8 sm:h-8 md:w-11 md:h-10 lg:w-[50px] lg:h-[44px]'
        : playersHere.length <= 4
          ? 'w-4 h-4 sm:w-7 sm:h-7 md:w-9 md:h-9 lg:w-[42px] lg:h-[38px]'
          : 'w-3.5 h-3.5 sm:w-6 sm:h-6 md:w-8 md:h-8 lg:w-[34px] lg:h-[32px]';

  const isMonopoly = groupHighlight === 'monopoly' && Boolean(owner);
  const isNearMonopoly = groupHighlight === 'near' && Boolean(owner);
  const isLightBoard = boardTheme === 'light' || boardTheme === 'classic';

  const cellBgClasses =
    boardTheme === 'classic'
      ? 'bg-[#d8ead3]'
      : boardTheme === 'light'
        ? 'bg-slate-50'
        : 'bg-slate-900/95';

  const cellHoverClasses =
    boardTheme === 'classic'
      ? 'hover:bg-[#cbe3c4]'
      : boardTheme === 'light'
        ? 'hover:bg-white'
        : 'hover:bg-slate-800/90';

  const defaultBorderColor =
    boardTheme === 'classic'
      ? 'rgba(20, 83, 45, 0.35)'
      : boardTheme === 'light'
        ? 'rgba(148, 163, 184, 0.7)'
        : 'rgba(51, 65, 85, 0.85)';

  return (
    <button
      type="button"
      data-cell-id={cell.id}
      onClick={() => onSelect(cell.id)}
      style={{
        gridRow: row,
        gridColumn: col,
        borderColor:
          isSteppingHere || isSelected
            ? '#FBBF24'
            : owner
              ? owner.color
              : defaultBorderColor,
        boxShadow:
          isMonopoly && owner
            ? `inset 0 0 0 2px ${owner.color}, inset 0 0 14px ${owner.color}44`
            : isNearMonopoly && owner
              ? `inset 0 0 10px ${owner.color}30`
              : undefined,
      }}
      className={`relative ${cellBgClasses} border flex flex-col items-center justify-center p-0.5 overflow-hidden select-none transition-all focus:outline-none ${
        isMonopoly ? 'border-2 z-10' : ''
      } ${
        isMissingTarget
          ? 'ring-2 sm:ring-4 ring-sky-400 z-30 bg-sky-950/70 animate-pulse'
          : isSteppingHere
            ? `ring-2 ring-amber-300 z-20 ${isLightBoard ? 'bg-amber-100' : 'bg-slate-800/95'}`
            : isSelected
              ? `ring-2 ring-amber-400 z-20 ${isLightBoard ? 'bg-amber-50' : 'bg-slate-800'}`
              : cellHoverClasses
      } ${isAuctionTarget ? 'animate-pulse ring-2 ring-amber-300 z-20' : ''}`}
      title={`${cell.name}${cell.price ? ` (${cell.price} ₴)` : ''}${
        owner ? ` • Власник: ${owner.name}` : ''
      }${
        isMonopoly
          ? ' • Монополія!'
          : isNearMonopoly
            ? cell.type === 'RAILROAD'
              ? ' • 2+ з 4 у групі'
              : ' • 2 з 3 у групі'
            : ''
      }`}
    >
      {/* Colored Frame / Dashed Contour for Monopoly (full) or Near-Monopoly (2 of 3) */}
      {isMonopoly && owner && (
        <div
          className="pointer-events-none absolute inset-0 z-[15]"
          style={{
            border: `2px solid ${owner.color}`,
            backgroundColor: `${owner.color}16`,
          }}
        />
      )}
      {isNearMonopoly && owner && (
        <div
          className="pointer-events-none absolute inset-[1px] z-[15]"
          style={{
            border: `2px dashed ${owner.color}`,
            backgroundColor: `${owner.color}0d`,
          }}
        />
      )}
      {rollRangeType !== 'none' && (
        <div
          className="pointer-events-none absolute inset-0 z-[16]"
          style={{
            backgroundColor:
              rollRangeType === 'hot'
                ? 'rgba(251, 191, 36, 0.22)'
                : 'rgba(56, 189, 248, 0.14)',
            boxShadow:
              rollRangeType === 'hot'
                ? 'inset 0 0 0 2px rgba(251, 191, 36, 0.7)'
                : 'inset 0 0 0 1px rgba(56, 189, 248, 0.45)',
          }}
        />
      )}
      {isOriginTrail && (
        <div
          className="pointer-events-none absolute inset-0 z-[16]"
          style={{
            backgroundColor: 'rgba(167, 139, 250, 0.2)',
            boxShadow: 'inset 0 0 0 2px rgba(167, 139, 250, 0.75)',
          }}
        />
      )}
      {isMissingTarget && (
        <div
          className="pointer-events-none absolute inset-0 z-[25] flex items-start justify-end p-0.5 sm:p-1"
          style={{
            boxShadow: `inset 0 0 18px ${groupColor ?? '#38bdf8'}aa`,
          }}
        >
          <span className="text-[10px] sm:text-sm leading-none drop-shadow">
            🎯
          </span>
        </div>
      )}
      {/* Street Color Band + Building Indicators */}
      {groupColor && (
        <div
          className={`absolute ${bandClasses} flex items-center justify-center gap-0.5 sm:gap-1`}
          style={{ backgroundColor: groupColor }}
        >
          {houses > 0 &&
            houses < 5 &&
            Array.from({ length: houses }).map((_, i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 sm:w-2.5 sm:h-2.5 lg:w-3.5 lg:h-3.5 rounded-[2px] bg-emerald-300 border border-slate-950 shadow-sm"
              />
            ))}
          {houses === 5 && (
            <span className="text-[9px] sm:text-sm lg:text-lg leading-none drop-shadow">
              🏨
            </span>
          )}
        </div>
      )}

      {/* Owner Indicator Strip + Lightweight Mobile Dot / Desktop 3D Owner Badge */}
      {owner && (
        <>
          <span
            className="absolute bottom-0 left-0 right-0 h-[3px] sm:h-[5px] opacity-95"
            style={{ backgroundColor: owner.color }}
          />
          <span
            className={`sm:hidden absolute bottom-0.5 left-0.5 z-20 w-2.5 h-2.5 rounded-full border border-slate-950/90 pointer-events-none ${
              isMortgaged ? 'opacity-50' : ''
            }`}
            style={{ backgroundColor: owner.color }}
          />
          <PlayerToken3D
            avatar={owner.avatar}
            color={owner.color}
            variant="badge"
            className={`hidden sm:inline-flex absolute bottom-1 left-1 z-20 w-5 h-5 md:w-6 md:h-6 lg:w-[28px] lg:h-[28px] pointer-events-none ${
              isMortgaged ? 'opacity-65' : ''
            }`}
          />
        </>
      )}

      {/* Main Cell Content */}
      <div
        className={`flex flex-col items-center text-center w-full h-full leading-tight ${contentAreaClasses}`}
      >
        {cell.type === 'STREET' ? (
          <CityCoatOfArms
            cellId={cell.id}
            className="w-4 h-4 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 drop-shadow-sm"
          />
        ) : (
          <span
            className={`${
              isCorner
                ? 'text-base sm:text-3xl md:text-[42px] lg:text-[52px]'
                : 'text-sm sm:text-2xl md:text-[36px] lg:text-[46px]'
            } leading-none drop-shadow`}
          >
            {getSpecialIcon(cell.type, cell.id)}
          </span>
        )}

        {/* Short name */}
        <span
          className={`hidden md:block text-[10px] lg:text-[13px] font-bold truncate max-w-full px-1 mt-0.5 ${
            isLightBoard ? 'text-slate-900' : 'text-slate-100'
          }`}
        >
          {cell.shortName}
        </span>

        {/* Price, Rent Heatmap Badge, or Tax */}
        {rentHeatmap ? (
          <span
            className={`text-[8px] sm:text-[10px] md:text-[11px] lg:text-xs font-black leading-none mt-0.5 px-1 py-0.5 rounded border shadow-sm ${
              rentHeatmap.amount === 0
                ? 'bg-slate-800/90 text-slate-400 border-slate-700'
                : rentHeatmap.amount >= 500
                  ? 'bg-rose-600/90 text-white border-rose-300/80 shadow-rose-950/70'
                  : rentHeatmap.amount >= 200
                    ? 'bg-orange-500/90 text-slate-950 border-orange-200/80'
                    : rentHeatmap.amount >= 50
                      ? 'bg-amber-400/90 text-slate-950 border-amber-200/80'
                      : 'bg-emerald-500/85 text-slate-950 border-emerald-200/70'
            }`}
          >
            {rentHeatmap.label}
          </span>
        ) : (
          cell.price && (
            <span
              className={`text-[8px] sm:text-[10px] md:text-[11px] lg:text-xs font-extrabold leading-none mt-0.5 ${
                isLightBoard ? 'text-slate-700' : 'text-slate-300'
              }`}
            >
              {cell.price}
            </span>
          )
        )}
        {cell.taxAmount && (
          <span
            className={`text-[8px] sm:text-[10px] md:text-[11px] lg:text-xs font-extrabold leading-none mt-0.5 ${
              isLightBoard ? 'text-rose-700' : 'text-rose-400'
            }`}
          >
            -{cell.taxAmount}
          </span>
        )}
      </div>

      {/* Mortgaged Overlay */}
      {isMortgaged && (
        <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center pointer-events-none">
          <Lock className="w-4 h-4 sm:w-6 sm:h-6 lg:w-9 lg:h-9 text-amber-400/90" />
        </div>
      )}

      {/* 3D Player Pawns */}
      {hasPlayers && (
        <div
          className={`absolute inset-0 flex flex-wrap justify-center gap-0.5 sm:gap-1 p-0.5 pointer-events-none z-10 ${tokenOverlayClasses}`}
        >
          {playersHere.map((p) => {
            const isActivePawn = p.id === activePlayerId;
            return (
              <span
                key={p.id}
                className={`relative inline-flex items-center justify-center ${
                  isActivePawn ? 'z-20 scale-110' : ''
                }`}
              >
                {isActivePawn && (
                  <span
                    className="animate-active-token-halo pointer-events-none absolute -inset-1 rounded-full border-2"
                    style={{
                      borderColor: '#FDE047',
                      backgroundColor: `${p.color}38`,
                      boxShadow: `0 0 12px ${p.color}, 0 0 6px #FDE047`,
                    }}
                  />
                )}
                <PlayerToken3D
                  avatar={p.avatar}
                  color={p.color}
                  variant="pawn"
                  style={
                    isActivePawn
                      ? {
                          filter: `drop-shadow(0 0 6px ${p.color}) drop-shadow(0 0 3px #FDE047)`,
                        }
                      : undefined
                  }
                  className={`${tokenSizeClasses} relative z-10 transition-transform duration-300`}
                />
              </span>
            );
          })}
        </div>
      )}
    </button>
  );
};

export const BoardCell = React.memo(BoardCellInner, (prev, next) => {
  if (
    prev.cell.id !== next.cell.id ||
    prev.groupHighlight !== next.groupHighlight ||
    prev.boardTheme !== next.boardTheme ||
    prev.rollRangeType !== next.rollRangeType ||
    prev.isSelected !== next.isSelected ||
    prev.isMissingTarget !== next.isMissingTarget ||
    prev.isOriginTrail !== next.isOriginTrail ||
    prev.isSteppingHere !== next.isSteppingHere ||
    prev.isAuctionTarget !== next.isAuctionTarget ||
    prev.onSelect !== next.onSelect ||
    prev.propState?.ownerId !== next.propState?.ownerId ||
    prev.propState?.houses !== next.propState?.houses ||
    prev.propState?.isMortgaged !== next.propState?.isMortgaged ||
    prev.owner?.id !== next.owner?.id ||
    prev.owner?.color !== next.owner?.color ||
    prev.owner?.avatar !== next.owner?.avatar ||
    prev.rentHeatmap?.amount !== next.rentHeatmap?.amount ||
    prev.rentHeatmap?.label !== next.rentHeatmap?.label ||
    prev.playersHere.length !== next.playersHere.length
  ) {
    return false;
  }
  for (let i = 0; i < prev.playersHere.length; i++) {
    const pPrev = prev.playersHere[i];
    const pNext = next.playersHere[i];
    if (
      pPrev.id !== pNext.id ||
      pPrev.color !== pNext.color ||
      pPrev.avatar !== pNext.avatar ||
      (pPrev.id === prev.activePlayerId) !== (pNext.id === next.activePlayerId)
    ) {
      return false;
    }
  }
  return true;
});
