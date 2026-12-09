import React, { useEffect, useState } from 'react';
import {
  Clapperboard,
  Gamepad2,
  Gift,
  Play,
  Settings,
  Trophy,
  UserRound,
} from 'lucide-react';
import { CHARACTERS } from '../game/data';
import { getCopy } from '../game/i18n';
import {
  canClaimDailyReward,
  canClaimFreeVoteBonus,
  getClaimableMissionsCount,
} from '../game/storage';
import { formatCompactVotes } from '../game/rules';
import { SaveData } from '../game/types';
import { RailRushLogo, VoteIcon } from './GameIcons';

export type ActiveModalType =
  | null
  | 'characters'
  | 'missions'
  | 'rewards'
  | 'controls'
  | 'settings'
  | 'watchAd';

interface TitleScreenProps {
  save: SaveData;
  todayStr: string;
  onStart: () => void;
  onOpenModal: (modal: ActiveModalType) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  todayStr,
  onStart,
  onOpenModal,
}) => {
  const activeChar =
    CHARACTERS.find((c) => c.id === save.selectedCharacterId) ?? CHARACTERS[0];
  const copy = getCopy(save.settings.language);
  const dailyAvailable = canClaimDailyReward(save, todayStr);
  const freeBonusAvailable = canClaimFreeVoteBonus(save);
  const claimableMissions = getClaimableMissionsCount(save);
  const rewardsBadgeActive = dailyAvailable || freeBonusAvailable;

  // Smooth Vote balance roll-up animation
  const [displayedVotes, setDisplayedVotes] = useState(save.votes);
  useEffect(() => {
    if (displayedVotes === save.votes) return;
    const diff = save.votes - displayedVotes;
    const step = Math.ceil(Math.abs(diff) / 8) * Math.sign(diff);
    const id = window.setTimeout(() => {
      setDisplayedVotes((prev) =>
        Math.abs(save.votes - prev) <= Math.abs(step) ? save.votes : prev + step
      );
    }, 24);
    return () => window.clearTimeout(id);
  }, [displayedVotes, save.votes]);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex justify-center">
      {/* 9:16 Portrait Mobile-First HUD Frame */}
      <div className="relative w-full max-w-[460px] h-full flex flex-col justify-between px-3.5 pt-3 pb-4 sm:px-5 sm:py-5">
        {/* Top Currency Bar + Logo */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="w-full flex items-center justify-between gap-2">
            {/* Top-Left: Gold Star + Numbers + White VOTE */}
            <div className="pointer-events-auto flex items-center gap-2 bg-[#071126]/95 border-2 border-sky-400/65 rounded-full pl-2.5 pr-3.5 py-1.5 shadow-[0_6px_18px_rgba(8,14,34,0.75)]">
              <VoteIcon className="w-7 h-7 shrink-0" />
              <div className="flex items-baseline gap-1.5 pr-1">
                <span
                  data-testid="home-votes"
                  className="font-mono-num text-base sm:text-lg font-black text-amber-300 leading-none"
                  title={`${displayedVotes.toLocaleString()} VOTE`}
                >
                  {formatCompactVotes(displayedVotes)}
                </span>
                <span className="font-display text-xs font-extrabold italic tracking-wider text-white">
                  VOTE
                </span>
              </div>
            </div>

            {/* Top-Right: YouTube Channel Link Box + Best Score + Settings Gear */}
            <div className="pointer-events-auto flex items-center gap-2">
              <a
                href="https://www.youtube.com/@itsrex45"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube @itsrex45"
                className="btn-glossy-blue flex items-center gap-1.5 px-3 py-2 rounded-2xl text-white border-2 border-red-400/80 cursor-pointer bg-gradient-to-r from-red-600 to-rose-700 hover:brightness-110 shadow-[0_4px_12px_rgba(220,38,38,0.45)]"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white shrink-0" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
                <span className="font-display text-xs font-black tracking-wide">@itsrex45</span>
              </a>
              <div className="hidden xs:flex sm:flex items-center gap-1.5 bg-[#071126]/92 border border-sky-400/50 rounded-full px-3 py-1.5 text-xs shadow">
                <span className="text-sky-200 font-semibold">Best</span>
                <span className="font-mono-num font-bold text-white">
                  {save.highScore.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('settings')}
                aria-label="Open Settings"
                className="btn-glossy-blue flex items-center justify-center w-11 h-11 rounded-2xl text-white border-2 border-sky-200/75 cursor-pointer"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Centered Rail Rush Logo */}
          <div className="mt-0.5 flex justify-center">
            <RailRushLogo className="w-[285px] sm:w-[325px] h-auto" />
          </div>
        </div>

        {/* Middle Stage: Left Quick Actions (Rewards + Watch Ad) + Clear Center for 3D Runner */}
        <div className="relative flex-1 flex flex-col items-start justify-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenModal('rewards')}
            aria-label={copy.rewards}
            className="pointer-events-auto relative btn-glossy-orange flex flex-col items-center justify-center gap-1 w-[72px] py-2.5 rounded-2xl border-2 border-amber-200/75 text-white cursor-pointer"
          >
            {rewardsBadgeActive && (
              <span
                aria-label="Reward ready"
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 border-2 border-white text-[10px] font-extrabold text-white flex items-center justify-center shadow"
              >
                !
              </span>
            )}
            <Gift className="w-6 h-6 text-amber-200 drop-shadow" />
            <span className="font-display text-[10px] font-extrabold tracking-wide leading-none uppercase">
              {copy.rewards}
            </span>
          </button>

          <button
            type="button"
            data-testid="title-watch-ad-btn"
            onClick={() => onOpenModal('watchAd')}
            aria-label="Watch Video and Earn Coins"
            className="pointer-events-auto relative btn-glossy-play flex flex-col items-center justify-center gap-1 w-[72px] py-2 rounded-2xl border-2 border-amber-200/85 text-slate-950 cursor-pointer shadow-[0_4px_16px_rgba(245,158,11,0.45)]"
          >
            <span className="absolute -top-2 -right-1 px-1.5 py-0.5 rounded-full bg-emerald-600 border border-white text-[9px] font-black text-white leading-none shadow">
              +100
            </span>
            <Clapperboard className="w-6 h-6 text-slate-950 drop-shadow" />
            <span className="font-display text-[9px] font-black tracking-tight leading-tight uppercase text-center px-0.5">
              WATCH AD
            </span>
          </button>
        </div>

        {/* Lower Action Zone: Neon-Rimmed PLAY RUN CTA, Active Runner Bar, 3 Cyan-Rimmed Nav Buttons */}
        <div className="flex flex-col items-center gap-2.5">
          {/* Large Yellow PLAY RUN Button */}
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 w-full max-w-[320px]">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="btn-glossy-play w-full flex items-center justify-center gap-3 px-6 py-3 rounded-2xl border-2 border-pink-200/85 text-slate-950 font-display text-2xl font-black italic tracking-wide cursor-pointer whitespace-nowrap"
            >
              <Play className="w-7 h-7 fill-slate-950 stroke-slate-950 shrink-0" />
              <span>{copy.playRun}</span>
            </button>

            <div className="px-4 py-1 rounded-full bg-[#071126]/92 border border-sky-400/55 text-xs font-extrabold italic tracking-wider text-white uppercase shadow">
              {copy.activeRunner}:{' '}
              <span className="text-amber-300">{activeChar.name.toUpperCase()}</span>
            </div>
          </div>

          {/* Bottom 3 Glossy Cyan-Rimmed Blue Navigation Buttons */}
          <nav
            aria-label="Main Menu Navigation"
            className="pointer-events-auto w-full grid grid-cols-3 gap-2.5"
          >
            <button
              type="button"
              onClick={() => onOpenModal('characters')}
              className="btn-glossy-blue flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl border-2 border-sky-200/75 text-white cursor-pointer min-h-[60px]"
            >
              <UserRound className="w-5 h-5 text-white shrink-0" />
              <span className="font-display text-[11px] font-extrabold tracking-wider whitespace-nowrap">
                {copy.runners}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('missions')}
              className="relative btn-glossy-blue flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl border-2 border-sky-200/75 text-white cursor-pointer min-h-[60px]"
            >
              {claimableMissions > 0 && (
                <span className="absolute -top-1.5 -right-1 w-5 h-5 rounded-full bg-red-600 border-2 border-white text-[10px] font-extrabold text-white flex items-center justify-center">
                  {claimableMissions}
                </span>
              )}
              <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
              <span className="font-display text-[11px] font-extrabold tracking-wider whitespace-nowrap">
                {copy.missions}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('controls')}
              className="btn-glossy-blue flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl border-2 border-sky-200/75 text-white cursor-pointer min-h-[60px]"
            >
              <Gamepad2 className="w-5 h-5 text-sky-100 shrink-0" />
              <span className="font-display text-[11px] font-extrabold tracking-wider whitespace-nowrap">
                {copy.controls}
              </span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
};
