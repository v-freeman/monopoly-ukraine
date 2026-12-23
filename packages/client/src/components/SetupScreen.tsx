import React, { useEffect, useState } from 'react';
import {
  BotPersonality,
  DEFAULT_GAME_SETTINGS,
  GameSettings,
  HouseBuildLimit,
  HouseBuildMode,
  JailRentRule,
  PlayerSetupInput,
} from '@monopoly/shared';
import {
  BarChart3,
  BookOpen,
  Bot,
  Globe,
  LogIn,
  MonitorSmartphone,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { AVATAR_OPTIONS, PLAYER_COLORS } from '../utils/boardLayout';
import { useGameStore } from '../store/useGameStore';
import { PlayerToken3D } from './Common/PlayerToken3D';
import { StatsModal } from './Modals/StatsModal';

const INITIAL_PLAYERS: PlayerSetupInput[] = [
  {
    name: 'Гравець 1',
    color: PLAYER_COLORS[0],
    avatar: 'car',
    isBot: false,
  },
  {
    name: 'Бот Богдан',
    color: PLAYER_COLORS[1],
    avatar: 'plane',
    isBot: true,
    botPersonality: 'aggressive',
  },
  {
    name: 'Бот Софія',
    color: PLAYER_COLORS[2],
    avatar: 'crown',
    isBot: true,
    botPersonality: 'balanced',
  },
];

export const SetupScreen: React.FC = () => {
  const {
    hasSavedGame,
    resumeSavedGame,
    clearSavedGame,
    startNewGame,
    importGameJson,
    openRulesModal,
    savedOnlineRoomCode,
    isConnectingOnline,
    onlineError,
    clearOnlineError,
    createOnlineRoom,
    joinOnlineRoom,
    reconnectOnlineRoom,
    leaveOnlineRoom,
  } = useGameStore();

  const urlRoomParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('room') ?? ''
      : '';

  const [modeTab, setModeTab] = useState<'local' | 'online'>(
    urlRoomParam ? 'online' : 'local'
  );

  // Local setup state
  const [players, setPlayers] = useState<PlayerSetupInput[]>(INITIAL_PLAYERS);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_GAME_SETTINGS);
  const [importError, setImportError] = useState<string | null>(null);
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  // Online profile & join state
  const [myOnlineName, setMyOnlineName] = useState('Гравець');
  const [myOnlineColor, setMyOnlineColor] = useState(
    urlRoomParam ? PLAYER_COLORS[1] : PLAYER_COLORS[0]
  );
  const [myOnlineAvatar, setMyOnlineAvatar] = useState(
    urlRoomParam ? 'plane' : 'car'
  );
  const [joinCodeInput, setJoinCodeInput] = useState(urlRoomParam);

  useEffect(() => {
    if (urlRoomParam) {
      setModeTab('online');
      setJoinCodeInput(urlRoomParam);
    }
  }, [urlRoomParam]);

  const addPlayer = (isBot: boolean) => {
    if (players.length >= 6) return;
    const idx = players.length;
    const usedColors = new Set(players.map((p) => p.color));
    const usedAvatars = new Set(players.map((p) => p.avatar));
    const freeColor =
      PLAYER_COLORS.find((c) => !usedColors.has(c)) ??
      PLAYER_COLORS[idx % PLAYER_COLORS.length];
    const freeAvatar =
      AVATAR_OPTIONS.find((a) => !usedAvatars.has(a.id))?.id ??
      AVATAR_OPTIONS[idx % AVATAR_OPTIONS.length].id;
    const botNames = [
      'Бот Тарас',
      'Бот Леся',
      'Бот Остап',
      'Бот Соломія',
      'Бот Назар',
    ];
    setPlayers([
      ...players,
      {
        name: isBot ? botNames[idx % botNames.length] : `Гравець ${idx + 1}`,
        color: freeColor,
        avatar: freeAvatar,
        isBot,
        botPersonality: 'balanced',
      },
    ]);
  };

  const removePlayer = (index: number) => {
    if (players.length <= 2) return;
    setPlayers(players.filter((_, i) => i !== index));
  };

  const updatePlayer = (
    index: number,
    patch: Partial<PlayerSetupInput>
  ): void => {
    setPlayers((prev) => {
      const nextPatch = { ...patch };
      if (
        nextPatch.color &&
        prev.some((other, i) => i !== index && other.color === nextPatch.color)
      ) {
        delete nextPatch.color;
      }
      if (
        nextPatch.avatar &&
        prev.some((other, i) => i !== index && other.avatar === nextPatch.avatar)
      ) {
        delete nextPatch.avatar;
      }
      return prev.map((p, i) => (i === index ? { ...p, ...nextPatch } : p));
    });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importGameJson(String(reader.result ?? ''));
      if (!ok) {
        setImportError('Не вдалося прочитати JSON-файл збереження');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-slate-100 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-3xl bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden backdrop-blur">
        {/* Hero Banner */}
        <div className="bg-gradient-to-r from-sky-700 via-blue-700 to-amber-500 p-5 sm:p-7 text-white relative">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <span className="inline-flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-slate-950/40 px-2.5 py-1 rounded-full mb-2">
                <span>Українське видання • Онлайн + PWA • v1.8.1</span>
                <a
                  href="https://github.com/v-freeman/monopoly-ukraine"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Відкрити репозиторій гри на GitHub"
                  className="text-amber-200 hover:text-white underline decoration-amber-300/60 hover:decoration-white underline-offset-2 normal-case tracking-normal font-extrabold transition"
                >
                  • by v-freeman
                </a>
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Монополія: Міста України
              </h1>
              <p className="text-sm text-sky-100 mt-1">
                Купуйте міста від Ужгорода до Києва, торгуйтеся на аукціонах і будуйте готелі
              </p>
            </div>
            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
              <div className="text-4xl sm:text-5xl select-none">🇺🇦🎲</div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsStatsOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold bg-slate-950/55 hover:bg-slate-950/80 text-white px-3 py-2 rounded-xl border border-white/25 backdrop-blur-sm shadow transition"
                >
                  <BarChart3 className="w-4 h-4 text-emerald-300" />
                  Статистика
                </button>
                <button
                  type="button"
                  onClick={openRulesModal}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold bg-slate-950/55 hover:bg-slate-950/80 text-white px-3 py-2 rounded-xl border border-white/25 backdrop-blur-sm shadow transition"
                >
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  Правила
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 bg-slate-950/80 p-1.5 gap-1.5 border-b border-slate-800">
          <button
            type="button"
            onClick={() => {
              setModeTab('local');
              clearOnlineError();
            }}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              modeTab === 'local'
                ? 'bg-slate-800 text-white shadow border border-slate-700'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MonitorSmartphone className="w-4 h-4 text-emerald-400" />
            На одному пристрої
          </button>

          <button
            type="button"
            onClick={() => {
              setModeTab('online');
              clearOnlineError();
            }}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              modeTab === 'online'
                ? 'bg-sky-950/90 text-sky-200 shadow border border-sky-700/60'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-4 h-4 text-sky-400" />
            Онлайн по кімнатах
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Active Online Reconnect Banner */}
          {savedOnlineRoomCode && (
            <div className="bg-sky-500/10 border border-sky-500/35 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sky-300 text-sm">
                  Активна онлайн-кімната #{savedOnlineRoomCode}
                </div>
                <div className="text-xs text-slate-300">
                  Ви можете миттєво повернутися до своєї онлайн-партії.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isConnectingOnline}
                  onClick={() => reconnectOnlineRoom(savedOnlineRoomCode)}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2 rounded-lg transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  Повернутися
                </button>
                <button
                  type="button"
                  onClick={leaveOnlineRoom}
                  title="Забути кімнату"
                  className="p-2 text-slate-400 hover:text-rose-400 bg-slate-800 rounded-lg transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {modeTab === 'local' ? (
            <>
              {/* Saved Local Game Banner */}
              {hasSavedGame && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-amber-300 text-sm">
                      Знайдено незавершену локальну партію
                    </div>
                    <div className="text-xs text-slate-300">
                      Ви можете продовжити гру з того місця, де зупинилися.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={resumeSavedGame}
                      className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm px-4 py-2 rounded-lg transition"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Продовжити
                    </button>
                    <button
                      onClick={clearSavedGame}
                      title="Видалити збереження"
                      className="p-2 text-slate-400 hover:text-rose-400 bg-slate-800 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Players Setup */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
                    <User className="w-4 h-4 text-sky-400" />
                    Склад гравців ({players.length}/6)
                  </h2>
                  <div className="flex gap-2">
                    <button
                      disabled={players.length >= 6}
                      onClick={() => addPlayer(false)}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-3 py-1.5 rounded-lg border border-slate-700 transition"
                    >
                      <Plus className="w-3.5 h-3.5" /> Гравець
                    </button>
                    <button
                      disabled={players.length >= 6}
                      onClick={() => addPlayer(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-sky-900/60 hover:bg-sky-800/70 text-sky-200 disabled:opacity-40 px-3 py-1.5 rounded-lg border border-sky-700/50 transition"
                    >
                      <Bot className="w-3.5 h-3.5" /> + Бот
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {players.map((p, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-2.5 sm:p-3 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <PlayerToken3D
                          avatar={p.avatar}
                          color={p.color}
                          variant="pawn"
                          className="w-10 h-10 shrink-0"
                        />

                        <div className="flex items-center gap-1.5 shrink-0">
                          {PLAYER_COLORS.map((c) => {
                            const takenBy = players.find(
                              (other, i) => i !== idx && other.color === c
                            );
                            return (
                              <button
                                key={c}
                                type="button"
                                disabled={Boolean(takenBy)}
                                onClick={() => updatePlayer(idx, { color: c })}
                                title={
                                  takenBy
                                    ? `Колір зайнято: ${takenBy.name}`
                                    : 'Обрати колір'
                                }
                                className={`w-5 h-5 rounded-full border border-slate-950/60 transition-transform ${
                                  p.color === c
                                    ? 'ring-2 ring-amber-300 scale-110'
                                    : takenBy
                                      ? 'opacity-15 cursor-not-allowed'
                                      : 'opacity-65 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: c }}
                              />
                            );
                          })}
                        </div>

                        <select
                          value={p.avatar}
                          onChange={(e) =>
                            updatePlayer(idx, { avatar: e.target.value })
                          }
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-sm shrink-0"
                        >
                          {AVATAR_OPTIONS.map((a) => {
                            const takenBy = players.find(
                              (other, i) => i !== idx && other.avatar === a.id
                            );
                            return (
                              <option
                                key={a.id}
                                value={a.id}
                                disabled={Boolean(takenBy)}
                              >
                                {a.emoji} {a.label}
                                {takenBy ? ' (зайнято)' : ''}
                              </option>
                            );
                          })}
                        </select>

                        <input
                          type="text"
                          value={p.name}
                          maxLength={18}
                          onChange={(e) =>
                            updatePlayer(idx, { name: e.target.value })
                          }
                          className="flex-1 min-w-[120px] bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:border-sky-500"
                          placeholder="Ім'я гравця"
                        />

                        <button
                          type="button"
                          onClick={() => updatePlayer(idx, { isBot: !p.isBot })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition ${
                            p.isBot
                              ? 'bg-indigo-950/80 border-indigo-600/60 text-indigo-200'
                              : 'bg-emerald-950/70 border-emerald-600/50 text-emerald-200'
                          }`}
                        >
                          {p.isBot ? '🤖 Бот' : '👤 Людина'}
                        </button>

                        <button
                          type="button"
                          disabled={players.length <= 2}
                          onClick={() => removePlayer(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 disabled:opacity-25 shrink-0 transition"
                          title="Видалити"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {p.isBot && (
                        <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 border-t border-slate-700/50">
                          <span className="text-xs text-slate-400">
                            Стиль гри бота:
                          </span>
                          <select
                            value={p.botPersonality ?? 'balanced'}
                            onChange={(e) =>
                              updatePlayer(idx, {
                                botPersonality: e.target.value as BotPersonality,
                              })
                            }
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                          >
                            <option value="balanced">Збалансований</option>
                            <option value="aggressive">Агресивний</option>
                            <option value="cautious">Обережний</option>
                          </select>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Rules Settings */}
              <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-amber-400" />
                    Правила партії
                  </h2>
                  <button
                    type="button"
                    onClick={openRulesModal}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200 transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Як грати?
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <label className="sm:col-span-2 flex items-center justify-between gap-3 bg-gradient-to-r from-amber-500/15 via-slate-900/80 to-sky-500/15 px-3 py-2.5 rounded-lg border border-amber-400/40 cursor-pointer">
                    <div>
                      <div className="font-extrabold text-amber-200">
                        ⚡ Режим «Швидка партія» (15–20 хв)
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Роздача 2–3 випадкових міст кожному на старті та готель після 3 будинків
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.fastMode)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          fastMode: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-amber-400 shrink-0"
                    />
                  </label>

                  <label className="sm:col-span-2 flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-500/10 via-slate-900/80 to-sky-500/10 px-3 py-2 rounded-lg border border-emerald-400/35 cursor-pointer">
                    <div>
                      <div className="font-bold text-emerald-200">
                        🎯 Бліц-драфт на старті
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Кожен гравець по черзі самостійно обирає 2 стартові міста перед першим кидком
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.starterDraft)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          starterDraft: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-emerald-400 shrink-0"
                    />
                  </label>

                  <label className="flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <span>🔨 Аукціони при відмові від покупки</span>
                    <input
                      type="checkbox"
                      checked={settings.enableAuctions}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          enableAuctions: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-amber-400"
                    />
                  </label>

                  <label className="flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <span>×2 рента на незабудованій монополії</span>
                    <input
                      type="checkbox"
                      checked={settings.doubleRentOnMonopoly}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          doubleRentOnMonopoly: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-amber-400"
                    />
                  </label>

                  <label className="flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <span>🎉 Джекпот податків на Паркінгу</span>
                    <input
                      type="checkbox"
                      checked={settings.freeParkingJackpot}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          freeParkingJackpot: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-amber-400"
                    />
                  </label>

                  <label className="flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <span>🌦️ Події сезону (кожні 8 ходів)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.seasonalEvents)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          seasonalEvents: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-amber-400"
                    />
                  </label>

                  <label className="sm:col-span-2 flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <span>
                      🏦 Банківський кредит (1× екстрені +300 ₴, погашення 5×75 ₴ на СТАРТі)
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.enableBankLoan)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          enableBankLoan: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-amber-400 shrink-0"
                    />
                  </label>

                  <label className="sm:col-span-2 flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <span>
                      🤝 Ліміт обміну (1 пропозиція + 1 зустрічна за хід)
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.limitTradesPerTurn)}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          limitTradesPerTurn: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-amber-400 shrink-0"
                    />
                  </label>

                  <div className="sm:col-span-2 flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800">
                    <span>🔒 Обмін/продаж закладених міст</span>
                    <select
                      value={
                        settings.allowTradeMortgaged === false
                          ? 'forbid'
                          : 'allow'
                      }
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          allowTradeMortgaged: e.target.value === 'allow',
                        })
                      }
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-xs font-bold text-amber-300"
                    >
                      <option value="allow">Дозволено</option>
                      <option value="forbid">Заборонено</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800">
                    <span>💰 Стартовий капітал</span>
                    <select
                      value={settings.startingCash}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          startingCash: Number(e.target.value),
                        })
                      }
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-xs font-bold text-amber-300"
                    >
                      <option value={1500}>1500 ₴ (Класика)</option>
                      <option value={2000}>2000 ₴ (Швидкий старт)</option>
                      <option value={1200}>1200 ₴ (Хардкор)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800">
                    <span>⏳ Ліміт часу партії</span>
                    <select
                      value={settings.gameTimeLimitMinutes ?? 0}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          gameTimeLimitMinutes: Number(e.target.value),
                        })
                      }
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-xs font-bold text-emerald-300"
                    >
                      <option value={0}>Без ліміту</option>
                      <option value={20}>20 хв (Бліц)</option>
                      <option value={30}>30 хв</option>
                      <option value={45}>45 хв</option>
                      <option value={60}>60 хв</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 flex items-center justify-between bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800">
                    <span>⏱️ Таймер ходу та аукціону</span>
                    <select
                      value={settings.turnTimerSeconds ?? 0}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          turnTimerSeconds: Number(e.target.value),
                        })
                      }
                      className="bg-slate-800 border border-slate-700 rounded px-2 py-0.5 text-xs font-bold text-sky-300"
                    >
                      <option value={0}>Вимкнено (без ліміту)</option>
                      <option value={45}>45 сек (динамічно)</option>
                      <option value={60}>60 сек (стандарт)</option>
                      <option value={90}>90 сек (спокійно)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 bg-slate-900/70 px-3 py-2.5 rounded-lg border border-slate-800 space-y-2">
                    <div className="text-xs sm:text-sm font-semibold text-slate-200">
                      🏗️ Купівля будинків (за наявності монополії):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: 'ANYWHERE',
                            label: 'На своєму ході будь-де',
                            sub: 'Класична рівномірна забудова',
                          },
                          {
                            id: 'ON_LANDING',
                            label: 'Тільки стоячи на полі',
                            sub: 'Коли фішка стала на це місто',
                          },
                        ] as { id: HouseBuildMode; label: string; sub: string }[]
                      ).map((opt) => {
                        const active =
                          (settings.houseBuildMode ?? 'ANYWHERE') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSettings({
                                ...settings,
                                houseBuildMode: opt.id,
                              })
                            }
                            className={`text-left px-3 py-2 rounded-lg border transition ${
                              active
                                ? 'bg-amber-400/15 border-amber-400 text-amber-200 shadow-sm'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <div className="text-xs font-extrabold">
                              {opt.label}
                            </div>
                            <div className="text-[10px] opacity-80">
                              {opt.sub}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:col-span-2 bg-slate-900/70 px-3 py-2.5 rounded-lg border border-slate-800 space-y-2">
                    <div className="text-xs sm:text-sm font-semibold text-slate-200">
                      🏘️ Ліміт будівництва будинків за хід:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {(
                        [
                          {
                            id: 'ONE_PER_CELL',
                            label: 'Не більше 1 на клітинку',
                            sub: 'По +1 на місто за хід',
                          },
                          {
                            id: 'ONE_PER_TURN',
                            label: 'Лише 1 за весь хід',
                            sub: '1 будинок на все поле',
                          },
                          {
                            id: 'UNLIMITED',
                            label: 'Без ліміту за хід',
                            sub: 'Скільки вистачить коштів',
                          },
                        ] as { id: HouseBuildLimit; label: string; sub: string }[]
                      ).map((opt) => {
                        const active =
                          (settings.houseBuildLimit ?? 'ONE_PER_CELL') ===
                          opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSettings({
                                ...settings,
                                houseBuildLimit: opt.id,
                              })
                            }
                            className={`text-left px-3 py-2 rounded-lg border transition ${
                              active
                                ? 'bg-amber-400/15 border-amber-400 text-amber-200 shadow-sm'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <div className="text-xs font-extrabold">
                              {opt.label}
                            </div>
                            <div className="text-[10px] opacity-80">
                              {opt.sub}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:col-span-2 bg-slate-900/70 px-3 py-2.5 rounded-lg border border-slate-800 space-y-2">
                    <div className="text-xs sm:text-sm font-semibold text-slate-200">
                      ⛓️ Оренда, коли власник у В’язниці:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: 'COLLECT',
                            label: 'Класичне правило',
                            sub: 'Повна оренда сплачується як завжди',
                          },
                          {
                            id: 'FREEZE',
                            label: 'Замороження оренди',
                            sub: 'Поки власник у в’язниці — оренда 0 ₴',
                          },
                        ] as { id: JailRentRule; label: string; sub: string }[]
                      ).map((opt) => {
                        const active =
                          (settings.jailRentRule ?? 'COLLECT') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSettings({
                                ...settings,
                                jailRentRule: opt.id,
                              })
                            }
                            className={`text-left px-3 py-2 rounded-lg border transition ${
                              active
                                ? 'bg-amber-400/15 border-amber-400 text-amber-200 shadow-sm'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <div className="text-xs font-extrabold">
                              {opt.label}
                            </div>
                            <div className="text-[10px] opacity-80">
                              {opt.sub}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {importError && (
                <div className="text-xs text-rose-400 bg-rose-950/40 border border-rose-800 px-3 py-2 rounded-lg">
                  {importError}
                </div>
              )}

              {/* Start & Import Footer */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center justify-center gap-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 px-4 py-2.5 rounded-xl border border-slate-700 cursor-pointer transition">
                  <Upload className="w-4 h-4" />
                  Імпортувати партію з JSON
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => startNewGame(players, settings)}
                  className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-base px-8 py-3 rounded-xl shadow-lg shadow-emerald-900/40 transition"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Розпочати локальну гру
                </button>
              </div>
            </>
          ) : (
            /* ONLINE MULTIPLAYER TAB */
            <div className="space-y-5">
              {/* My Online Profile Card */}
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 space-y-3">
                <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <User className="w-4 h-4 text-sky-400" />
                  Ваш профіль в онлайн-кімнаті
                </h2>

                <div className="flex flex-wrap items-center gap-3">
                  <PlayerToken3D
                    avatar={myOnlineAvatar}
                    color={myOnlineColor}
                    variant="pawn"
                    className="w-12 h-12 shrink-0"
                  />

                  <div className="flex items-center gap-1.5">
                    {PLAYER_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setMyOnlineColor(c)}
                        className={`w-5 h-5 rounded-full border border-slate-950/60 transition-transform ${
                          myOnlineColor === c
                            ? 'ring-2 ring-amber-300 scale-110'
                            : 'opacity-55 hover:opacity-90'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  <select
                    value={myOnlineAvatar}
                    onChange={(e) => setMyOnlineAvatar(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-sm"
                  >
                    {AVATAR_OPTIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.emoji} {a.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={myOnlineName}
                    maxLength={18}
                    onChange={(e) => setMyOnlineName(e.target.value)}
                    placeholder="Ваше ім'я"
                    className="flex-1 min-w-[140px] bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {onlineError && (
                <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800 px-3.5 py-2.5 rounded-xl">
                  {onlineError}
                </div>
              )}

              {/* Create vs Join Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Create Room */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      Створити нову кімнату
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Отримайте 4-значний код та QR-код, щоб друзі приєдналися зі своїх смартфонів або ноутбуків.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isConnectingOnline}
                    onClick={() =>
                      createOnlineRoom({
                        name: myOnlineName,
                        color: myOnlineColor,
                        avatar: myOnlineAvatar,
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 disabled:opacity-45 text-white font-extrabold text-sm py-3 px-4 rounded-xl shadow-lg transition"
                  >
                    <Plus className="w-4 h-4" />
                    {isConnectingOnline
                      ? 'Підключення...'
                      : 'Створити кімнату'}
                  </button>
                </div>

                {/* Join Room */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <LogIn className="w-4 h-4 text-emerald-400" />
                      Увійти за кодом кімнати
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Введіть 4-значний код, який показаний на екрані у ведучого кімнати.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value)}
                      placeholder="Код (напр. 4821)"
                      className="w-36 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-center font-mono text-base font-extrabold tracking-widest text-amber-300 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      disabled={isConnectingOnline || !joinCodeInput.trim()}
                      onClick={() =>
                        joinOnlineRoom(joinCodeInput, {
                          name: myOnlineName,
                          color: myOnlineColor,
                          avatar: myOnlineAvatar,
                        })
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-extrabold text-sm py-2.5 px-4 rounded-xl shadow transition"
                    >
                      Увійти →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <StatsModal isOpen={isStatsOpen} onClose={() => setIsStatsOpen(false)} />
    </div>
  );
};
