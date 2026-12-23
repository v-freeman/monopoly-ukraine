import React, { useState } from 'react';
import {
  canUnmortgageProperty,
  CellConfig,
  COLOR_GROUP_META,
  ColorGroup,
  getGroupCells,
  getPlayerNetWorth,
  getUnmortgageCost,
  isBuyableCell,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import {
  BookOpen,
  Bot,
  Flag,
  Handshake,
  ScrollText,
  Search,
  Send,
  Store,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { canControlPlayer, useGameStore } from '../../store/useGameStore';
import { PlayerToken3D } from '../Common/PlayerToken3D';
import { ReactionsBar } from '../Common/ReactionsBar';

const COLOR_ORDER: ColorGroup[] = [
  'brown',
  'lightBlue',
  'pink',
  'orange',
  'red',
  'yellow',
  'green',
  'darkBlue',
];

function getCellDisplayColor(cell: CellConfig): string {
  if (cell.group) return COLOR_GROUP_META[cell.group].hex;
  if (cell.type === 'RAILROAD') return '#64748B';
  if (cell.type === 'UTILITY') return '#0D9488';
  return '#475569';
}

function getCellTypePrefix(cell: CellConfig): string {
  if (cell.type === 'RAILROAD') {
    if (cell.id === 25) return '⚓ ';
    if (cell.id === 35) return '✈️ ';
    return '🚆 ';
  }
  if (cell.type === 'UTILITY') {
    return cell.id === 12 ? '⚡ ' : '💧 ';
  }
  return '';
}

export const PlayersSidebar: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const onlineLobby = useGameStore((s) => s.onlineLobby);
  const selectedCellId = useGameStore((s) => s.selectedCellId);
  const balanceDeltas = useGameStore((s) => s.balanceDeltas);
  const selectCell = useGameStore((s) => s.selectCell);
  const setHighlightedCellIds = useGameStore((s) => s.setHighlightedCellIds);
  const openTradeModal = useGameStore((s) => s.openTradeModal);
  const toggleHostBotTakeover = useGameStore((s) => s.toggleHostBotTakeover);
  const openRulesModal = useGameStore((s) => s.openRulesModal);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const soundVolume = useGameStore((s) => s.soundVolume);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const setSoundVolume = useGameStore((s) => s.setSoundVolume);
  const dispatch = useGameStore((s) => s.dispatch);
  const [activeTab, setActiveTab] = useState<'players' | 'unowned' | 'logs'>(
    'players'
  );
  const [confirmSurrenderId, setConfirmSurrenderId] = useState<string | null>(
    null
  );
  const [logFilter, setLogFilter] = useState<
    'all' | 'money' | 'trade' | 'auction' | 'alert' | 'chat'
  >('all');
  const [logSearch, setLogSearch] = useState('');
  const [chatText, setChatText] = useState('');

  if (!game) return null;

  const currentPlayer = game.players[game.turnIndex];
  const tradeLimitReached = Boolean(
    game.settings.limitTradesPerTurn && (game.tradeOffersThisTurn ?? 0) >= 1
  );
  const canInitiateTrade =
    canControlPlayer(game, myPlayerId, currentPlayer) &&
    (game.phase === 'MANAGEMENT' || game.phase === 'DEBT_RESOLUTION') &&
    !tradeLimitReached;
  const isAmHost =
    game.mode === 'ONLINE' &&
    Boolean(myPlayerId && onlineLobby?.hostPlayerId === myPlayerId);

  const allBuyableCells = UKRAINE_BOARD.cells.filter(isBuyableCell);
  const unownedCells = allBuyableCells.filter(
    (c) => game.properties[c.id]?.ownerId === null
  );

  const unownedRailroads = unownedCells.filter((c) => c.type === 'RAILROAD');
  const unownedUtilities = unownedCells.filter((c) => c.type === 'UTILITY');

  const surrenderTarget =
    game.phase !== 'GAME_OVER' && game.phase !== 'TURN_ORDER_ROLL'
      ? game.mode === 'ONLINE'
        ? game.players.find(
            (p) => p.id === myPlayerId && !p.isBankrupt && !p.isBot
          ) ?? null
        : canControlPlayer(game, myPlayerId, currentPlayer)
          ? currentPlayer
          : null
      : null;

  return (
    <div className="flex flex-col gap-2">
      {/* Pinned Utility Bar: Reactions, Rules, Sound & Surrender */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl px-2.5 py-2 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ReactionsBar align="left" />
            <button
              type="button"
              onClick={openRulesModal}
              title="Правила гри та обмеження"
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 transition"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Правила</span>
            </button>
            {surrenderTarget && (
              <button
                type="button"
                onClick={() =>
                  setConfirmSurrenderId((prev) =>
                    prev === surrenderTarget.id ? null : surrenderTarget.id
                  )
                }
                title={`Здатися (${surrenderTarget.name}) — усі компанії повернуться Банку`}
                className={`px-2 py-1.5 border rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                  confirmSurrenderId === surrenderTarget.id
                    ? 'bg-rose-600 border-rose-400 text-white'
                    : 'bg-slate-800 hover:bg-rose-950/70 border-slate-700 hover:border-rose-700/70 text-rose-300'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Здатися</span>
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1">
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
              className="w-16 h-1.5 accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        {surrenderTarget && confirmSurrenderId === surrenderTarget.id && (
          <div className="bg-rose-950/60 border border-rose-600/60 rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 text-xs">
            <span className="text-rose-200 leading-snug">
              <strong>{surrenderTarget.name}</strong> здається? Усі компанії перейдуть Банку.
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: 'SURRENDER', playerId: surrenderTarget.id });
                  setConfirmSurrenderId(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold transition"
              >
                Так
              </button>
              <button
                type="button"
                onClick={() => setConfirmSurrenderId(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition"
              >
                Ні
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl flex flex-col h-full max-h-[82vh] overflow-hidden">
      {/* Tabs Header (3 tabs: Players, Unowned Fields, Logs) */}
      <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/60 p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('players')}
          className={`inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition ${
            activeTab === 'players'
              ? 'bg-slate-800 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="truncate">Гравці</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('unowned')}
          className={`inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition ${
            activeTab === 'unowned'
              ? 'bg-slate-800 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Store className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">Вільні ({unownedCells.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition ${
            activeTab === 'logs'
              ? 'bg-slate-800 text-white shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ScrollText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">Журнал ({game.logs.length})</span>
        </button>
      </div>

      {/* TAB 1: PLAYERS & ASSETS */}
      {activeTab === 'players' && (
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
                        {(player.loanRemainingPayments ?? 0) > 0 && (
                          <span
                            title="Залишилось виплат по кредиту Банку (-75 ₴ на СТАРТі)"
                            className="ml-1 text-sky-300 font-semibold"
                          >
                            • 🏦×{player.loanRemainingPayments}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="relative text-right shrink-0">
                    {balanceDeltas
                      .filter((d) => d.playerId === player.id)
                      .map((d) => (
                        <span
                          key={d.id}
                          className={`animate-money-badge pointer-events-none absolute -top-5 right-0 whitespace-nowrap text-[11px] font-extrabold px-1.5 py-0.5 rounded-full border shadow-lg z-20 ${
                            d.amount > 0
                              ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/60'
                              : 'bg-rose-500/25 text-rose-300 border-rose-400/60'
                          }`}
                        >
                          {d.amount > 0 ? `+${d.amount} ₴` : `${d.amount} ₴`}
                        </span>
                      ))}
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
                    {player.id === currentPlayer.id &&
                      game.phase === 'MANAGEMENT' &&
                      canControlPlayer(game, myPlayerId, player) &&
                      game.settings.enableBankLoan &&
                      !player.hasUsedLoan && (
                        <button
                          type="button"
                          onClick={() =>
                            dispatch({
                              type: 'TAKE_BANK_LOAN',
                              playerId: player.id,
                            })
                          }
                          title="Взяти екстрений кредит +300 ₴ (повернення по 75 ₴ за 5 проходжень СТАРТ)"
                          className="mt-0.5 mr-1 inline-flex items-center gap-1 text-[10px] font-bold text-amber-200 hover:text-amber-100 bg-amber-950/70 px-2 py-0.5 rounded border border-amber-600/50"
                        >
                          🏦 +300₴
                        </button>
                      )}
                    {player.id === currentPlayer.id &&
                      game.phase === 'MANAGEMENT' &&
                      canControlPlayer(game, myPlayerId, player) &&
                      (() => {
                        const mortgaged = ownedCells
                          .filter(
                            (c) =>
                              game.properties[c.id]?.isMortgaged &&
                              canUnmortgageProperty(
                                game,
                                UKRAINE_BOARD,
                                player.id,
                                c.id
                              ).ok
                          )
                          .sort(
                            (a, b) =>
                              getUnmortgageCost(a) - getUnmortgageCost(b)
                          );
                        if (mortgaged.length === 0) return null;
                        let budget = player.balance;
                        const affordable: CellConfig[] = [];
                        let totalCost = 0;
                        for (const c of mortgaged) {
                          const cost = getUnmortgageCost(c);
                          if (budget >= cost) {
                            budget -= cost;
                            totalCost += cost;
                            affordable.push(c);
                          }
                        }
                        if (affordable.length === 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              for (const c of affordable) {
                                dispatch({
                                  type: 'UNMORTGAGE_PROPERTY',
                                  playerId: player.id,
                                  cellId: c.id,
                                });
                              }
                            }}
                            title={`Викупити з застави (${affordable.map((c) => c.shortName).join(', ')}) за ${totalCost} ₴`}
                            className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 hover:text-emerald-200 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-700/50"
                          >
                            <Unlock className="w-3 h-3" /> Викупити (
                            {affordable.length})
                          </button>
                        );
                      })()}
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

                {/* Owned Properties Mini-Chips (grouped with colored frames for monopolies & 2/3 sets) */}
                {ownedCells.length > 0 && (() => {
                  const monopolySets: {
                    key: string;
                    label: string;
                    cells: CellConfig[];
                    hex: string;
                  }[] = [];
                  const nearSets: {
                    key: string;
                    label: string;
                    total: number;
                    cells: CellConfig[];
                    missingCells: CellConfig[];
                    hex: string;
                  }[] = [];
                  const groupedCellIds = new Set<number>();

                  for (const group of COLOR_ORDER) {
                    const totalInGroup = getGroupCells(UKRAINE_BOARD, group);
                    const ownedInGroup = ownedCells.filter(
                      (c) => c.type === 'STREET' && c.group === group
                    );
                    if (ownedInGroup.length === 0) continue;

                    if (ownedInGroup.length === totalInGroup.length) {
                      monopolySets.push({
                        key: group,
                        label: COLOR_GROUP_META[group].name,
                        cells: ownedInGroup,
                        hex: COLOR_GROUP_META[group].hex,
                      });
                      ownedInGroup.forEach((c) => groupedCellIds.add(c.id));
                    } else if (
                      totalInGroup.length >= 3 &&
                      ownedInGroup.length === totalInGroup.length - 1
                    ) {
                      const missingCells = totalInGroup.filter(
                        (tc) => game.properties[tc.id]?.ownerId !== player.id
                      );
                      nearSets.push({
                        key: group,
                        label: COLOR_GROUP_META[group].name,
                        total: totalInGroup.length,
                        cells: ownedInGroup,
                        missingCells,
                        hex: COLOR_GROUP_META[group].hex,
                      });
                      ownedInGroup.forEach((c) => groupedCellIds.add(c.id));
                    }
                  }

                  const totalUtilities = UKRAINE_BOARD.cells.filter(
                    (c) => c.type === 'UTILITY'
                  );
                  const ownedUtilities = ownedCells.filter(
                    (c) => c.type === 'UTILITY'
                  );
                  if (
                    totalUtilities.length > 0 &&
                    ownedUtilities.length === totalUtilities.length
                  ) {
                    monopolySets.push({
                      key: 'utility',
                      label: 'Інфраструктура',
                      cells: ownedUtilities,
                      hex: '#0D9488',
                    });
                    ownedUtilities.forEach((c) => groupedCellIds.add(c.id));
                  }

                  const totalRailroads = UKRAINE_BOARD.cells.filter(
                    (c) => c.type === 'RAILROAD'
                  );
                  const ownedRailroads = ownedCells.filter(
                    (c) => c.type === 'RAILROAD'
                  );
                  if (
                    totalRailroads.length > 0 &&
                    ownedRailroads.length === totalRailroads.length
                  ) {
                    monopolySets.push({
                      key: 'railroad',
                      label: 'Транспортні вузли',
                      cells: ownedRailroads,
                      hex: '#64748B',
                    });
                    ownedRailroads.forEach((c) => groupedCellIds.add(c.id));
                  } else if (ownedRailroads.length >= 2) {
                    const missingCells = totalRailroads.filter(
                      (rc) => game.properties[rc.id]?.ownerId !== player.id
                    );
                    nearSets.push({
                      key: 'railroad',
                      label: 'Транспортні вузли',
                      total: totalRailroads.length,
                      cells: ownedRailroads,
                      missingCells,
                      hex: '#64748B',
                    });
                    ownedRailroads.forEach((c) => groupedCellIds.add(c.id));
                  }

                  const singletonCells = ownedCells.filter(
                    (c) => !groupedCellIds.has(c.id)
                  );

                  const renderChip = (cell: CellConfig) => {
                    const pState = game.properties[cell.id];
                    const bgHex = getCellDisplayColor(cell);
                    return (
                      <button
                        key={cell.id}
                        type="button"
                        onClick={() => selectCell(cell.id)}
                        onMouseEnter={() => setHighlightedCellIds([cell.id])}
                        onMouseLeave={() => setHighlightedCellIds([])}
                        style={{
                          borderLeftColor: bgHex,
                        }}
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-900/95 hover:bg-slate-800 border border-slate-700/90 border-l-4 transition ${
                          pState?.isMortgaged
                            ? 'line-through text-slate-500'
                            : 'text-slate-100'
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
                  };

                  return (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-slate-800/80">
                      {/* Full Monopolies: solid glowing colored frame */}
                      {monopolySets.map((set) => (
                        <div
                          key={`mono-${set.key}`}
                          title={`Монополія (${set.label})`}
                          style={{
                            borderColor: set.hex,
                            background: `linear-gradient(135deg, ${set.hex}2b, ${set.hex}12)`,
                            boxShadow: `0 0 10px ${set.hex}44, inset 0 0 6px ${set.hex}1f`,
                          }}
                          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border-[1.5px]"
                        >
                          {set.cells.map(renderChip)}
                          <span
                            onMouseEnter={() =>
                              setHighlightedCellIds(set.cells.map((c) => c.id))
                            }
                            onMouseLeave={() => setHighlightedCellIds([])}
                            style={{
                              backgroundColor: `${set.hex}33`,
                              color: '#ffffff',
                              borderColor: `${set.hex}88`,
                            }}
                            className="text-[9px] font-extrabold px-1 py-0.5 rounded border leading-none select-none cursor-default"
                          >
                            ★
                          </span>
                        </div>
                      ))}

                      {/* Near-Monopolies (2 of 3 / 2-3 of 4): dashed colored contour (hovering badge highlights missing properties on board!) */}
                      {nearSets.map((set) => (
                        <div
                          key={`near-${set.key}`}
                          onMouseLeave={() => setHighlightedCellIds([])}
                          title={
                            set.missingCells.length > 0
                              ? `${set.cells.length} з ${set.total} (${set.label}) — бракує: ${set.missingCells.map((c) => c.name).join(', ')}`
                              : `${set.cells.length} з ${set.total} (${set.label})`
                          }
                          style={{
                            borderColor: `${set.hex}d9`,
                            backgroundColor: `${set.hex}14`,
                            boxShadow: `0 0 8px ${set.hex}28`,
                          }}
                          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border-[1.5px] border-dashed transition hover:brightness-110"
                        >
                          {set.cells.map(renderChip)}
                          <button
                            type="button"
                            onClick={() =>
                              set.missingCells[0] &&
                              selectCell(set.missingCells[0].id)
                            }
                            onMouseEnter={() =>
                              set.missingCells.length > 0 &&
                              setHighlightedCellIds(
                                set.missingCells.map((c) => c.id)
                              )
                            }
                            onMouseLeave={() => setHighlightedCellIds([])}
                            title={
                              set.missingCells.length > 0
                                ? `Показати відсутні: ${set.missingCells.map((c) => c.name).join(', ')}`
                                : undefined
                            }
                            style={{ color: set.hex }}
                            className="text-[9px] font-extrabold px-1 py-0.5 rounded hover:bg-white/10 leading-none select-none opacity-95 transition"
                          >
                            {set.cells.length}/{set.total}
                          </button>
                        </div>
                      ))}

                      {/* Remaining standalone properties */}
                      {singletonCells.map(renderChip)}
                    </div>
                  );
                })()}
              </div>
            );
          })}

          {/* Compact Unowned Properties Summary Card right below players */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-emerald-400" />
                Некуплені поля ({unownedCells.length})
              </span>
              {unownedCells.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('unowned')}
                  className="text-[11px] font-semibold text-sky-400 hover:text-sky-300"
                >
                  За групами →
                </button>
              )}
            </div>

            {unownedCells.length === 0 ? (
              <div className="text-[11px] text-slate-400">
                Усі ділянки на полі вже розкуплено!
              </div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {unownedCells.map((cell) => {
                  const hex = getCellDisplayColor(cell);
                  const isSelected = selectedCellId === cell.id;
                  return (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => selectCell(cell.id)}
                      onMouseEnter={() => setHighlightedCellIds([cell.id])}
                      onMouseLeave={() => setHighlightedCellIds([])}
                      style={{ borderLeftColor: hex }}
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border border-l-4 transition ${
                        isSelected
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700/80 text-slate-200'
                      }`}
                    >
                      <span>
                        {getCellTypePrefix(cell)}
                        {cell.shortName}
                      </span>
                      <span className="font-extrabold text-amber-300">
                        {cell.price}₴
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bank Building Supply Info */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>Резерв банку:</span>
            <span>
              🏠 {game.bankHousesLeft}/32 • 🏨 {game.bankHotelsLeft}/12
            </span>
          </div>
        </div>
      )}

      {/* TAB 2: FULL GROUPED LIST OF UNOWNED PROPERTIES (WITH COLOR & PRICE) */}
      {activeTab === 'unowned' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Доступно у Банку:</span>
            <span className="font-bold text-emerald-400">
              {unownedCells.length} з {allBuyableCells.length} полів
            </span>
          </div>

          {unownedCells.length === 0 ? (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-6 text-center space-y-1">
              <div className="text-2xl">🎉</div>
              <div className="text-sm font-bold text-white">
                Усі поля розкуплені!
              </div>
              <div className="text-xs text-slate-400">
                Жодної вільної ділянки в Банку не залишилося — час домовлятися про обміни.
              </div>
            </div>
          ) : (
            <>
              {/* Color Groups */}
              {COLOR_ORDER.map((group) => {
                const totalInGroup = UKRAINE_BOARD.cells.filter(
                  (c) => c.type === 'STREET' && c.group === group
                );
                const freeInGroup = totalInGroup.filter(
                  (c) => game.properties[c.id]?.ownerId === null
                );
                if (freeInGroup.length === 0) return null;

                const meta = COLOR_GROUP_META[group];

                return (
                  <div
                    key={group}
                    className="bg-slate-950/60 border border-slate-800 rounded-xl overflow-hidden"
                  >
                    <div className="px-3 py-1.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/25 shadow-sm"
                          style={{ backgroundColor: meta.hex }}
                        />
                        <span className="text-xs font-bold text-slate-200 truncate">
                          {meta.name}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                        {freeInGroup.length}/{totalInGroup.length} вільно
                      </span>
                    </div>

                    <div className="divide-y divide-slate-800/60">
                      {freeInGroup.map((cell) => {
                        const isSelected = selectedCellId === cell.id;
                        return (
                          <button
                            key={cell.id}
                            type="button"
                            onClick={() => selectCell(cell.id)}
                            onMouseEnter={() =>
                              setHighlightedCellIds([cell.id])
                            }
                            onMouseLeave={() => setHighlightedCellIds([])}
                            className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition ${
                              isSelected
                                ? 'bg-amber-400/15 text-white'
                                : 'hover:bg-slate-800/60 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-5 rounded-full shrink-0"
                                style={{ backgroundColor: meta.hex }}
                              />
                              <span className="text-xs font-semibold truncate">
                                {cell.name}
                              </span>
                            </div>
                            <span className="text-xs font-extrabold text-amber-300 bg-slate-900 border border-slate-700/80 px-2 py-0.5 rounded-md shrink-0">
                              {cell.price} ₴
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Transport Hubs (Railroads) */}
              {unownedRailroads.length > 0 && (
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-3 py-1.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded-sm bg-slate-500 shrink-0 border border-white/25" />
                      <span className="text-xs font-bold text-slate-200">
                        Транспортні вузли
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {unownedRailroads.length}/4 вільно
                    </span>
                  </div>

                  <div className="divide-y divide-slate-800/60">
                    {unownedRailroads.map((cell) => {
                      const isSelected = selectedCellId === cell.id;
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          onClick={() => selectCell(cell.id)}
                          onMouseEnter={() => setHighlightedCellIds([cell.id])}
                          onMouseLeave={() => setHighlightedCellIds([])}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition ${
                            isSelected
                              ? 'bg-amber-400/15 text-white'
                              : 'hover:bg-slate-800/60 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-5 rounded-full bg-slate-500 shrink-0" />
                            <span className="text-xs font-semibold truncate">
                              {getCellTypePrefix(cell)}
                              {cell.name}
                            </span>
                          </div>
                          <span className="text-xs font-extrabold text-amber-300 bg-slate-900 border border-slate-700/80 px-2 py-0.5 rounded-md shrink-0">
                            {cell.price} ₴
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Utilities */}
              {unownedUtilities.length > 0 && (
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-3 py-1.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded-sm bg-teal-600 shrink-0 border border-white/25" />
                      <span className="text-xs font-bold text-slate-200">
                        Інфраструктура
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {unownedUtilities.length}/2 вільно
                    </span>
                  </div>

                  <div className="divide-y divide-slate-800/60">
                    {unownedUtilities.map((cell) => {
                      const isSelected = selectedCellId === cell.id;
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          onClick={() => selectCell(cell.id)}
                          onMouseEnter={() => setHighlightedCellIds([cell.id])}
                          onMouseLeave={() => setHighlightedCellIds([])}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition ${
                            isSelected
                              ? 'bg-amber-400/15 text-white'
                              : 'hover:bg-slate-800/60 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-5 rounded-full bg-teal-600 shrink-0" />
                            <span className="text-xs font-semibold truncate">
                              {getCellTypePrefix(cell)}
                              {cell.name}
                            </span>
                          </div>
                          <span className="text-xs font-extrabold text-amber-300 bg-slate-900 border border-slate-700/80 px-2 py-0.5 rounded-md shrink-0">
                            {cell.price} ₴
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: EVENT LOGS */}
      {activeTab === 'logs' && (() => {
        const q = logSearch.trim().toLowerCase();
        const filteredLogs = game.logs.filter((entry) => {
          if (logFilter !== 'all' && entry.type !== logFilter) return false;
          if (q && !entry.text.toLowerCase().includes(q)) return false;
          return true;
        });

        const filterPills: {
          id: 'all' | 'money' | 'trade' | 'auction' | 'alert' | 'chat';
          label: string;
        }[] = [
          { id: 'all', label: 'Усі' },
          { id: 'chat', label: '💬 Чат' },
          { id: 'money', label: '💰 Гроші' },
          { id: 'trade', label: '🤝 Угоди' },
          { id: 'auction', label: '🔨 Аукціон' },
          { id: 'alert', label: '⚠️ Події' },
        ];

        const chatSenderId =
          game.mode === 'ONLINE' && myPlayerId
            ? myPlayerId
            : currentPlayer.id;

        const handleSendChat = (e: React.FormEvent) => {
          e.preventDefault();
          const trimmed = chatText.trim();
          if (!trimmed) return;
          dispatch({
            type: 'SEND_CHAT',
            playerId: chatSenderId,
            text: trimmed,
          });
          setChatText('');
        };

        return (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Log Filter & Search Bar */}
            <div className="p-2.5 border-b border-slate-800/80 bg-slate-950/50 space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Пошук у журналі (гравець, місто...)"
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
                {logSearch && (
                  <button
                    type="button"
                    onClick={() => setLogSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    title="Очистити пошук"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {filterPills.map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setLogFilter(pill.id)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold border transition ${
                      logFilter === pill.id
                        ? 'bg-sky-500/20 border-sky-500/70 text-sky-200'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 text-xs">
              {filteredLogs.length === 0 ? (
                <div className="text-center text-slate-500 py-8 text-xs">
                  Записів за цим фільтром не знайдено.
                </div>
              ) : (
                filteredLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className={`px-2.5 py-1.5 rounded-lg border ${
                      entry.type === 'chat'
                        ? 'bg-indigo-950/40 border-indigo-700/50 text-indigo-100'
                        : entry.type === 'alert'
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
                ))
              )}
            </div>

            {/* Mini-Chat Input Bar */}
            <form
              onSubmit={handleSendChat}
              className="p-2 border-t border-slate-800 bg-slate-950/70 flex items-center gap-1.5 shrink-0"
            >
              <input
                type="text"
                value={chatText}
                maxLength={140}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Написати в чат..."
                className="flex-1 min-w-0 bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <button
                type="submit"
                disabled={!chatText.trim()}
                title="Надіслати повідомлення"
                className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-35 text-white transition shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        );
      })()}
      </div>
    </div>
  );
};
