import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  Coins,
  Compass,
  Dices,
  Gavel,
  Handshake,
  Lock,
  Map,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

type RulesTab = 'basics' | 'board' | 'mechanics' | 'forbidden';

const TABS: {
  id: RulesTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: 'basics',
    label: 'Основи та хід',
    shortLabel: 'Основи',
    icon: Compass,
    accent: 'text-sky-400',
  },
  {
    id: 'board',
    label: 'Поле та клітинки',
    shortLabel: 'Клітинки',
    icon: Map,
    accent: 'text-emerald-400',
  },
  {
    id: 'mechanics',
    label: 'Торгівля й будівництво',
    shortLabel: 'Механіки',
    icon: Coins,
    accent: 'text-amber-400',
  },
  {
    id: 'forbidden',
    label: 'Чого НЕ МОЖНА',
    shortLabel: 'Заборони',
    icon: Ban,
    accent: 'text-rose-400',
  },
];

export const RulesModal: React.FC = () => {
  const { isRulesModalOpen, closeRulesModal } = useGameStore();
  const [activeTab, setActiveTab] = useState<RulesTab>('basics');

  useEffect(() => {
    if (!isRulesModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeRulesModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRulesModalOpen, closeRulesModal]);

  if (!isRulesModalOpen) return null;

  const currentTabIndex = TABS.findIndex((t) => t.id === activeTab);
  const nextTab =
    currentTabIndex >= 0 && currentTabIndex < TABS.length - 1
      ? TABS[currentTabIndex + 1]
      : null;

  return (
    <div
      onClick={closeRulesModal}
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm sm:text-lg text-white leading-tight">
                Правила гри «Монополія: Міста України»
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Як грати, що означають клітинки та які діють обмеження
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeRulesModal}
            title="Закрити (Esc)"
            className="text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 p-1.5 rounded-lg border border-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-2 sm:px-6 sm:py-2.5 bg-slate-950/60 border-b border-slate-800 shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border transition ${
                  isActive
                    ? tab.id === 'forbidden'
                      ? 'bg-rose-950/70 border-rose-500/60 text-rose-200 shadow'
                      : 'bg-slate-800 border-slate-600 text-white shadow'
                    : 'bg-slate-900/60 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${tab.accent}`} />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {/* TAB 1: BASICS */}
          {activeTab === 'basics' && (
            <>
              <div className="bg-gradient-to-r from-sky-950/70 to-indigo-950/60 border border-sky-700/40 rounded-xl p-3.5 sm:p-4">
                <div className="font-extrabold text-white text-sm sm:text-base mb-1">
                  🏆 Головна мета гри
                </div>
                <p className="text-slate-200">
                  Залишитися <strong>єдиним платоспроможним гравцем</strong> на полі.
                  Купуйте українські міста, транспортні вузли й підприємства, збирайте
                  повні кольорові групи (монополії), будуйте будинки та готелі, щоб
                  отримувати високу орендну плату (ренту) від суперників і довести їх до
                  банкрутства.
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-extrabold text-white text-sm sm:text-base flex items-center gap-2">
                  <Dices className="w-4 h-4 text-amber-400" />
                  Як проходить ваш хід (крок за кроком)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                    <div className="font-bold text-amber-300 mb-1">
                      1. Жеребкування та кидок кубиків
                    </div>
                    <p className="text-xs text-slate-300">
                      На старті партії всі кидають кубики на черговість: у кого більше — ходить першим, у кого менше — останнім. Далі у свій хід натискайте <strong>«Кинути кубики»</strong> для руху фішки по полю.
                    </p>
                  </div>

                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                    <div className="font-bold text-emerald-300 mb-1">
                      2. Дія клітинки
                    </div>
                    <p className="text-xs text-slate-300">
                      Якщо місто вільне — купіть його за номіналом або виставте на
                      аукціон. Якщо чуже — автоматично сплачується рента власнику. На
                      полях «Шанс» і «Скарбниця» виконується дія картки.
                    </p>
                  </div>

                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                    <div className="font-bold text-sky-300 mb-1">
                      3. Управління та обмін
                    </div>
                    <p className="text-xs text-slate-300">
                      До натискання «Завершити хід» ви можете будувати й продавати
                      будинки, закладати або викуповувати свої ділянки та пропонувати
                      угоди обміну іншим гравцям.
                    </p>
                  </div>

                  <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                    <div className="font-bold text-indigo-300 mb-1">
                      4. Правило «Дубля»
                    </div>
                    <p className="text-xs text-slate-300">
                      Якщо на обох кубиках випало однакове число (наприклад, 4+4), після
                      дій ви отримуєте <strong>ще один кидок</strong>! Але 3 дублі
                      поспіль відправляють просто у В’язницю.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2">
                <div className="font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Як керувати своїми містами в інтерфейсі
                </div>
                <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                  <li>
                    Натисніть на <strong>будь-яку клітинку на полі</strong> або на назву
                    міста у правій панелі <strong>«Гравці та Майно»</strong> — у центрі
                    дошки відкриється детальна картка цієї ділянки.
                  </li>
                  <li>
                    На картці свого міста під час вашого ходу з’являються кнопки:{' '}
                    <strong>«+Будинок / Готель»</strong>, <strong>«Продати»</strong> та{' '}
                    <strong>«Закласти у банк / Викупити»</strong>.
                  </li>
                  <li>
                    Партія <strong>зберігається автоматично</strong> після кожної дії, а
                    кнопкою <strong>JSON</strong> зверху можна завантажити файл
                    збереження.
                  </li>
                </ul>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                <div className="font-bold text-amber-300">
                  ⚙️ Додаткові налаштування перед стартом партії
                </div>
                <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                  <li>
                    <strong>Аукціони при відмові:</strong> якщо гравець не купує вільну
                    ділянку, її одразу розігрують на торгах між усіма гравцями.
                  </li>
                  <li>
                    <strong>×2 рента на монополії:</strong> власник усіх міст одного
                    кольору отримує подвійну базову ренту навіть без будинків.
                  </li>
                  <li>
                    <strong>Джекпот на Паркінгу:</strong> усі податки та штрафи банку
                    накопичуються в центрі й дістаються тому, хто стане на «Безкоштовне
                    паркування».
                  </li>
                  <li>
                    <strong>Купівля будинків:</strong> можна обрати класичний режим
                    (<strong>«На своєму ході будь-де»</strong> з рівномірною забудовою) або
                    режим <strong>«Тільки стоячи на полі»</strong> (будувати можна лише на
                    тому місті монополії, де зараз зупинилася ваша фішка).
                  </li>
                  <li>
                    <strong>Ліміт будівництва за хід:</strong> за замовчуванням на кожній
                    клітинці можна звести <strong>не більше 1 будинку за хід</strong>, або
                    обрати перед грою <strong>«Лише 1 за весь хід»</strong> чи{' '}
                    <strong>«Без ліміту за хід»</strong>.
                  </li>
                  <li>
                    <strong>Оренда у В’язниці:</strong> класичне правило (власник у
                    В’язниці продовжує збирати повну оренду) або{' '}
                    <strong>«Замороження оренди»</strong> (поки власник у В’язниці —
                    суперники зупиняються на його полях безкоштовно).
                  </li>
                  <li>
                    <strong>Ліміт обміну та закладені міста:</strong> за бажанням можна
                    обмежити торги до <strong>1 пропозиції + 1 зустрічної за хід</strong>{' '}
                    та заборонити або дозволити <strong>обмін/продаж закладених міст</strong>.
                  </li>
                  <li>
                    <strong>🎯 Бліц-драфт на старті:</strong> кожен гравець по черзі
                    самостійно обирає <strong>2 стартові міста</strong> перед першим
                    кидком кубиків (без миттєвої повної монополії на старті).
                  </li>
                  <li>
                    <strong>🏦 Банківський кредит (опція):</strong> 1 раз за партію
                    гравець може взяти екстрену позику <strong>+300 ₴</strong> у Банку —
                    вона автоматично погашається по <strong>75 ₴</strong> із зарплати на
                    наступних 5 проходженнях поля «СТАРТ».
                  </li>
                  <li>
                    <strong>⏳ Ліміт часу партії:</strong> можна встановити таймер
                    (20 / 30 / 45 / 60 хв) — по завершенню часу перемагає гравець із
                    найбільшим капіталом.
                  </li>
                  <li>
                    <strong>Корисні інструменти:</strong> наведення на «Кинути кубики»
                    підсвічує зону кидка (2–12), кнопка <strong>«🔥 Рента»</strong>{' '}
                    показує актуальну ренту на полі, <strong>«✨ Анімації»</strong>{' '}
                    вимикає ефекти й підсвітку для економії батареї, у вкладці «Журнал»
                    працює <strong>💬 чат</strong>, а в повну або вже розпочату
                    онлайн-кімнату можна зайти <strong>👁️ Спостерігачем</strong>.
                  </li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-amber-500/10 via-sky-500/10 to-emerald-500/10 border border-amber-400/35 rounded-xl p-3.5 space-y-2">
                <div className="font-extrabold text-amber-200 flex items-center gap-1.5">
                  <span>🌦️</span>
                  <span>Події сезону (опціональний режим)</span>
                </div>
                <p className="text-xs text-slate-300">
                  Якщо увімкнути <strong>«Події сезону»</strong> перед стартом партії,
                  починаючи з <strong>5-го ходу</strong> кожні <strong>8 ходів</strong>{' '}
                  активується випадкова подія на <strong>4 ходи</strong>, яка впливає на
                  всіх гравців (під час гри натисніть на банер події зверху, щоб
                  подивитися деталі):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2">
                    <div className="font-bold text-amber-300">🏖️ Туристичний сезон</div>
                    <div className="text-slate-300 text-[11px] mt-0.5">
                      Оренда на всіх вулицях і містах зростає на <strong>+25%</strong>.
                    </div>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2">
                    <div className="font-bold text-emerald-300">🏛️ Податкові канікули</div>
                    <div className="text-slate-300 text-[11px] mt-0.5">
                      Податки на полі («Доходи» та «Розкіш») знижено на <strong>-50%</strong>.
                    </div>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2">
                    <div className="font-bold text-sky-300">🏗️ Будівельний бум</div>
                    <div className="text-slate-300 text-[11px] mt-0.5">
                      Знижка <strong>-20%</strong> на будівництво будинків і готелів.
                    </div>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2">
                    <div className="font-bold text-indigo-300">🚆 Транспортний бум</div>
                    <div className="text-slate-300 text-[11px] mt-0.5">
                      Оренда на вокзалах, портах та інфраструктурі зростає на <strong>+50%</strong>.
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: BOARD & CELLS */}
          {activeTab === 'board' && (
            <div className="space-y-3">
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                <div className="font-extrabold text-white mb-1 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-sky-400" />
                  🏙️ Міста України (22 вулиці у 8 кольорових групах)
                </div>
                <p className="text-xs text-slate-300">
                  Кожна кольорова група складається з <strong>2 або 3 міст</strong> (від
                  коричневих Ужгорода й Чернівців до темно-синіх Буковеля й Києва). Коли
                  ви збираєте всі міста одного кольору — це <strong>Монополія</strong>:
                  базова рента подвоюється (за увімкненої опції), і відкривається
                  будівництво будинків та готелів, що збільшують ренту в десятки разів.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                  <div className="font-bold text-amber-300 mb-1">
                    🚆 Транспортні вузли (4 по 200 ₴)
                  </div>
                  <p className="text-xs text-slate-300 mb-2">
                    Київ-Пасажирський, Львівський вокзал, Одеський порт та Аеропорт
                    «Бориспіль». На них не будують будинки, а рента залежить від того,
                    скількома вузлами ви володієте:
                  </p>
                  <div className="grid grid-cols-2 gap-1 text-[11px] bg-slate-900 p-2 rounded-lg border border-slate-800">
                    <span>1 вузол: <strong>25 ₴</strong></span>
                    <span>2 вузли: <strong>50 ₴</strong></span>
                    <span>3 вузли: <strong>100 ₴</strong></span>
                    <span className="text-amber-300">4 вузли: <strong>200 ₴</strong></span>
                  </div>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                  <div className="font-bold text-emerald-300 mb-1">
                    ⚡ Інфраструктура (2 по 150 ₴)
                  </div>
                  <p className="text-xs text-slate-300 mb-2">
                    Підприємства <strong>«Укренерго»</strong> та{' '}
                    <strong>«Водоканал»</strong>. Орендна плата залежить від суми очок на
                    кубиках, з якою суперник прийшов на клітинку:
                  </p>
                  <div className="space-y-1 text-[11px] bg-slate-900 p-2 rounded-lg border border-slate-800">
                    <div>
                      • Володієте 1 підприємством: <strong>сума кубиків × 4 ₴</strong>
                    </div>
                    <div className="text-emerald-300">
                      • Володієте обома: <strong>сума кубиків × 10 ₴</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  <div className="font-bold text-white mb-1">
                    🏁 Поле «СТАРТ» (+200 ₴)
                  </div>
                  <p className="text-xs text-slate-300">
                    Щоразу, коли ви проходите або стаєте на «СТАРТ», рухаючись вперед,
                    Банк виплачує вам зарплату <strong>+200 ₴</strong>.
                  </p>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  <div className="font-bold text-white mb-1">
                    🃏 «Шанс» та «Скарбниця»
                  </div>
                  <p className="text-xs text-slate-300">
                    Випадкові картки подій: грошові премії чи податки, переїзд до інших
                    міст, подарунки від гравців, плата за ремонт будівель або картка
                    безкоштовного виходу з В’язниці.
                  </p>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  <div className="font-bold text-white mb-1">
                    💸 Податкові клітинки та Паркінг
                  </div>
                  <p className="text-xs text-slate-300">
                    «Податок на доходи» (<strong>200 ₴</strong>) і «Податок на розкіш» (
                    <strong>100 ₴</strong>) сплачуються Банку. «Безкоштовне паркування» —
                    безпечна клітинка (або зрив банку податків, якщо увімкнено Джекпот).
                  </p>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  <div className="font-bold text-white mb-1">
                    🚔 В’язниця / Екскурсія та «Ідіть до в’язниці»
                  </div>
                  <p className="text-xs text-slate-300">
                    Якщо ви просто прийшли на клітинку №10 за кубиками — це безпечна{' '}
                    <strong>екскурсія</strong>. А от клітинка №30 («Ідіть до в’язниці»),
                    картка арешту або 3 дублі поспіль саджають вас під арешт.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MECHANICS */}
          {activeTab === 'mechanics' && (
            <div className="space-y-3">
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                <div className="font-bold text-amber-300 mb-1 flex items-center gap-2">
                  <Gavel className="w-4 h-4" />
                  Купівля ділянок та Аукціони
                </div>
                <p className="text-xs text-slate-300">
                  Ставши на вільну ділянку, ви можете купити її за вказаною ціною. Якщо
                  ви натиснете <strong>«На аукціон»</strong> (або не маєте грошей на
                  повну ціну), починаються торги від <strong>10 ₴</strong>. Гравці по
                  черзі піднімають ставку (+10, +25 або +50 ₴) або натискають «Пас». У
                  торгах беруть участь усі платоспроможні гравці — включно з тим, хто
                  відмовився купувати за номіналом!
                </p>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                <div className="font-bold text-emerald-300 mb-1 flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  Будівництво та продаж будинків і готелів
                </div>
                <p className="text-xs text-slate-300">
                  Маючи повну незакладену кольорову групу, будуйте на кожному місті до{' '}
                  <strong>4 будинків</strong> (або до <strong>3 будинків</strong> у режимі
                  «⚡ Швидка партія»), а наступним кроком — <strong>Готель</strong>.
                  У резерві Банку всього <strong>32 будинки</strong>{' '}
                  та <strong>12 готелів</strong>. За потреби фінансової готівки будівлі
                  можна продати назад у Банк за <strong>50% їхньої вартості</strong>.
                </p>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                <div className="font-bold text-sky-300 mb-1 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Застава майна у Банк та викуп
                </div>
                <p className="text-xs text-slate-300">
                  Будь-яку незабудовану ділянку можна закласти у Банк і миттєво отримати{' '}
                  <strong>50% її номінальної ціни</strong>. Поки ділянка під заставою,
                  вона залишається вашою, але не приносить ренти. Щоб знову отримувати
                  ренту й будувати, викупіть її із застави за{' '}
                  <strong>суму застави + 10% комісії</strong>.
                </p>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
                <div className="font-bold text-indigo-300 mb-1 flex items-center gap-2">
                  <Handshake className="w-4 h-4" />
                  Обмін між гравцями (Торгівля)
                </div>
                <p className="text-xs text-slate-300">
                  Кнопка <strong>«Обмін»</strong> відкриває конструктор угоди: ви можете
                  запропонувати іншому гравцю або боту будь-яку комбінацію вільних
                  від забудови ділянок, готівки та <strong>карток виходу з В’язниці</strong>.
                  Отримувач може прийняти угоду, відхилити або натиснути{' '}
                  <strong>«Зустрічна»</strong>, щоб змінити умови й надіслати зустрічну
                  пропозицію. Боти також самі пропонують вигідні обміни та вміють торгуватися
                  зустрічними офертами.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  <div className="font-bold text-amber-300 mb-1">
                    🔓 Як вийти з В’язниці
                  </div>
                  <ul className="text-xs text-slate-300 space-y-1 list-disc list-inside">
                    <li>Сплатити штраф <strong>50 ₴</strong> перед кидком і походити.</li>
                    <li>Використати картку безкоштовного виходу (якщо є).</li>
                    <li>
                      Спробувати викинути <strong>дубль</strong> (до 3 ходів; на 3-тю
                      невдачу стягується 50 ₴ і ви виходите).
                    </li>
                  </ul>
                </div>

                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  <div className="font-bold text-rose-300 mb-1">
                    ⚠️ Борги та Банкрутство
                  </div>
                  <p className="text-xs text-slate-300">
                    Якщо готівки не вистачає на оплату ренти чи податку, продайте
                    будинки, закладіть ділянки або проведіть обмін. Якщо активів не
                    вистачає — оголошується <strong>Банкрутство</strong>: при боргу
                    гравцеві всі ваші ділянки й решта коштів переходять йому, а при
                    боргу Банку — міста знову стають вільними.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FORBIDDEN / WHAT YOU CANNOT DO */}
          {activeTab === 'forbidden' && (
            <div className="space-y-3">
              <div className="bg-rose-950/40 border border-rose-500/40 rounded-xl p-3.5 flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-rose-200 text-sm">
                    Чого НЕ МОЖНА робити у грі (та чому кнопка може бути неактивною)
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Движок гри суворо контролює класичні правила «Монополії». Ось повний
                    перелік заборон та обмежень:
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {[
                  {
                    title: 'Не можна будувати без повної незакладеної монополії',
                    desc: 'Ставити будинки дозволено лише тоді, коли ви володієте ВСІМА містами одного кольору і жодне з них не перебуває під заставою. На вокзалах/портах та підприємствах («Укренерго», «Водоканал») будувати не можна взагалі.',
                  },
                  {
                    title: 'Обмеження режиму та ліміту будівництва за хід',
                    desc: 'За замовчуванням на одній клітинці не можна будувати більше 1 будинку за хід (або більше 1 будинку на все поле, якщо обрано режим «Лише 1 за весь хід»). Також у режимі «На своєму ході будь-де» діє рівномірна забудова (різниця між містами групи — не більше 1 будинку), а в режимі «Тільки стоячи на полі» будувати можна лише там, де зараз стоїть ваша фішка.',
                  },
                  {
                    title: 'Не можна закладати або обмінювати міста із забудованої групи',
                    desc: 'Якщо хоча б на одній вулиці певного кольору стоїть будинок чи готель, жодне місто цього кольору не можна закласти у банк або передати в угоді обміну іншому гравцю. Спочатку продайте всі будівлі цієї групи.',
                  },
                  {
                    title: 'Не можна отримувати ренту із закладеної ділянки',
                    desc: 'Поки місто, вокзал чи підприємство закладене у банк, суперники зупиняються на ньому безкоштовно (рента — 0 ₴).',
                  },
                  {
                    title: 'Не можна купувати чи будувати «в борг» (у мінус)',
                    desc: 'Ви не можете купити ділянку, зробити ставку на аукціоні, збудувати будинок чи запропонувати в обміні більше грошей, ніж є у вас на руках. (Втім, під час вирішення купівлі дозволено спершу закласти інше своє майно або продати будинок, щоб зібрати потрібну суму!).',
                  },
                  {
                    title: 'Не можна ставити більше 1 готелю або перевищувати резерв Банку',
                    desc: 'Вершина розвитку міста — 1 готель (5-й рівень після 4 будинків). Якщо у Банку закінчилися вільні фігурки (усього 32 будинки та 12 готелів), нове будівництво тимчасово неможливе, доки хтось не продасть або не покращить свої будівлі.',
                  },
                  {
                    title: 'Не можна безкарно викинути 3 дублі поспіль',
                    desc: 'Третій дубль поспіль вважається «перевищенням швидкості» — хід одразу переривається, і фішка вирушає просто до В’язниці.',
                  },
                  {
                    title: 'Не можна отримати +200 ₴ за «СТАРТ» під час арешту та сидіти у В’язниці вічно',
                    desc: 'Вирушаючи у В’язницю, ви не проходите «СТАРТ» і не отримуєте зарплату. Сидіти у В’язниці довше 3 ходів не можна — після 3-ї невдалої спроби викинути дубль стягується обов’язковий штраф 50 ₴. Оренда зі своїх міст у В’язниці залежить від налаштування партії: у класичному режимі вона збирається повністю, а в режимі «Замороження оренди» тимчасово блокується (0 ₴) до виходу на волю.',
                  },
                  {
                    title: 'Не можна завершити хід із непогашеним боргом або діяти в чужий хід',
                    desc: 'Поки висить несплачений рахунок (рента, податок, картка), кнопка завершення ходу недоступна — треба або зібрати кошти продажем/заставою/обміном і сплатити борг, або оголосити банкрутство. Будувати й викуповувати заставу можна тільки у свій хід.',
                  },
                ].map((rule, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-950/65 border border-slate-800 rounded-xl p-3 flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 font-extrabold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      ✕
                    </span>
                    <div>
                      <div className="font-bold text-white text-xs sm:text-sm">
                        {rule.title}
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">{rule.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="text-[11px] text-slate-400 hidden sm:block">
            Розділ {currentTabIndex + 1} з {TABS.length} • Натисніть Esc, щоб закрити
          </div>
          <div className="flex items-center gap-2 ml-auto">
            {nextTab && (
              <button
                type="button"
                onClick={() => setActiveTab(nextTab.id)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              >
                Далі: {nextTab.shortLabel}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={closeRulesModal}
              className="px-5 py-2 rounded-xl text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-slate-950 transition"
            >
              Зрозуміло
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
