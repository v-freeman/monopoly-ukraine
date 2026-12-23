import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Download,
  Eye,
  Flame,
  Gauge,
  Home,
  Info,
  Keyboard,
  Palette,
  Sparkles,
  X,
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
import { BoardGrid } from './components/Board/BoardGrid';
import { InteractiveStagePanel } from './components/CenterStage/InteractiveStagePanel';
import { PlayersSidebar } from './components/Panels/PlayersSidebar';
import { PlayerToken3D } from './components/Common/PlayerToken3D';

const OnlineLobbyScreen = lazy(() =>
  import('./components/OnlineLobbyScreen').then((m) => ({
    default: m.OnlineLobbyScreen,
  }))
);
const TradeModal = lazy(() =>
  import('./components/Modals/TradeModal').then((m) => ({
    default: m.TradeModal,
  }))
);
const VictoryModal = lazy(() =>
  import('./components/Modals/VictoryModal').then((m) => ({
    default: m.VictoryModal,
  }))
);
const RulesModal = lazy(() =>
  import('./components/Modals/RulesModal').then((m) => ({
    default: m.RulesModal,
  }))
);
const HotkeysModal = lazy(() =>
  import('./components/Modals/HotkeysModal').then((m) => ({
    default: m.HotkeysModal,
  }))
);

const SEASONAL_EVENT_DETAILS: Record<string, string> = {
  TOURIST_SEASON:
    'Усі гравці сплачують на 25% більше оренди, коли зупиняються на будь-якому купленому місті (враховується автоматично при оплаті та в тепловій карті ренти).',
  TAX_HOLIDAY:
    'Податкові клітинки «Податок на доходи» (200 ₴ → 100 ₴) та «Податок на розкіш» (100 ₴ → 50 ₴) стягують лише половину суми.',
  CONSTRUCTION_BOOM:
    'Будівництво будинків і готелів коштує на 20% дешевше як поодинці, так і при масовому покращенні всієї монополії.',
  TRANSPORT_BOOM:
    'Оренда на всіх транспортних вузлах (вокзали, порт, аеропорт) та об’єктах інфраструктури («Укренерго», «Водоканал») збільшена на 50%.',
};

const SeasonalEventBanner: React.FC = () => {
  const activeEvent = useGameStore((s) => s.game?.activeEvent);
  const turnNumber = useGameStore((s) => s.game?.turnNumber ?? 1);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [activeEvent?.id, activeEvent?.startedTurn]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  if (!activeEvent) return null;

  const turnsLeft = Math.max(1, activeEvent.endsTurn - turnNumber + 1);
  const detailText =
    SEASONAL_EVENT_DETAILS[activeEvent.id] ?? activeEvent.description;

  return (
    <div ref={wrapRef} className="relative z-30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Натисніть, щоб дізнатися, що дає ця подія"
        className="w-full bg-gradient-to-r from-amber-500/15 via-sky-500/15 to-emerald-500/15 hover:from-amber-500/25 hover:via-sky-500/25 hover:to-emerald-500/25 border-b border-amber-400/35 px-3 sm:px-5 py-1.5 flex items-center justify-center gap-2 text-xs text-center transition cursor-pointer"
      >
        <span className="text-base leading-none">{activeEvent.emoji}</span>
        <span className="font-extrabold text-amber-200">
          Подія сезону: {activeEvent.title}
        </span>
        <span className="text-slate-200 hidden sm:inline">
          — {activeEvent.description}
        </span>
        <span className="text-[10px] font-bold bg-slate-900/80 text-sky-300 border border-slate-700 px-1.5 py-0.5 rounded-full">
          ще {turnsLeft} х.
        </span>
        <Info className="w-3.5 h-3.5 text-amber-300/90 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1.5 w-[92vw] max-w-md bg-slate-900 border-2 border-amber-400/60 rounded-2xl shadow-2xl p-3.5 text-left space-y-2 z-50">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xl leading-none">{activeEvent.emoji}</span>
              <div>
                <div className="text-sm font-extrabold text-amber-200 leading-tight">
                  {activeEvent.title}
                </div>
                <div className="text-[11px] font-semibold text-sky-300">
                  {activeEvent.description}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition shrink-0"
              title="Закрити"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            {detailText}
          </p>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              Діє на ходах:{' '}
              <strong className="text-slate-200">
                {activeEvent.startedTurn}–{activeEvent.endsTurn}
              </strong>
            </span>
            <span className="font-bold text-amber-300">
              Залишилось: {turnsLeft} х.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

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
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const onlineLobby = useGameStore((s) => s.onlineLobby);
  const balanceDeltas = useGameStore((s) => s.balanceDeltas);
  const exitToMenu = useGameStore((s) => s.exitToMenu);
  const showRentHeatmap = useGameStore((s) => s.showRentHeatmap);
  const toggleRentHeatmap = useGameStore((s) => s.toggleRentHeatmap);
  const boardTheme = useGameStore((s) => s.boardTheme);
  const cycleBoardTheme = useGameStore((s) => s.cycleBoardTheme);
  const botSpeedMs = useGameStore((s) => s.botSpeedMs);
  const setBotSpeed = useGameStore((s) => s.setBotSpeed);
  const playerAnimSpeedMs = useGameStore((s) => s.playerAnimSpeedMs);
  const setPlayerAnimSpeed = useGameStore((s) => s.setPlayerAnimSpeed);
  const animationsEnabled = useGameStore((s) => s.animationsEnabled);
  const toggleAnimations = useGameStore((s) => s.toggleAnimations);
  const exportGameJson = useGameStore((s) => s.exportGameJson);
  const openHotkeysModal = useGameStore((s) => s.openHotkeysModal);

  const themeLabels = {
    dark: 'Темна',
    classic: 'Класика',
    light: 'Світла',
  } as const;

  if (!game) {
    return (
      <Suspense fallback={null}>
        {onlineLobby ? <OnlineLobbyScreen /> : <SetupScreen />}
        <RulesModal />
      </Suspense>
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
    <div
      className={`min-h-screen bg-slate-950 text-slate-100 flex flex-col ${
        animationsEnabled ? '' : 'no-animations'
      }`}
    >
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
            {myPlayerId === 'spectator' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-purple-950/90 text-purple-200 border border-purple-600/60 px-2 py-0.5 rounded-md">
                <Eye className="w-3 h-3" /> Спостерігач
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
            onClick={toggleAnimations}
            title={
              animationsEnabled
                ? 'Анімації увімкнено — натисніть, щоб вимкнути для економії ресурсів'
                : 'Анімації вимкнено (режим економії) — натисніть, щоб увімкнути'
            }
            className={`px-2 py-1.5 border rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
              animationsEnabled
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-500 line-through'
            }`}
          >
            <Sparkles
              className={`w-3.5 h-3.5 ${
                animationsEnabled ? 'text-amber-300' : 'text-slate-500'
              }`}
            />
            <span className="hidden sm:inline">Анімації</span>
          </button>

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
            onClick={handleDownloadSave}
            title="Зберегти партію у JSON"
            className="p-1.5 sm:px-2.5 sm:py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">JSON</span>
          </button>
        </div>
      </header>

      {/* Active Seasonal Event Banner (clickable for details) */}
      <SeasonalEventBanner />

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

      <Suspense fallback={null}>
        <TradeModal />
        <VictoryModal />
        <RulesModal />
        <HotkeysModal />
      </Suspense>
    </div>
  );
};
