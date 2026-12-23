import { GameState, getPlayerNetWorth, UKRAINE_BOARD } from '@monopoly/shared';

const LIFETIME_STATS_KEY = 'monopoly_ukraine_lifetime_stats_v1';

export interface AchievementDef {
  id: string;
  emoji: string;
  title: string;
  description: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'FIRST_WIN',
    emoji: '🏆',
    title: 'Перша перемога',
    description: 'Виграти свою першу партію',
  },
  {
    id: 'MILLIONAIRE',
    emoji: '💎',
    title: 'Олігарх',
    description: 'Накопичити капітал 3 000 ₴ або більше',
  },
  {
    id: 'RAILROAD_TYCOON',
    emoji: '🚆',
    title: 'Залізничний магнат',
    description: 'Зібрати всі 4 транспортні вузли в одній партії',
  },
  {
    id: 'KYIV_MONOPOLIST',
    emoji: '👑',
    title: 'Монополіст столиці',
    description: 'Зібрати темно-синю монополію (Буковель + Київ)',
  },
  {
    id: 'DEAL_MAKER',
    emoji: '🤝',
    title: 'Майстер переговорів',
    description: 'Укласти 3 або більше обмінів за історію ігор',
  },
  {
    id: 'VETERAN',
    emoji: '🎲',
    title: 'Досвідчений гравець',
    description: 'Зіграти 5 або більше повних партій',
  },
];

export interface LifetimeStats {
  gamesPlayed: number;
  gamesWon: number;
  bestNetWorth: number;
  totalTrades: number;
  highestRent: number;
  favoriteCityCounts: Record<number, number>;
  unlockedBadges: string[];
}

const DEFAULT_STATS: LifetimeStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  bestNetWorth: 0,
  totalTrades: 0,
  highestRent: 0,
  favoriteCityCounts: {},
  unlockedBadges: [],
};

export function loadLifetimeStats(): LifetimeStats {
  try {
    const raw = localStorage.getItem(LIFETIME_STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS, favoriteCityCounts: {}, unlockedBadges: [] };
    const parsed = JSON.parse(raw) as Partial<LifetimeStats>;
    return {
      gamesPlayed: parsed.gamesPlayed ?? 0,
      gamesWon: parsed.gamesWon ?? 0,
      bestNetWorth: parsed.bestNetWorth ?? 0,
      totalTrades: parsed.totalTrades ?? 0,
      highestRent: parsed.highestRent ?? 0,
      favoriteCityCounts: parsed.favoriteCityCounts ?? {},
      unlockedBadges: Array.isArray(parsed.unlockedBadges)
        ? parsed.unlockedBadges
        : [],
    };
  } catch {
    return { ...DEFAULT_STATS, favoriteCityCounts: {}, unlockedBadges: [] };
  }
}

export function resetLifetimeStats(): LifetimeStats {
  try {
    localStorage.removeItem(LIFETIME_STATS_KEY);
  } catch {
    // ignore
  }
  return { ...DEFAULT_STATS, favoriteCityCounts: {}, unlockedBadges: [] };
}

export function recordCompletedMatch(
  game: GameState,
  myPlayerId: string | null
): LifetimeStats {
  const stats = loadLifetimeStats();
  const targetPlayer =
    (myPlayerId && myPlayerId !== 'spectator'
      ? game.players.find((p) => p.id === myPlayerId)
      : game.players.find((p) => !p.isBot)) ?? game.players[0];

  if (!targetPlayer) return stats;

  stats.gamesPlayed += 1;
  const didWin = game.winnerId === targetPlayer.id;
  if (didWin) {
    stats.gamesWon += 1;
  }

  const finalNetWorth = getPlayerNetWorth(game, UKRAINE_BOARD, targetPlayer.id);
  const peakFromHistory = Math.max(
    finalNetWorth,
    ...(game.stats?.netWorthHistory.map(
      (s) => s.values[targetPlayer.id] ?? 0
    ) ?? [0])
  );
  if (peakFromHistory > stats.bestNetWorth) {
    stats.bestNetWorth = peakFromHistory;
  }

  const tradesInMatch =
    game.stats?.tradesCompletedByPlayer[targetPlayer.id] ?? 0;
  stats.totalTrades += tradesInMatch;

  if (
    game.stats?.biggestRent &&
    game.stats.biggestRent.ownerId === targetPlayer.id &&
    game.stats.biggestRent.amount > stats.highestRent
  ) {
    stats.highestRent = game.stats.biggestRent.amount;
  }

  // Track owned streets for favorite city
  for (const cell of UKRAINE_BOARD.cells) {
    if (
      cell.type === 'STREET' &&
      game.properties[cell.id]?.ownerId === targetPlayer.id
    ) {
      stats.favoriteCityCounts[cell.id] =
        (stats.favoriteCityCounts[cell.id] ?? 0) + 1;
    }
  }

  const badges = new Set(stats.unlockedBadges);
  if (stats.gamesWon >= 1) badges.add('FIRST_WIN');
  if (stats.bestNetWorth >= 3000) badges.add('MILLIONAIRE');
  if (stats.totalTrades >= 3) badges.add('DEAL_MAKER');
  if (stats.gamesPlayed >= 5) badges.add('VETERAN');

  const ownedRailroads = UKRAINE_BOARD.cells.filter(
    (c) =>
      c.type === 'RAILROAD' &&
      game.properties[c.id]?.ownerId === targetPlayer.id
  ).length;
  if (ownedRailroads >= 4) badges.add('RAILROAD_TYCOON');

  const ownsBukovel = game.properties[37]?.ownerId === targetPlayer.id;
  const ownsKyiv = game.properties[39]?.ownerId === targetPlayer.id;
  if (ownsBukovel && ownsKyiv) badges.add('KYIV_MONOPOLIST');

  stats.unlockedBadges = Array.from(badges);

  try {
    localStorage.setItem(LIFETIME_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota
  }
  return stats;
}
