import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  calculateRent,
  getGroupCells,
  Player,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { TokenMovement, useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { ConfettiBurst } from '../Common/ConfettiBurst';
import { BoardCell, GroupHighlight } from './BoardCell';
import { CenterStage } from '../CenterStage/CenterStage';
import { soundFX } from '../../utils/sound';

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

const ReactionsOverlay: React.FC = () => {
  const reactions = useGameStore((s) => s.game?.reactions);
  const players = useGameStore((s) => s.game?.players);
  const [nowTs, setNowTs] = useState(() => Date.now());

  const latestReaction =
    reactions && reactions.length > 0
      ? reactions[reactions.length - 1]
      : undefined;

  useEffect(() => {
    if (!latestReaction) return;
    const now = Date.now();
    setNowTs(now);
    const remaining = 4500 - (now - latestReaction.timestamp);
    if (remaining <= 0) return;

    const timer = window.setTimeout(() => setNowTs(Date.now()), remaining + 60);
    return () => window.clearTimeout(timer);
  }, [latestReaction?.id, latestReaction?.timestamp]);

  if (!reactions || reactions.length === 0 || !players) return null;

  const recentReactions = reactions.filter((r) => nowTs - r.timestamp < 4500);
  if (recentReactions.length === 0) return null;

  return (
    <div className="pointer-events-none absolute top-[14%] left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-1.5 max-w-[72%]">
      {recentReactions.slice(-3).map((react) => {
        const sender = players.find((p) => p.id === react.playerId);
        if (!sender) return null;
        return (
          <div
            key={react.id}
            style={{ borderColor: sender.color }}
            className="inline-flex items-center gap-2 bg-slate-950/92 border-2 px-3 py-1.5 rounded-full shadow-2xl text-xs sm:text-sm"
          >
            <PlayerToken3D
              avatar={sender.avatar}
              color={sender.color}
              variant="pawn"
              className="w-5 h-5 shrink-0"
            />
            <span
              className="font-extrabold truncate max-w-[110px]"
              style={{ color: sender.color }}
            >
              {sender.name}
            </span>
            <span className="text-base sm:text-lg leading-none">
              {react.emoji}
            </span>
            {react.text && (
              <span className="font-bold text-white whitespace-nowrap">
                {react.text}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const BoardGrid: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const selectedCellId = useGameStore((s) => s.selectedCellId);
  const highlightedCellIds = useGameStore((s) => s.highlightedCellIds);
  const rollRangeCells = useGameStore((s) => s.rollRangeCells);
  const movingToken = useGameStore((s) => s.movingToken);
  const showRentHeatmap = useGameStore((s) => s.showRentHeatmap);
  const boardTheme = useGameStore((s) => s.boardTheme);
  const animationsEnabled = useGameStore((s) => s.animationsEnabled);
  const diceRollSeq = useGameStore((s) => s.diceRollSeq);
  const selectCell = useGameStore((s) => s.selectCell);
  const boardRef = useRef<HTMLDivElement>(null);
  const [originTrailCellId, setOriginTrailCellId] = useState<number | null>(null);
  const [showMonopolyConfetti, setShowMonopolyConfetti] = useState(false);
  const prevMonopolyCountRef = useRef<number>(-1);

  // Brief origin marker showing where the active token just moved from
  useEffect(() => {
    if (!game || game.previousPosition === null || diceRollSeq === 0) return;
    setOriginTrailCellId(game.previousPosition);
    const t = window.setTimeout(() => setOriginTrailCellId(null), 1500);
    return () => window.clearTimeout(t);
  }, [diceRollSeq, game?.previousPosition]);

  // Detect newly completed color monopolies for celebratory confetti + fanfare
  const currentMonopolyCount = game
    ? (['brown', 'lightBlue', 'pink', 'orange', 'red', 'yellow', 'green', 'darkBlue'] as const).filter(
        (grp) => {
          const cells = getGroupCells(UKRAINE_BOARD, grp);
          const firstOwner = game.properties[cells[0]?.id]?.ownerId;
          return (
            Boolean(firstOwner) &&
            cells.every((c) => game.properties[c.id]?.ownerId === firstOwner)
          );
        }
      ).length
    : 0;

  useEffect(() => {
    if (
      prevMonopolyCountRef.current >= 0 &&
      currentMonopolyCount > prevMonopolyCountRef.current
    ) {
      soundFX.playMonopoly();
      if (animationsEnabled) {
        setShowMonopolyConfetti(true);
        const t = window.setTimeout(() => setShowMonopolyConfetti(false), 2300);
        prevMonopolyCountRef.current = currentMonopolyCount;
        return () => window.clearTimeout(t);
      }
    }
    prevMonopolyCountRef.current = currentMonopolyCount;
  }, [currentMonopolyCount, animationsEnabled]);

  if (!game) return null;

  const activePlayerId =
    animationsEnabled && game.phase !== 'GAME_OVER'
      ? game.players[game.turnIndex]?.id
      : undefined;

  const steppingCellId = movingToken
    ? movingToken.path[movingToken.stepIndex]
    : null;
  const movingPlayer = movingToken
    ? game.players.find((p) => p.id === movingToken.playerId)
    : undefined;

  const outerFrameClasses =
    boardTheme === 'classic'
      ? 'bg-emerald-950 border-emerald-800'
      : boardTheme === 'light'
        ? 'bg-slate-200 border-slate-300'
        : 'bg-slate-950 border-slate-800';

  const gridBgClasses =
    boardTheme === 'classic'
      ? 'bg-emerald-900/60'
      : boardTheme === 'light'
        ? 'bg-slate-300'
        : 'bg-slate-800/70';

  return (
    <div
      className={`w-full max-w-[98vw] sm:max-w-[1340px] aspect-square mx-auto border-2 rounded-2xl shadow-2xl p-0.5 sm:p-1.5 transition-colors ${outerFrameClasses}`}
    >
      <div ref={boardRef} className="relative w-full h-full">
        <div
          className={`w-full h-full grid gap-[1px] sm:gap-[2px] rounded-xl overflow-hidden transition-colors ${gridBgClasses}`}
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
            } else if (cell.type === 'UTILITY' && owner) {
              const utilityCells = UKRAINE_BOARD.cells.filter(
                (c) => c.type === 'UTILITY'
              );
              const ownedUtilities = utilityCells.filter(
                (uc) => game.properties[uc.id]?.ownerId === owner.id
              ).length;
              if (
                utilityCells.length > 0 &&
                ownedUtilities === utilityCells.length
              ) {
                groupHighlight = 'monopoly';
              }
            } else if (cell.type === 'RAILROAD' && owner) {
              const railroadCells = UKRAINE_BOARD.cells.filter(
                (c) => c.type === 'RAILROAD'
              );
              const ownedRailroads = railroadCells.filter(
                (rc) => game.properties[rc.id]?.ownerId === owner.id
              ).length;
              if (
                railroadCells.length > 0 &&
                ownedRailroads === railroadCells.length
              ) {
                groupHighlight = 'monopoly';
              } else if (ownedRailroads >= 2) {
                groupHighlight = 'near';
              }
            }

            let rentHeatmap: { amount: number; label: string } | undefined;
            if (showRentHeatmap && owner && !propState?.isMortgaged) {
              const rentAmount = calculateRent(game, UKRAINE_BOARD, cell.id, 7);
              if (cell.type === 'UTILITY') {
                if (rentAmount === 0) {
                  rentHeatmap = { amount: 0, label: '0₴' };
                } else {
                  const ownedUtils = UKRAINE_BOARD.cells.filter(
                    (c) =>
                      c.type === 'UTILITY' &&
                      game.properties[c.id]?.ownerId === owner.id
                  ).length;
                  rentHeatmap = {
                    amount: rentAmount,
                    label: ownedUtils >= 2 ? '×10🎲' : '×4🎲',
                  };
                }
              } else {
                rentHeatmap = {
                  amount: rentAmount,
                  label: `${rentAmount}₴`,
                };
              }
            }

            const rollRangeEntry = rollRangeCells.find(
              (rc) => rc.cellId === cell.id
            );

            return (
              <BoardCell
                key={cell.id}
                cell={cell}
                propState={propState}
                owner={owner}
                groupHighlight={groupHighlight}
                rentHeatmap={rentHeatmap}
                boardTheme={boardTheme}
                activePlayerId={activePlayerId}
                rollRangeType={
                  rollRangeEntry
                    ? rollRangeEntry.hot
                      ? 'hot'
                      : 'normal'
                    : 'none'
                }
                playersHere={playersHere}
                isSelected={selectedCellId === cell.id}
                isMissingTarget={highlightedCellIds.includes(cell.id)}
                isOriginTrail={
                  animationsEnabled &&
                  !movingToken &&
                  originTrailCellId === cell.id
                }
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

        {/* Floating Quick Reactions & Phrases Overlay */}
        <ReactionsOverlay />
        {showMonopolyConfetti && <ConfettiBurst />}
      </div>
    </div>
  );
};
