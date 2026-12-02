import React from 'react';
import {
  CellConfig,
  COLOR_GROUP_META,
  Player,
  PropertyState,
} from '@monopoly/shared';
import { Lock } from 'lucide-react';
import { getAvatarEmoji, getCellGridPosition } from '../../utils/boardLayout';

interface BoardCellProps {
  cell: CellConfig;
  propState?: PropertyState;
  owner?: Player;
  playersHere: Player[];
  isSelected: boolean;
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

export const BoardCell: React.FC<BoardCellProps> = ({
  cell,
  propState,
  owner,
  playersHere,
  isSelected,
  isAuctionTarget,
  onSelect,
}) => {
  const { row, col, edge } = getCellGridPosition(cell.id);
  const groupColor = cell.group ? COLOR_GROUP_META[cell.group].hex : undefined;
  const houses = propState?.houses ?? 0;
  const isMortgaged = propState?.isMortgaged ?? false;

  // Position the color band along the inner side facing the center of the board
  const bandClasses =
    edge === 'bottom'
      ? 'top-0 left-0 right-0 h-[22%]'
      : edge === 'top'
        ? 'bottom-0 left-0 right-0 h-[22%]'
        : edge === 'left'
          ? 'top-0 bottom-0 right-0 w-[22%]'
          : edge === 'right'
            ? 'top-0 bottom-0 left-0 w-[22%]'
            : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(cell.id)}
      style={{
        gridRow: row,
        gridColumn: col,
        borderColor: isSelected
          ? '#FBBF24'
          : owner
            ? owner.color
            : 'rgba(51, 65, 85, 0.85)',
      }}
      className={`relative bg-slate-900/95 border flex flex-col items-center justify-center p-0.5 overflow-hidden select-none transition-all focus:outline-none ${
        isSelected
          ? 'ring-2 ring-amber-400 z-20 bg-slate-800'
          : 'hover:bg-slate-800/90'
      } ${isAuctionTarget ? 'animate-pulse ring-2 ring-amber-300 z-20' : ''}`}
      title={`${cell.name}${cell.price ? ` (${cell.price} ₴)` : ''}`}
    >
      {/* Street Color Band + Building Indicators */}
      {groupColor && (
        <div
          className={`absolute ${bandClasses} flex items-center justify-center gap-[1px]`}
          style={{ backgroundColor: groupColor }}
        >
          {houses > 0 && houses < 5 &&
            Array.from({ length: houses }).map((_, i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-[1px] bg-emerald-300 border border-slate-950 shadow-sm"
              />
            ))}
          {houses === 5 && (
            <span className="text-[8px] sm:text-[10px] leading-none drop-shadow">
              🏨
            </span>
          )}
        </div>
      )}

      {/* Owner Indicator Strip/Corner */}
      {owner && (
        <span
          className="absolute bottom-0 left-0 right-0 h-[3px] sm:h-1 opacity-95"
          style={{ backgroundColor: owner.color }}
        />
      )}

      {/* Main Cell Content (Mobile-friendly: clean icon/price on tiny screens, shortName on md+) */}
      <div
        className={`flex flex-col items-center justify-center text-center w-full h-full leading-tight ${
          edge === 'bottom'
            ? 'pt-1.5 sm:pt-2.5'
            : edge === 'top'
              ? 'pb-1.5 sm:pb-2.5'
              : edge === 'left'
                ? 'pr-1.5 sm:pr-2.5'
                : edge === 'right'
                  ? 'pl-1.5 sm:pl-2.5'
                  : ''
        }`}
      >
        {cell.type !== 'STREET' && (
          <span className="text-[11px] sm:text-sm md:text-base leading-none">
            {getSpecialIcon(cell.type, cell.id)}
          </span>
        )}

        {/* Short name shown on tablet/desktop where cells are wide enough */}
        <span className="hidden md:block text-[9px] lg:text-[10px] font-semibold text-slate-200 truncate max-w-full px-0.5">
          {cell.shortName}
        </span>

        {/* Price or Tax shown clearly even on mobile */}
        {cell.price && (
          <span className="text-[8px] sm:text-[9px] md:text-[10px] font-bold text-slate-400 leading-none mt-0.5">
            {cell.price}
          </span>
        )}
        {cell.taxAmount && (
          <span className="text-[8px] sm:text-[9px] font-bold text-rose-400 leading-none mt-0.5">
            -{cell.taxAmount}
          </span>
        )}
      </div>

      {/* Mortgaged Overlay */}
      {isMortgaged && (
        <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center pointer-events-none">
          <Lock className="w-3 h-3 sm:w-4 sm:h-4 text-amber-400/90" />
        </div>
      )}

      {/* Player Tokens */}
      {playersHere.length > 0 && (
        <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-0.5 pointer-events-none z-10">
          {playersHere.map((p) => (
            <span
              key={p.id}
              style={{
                backgroundColor: p.color,
              }}
              className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 rounded-full border border-white shadow-md flex items-center justify-center text-[9px] sm:text-xs transition-transform duration-300"
            >
              {getAvatarEmoji(p.avatar)}
            </span>
          ))}
        </div>
      )}
    </button>
  );
};
