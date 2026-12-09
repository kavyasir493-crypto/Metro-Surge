import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverModal, MetaModals, PauseModal } from './components/Modals';
import { RewardedVideoModal } from './components/RewardedVideoModal';
import { ActiveModalType, TitleScreen } from './components/TitleScreen';
import { RunnerEngine } from './game/RunnerEngine';
import { soundEngine } from './game/audio';
import { REVIVE_COST } from './game/data';
import { BASE_RUN_SPEED } from './game/rules';
import {
  applyRunToSave,
  awardRewardedVideoCoins,
  claimDailyReward,
  claimFreeVoteBonus,
  claimMissionReward,
  claimVotePack,
  consumeStartBoosters,
  getActiveMission,
  getPowerUpDuration,
  loadSaveData,
  persistSaveData,
  unlockOrSelectCharacter,
  unlockOrSelectSkin,
} from './game/storage';
import {
  GameState,
  HUDState,
  PowerUpType,
  RunStats,
  SaveData,
} from './game/types';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [gameState, setGameState] = useState<GameState>('title');
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const activeModalRef = useRef<ActiveModalType>(activeModal);
  activeModalRef.current = activeModal;

  const [rewardBanner, setRewardBanner] = useState<string | null>(null);
  const [lastRun, setLastRun] = useState<RunStats | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isAdModalOpen, setIsAdModalOpen] = useState(false);

  const todayStr = useMemo(() => getTodayDateString(), []);

  const powerUpDurations = useMemo<Record<PowerUpType, number>>(
    () => ({
      magnet: getPowerUpDuration(save, 'magnet'),
      jetpack: getPowerUpDuration(save, 'jetpack'),
      sneakers: getPowerUpDuration(save, 'sneakers'),
      multiplier: getPowerUpDuration(save, 'multiplier'),
      shield: getPowerUpDuration(save, 'shield'),
    }),
    [save]
  );

  const [hud, setHud] = useState<HUDState>(() => {
    const activeMission = getActiveMission(save);
    return {
      score: 0,
      highScore: save.highScore,
      distance: 0,
      votes: 0,
      multiplier: 1,
      speed: BASE_RUN_SPEED,
      activePowerUps: { magnet: 0, jetpack: 0, sneakers: 0, multiplier: 0, shield: 0 },
      powerUpMaxDurations: powerUpDurations,
      activeMission,
      activeMissionProgress: activeMission ? save.missionProgress[activeMission.id] ?? 0 : 0,
      timeOfDayLabel: 'Daylight',
    };
  });

  const updateSave = useCallback((next: SaveData) => {
    setSave(next);
    saveRef.current = next;
    persistSaveData(next);
  }, []);

  const showRewardFlash = useCallback((msg: string) => {
    setRewardBanner(msg);
    window.setTimeout(() => {
      setRewardBanner((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const syncEngineMeta = useCallback((s: SaveData) => {
    const engine = engineRef.current;
    if (!engine) return;
    const activeMission = getActiveMission(s);
    engine.setMetaConfig({
      highScore: s.highScore,
      timeOfDay: s.settings.timeOfDay,
      vibrationEnabled: s.settings.vibrationEnabled,
      quality: s.settings.quality,
      powerUpDurations: {
        magnet: getPowerUpDuration(s, 'magnet'),
        jetpack: getPowerUpDuration(s, 'jetpack'),
        sneakers: getPowerUpDuration(s, 'sneakers'),
        multiplier: getPowerUpDuration(s, 'multiplier'),
        shield: getPowerUpDuration(s, 'shield'),
      },
      activeMission,
      activeMissionProgress: activeMission ? s.missionProgress[activeMission.id] ?? 0 : 0,
    });
    soundEngine.applySettings(
      s.settings.musicEnabled,
      s.settings.sfxEnabled,
      s.settings.volume
    );
  }, []);

  const handleStart = useCallback(() => {
    soundEngine.stopRunCompleteAudio();
    const engine = engineRef.current;
    if (!engine) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveModal(null);
    setRewardBanner(null);
    setLastRun(null);
    setIsNewBest(false);

    const { save: afterBoosters, activeStartBoosters } = consumeStartBoosters(saveRef.current);
    if (afterBoosters !== saveRef.current) {
      updateSave(afterBoosters);
    }
    syncEngineMeta(afterBoosters);
    setGameState('playing');
    engine.startNewRun(activeStartBoosters);
  }, [syncEngineMeta, updateSave]);

  const handlePauseToggle = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (gameStateRef.current === 'playing') {
      engine.setPaused(true);
      setGameState('paused');
    } else if (gameStateRef.current === 'paused') {
      engine.setPaused(false);
      setGameState('playing');
    }
  }, []);

  const handleHome = useCallback(() => {
    soundEngine.stopRunCompleteAudio();
    const engine = engineRef.current;
    if (!engine) return;
    engine.returnToTitle();
    setLastRun(null);
    setGameState('title');
  }, []);

  const handleGameOver = useCallback(
    (stats: RunStats) => {
      soundEngine.stopMusic();
      soundEngine.playRunCompleteAudio();
      const prevHigh = saveRef.current.highScore;
      const { save: updatedSave } = applyRunToSave(saveRef.current, stats);
      updateSave(updatedSave);
      setIsNewBest(Math.floor(stats.score) > prevHigh && Math.floor(stats.score) > 0);
      setLastRun(stats);
      setGameState('gameover');
    },
    [updateSave]
  );

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const initialSave = saveRef.current;
    const skinId =
      initialSave.selectedSkinByChar[initialSave.selectedCharacterId] ?? 'classic_saffron';

    const engine = new RunnerEngine(
      mountEl,
      {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onGameOver: (stats) => handleGameOver(stats),
        onPauseRequest: () => handlePauseToggle(),
      },
      initialSave.selectedCharacterId,
      skinId
    );
    engineRef.current = engine;
    syncEngineMeta(initialSave);

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setGameState('playing');
      engine.startNewRun();
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleGameOver, handlePauseToggle, syncEngineMeta]);

  useEffect(() => {
    syncEngineMeta(save);
  }, [save, syncEngineMeta]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        if (gameStateRef.current === 'title' && !activeModalRef.current) {
          e.preventDefault();
          handleStart();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleStart]);

  const handleToggleMute = useCallback(() => {
    soundEngine.playUiClick();
    const cur = saveRef.current.settings;
    const currentlyMuted = !cur.musicEnabled && !cur.sfxEnabled;
    updateSave({
      ...saveRef.current,
      settings: {
        ...cur,
        musicEnabled: currentlyMuted,
        sfxEnabled: currentlyMuted,
      },
    });
  }, [updateSave]);

  const handleSelectOrUnlockChar = useCallback(
    (charId: string) => {
      soundEngine.playUiClick();
      const res = unlockOrSelectCharacter(saveRef.current, charId);
      if (!res.ok) return;
      updateSave(res.save);
      const skinId = res.save.selectedSkinByChar[charId] ?? 'classic';
      engineRef.current?.setCharacter(charId, skinId);
    },
    [updateSave]
  );

  const handleSelectOrUnlockSkin = useCallback(
    (charId: string, skinId: string) => {
      soundEngine.playUiClick();
      const res = unlockOrSelectSkin(saveRef.current, charId, skinId);
      if (!res.ok) return;
      updateSave(res.save);
      engineRef.current?.setCharacter(charId, skinId);
    },
    [updateSave]
  );

  const handleClaimDaily = useCallback(() => {
    soundEngine.playPowerUp('magnet');
    const res = claimDailyReward(saveRef.current, todayStr);
    if (!res.ok) return;
    updateSave(res.save);
    showRewardFlash(`Daily Reward Claimed: +${res.rewardVotes} VOTE!`);
  }, [showRewardFlash, todayStr, updateSave]);

  const handleClaimFreeVoteBonus = useCallback(() => {
    soundEngine.playPowerUp('magnet');
    const res = claimFreeVoteBonus(saveRef.current);
    if (!res.ok) return;
    updateSave(res.save);
    showRewardFlash(`Free Drop Collected: +${res.votesAdded} VOTE!`);
  }, [showRewardFlash, updateSave]);

  const handleClaimVotePack = useCallback(
    (packId: string) => {
      soundEngine.playPowerUp('multiplier');
      const res = claimVotePack(saveRef.current, packId);
      if (!res.ok) return;
      updateSave(res.save);
      showRewardFlash(`Added +${res.votesAdded.toLocaleString()} VOTE!`);
    },
    [showRewardFlash, updateSave]
  );

  const handleClaimMission = useCallback(
    (missionId: string) => {
      soundEngine.playPowerUp('multiplier');
      const res = claimMissionReward(saveRef.current, missionId);
      if (!res.ok) return;
      updateSave(res.save);
      showRewardFlash(`Mission Reward Claimed: +${res.rewardVotes} VOTE!`);
    },
    [showRewardFlash, updateSave]
  );

  const handleClaimAdReward = useCallback(
    (coinsEarned: number, txNonce: string) => {
      soundEngine.playPowerUp('multiplier');
      const res = awardRewardedVideoCoins(saveRef.current, coinsEarned, txNonce);
      if (res.ok) {
        updateSave(res.save);
        showRewardFlash(`Video Reward Claimed: +${coinsEarned} Coins!`);
      }
    },
    [showRewardFlash, updateSave]
  );

  const handleRevive = useCallback(() => {
    soundEngine.stopRunCompleteAudio();
    if (saveRef.current.votes < REVIVE_COST || !engineRef.current) return;
    updateSave({
      ...saveRef.current,
      votes: saveRef.current.votes - REVIVE_COST,
    });
    setLastRun(null);
    setGameState('playing');
    engineRef.current.reviveRun();
  }, [updateSave]);

  const isMuted = !save.settings.musicEnabled && !save.settings.sfxEnabled;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#081226]">
      {/* Isolated Three.js Canvas Mount */}
      <div
        ref={mountRef}
        data-testid="game-canvas-container"
        className="absolute inset-0 w-full h-full"
      />

      {/* Home Screen */}
      {gameState === 'title' && (
        <TitleScreen
          save={save}
          todayStr={todayStr}
          onStart={handleStart}
          onOpenModal={(m) => {
            soundEngine.playUiClick();
            setRewardBanner(null);
            if (m === 'watchAd') {
              setIsAdModalOpen(true);
            } else {
              setActiveModal(m);
            }
          }}
        />
      )}

      {/* Playing HUD */}
      {gameState === 'playing' && (
        <GameHUD
          hud={hud}
          language={save.settings.language}
          isMuted={isMuted}
          onPause={handlePauseToggle}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Meta Progression Modals */}
      {gameState === 'title' && activeModal && activeModal !== 'watchAd' && (
        <MetaModals
          activeModal={activeModal}
          save={save}
          todayStr={todayStr}
          rewardBanner={rewardBanner}
          onClose={() => {
            soundEngine.playUiClick();
            setActiveModal(null);
          }}
          onSelectOrUnlockChar={handleSelectOrUnlockChar}
          onSelectOrUnlockSkin={handleSelectOrUnlockSkin}
          onClaimDaily={handleClaimDaily}
          onClaimFreeVoteBonus={handleClaimFreeVoteBonus}
          onClaimVotePack={handleClaimVotePack}
          onClaimMission={handleClaimMission}
          onOpenWatchAdModal={() => setIsAdModalOpen(true)}
          onUpdateSettings={(partial) =>
            updateSave({
              ...saveRef.current,
              settings: { ...saveRef.current.settings, ...partial },
            })
          }
        />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && (
        <PauseModal
          language={save.settings.language}
          isMuted={isMuted}
          onResume={handlePauseToggle}
          onRestart={handleStart}
          onHome={handleHome}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'gameover' && lastRun && (
        <GameOverModal
          run={lastRun}
          highScore={save.highScore}
          totalVotes={save.votes}
          isNewBest={isNewBest}
          language={save.settings.language}
          onRevive={handleRevive}
          onRestart={handleStart}
          onHome={handleHome}
          onWatchAd={() => setIsAdModalOpen(true)}
        />
      )}

      {/* Start.io Rewarded Video Modal */}
      <RewardedVideoModal
        isOpen={isAdModalOpen || activeModal === 'watchAd'}
        onClose={() => {
          soundEngine.playUiClick();
          setIsAdModalOpen(false);
          if (activeModal === 'watchAd') setActiveModal(null);
        }}
        currentCoins={save.votes}
        onRewardClaimed={handleClaimAdReward}
        onPlaySuccessAudio={() => soundEngine.playPowerUp('multiplier')}
        onPlayClickAudio={() => soundEngine.playUiClick()}
      />
    </div>
  );
}
