import React from 'react';
import { UKRAINE_BOARD } from '@monopoly/shared';
import { useGameStore } from '../../store/useGameStore';
import { BoardCell } from './BoardCell';
import { CenterStage } from '../CenterStage/CenterStage';

export const BoardGrid: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const selectedCellId = useGameStore((s) => s.selectedCellId);
  const selectCell = useGameStore((s) => s.selectCell);

  if (!game) return null;

  return (
    <div className="w-full max-w-[min(96vw,88vh)] aspect-square mx-auto bg-slate-950 border-2 border-slate-800 rounded-2xl shadow-2xl p-0.5 sm:p-1.5">
      <div
        className="w-full h-full grid gap-[1px] sm:gap-[2px] bg-slate-800/70 rounded-xl overflow-hidden"
        style={{
          gridTemplateColumns: '1.35fr repeat(9, minmax(0, 1fr)) 1.35fr',
          gridTemplateRows: '1.35fr repeat(9, minmax(0, 1fr)) 1.35fr',
        }}
      >
        {UKRAINE_BOARD.cells.map((cell) => {
          const propState = game.properties[cell.id];
          const owner = propState?.ownerId
            ? game.players.find((p) => p.id === propState.ownerId)
            : undefined;
          const playersHere = game.players.filter(
            (p) => !p.isBankrupt && p.position === cell.id
          );

          return (
            <BoardCell
              key={cell.id}
              cell={cell}
              propState={propState}
              owner={owner}
              playersHere={playersHere}
              isSelected={selectedCellId === cell.id}
              isAuctionTarget={game.activeAuction?.cellId === cell.id}
              onSelect={selectCell}
            />
          );
        })}

        <CenterStage />
      </div>
    </div>
  );
};
