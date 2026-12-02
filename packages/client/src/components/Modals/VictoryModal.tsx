import React from 'react';
import { getPlayerNetWorth, UKRAINE_BOARD } from '@monopoly/shared';
import { Trophy, RotateCcw } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';

export const VictoryModal: React.FC = () => {
  const { game, clearSavedGame } = useGameStore();

  if (!game || game.phase !== 'GAME_OVER') return null;

  const winner = game.players.find((p) => p.id === game.winnerId);
  if (!winner) return null;

  const netWorth = getPlayerNetWorth(game, UKRAINE_BOARD, winner.id);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border-2 border-amber-400 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
        <div className="flex items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-amber-400/20 border border-amber-400 flex items-center justify-center">
            <Trophy className="w-9 h-9 text-amber-400" />
          </div>
          <PlayerToken3D
            avatar={winner.avatar}
            color={winner.color}
            variant="pawn"
            className="w-20 h-20"
          />
        </div>

        <div>
          <div className="text-xs uppercase font-extrabold tracking-wider text-amber-400">
            Гра завершена за {game.turnNumber} ходів
          </div>
          <h2 className="text-2xl font-black text-white mt-1">
            {winner.name} — Монополіст України!
          </h2>
          <p className="text-sm text-slate-300 mt-2">
            Підсумковий капітал імперії:{' '}
            <strong className="text-emerald-400">{netWorth} ₴</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={clearSavedGame}
          className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold py-3 px-6 rounded-xl shadow-lg transition"
        >
          <RotateCcw className="w-4 h-4" />
          Повернутися в головне меню
        </button>
      </div>
    </div>
  );
};
