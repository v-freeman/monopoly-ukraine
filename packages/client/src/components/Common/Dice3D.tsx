import React, { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';

interface Dice3DProps {
  dice: [number, number];
  rollSeq: number;
  size?: 'sm' | 'md';
}

const PIP_POSITIONS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const SingleDie3D: React.FC<{
  value: number;
  isRolling: boolean;
  side: 'left' | 'right';
  size: 'sm' | 'md';
  isDouble: boolean;
}> = ({ value, isRolling, side, size, isDouble }) => {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const boxClass = size === 'sm' ? 'w-9 h-9 rounded-lg' : 'w-11 h-11 rounded-xl';
  const pipRadius = size === 'sm' ? 9.5 : 9.2;

  return (
    <div
      className={`relative ${boxClass} select-none shrink-0 ${
        isRolling
          ? side === 'left'
            ? 'animate-dice-left'
            : 'animate-dice-right'
          : 'transition-transform duration-200'
      }`}
      style={{
        background: isDouble && !isRolling
          ? 'linear-gradient(145deg, #fffbeb 0%, #fef3c7 55%, #fde68a 100%)'
          : 'linear-gradient(145deg, #ffffff 0%, #f1f5f9 58%, #cbd5e1 100%)',
        boxShadow: isDouble && !isRolling
          ? '0 4px 12px rgba(251, 191, 36, 0.45), inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(180,83,9,0.22)'
          : '0 4px 10px rgba(2, 6, 23, 0.65), inset 0 2px 3px rgba(255,255,255,0.95), inset 0 -3px 5px rgba(51,65,85,0.28)',
        border: isDouble && !isRolling
          ? '1.5px solid rgba(251, 191, 36, 0.85)'
          : '1.5px solid rgba(226, 232, 240, 0.85)',
      }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full block">
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy + 2}
              r={pipRadius}
              fill="rgba(255,255,255,0.65)"
            />
            <circle
              cx={cx}
              cy={cy}
              r={pipRadius}
              fill={value === 1 ? '#dc2626' : '#0f172a'}
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

export const Dice3D: React.FC<Dice3DProps> = ({
  dice,
  rollSeq,
  size = 'md',
}) => {
  const animationsEnabled = useGameStore((s) => s.animationsEnabled);
  const [displayDice, setDisplayDice] = useState<[number, number]>(dice);
  const [isRolling, setIsRolling] = useState(false);

  useEffect(() => {
    if (rollSeq <= 0 || !animationsEnabled) {
      setDisplayDice(dice);
      setIsRolling(false);
      return;
    }

    setIsRolling(true);
    let tick = 0;
    const interval = window.setInterval(() => {
      tick += 1;
      if (tick >= 5) {
        window.clearInterval(interval);
        setDisplayDice(dice);
        return;
      }
      setDisplayDice([
        ((dice[0] + tick * 2) % 6) + 1,
        ((dice[1] + tick * 3) % 6) + 1,
      ]);
    }, 75);

    const stopTimer = window.setTimeout(() => {
      window.clearInterval(interval);
      setDisplayDice(dice);
      setIsRolling(false);
    }, 460);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(stopTimer);
    };
  }, [rollSeq, dice[0], dice[1], animationsEnabled]);

  const isDouble = dice[0] === dice[1];
  const sum = dice[0] + dice[1];

  return (
    <div
      className={`inline-flex items-center gap-2 bg-slate-800/90 border rounded-xl shadow ${
        size === 'sm' ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
      } ${
        isDouble && !isRolling
          ? 'border-amber-400/75 shadow-amber-500/20'
          : 'border-slate-700'
      }`}
    >
      <SingleDie3D
        key={`l-${rollSeq}`}
        value={displayDice[0]}
        isRolling={isRolling}
        side="left"
        size={size}
        isDouble={isDouble}
      />
      <SingleDie3D
        key={`r-${rollSeq}`}
        value={displayDice[1]}
        isRolling={isRolling}
        side="right"
        size={size}
        isDouble={isDouble}
      />
      <div className="flex flex-col items-center leading-none ml-0.5">
        <span
          className={`font-extrabold text-amber-300 ${
            size === 'sm' ? 'text-sm' : 'text-base'
          }`}
        >
          ={isRolling ? '…' : sum}
        </span>
        {isDouble && !isRolling && (
          <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 mt-0.5">
            Дубль!
          </span>
        )}
      </div>
    </div>
  );
};
