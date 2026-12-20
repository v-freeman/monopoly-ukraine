import { useEffect } from 'react';
import { getCellConfig, UKRAINE_BOARD } from '@monopoly/shared';
import { canControlPlayer, useGameStore } from '../store/useGameStore';

export function useHotkeys(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      const state = useGameStore.getState();

      if (e.code === 'Escape') {
        if (state.isHotkeysModalOpen) {
          e.preventDefault();
          state.closeHotkeysModal();
          return;
        }
        if (state.isTradeModalOpen) {
          e.preventDefault();
          state.closeTradeModal();
          return;
        }
        if (state.isRulesModalOpen) {
          e.preventDefault();
          state.closeRulesModal();
          return;
        }
        if (state.game?.lastCard) {
          const cp = state.game.players[state.game.turnIndex];
          if (cp) {
            e.preventDefault();
            state.dispatch({ type: 'DISMISS_CARD', playerId: cp.id });
          }
          return;
        }
        return;
      }

      if (
        (e.code === 'KeyH' || e.key === '?') &&
        !state.isTradeModalOpen &&
        !state.isRulesModalOpen &&
        state.game
      ) {
        e.preventDefault();
        state.toggleHotkeysModal();
        return;
      }

      const { game, myPlayerId, movingToken } = state;
      if (
        !game ||
        state.isTradeModalOpen ||
        state.isRulesModalOpen ||
        state.isHotkeysModalOpen
      ) {
        return;
      }
      if (game.phase === 'GAME_OVER') return;

      if (e.code === 'KeyR') {
        e.preventDefault();
        state.toggleRentHeatmap();
        return;
      }

      // Avoid double-triggering if user explicitly focused a button and pressed Space/Enter
      if (
        (e.code === 'Space' || e.code === 'Enter') &&
        tag === 'BUTTON'
      ) {
        return;
      }

      const currentPlayer = game.players[game.turnIndex];
      const isHumanTurn = canControlPlayer(game, myPlayerId, currentPlayer);

      if (e.code === 'Space' || e.code === 'Enter') {
        if (movingToken) {
          e.preventDefault();
          state.finishTokenMovement();
          return;
        }

        if (!isHumanTurn) return;

        if (game.phase === 'TURN_ORDER_ROLL' && game.turnOrder) {
          e.preventDefault();
          if (!game.turnOrder.isFinalized) {
            state.dispatch({
              type: 'ROLL_TURN_ORDER',
              playerId: currentPlayer.id,
            });
          } else {
            state.dispatch({
              type: 'START_FIRST_TURN',
              playerId: currentPlayer.id,
            });
          }
          return;
        }

        if (game.phase === 'ROLL_DICE') {
          e.preventDefault();
          state.dispatch({ type: 'ROLL_DICE', playerId: currentPlayer.id });
          return;
        }

        if (game.phase === 'MANAGEMENT') {
          e.preventDefault();
          state.dispatch({ type: 'END_TURN', playerId: currentPlayer.id });
          return;
        }

        if (
          game.phase === 'DEBT_RESOLUTION' &&
          game.pendingDebt &&
          game.pendingDebt.debtorId === currentPlayer.id &&
          currentPlayer.balance >= game.pendingDebt.amount
        ) {
          e.preventDefault();
          state.dispatch({
            type: 'PAY_PENDING_DEBT',
            playerId: currentPlayer.id,
          });
          return;
        }
        return;
      }

      if (movingToken || !isHumanTurn) return;

      if (game.phase === 'BUY_DECISION') {
        const currentCell = getCellConfig(UKRAINE_BOARD, currentPlayer.position);
        if (
          e.code === 'KeyB' &&
          currentPlayer.balance >= (currentCell.price ?? 0)
        ) {
          e.preventDefault();
          state.dispatch({
            type: 'BUY_PROPERTY',
            playerId: currentPlayer.id,
          });
          return;
        }
        if (e.code === 'KeyA') {
          e.preventDefault();
          state.dispatch({
            type: 'DECLINE_PROPERTY',
            playerId: currentPlayer.id,
          });
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
