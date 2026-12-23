import React, { useMemo, useState } from 'react';
import {
  BotPersonality,
  HouseBuildLimit,
  HouseBuildMode,
  JailRentRule,
} from '@monopoly/shared';
import { QRCodeSVG } from 'qrcode.react';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  LogOut,
  Play,
  QrCode,
  Settings2,
  Trash2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AVATAR_OPTIONS, PLAYER_COLORS } from '../utils/boardLayout';
import { useGameStore } from '../store/useGameStore';
import { PlayerToken3D } from './Common/PlayerToken3D';

export const OnlineLobbyScreen: React.FC = () => {
  const {
    onlineLobby,
    myPlayerId,
    onlineError,
    leaveOnlineRoom,
    updateOnlineProfile,
    addOnlineBot,
    updateOnlineBot,
    removeOnlineSeat,
    updateOnlineSettings,
    startOnlineGame,
    openRulesModal,
  } = useGameStore();

  const [copied, setCopied] = useState(false);
  const [selectedLanIpIdx, setSelectedLanIpIdx] = useState(0);
  const [showQrOnMobile, setShowQrOnMobile] = useState(false);

  const isHost = Boolean(
    onlineLobby && myPlayerId && onlineLobby.hostPlayerId === myPlayerId
  );

  const inviteUrl = useMemo(() => {
    if (!onlineLobby || typeof window === 'undefined') return '';
    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    const portPart = window.location.port ? `:${window.location.port}` : '';
    if (isLocalhost && onlineLobby.lanIpv4List.length > 0) {
      const chosenIp =
        onlineLobby.lanIpv4List[selectedLanIpIdx] ?? onlineLobby.lanIpv4List[0];
      return `${window.location.protocol}//${chosenIp}${portPart}/?room=${onlineLobby.roomCode}`;
    }
    return `${window.location.origin}/?room=${onlineLobby.roomCode}`;
  }, [onlineLobby, selectedLanIpIdx]);

  if (!onlineLobby) return null;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API restricted over plain HTTP LAN
      const input = document.createElement('input');
      input.value = inviteUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-slate-100 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden backdrop-blur">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-sky-700 to-emerald-600 p-4 sm:p-6 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-slate-950/45 px-2.5 py-1 rounded-full mb-1.5">
              <Wifi className="w-3.5 h-3.5 text-emerald-300" />
              Онлайн-лобі кімнати
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold">
              Кімната{' '}
              <span className="font-mono bg-slate-950/45 px-2.5 py-0.5 rounded-lg text-amber-300">
                #{onlineLobby.roomCode}
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openRulesModal}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-950/50 hover:bg-slate-950/75 px-3 py-2 rounded-xl border border-white/20 transition"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              Правила
            </button>
            <button
              type="button"
              onClick={leaveOnlineRoom}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-rose-950/70 hover:bg-rose-900/80 text-rose-100 px-3 py-2 rounded-xl border border-rose-400/30 transition"
            >
              <LogOut className="w-4 h-4" />
              Вийти
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Invite Link + QR Code */}
          <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col items-center text-center space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Запросіть друзів за 3 секунди
            </div>

            <div className="bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 w-full">
              <div className="text-[11px] text-slate-400">Код для входу:</div>
              <div className="text-3xl font-black font-mono tracking-widest text-amber-400">
                {onlineLobby.roomCode}
              </div>
            </div>

            {/* Mobile toggle for QR, always visible on sm+ */}
            <button
              type="button"
              onClick={() => setShowQrOnMobile((v) => !v)}
              className="sm:hidden inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700"
            >
              <QrCode className="w-4 h-4" />
              {showQrOnMobile ? 'Сховати QR-код' : 'Показати QR-код'}
            </button>

            <div
              className={`${
                showQrOnMobile ? 'flex' : 'hidden sm:flex'
              } bg-white p-3 rounded-2xl shadow-lg items-center justify-center`}
            >
              <QRCodeSVG
                value={inviteUrl}
                size={168}
                level="M"
                includeMargin={false}
              />
            </div>

            {onlineLobby.lanIpv4List.length > 1 && (
              <div className="w-full text-left">
                <label className="text-[11px] text-slate-400 block mb-1">
                  Мережевий інтерфейс (Wi-Fi IP):
                </label>
                <select
                  value={selectedLanIpIdx}
                  onChange={(e) => setSelectedLanIpIdx(Number(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                >
                  {onlineLobby.lanIpv4List.map((ip, i) => (
                    <option key={ip} value={i}>
                      {ip}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="w-full space-y-2">
              <div className="text-[11px] text-slate-400 break-all bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-slate-800 font-mono">
                {inviteUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    Посилання скопійовано!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Скопіювати посилання на кімнату
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Connected Players + Settings */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Учасники кімнати ({onlineLobby.seats.length}/6)
                </h2>
                {isHost && (
                  <button
                    type="button"
                    disabled={onlineLobby.seats.length >= 6}
                    onClick={addOnlineBot}
                    className="inline-flex items-center gap-1 text-xs font-bold bg-indigo-950/90 hover:bg-indigo-900 text-indigo-200 disabled:opacity-40 px-3 py-1.5 rounded-lg border border-indigo-700/60 transition"
                  >
                    <Bot className="w-3.5 h-3.5" /> + Додати бота
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {onlineLobby.seats.map((seat) => {
                  const isMe = seat.playerId === myPlayerId;
                  const canEditBot = isHost && seat.isBot;

                  return (
                    <div
                      key={seat.playerId}
                      className={`rounded-xl p-2.5 border space-y-2 ${
                        isMe
                          ? 'bg-slate-800/90 border-sky-500/60'
                          : 'bg-slate-800/50 border-slate-700/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <PlayerToken3D
                          avatar={seat.avatar}
                          color={seat.color}
                          variant="pawn"
                          className="w-9 h-9 shrink-0"
                        />

                        {isMe || canEditBot ? (
                          <>
                            {/* Color Picker */}
                            <div className="flex items-center gap-1 shrink-0">
                              {PLAYER_COLORS.map((c) => {
                                const takenBy = onlineLobby.seats.find(
                                  (other) =>
                                    other.playerId !== seat.playerId &&
                                    other.color === c
                                );
                                return (
                                  <button
                                    key={c}
                                    type="button"
                                    disabled={Boolean(takenBy)}
                                    title={
                                      takenBy
                                        ? `Колір зайнято: ${takenBy.name}`
                                        : 'Обрати колір'
                                    }
                                    onClick={() =>
                                      isMe
                                        ? updateOnlineProfile({ color: c })
                                        : updateOnlineBot(seat.playerId, {
                                            color: c,
                                          })
                                    }
                                    className={`w-4 h-4 rounded-full border border-slate-950/60 transition-transform ${
                                      seat.color === c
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

                            {/* Avatar Picker */}
                            <select
                              value={seat.avatar}
                              onChange={(e) =>
                                isMe
                                  ? updateOnlineProfile({
                                      avatar: e.target.value,
                                    })
                                  : updateOnlineBot(seat.playerId, {
                                      avatar: e.target.value,
                                    })
                              }
                              className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs shrink-0"
                            >
                              {AVATAR_OPTIONS.map((a) => {
                                const takenBy = onlineLobby.seats.find(
                                  (other) =>
                                    other.playerId !== seat.playerId &&
                                    other.avatar === a.id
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

                            {/* Name Input */}
                            <input
                              type="text"
                              value={seat.name}
                              maxLength={18}
                              onChange={(e) =>
                                isMe
                                  ? updateOnlineProfile({ name: e.target.value })
                                  : updateOnlineBot(seat.playerId, {
                                      name: e.target.value,
                                    })
                              }
                              className="flex-1 min-w-[105px] bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-semibold focus:outline-none focus:border-sky-500"
                            />
                          </>
                        ) : (
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                              <span>{seat.name}</span>
                              {seat.isHost && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">
                                  <Crown className="w-3 h-3" /> Ведучий
                                </span>
                              )}
                              {seat.isBot && (
                                <span className="text-[10px] bg-indigo-950 text-indigo-300 px-1.5 py-0.5 rounded">
                                  🤖 Бот
                                </span>
                              )}
                              {!seat.isBot && !seat.isConnected && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] bg-rose-950 text-rose-300 px-1.5 py-0.5 rounded">
                                  <WifiOff className="w-3 h-3" /> Офлайн
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                        {isMe && (
                          <span className="text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                            Ви {seat.isHost ? '• Ведучий' : ''}
                          </span>
                        )}

                        {isHost && !seat.isHost && (
                          <button
                            type="button"
                            onClick={() => removeOnlineSeat(seat.playerId)}
                            className="p-1 text-slate-400 hover:text-rose-400 shrink-0 transition"
                            title="Видалити місце"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {canEditBot && (
                        <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 border-t border-slate-700/50">
                          <span className="text-xs text-slate-400">
                            Стиль гри бота:
                          </span>
                          <select
                            value={seat.botPersonality ?? 'balanced'}
                            onChange={(e) =>
                              updateOnlineBot(seat.playerId, {
                                botPersonality: e.target.value as BotPersonality,
                              })
                            }
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                          >
                            <option value="balanced">Збалансований</option>
                            <option value="aggressive">Агресивний</option>
                            <option value="cautious">Обережний</option>
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Room Settings */}
            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5 text-amber-400" />
                Правила кімнати {!isHost && '(змінює ведучий)'}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className="sm:col-span-2 flex items-center justify-between gap-2 bg-gradient-to-r from-amber-500/15 via-slate-900/80 to-sky-500/15 px-2.5 py-2 rounded-lg border border-amber-400/40">
                  <div>
                    <div className="font-extrabold text-amber-200">
                      ⚡ Режим «Швидка партія»
                    </div>
                    <div className="text-[10px] text-slate-300">
                      2–3 випадкові міста на старті + готель після 3 будинків
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={Boolean(onlineLobby.settings.fastMode)}
                    onChange={(e) =>
                      updateOnlineSettings({
                        fastMode: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-amber-400 shrink-0"
                  />
                </label>

                <label className="sm:col-span-2 flex items-center justify-between gap-2 bg-emerald-500/10 px-2.5 py-1.5 rounded-lg border border-emerald-400/35">
                  <span>🎯 Бліц-драфт (вибір 2 стартових міст)</span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={Boolean(onlineLobby.settings.starterDraft)}
                    onChange={(e) =>
                      updateOnlineSettings({
                        starterDraft: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-emerald-400 shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>🔨 Аукціони</span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={onlineLobby.settings.enableAuctions}
                    onChange={(e) =>
                      updateOnlineSettings({
                        enableAuctions: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>×2 рента монополії</span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={onlineLobby.settings.doubleRentOnMonopoly}
                    onChange={(e) =>
                      updateOnlineSettings({
                        doubleRentOnMonopoly: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>🎉 Джекпот Паркінгу</span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={onlineLobby.settings.freeParkingJackpot}
                    onChange={(e) =>
                      updateOnlineSettings({
                        freeParkingJackpot: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>🌦️ Події сезону</span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={Boolean(onlineLobby.settings.seasonalEvents)}
                    onChange={(e) =>
                      updateOnlineSettings({
                        seasonalEvents: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-amber-400"
                  />
                </label>

                <label className="sm:col-span-2 flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>🏦 Банківський кредит (+300 ₴ раз за партію)</span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={Boolean(onlineLobby.settings.enableBankLoan)}
                    onChange={(e) =>
                      updateOnlineSettings({
                        enableBankLoan: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-amber-400 shrink-0"
                  />
                </label>

                <label className="sm:col-span-2 flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>🤝 Ліміт обміну (1 пропозиція + 1 зустрічна за хід)</span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={Boolean(onlineLobby.settings.limitTradesPerTurn)}
                    onChange={(e) =>
                      updateOnlineSettings({
                        limitTradesPerTurn: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-amber-400 shrink-0"
                  />
                </label>

                <div className="sm:col-span-2 flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>🔒 Обмін/продаж закладених міст</span>
                  <select
                    disabled={!isHost}
                    value={
                      onlineLobby.settings.allowTradeMortgaged === false
                        ? 'forbid'
                        : 'allow'
                    }
                    onChange={(e) =>
                      updateOnlineSettings({
                        allowTradeMortgaged: e.target.value === 'allow',
                      })
                    }
                    className="bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-xs font-bold text-amber-300 disabled:opacity-70"
                  >
                    <option value="allow">Дозволено</option>
                    <option value="forbid">Заборонено</option>
                  </select>
                </div>

                <div className="flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>💰 Капітал</span>
                  <select
                    disabled={!isHost}
                    value={onlineLobby.settings.startingCash}
                    onChange={(e) =>
                      updateOnlineSettings({
                        startingCash: Number(e.target.value),
                      })
                    }
                    className="bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-xs font-bold text-amber-300 disabled:opacity-70"
                  >
                    <option value={1500}>1500 ₴</option>
                    <option value={2000}>2000 ₴</option>
                    <option value={1200}>1200 ₴</option>
                  </select>
                </div>

                <div className="flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>⏳ Ліміт партії</span>
                  <select
                    disabled={!isHost}
                    value={onlineLobby.settings.gameTimeLimitMinutes ?? 0}
                    onChange={(e) =>
                      updateOnlineSettings({
                        gameTimeLimitMinutes: Number(e.target.value),
                      })
                    }
                    className="bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-xs font-bold text-emerald-300 disabled:opacity-70"
                  >
                    <option value={0}>Без ліміту</option>
                    <option value={20}>20 хв</option>
                    <option value={30}>30 хв</option>
                    <option value={45}>45 хв</option>
                    <option value={60}>60 хв</option>
                  </select>
                </div>

                <div className="sm:col-span-2 flex items-center justify-between bg-slate-900/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                  <span>⏱️ Таймер ходу й аукціону</span>
                  <select
                    disabled={!isHost}
                    value={onlineLobby.settings.turnTimerSeconds ?? 0}
                    onChange={(e) =>
                      updateOnlineSettings({
                        turnTimerSeconds: Number(e.target.value),
                      })
                    }
                    className="bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-xs font-bold text-sky-300 disabled:opacity-70"
                  >
                    <option value={0}>Вимкнено</option>
                    <option value={45}>45 сек</option>
                    <option value={60}>60 сек</option>
                    <option value={90}>90 сек</option>
                  </select>
                </div>

                <div className="sm:col-span-2 bg-slate-900/80 px-2.5 py-2 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="font-semibold text-slate-300">
                    🏗️ Купівля будинків:
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        {
                          id: 'ANYWHERE',
                          label: 'На своєму ході будь-де',
                        },
                        {
                          id: 'ON_LANDING',
                          label: 'Тільки стоячи на полі',
                        },
                      ] as { id: HouseBuildMode; label: string }[]
                    ).map((opt) => {
                      const active =
                        (onlineLobby.settings.houseBuildMode ?? 'ANYWHERE') ===
                        opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            updateOnlineSettings({ houseBuildMode: opt.id })
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition disabled:cursor-default ${
                            active
                              ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                              : 'bg-slate-950/60 border-slate-800 text-slate-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2 bg-slate-900/80 px-2.5 py-2 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="font-semibold text-slate-300">
                    🏘️ Ліміт будівництва за хід:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'ONE_PER_CELL',
                          label: 'Не більше 1 на клітинку',
                        },
                        {
                          id: 'ONE_PER_TURN',
                          label: 'Лише 1 за весь хід',
                        },
                        {
                          id: 'UNLIMITED',
                          label: 'Без ліміту за хід',
                        },
                      ] as { id: HouseBuildLimit; label: string }[]
                    ).map((opt) => {
                      const active =
                        (onlineLobby.settings.houseBuildLimit ??
                          'ONE_PER_CELL') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            updateOnlineSettings({ houseBuildLimit: opt.id })
                          }
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold transition disabled:cursor-default ${
                            active
                              ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                              : 'bg-slate-950/60 border-slate-800 text-slate-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sm:col-span-2 bg-slate-900/80 px-2.5 py-2 rounded-lg border border-slate-800 space-y-1.5">
                  <div className="font-semibold text-slate-300">
                    ⛓️ Оренда у В’язниці:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {(
                      [
                        {
                          id: 'COLLECT',
                          label: 'Класичне (повна оренда)',
                        },
                        {
                          id: 'FREEZE',
                          label: 'Замороження оренди (0 ₴)',
                        },
                      ] as { id: JailRentRule; label: string }[]
                    ).map((opt) => {
                      const active =
                        (onlineLobby.settings.jailRentRule ?? 'COLLECT') ===
                        opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            updateOnlineSettings({ jailRentRule: opt.id })
                          }
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold transition disabled:cursor-default ${
                            active
                              ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                              : 'bg-slate-950/60 border-slate-800 text-slate-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {onlineError && (
              <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-800 px-3 py-2 rounded-lg">
                {onlineError}
              </div>
            )}

            {/* Start Button / Waiting Banner */}
            {isHost ? (
              <button
                type="button"
                disabled={onlineLobby.seats.length < 2}
                onClick={startOnlineGame}
                className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 text-slate-950 font-extrabold text-base py-3 px-6 rounded-xl shadow-lg transition"
              >
                <Play className="w-5 h-5 fill-current" />
                {onlineLobby.seats.length < 2
                  ? 'Очікуємо ще хоча б 1 гравця або додайте бота...'
                  : 'Розпочати онлайн-гру'}
              </button>
            ) : (
              <div className="text-center text-xs sm:text-sm font-semibold text-sky-300 bg-sky-950/40 border border-sky-800/50 py-3 rounded-xl animate-pulse">
                ⏳ Очікуємо, поки ведучий розпочне гру...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
