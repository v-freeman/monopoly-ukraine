import React from 'react';
import {
  COLOR_GROUP_META,
  getCellConfig,
  getPlayerNetWorth,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import {
  Award,
  BarChart3,
  Camera,
  Gavel,
  Handshake,
  Play,
  RotateCcw,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { ConfettiBurst } from '../Common/ConfettiBurst';

export const VictoryModal: React.FC = () => {
  const { game, clearSavedGame, startNewGame } = useGameStore();

  if (!game || game.phase !== 'GAME_OVER') return null;

  const winner = game.players.find((p) => p.id === game.winnerId);
  if (!winner) return null;

  const winnerNetWorth = getPlayerNetWorth(game, UKRAINE_BOARD, winner.id);
  const stats = game.stats;
  const history = stats?.netWorthHistory ?? [];

  // Rank players: winner first, then active by net worth, then bankrupt by latest bankruptcy turn
  const rankedPlayers = [...game.players].sort((a, b) => {
    if (a.id === winner.id) return -1;
    if (b.id === winner.id) return 1;
    if (!a.isBankrupt && b.isBankrupt) return -1;
    if (a.isBankrupt && !b.isBankrupt) return 1;
    if (!a.isBankrupt && !b.isBankrupt) {
      return (
        getPlayerNetWorth(game, UKRAINE_BOARD, b.id) -
        getPlayerNetWorth(game, UKRAINE_BOARD, a.id)
      );
    }
    const turnA = stats?.bankruptcyTurnByPlayer?.[a.id] ?? 0;
    const turnB = stats?.bankruptcyTurnByPlayer?.[b.id] ?? 0;
    return turnB - turnA;
  });

  // Nominations / Match Records
  const biggestRent = stats?.biggestRent ?? null;
  const biggestRentPayer = biggestRent
    ? game.players.find((p) => p.id === biggestRent.payerId)
    : null;
  const biggestRentOwner = biggestRent
    ? game.players.find((p) => p.id === biggestRent.ownerId)
    : null;
  const biggestRentCell = biggestRent
    ? getCellConfig(UKRAINE_BOARD, biggestRent.cellId)
    : null;

  let topCellEntry: { cellId: number; total: number } | null = null;
  if (stats?.rentEarnedByCell) {
    for (const [cidStr, total] of Object.entries(stats.rentEarnedByCell)) {
      if (total > (topCellEntry?.total ?? 0)) {
        topCellEntry = { cellId: Number(cidStr), total };
      }
    }
  }
  const topCell = topCellEntry
    ? getCellConfig(UKRAINE_BOARD, topCellEntry.cellId)
    : null;

  let topAuctioneer: { playerId: string; count: number } | null = null;
  if (stats?.auctionsWonByPlayer) {
    for (const [pid, count] of Object.entries(stats.auctionsWonByPlayer)) {
      if (count > (topAuctioneer?.count ?? 0)) {
        topAuctioneer = { playerId: pid, count };
      }
    }
  }
  const topAuctioneerPlayer = topAuctioneer
    ? game.players.find((p) => p.id === topAuctioneer!.playerId)
    : null;

  let topTrader: { playerId: string; count: number } | null = null;
  if (stats?.tradesCompletedByPlayer) {
    for (const [pid, count] of Object.entries(stats.tradesCompletedByPlayer)) {
      if (count > (topTrader?.count ?? 0)) {
        topTrader = { playerId: pid, count };
      }
    }
  }
  const topTraderPlayer = topTrader
    ? game.players.find((p) => p.id === topTrader!.playerId)
    : null;

  // Build SVG chart geometry
  const chartW = 520;
  const chartH = 165;
  const padL = 42;
  const padR = 14;
  const padT = 14;
  const padB = 24;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const maxVal = Math.max(
    1500,
    ...history.flatMap((snap) => Object.values(snap.values))
  );
  const yCeiling = Math.ceil(maxVal / 500) * 500;

  const getX = (idx: number) =>
    history.length <= 1
      ? padL
      : padL + (idx / (history.length - 1)) * innerW;
  const getY = (val: number) =>
    padT + innerH - Math.min(1, Math.max(0, val / yCeiling)) * innerH;

  const handleRematch = () => {
    const rematchPlayers = game.players.map((p) => ({
      name: p.name,
      color: p.color,
      avatar: p.avatar,
      isBot: p.isBot,
      botPersonality: p.botPersonality,
    }));
    startNewGame(rematchPlayers, game.settings);
  };

  const handleSavePng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 924, 504);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('🇺🇦 МОНОПОЛІЯ: МІСТА УКРАЇНИ — ПІДСУМОК ПАРТІЇ', 48, 66);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px sans-serif';
    ctx.fillText(`🏆 Переможець: ${winner.name}`, 48, 126);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(
      `Капітал: ${winnerNetWorth} ₴  •  Ходів у партії: ${game.turnNumber}`,
      48,
      166
    );

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(48, 195, 864, 255);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 195, 864, 255);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ТАБЛИЦЯ МІСЦЬ', 72, 228);

    rankedPlayers.slice(0, 6).forEach((p, idx) => {
      const y = 266 + idx * 32;
      const nw = getPlayerNetWorth(game, UKRAINE_BOARD, p.id);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(82, y - 6, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = idx === 0 ? '#fde047' : '#f1f5f9';
      ctx.font = idx === 0 ? 'bold 20px sans-serif' : '600 18px sans-serif';
      ctx.fillText(`${idx + 1}. ${p.name}`, 104, y);

      ctx.fillStyle = p.isBankrupt ? '#fb7185' : '#34d399';
      ctx.font = 'bold 18px sans-serif';
      const statusText = p.isBankrupt ? 'Банкрут' : `${nw} ₴`;
      ctx.fillText(statusText, 760, y);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('monopoly.bmva.pp.ua • github.com/v-freeman/monopoly-ukraine', 48, 492);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `monopoly-result-turn-${game.turnNumber}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <ConfettiBurst />
      <div className="w-full max-w-2xl max-h-[92vh] bg-slate-900 border-2 border-amber-400/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Winner Header */}
        <div className="bg-gradient-to-r from-amber-500/20 via-slate-900 to-sky-500/20 border-b border-slate-800 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <div className="w-14 h-14 rounded-full bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center shadow-lg">
                <Trophy className="w-7 h-7 text-amber-400" />
              </div>
              <PlayerToken3D
                avatar={winner.avatar}
                color={winner.color}
                variant="pawn"
                className="w-10 h-10 absolute -bottom-1.5 -right-2"
              />
            </div>
            <div className="text-center sm:text-left">
              <div className="text-[11px] uppercase font-extrabold tracking-wider text-amber-400">
                Партію завершено за {game.turnNumber} ходів
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                {winner.name} — Монополіст України!
              </h2>
              <div className="text-xs text-slate-300 mt-0.5">
                Підсумковий капітал імперії:{' '}
                <strong className="text-emerald-400 text-sm">
                  {winnerNetWorth} ₴
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable Analytics Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* 1. Net Worth History Chart */}
          {history.length >= 2 && (
            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  Динаміка капіталу гравців по ходах
                </span>
                <span className="text-[10px] text-slate-400">
                  Макс: {yCeiling} ₴
                </span>
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-36 sm:h-44 overflow-visible"
              >
                {/* Horizontal gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padT + innerH * (1 - ratio);
                  const labelVal = Math.round(yCeiling * ratio);
                  return (
                    <g key={ratio}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={chartW - padR}
                        y2={y}
                        stroke="rgba(148,163,184,0.16)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fontSize="9"
                        fill="#94a3b8"
                      >
                        {labelVal}
                      </text>
                    </g>
                  );
                })}

                {/* Player lines */}
                {game.players.map((p) => {
                  const pts = history
                    .map((snap, idx) => `${getX(idx)},${getY(snap.values[p.id] ?? 0)}`)
                    .join(' ');
                  return (
                    <polyline
                      key={p.id}
                      fill="none"
                      stroke={p.color}
                      strokeWidth={p.id === winner.id ? 3 : 2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={p.id === winner.id ? 1 : 0.8}
                      points={pts}
                    />
                  );
                })}

                {/* X-axis labels */}
                <text
                  x={padL}
                  y={chartH - 5}
                  fontSize="9"
                  fill="#94a3b8"
                >
                  Старт
                </text>
                <text
                  x={chartW - padR}
                  y={chartH - 5}
                  textAnchor="end"
                  fontSize="9"
                  fill="#94a3b8"
                >
                  Хід {history[history.length - 1]?.turn ?? game.turnNumber}
                </text>
              </svg>

              {/* Legend */}
              <div className="flex flex-wrap gap-2 pt-1">
                {rankedPlayers.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 2. Ranked Standings Table */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-sky-400" />
              Підсумкова таблиця місць
            </div>
            <div className="space-y-1.5">
              {rankedPlayers.map((p, idx) => {
                const medal =
                  idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                const nw = getPlayerNetWorth(game, UKRAINE_BOARD, p.id);
                const ownedCount = Object.values(game.properties).filter(
                  (pr) => pr.ownerId === p.id
                ).length;
                const auctionsWon = stats?.auctionsWonByPlayer?.[p.id] ?? 0;
                const tradesCount = stats?.tradesCompletedByPlayer?.[p.id] ?? 0;
                const bankruptTurn = stats?.bankruptcyTurnByPlayer?.[p.id];

                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                      idx === 0
                        ? 'bg-amber-400/10 border-amber-400/50'
                        : 'bg-slate-900/80 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-extrabold w-6 text-center shrink-0">
                        {medal}
                      </span>
                      <PlayerToken3D
                        avatar={p.avatar}
                        color={p.color}
                        variant="pawn"
                        className="w-7 h-7 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] text-slate-400 flex flex-wrap gap-2">
                          <span>Міст: {ownedCount}</span>
                          {auctionsWon > 0 && <span>🔨 {auctionsWon}</span>}
                          {tradesCount > 0 && <span>🤝 {tradesCount}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {p.isBankrupt ? (
                        <span className="text-[11px] font-bold text-rose-400">
                          Банкрут{bankruptTurn ? ` (хід ${bankruptTurn})` : ''}
                        </span>
                      ) : (
                        <div className="font-extrabold text-emerald-400">
                          {nw} ₴
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Match Nominations / Records */}
          {(biggestRent || topCell || topAuctioneerPlayer || topTraderPlayer) && (
            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                Номінації та рекорди партії
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {biggestRent && biggestRentCell && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                    <div className="text-[10px] font-bold uppercase text-rose-300">
                      💸 Найдорожча оренда
                    </div>
                    <div className="font-extrabold text-white mt-0.5">
                      {biggestRent.amount} ₴ — «{biggestRentCell.name}»
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {biggestRentPayer?.name} → {biggestRentOwner?.name}
                    </div>
                  </div>
                )}

                {topCell && topCellEntry && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                    <div className="text-[10px] font-bold uppercase text-emerald-300">
                      🏙️ Найприбутковіше місто
                    </div>
                    <div className="font-extrabold text-white mt-0.5 flex items-center gap-1.5">
                      {topCell.group && (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor:
                              COLOR_GROUP_META[topCell.group].hex,
                          }}
                        />
                      )}
                      <span>{topCell.name}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Принесло загалом {topCellEntry.total} ₴ оренди
                    </div>
                  </div>
                )}

                {topAuctioneerPlayer && topAuctioneer && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                    <div className="text-[10px] font-bold uppercase text-amber-300 flex items-center gap-1">
                      <Gavel className="w-3 h-3" /> Король аукціонів
                    </div>
                    <div className="font-extrabold text-white mt-0.5">
                      {topAuctioneerPlayer.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Виграно аукціонів: {topAuctioneer.count}
                    </div>
                  </div>
                )}

                {topTraderPlayer && topTrader && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                    <div className="text-[10px] font-bold uppercase text-sky-300 flex items-center gap-1">
                      <Handshake className="w-3 h-3" /> Майстер переговорів
                    </div>
                    <div className="font-extrabold text-white mt-0.5">
                      {topTraderPlayer.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Успішних обмінів: {topTrader.count}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-slate-950 border-t border-slate-800 shrink-0 flex flex-wrap gap-2">
          {game.mode === 'LOCAL' && (
            <button
              type="button"
              onClick={handleRematch}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold py-2.5 px-4 rounded-xl shadow-lg transition"
            >
              <Play className="w-4 h-4 fill-current" />
              Реванш
            </button>
          )}
          <button
            type="button"
            onClick={handleSavePng}
            className="inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold py-2.5 px-4 rounded-xl transition"
            title="Зберегти підсумкову картку як PNG"
          >
            <Camera className="w-4 h-4" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={clearSavedGame}
            className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-extrabold py-2.5 px-4 rounded-xl shadow-lg transition"
          >
            <RotateCcw className="w-4 h-4" />
            В головне меню
          </button>
        </div>
      </div>
    </div>
  );
};
