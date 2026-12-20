import React, { useLayoutEffect, useRef, useState } from 'react';
import { getGroupCells, Player, UKRAINE_BOARD } from '@monopoly/shared';
import { TokenMovement, useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { BoardCell, GroupHighlight } from './BoardCell';
import { CenterStage } from '../CenterStage/CenterStage';

function isNonAdjacentJump(a: number, b: number): boolean {
  if (a === b) return false;
  if ((a === 39 && b === 0) || (a === 0 && b === 39)) return false;
  return Math.abs(a - b) > 1;
}

interface MovingTokenOverlayProps {
  boardRef: React.RefObject<HTMLDivElement>;
  movingToken: TokenMovement;
  player: Player;
}

const MovingTokenOverlay: React.FC<MovingTokenOverlayProps> = ({
  boardRef,
  movingToken,
  player,
}) => {
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);
  const { path, stepIndex, stepDurationMs } = movingToken;
  const currCellId = path[stepIndex];
  const prevCellId = stepIndex > 0 ? path[stepIndex - 1] : path[0];

  useLayoutEffect(() => {
    const updatePosition = () => {
      const container = boardRef.current;
      if (!container) return;
      const cellEl = container.querySelector<HTMLElement>(
        `[data-cell-id="${currCellId}"]`
      );
      if (!cellEl) return;

      const boardRect = container.getBoundingClientRect();
      const cellRect = cellEl.getBoundingClientRect();
      setCoords({
        x: cellRect.left - boardRect.left + cellRect.width / 2,
        y: cellRect.top - boardRect.top + cellRect.height / 2,
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [boardRef, currCellId]);

  if (!coords) return null;

  const isInitial = stepIndex === 0;
  const isPauseBeat = stepIndex > 0 && currCellId === prevCellId;
  const isLongGlide = stepIndex > 0 && isNonAdjacentJump(prevCellId, currCellId);
  const transitionMs =
    isInitial || isPauseBeat ? 0 : isLongGlide ? 360 : stepDurationMs;
  const shouldHop = !isInitial && !isPauseBeat;

  return (
    <div
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${coords.x}px, ${coords.y}px, 0)`,
        transition:
          transitionMs > 0
            ? `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
            : 'none',
      }}
      className="absolute z-30 pointer-events-none will-change-transform"
    >
      <PlayerToken3D
        key={shouldHop ? stepIndex : 'steady'}
        avatar={player.avatar}
        color={player.color}
        variant="pawn"
        isMoving
        style={{
          transform: 'translate(-50%, -50%)',
          animation: shouldHop
            ? `token-hop ${transitionMs}ms ease-out`
            : undefined,
        }}
        className="w-8 h-7 sm:w-12 sm:h-11 md:w-16 md:h-14 lg:w-[74px] lg:h-[62px]"
      />
    </div>
  );
};

export const BoardGrid: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const selectedCellId = useGameStore((s) => s.selectedCellId);
  const movingToken = useGameStore((s) => s.movingToken);
  const selectCell = useGameStore((s) => s.selectCell);
  const boardRef = useRef<HTMLDivElement>(null);

  if (!game) return null;

  const steppingCellId = movingToken
    ? movingToken.path[movingToken.stepIndex]
    : null;
  const movingPlayer = movingToken
    ? game.players.find((p) => p.id === movingToken.playerId)
    : undefined;

  return (
    <div className="w-full max-w-[98vw] sm:max-w-[1340px] aspect-square mx-auto bg-slate-950 border-2 border-slate-800 rounded-2xl shadow-2xl p-0.5 sm:p-1.5">
      <div ref={boardRef} className="relative w-full h-full">
        <div
          className="w-full h-full grid gap-[1px] sm:gap-[2px] bg-slate-800/70 rounded-xl overflow-hidden"
          style={{
            gridTemplateColumns: '1.38fr repeat(9, minmax(0, 1fr)) 1.38fr',
            gridTemplateRows: '1.38fr repeat(9, minmax(0, 1fr)) 1.38fr',
          }}
        >
          {UKRAINE_BOARD.cells.map((cell) => {
            const propState = game.properties[cell.id];
            const owner = propState?.ownerId
              ? game.players.find((p) => p.id === propState.ownerId)
              : undefined;
            const playersHere = game.players.filter(
              (p) =>
                !p.isBankrupt &&
                p.position === cell.id &&
                p.id !== movingToken?.playerId
            );

            let groupHighlight: GroupHighlight = 'none';
            if (cell.type === 'STREET' && cell.group && owner) {
              const groupCells = getGroupCells(UKRAINE_BOARD, cell.group);
              const ownedInGroup = groupCells.filter(
                (gc) => game.properties[gc.id]?.ownerId === owner.id
              ).length;
              if (ownedInGroup === groupCells.length) {
                groupHighlight = 'monopoly';
              } else if (
                groupCells.length >= 3 &&
                ownedInGroup === groupCells.length - 1
              ) {
                groupHighlight = 'near';
              }
            }

            return (
              <BoardCell
                key={cell.id}
                cell={cell}
                propState={propState}
                owner={owner}
                groupHighlight={groupHighlight}
                playersHere={playersHere}
                isSelected={selectedCellId === cell.id}
                isSteppingHere={steppingCellId === cell.id}
                isAuctionTarget={
                  !movingToken && game.activeAuction?.cellId === cell.id
                }
                onSelect={selectCell}
              />
            );
          })}

          <CenterStage />
        </div>

        {movingToken && movingPlayer && (
          <MovingTokenOverlay
            boardRef={boardRef}
            movingToken={movingToken}
            player={movingPlayer}
          />
        )}
      </div>
    </div>
  );
};
