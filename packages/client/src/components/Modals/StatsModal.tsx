import React, { useState } from 'react';
import { getCellConfig, UKRAINE_BOARD } from '@monopoly/shared';
import { Award, BarChart3, RotateCcw, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  loadLifetimeStats,
  resetLifetimeStats,
} from '../../utils/playerStats';
import { CityCoatOfArms } from '../Common/CityCoatOfArms';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose }) => {
  const [stats, setStats] = useState(() => loadLifetimeStats());

  if (!isOpen) return null;

  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
      : 0;

  let favoriteCityId: number | null = null;
  let maxCount = 0;
  for (const [cidStr, count] of Object.entries(stats.favoriteCityCounts)) {
    if (count > maxCount) {
      maxCount = count;
      favoriteCityId = Number(cidStr);
    }
  }
  const favoriteCity =
    favoriteCityId !== null ? getCellConfig(UKRAINE_BOARD, favoriteCityId) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Особиста статистика та досягнення
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
              <div className="text-[11px] text-slate-400">Партій</div>
              <div className="text-lg font-black text-white">
                {stats.gamesPlayed}
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
              <div className="text-[11px] text-slate-400">Перемог</div>
              <div className="text-lg font-black text-emerald-400">
                {stats.gamesWon}{' '}
                <span className="text-xs font-bold text-slate-400">
                  ({winRate}%)
                </span>
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
              <div className="text-[11px] text-slate-400">Рекорд капіталу</div>
              <div className="text-lg font-black text-amber-300">
                {stats.bestNetWorth} ₴
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
              <div className="text-[11px] text-slate-400">Угод обміну</div>
              <div className="text-lg font-black text-sky-300">
                {stats.totalTrades}
              </div>
            </div>
          </div>

          {favoriteCity && (
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Улюблене місто:</span>
              <span className="inline-flex items-center gap-1.5 font-extrabold text-white">
                <CityCoatOfArms cellId={favoriteCity.id} className="w-4 h-5" />
                {favoriteCity.name} ({maxCount}×)
              </span>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                Досягнення ({stats.unlockedBadges.length}/{ACHIEVEMENTS.length})
              </div>
              {stats.gamesPlayed > 0 && (
                <button
                  type="button"
                  onClick={() => setStats(resetLifetimeStats())}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 transition"
                >
                  <RotateCcw className="w-3 h-3" /> Скинути
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = stats.unlockedBadges.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl p-2.5 border flex items-start gap-2.5 transition ${
                      unlocked
                        ? 'bg-amber-500/10 border-amber-400/50'
                        : 'bg-slate-950/50 border-slate-800/80 opacity-50 grayscale'
                    }`}
                  >
                    <span className="text-xl leading-none shrink-0">
                      {ach.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white leading-tight">
                        {ach.title}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {ach.description}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
