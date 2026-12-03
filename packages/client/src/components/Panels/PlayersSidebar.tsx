import React, { useState } from 'react';
import {
  COLOR_GROUP_META,
  getPlayerNetWorth,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { Bot, Handshake, ScrollText, Users, WifiOff } from 'lucide-react';
import { canControlPlayer, useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';

export const PlayersSidebar: React.FC = () => {
  const {
    game,
    myPlayerId,
    onlineLobby,
    selectCell,
    openTradeModal,
    toggleHostBotTakeover,
  } = useGameStore();
  const [activeTab, setActiveTab] = useState<'players' | 'logs'>('players');

  if (!game) return null;

  const currentPlayer = game.players[game.turnIndex];
  const canInitiateTrade =
    canControlPlayer(game, myPlayerId, currentPlayer) &&
    (game.phase === 'MANAGEMENT' || game.phase === 'DEBT_RESOLUTION');
  const isAmHost =
    game.mode === 'ONLINE' &&
    Boolean(myPlayerId && onlineLobby?.hostPlayerId === myPlayerId);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl flex flex-col h-full max-h-[88vh] overflow-hidden">
      {/* Tabs Header */}
      <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/60 p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('players')}
          className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'players'
              ? 'bg-slate-800 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-sky-400" />
          Гравці та Майно
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'logs'
              ? 'bg-slate-800 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ScrollText className="w-3.5 h-3.5 text-amber-400" />
          Журнал ({game.logs.length})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'players' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {game.players.map((player, idx) => {
            const isTurn = idx === game.turnIndex && !player.isBankrupt;
            const ownedCells = UKRAINE_BOARD.cells.filter(
              (c) => game.properties[c.id]?.ownerId === player.id
            );
            const netWorth = getPlayerNetWorth(game, UKRAINE_BOARD, player.id);

            return (
              <div
                key={player.id}
                className={`rounded-xl p-3 border transition ${
                  player.isBankrupt
                    ? 'bg-slate-950/40 border-slate-800/50 opacity-45'
                    : isTurn
                      ? 'bg-slate-800/90 border-amber-400/70 shadow-md'
                      : 'bg-slate-950/50 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerToken3D
                      avatar={player.avatar}
                      color={player.color}
                      variant="pawn"
                      className="w-9 h-9 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{player.name}</span>
                        {game.mode === 'ONLINE' && player.id === myPlayerId && (
                          <span className="text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/40 px-1.5 py-0.2 rounded shrink-0">
                            Ви
                          </span>
                        )}
                        {game.mode === 'ONLINE' &&
                          !player.isBot &&
                          !player.isConnected &&
                          !player.isBankrupt && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] bg-amber-950 text-amber-300 px-1.5 py-0.5 rounded shrink-0">
                              <WifiOff className="w-2.5 h-2.5" /> Офлайн
                            </span>
                          )}
                        {player.isBankrupt && (
                          <span className="text-[10px] bg-rose-950 text-rose-300 px-1.5 py-0.5 rounded shrink-0">
                            БАНКРУТ
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Капітал: {netWorth} ₴
                        {player.jailFreeCards > 0 &&
                          ` • 🎫×${player.jailFreeCards}`}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-emerald-400">
                      {player.balance} ₴
                    </div>
                    {canInitiateTrade &&
                      !player.isBankrupt &&
                      player.id !== currentPlayer.id && (
                        <button
                          type="button"
                          onClick={() => openTradeModal(player.id)}
                          className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-sky-300 hover:text-sky-200 bg-sky-950/70 px-2 py-0.5 rounded border border-sky-700/50"
                        >
                          <Handshake className="w-3 h-3" /> Обмін
                        </button>
                      )}
                    {isAmHost &&
                      !player.isBankrupt &&
                      player.id !== myPlayerId &&
                      (!player.isConnected || player.isBot) && (
                        <button
                          type="button"
                          onClick={() => toggleHostBotTakeover(player.id)}
                          title="Перемкнути керування ШІ-автопілотом"
                          className="mt-0.5 ml-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 hover:text-amber-200 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700"
                        >
                          <Bot className="w-3 h-3" />
                          {player.isBot ? 'Бот' : 'Авто'}
                        </button>
                      )}
                  </div>
                </div>

                {/* Owned Properties Mini-Chips */}
                {ownedCells.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2.5 pt-2 border-t border-slate-800/80">
                    {ownedCells.map((cell) => {
                      const pState = game.properties[cell.id];
                      const bgHex = cell.group
                        ? COLOR_GROUP_META[cell.group].hex
                        : '#334155';
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          onClick={() => selectCell(cell.id)}
                          style={{
                            borderLeftColor: bgHex,
                          }}
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 border-l-4 transition ${
                            pState?.isMortgaged
                              ? 'line-through text-slate-500'
                              : 'text-slate-200'
                          }`}
                        >
                          {cell.shortName}
                          {pState && pState.houses > 0 && pState.houses < 5 && (
                            <span className="ml-1 text-emerald-400">
                              •{pState.houses}
                            </span>
                          )}
                          {pState?.houses === 5 && (
                            <span className="ml-1">🏨</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Bank Building Supply Info */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>Резерв банку:</span>
            <span>
              🏠 {game.bankHousesLeft}/32 • 🏨 {game.bankHotelsLeft}/12
            </span>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 text-xs">
          {game.logs.map((entry) => (
            <div
              key={entry.id}
              className={`px-2.5 py-1.5 rounded-lg border ${
                entry.type === 'alert'
                  ? 'bg-rose-950/30 border-rose-800/40 text-rose-200'
                  : entry.type === 'money'
                    ? 'bg-emerald-950/25 border-emerald-800/30 text-emerald-200'
                    : entry.type === 'auction'
                      ? 'bg-amber-950/25 border-amber-800/30 text-amber-200'
                      : entry.type === 'trade'
                        ? 'bg-sky-950/30 border-sky-800/40 text-sky-200'
                        : 'bg-slate-950/40 border-slate-800/60 text-slate-300'
              }`}
            >
              <span className="text-[10px] font-bold opacity-60 mr-1.5">
                [Хід {entry.turn}]
              </span>
              {entry.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
