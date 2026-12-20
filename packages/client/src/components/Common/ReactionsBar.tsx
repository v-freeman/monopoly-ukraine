import React, { useEffect, useRef, useState } from 'react';
import { SmilePlus } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

const QUICK_EMOJIS = ['😱', '💸', '🔥', '🤝', '😂', '👏'];
const QUICK_PHRASES = [
  { emoji: '🚫', text: 'Не продам!' },
  { emoji: '🤝', text: 'Торгуємось?' },
  { emoji: '💸', text: 'Дай знижку!' },
  { emoji: '🔥', text: 'Гарний хід!' },
  { emoji: '😅', text: 'Мені кінець!' },
];

interface ReactionsBarProps {
  align?: 'left' | 'right';
}

export const ReactionsBar: React.FC<ReactionsBarProps> = ({
  align = 'right',
}) => {
  const game = useGameStore((s) => s.game);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const dispatch = useGameStore((s) => s.dispatch);
  const [open, setOpen] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  if (!game || game.phase === 'GAME_OVER') return null;

  const senderId =
    game.mode === 'ONLINE' && myPlayerId
      ? myPlayerId
      : game.players[game.turnIndex]?.id;
  const sender = game.players.find((p) => p.id === senderId && !p.isBankrupt);
  if (!sender) return null;

  const send = (emoji: string, text?: string) => {
    if (cooldown) return;
    dispatch({
      type: 'SEND_REACTION',
      playerId: sender.id,
      emoji,
      text,
    });
    setOpen(false);
    setCooldown(true);
    window.setTimeout(() => setCooldown(false), 1200);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={cooldown}
        onClick={() => setOpen((v) => !v)}
        title="Швидкі емодзі та репліки"
        className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 rounded-lg text-xs font-bold text-sky-300 inline-flex items-center gap-1 transition"
      >
        <SmilePlus className="w-4 h-4" />
        <span>Реакція</span>
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } top-full mt-1.5 w-60 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2.5 z-50 space-y-2`}
        >
          <div className="grid grid-cols-6 gap-1">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => send(em)}
                className="text-lg py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 hover:scale-110 transition"
              >
                {em}
              </button>
            ))}
          </div>
          <div className="border-t border-slate-800 pt-1.5 flex flex-wrap gap-1">
            {QUICK_PHRASES.map((p) => (
              <button
                key={p.text}
                type="button"
                onClick={() => send(p.emoji, p.text)}
                className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 transition"
              >
                {p.emoji} {p.text}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
