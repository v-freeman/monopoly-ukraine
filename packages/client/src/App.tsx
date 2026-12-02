import React from 'react';
import {
  Download,
  Gauge,
  Home,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGameStore } from './store/useGameStore';
import { useBotRunner } from './hooks/useBotRunner';
import { SetupScreen } from './components/SetupScreen';
import { BoardGrid } from './components/Board/BoardGrid';
import { PlayersSidebar } from './components/Panels/PlayersSidebar';
import { TradeModal } from './components/Modals/TradeModal';
import { VictoryModal } from './components/Modals/VictoryModal';
import { getAvatarEmoji } from './utils/boardLayout';

export const App: React.FC = () => {
  useBotRunner();

  const {
    game,
    exitToMenu,
    soundEnabled,
    toggleSound,
    botSpeedMs,
    setBotSpeed,
    exportGameJson,
  } = useGameStore();

  if (!game) {
    return <SetupScreen />;
  }

  const handleDownloadSave = () => {
    const json = exportGameJson();
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monopoly-ua-turn-${game.turnNumber}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Compact Top Navigation Bar */}
      <header className="bg-slate-900/90 border-b border-slate-800 px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exitToMenu}
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg border border-slate-700 transition"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Меню</span>
          </button>
          <div className="font-extrabold text-sm sm:text-base tracking-tight text-white truncate">
            🇺🇦 Монополія{' '}
            <span className="text-xs font-semibold text-slate-400">
              • Хід {game.turnNumber}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Bot Speed Selector */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs">
            <Gauge className="w-3.5 h-3.5 text-sky-400" />
            <select
              value={botSpeedMs}
              onChange={(e) => setBotSpeed(Number(e.target.value))}
              className="bg-transparent font-semibold text-slate-200 focus:outline-none"
              title="Швидкість ходу ботів"
            >
              <option value={1000} className="bg-slate-900">
                Боти: Спокійно
              </option>
              <option value={650} className="bg-slate-900">
                Боти: Нормально
              </option>
              <option value={300} className="bg-slate-900">
                Боти: Швидко
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleDownloadSave}
            title="Зберегти партію у JSON"
            className="p-1.5 sm:px-2.5 sm:py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">JSON</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Вимкнути звук' : 'Увімкнути звук'}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-amber-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Compact Player Balances Strip */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto px-2.5 py-1.5 bg-slate-900/50 border-b border-slate-800/80">
        {game.players.map((p, idx) => (
          <div
            key={p.id}
            className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border ${
              p.isBankrupt
                ? 'opacity-35 border-slate-800 bg-slate-950 line-through'
                : idx === game.turnIndex
                  ? 'border-amber-400 bg-slate-800 font-bold'
                  : 'border-slate-800 bg-slate-900/80'
            }`}
          >
            <span
              className="w-4 h-4 rounded-full flex items-center justify-center text-[10px]"
              style={{ backgroundColor: p.color }}
            >
              {getAvatarEmoji(p.avatar)}
            </span>
            <span className="truncate max-w-[75px]">{p.name}</span>
            <span className="text-emerald-400 font-extrabold">
              {p.balance}₴
            </span>
          </div>
        ))}
      </div>

      {/* Main Responsive Content: Desktop Side-by-Side / Mobile Stacked */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-2 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        <div className="lg:col-span-8 flex items-center justify-center">
          <BoardGrid />
        </div>

        <div className="lg:col-span-4 w-full">
          <PlayersSidebar />
        </div>
      </main>

      <TradeModal />
      <VictoryModal />
    </div>
  );
};
