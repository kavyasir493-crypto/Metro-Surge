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
      viewBox="0 0 480 184"
      className={`${className} drop-shadow-[0_10px_24px_rgba(8,14,34,0.85)]`}
      role="img"
      aria-label="Metro Surge VI — City Rail Runner"
    >
      <defs>
        <linearGradient id="metroSteel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id="surgePink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff4db8" />
          <stop offset="55%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
        <linearGradient id="viPalmGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="42%" stopColor="#818cf8" />
          <stop offset="74%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
        <linearGradient id="trainBodyGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="35%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <clipPath id="viClip">
          <text
            x="388"
            y="138"
            textAnchor="middle"
            fontFamily="Outfit, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="94"
            letterSpacing="-2"
          >
            VI
          </text>
        </clipPath>
      </defs>

      {/* Subtle distant skyline behind train */}
      <g fill="#0f172a" opacity="0.48">
        <rect x="172" y="14" width="8" height="26" />
        <rect x="183" y="8" width="10" height="32" />
        <rect x="196" y="16" width="7" height="24" />
        <rect x="206" y="6" width="9" height="34" />
        <rect x="218" y="12" width="11" height="28" />
        <rect x="232" y="18" width="8" height="22" />
      </g>

      {/* Pearl-White & Hot-Pink Express Bullet Train at Top */}
      <g transform="translate(116, 10) rotate(-3)">
        {/* Neon track streaks */}
        <path d="M-24 38 L254 38" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" opacity="0.88" />
        <path d="M-6 43 L242 43" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" opacity="0.85" />

        {/* Streamlined Bullet Train */}
        <path
          d="M14 34 L216 34 C242 34 256 24 258 18 C246 8 225 4 202 4 L24 4 C14 4 10 11 10 20 L10 29 C10 32 12 34 14 34 Z"
          fill="url(#trainBodyGrad)"
          stroke="#0f172a"
          strokeWidth="2.6"
        />
        {/* Hot-pink / purple side livery stripe */}
        <path d="M12 22 L248 22 L244 27 L12 27 Z" fill="#ec4899" />
        {/* Sleek cockpit & tinted cabin windows */}
        <path d="M210 10 L234 10 C244 11 250 15 251 20 L210 20 Z" fill="#0f172a" />
        <rect x="28" y="11" width="24" height="8" rx="2" fill="#1e293b" />
        <rect x="58" y="11" width="24" height="8" rx="2" fill="#1e293b" />
        <rect x="88" y="11" width="24" height="8" rx="2" fill="#1e293b" />
        <rect x="118" y="11" width="24" height="8" rx="2" fill="#1e293b" />
        <rect x="148" y="11" width="24" height="8" rx="2" fill="#1e293b" />
        <rect x="178" y="11" width="22" height="8" rx="2" fill="#1e293b" />
        {/* Headlight */}
        <ellipse cx="250" cy="24" rx="4.5" ry="2.8" fill="#fef08a" />
      </g>

      {/* Hot-Pink Brush Splatter Behind SURGE */}
      <g opacity="0.92">
        <path
          d="M36 96 L96 86 L82 97 L112 94 L92 108 L118 112 L72 128 L94 134 L40 138 L64 122 L32 118 L66 105 Z"
          fill="#ec4899"
        />
        <path d="M22 112 L68 106 L52 115 Z" fill="#f472b6" />
        <path d="M48 134 L104 128 L88 140 Z" fill="#38bdf8" opacity="0.6" />
      </g>

      {/* Large Urban "VI" Emblem */}
      <g>
        {/* Outer cyan glow outline */}
        <text
          x="388"
          y="138"
          textAnchor="middle"
          fontFamily="Outfit, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="94"
          letterSpacing="-2"
          fill="none"
          stroke="#0f172a"
          strokeWidth="11"
          strokeLinejoin="round"
        >
          VI
        </text>
        <text
          x="388"
          y="138"
          textAnchor="middle"
          fontFamily="Outfit, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="94"
          letterSpacing="-2"
          fill="url(#viPalmGrad)"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinejoin="round"
        >
          VI
        </text>
        {/* Clipped tropical palm tree silhouettes inside VI */}
        <g clipPath="url(#viClip)" fill="#1e1b4b" opacity="0.82">
          <path d="M350 138 Q356 112 362 96 L367 96 Q360 114 358 138 Z" />
          <path d="M364 96 Q348 88 338 98 Q352 94 364 98 Z" />
          <path d="M364 96 Q358 80 348 82 Q360 88 364 96 Z" />
          <path d="M365 96 Q378 82 388 90 Q374 90 365 98 Z" />
          <path d="M402 138 Q404 114 408 98 L413 98 Q410 116 410 138 Z" />
          <path d="M410 98 Q396 90 388 98 Q400 96 410 100 Z" />
          <path d="M411 98 Q424 88 432 96 Q420 94 411 100 Z" />
        </g>
      </g>

      {/* Bold Metallic Italic "METRO" */}
      <text
        x="196"
        y="84"
        textAnchor="middle"
        fontFamily="Outfit, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="50"
        letterSpacing="1"
        fill="none"
        stroke="#081226"
        strokeWidth="9"
        strokeLinejoin="round"
      >
        METRO
      </text>
      <text
        x="196"
        y="84"
        textAnchor="middle"
        fontFamily="Outfit, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="50"
        letterSpacing="1"
        fill="url(#metroSteel)"
        stroke="#0f172a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      >
        METRO
      </text>

      {/* Bold Hot-Pink Italic "SURGE" */}
      <text
        x="196"
        y="128"
        textAnchor="middle"
        fontFamily="Outfit, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="52"
        letterSpacing="1"
        fill="none"
        stroke="#081226"
        strokeWidth="9.5"
        strokeLinejoin="round"
      >
        SURGE
      </text>
      <text
        x="196"
        y="128"
        textAnchor="middle"
        fontFamily="Outfit, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="52"
        letterSpacing="1"
        fill="url(#surgePink)"
        stroke="#fff1f2"
        strokeWidth="1.6"
        strokeLinejoin="round"
      >
        SURGE
      </text>

      {/* Slanted Subtitle Plaque: CITY RAIL RUNNER */}
      <g transform="translate(0, 2)">
        <path
          d="M110 144 L366 135 L356 164 L98 172 Z"
          fill="#071126"
          stroke="#38bdf8"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path d="M104 169 L355 161" stroke="#ec4899" strokeWidth="2.2" strokeLinecap="round" />
        <text
          x="232"
          y="157"
          textAnchor="middle"
          fontFamily="Outfit, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="15.5"
          letterSpacing="3.4"
          fill="#ffffff"
          transform="rotate(-2 232 157)"
        >
          CITY RAIL RUNNER
        </text>
      </g>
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

      {/* Eyes or Dark Sunglasses (Trump) */}
      {isTrump ? (
        <>
          <rect x="26" y="24" width="12.5" height="8" rx="2.2" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
          <rect x="41.5" y="24" width="12.5" height="8" rx="2.2" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
          <line x1="38.5" y1="26.5" x2="41.5" y2="26.5" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="28.5" y1="26" x2="32.5" y2="26" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
          <line x1="44" y1="26" x2="48" y2="26" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
        </>
      ) : (
        <>
          <circle cx="34" cy="29" r="2.4" fill="#0f172a" />
          <circle cx="46" cy="29" r="2.4" fill="#0f172a" />
          <circle cx="34.8" cy="28.2" r="0.8" fill="#ffffff" />
          <circle cx="46.8" cy="28.2" r="0.8" fill="#ffffff" />
        </>
      )}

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
