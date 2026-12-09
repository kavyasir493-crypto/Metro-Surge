import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Clapperboard,
  Clock,
  FileText,
  Flame,
  Gift,
  Home,
  Lock,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CHARACTERS,
  DAILY_REWARDS,
  FREE_VOTE_BONUS_AMOUNT,
  FREE_VOTE_COOLDOWN_MS,
  MISSIONS,
  REVIVE_COST,
  VOTE_PACKS,
} from '../game/data';
import { LANGUAGE_LABELS, getCopy } from '../game/i18n';
import {
  canClaimDailyReward,
  canClaimFreeVoteBonus,
} from '../game/storage';
import { formatCompactVotes } from '../game/rules';
import {
  LanguageCode,
  QualityMode,
  RunStats,
  SaveData,
  TimeOfDayMode,
} from '../game/types';
import {
  RunnerAvatarSvg,
  VoteIcon,
} from './GameIcons';
import { ActiveModalType } from './TitleScreen';

interface ModalsProps {
  activeModal: ActiveModalType;
  save: SaveData;
  todayStr: string;
  rewardBanner: string | null;
  onClose: () => void;
  onSelectOrUnlockChar: (charId: string) => void;
  onSelectOrUnlockSkin: (charId: string, skinId: string) => void;
  onClaimDaily: () => void;
  onClaimFreeVoteBonus: () => void;
  onClaimVotePack: (packId: string) => void;
  onClaimMission: (missionId: string) => void;
  onUpdateSettings: (partial: Partial<SaveData['settings']>) => void;
  onOpenWatchAdModal?: () => void;
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getMsUntilMidnight(): number {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export const MetaModals: React.FC<ModalsProps> = ({
  activeModal,
  save,
  todayStr,
  rewardBanner,
  onClose,
  onSelectOrUnlockChar,
  onSelectOrUnlockSkin,
  onClaimDaily,
  onClaimFreeVoteBonus,
  onClaimVotePack,
  onClaimMission,
  onUpdateSettings,
  onOpenWatchAdModal,
}) => {
  const [inspectCharId, setInspectCharId] = useState<string>(save.selectedCharacterId);
  const [legalView, setLegalView] = useState<'none' | 'privacy' | 'terms'>('none');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (activeModal !== 'rewards') return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeModal]);

  useEffect(() => {
    setLegalView('none');
  }, [activeModal]);

  if (!activeModal) return null;

  const inspectedChar =
    CHARACTERS.find((c) => c.id === inspectCharId) ?? CHARACTERS[0];
  const isInspectedUnlocked = save.unlockedCharacters.includes(inspectedChar.id);
  const currentSkinId =
    save.selectedSkinByChar[inspectedChar.id] ?? inspectedChar.skins[0].id;
  const freeVoteReady = canClaimFreeVoteBonus(save, nowMs);
  const freeVoteRemainMs = Math.max(
    0,
    FREE_VOTE_COOLDOWN_MS - (nowMs - save.lastFreeVoteClaimAt)
  );
  const dailyReady = canClaimDailyReward(save, todayStr);
  const dailyCountdown = formatCountdown(getMsUntilMidnight());

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-[#040a18]/80"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-modal-pop w-full max-w-xl max-h-[88vh] flex flex-col bg-[#0b1936] border-2 border-sky-400/45 rounded-3xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#081226] border-b border-sky-400/25">
          <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-amber-300">
            {activeModal === 'characters' && 'RUNNERS'}
            {activeModal === 'missions' && 'MISSIONS'}
            {activeModal === 'rewards' && 'REWARDS'}
            {activeModal === 'controls' && 'CONTROLS'}
            {activeModal === 'settings' && 'SETTINGS'}
          </h2>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-[#0b1936] border border-amber-400/40 rounded-xl px-2.5 py-1 font-mono-num text-xs sm:text-sm font-extrabold text-amber-300">
              <VoteIcon className="w-4 h-4" />
              <span title={`${save.votes.toLocaleString()} VOTE`}>
                {formatCompactVotes(save.votes)} VOTE
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Reward Celebration Banner */}
        {rewardBanner && (
          <div className="animate-reward-burst mx-5 mt-3 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{rewardBanner}</span>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto modal-scroll space-y-5">
          {/* 1. RUNNERS SCREEN */}
          {activeModal === 'characters' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {CHARACTERS.map((ch) => {
                  const unlocked = save.unlockedCharacters.includes(ch.id);
                  const selected = save.selectedCharacterId === ch.id;
                  const inspecting = inspectedChar.id === ch.id;
                  return (
                    <div
                      key={ch.id}
                      className={`flex flex-col items-center p-3 rounded-2xl border-2 text-center transition-colors ${
                        selected
                          ? 'bg-sky-900/50 border-amber-400'
                          : inspecting
                            ? 'bg-slate-900/90 border-sky-400'
                            : 'bg-[#081226]/90 border-white/10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setInspectCharId(ch.id)}
                        className="flex flex-col items-center w-full cursor-pointer"
                      >
                        <RunnerAvatarSvg character={ch} className="w-16 h-16 mb-2" />
                        <div className="font-display font-extrabold text-sm text-white truncate w-full">
                          {ch.name}
                        </div>
                        <div className="text-[11px] text-sky-200 truncate w-full mb-2">
                          {ch.title}
                        </div>
                      </button>

                      {selected ? (
                        <span className="w-full py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-extrabold">
                          Selected
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            setInspectCharId(ch.id);
                            onSelectOrUnlockChar(ch.id);
                          }}
                          className="btn-glossy-blue w-full py-1.5 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                        >
                          Select
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={save.votes < ch.cost}
                          onClick={() => {
                            setInspectCharId(ch.id);
                            onSelectOrUnlockChar(ch.id);
                          }}
                          className="btn-glossy-yellow disabled:opacity-45 w-full flex items-center justify-center gap-1 py-1.5 rounded-xl text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          <Lock className="w-3 h-3" />
                          <span>{formatCompactVotes(ch.cost)} VOTE</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Inspected Runner Bio & Outfits */}
              <div className="p-4 rounded-2xl bg-[#081226] border border-sky-400/25 space-y-3">
                <div className="flex items-center gap-3">
                  <RunnerAvatarSvg
                    character={inspectedChar}
                    skinIndex={Math.max(
                      0,
                      inspectedChar.skins.findIndex((s) => s.id === currentSkinId)
                    )}
                    className="w-14 h-14 shrink-0"
                  />
                  <div>
                    <h3 className="font-display text-base font-extrabold text-white">
                      {inspectedChar.name} · {inspectedChar.title}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">{inspectedChar.bio}</p>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-sky-200 mb-2">Outfits</div>
                  <div className="flex flex-wrap gap-2">
                    {inspectedChar.skins.map((sk) => {
                      const skinKey = `${inspectedChar.id}:${sk.id}`;
                      const skinOwned = save.unlockedSkins.includes(skinKey);
                      const skinEquipped = currentSkinId === sk.id && isInspectedUnlocked;
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={!isInspectedUnlocked || (!skinOwned && save.votes < sk.cost)}
                          onClick={() => onSelectOrUnlockSkin(inspectedChar.id, sk.id)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-45 ${
                            skinEquipped
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-white/15 text-slate-200 hover:border-sky-400'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-sm border border-white/30"
                            style={{ backgroundColor: sk.primaryColor }}
                          />
                          <span>{sk.name}</span>
                          {!skinOwned && (
                            <span className="font-mono-num text-amber-300">
                              {formatCompactVotes(sk.cost)} VOTE
                            </span>
                          )}
                          {skinEquipped && <Check className="w-3.5 h-3.5 text-amber-300" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}



          {/* 4. REWARDS SCREEN (Left Rewards Gift Button) */}
          {activeModal === 'rewards' && (
            <div className="space-y-5">
              {/* Start.io Rewarded Video Feature Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#081226] border-2 border-amber-400/50 shadow-[0_4px_16px_rgba(245,158,11,0.2)]">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/30 shrink-0">
                    <Clapperboard className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-extrabold text-sm text-white">
                        Start.io Rewarded Video
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-[10px] font-black uppercase">
                        +100 Coins
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Watch 1 complete video = Earn 100 Coins / Votes
                    </div>
                  </div>
                </div>
                {onOpenWatchAdModal && (
                  <button
                    type="button"
                    onClick={onOpenWatchAdModal}
                    className="btn-glossy-play px-4 py-2.5 rounded-xl text-slate-950 font-display font-black text-xs whitespace-nowrap cursor-pointer uppercase shadow"
                  >
                    WATCH VIDEO & EARN COINS
                  </button>
                )}
              </div>

              {/* Free Timed Vote Drop */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#081226] border-2 border-emerald-400/40">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-300 shrink-0">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-sm text-white">
                      Free Vote Drop (+{FREE_VOTE_BONUS_AMOUNT} VOTE)
                    </div>
                    <div className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-sky-300" />
                      <span>
                        {freeVoteReady
                          ? 'Ready to collect now!'
                          : `Next drop in ${formatCountdown(freeVoteRemainMs)}`}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!freeVoteReady}
                  onClick={onClaimFreeVoteBonus}
                  className="btn-glossy-green disabled:opacity-45 px-4 py-2 rounded-xl text-white font-extrabold text-xs whitespace-nowrap cursor-pointer"
                >
                  {freeVoteReady ? 'Claim Free' : 'Cooldown'}
                </button>
              </div>

              {/* Consecutive Daily Login Streak */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-display font-bold text-sky-200 flex items-center gap-1.5 whitespace-nowrap">
                    <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                    Streak: Day {save.dailyStreak} / 7
                  </span>
                  <span className="font-mono-num text-slate-300 whitespace-nowrap">
                    Reset in {dailyCountdown}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DAILY_REWARDS.map((d, idx) => {
                    const streakIdx = save.dailyStreak % DAILY_REWARDS.length;
                    const claimedToday = !dailyReady;
                    const isPast =
                      idx < save.dailyStreak && !(save.dailyStreak === 7 && idx === 0);
                    const isCurrent = idx === streakIdx && !claimedToday;
                    return (
                      <div
                        key={d.day}
                        className={`flex flex-col items-center p-2.5 rounded-2xl border-2 text-center ${
                          isCurrent
                            ? 'bg-amber-400/15 border-amber-400'
                            : isPast
                              ? 'bg-emerald-950/35 border-emerald-500/40'
                              : 'bg-[#081226] border-white/10'
                        }`}
                      >
                        <span className="text-[11px] font-bold text-sky-200">{d.label}</span>
                        <Gift className="w-5 h-5 my-1 text-amber-300" />
                        <span className="font-mono-num text-xs font-extrabold text-white">
                          +{d.votes} VOTE
                        </span>
                        <span className="text-[10px] font-bold mt-0.5 text-emerald-300">
                          {isPast ? 'Claimed' : isCurrent ? 'Ready' : d.mysteryBox ? '+ Bonus' : 'Locked'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={!dailyReady}
                    onClick={onClaimDaily}
                    className="btn-glossy-yellow disabled:opacity-45 w-full sm:w-auto px-6 py-2.5 rounded-xl text-slate-950 font-extrabold text-sm cursor-pointer"
                  >
                    {dailyReady ? 'Claim Daily Reward' : `Claimed · Next in ${dailyCountdown}`}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 5. MISSIONS SCREEN */}
          {activeModal === 'missions' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                {MISSIONS.map((m) => {
                  const completed = save.completedMissions.includes(m.id);
                  const claimed = save.claimedMissions.includes(m.id);
                  const prog = completed ? m.target : save.missionProgress[m.id] ?? 0;
                  const pct = Math.min(100, Math.round((prog / m.target) * 100));
                  return (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-2xl bg-[#081226] border border-white/10"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/30 text-amber-300 shrink-0">
                            <Trophy className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-display font-bold text-sm text-white">
                              {m.title}
                            </div>
                            <div className="text-xs text-slate-300">{m.description}</div>
                            <div className="flex items-center gap-2 mt-1 text-xs font-mono-num">
                              <span className="text-sky-300">
                                {prog} / {m.target}
                              </span>
                              <span aria-hidden="true" className="text-slate-500">
                                ·
                              </span>
                              <span className="text-amber-300 font-bold">
                                +{m.rewardVotes} VOTE
                              </span>
                            </div>
                          </div>
                        </div>

                        {claimed ? (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-extrabold text-emerald-300 whitespace-nowrap">
                            Claimed
                          </span>
                        ) : completed ? (
                          <button
                            type="button"
                            onClick={() => onClaimMission(m.id)}
                            className="btn-glossy-green px-3.5 py-2 rounded-xl text-white text-xs font-extrabold whitespace-nowrap cursor-pointer"
                          >
                            Claim
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-slate-300 whitespace-nowrap">
                            {pct}%
                          </span>
                        )}
                      </div>

                      <div className="w-full h-2 rounded-full bg-slate-800 mt-2.5 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-sky-200 mb-2.5">
                  Milestones
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACHIEVEMENTS.map((a) => {
                    const claimed = save.claimedAchievements.includes(a.id);
                    return (
                      <div
                        key={a.id}
                        className={`p-3 rounded-2xl border ${
                          claimed
                            ? 'bg-emerald-950/30 border-emerald-500/40'
                            : 'bg-[#081226] border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-white">{a.title}</span>
                          <span
                            className={`text-xs font-mono-num font-bold ${
                              claimed ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {claimed ? 'Claimed' : `+${a.rewardVotes} VOTE`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{a.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 6. CONTROLS SCREEN */}
          {activeModal === 'controls' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#081226] border border-sky-400/25">
                  <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-sky-500/20 text-sky-300 shrink-0">
                    <ArrowLeft className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Swipe Left to Move Left
                    </div>
                    <div className="text-xs text-slate-300">Keyboard: A or Left Arrow</div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#081226] border border-sky-400/25">
                  <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-sky-500/20 text-sky-300 shrink-0">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Swipe Right to Move Right
                    </div>
                    <div className="text-xs text-slate-300">Keyboard: D or Right Arrow</div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#081226] border border-amber-400/25">
                  <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-amber-400/20 text-amber-300 shrink-0">
                    <ArrowUp className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Swipe Up to Jump
                    </div>
                    <div className="text-xs text-slate-300">Keyboard: W, Up Arrow, or Space</div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-[#081226] border border-orange-400/25">
                  <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-orange-500/20 text-orange-300 shrink-0">
                    <ArrowDown className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Swipe Down to Slide
                    </div>
                    <div className="text-xs text-slate-300">Keyboard: S or Down Arrow</div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#081226] border border-white/10 text-xs text-slate-300">
                Collect gold star VOTE tokens, jump over railway barriers, slide under overhead
                gantries, and pick up Vote Magnet, Shield, Speed Boost, Double Vote, and Super
                Jump power-ups.
              </div>
            </div>
          )}

          {/* 7. SETTINGS SCREEN */}
          {activeModal === 'settings' && (
            <div className="space-y-4">
              {legalView !== 'none' ? (
                <div className="p-4 rounded-2xl bg-[#081226] border border-sky-400/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-amber-300">
                      {legalView === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setLegalView('none')}
                      className="px-3 py-1 rounded-lg bg-slate-800 text-xs font-bold text-white cursor-pointer"
                    >
                      Back
                    </button>
                  </div>
                  {legalView === 'privacy' ? (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Rail Rush — City Express Runner stores your Vote balance, unlocked runners,
                      high scores, and settings locally in your device browser storage. No personal
                      data, contacts, or tracking telemetry are collected or transmitted to external
                      servers.
                    </p>
                  ) : (
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Rail Rush — City Express Runner is an original interactive arcade runner game
                      provided for entertainment. All in-game Vote points, outfits, and power-ups
                      are virtual game progression items with no real-world monetary value.
                    </p>
                  )}
                </div>
              ) : (
                <>
                  {/* Sound ON/OFF */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#081226] border border-white/10">
                    <div>
                      <div className="font-bold text-sm text-white">Sound Effects</div>
                      <div className="text-xs text-slate-400">Jumps, Vote chimes, and run end</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ sfxEnabled: !save.settings.sfxEnabled })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                        save.settings.sfxEnabled
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {save.settings.sfxEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Music ON/OFF */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#081226] border border-white/10">
                    <div>
                      <div className="font-bold text-sm text-white">Music</div>
                      <div className="text-xs text-slate-400">Upbeat metro soundtrack</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ musicEnabled: !save.settings.musicEnabled })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                        save.settings.musicEnabled
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {save.settings.musicEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Vibration ON/OFF */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#081226] border border-white/10">
                    <div>
                      <div className="font-bold text-sm text-white">Vibration</div>
                      <div className="text-xs text-slate-400">Tactile feedback on swipes & hits</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          vibrationEnabled: !save.settings.vibrationEnabled,
                        })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                        save.settings.vibrationEnabled
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {save.settings.vibrationEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Graphics Quality */}
                  <div className="p-3.5 rounded-2xl bg-[#081226] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white">Graphics Quality</span>
                      <span className="text-[11px] font-semibold text-amber-300">
                        {save.settings.quality === 'high' ? 'High Shadows' : 'Balanced Performance'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'balanced', label: 'Balanced' },
                          { id: 'high', label: 'High' },
                        ] as { id: QualityMode; label: string }[]
                      ).map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => onUpdateSettings({ quality: q.id })}
                          className={`py-2 px-2.5 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                            save.settings.quality === q.id
                              ? 'bg-amber-400 text-slate-950 shadow-md'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Language Selection */}
                  <div className="p-3.5 rounded-2xl bg-[#081226] border border-white/10 space-y-2">
                    <div className="font-bold text-sm text-white">Language</div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {LANGUAGE_LABELS.map((lang) => (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ language: lang.code as LanguageCode })
                          }
                          className={`py-2 px-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                            save.settings.language === lang.code
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Lighting Time */}
                  <div className="p-3.5 rounded-2xl bg-[#081226] border border-white/10 space-y-2">
                    <div className="font-bold text-sm text-white">City Lighting</div>
                    <div className="grid grid-cols-4 gap-2">
                      {(['auto', 'day', 'sunset', 'night'] as TimeOfDayMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onUpdateSettings({ timeOfDay: mode })}
                          className={`py-2 px-2 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                            save.settings.timeOfDay === mode
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Master Volume */}
                  <div className="p-3.5 rounded-2xl bg-[#081226] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-bold text-white">
                        <Volume2 className="w-4 h-4 text-sky-400" /> Master Volume
                      </span>
                      <span className="font-mono-num text-xs text-slate-300">
                        {Math.round(save.settings.volume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={save.settings.volume}
                      onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  {/* Privacy Policy & Terms */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setLegalView('privacy')}
                      className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-200 cursor-pointer"
                    >
                      <Shield className="w-4 h-4" />
                      <span>Privacy Policy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegalView('terms')}
                      className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-200 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Terms & Conditions</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  language: LanguageCode;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleMute: () => void;
  isMuted: boolean;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  language,
  onResume,
  onRestart,
  onHome,
  onToggleMute,
  isMuted,
}) => {
  const copy = getCopy(language);
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#040a18]/80"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-modal-pop w-full max-w-sm bg-[#0b1936] border-2 border-sky-400/45 rounded-3xl p-6 shadow-2xl space-y-5 text-center">
        <h2 className="font-display text-2xl font-extrabold text-amber-300">{copy.paused}</h2>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="btn-glossy-yellow flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl text-slate-950 font-display font-extrabold text-base cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>{copy.resume}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="btn-glossy-blue flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-white font-bold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{copy.retry}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>{isMuted ? 'Unmute Audio' : 'Mute Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onHome}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-[#081226] hover:bg-slate-800 border border-white/15 text-slate-200 font-semibold text-sm cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{copy.home}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  run: RunStats;
  highScore: number;
  totalVotes: number;
  isNewBest: boolean;
  language: LanguageCode;
  onRevive: () => void;
  onRestart: () => void;
  onHome: () => void;
  onWatchAd?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  run,
  highScore,
  totalVotes,
  isNewBest,
  language,
  onRevive,
  onRestart,
  onHome,
  onWatchAd,
}) => {
  const canRevive = !run.revivedUsed && totalVotes >= REVIVE_COST;
  const copy = getCopy(language);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#040a18]/85"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-modal-pop w-full max-w-md max-h-[90vh] overflow-y-auto modal-scroll bg-[#0b1936] border-2 border-amber-400/50 rounded-3xl p-6 shadow-2xl space-y-4 text-center">
        <div>
          {isNewBest && (
            <div className="text-xs font-extrabold text-amber-300 tracking-wider uppercase mb-1">
              New Best Score!
            </div>
          )}
          <h2 className="font-display text-3xl font-black text-white tracking-wide">
            {copy.runOver}
          </h2>
        </div>

        {/* 4 Requested Metrics: Final Score, Distance Traveled, Vote Collected, Best Score */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-2xl bg-[#081226] border border-sky-400/25">
            <div className="text-xs text-sky-200">{copy.score}</div>
            <div
              data-testid="gameover-score"
              className="font-mono-num text-xl font-extrabold text-white mt-0.5"
            >
              {Math.floor(run.score).toLocaleString()}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#081226] border border-sky-400/25">
            <div className="text-xs text-sky-200">{copy.bestScore}</div>
            <div className="font-mono-num text-xl font-extrabold text-sky-300 mt-0.5">
              {highScore.toLocaleString()}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#081226] border border-sky-400/25">
            <div className="text-xs text-sky-200">{copy.distance}</div>
            <div className="font-mono-num text-lg font-extrabold text-white mt-0.5">
              {Math.floor(run.distance)}m
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#081226] border border-amber-400/35">
            <div className="text-xs text-amber-200">{copy.voteCollected}</div>
            <div className="flex items-center justify-center gap-1.5 font-mono-num text-lg font-extrabold text-amber-300 mt-0.5">
              <VoteIcon className="w-4 h-4" />
              <span>+{run.votesCollected}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {!run.revivedUsed && (
            <button
              type="button"
              disabled={!canRevive}
              onClick={onRevive}
              className="btn-glossy-blue disabled:opacity-40 flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-white font-extrabold text-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>
                {copy.revive} ({REVIVE_COST} VOTE)
              </span>
            </button>
          )}

          {onWatchAd && (
            <button
              type="button"
              data-testid="gameover-watch-ad-btn"
              onClick={onWatchAd}
              className="btn-glossy-play flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-slate-950 font-display font-black text-sm cursor-pointer uppercase shadow"
            >
              <Clapperboard className="w-4 h-4 fill-slate-950" />
              <span>WATCH VIDEO & EARN COINS (+100)</span>
            </button>
          )}

          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="btn-glossy-yellow flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl text-slate-950 font-display font-black text-lg cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{copy.retry}</span>
          </button>

          <button
            type="button"
            onClick={onHome}
            className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-[#081226] hover:bg-slate-800 border border-white/15 text-slate-200 font-bold text-sm cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{copy.home}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
