import boardJson from './board-ukraine.json';
import { BoardConfig, CellConfig, ColorGroup } from '../types';

export const UKRAINE_BOARD: BoardConfig = boardJson as BoardConfig;

export const COLOR_GROUP_META: Record<
  ColorGroup,
  { name: string; hex: string; lightHex: string; textHex: string }
> = {
  brown: {
    name: 'Закарпаття і Буковина',
    hex: '#78350F',
    lightHex: '#FEF3C7',
    textHex: '#FFFFFF',
  },
  lightBlue: {
    name: 'Західне Поділля і Волинь',
    hex: '#0284C7',
    lightHex: '#E0F2FE',
    textHex: '#FFFFFF',
  },
  pink: {
    name: 'Центральна Україна',
    hex: '#DB2777',
    lightHex: '#FCE7F3',
    textHex: '#FFFFFF',
  },
  orange: {
    name: 'Південь та Запоріжжя',
    hex: '#EA580C',
    lightHex: '#FFEDD5',
    textHex: '#FFFFFF',
  },
  red: {
    name: 'Черкащина і Слобожанщина',
    hex: '#DC2626',
    lightHex: '#FEE2E2',
    textHex: '#FFFFFF',
  },
  yellow: {
    name: 'Придніпров’я та Узбережжя',
    hex: '#CA8A04',
    lightHex: '#FEF9C3',
    textHex: '#FFFFFF',
  },
  green: {
    name: 'Мегаполіси',
    hex: '#16A34A',
    lightHex: '#DCFCE7',
    textHex: '#FFFFFF',
  },
  darkBlue: {
    name: 'Преміум напрямки',
    hex: '#1D4ED8',
    lightHex: '#DBEAFE',
    textHex: '#FFFFFF',
  },
};

export function getCellConfig(board: BoardConfig, cellId: number): CellConfig {
  const cell = board.cells[cellId];
  if (!cell) {
    throw new Error(`Cell ${cellId} not found in board config`);
  }
  return cell;
}

export function getGroupCells(board: BoardConfig, group: ColorGroup): CellConfig[] {
  return board.cells.filter((c) => c.type === 'STREET' && c.group === group);
}

export function isBuyableCell(cell: CellConfig): boolean {
  return cell.type === 'STREET' || cell.type === 'RAILROAD' || cell.type === 'UTILITY';
}
