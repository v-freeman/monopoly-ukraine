import React from 'react';
import { Keyboard, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

interface HotkeyRow {
  keys: string[];
  description: string;
}

const HOTKEY_SECTIONS: { title: string; items: HotkeyRow[] }[] = [
  {
    title: 'Керування ходом',
    items: [
      {
        keys: ['Space', 'Enter'],
        description:
          'Кинути кубики, пропустити рух фішки, сплатити борг або завершити хід',
      },
      {
        keys: ['B'],
        description: 'Купити вільну ділянку',
      },
      {
        keys: ['A'],
        description: 'Відмовитися від покупки (Аукціон / Пас)',
      },
    ],
  },
  {
    title: 'Інтерфейс і підказки',
    items: [
      {
        keys: ['R'],
        description: 'Увімкнути / вимкнути теплову карту ренти на полі',
      },
      {
        keys: ['H', '?'],
        description: 'Відкрити або закрити це вікно гарячих клавіш',
      },
      {
        keys: ['Esc'],
        description: 'Закрити відкрите вікно або картку «Шанс» / «Скарб»',
      },
    ],
  },
];

export const HotkeysModal: React.FC = () => {
  const isOpen = useGameStore((s) => s.isHotkeysModalOpen);
  const closeHotkeysModal = useGameStore((s) => s.closeHotkeysModal);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={closeHotkeysModal}
    >
      <div
        className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Гарячі клавіші
            </h2>
          </div>
          <button
            type="button"
            onClick={closeHotkeysModal}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
            title="Закрити (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {HOTKEY_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {section.title}
              </div>
              <div className="space-y-1.5">
                {section.items.map((item) => (
                  <div
                    key={item.keys.join('+')}
                    className="flex items-center justify-between gap-3 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2"
                  >
                    <span className="text-xs text-slate-200 leading-snug">
                      {item.description}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, idx) => (
                        <React.Fragment key={k}>
                          {idx > 0 && (
                            <span className="text-[10px] text-slate-500">/</span>
                          )}
                          <kbd className="min-w-[26px] text-center px-1.5 py-0.5 text-[11px] font-extrabold text-amber-200 bg-slate-800 border border-slate-600/80 rounded-md shadow-sm">
                            {k}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="text-[11px] text-slate-400 bg-sky-950/30 border border-sky-800/40 rounded-xl px-3 py-2 text-center">
            Клавіші працюють незалежно від української чи англійської розкладки.
          </div>
        </div>
      </div>
    </div>
  );
};
