import React from 'react';
import {
  BookOpen,
  Clock,
  Download,
  Flame,
  Gauge,
  Home,
  Keyboard,
  Palette,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useGameStore } from './store/useGameStore';
import { useBotRunner } from './hooks/useBotRunner';
import { useTokenMovement } from './hooks/useTokenMovement';
import { useOnlinePoller } from './hooks/useOnlinePoller';
import { useTurnNotification } from './hooks/useTurnNotification';
import { useTurnTimer } from './hooks/useTurnTimer';
import { useHotkeys } from './hooks/useHotkeys';
import { useMatchTimer } from './hooks/useMatchTimer';
import { SetupScreen } from './components/SetupScreen';
import { OnlineLobbyScreen } from './components/OnlineLobbyScreen';
import { BoardGrid } from './components/Board/BoardGrid';
import { InteractiveStagePanel } from './components/CenterStage/InteractiveStagePanel';
import { PlayersSidebar } from './components/Panels/PlayersSidebar';
import { TradeModal } from './components/Modals/TradeModal';
import { VictoryModal } from './components/Modals/VictoryModal';
import { RulesModal } from './components/Modals/RulesModal';
import { HotkeysModal } from './components/Modals/HotkeysModal';
import { PlayerToken3D } from './components/Common/PlayerToken3D';
import { ReactionsBar } from './components/Common/ReactionsBar';

const MatchTimerBadge: React.FC = () => {
  const matchSecondsLeft = useMatchTimer();
  if (matchSecondsLeft === null) return null;
  const m = Math.floor(matchSecondsLeft / 60);
  const s = matchSecondsLeft % 60;
  const formatted = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  return (
    <span
      title="Залишок часу партії (при 00:00 перемагає найбагатший)"
      className={`inline-flex items-center gap-1 text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-md border tabular-nums ${
        matchSecondsLeft <= 120
          ? 'bg-rose-950/90 text-rose-300 border-rose-500/70 animate-pulse'
          : 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
      }`}
    >
      <Clock className="w-3 h-3" />
      {formatted}
    </span>
  );
};

export const App: React.FC = () => {
  useTokenMovement();
  useOnlinePoller();
  useTurnNotification();
  useTurnTimer();
  useBotRunner();
  useHotkeys();

  const game = useGameStore((s) => s.game);
  const onlineLobby = useGameStore((s) => s.onlineLobby);
  const balanceDeltas = useGameStore((s) => s.balanceDeltas);
  const exitToMenu = useGameStore((s) => s.exitToMenu);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const soundVolume = useGameStore((s) => s.soundVolume);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setSoundVolume = useGameStore((s) => s.setSoundVolume);
  const showRentHeatmap = useGameStore((s) => s.showRentHeatmap);
  const toggleRentHeatmap = useGameStore((s) => s.toggleRentHeatmap);
  const boardTheme = useGameStore((s) => s.boardTheme);
  const cycleBoardTheme = useGameStore((s) => s.cycleBoardTheme);
  const botSpeedMs = useGameStore((s) => s.botSpeedMs);
  const setBotSpeed = useGameStore((s) => s.setBotSpeed);
  const playerAnimSpeedMs = useGameStore((s) => s.playerAnimSpeedMs);
  const setPlayerAnimSpeed = useGameStore((s) => s.setPlayerAnimSpeed);
  const exportGameJson = useGameStore((s) => s.exportGameJson);
  const openRulesModal = useGameStore((s) => s.openRulesModal);
  const openHotkeysModal = useGameStore((s) => s.openHotkeysModal);

  const themeLabels = {
    dark: 'Темна',
    classic: 'Класика',
    light: 'Світла',
  } as const;

  if (!game) {
    return (
      <>
        {onlineLobby ? <OnlineLobbyScreen /> : <SetupScreen />}
        <RulesModal />
      </>
    );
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
          <div className="font-extrabold text-sm sm:text-base tracking-tight text-white truncate flex items-center gap-1.5">
            <span>🇺🇦 Монополія</span>
            <span className="text-xs font-semibold text-slate-400">
              • Хід {game.turnNumber}
            </span>
            <MatchTimerBadge />
            {game.mode === 'ONLINE' && (
              <span className="hidden sm:inline-block text-[11px] font-mono font-bold bg-sky-950 text-sky-300 border border-sky-700/60 px-2 py-0.5 rounded-md">
                🌐 #{game.roomId}
              </span>
            )}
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

          {/* Player Animation Speed Selector */}
          <div className="hidden md:flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <select
              value={playerAnimSpeedMs}
              onChange={(e) => setPlayerAnimSpeed(Number(e.target.value))}
              className="bg-transparent font-semibold text-slate-200 focus:outline-none"
              title="Швидкість анімації руху гравців"
            >
              <option value={220} className="bg-slate-900">
                Хід: Спокійно
              </option>
              <option value={145} className="bg-slate-900">
                Хід: Нормально
              </option>
              <option value={75} className="bg-slate-900">
                Хід: Швидко
              </option>
              <option value={0} className="bg-slate-900">
                Хід: Миттєво
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={cycleBoardTheme}
            title={`Тема поля: ${themeLabels[boardTheme]} (натисніть, щоб змінити)`}
            className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5 transition"
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">{themeLabels[boardTheme]}</span>
          </button>

          <button
            type="button"
            onClick={toggleRentHeatmap}
            title="Показати актуальну ренту на полі (клавіша R)"
            className={`px-2.5 py-1.5 border rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition ${
              showRentHeatmap
                ? 'bg-rose-500/20 border-rose-500/70 text-rose-200 shadow-sm shadow-rose-950/60'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            }`}
          >
            <Flame
              className={`w-3.5 h-3.5 ${
                showRentHeatmap ? 'text-rose-400' : 'text-orange-400'
              }`}
            />
            <span className="hidden sm:inline">Рента</span>
          </button>

          <ReactionsBar />

          <button
            type="button"
            onClick={openHotkeysModal}
            title="Гарячі клавіші керування (H)"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-sky-300 transition"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Клавіші</span>
          </button>

          <button
            type="button"
            onClick={openRulesModal}
            title="Правила гри та обмеження"
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Правила</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadSave}
            title="Зберегти партію у JSON"
            className="p-1.5 sm:px-2.5 sm:py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">JSON</span>
          </button>

          <div className="inline-flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-1.5 py-1">
            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? 'Вимкнути звук' : 'Увімкнути звук'}
              className="p-0.5 hover:opacity-80 transition"
            >
              {soundEnabled && soundVolume > 0 ? (
                <Volume2 className="w-4 h-4 text-amber-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={soundEnabled ? soundVolume : 0}
              onChange={(e) => setSoundVolume(Number(e.target.value))}
              title={`Гучність звуку: ${Math.round((soundEnabled ? soundVolume : 0) * 100)}%`}
              className="hidden xl:block w-14 h-1.5 accent-amber-400 cursor-pointer"
            />
          </div>
        </div>
      </header>

      {/* Active Seasonal Event Banner */}
      {game.activeEvent && (
        <div className="bg-gradient-to-r from-amber-500/15 via-sky-500/15 to-emerald-500/15 border-b border-amber-400/35 px-3 sm:px-5 py-1.5 flex items-center justify-center gap-2 text-xs text-center">
          <span className="text-base leading-none">{game.activeEvent.emoji}</span>
          <span className="font-extrabold text-amber-200">
            Подія сезону: {game.activeEvent.title}
          </span>
          <span className="text-slate-200 hidden sm:inline">
            — {game.activeEvent.description}
          </span>
          <span className="text-[10px] font-bold bg-slate-900/80 text-sky-300 border border-slate-700 px-1.5 py-0.5 rounded-full">
            ще {Math.max(1, game.activeEvent.endsTurn - game.turnNumber + 1)} х.
          </span>
        </div>
      )}

      {/* Compact Player Balances Grid (3 columns × up to 2 players) when sidebar is stacked below */}
      <div className="min-[1600px]:hidden grid grid-cols-3 gap-1.5 px-2 sm:px-4 py-1.5 bg-slate-900/50 border-b border-slate-800/80">
        {game.players.map((p, idx) => (
          <div
            key={p.id}
            className={`relative min-w-0 flex items-center gap-1.5 px-2 py-1 rounded-xl text-xs border ${
              p.isBankrupt
                ? 'opacity-35 border-slate-800 bg-slate-950 line-through'
                : idx === game.turnIndex
                  ? 'border-amber-400 bg-slate-800 font-bold shadow-sm'
                  : 'border-slate-800 bg-slate-900/80'
            }`}
          >
            {balanceDeltas
              .filter((d) => d.playerId === p.id)
              .map((d) => (
                <span
                  key={d.id}
                  className={`animate-money-badge pointer-events-none absolute -top-3.5 right-1 whitespace-nowrap text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border shadow z-30 ${
                    d.amount > 0
                      ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/60'
                      : 'bg-rose-500/25 text-rose-300 border-rose-400/60'
                  }`}
                >
                  {d.amount > 0 ? `+${d.amount}₴` : `${d.amount}₴`}
                </span>
              ))}
            <PlayerToken3D
              avatar={p.avatar}
              color={p.color}
              variant="pawn"
              className="w-6 h-6 shrink-0"
            />
            <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between leading-tight sm:gap-1.5">
              <span className="truncate text-[11px] sm:text-xs text-slate-100">
                {p.name}
              </span>
              <span className="text-[11px] sm:text-xs text-emerald-400 font-extrabold shrink-0">
                {p.balance}₴
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Responsive Content: Desktop Side-by-Side / Mobile Stacked */}
      <main className="flex-1 max-w-[1880px] w-full mx-auto p-2 sm:p-4 grid grid-cols-1 min-[1600px]:grid-cols-[minmax(0,1fr)_410px] gap-3 sm:gap-5 items-start">
        <div className="w-full flex flex-col items-center gap-3">
          <BoardGrid />

          {/* Mobile (< md): Full Property Card, Building Actions, Auctions & Debt directly below board */}
          <div className="w-full max-w-[98vw] md:hidden">
            <InteractiveStagePanel fullWidth={true} includeCardBanner={true} />
          </div>
        </div>

        <div className="w-full min-[1600px]:sticky min-[1600px]:top-3">
          <PlayersSidebar />
        </div>
      </main>

      <TradeModal />
      <VictoryModal />
      <RulesModal />
      <HotkeysModal />
    </div>
  );
};
