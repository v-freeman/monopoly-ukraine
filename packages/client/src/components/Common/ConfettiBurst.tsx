import React from 'react';
import { useGameStore } from '../../store/useGameStore';

const COLORS = [
  '#facc15',
  '#38bdf8',
  '#34d399',
  '#fb7185',
  '#a78bfa',
  '#fb923c',
];

const PIECES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 3.7 + (i % 3) * 2) % 96 + 2}%`,
  delay: `${(i % 7) * 0.08}s`,
  duration: `${1.5 + (i % 5) * 0.25}s`,
  color: COLORS[i % COLORS.length],
  size: i % 2 === 0 ? 8 : 6,
  rotate: `${(i * 47) % 360}deg`,
}));

export const ConfettiBurst: React.FC = () => {
  const animationsEnabled = useGameStore((s) => s.animationsEnabled);
  if (!animationsEnabled) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
      aria-hidden="true"
    >
      {PIECES.map((p) => (
        <span
          key={p.id}
          className="animate-confetti-fall absolute -top-3 rounded-sm"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 1.4,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  );
};
