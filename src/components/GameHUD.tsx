import React from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import { POWERUPS } from '../game/data';
import { getCopy } from '../game/i18n';
import { HUDState, LanguageCode, PowerUpType } from '../game/types';
import { PowerUpIcon, VoteIcon } from './GameIcons';

interface GameHUDProps {
  hud: HUDState;
  language: LanguageCode;
  isMuted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

const POWER_KEYS: PowerUpType[] = ['magnet', 'shield', 'jetpack', 'multiplier', 'sneakers'];

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  language,
  isMuted,
  onPause,
  onToggleMute,
}) => {
  const activePowers = POWER_KEYS.filter((k) => hud.activePowerUps[k] > 0);
  const copy = getCopy(language);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex justify-center">
      <div className="w-full max-w-[540px] h-full flex flex-col justify-between p-3 sm:p-5">
        {/* Top Perimeter Row */}
        <div className="flex items-start justify-between gap-2">
          {/* Top-Left: Score, Distance, Best */}
          <div
            className={`flex flex-col gap-0.5 bg-[#08152e]/88 border-2 rounded-2xl px-3.5 py-2 shadow-lg transition-colors duration-300 ${
              hud.multiplier > 1
                ? 'border-amber-400/80 shadow-amber-500/20'
                : 'border-sky-400/40'
            }`}
          >
            <div className="flex items-baseline gap-2">
              <span
                data-testid="hud-score"
                className={`font-mono-num text-2xl sm:text-3xl font-extrabold leading-none transition-colors duration-200 ${
                  hud.multiplier > 1
                    ? 'text-amber-300 animate-hud-score-pulse'
                    : 'text-white hud-text-shadow'
                }`}
              >
                {hud.score.toLocaleString()}
              </span>
              {hud.multiplier > 1 && (
                <span className="text-xs font-extrabold text-amber-300 tracking-wide animate-pulse">
                  2X VOTE
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-sky-100 font-semibold">
              <span className="font-mono-num">{hud.distance}m</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {copy.bestScore} {hud.highScore.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Top-Right: Votes + Mute + Pause */}
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1.5 bg-[#08152e]/88 border-2 border-amber-400/50 rounded-2xl px-3 py-2 shadow-lg">
              <VoteIcon className="w-5 h-5 shrink-0" />
              <span
                key={hud.votes}
                data-testid="hud-votes"
                className="font-mono-num text-base sm:text-lg font-extrabold text-amber-300 leading-none animate-hud-vote-pop"
              >
                {hud.votes}
              </span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="pointer-events-auto btn-glossy-blue flex items-center justify-center w-11 h-11 rounded-2xl border border-sky-200/40 text-white cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game"
              className="pointer-events-auto btn-glossy-orange flex items-center justify-center w-11 h-11 rounded-2xl border border-amber-200/40 text-white cursor-pointer"
            >
              <Pause className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Bottom Perimeter Row: Active Power-Ups & Live Mission Progress */}
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-2 min-w-[155px]">
            {activePowers.map((type) => {
              const remaining = hud.activePowerUps[type];
              const max = Math.max(1, hud.powerUpMaxDurations[type]);
              const pct = Math.max(0, Math.min(100, (remaining / max) * 100));
              const cfg = POWERUPS[type];
              return (
                <div
                  key={type}
                  data-testid={`hud-powerup-${type}`}
                  className="animate-hud-powerup-slide flex items-center gap-2.5 bg-[#08152e]/90 border border-sky-400/40 rounded-xl px-3 py-2 shadow-md"
                >
                  <PowerUpIcon type={type} className="w-5 h-5 shrink-0" />
                  <div className="flex-1 min-w-[108px]">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-white mb-1">
                      <span className="whitespace-nowrap">{cfg.name}</span>
                      <span className="font-mono-num text-amber-300">
                        {remaining.toFixed(1)}s
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full transition-all duration-75"
                        style={{ width: `${pct}%`, backgroundColor: cfg.color }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {hud.activeMission && (
            <div className="flex flex-col gap-0.5 bg-[#08152e]/88 border border-emerald-400/40 rounded-xl px-3 py-2 text-right">
              <div className="text-[11px] font-bold text-emerald-300">
                {hud.activeMission.title}
              </div>
              <div className="font-mono-num text-xs font-bold text-white">
                {hud.activeMissionProgress} / {hud.activeMission.target}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
