import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clapperboard,
  Coins,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Smartphone,
  X,
} from 'lucide-react';
import {
  AdStatus,
  REWARDED_VIDEO_COIN_AMOUNT,
  isNativeStartIoBridgeAvailable,
  requestStartIoRewardedVideo,
} from '../game/startio';
import { formatCompactVotes } from '../game/rules';
import { VoteIcon } from './GameIcons';

interface RewardedVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCoins: number;
  onRewardClaimed: (coinsEarned: number, txNonce: string) => void;
  onPlaySuccessAudio?: () => void;
  onPlayClickAudio?: () => void;
}

export const RewardedVideoModal: React.FC<RewardedVideoModalProps> = ({
  isOpen,
  onClose,
  currentCoins,
  onRewardClaimed,
  onPlaySuccessAudio,
  onPlayClickAudio,
}) => {
  const [adStatus, setAdStatus] = useState<AdStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [earnedCoins, setEarnedCoins] = useState<number>(0);
  const [isNativeBridge, setIsNativeBridge] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsNativeBridge(isNativeStartIoBridgeAvailable());
      setAdStatus('idle');
      setStatusMessage(null);
      setEarnedCoins(0);
    }
  }, [isOpen]);

  const handleWatchAd = useCallback(() => {
    if (onPlayClickAudio) onPlayClickAudio();
    setAdStatus('checking');
    setStatusMessage('Checking video ad availability...');

    requestStartIoRewardedVideo({
      onStatusChange: (status, msg) => {
        setAdStatus(status);
        if (msg) setStatusMessage(msg);
      },
      onSuccess: (amount, nonce) => {
        setEarnedCoins(amount);
        setAdStatus('completed');
        setStatusMessage(`Reward verified! +${amount} Coins added.`);
        if (onPlaySuccessAudio) onPlaySuccessAudio();
        onRewardClaimed(amount, nonce);
      },
      onError: (errMsg) => {
        setAdStatus('failed');
        setStatusMessage(errMsg);
      },
    });
  }, [onPlayClickAudio, onPlaySuccessAudio, onRewardClaimed]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#040a18]/85 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
    >
      <div className="animate-modal-pop relative w-full max-w-md bg-[#0b1936] border-2 border-amber-400/50 rounded-3xl p-5 sm:p-6 shadow-[0_12px_40px_rgba(8,18,38,0.9)] text-white overflow-hidden">
        {/* Glow accent */}
        <div className="absolute -top-20 -right-20 w-44 h-44 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-44 h-44 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative flex items-center justify-between border-b border-sky-400/20 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/30">
              <Clapperboard className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="rewarded-ad-title"
                className="font-display text-lg sm:text-xl font-black text-amber-300 tracking-wide"
              >
                REWARDED VIDEO
              </h2>
              <span className="text-[11px] font-bold text-sky-200">
                Start.io Official Network
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close rewarded video modal"
            className="flex items-center justify-center w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Coin Balance Display */}
        <div className="relative flex items-center justify-between p-3 rounded-2xl bg-[#081226] border border-sky-400/25 mb-4">
          <span className="text-xs text-sky-200 font-semibold">Current Balance</span>
          <div className="flex items-center gap-1.5 font-mono-num font-extrabold text-amber-300 text-sm sm:text-base">
            <VoteIcon className="w-5 h-5" />
            <span>{formatCompactVotes(currentCoins)} Coins</span>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="relative flex flex-col items-center text-center py-2 space-y-3">
          {adStatus === 'idle' && (
            <>
              <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400/25 to-orange-500/20 border-2 border-amber-400/60 flex items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.3)]">
                <Coins className="w-10 h-10 text-amber-300 animate-bounce" />
                <span className="absolute -bottom-2 px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-display font-black text-[11px] uppercase tracking-wider shadow">
                  +{REWARDED_VIDEO_COIN_AMOUNT} Coins
                </span>
              </div>

              <div>
                <h3 className="font-display font-black text-xl text-white mt-2">
                  Watch Video & Earn Coins
                </h3>
                <p className="text-xs text-slate-300 mt-1 max-w-xs mx-auto leading-relaxed">
                  Watch 1 complete Start.io video advertisement to receive an instant reward of{' '}
                  <strong className="text-amber-300 font-extrabold">
                    +{REWARDED_VIDEO_COIN_AMOUNT} Coins / Votes
                  </strong>.
                </p>
              </div>

              <div className="w-full pt-2">
                <button
                  type="button"
                  data-testid="btn-watch-ad"
                  onClick={handleWatchAd}
                  className="btn-glossy-play w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl text-slate-950 font-display font-black text-base italic tracking-wide cursor-pointer uppercase shadow-lg"
                >
                  <Play className="w-5 h-5 fill-slate-950 stroke-slate-950" />
                  <span>WATCH VIDEO & EARN COINS</span>
                </button>
              </div>
            </>
          )}

          {(adStatus === 'checking' || adStatus === 'loading' || adStatus === 'showing') && (
            <div className="py-6 space-y-4">
              <div className="relative w-20 h-20 rounded-full border-4 border-amber-400/20 border-t-amber-400 animate-spin mx-auto flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-amber-300 animate-spin" />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-lg text-white">
                  {adStatus === 'showing' ? 'Video In Progress' : 'Loading Start.io Ad...'}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  {statusMessage || 'Please wait while the rewarded video loads.'}
                </p>
                <p className="text-[11px] text-amber-300/80 mt-1.5 font-semibold">
                  ⚠️ Do not close or skip early to guarantee your reward.
                </p>
              </div>
            </div>
          )}

          {adStatus === 'completed' && (
            <div className="animate-reward-burst py-4 space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto text-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.35)]">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <div className="flex items-center justify-center gap-1.5 text-amber-300 font-display font-black text-2xl">
                  <Sparkles className="w-6 h-6" />
                  <span>+{earnedCoins} COINS ADDED!</span>
                </div>
                <p className="text-xs text-emerald-200 mt-1 font-semibold">
                  Video verified. Your coin balance has been updated.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-glossy-green w-full py-3 px-6 rounded-2xl text-slate-950 font-display font-extrabold text-sm cursor-pointer uppercase shadow"
                >
                  Awesome! Continue Game
                </button>
              </div>
            </div>
          )}

          {(adStatus === 'failed' || adStatus === 'unavailable') && (
            <div className="py-4 space-y-3">
              <div className="w-14 h-14 rounded-full bg-red-500/20 border-2 border-red-400/80 flex items-center justify-center mx-auto text-red-400">
                <AlertCircle className="w-7 h-7" />
              </div>

              <div>
                <h3 className="font-display font-extrabold text-base text-red-300">
                  Ad Unavailable
                </h3>
                <p className="text-xs text-slate-200 mt-1.5 px-3 py-2 rounded-xl bg-red-950/40 border border-red-500/30 leading-relaxed font-semibold">
                  {statusMessage || 'Video ad is not available right now. Please try again later.'}
                </p>
              </div>

              {!isNativeBridge && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-sky-400/30 text-left space-y-1.5">
                  <div className="flex items-center gap-1.5 text-sky-300 text-xs font-bold">
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>Android APK Required for Live Start.io Ads</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-normal">
                    Start.io Rewarded Video ads run on Android devices via the official Start.io Android SDK. When run inside the custom Android WebView APK, real video ads will load and reward you automatically.
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-1 w-full">
                <button
                  type="button"
                  onClick={handleWatchAd}
                  className="btn-glossy-yellow flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-slate-950 font-bold text-xs cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Security & Policy Footer */}
        <div className="border-t border-sky-400/15 pt-3 mt-3 text-center">
          <p className="text-[10px] text-slate-400">
            Official Start.io Rewarded Video Ads · One reward per completed ad · Replay protected
          </p>
        </div>
      </div>
    </div>
  );
};
