import React, { useId } from 'react';

export interface PlayerToken3DProps {
  avatar: string;
  color: string;
  variant?: 'pawn' | 'badge';
  isMoving?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(normalized, 16);
  if (Number.isNaN(num)) return [59, 130, 246];
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const t = Math.max(0, Math.min(1, weightB));
  const r = Math.round(r1 * (1 - t) + r2 * t);
  const g = Math.round(g1 * (1 - t) + g2 * t);
  const b = Math.round(b1 * (1 - t) + b2 * t);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const SportsCoupeGroup: React.FC<{
  uid: string;
  midColor: string;
  darkColor: string;
  deepColor: string;
  skirtTint: string;
  glassTint: string;
}> = ({ uid, midColor, darkColor, deepColor, skirtTint, glassTint }) => (
  <g>
    {/* Main Sleek Fastback Sports Coupe Silhouette */}
    <path
      d="
        M 14 175
        C 46 173, 92 160, 136 144
        L 137 135
        L 155 141
        C 192 137, 232 141, 258 156
        L 303 184
        C 348 187, 396 196, 424 214
        C 433 220, 439 226, 441 232
        C 438 244, 435 253, 435 260
        L 441 273
        L 397 280
        L 383 268
        L 320 279
        L 118 279
        L 49 274
        L 25 269
        L 6 240
        L 9 214
        L 16 205
        L 16 187
        Z
      "
      fill={`url(#car-upper-${uid})`}
      stroke="#0f172a"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />

    {/* Lower Sculpted Rear Bumper Contour */}
    <path
      d="
        M 8 221
        C 20 225, 31 236, 36 252
        L 52 254
        L 49 274
        L 25 269
        L 6 240
        Z
      "
      fill={darkColor}
    />

    {/* Lower Sculpted Door & Rocker Flank Between Wheels */}
    <path
      d="
        M 114 244
        C 154 219, 232 220, 324 239
        L 320 279
        L 118 279
        Z
      "
      fill={darkColor}
    />

    {/* Lower Sculpted Front Splitter & Bumper */}
    <path
      d="
        M 384 239
        L 436 244
        L 435 260
        L 441 273
        L 397 280
        L 383 268
        Z
      "
      fill={darkColor}
    />

    {/* Light-Tinted Aerodynamic Side-Skirt Blade */}
    <path
      d="
        M 149 250
        C 148 247, 161 247, 171 252
        L 184 258
        L 295 259
        C 299 259, 299 269, 293 269
        L 180 268
        C 172 268, 164 264, 149 252
        Z
      "
      fill={skirtTint}
    />

    {/* Pointed Coupe Side Window Frame */}
    <path
      d="
        M 112 174
        C 146 147, 218 144, 289 193
        L 128 189
        Z
      "
      fill={deepColor}
    />

    {/* Light-Tinted Side Window Glass */}
    <path
      d="
        M 159 163
        C 186 154, 219 156, 241 168
        C 238 174, 238 180, 243 185
        L 172 184
        C 173 174, 172 167, 168 166
        L 159 165
        Z
      "
      fill={glassTint}
    />

    {/* Aerodynamic Wing Mirror */}
    <ellipse
      cx="258"
      cy="184"
      rx="12.5"
      ry="9.5"
      transform="rotate(20 258 184)"
      fill={midColor}
      stroke={deepColor}
      strokeWidth="3.5"
    />

    {/* Rear Orange-Red Taillight */}
    <path
      d="
        M 16 187
        L 34 188
        C 38 189, 38 193, 34 195
        L 16 206
        Z
      "
      fill="#F25627"
    />

    {/* Swept Front Almond Headlight */}
    <path
      d="
        M 394 209
        C 407 211, 424 220, 433 228
        C 425 231, 412 229, 403 222
        Z
      "
      fill={glassTint}
    />

    {/* Front Nose Intake / Grille */}
    <path
      d="
        M 441 232
        L 428 237
        C 428 248, 431 257, 435 262
        L 439 246
        Z
      "
      fill={glassTint}
    />

    {/* Rear & Front Multi-Layer Alloy Wheels */}
    {[84, 354].map((wx) => (
      <g key={wx}>
        <circle
          cx={wx}
          cy="252"
          r="36.5"
          fill="#373A40"
          stroke="#0f172a"
          strokeWidth="3.5"
        />
        <circle cx={wx} cy="252" r="25" fill="#82868C" />
        <circle cx={wx} cy="252" r="9.5" fill="#5C6066" />
      </g>
    ))}
  </g>
);

const FigurineOnPedestal: React.FC<{
  avatar: string;
  uid: string;
  lightColor: string;
  midColor: string;
  darkColor: string;
  deepColor: string;
  skirtTint: string;
  glassTint: string;
  showShadowOnPedestal: boolean;
}> = ({
  avatar,
  uid,
  lightColor,
  midColor,
  darkColor,
  deepColor,
  skirtTint,
  glassTint,
  showShadowOnPedestal,
}) => {
  switch (avatar) {
    case 'car':
      return (
        <g>
          {showShadowOnPedestal && (
            <ellipse
              cx="34"
              cy="43.8"
              rx="22"
              ry="4.4"
              fill="rgba(0,0,0,0.52)"
            />
          )}
          {/* Sports Coupe standing squarely with both tires resting on the pedestal (y ≈ 43.6) */}
          <g transform="translate(1.3, 1.5) scale(0.146)">
            <SportsCoupeGroup
              uid={uid}
              midColor={midColor}
              darkColor={darkColor}
              deepColor={deepColor}
              skirtTint={skirtTint}
              glassTint={glassTint}
            />
          </g>
        </g>
      );

    case 'plane':
      return (
        <g>
          {showShadowOnPedestal && (
            <ellipse
              cx="34"
              cy="43.5"
              rx="17"
              ry="4"
              fill="rgba(0,0,0,0.45)"
            />
          )}
          {/* Far swept wing */}
          <path
            d="M 27 25.5 L 9.5 18.5 L 13.5 16 L 35 22 Z"
            fill={darkColor}
            stroke="#0f172a"
            strokeWidth="1.1"
          />
          {/* Tail fin */}
          <path
            d="M 16 28.5 L 11 14 L 18 15.2 L 25 25.5 Z"
            fill={darkColor}
            stroke="#0f172a"
            strokeWidth="1.1"
          />
          {/* Sleek Two-Tone Fuselage */}
          <path
            d="M 13 31.5 C 19 25, 37.5 15.5, 53 11.8 C 57.5 10.8, 60 13.8, 57.2 17.2 C 51.5 23.5, 33 32.5, 18.5 34.5 C 14.2 35, 11.8 33.2, 13 31.5 Z"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <path
            d="M 14.5 33 C 26 30.5, 42 23, 57 16.5 C 51 23, 33 32.5, 18.5 34.5 C 15.2 34.8, 13.5 34, 14.5 33 Z"
            fill={darkColor}
          />
          {/* Cockpit Window */}
          <path
            d="M 48 14 C 51.2 13, 54.2 13.4, 55.4 15 C 53 16.6, 50 16.8, 47.5 16 Z"
            fill={glassTint}
          />
          {/* Near Wing + Engine */}
          <ellipse
            cx="39.5"
            cy="35"
            rx="4.5"
            ry="2.4"
            transform="rotate(-22 39.5 35)"
            fill={deepColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
          <path
            d="M 29 26.5 L 42 41 L 47.5 38.8 L 38 23.5 Z"
            fill={lightColor}
            stroke="#0f172a"
            strokeWidth="1.1"
          />
        </g>
      );

    case 'ship':
      return (
        <g>
          {showShadowOnPedestal && (
            <ellipse
              cx="34"
              cy="43.5"
              rx="20"
              ry="4.4"
              fill="rgba(0,0,0,0.5)"
            />
          )}
          {/* Twin Smokestacks */}
          {[26, 36].map((sx) => (
            <g key={sx}>
              <path
                d={`M ${sx} 21.5 L ${sx + 1.6} 12 L ${sx + 7} 12 L ${sx + 5.4} 21.5 Z`}
                fill={midColor}
                stroke="#0f172a"
                strokeWidth="1"
              />
              <path
                d={`M ${sx + 1.3} 14.4 L ${sx + 1.6} 12 L ${sx + 7} 12 L ${sx + 6.7} 14.4 Z`}
                fill={deepColor}
              />
            </g>
          ))}
          {/* Cabin Superstructure */}
          <path
            d="M 19 29 L 22.8 20.5 L 45.5 20.5 L 49 29 Z"
            fill="#F1F5F9"
            stroke="#0f172a"
            strokeWidth="1.1"
          />
          <path
            d="M 24.5 23 L 44 23 L 45 25.8 L 23.5 25.8 Z"
            fill={deepColor}
          />
          {/* Hull in Player Color */}
          <path
            d="M 10 29 L 58 26.5 L 51.5 40.5 C 47.5 43, 20.5 43, 15.5 40.5 Z"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <path
            d="M 13.5 36.8 L 53.5 35.4 L 51.5 40.5 C 47.5 43, 20.5 43, 15.5 40.5 Z"
            fill={darkColor}
          />
          {[23, 32, 41].map((px) => (
            <circle
              key={px}
              cx={px}
              cy="32.8"
              r="1.9"
              fill={glassTint}
              stroke="#0f172a"
              strokeWidth="0.8"
            />
          ))}
        </g>
      );

    case 'crown':
      return (
        <g>
          {showShadowOnPedestal && (
            <ellipse
              cx="34"
              cy="43.5"
              rx="18.5"
              ry="4.3"
              fill="rgba(0,0,0,0.5)"
            />
          )}
          {/* Inner Velvet Cap in Player Color */}
          <path
            d="M 17 35.5 C 17 21.5, 51 21.5, 51 35.5 Z"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
          <path
            d="M 34 21.5 C 44 21.5, 51 26.5, 51 35.5 L 34 35.5 Z"
            fill={darkColor}
          />
          {/* 5-Point Sculpted Golden Crown */}
          <path
            d="M 15 38 L 11.5 19 L 23 27.5 L 34 11.5 L 45 27.5 L 56.5 19 L 53 38 C 46.5 42.2, 21.5 42.2, 15 38 Z"
            fill={`url(#gold-${uid})`}
            stroke="#78350f"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 15 35 C 21.5 38.5, 46.5 38.5, 53 35 L 53 39 C 46.5 42.5, 21.5 42.5, 15 39 Z"
            fill={`url(#gold-${uid})`}
            stroke="#78350f"
            strokeWidth="1.1"
          />
          {[
            [11.5, 18],
            [23, 26],
            [34, 10.5],
            [45, 26],
            [56.5, 18],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx === 2 ? 2.7 : 2.1}
              fill="#FEF9C3"
              stroke="#78350f"
              strokeWidth="0.9"
            />
          ))}
          <polygon
            points="34,28 37.2,31.8 34,35.6 30.8,31.8"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="0.9"
          />
        </g>
      );

    case 'rocket':
      return (
        <g>
          {/* Exhaust Plume resting on Pedestal */}
          <path
            d="M 28.5 36.5 C 27.5 41.5, 31 44.5, 34 45.8 C 37 44.5, 40.5 41.5, 39.5 36.5 Z"
            fill="#F97316"
          />
          <path
            d="M 30.8 36.5 C 30.5 39.8, 32.2 42.2, 34 43.2 C 35.8 42.2, 37.5 39.8, 37.2 36.5 Z"
            fill="#FEF08A"
          />
          {/* Swept Fins */}
          <path
            d="M 25.5 28 L 16 37.5 L 17.5 41.5 L 27 36.5 Z"
            fill={darkColor}
            stroke="#0f172a"
            strokeWidth="1.1"
          />
          <path
            d="M 42.5 28 L 52 37.5 L 50.5 41.5 L 41 36.5 Z"
            fill={darkColor}
            stroke="#0f172a"
            strokeWidth="1.1"
          />
          {/* Two-Tone Rocket Body */}
          <path
            d="M 34 7.5 C 41.8 14.2, 43.8 25, 41.2 37.5 L 26.8 37.5 C 24.2 25, 26.2 14.2, 34 7.5 Z"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          <path
            d="M 34 7.5 C 41.8 14.2, 43.8 25, 41.2 37.5 L 34 37.5 Z"
            fill={darkColor}
            opacity="0.4"
          />
          {/* Nose Cone & Window */}
          <path
            d="M 34 7.5 C 37.8 10.8, 40.2 14.8, 41.4 18.6 C 36.5 20, 31.5 20, 26.6 18.6 C 27.8 14.8, 30.2 10.8, 34 7.5 Z"
            fill={lightColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
          <circle
            cx="34"
            cy="25.5"
            r="4.8"
            fill={deepColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
          <circle cx="34" cy="25.5" r="3.3" fill={glassTint} />
          <rect
            x="32.4"
            y="31.5"
            width="3.2"
            height="8.5"
            rx="1.5"
            fill={deepColor}
            stroke="#0f172a"
            strokeWidth="0.9"
          />
        </g>
      );

    case 'rook':
      return (
        <g>
          {showShadowOnPedestal && (
            <ellipse
              cx="34"
              cy="43.5"
              rx="17.5"
              ry="4.2"
              fill="rgba(0,0,0,0.5)"
            />
          )}
          {/* Flared Stepped Rook Base Plinth */}
          <path
            d="M 18.5 41.2 C 18.5 38.2, 21.5 36.6, 23.8 36 L 44.2 36 C 46.5 36.6, 49.5 38.2, 49.5 41.2 C 44.5 43.6, 23.5 43.6, 18.5 41.2 Z"
            fill={`url(#pedestal-side-${uid})`}
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Lower Collar Ring */}
          <path
            d="M 22.5 35.8 C 22.5 34.2, 24 33.5, 25.5 33.5 L 42.5 33.5 C 44 33.5, 45.5 34.2, 45.5 35.8 C 41.5 37.2, 26.5 37.2, 22.5 35.8 Z"
            fill={lightColor}
            stroke="#0f172a"
            strokeWidth="1.05"
          />
          {/* Tapered Cylindrical Castle Tower Shaft */}
          <path
            d="M 24.5 34.2 L 26.2 19.2 L 41.8 19.2 L 43.5 34.2 C 39.5 35.6, 28.5 35.6, 24.5 34.2 Z"
            fill={`url(#pedestal-side-${uid})`}
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Subtle Stone Masonry Course Lines */}
          <path
            d="M 25.6 25.2 C 30 26.2, 38 26.2, 42.4 25.2"
            fill="none"
            stroke={deepColor}
            strokeWidth="0.75"
            opacity="0.55"
          />
          <path
            d="M 25 29.8 C 30 30.8, 38 30.8, 43 29.8"
            fill="none"
            stroke={deepColor}
            strokeWidth="0.75"
            opacity="0.55"
          />
          {/* Arched Medieval Fortress Embrasure / Window */}
          <path
            d="M 31.8 30.8 L 31.8 25.4 C 31.8 23, 36.2 23, 36.2 25.4 L 36.2 30.8 Z"
            fill="#0f172a"
            stroke={lightColor}
            strokeWidth="0.8"
          />
          {/* Upper Neck Molding under Battlements */}
          <path
            d="M 23.2 19.6 L 44.8 19.6 L 43.2 21.6 C 39.2 22.6, 28.8 22.6, 24.8 21.6 Z"
            fill={darkColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
          {/* Recessed Top Turret Roof Perspective */}
          <ellipse
            cx="34"
            cy="12.2"
            rx="11.2"
            ry="2.6"
            fill={deepColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
          {/* Crenellated 3-Merlon Battlement Crown */}
          <path
            d="M 21.5 19.6 L 21.5 10.2 L 26.8 10.2 L 26.8 13.8 L 31.2 13.8 L 31.2 10.2 L 36.8 10.2 L 36.8 13.8 L 41.2 13.8 L 41.2 10.2 L 46.5 10.2 L 46.5 19.6 C 41.5 21.3, 26.5 21.3, 21.5 19.6 Z"
            fill={`url(#pedestal-side-${uid})`}
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Top Highlight Caps on the 3 Merlons */}
          <line
            x1="22.3"
            y1="11.1"
            x2="26"
            y2="11.1"
            stroke={lightColor}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="11.1"
            x2="36"
            y2="11.1"
            stroke={lightColor}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <line
            x1="42"
            y1="11.1"
            x2="45.7"
            y2="11.1"
            stroke={lightColor}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      );

    case 'coin':
      return (
        <g>
          {showShadowOnPedestal && (
            <ellipse
              cx="34"
              cy="43.6"
              rx="17"
              ry="4.1"
              fill="rgba(0,0,0,0.52)"
            />
          )}
          {/* Metallic Display Stand Cradle on Pedestal */}
          <path
            d="M 24.5 42 L 27 38.4 L 41 38.4 L 43.5 42 C 39 43.5, 29 43.5, 24.5 42 Z"
            fill={`url(#metal-${uid})`}
            stroke="#0f172a"
            strokeWidth="1.05"
            strokeLinejoin="round"
          />
          {/* 3D Extruded Milled Coin Thickness (Right Edge) */}
          <ellipse
            cx="35.8"
            cy="24.8"
            rx="15.2"
            ry="15.8"
            fill="#92400E"
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          {/* Milled Coin Reeding Ridges along Extruded Edge */}
          {[15, 18.5, 22, 25.5, 29, 32.5, 35.5].map((ry) => (
            <line
              key={ry}
              x1="45.5"
              y1={ry}
              x2="50.2"
              y2={ry}
              stroke="#FDE68A"
              strokeWidth="0.85"
              opacity="0.7"
            />
          ))}
          {/* Main Golden Outer Coin Rim */}
          <ellipse
            cx="32.6"
            cy="24.8"
            rx="15.2"
            ry="15.8"
            fill={`url(#gold-${uid})`}
            stroke="#0f172a"
            strokeWidth="1.2"
          />
          {/* Inner Recessed Player-Colored Enamel Medallion */}
          <ellipse
            cx="32.6"
            cy="24.8"
            rx="11.6"
            ry="12.1"
            fill={`url(#pedestal-top-${uid})`}
            stroke="#78350f"
            strokeWidth="1.1"
          />
          {/* Glossy Specular Highlight Arc on Medallion */}
          <path
            d="M 23.6 21 C 24.8 15.8, 29.5 13.8, 35.5 14.5"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Embossed Dollar Sign ($) — High-Contrast Shadow Outline + Golden Relief */}
          <g transform="translate(32.6, 24.8)">
            <line
              x1="0"
              y1="-8.8"
              x2="0"
              y2="8.8"
              stroke="#0f172a"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d="M 4.2 -4.4 C 4.2 -7, -4.3 -7, -4.3 -3.6 C -4.3 -0.3, 4.5 -0.2, 4.5 3.6 C 4.5 7, -4.4 7, -4.4 4.3"
              fill="none"
              stroke="#0f172a"
              strokeWidth="4.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line
              x1="0"
              y1="-8.8"
              x2="0"
              y2="8.8"
              stroke="#FEF08A"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <path
              d="M 4.2 -4.4 C 4.2 -7, -4.3 -7, -4.3 -3.6 C -4.3 -0.3, 4.5 -0.2, 4.5 3.6 C 4.5 7, -4.4 7, -4.4 4.3"
              fill="none"
              stroke={`url(#gold-${uid})`}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      );

    case 'cosack':
    default:
      return (
        <g>
          {showShadowOnPedestal && (
            <ellipse
              cx="34"
              cy="43.5"
              rx="17"
              ry="4"
              fill="rgba(0,0,0,0.46)"
            />
          )}
          <path
            d="M 28.5 33.5 L 25 42 L 34 40 L 43 42 L 39.5 33.5 Z"
            fill={darkColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
          <path
            d="M 34 24.5 L 9.5 13.5 C 10 22.5, 16 30, 26.5 34.5 L 34 30.5 Z"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 34 24.5 L 58.5 13.5 C 58 22.5, 52 30, 41.5 34.5 L 34 30.5 Z"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 34 28 L 15.5 22 C 17.5 28.5, 23 33.5, 30 35.8 Z"
            fill={darkColor}
          />
          <path
            d="M 34 28 L 52.5 22 C 50.5 28.5, 45 33.5, 38 35.8 Z"
            fill={darkColor}
          />
          <path
            d="M 34 11 C 37.8 11, 39.8 14.2, 39.2 18.5 L 40.2 35.5 C 37 38, 31 38, 27.8 35.5 L 28.8 18.5 C 28.2 14.2, 30.2 11, 34 11 Z"
            fill={`url(#gold-${uid})`}
            stroke="#78350f"
            strokeWidth="1.2"
          />
          <path
            d="M 34 15 L 39 17 L 35.2 19.5 Z"
            fill="#FEF08A"
            stroke="#78350f"
            strokeWidth="0.9"
          />
          <circle cx="33" cy="15" r="1.2" fill="#0f172a" />
          <path
            d="M 30.2 24 L 37.8 24 L 37 30.5 C 35.5 32.5, 32.5 32.5, 31 30.5 Z"
            fill={midColor}
            stroke="#0f172a"
            strokeWidth="1"
          />
        </g>
      );
  }
};

const PlayerToken3DInner: React.FC<PlayerToken3DProps> = ({
  avatar,
  color,
  variant = 'pawn',
  isMoving = false,
  className = '',
  style,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const [cr, cg, cb] = parseHex(color);
  const isLightColor = cr * 0.299 + cg * 0.587 + cb * 0.114 > 200;

  const lightColor = isLightColor
    ? '#FFFFFF'
    : mixHex(color, '#ffffff', 0.34);
  const midColor = color;
  const darkColor = isLightColor
    ? '#94A3B8'
    : mixHex(color, '#06152d', 0.36);
  const deepColor = isLightColor
    ? '#475569'
    : mixHex(color, '#030b1a', 0.56);
  const skirtTint = isLightColor
    ? '#CBD5E1'
    : mixHex(color, '#ffffff', 0.68);
  const glassTint = isLightColor
    ? '#38BDF8'
    : mixHex(color, '#daf0ff', 0.78);

  const sharedDefs = (
    <defs>
      {/* Sports Coupe Upper Gradient */}
      <linearGradient id={`car-upper-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={mixHex(midColor, '#ffffff', 0.2)} />
        <stop offset="55%" stopColor={midColor} />
        <stop offset="100%" stopColor={mixHex(midColor, darkColor, 0.25)} />
      </linearGradient>

      {/* Round 3D Pedestal Cylinder Wall Gradient */}
      <linearGradient
        id={`pedestal-side-${uid}`}
        x1="0%"
        y1="0%"
        x2="100%"
        y2="0%"
      >
        <stop offset="0%" stopColor={darkColor} />
        <stop offset="28%" stopColor={lightColor} />
        <stop offset="62%" stopColor={midColor} />
        <stop offset="100%" stopColor={deepColor} />
      </linearGradient>

      {/* Round 3D Pedestal Glossy Top Gradient */}
      <radialGradient id={`pedestal-top-${uid}`} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor={lightColor} />
        <stop offset="55%" stopColor={midColor} />
        <stop offset="100%" stopColor={darkColor} />
      </radialGradient>

      {/* Metallic Chrome Bevel Ring Gradient */}
      <linearGradient id={`metal-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="42%" stopColor="#E2E8F0" />
        <stop offset="78%" stopColor="#94A3B8" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>

      {/* Royal Gold Gradient */}
      <linearGradient id={`gold-${uid}`} x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="35%" stopColor="#FACC15" />
        <stop offset="75%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#92400E" />
      </linearGradient>
    </defs>
  );

  if (variant === 'badge') {
    return (
      <span
        style={{
          ...style,
          borderColor: midColor,
        }}
        className={`inline-flex items-center justify-center rounded-md bg-slate-950/95 border-2 shadow-[0_2px_6px_rgba(0,0,0,0.8)] p-0.5 select-none ${className}`}
      >
        <svg viewBox="0 4 68 48" className="w-full h-full overflow-visible">
          {sharedDefs}
          <FigurineOnPedestal
            avatar={avatar}
            uid={uid}
            lightColor={lightColor}
            midColor={midColor}
            darkColor={darkColor}
            deepColor={deepColor}
            skirtTint={skirtTint}
            glassTint={glassTint}
            showShadowOnPedestal={false}
          />
        </svg>
      </span>
    );
  }

  return (
    <span
      style={style}
      className={`inline-flex items-center justify-center select-none ${className}`}
    >
      <svg
        viewBox="0 0 68 64"
        className={`w-full h-full overflow-visible ${
          isMoving
            ? 'drop-shadow-[0_10px_14px_rgba(0,0,0,0.75)]'
            : 'drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]'
        }`}
      >
        {sharedDefs}

        {/* Ground Contact Shadow under the Round 3D Pedestal */}
        <ellipse
          cx="34"
          cy="56.5"
          rx={isMoving ? '22' : '27'}
          ry={isMoving ? '4.8' : '6'}
          fill={isMoving ? 'rgba(0,0,0,0.42)' : 'rgba(0,0,0,0.62)'}
        />

        {/* Round 3D Extruded Cylinder Wall of Pedestal */}
        <path
          d="M 7 43.5 L 7 51.5 C 7 57, 61 57, 61 51.5 L 61 43.5 Z"
          fill={`url(#pedestal-side-${uid})`}
          stroke="#0f172a"
          strokeWidth="1.4"
        />

        {/* Bright Metallic Chrome Bevel Ring around Pedestal */}
        <ellipse
          cx="34"
          cy="43.5"
          rx="27"
          ry="8.4"
          fill={`url(#metal-${uid})`}
          stroke="#0f172a"
          strokeWidth="1.2"
        />

        {/* Glossy 3D Colored Pedestal Top */}
        <ellipse
          cx="34"
          cy="43.2"
          rx="24"
          ry="7"
          fill={`url(#pedestal-top-${uid})`}
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="0.9"
        />

        {/* Figurine (Sports Coupe / Plane / Ship / Crown / Rocket / Falcon) standing on the Pedestal */}
        <FigurineOnPedestal
          avatar={avatar}
          uid={uid}
          lightColor={lightColor}
          midColor={midColor}
          darkColor={darkColor}
          deepColor={deepColor}
          skirtTint={skirtTint}
          glassTint={glassTint}
          showShadowOnPedestal={true}
        />
      </svg>
    </span>
  );
};

export const PlayerToken3D = React.memo(PlayerToken3DInner);
