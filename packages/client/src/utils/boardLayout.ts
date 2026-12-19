export type BoardEdge = 'bottom' | 'left' | 'top' | 'right' | 'corner';

export interface CellGridPosition {
  row: number;
  col: number;
  edge: BoardEdge;
}

/**
 * Maps standard 40 Monopoly cells (0..39) clockwise around an 11x11 CSS Grid:
 * 0 = Bottom-Right (START), 10 = Bottom-Left (JAIL),
 * 20 = Top-Left (FREE PARKING), 30 = Top-Right (GO TO JAIL).
 */
export function getCellGridPosition(cellId: number): CellGridPosition {
  if (cellId === 0) return { row: 11, col: 11, edge: 'corner' };
  if (cellId >= 1 && cellId <= 9) {
    return { row: 11, col: 11 - cellId, edge: 'bottom' };
  }
  if (cellId === 10) return { row: 11, col: 1, edge: 'corner' };
  if (cellId >= 11 && cellId <= 19) {
    return { row: 11 - (cellId - 10), col: 1, edge: 'left' };
  }
  if (cellId === 20) return { row: 1, col: 1, edge: 'corner' };
  if (cellId >= 21 && cellId <= 29) {
    return { row: 1, col: 1 + (cellId - 20), edge: 'top' };
  }
  if (cellId === 30) return { row: 1, col: 11, edge: 'corner' };
  return { row: 1 + (cellId - 30), col: 11, edge: 'right' };
}

export const AVATAR_OPTIONS: { id: string; emoji: string; label: string }[] = [
  { id: 'car', emoji: '🚗', label: 'Авто' },
  { id: 'plane', emoji: '✈️', label: 'Літак' },
  { id: 'ship', emoji: '🚢', label: 'Корабель' },
  { id: 'crown', emoji: '👑', label: 'Корона' },
  { id: 'rocket', emoji: '🚀', label: 'Ракета' },
  { id: 'cosack', emoji: '🦅', label: 'Сокіл' },
  { id: 'rook', emoji: '🏰', label: 'Тура' },
  { id: 'coin', emoji: '🪙', label: 'Монета $' },
];

export const PLAYER_COLORS = [
  '#EF4444', // Red
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#A855F7', // Purple
  '#EC4899', // Pink
  '#F8FAFC', // White
];

export function getAvatarEmoji(avatarId: string): string {
  return AVATAR_OPTIONS.find((a) => a.id === avatarId)?.emoji ?? '🎲';
}

export function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '#ffffff';
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  const luminance = r * 0.299 + g * 0.587 + b * 0.114;
  return luminance > 185 ? '#0f172a' : '#ffffff';
}
