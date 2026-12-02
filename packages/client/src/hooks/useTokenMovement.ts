import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';

function isNonAdjacentJump(a: number, b: number): boolean {
  if (a === b) return false;
  if ((a === 39 && b === 0) || (a === 0 && b === 39)) return false;
  return Math.abs(a - b) > 1;
}

export function useTokenMovement(): void {
  const movingToken = useGameStore((s) => s.movingToken);
  const advanceTokenStep = useGameStore((s) => s.advanceTokenStep);
  const finishTokenMovement = useGameStore((s) => s.finishTokenMovement);

  useEffect(() => {
    if (!movingToken) return;

    const { path, stepIndex, stepDurationMs } = movingToken;
    const isFirstPlacement = stepIndex === 0;
    const isLastStep = stepIndex >= path.length - 1;
    const prevCell = stepIndex > 0 ? path[stepIndex - 1] : path[0];
    const currCell = path[stepIndex];

    let waitMs: number;
    if (isFirstPlacement) {
      waitMs = 35;
    } else if (currCell === prevCell) {
      // Brief pause on Chance / Chest / Go-To-Jail before secondary move
      waitMs = 280;
    } else if (isNonAdjacentJump(prevCell, currCell)) {
      // Diagonal glide across board (e.g. straight into Jail)
      waitMs = 380;
    } else {
      waitMs = isLastStep ? stepDurationMs + 50 : stepDurationMs;
    }

    const timer = window.setTimeout(() => {
      if (isLastStep) {
        finishTokenMovement();
      } else {
        advanceTokenStep();
      }
    }, waitMs);

    return () => window.clearTimeout(timer);
  }, [movingToken, advanceTokenStep, finishTokenMovement]);
}
