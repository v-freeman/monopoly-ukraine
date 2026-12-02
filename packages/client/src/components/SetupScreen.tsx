import React, { useState } from 'react';
import {
  BotPersonality,
  DEFAULT_GAME_SETTINGS,
  GameSettings,
  PlayerSetupInput,
} from '@monopoly/shared';
import {
  BookOpen,
  Bot,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { AVATAR_OPTIONS, PLAYER_COLORS } from '../utils/boardLayout';
import { useGameStore } from '../store/useGameStore';
import { PlayerToken3D } from './Common/PlayerToken3D';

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
  } = useGameStore();

  const [players, setPlayers] = useState<PlayerSetupInput[]>(INITIAL_PLAYERS);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_GAME_SETTINGS);
  const [importError, setImportError] = useState<string | null>(null);

  const addPlayer = (isBot: boolean) => {
    if (players.length >= 6) return;
    const idx = players.length;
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
        color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
        avatar: AVATAR_OPTIONS[idx % AVATAR_OPTIONS.length].id,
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
    setPlayers(players.map((p, i) => (i === index ? { ...p, ...patch } : p)));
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
              <span className="inline-block text-xs font-bold uppercase tracking-wider bg-slate-950/40 px-2.5 py-1 rounded-full mb-2">
                Українське видання • PWA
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
              <button
                type="button"
                onClick={openRulesModal}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold bg-slate-950/55 hover:bg-slate-950/80 text-white px-3.5 py-2 rounded-xl border border-white/25 backdrop-blur-sm shadow transition"
              >
                <BookOpen className="w-4 h-4 text-amber-300" />
                Правила гри
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Saved Game Banner */}
          {hasSavedGame && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-bold text-amber-300 text-sm">
                  Знайдено незавершену партію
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
                  className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-2.5 sm:p-3 flex flex-wrap sm:flex-nowrap items-center gap-2.5"
                >
                  {/* Live 3D Pawn Preview */}
                  <PlayerToken3D
                    avatar={p.avatar}
                    color={p.color}
                    variant="pawn"
                    className="w-10 h-10 shrink-0"
                  />

                  {/* Color dot */}
                  <div className="flex items-center gap-1.5">
                    {PLAYER_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updatePlayer(idx, { color: c })}
                        className={`w-5 h-5 rounded-full transition-transform ${
                          p.color === c
                            ? 'ring-2 ring-white scale-110'
                            : 'opacity-45 hover:opacity-80'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  {/* Avatar picker */}
                  <select
                    value={p.avatar}
                    onChange={(e) =>
                      updatePlayer(idx, { avatar: e.target.value })
                    }
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-sm"
                  >
                    {AVATAR_OPTIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.emoji} {a.label}
                      </option>
                    ))}
                  </select>

                  {/* Name */}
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

                  {/* Human / Bot toggle */}
                  <button
                    type="button"
                    onClick={() => updatePlayer(idx, { isBot: !p.isBot })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      p.isBot
                        ? 'bg-indigo-950/80 border-indigo-600/60 text-indigo-200'
                        : 'bg-emerald-950/70 border-emerald-600/50 text-emerald-200'
                    }`}
                  >
                    {p.isBot ? '🤖 Бот' : '👤 Людина'}
                  </button>

                  {p.isBot && (
                    <select
                      value={p.botPersonality ?? 'balanced'}
                      onChange={(e) =>
                        updatePlayer(idx, {
                          botPersonality: e.target.value as BotPersonality,
                        })
                      }
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200"
                    >
                      <option value="balanced">Збалансований</option>
                      <option value="aggressive">Агресивний</option>
                      <option value="cautious">Обережний</option>
                    </select>
                  )}

                  <button
                    type="button"
                    disabled={players.length <= 2}
                    onClick={() => removePlayer(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 disabled:opacity-25 transition"
                    title="Видалити"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
              Розпочати гру
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
