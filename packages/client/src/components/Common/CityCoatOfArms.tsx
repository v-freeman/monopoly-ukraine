import React from 'react';

interface CityCoatOfArmsProps {
  cellId: number;
  className?: string;
}

const SHIELD_PATH =
  'M 6 4 H 34 V 23 C 34 32 26 38.5 20 42 C 14 38.5 6 32 6 23 Z';

function renderEmblem(cellId: number): React.ReactNode {
  switch (cellId) {
    case 1: // Ужгород — синій щит, золота виноградна лоза з гронами
      return (
        <>
          <path d={SHIELD_PATH} fill="#1d4ed8" />
          <path
            d="M 20 35 V 17 M 20 26 C 14 25 12 19 14 14 M 20 26 C 26 25 28 19 26 14"
            stroke="#facc15"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="14" cy="21" r="2.1" fill="#fde047" />
          <circle cx="12" cy="24" r="1.9" fill="#facc15" />
          <circle cx="15" cy="24.5" r="1.8" fill="#eab308" />
          <circle cx="26" cy="21" r="2.1" fill="#fde047" />
          <circle cx="28" cy="24" r="1.9" fill="#facc15" />
          <circle cx="25" cy="24.5" r="1.8" fill="#eab308" />
          <circle cx="20" cy="13" r="2.4" fill="#fde047" />
        </>
      );

    case 3: // Чернівці — червоний щит, срібна брама, золотий вінок
      return (
        <>
          <path d={SHIELD_PATH} fill="#b91c1c" />
          <path
            d="M 11 15 H 29 V 30 H 24 V 22 C 24 19.5 16 19.5 16 22 V 30 H 11 Z"
            fill="#e2e8f0"
          />
          <path d="M 11 12 H 15 V 15 H 11 Z M 18 11 H 22 V 15 H 18 Z M 25 12 H 29 V 15 H 25 Z" fill="#f8fafc" />
          <path
            d="M 10 34 Q 15 31 20 34 Q 25 37 30 34"
            stroke="#93c5fd"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="20" cy="25" r="2.2" fill="#facc15" />
        </>
      );

    case 6: // Тернопіль — синій щит, срібний замок, золота зірка і півмісяць (Леліва)
      return (
        <>
          <path d={SHIELD_PATH} fill="#1e40af" />
          <path
            d="M 12 22 H 28 V 33 H 12 Z M 12 18 H 15 V 22 H 12 Z M 18.5 17 H 21.5 V 22 H 18.5 Z M 25 18 H 28 V 22 H 25 Z"
            fill="#f1f5f9"
          />
          <rect x="18" y="26" width="4" height="7" rx="1.5" fill="#1e3a8a" />
          <path
            d="M 15 12 A 5 5 0 0 0 25 12 A 4 4 0 0 1 15 12 Z"
            fill="#facc15"
          />
          <circle cx="20" cy="10.5" r="2" fill="#fde047" />
        </>
      );

    case 8: // Луцьк — червоний щит, золотий сонячний хрест і корона
      return (
        <>
          <path d={SHIELD_PATH} fill="#dc2626" />
          <path
            d="M 13 13 L 15 9 L 20 12 L 25 9 L 27 13 Z"
            fill="#facc15"
          />
          <rect x="18" y="15" width="4" height="19" rx="1" fill="#fde047" />
          <rect x="11" y="21" width="18" height="4" rx="1" fill="#fde047" />
          <circle cx="20" cy="23" r="3" fill="#ffffff" />
        </>
      );

    case 9: // Івано-Франківськ — синій щит, срібна фортеця з 3 вежами
      return (
        <>
          <path d={SHIELD_PATH} fill="#2563eb" />
          <path
            d="M 10 20 H 30 V 33 H 24 V 25 C 24 22.5 16 22.5 16 25 V 33 H 10 Z"
            fill="#e2e8f0"
          />
          <rect x="11" y="13" width="4.5" height="7" fill="#f8fafc" />
          <rect x="17.7" y="10" width="4.6" height="10" fill="#f8fafc" />
          <rect x="24.5" y="13" width="4.5" height="7" fill="#f8fafc" />
          <path d="M 17 29 L 20 24 L 23 29 Z" fill="#facc15" />
        </>
      );

    case 11: // Вінниця — червоний щит, срібний роздвоєний хрест і 2 схрещені шаблі
      return (
        <>
          <path d={SHIELD_PATH} fill="#dc2626" />
          <path
            d="M 20 9 V 22 M 14 14 H 26 M 20 22 L 15 26 M 20 22 L 25 26"
            stroke="#f8fafc"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 12 34 L 28 24 M 28 34 L 12 24"
            stroke="#fde047"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      );

    case 13: // Полтава — малиновий щит, золотий лук зі стрілою та 4 зірки
      return (
        <>
          <path d={SHIELD_PATH} fill="#9f1239" />
          <path
            d="M 13 21 Q 20 12 27 21"
            stroke="#facc15"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
          <path d="M 13 21 L 27 21" stroke="#fde047" strokeWidth="1.2" />
          <path
            d="M 20 11 V 34 M 17 30 L 20 34 L 23 30"
            stroke="#facc15"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="13" cy="12" r="1.7" fill="#fde047" />
          <circle cx="27" cy="12" r="1.7" fill="#fde047" />
          <circle cx="13" cy="30" r="1.7" fill="#fde047" />
          <circle cx="27" cy="30" r="1.7" fill="#fde047" />
        </>
      );

    case 14: // Чернігів — срібний щит, чорний коронований орел із золотим хрестом
      return (
        <>
          <path d={SHIELD_PATH} fill="#f1f5f9" />
          <path
            d="M 20 12 L 12 18 L 15 23 L 17 21 L 16 31 L 20 27 L 24 31 L 23 21 L 25 23 L 28 18 Z"
            fill="#1e293b"
          />
          <path d="M 17 9 L 20 11.5 L 23 9 L 22.5 12 H 17.5 Z" fill="#eab308" />
          <path
            d="M 25 22 L 30 14 M 26.5 15.5 L 29.5 17.5"
            stroke="#eab308"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      );

    case 16: // Миколаїв — синій щит, золотий вітрильник на хвилях і митра
      return (
        <>
          <path d={SHIELD_PATH} fill="#1d4ed8" />
          <ellipse cx="20" cy="11" rx="4.5" ry="3.2" fill="#facc15" />
          <path d="M 14 27 H 26 L 24 31 H 16 Z" fill="#facc15" />
          <path d="M 20 16 V 27 M 20 17 L 26 24 H 20 Z M 19 18 L 14 24 H 19 Z" fill="#fef08a" stroke="#facc15" strokeWidth="1" />
          <path
            d="M 10 34 Q 15 32 20 34 Q 25 36 30 34"
            stroke="#93c5fd"
            strokeWidth="2.2"
            fill="none"
          />
        </>
      );

    case 18: // Херсон — синій щит, золота фортечна брама і 2 схрещені якорі
      return (
        <>
          <path d={SHIELD_PATH} fill="#1e40af" />
          <path
            d="M 12 12 H 28 V 22 H 23 V 16 C 23 14.5 17 14.5 17 16 V 22 H 12 Z"
            fill="#facc15"
          />
          <path
            d="M 13 33 L 27 24 M 27 33 L 13 24"
            stroke="#fde047"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="20" cy="28.5" r="2" fill="#f59e0b" />
        </>
      );

    case 19: // Запоріжжя — зелено-малиновий щит, рушниці та лук зі стрілами
      return (
        <>
          <path d={SHIELD_PATH} fill="#9f1239" />
          <path d="M 6 4 H 34 V 21 H 6 Z" fill="#15803d" />
          <path
            d="M 12 18 L 28 8 M 28 18 L 12 8"
            stroke="#fde047"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 13 28 Q 20 21 27 28"
            stroke="#facc15"
            strokeWidth="2.2"
            fill="none"
          />
          <path
            d="M 20 22 V 36 M 16 25 L 20 35 L 24 25"
            stroke="#fde047"
            strokeWidth="1.6"
            fill="none"
          />
        </>
      );

    case 21: // Суми — срібний щит, три чорно-золоті суми
      return (
        <>
          <path d={SHIELD_PATH} fill="#f1f5f9" />
          {[
            [14, 15],
            [26, 15],
            [20, 28],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <rect
                x={cx - 4.2}
                y={cy - 3.5}
                width="8.4"
                height="7.5"
                rx="2"
                fill="#1e293b"
                stroke="#d97706"
                strokeWidth="1.2"
              />
              <path
                d={`M ${cx - 4} ${cy - 1} L ${cx} ${cy + 1.5} L ${cx + 4} ${cy - 1}`}
                stroke="#facc15"
                strokeWidth="1.2"
                fill="none"
              />
            </g>
          ))}
        </>
      );

    case 23: // Черкаси — синій верх (козак) і червоний низ (срібний кінь)
      return (
        <>
          <path d={SHIELD_PATH} fill="#b91c1c" />
          <path d="M 6 4 H 34 V 22 H 6 Z" fill="#1d4ed8" />
          <circle cx="20" cy="10" r="2.4" fill="#fde047" />
          <path
            d="M 15 19 L 20 12.5 L 25 19 Z M 13 13 L 27 16"
            fill="#ef4444"
            stroke="#fde047"
            strokeWidth="1.4"
          />
          <path
            d="M 13 31 C 15 26 23 25 27 28 L 26 33 M 16 31 L 14 35 M 23 30 L 24 35"
            stroke="#f8fafc"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </>
      );

    case 24: // Кривий Ріг — зелено-червоний щит і золота козацька порохівниця
      return (
        <>
          <path d={SHIELD_PATH} fill="#dc2626" />
          <path d="M 6 4 H 20 V 42 C 14 38.5 6 32 6 23 Z" fill="#16a34a" />
          <path
            d="M 14 14 C 15 24 21 30 28 31 C 25 25 22 19 19 13 Z"
            fill="#facc15"
            stroke="#78350f"
            strokeWidth="1.1"
          />
          <circle cx="16.5" cy="12" r="2" fill="#fde047" />
          <circle cx="25" cy="14" r="2.2" fill="#f8fafc" />
        </>
      );

    case 26: // Ялта — синьо-малиновий щит, золоте сонце, пальмова гілка й море
      return (
        <>
          <path d={SHIELD_PATH} fill="#be123c" />
          <path d="M 6 4 H 20 V 42 C 14 38.5 6 32 6 23 Z" fill="#0284c7" />
          <circle cx="20" cy="14" r="5" fill="#facc15" />
          <path
            d="M 11 29 Q 15.5 26 20 29 Q 24.5 32 29 29"
            stroke="#e0f2fe"
            strokeWidth="2.2"
            fill="none"
          />
          <path
            d="M 13 24 L 27 20"
            stroke="#fde047"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      );

    case 27: // Маріуполь — срібно-синій щит, золотий якір і ківш металургів
      return (
        <>
          <path d={SHIELD_PATH} fill="#1d4ed8" />
          <path d="M 6 4 H 34 V 20 H 6 Z" fill="#e2e8f0" />
          <path d="M 15 9 H 25 L 23 17 H 17 Z" fill="#ea580c" />
          <path
            d="M 20 19 V 35 M 14 23 H 26 M 13 30 Q 20 38 27 30"
            stroke="#facc15"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        </>
      );

    case 29: // Дніпро — синій щит, схрещені шабля й стріла та 3 золоті зірки
      return (
        <>
          <path d={SHIELD_PATH} fill="#1d4ed8" />
          <circle cx="14" cy="11.5" r="2" fill="#facc15" />
          <circle cx="20" cy="9.5" r="2.3" fill="#fde047" />
          <circle cx="26" cy="11.5" r="2" fill="#facc15" />
          <path
            d="M 12 32 L 28 18 M 28 32 L 12 18"
            stroke="#f8fafc"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M 25 18 H 28 V 21"
            stroke="#fde047"
            strokeWidth="2"
            fill="none"
          />
        </>
      );

    case 31: // Харків — зелений щит, ріг достатку та кадуцей
      return (
        <>
          <path d={SHIELD_PATH} fill="#15803d" />
          <path
            d="M 12 31 L 27 13 M 27 31 L 13 13"
            stroke="#facc15"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="26" cy="14" r="3" fill="#fde047" />
          <circle cx="14" cy="14" r="2.2" fill="#f8fafc" />
          <circle cx="20" cy="22" r="2.2" fill="#fef08a" />
        </>
      );

    case 32: // Одеса — червоний щит, срібний якір-кішка та золота зірка
      return (
        <>
          <path d={SHIELD_PATH} fill="#dc2626" />
          <circle cx="20" cy="10" r="2.4" fill="#facc15" />
          <path
            d="M 20 14 V 35 M 14 29 Q 20 37 26 29 M 16 26 Q 20 33 24 26"
            stroke="#f8fafc"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="20" cy="15.5" r="2" fill="none" stroke="#f8fafc" strokeWidth="1.6" />
        </>
      );

    case 34: // Львів — синій щит, золота міська брама з 3 вежами і левом
      return (
        <>
          <path d={SHIELD_PATH} fill="#1d4ed8" />
          <path
            d="M 10 18 H 30 V 33 H 24 V 24 C 24 21 16 21 16 24 V 33 H 10 Z"
            fill="#facc15"
          />
          <rect x="11" y="12" width="4.5" height="6" fill="#fde047" />
          <rect x="17.7" y="9" width="4.6" height="9" fill="#fde047" />
          <rect x="24.5" y="12" width="4.5" height="6" fill="#fde047" />
          <circle cx="20" cy="28" r="2.6" fill="#f59e0b" />
        </>
      );

    case 37: // Буковель — темно-синій щит, засніжені Карпати, смерека й сонце
      return (
        <>
          <path d={SHIELD_PATH} fill="#1e3a8a" />
          <circle cx="26" cy="11.5" r="3.2" fill="#facc15" />
          <path d="M 7 31 L 16 15 L 25 31 Z" fill="#0f766e" />
          <path d="M 16 33 L 24 18 L 33 33 Z" fill="#0d9488" />
          <path d="M 13.5 19.5 L 16 15 L 18.5 19.5 Z M 22 21.8 L 24 18 L 26 21.8 Z" fill="#f8fafc" />
        </>
      );

    case 39: // Київ — синій щит, золотий Архангел Михаїл із крилами та мечем
      return (
        <>
          <path d={SHIELD_PATH} fill="#1d4ed8" />
          {/* Wings */}
          <path
            d="M 20 17 L 10 12 L 12 22 Z M 20 17 L 30 12 L 28 22 Z"
            fill="#f8fafc"
          />
          {/* Halo & Head */}
          <circle cx="20" cy="11.5" r="2.7" fill="#facc15" />
          {/* Tunic & Sword */}
          <path d="M 17 15 H 23 L 24.5 32 H 15.5 Z" fill="#fde047" />
          <path
            d="M 11 26 L 17 17"
            stroke="#f97316"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="25.5" cy="24" rx="2.6" ry="4" fill="#ef4444" stroke="#facc15" strokeWidth="1" />
        </>
      );

    default:
      return <path d={SHIELD_PATH} fill="#334155" />;
  }
}

const CityCoatOfArmsInner: React.FC<CityCoatOfArmsProps> = ({
  cellId,
  className = 'w-5 h-5',
}) => {
  return (
    <svg
      viewBox="0 0 40 46"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {renderEmblem(cellId)}
      <path
        d={SHIELD_PATH}
        fill="none"
        stroke="#facc15"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const CityCoatOfArms = React.memo(CityCoatOfArmsInner);
