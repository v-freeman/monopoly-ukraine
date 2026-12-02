import React, { useEffect, useState } from 'react';
import {
  COLOR_GROUP_META,
  isTradableProperty,
  UKRAINE_BOARD,
} from '@monopoly/shared';
import { Handshake, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export const TradeModal: React.FC = () => {
  const {
    game,
    isTradeModalOpen,
    tradePartnerId,
    closeTradeModal,
    dispatch,
  } = useGameStore();

  const [partnerId, setPartnerId] = useState<string>('');
  const [offerCash, setOfferCash] = useState<number>(0);
  const [requestCash, setRequestCash] = useState<number>(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);

  useEffect(() => {
    if (!game || !isTradeModalOpen) return;
    const activePlayer = game.players[game.turnIndex];
    const validPartners = game.players.filter(
      (p) => !p.isBankrupt && p.id !== activePlayer.id
    );
    const initialPartner =
      tradePartnerId && validPartners.some((p) => p.id === tradePartnerId)
        ? tradePartnerId
        : validPartners[0]?.id ?? '';
    setPartnerId(initialPartner);
    setOfferCash(0);
    setRequestCash(0);
    setOfferProps([]);
    setRequestProps([]);
  }, [game, isTradeModalOpen, tradePartnerId]);

  if (!game || !isTradeModalOpen) return null;

  const me = game.players[game.turnIndex];
  const partners = game.players.filter((p) => !p.isBankrupt && p.id !== me.id);
  const partner = partners.find((p) => p.id === partnerId);

  const myTradableCells = UKRAINE_BOARD.cells.filter((c) =>
    isTradableProperty(game, UKRAINE_BOARD, me.id, c.id)
  );
  const partnerTradableCells = partner
    ? UKRAINE_BOARD.cells.filter((c) =>
        isTradableProperty(game, UKRAINE_BOARD, partner.id, c.id)
      )
    : [];

  const toggleProp = (
    list: number[],
    setter: React.Dispatch<React.SetStateAction<number[]>>,
    cellId: number
  ) => {
    setter(
      list.includes(cellId)
        ? list.filter((id) => id !== cellId)
        : [...list, cellId]
    );
  };

  const canSubmit =
    Boolean(partner) &&
    (offerCash > 0 ||
      requestCash > 0 ||
      offerProps.length > 0 ||
      requestProps.length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner || !canSubmit) return;
    dispatch({
      type: 'PROPOSE_TRADE',
      playerId: me.id,
      offer: {
        toPlayerId: partner.id,
        offerCash,
        requestCash,
        offerPropertyIds: offerProps,
        requestPropertyIds: requestProps,
        offerJailCards: 0,
        requestJailCards: 0,
      },
    });
    closeTradeModal();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
          <h3 className="font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
            <Handshake className="w-5 h-5 text-sky-400" />
            Конструктор угоди обміну
          </h3>
          <button
            type="button"
            onClick={closeTradeModal}
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Partner Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">
              Партнер для угоди:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {partners.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPartnerId(p.id);
                    setRequestProps([]);
                    setRequestCash(0);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                    p.id === partnerId
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {p.name} ({p.balance} ₴)
                </button>
              ))}
            </div>
          </div>

          {partner && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Left: My Offer */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-3">
                <div className="font-bold text-sm text-white">
                  Ви віддаєте ({me.name})
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">
                    Готівка (макс. {me.balance} ₴):
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={me.balance}
                    step={10}
                    value={offerCash}
                    onChange={(e) =>
                      setOfferCash(
                        Math.min(me.balance, Math.max(0, Number(e.target.value)))
                      )
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold text-emerald-400"
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    Ваші вільні від забудови міста:
                  </div>
                  {myTradableCells.length === 0 ? (
                    <div className="text-xs text-slate-500 italic">
                      Немає доступних ділянок
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pt-1">
                      {myTradableCells.map((c) => {
                        const selected = offerProps.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              toggleProp(offerProps, setOfferProps, c.id)
                            }
                            style={{
                              borderLeftColor: c.group
                                ? COLOR_GROUP_META[c.group].hex
                                : '#64748b',
                            }}
                            className={`text-xs px-2 py-1 rounded border border-l-4 font-semibold transition ${
                              selected
                                ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            {c.name} ({c.price}₴)
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Partner Request */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-3">
                <div className="font-bold text-sm text-white">
                  Ви просите у {partner.name}
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">
                    Готівка (макс. {partner.balance} ₴):
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={partner.balance}
                    step={10}
                    value={requestCash}
                    onChange={(e) =>
                      setRequestCash(
                        Math.min(
                          partner.balance,
                          Math.max(0, Number(e.target.value))
                        )
                      )
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold text-emerald-400"
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-slate-400">
                    Ділянки {partner.name}:
                  </div>
                  {partnerTradableCells.length === 0 ? (
                    <div className="text-xs text-slate-500 italic">
                      Немає доступних ділянок
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pt-1">
                      {partnerTradableCells.map((c) => {
                        const selected = requestProps.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              toggleProp(requestProps, setRequestProps, c.id)
                            }
                            style={{
                              borderLeftColor: c.group
                                ? COLOR_GROUP_META[c.group].hex
                                : '#64748b',
                            }}
                            className={`text-xs px-2 py-1 rounded border border-l-4 font-semibold transition ${
                              selected
                                ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            {c.name} ({c.price}₴)
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex justify-end gap-2">
          <button
            type="button"
            onClick={closeTradeModal}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700"
          >
            Скасувати
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="px-5 py-2 rounded-xl text-xs font-extrabold bg-sky-500 hover:bg-sky-400 disabled:opacity-35 text-slate-950"
          >
            Надіслати пропозицію
          </button>
        </div>
      </form>
    </div>
  );
};
