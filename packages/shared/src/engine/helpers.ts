import { BoardConfig, CellConfig, ColorGroup, GameState } from '../types';
import { getCellConfig, getGroupCells } from '../config';

export function getHousesForHotel(state: GameState): number {
  return state.settings.fastMode ? 3 : 4;
}

export function ownsFullGroup(
  state: GameState,
  board: BoardConfig,
  ownerId: string,
  group: ColorGroup
): boolean {
  const groupCells = getGroupCells(board, group);
  return (
    groupCells.length > 0 &&
    groupCells.every((c) => state.properties[c.id]?.ownerId === ownerId)
  );
}

export function hasUnmortgagedMonopoly(
  state: GameState,
  board: BoardConfig,
  ownerId: string,
  group: ColorGroup
): boolean {
  const groupCells = getGroupCells(board, group);
  return (
    groupCells.length > 0 &&
    groupCells.every((c) => {
      const prop = state.properties[c.id];
      return prop?.ownerId === ownerId && !prop.isMortgaged;
    })
  );
}

export function groupHasAnyBuildings(
  state: GameState,
  board: BoardConfig,
  group: ColorGroup
): boolean {
  const groupCells = getGroupCells(board, group);
  return groupCells.some((c) => (state.properties[c.id]?.houses ?? 0) > 0);
}

export function getEffectiveHouseCost(
  state: GameState,
  cell: CellConfig
): number {
  const base = cell.houseCost ?? 0;
  if (base <= 0) return 0;
  if (state.activeEvent?.id === 'CONSTRUCTION_BOOM') {
    return Math.max(5, Math.round((base * 0.8) / 5) * 5);
  }
  return base;
}

export function calculateRent(
  state: GameState,
  board: BoardConfig,
  cellId: number,
  diceSum: number
): number {
  const cell = getCellConfig(board, cellId);
  const prop = state.properties[cellId];
  if (!prop || !prop.ownerId || prop.isMortgaged) {
    return 0;
  }

  const ownerId = prop.ownerId;
  const owner = state.players.find((p) => p.id === ownerId);
  if (
    (state.settings.jailRentRule ?? 'COLLECT') === 'FREEZE' &&
    owner?.inJail
  ) {
    return 0;
  }

  if (cell.type === 'STREET' && cell.rent && cell.group) {
    let rent =
      prop.houses > 0
        ? (cell.rent[prop.houses] ?? cell.rent[0])
        : state.settings.doubleRentOnMonopoly &&
            hasUnmortgagedMonopoly(state, board, ownerId, cell.group)
          ? cell.rent[0] * 2
          : cell.rent[0];
    if (state.activeEvent?.id === 'TOURIST_SEASON') {
      rent = Math.round(rent * 1.25);
    }
    return rent;
  }

  if (cell.type === 'RAILROAD' && cell.rent) {
    const ownedRailroads = board.cells.filter(
      (c) =>
        c.type === 'RAILROAD' &&
        state.properties[c.id]?.ownerId === ownerId &&
        !state.properties[c.id]?.isMortgaged
    ).length;
    if (ownedRailroads <= 0) return 0;
    let rent = cell.rent[Math.min(ownedRailroads - 1, cell.rent.length - 1)];
    if (state.activeEvent?.id === 'TRANSPORT_BOOM') {
      rent = Math.round(rent * 1.5);
    }
    return rent;
  }

  if (cell.type === 'UTILITY') {
    const ownedUtilities = board.cells.filter(
      (c) =>
        c.type === 'UTILITY' &&
        state.properties[c.id]?.ownerId === ownerId &&
        !state.properties[c.id]?.isMortgaged
    ).length;
    if (ownedUtilities <= 0) return 0;
    const multiplier = ownedUtilities >= 2 ? 10 : 4;
    let rent = diceSum * multiplier;
    if (state.activeEvent?.id === 'TRANSPORT_BOOM') {
      rent = Math.round(rent * 1.5);
    }
    return rent;
  }

  return 0;
}

export function canBuildHouse(
  state: GameState,
  board: BoardConfig,
  playerId: string,
  cellId: number
): { ok: boolean; reason?: string } {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.isBankrupt) {
    return { ok: false, reason: 'Гравець недоступний' };
  }

  const cell = getCellConfig(board, cellId);
  const prop = state.properties[cellId];

  if (cell.type !== 'STREET' || !cell.group || !cell.houseCost) {
    return { ok: false, reason: 'На цій клітинці не можна будувати' };
  }
  if (!prop || prop.ownerId !== playerId) {
    return { ok: false, reason: 'Ви не є власником цієї ділянки' };
  }
  if (!hasUnmortgagedMonopoly(state, board, playerId, cell.group)) {
    return {
      ok: false,
      reason: 'Потрібна повна незакладена монополія цього кольору',
    };
  }
  if (prop.houses >= 5) {
    return { ok: false, reason: 'Тут уже збудовано готель' };
  }

  const buildLimit = state.settings.houseBuildLimit ?? 'ONE_PER_CELL';
  const builtThisTurn = state.builtCellIdsThisTurn ?? [];
  if (buildLimit === 'ONE_PER_TURN' && builtThisTurn.length >= 1) {
    return {
      ok: false,
      reason: 'Ліміт партії: не більше 1 будинку загалом за один хід',
    };
  }
  if (buildLimit === 'ONE_PER_CELL' && builtThisTurn.includes(cellId)) {
    return {
      ok: false,
      reason: 'На цій клітинці вже збудовано будинок у цьому ході (макс. 1 за хід)',
    };
  }

  const effectiveCost = getEffectiveHouseCost(state, cell);
  if (player.balance < effectiveCost) {
    return { ok: false, reason: 'Недостатньо коштів для будівництва' };
  }

  const buildMode = state.settings.houseBuildMode ?? 'ANYWHERE';
  if (buildMode === 'ON_LANDING') {
    if (player.inJail || player.position !== cellId) {
      return {
        ok: false,
        reason: 'Будувати можна лише тоді, коли ваша фішка стоїть на цьому полі',
      };
    }
  } else {
    // Classic Even Build Rule when building anywhere on your turn
    const groupCells = getGroupCells(board, cell.group);
    const minHouses = Math.min(
      ...groupCells.map((c) => state.properties[c.id]?.houses ?? 0)
    );
    if (prop.houses > minHouses) {
      return {
        ok: false,
        reason: 'Будувати потрібно рівномірно на всіх вулицях кольору',
      };
    }
  }

  // Bank building supply check
  const housesForHotel = getHousesForHotel(state);
  if (prop.houses === housesForHotel) {
    if (state.bankHotelsLeft <= 0) {
      return { ok: false, reason: 'У банку закінчилися готелі' };
    }
  } else {
    if (state.bankHousesLeft <= 0) {
      return { ok: false, reason: 'У банку закінчилися будинки' };
    }
  }

  return { ok: true };
}

export function canBuildGroupHouse(
  state: GameState,
  board: BoardConfig,
  playerId: string,
  group: ColorGroup
): {
  ok: boolean;
  cellIds: number[];
  totalCost: number;
  isHotelUpgrade: boolean;
  reason?: string;
} {
  const fail = (reason?: string) => ({
    ok: false,
    cellIds: [],
    totalCost: 0,
    isHotelUpgrade: false,
    reason,
  });

  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.isBankrupt) return fail('Гравець недоступний');

  const buildMode = state.settings.houseBuildMode ?? 'ANYWHERE';
  if (buildMode === 'ON_LANDING') {
    return fail('Масове будівництво недоступне в режимі «Тільки стоячи на полі»');
  }

  const buildLimit = state.settings.houseBuildLimit ?? 'ONE_PER_CELL';
  if (buildLimit === 'ONE_PER_TURN') {
    return fail('Ліміт партії: не більше 1 будинку за хід');
  }

  if (!hasUnmortgagedMonopoly(state, board, playerId, group)) {
    return fail('Потрібна повна незакладена монополія');
  }

  const groupCells = getGroupCells(board, group);
  if (groupCells.length < 2) return fail();

  const minHouses = Math.min(
    ...groupCells.map((c) => state.properties[c.id]?.houses ?? 0)
  );
  if (minHouses >= 5) return fail('Уся монополія вже має готелі');

  const targetCells = groupCells.filter(
    (c) => (state.properties[c.id]?.houses ?? 0) === minHouses
  );
  if (targetCells.length < 2) {
    return fail('Залишилося покращити лише 1 місто');
  }

  const builtThisTurn = state.builtCellIdsThisTurn ?? [];
  if (
    buildLimit === 'ONE_PER_CELL' &&
    targetCells.some((c) => builtThisTurn.includes(c.id))
  ) {
    return fail('На частині міст групи вже будували у цьому ході');
  }

  const totalCost = targetCells.reduce(
    (acc, c) => acc + getEffectiveHouseCost(state, c),
    0
  );
  if (player.balance < totalCost) {
    return fail(`Потрібно ${totalCost} ₴ для покращення всієї групи`);
  }

  const housesForHotel = getHousesForHotel(state);
  const isHotelUpgrade = minHouses === housesForHotel;
  if (isHotelUpgrade) {
    if (state.bankHotelsLeft < targetCells.length) {
      return fail('У банку недостатньо готелів');
    }
  } else {
    if (state.bankHousesLeft < targetCells.length) {
      return fail('У банку недостатньо будинків');
    }
  }

  return {
    ok: true,
    cellIds: targetCells.map((c) => c.id),
    totalCost,
    isHotelUpgrade,
  };
}

export function canSellHouse(
  state: GameState,
  board: BoardConfig,
  playerId: string,
  cellId: number
): { ok: boolean; reason?: string } {
  const cell = getCellConfig(board, cellId);
  const prop = state.properties[cellId];
  if (cell.type !== 'STREET' || !cell.group || !cell.houseCost) {
    return { ok: false, reason: 'Неможливо продати будинок' };
  }
  if (!prop || prop.ownerId !== playerId || prop.houses <= 0) {
    return { ok: false, reason: 'На ділянці немає будівель' };
  }

  const buildMode = state.settings.houseBuildMode ?? 'ANYWHERE';
  if (buildMode !== 'ON_LANDING') {
    const groupCells = getGroupCells(board, cell.group);
    const maxHouses = Math.max(
      ...groupCells.map((c) => state.properties[c.id]?.houses ?? 0)
    );
    if (prop.houses < maxHouses) {
      return {
        ok: false,
        reason:
          'Продавати будинки потрібно рівномірно з найбільш забудованих вулиць',
      };
    }
  }

  return { ok: true };
}

export function canMortgageProperty(
  state: GameState,
  board: BoardConfig,
  playerId: string,
  cellId: number
): { ok: boolean; reason?: string } {
  const cell = getCellConfig(board, cellId);
  const prop = state.properties[cellId];
  if (!prop || prop.ownerId !== playerId) {
    return { ok: false, reason: 'Це не ваша ділянка' };
  }
  if (prop.isMortgaged) {
    return { ok: false, reason: 'Ділянка вже під заставою' };
  }
  if (cell.group && groupHasAnyBuildings(state, board, cell.group)) {
    return {
      ok: false,
      reason: 'Спочатку продайте всі будинки на вулицях цього кольору',
    };
  }
  return { ok: true };
}

export function getUnmortgageCost(cell: CellConfig): number {
  const mortgageVal = cell.mortgageValue ?? Math.floor((cell.price ?? 0) / 2);
  return Math.ceil(mortgageVal * 1.1);
}

export function canUnmortgageProperty(
  state: GameState,
  board: BoardConfig,
  playerId: string,
  cellId: number
): { ok: boolean; reason?: string } {
  const player = state.players.find((p) => p.id === playerId);
  const cell = getCellConfig(board, cellId);
  const prop = state.properties[cellId];
  if (!player || !prop || prop.ownerId !== playerId) {
    return { ok: false, reason: 'Це не ваша ділянка' };
  }
  if (!prop.isMortgaged) {
    return { ok: false, reason: 'Ділянка не перебуває під заставою' };
  }
  const cost = getUnmortgageCost(cell);
  if (player.balance < cost) {
    return { ok: false, reason: `Потрібно ${cost} ₴ для викупу із застави` };
  }
  return { ok: true };
}

export function getPlayerLiquidationValue(
  state: GameState,
  board: BoardConfig,
  playerId: string
): number {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.isBankrupt) return 0;

  const housesForHotel = getHousesForHotel(state);
  let total = player.balance;
  for (const cell of board.cells) {
    const prop = state.properties[cell.id];
    if (!prop || prop.ownerId !== playerId) continue;

    if (prop.houses > 0 && cell.houseCost) {
      const effectiveBuilds =
        prop.houses === 5 ? housesForHotel + 1 : prop.houses;
      total += effectiveBuilds * Math.floor(cell.houseCost / 2);
    }
    if (!prop.isMortgaged && cell.mortgageValue) {
      total += cell.mortgageValue;
    }
  }
  return total;
}

export function getPlayerNetWorth(
  state: GameState,
  board: BoardConfig,
  playerId: string
): number {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.isBankrupt) return 0;

  const housesForHotel = getHousesForHotel(state);
  let total = player.balance;
  for (const cell of board.cells) {
    const prop = state.properties[cell.id];
    if (!prop || prop.ownerId !== playerId) continue;

    if (prop.isMortgaged) {
      total += cell.mortgageValue ?? 0;
    } else {
      total += cell.price ?? 0;
    }
    if (prop.houses > 0 && cell.houseCost) {
      const effectiveBuilds =
        prop.houses === 5 ? housesForHotel + 1 : prop.houses;
      total += effectiveBuilds * cell.houseCost;
    }
  }
  return total;
}

export function isTradableProperty(
  state: GameState,
  board: BoardConfig,
  ownerId: string,
  cellId: number
): boolean {
  const cell = getCellConfig(board, cellId);
  const prop = state.properties[cellId];
  if (!prop || prop.ownerId !== ownerId) return false;
  if (prop.isMortgaged && state.settings.allowTradeMortgaged === false) {
    return false;
  }
  if (cell.group && groupHasAnyBuildings(state, board, cell.group)) {
    return false;
  }
  return true;
}
