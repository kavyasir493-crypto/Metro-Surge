import React, { useEffect, useState } from 'react';
import {
  Gamepad2,
  Gift,
  Play,
  Plus,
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
import { SaveData } from '../game/types';
import { MetroSurgeLogo, VoteIcon } from './GameIcons';

export type ActiveModalType =
  | null
  | 'characters'
  | 'missions'
  | 'rewards'
  | 'vote_store'
  | 'controls'
  | 'settings'
  | 'admin_ads';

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
        <div className="flex flex-col items-center gap-2">
          <div className="w-full flex items-center justify-between gap-2">
            {/* Top-Left: Gold Star + VOTE + Green Plus (+) */}
            <div className="pointer-events-auto flex items-center gap-2 bg-[#08152e]/95 border-2 border-sky-400/50 rounded-2xl pl-2.5 pr-1.5 py-1.5 shadow-[0_6px_16px_rgba(8,18,38,0.65)]">
              <VoteIcon className="w-7 h-7 shrink-0" />
              <div className="flex items-baseline gap-1.5 pr-1">
                <span
                  data-testid="home-votes"
                  className="font-mono-num text-base sm:text-lg font-extrabold text-amber-300 leading-none"
                >
                  {displayedVotes.toLocaleString()}
                </span>
                <span className="font-display text-xs font-extrabold tracking-wider text-amber-100">
                  VOTE
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('vote_store')}
                aria-label="Add Votes"
                className="btn-glossy-green flex items-center justify-center w-8 h-8 rounded-xl text-white border border-emerald-200/50 cursor-pointer shrink-0"
              >
                <Plus className="w-5 h-5 stroke-[3]" />
              </button>
            </div>

            {/* Top-Right: Best Score + Settings Gear */}
            <div className="pointer-events-auto flex items-center gap-2">
              <div className="hidden xs:flex sm:flex items-center gap-1.5 bg-[#08152e]/90 border border-sky-400/35 rounded-xl px-2.5 py-1.5 text-xs">
                <span className="text-sky-200 font-semibold">Best</span>
                <span className="font-mono-num font-bold text-white">
                  {save.highScore.toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('settings')}
                aria-label="Open Settings"
                className="btn-glossy-blue flex items-center justify-center w-11 h-11 rounded-2xl text-white border border-sky-200/40 cursor-pointer"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Centered Futuristic Metro Train Logo */}
          <div className="mt-1 flex justify-center">
            <MetroSurgeLogo className="w-[270px] sm:w-[310px] h-auto" />
          </div>
        </div>

        {/* Middle Stage: Left Rewards Button + Clear Center for 3D Yogi Ji */}
        <div className="relative flex-1 flex items-center justify-start">
          <button
            type="button"
            onClick={() => onOpenModal('rewards')}
            aria-label={copy.rewards}
            className="pointer-events-auto relative btn-glossy-orange flex flex-col items-center justify-center gap-1 w-16 py-2.5 rounded-2xl border-2 border-amber-200/55 text-white cursor-pointer"
          >
            {rewardsBadgeActive && (
              <span
                aria-label="Reward ready"
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 border-2 border-white text-[10px] font-extrabold text-white flex items-center justify-center shadow"
              >
                !
              </span>
            )}
            <Gift className="w-6 h-6 text-amber-100 drop-shadow" />
            <span className="font-display text-[11px] font-extrabold tracking-wide leading-none">
              {copy.rewards}
            </span>
          </button>
        </div>

        {/* Lower Action Zone: Play Run CTA, Active Runner Label, 4 Blue Nav Buttons */}
        <div className="flex flex-col items-center gap-3">
          {/* Large Yellow PLAY RUN Button */}
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 w-full max-w-[300px]">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="btn-glossy-yellow w-full flex items-center justify-center gap-3 px-6 py-3.5 rounded-2xl border-2 border-yellow-100/80 text-slate-950 font-display text-2xl font-black tracking-wide cursor-pointer whitespace-nowrap"
            >
              <Play className="w-7 h-7 fill-slate-950 stroke-slate-950 shrink-0" />
              <span>{copy.playRun}</span>
            </button>

            <div className="px-3.5 py-1 rounded-lg bg-[#08152e]/85 border border-sky-400/30 text-xs font-extrabold tracking-wider text-sky-100 uppercase">
              {copy.activeRunner}:{' '}
              <span className="text-amber-300">{activeChar.name.toUpperCase()}</span>
            </div>
          </div>

          {/* Bottom 3 Glossy Blue Navigation Buttons */}
          <nav
            aria-label="Main Menu Navigation"
            className="pointer-events-auto w-full grid grid-cols-3 gap-2.5"
          >
            <button
              type="button"
              onClick={() => onOpenModal('characters')}
              className="btn-glossy-blue flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl border border-sky-200/45 text-white cursor-pointer min-h-[58px]"
            >
              <UserRound className="w-5 h-5 text-amber-200 shrink-0" />
              <span className="font-display text-[11px] font-extrabold tracking-wide whitespace-nowrap">
                {copy.runners}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('missions')}
              className="relative btn-glossy-blue flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl border border-sky-200/45 text-white cursor-pointer min-h-[58px]"
            >
              {claimableMissions > 0 && (
                <span className="absolute -top-1.5 -right-1 w-5 h-5 rounded-full bg-red-600 border-2 border-white text-[10px] font-extrabold text-white flex items-center justify-center">
                  {claimableMissions}
                </span>
              )}
              <Trophy className="w-5 h-5 text-amber-200 shrink-0" />
              <span className="font-display text-[11px] font-extrabold tracking-wide whitespace-nowrap">
                {copy.missions}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('controls')}
              className="btn-glossy-blue flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl border border-sky-200/45 text-white cursor-pointer min-h-[58px]"
            >
              <Gamepad2 className="w-5 h-5 text-amber-200 shrink-0" />
              <span className="font-display text-[11px] font-extrabold tracking-wide whitespace-nowrap">
                {copy.controls}
              </span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
};
