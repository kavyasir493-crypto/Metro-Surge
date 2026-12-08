import React from 'react';
import { BoosterType, CharacterDef, PowerUpType } from '../game/types';

export function VoteIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#0f172a" />
      <circle cx="12" cy="12" r="9.2" fill="#f59e0b" />
      <polygon
        points="12,3.8 14.3,8.6 19.6,9.3 15.7,13 16.7,18.2 12,15.7 7.3,18.2 8.3,13 4.4,9.3 9.7,8.6"
        fill="#fef08a"
        stroke="#92400e"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M9 7.8L12 5.4L13.5 8.2" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function PowerUpIcon({
  type,
  className = 'w-5 h-5',
}: {
  type: PowerUpType;
  className?: string;
}) {
  if (type === 'magnet') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M6 4v7a6 6 0 0 0 12 0V4h-3.5v7a2.5 2.5 0 0 1-5 0V4H6z"
          fill="#ef4444"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <rect x="6" y="4" width="3.5" height="3" fill="#f8fafc" />
        <rect x="14.5" y="4" width="3.5" height="3" fill="#f8fafc" />
      </svg>
    );
  }
  if (type === 'jetpack') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M13 2L5 14h6l-1 8 9-12h-6l0-8z"
          fill="#fb923c"
          stroke="#0f172a"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M12.5 5.5L8.5 12h3.5" fill="none" stroke="#fef08a" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'sneakers') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M4 15h15a2 2 0 0 1 2 2v2H3v-2a2 2 0 0 1 1-2zm2-1l2-7h5l2 4 4 1.5V15H6v-1z"
          fill="#22c55e"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <rect x="3" y="17.5" width="18" height="2" fill="#f8fafc" />
      </svg>
    );
  }
  if (type === 'multiplier') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <polygon
          points="12,2 15,9 22,9.5 16.5,14.5 18.5,21.5 12,17.5 5.5,21.5 7.5,14.5 2,9.5 9,9"
          fill="#3b82f6"
          stroke="#0f172a"
          strokeWidth="1.4"
        />
        <text x="12" y="15" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#ffffff">
          2X
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5L4.5 5.5v6.2c0 5 3.2 8.7 7.5 9.8 4.3-1.1 7.5-4.8 7.5-9.8V5.5L12 2.5z"
        fill="#06b6d4"
        stroke="#0f172a"
        strokeWidth="1.4"
      />
      <path d="M12 6.5l3.5 1.5v3.5c0 2.6-1.5 4.6-3.5 5.3-2-.7-3.5-2.7-3.5-5.3V8L12 6.5z" fill="#cffafe" />
    </svg>
  );
}

export function BoosterIcon({
  type,
  className = 'w-5 h-5',
}: {
  type: BoosterType;
  className?: string;
}) {
  if (type === 'shield_start') return <PowerUpIcon type="shield" className={className} />;
  if (type === 'speed_headstart') return <PowerUpIcon type="jetpack" className={className} />;
  return <PowerUpIcon type="multiplier" className={className} />;
}

export function MetroSurgeLogo({ className = 'w-72 sm:w-80 h-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 460 156"
      className={`${className} drop-shadow-[0_8px_22px_rgba(8,18,38,0.75)]`}
      role="img"
      aria-label="Metro Surge — City Rail Runner"
    >
      {/* Futuristic Bullet Metro Train Illustration at Top */}
      <g transform="translate(88, 6)">
        {/* Speed rail tracks */}
        <path d="M0 44 L284 44" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        <path d="M18 50 L268 50" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
        {/* Aerodynamic metro train body */}
        <path
          d="M28 40 L236 40 C262 40 278 28 282 22 C272 10 248 6 226 6 L38 6 C26 6 20 14 20 24 L20 34 C20 38 23 40 28 40 Z"
          fill="#0284c7"
          stroke="#0f172a"
          strokeWidth="3"
        />
        {/* Train roof & orange express stripe */}
        <path d="M36 12 L236 12 C250 12 264 16 271 21 L26 21 Z" fill="#38bdf8" />
        <path d="M22 28 L275 28 L270 33 L22 33 Z" fill="#f97316" />
        {/* Sleek cockpit & passenger windows */}
        <path d="M234 15 L254 15 C262 16 268 20 270 25 L234 25 Z" fill="#0f172a" />
        <rect x="44" y="16" width="28" height="9" rx="2.5" fill="#bae6fd" />
        <rect x="82" y="16" width="28" height="9" rx="2.5" fill="#bae6fd" />
        <rect x="120" y="16" width="28" height="9" rx="2.5" fill="#bae6fd" />
        <rect x="158" y="16" width="28" height="9" rx="2.5" fill="#bae6fd" />
        <rect x="196" y="16" width="28" height="9" rx="2.5" fill="#bae6fd" />
        {/* Headlight glow */}
        <circle cx="274" cy="28" r="4" fill="#fef08a" />
        {/* Motion lines */}
        <line x1="2" y1="16" x2="18" y2="16" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="-6" y1="26" x2="14" y2="26" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Main Emblem Plaque */}
      <path
        d="M18 56 L442 48 L430 144 L8 148 Z"
        fill="#08152e"
        stroke="#f97316"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M26 63 L432 56 L428 65 L22 72 Z" fill="#0284c7" />

      {/* Title Text */}
      <text
        x="230"
        y="108"
        textAnchor="middle"
        fontFamily="Outfit, sans-serif"
        fontWeight="900"
        fontSize="44"
        letterSpacing="1.5"
        fill="#ffffff"
      >
        METRO <tspan fill="#facc15">SURGE</tspan>
      </text>

      {/* Subtitle */}
      <text
        x="230"
        y="132"
        textAnchor="middle"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontWeight="800"
        fontSize="13.5"
        letterSpacing="4.2"
        fill="#fb923c"
      >
        CITY RAIL RUNNER
      </text>
    </svg>
  );
}

export function RunnerAvatarSvg({
  character,
  skinIndex = 0,
  className = 'w-16 h-16',
}: {
  character: CharacterDef;
  skinIndex?: number;
  className?: string;
}) {
  const skin = character.skins[skinIndex] ?? character.skins[0];
  const isYogi = character.accessory === 'bald_kundal';
  const isModi = character.accessory === 'glasses_beard';
  const isRahul = character.accessory === 'short_beard';
  const isTrump = character.accessory === 'golden_swoosh';

  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`bg-${character.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#081226" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="76" height="76" rx="16" fill={`url(#bg-${character.id})`} stroke="#38bdf8" strokeWidth="2" />

      {/* Torso / Outfit */}
      <path d="M18 76 C18 56 27 50 40 50 C53 50 62 56 62 76 Z" fill={skin.primaryColor} />
      {isYogi && <path d="M24 56 L54 76 L46 76 L20 62 Z" fill={skin.secondaryColor} />}
      {isModi && (
        <path d="M24 53 L40 53 L40 76 L22 76 Z M40 53 L56 53 L58 76 L40 76 Z" fill={skin.accentColor} />
      )}
      {isRahul && (
        <>
          <path d="M31 50 L40 59 L49 50" fill="none" stroke={skin.accentColor} strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="58" x2="40" y2="68" stroke={skin.accentColor} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {isTrump && (
        <>
          <polygon points="32,50 48,50 40,68" fill="#ffffff" />
          <polygon points="38,53 42,53 43,72 40,75 37,72" fill={skin.accentColor} />
        </>
      )}

      {/* Neck */}
      <rect x="35" y="42" width="10" height="10" rx="4" fill={skin.skinTone} />

      {/* Ears */}
      <circle cx="24" cy="31" r="4" fill={skin.skinTone} />
      <circle cx="56" cy="31" r="4" fill={skin.skinTone} />

      {/* Yogi Golden Kundal Earrings */}
      {isYogi && (
        <>
          <circle cx="23" cy="36" r="3" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
          <circle cx="57" cy="36" r="3" fill="none" stroke="#fbbf24" strokeWidth="2.2" />
        </>
      )}

      {/* Head */}
      <ellipse cx="40" cy="30" rx="15" ry="17" fill={skin.skinTone} />

      {/* Hair / Accessories */}
      {isYogi ? (
        <>
          {/* Small top hair tuft (Shikha) */}
          <path d="M37 14 C38 8 43 7 45 11 C43 13 41 14 39 14 Z" fill={skin.hairColor} />
          {/* Tilak */}
          <rect x="38.8" y="18" width="2.4" height="5.5" rx="1.2" fill="#dc2626" />
        </>
      ) : isTrump ? (
        /* Golden swept swoosh pompadour */
        <path
          d="M23 26 C22 12 34 7 46 9 C55 11 58 18 55 25 C51 20 44 18 35 19 C30 20 26 22 23 26 Z"
          fill={skin.hairColor}
        />
      ) : (
        <path d="M25 27 C25 14 33 11 40 11 C47 11 55 14 55 27 C52 21 46 19 40 19 C34 19 28 21 25 27 Z" fill={skin.hairColor} />
      )}

      {/* Eyes */}
      <circle cx="34" cy="29" r="2.4" fill="#0f172a" />
      <circle cx="46" cy="29" r="2.4" fill="#0f172a" />
      <circle cx="34.8" cy="28.2" r="0.8" fill="#ffffff" />
      <circle cx="46.8" cy="28.2" r="0.8" fill="#ffffff" />

      {/* Friendly Smile */}
      <path d="M35 37 Q40 41 45 37" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />

      {/* Modi Beard & Glasses */}
      {isModi && (
        <>
          <path d="M26 32 C26 44 33 48 40 48 C47 48 54 44 54 32 C51 39 46 41 40 41 C34 41 29 39 26 32 Z" fill={skin.hairColor} />
          <rect x="29" y="25" width="9" height="6" rx="1.5" fill="none" stroke="#cbd5e1" strokeWidth="1.3" />
          <rect x="42" y="25" width="9" height="6" rx="1.5" fill="none" stroke="#cbd5e1" strokeWidth="1.3" />
          <line x1="38" y1="28" x2="42" y2="28" stroke="#cbd5e1" strokeWidth="1.3" />
        </>
      )}

      {/* Rahul Gandhi Neatly Trimmed Dark Beard */}
      {isRahul && (
        <path
          d="M27 33 C28 43 34 46 40 46 C46 46 52 43 53 33 C50 38 45 40 40 40 C35 40 30 38 27 33 Z"
          fill={skin.hairColor}
          opacity="0.88"
        />
      )}
    </svg>
  );
}
