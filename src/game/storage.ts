import {
  ACHIEVEMENTS,
  BOOSTERS,
  CHARACTERS,
  DAILY_REWARDS,
  FREE_VOTE_BONUS_AMOUNT,
  FREE_VOTE_COOLDOWN_MS,
  MISSIONS,
  MYSTERY_BOX_COST,
  POWERUPS,
  VOTE_PACKS,
  createDefaultSaveData,
} from './data';
import { BoosterType, PowerUpType, RunStats, SaveData } from './types';

const STORAGE_KEY = 'metro_surge_save_v3';
const PREV_KEY = 'metro_surge_save_v2';

export function loadSaveData(): SaveData {
  const fallback = createDefaultSaveData();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(PREV_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const validCharIds = new Set(CHARACTERS.map((c) => c.id));
    const selectedChar =
      parsed.selectedCharacterId && validCharIds.has(parsed.selectedCharacterId)
        ? parsed.selectedCharacterId
        : 'yogi';

    const unlockedChars = Array.from(
      new Set(['yogi', ...(Array.isArray(parsed.unlockedCharacters) ? parsed.unlockedCharacters : [])])
    ).filter((id) => validCharIds.has(id));

    return {
      ...fallback,
      ...parsed,
      votes: typeof parsed.votes === 'number' ? parsed.votes : fallback.votes,
      totalVotes: typeof parsed.totalVotes === 'number' ? parsed.totalVotes : fallback.totalVotes,
      selectedCharacterId: unlockedChars.includes(selectedChar) ? selectedChar : 'yogi',
      selectedSkinByChar: {
        ...fallback.selectedSkinByChar,
        ...(parsed.selectedSkinByChar ?? {}),
      },
      unlockedCharacters: unlockedChars,
      unlockedSkins: Array.from(
        new Set(['yogi:classic_saffron', ...(Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : [])])
      ),
      powerUpLevels: {
        ...fallback.powerUpLevels,
        ...(parsed.powerUpLevels ?? {}),
      },
      boosterInventory: {
        ...fallback.boosterInventory,
        ...(parsed.boosterInventory ?? {}),
      },
      missionProgress: parsed.missionProgress ?? {},
      completedMissions: Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions
        : [],
      claimedMissions: Array.isArray(parsed.claimedMissions)
        ? parsed.claimedMissions
        : [],
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? parsed.claimedAchievements
        : [],
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function persistSaveData(save: SaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveMission(save: SaveData) {
  return (
    MISSIONS.find((m) => !save.claimedMissions.includes(m.id)) ?? null
  );
}

export function getClaimableMissionsCount(save: SaveData): number {
  return MISSIONS.filter(
    (m) => save.completedMissions.includes(m.id) && !save.claimedMissions.includes(m.id)
  ).length;
}

export function getPowerUpDuration(save: SaveData, type: PowerUpType): number {
  const cfg = POWERUPS[type];
  const level = Math.max(1, Math.min(cfg.maxLevel, save.powerUpLevels[type] ?? 1));
  return cfg.baseDuration + (level - 1) * cfg.perLevelBonus;
}

export function unlockOrSelectCharacter(
  save: SaveData,
  charId: string
): { save: SaveData; ok: boolean; reason?: string } {
  const charDef = CHARACTERS.find((c) => c.id === charId);
  if (!charDef) return { save, ok: false, reason: 'Character not found' };

  if (save.unlockedCharacters.includes(charId)) {
    const activeSkin = save.selectedSkinByChar[charId] ?? charDef.skins[0].id;
    return {
      save: {
        ...save,
        selectedCharacterId: charId,
        selectedSkinByChar: { ...save.selectedSkinByChar, [charId]: activeSkin },
      },
      ok: true,
    };
  }

  if (save.votes < charDef.cost) {
    return { save, ok: false, reason: 'Not enough Votes' };
  }

  const defaultSkin = charDef.skins[0].id;
  const skinKey = `${charId}:${defaultSkin}`;
  return {
    save: {
      ...save,
      votes: save.votes - charDef.cost,
      selectedCharacterId: charId,
      unlockedCharacters: [...save.unlockedCharacters, charId],
      unlockedSkins: save.unlockedSkins.includes(skinKey)
        ? save.unlockedSkins
        : [...save.unlockedSkins, skinKey],
      selectedSkinByChar: { ...save.selectedSkinByChar, [charId]: defaultSkin },
    },
    ok: true,
  };
}

export function unlockOrSelectSkin(
  save: SaveData,
  charId: string,
  skinId: string
): { save: SaveData; ok: boolean; reason?: string } {
  const charDef = CHARACTERS.find((c) => c.id === charId);
  const skinDef = charDef?.skins.find((s) => s.id === skinId);
  if (!charDef || !skinDef) return { save, ok: false, reason: 'Outfit not found' };

  if (!save.unlockedCharacters.includes(charId)) {
    return { save, ok: false, reason: 'Unlock runner first' };
  }

  const key = `${charId}:${skinId}`;
  if (save.unlockedSkins.includes(key)) {
    return {
      save: {
        ...save,
        selectedCharacterId: charId,
        selectedSkinByChar: { ...save.selectedSkinByChar, [charId]: skinId },
      },
      ok: true,
    };
  }

  if (save.votes < skinDef.cost) {
    return { save, ok: false, reason: 'Not enough Votes' };
  }

  return {
    save: {
      ...save,
      votes: save.votes - skinDef.cost,
      selectedCharacterId: charId,
      unlockedSkins: [...save.unlockedSkins, key],
      selectedSkinByChar: { ...save.selectedSkinByChar, [charId]: skinId },
    },
    ok: true,
  };
}

export function upgradePowerUp(
  save: SaveData,
  type: PowerUpType
): { save: SaveData; ok: boolean; reason?: string } {
  const cfg = POWERUPS[type];
  const currentLevel = save.powerUpLevels[type] ?? 1;
  if (currentLevel >= cfg.maxLevel) {
    return { save, ok: false, reason: 'Already at max level' };
  }
  const cost = cfg.upgradeCosts[currentLevel - 1];
  if (save.votes < cost) {
    return { save, ok: false, reason: 'Not enough Votes' };
  }
  return {
    save: {
      ...save,
      votes: save.votes - cost,
      powerUpLevels: {
        ...save.powerUpLevels,
        [type]: currentLevel + 1,
      },
    },
    ok: true,
  };
}

export function buyBooster(
  save: SaveData,
  type: BoosterType
): { save: SaveData; ok: boolean; reason?: string } {
  const cfg = BOOSTERS[type];
  if (save.votes < cfg.cost) {
    return { save, ok: false, reason: 'Not enough Votes' };
  }
  return {
    save: {
      ...save,
      votes: save.votes - cfg.cost,
      boosterInventory: {
        ...save.boosterInventory,
        [type]: (save.boosterInventory[type] ?? 0) + 1,
      },
    },
    ok: true,
  };
}

export function consumeStartBoosters(
  save: SaveData
): { save: SaveData; activeStartBoosters: BoosterType[] } {
  const activeStartBoosters: BoosterType[] = [];
  const nextInv = { ...save.boosterInventory };

  (['shield_start', 'speed_headstart', 'vote_frenzy'] as BoosterType[]).forEach((b) => {
    if ((nextInv[b] ?? 0) > 0) {
      nextInv[b] -= 1;
      activeStartBoosters.push(b);
    }
  });

  if (activeStartBoosters.length === 0) {
    return { save, activeStartBoosters };
  }

  return {
    save: {
      ...save,
      boosterInventory: nextInv,
    },
    activeStartBoosters,
  };
}

export function claimVotePack(
  save: SaveData,
  packId: string,
  nowMs: number = Date.now()
): { save: SaveData; votesAdded: number; ok: boolean; reason?: string } {
  const pack = VOTE_PACKS.find((p) => p.id === packId);
  if (!pack) return { save, votesAdded: 0, ok: false, reason: 'Pack not found' };

  if (pack.cooldownSec > 0) {
    const elapsed = nowMs - save.lastFreeVoteClaimAt;
    if (elapsed < pack.cooldownSec * 1000) {
      return { save, votesAdded: 0, ok: false, reason: 'Cooldown active' };
    }
  }

  return {
    save: {
      ...save,
      votes: save.votes + pack.votes,
      totalVotes: save.totalVotes + pack.votes,
      lastFreeVoteClaimAt: pack.cooldownSec > 0 ? nowMs : save.lastFreeVoteClaimAt,
    },
    votesAdded: pack.votes,
    ok: true,
  };
}

export function canClaimFreeVoteBonus(save: SaveData, nowMs: number = Date.now()): boolean {
  return nowMs - save.lastFreeVoteClaimAt >= FREE_VOTE_COOLDOWN_MS;
}

export function claimFreeVoteBonus(
  save: SaveData,
  nowMs: number = Date.now()
): { save: SaveData; votesAdded: number; ok: boolean } {
  if (!canClaimFreeVoteBonus(save, nowMs)) {
    return { save, votesAdded: 0, ok: false };
  }
  return {
    save: {
      ...save,
      votes: save.votes + FREE_VOTE_BONUS_AMOUNT,
      totalVotes: save.totalVotes + FREE_VOTE_BONUS_AMOUNT,
      lastFreeVoteClaimAt: nowMs,
    },
    votesAdded: FREE_VOTE_BONUS_AMOUNT,
    ok: true,
  };
}

export function canClaimDailyReward(save: SaveData, todayStr: string): boolean {
  return save.lastDailyClaimDate !== todayStr;
}

export function claimDailyReward(
  save: SaveData,
  todayStr: string
): { save: SaveData; rewardVotes: number; bonusBox: boolean; ok: boolean } {
  if (!canClaimDailyReward(save, todayStr)) {
    return { save, rewardVotes: 0, bonusBox: false, ok: false };
  }
  const nextDayIndex = save.dailyStreak % DAILY_REWARDS.length;
  const dayReward = DAILY_REWARDS[nextDayIndex];
  const bonusVotes = dayReward.mysteryBox ? 250 : 0;
  return {
    save: {
      ...save,
      votes: save.votes + dayReward.votes + bonusVotes,
      totalVotes: save.totalVotes + dayReward.votes + bonusVotes,
      lastDailyClaimDate: todayStr,
      dailyStreak: (save.dailyStreak % DAILY_REWARDS.length) + 1,
    },
    rewardVotes: dayReward.votes + bonusVotes,
    bonusBox: Boolean(dayReward.mysteryBox),
    ok: true,
  };
}

export function claimMissionReward(
  save: SaveData,
  missionId: string
): { save: SaveData; rewardVotes: number; ok: boolean } {
  const mission = MISSIONS.find((m) => m.id === missionId);
  if (!mission) return { save, rewardVotes: 0, ok: false };
  if (!save.completedMissions.includes(missionId) || save.claimedMissions.includes(missionId)) {
    return { save, rewardVotes: 0, ok: false };
  }
  return {
    save: {
      ...save,
      votes: save.votes + mission.rewardVotes,
      totalVotes: save.totalVotes + mission.rewardVotes,
      claimedMissions: [...save.claimedMissions, missionId],
    },
    rewardVotes: mission.rewardVotes,
    ok: true,
  };
}

export interface MysteryBoxOutcome {
  label: string;
  votesGained: number;
  unlockedSkinLabel?: string;
}

export function openMysteryBox(
  save: SaveData,
  roll: number = Math.random()
): { save: SaveData; outcome: MysteryBoxOutcome; ok: boolean } {
  if (save.votes < MYSTERY_BOX_COST) {
    return {
      save,
      outcome: { label: 'Not enough Votes', votesGained: 0 },
      ok: false,
    };
  }

  let nextVotes = save.votes - MYSTERY_BOX_COST;
  let nextTotalVotes = save.totalVotes;
  let unlockedSkinLabel: string | undefined;
  let nextUnlockedSkins = save.unlockedSkins;
  let votesGained = 0;
  let label = '';

  const candidateSkins: { charName: string; skinId: string; skinName: string; key: string }[] = [];
  for (const ch of CHARACTERS) {
    if (!save.unlockedCharacters.includes(ch.id)) continue;
    for (const sk of ch.skins) {
      const key = `${ch.id}:${sk.id}`;
      if (!save.unlockedSkins.includes(key)) {
        candidateSkins.push({
          charName: ch.name,
          skinId: sk.id,
          skinName: sk.name,
          key,
        });
      }
    }
  }

  if (roll > 0.84 && candidateSkins.length > 0) {
    const picked = candidateSkins[Math.floor((roll * 100) % candidateSkins.length)];
    nextUnlockedSkins = [...save.unlockedSkins, picked.key];
    unlockedSkinLabel = `${picked.charName} — ${picked.skinName}`;
    label = `Jackpot Outfit Unlocked: ${unlockedSkinLabel}`;
  } else if (roll > 0.72) {
    votesGained = 750;
    label = 'Mega Vote Stash (+750 Votes)';
  } else if (roll > 0.42) {
    votesGained = 420;
    label = 'Ballot Crate (+420 Votes)';
  } else {
    votesGained = 200;
    label = 'Metro Vote Pouch (+200 Votes)';
  }

  nextVotes += votesGained;
  nextTotalVotes += votesGained;

  return {
    save: {
      ...save,
      votes: nextVotes,
      totalVotes: nextTotalVotes,
      unlockedSkins: nextUnlockedSkins,
      mysteryBoxesOpened: save.mysteryBoxesOpened + 1,
    },
    outcome: {
      label,
      votesGained,
      unlockedSkinLabel,
    },
    ok: true,
  };
}

export function applyRunToSave(
  save: SaveData,
  run: RunStats
): { save: SaveData; newlyCompletedMissions: string[]; newlyClaimedAchievements: string[] } {
  const nextVotes = save.votes + run.votesCollected;
  const nextTotalVotes = save.totalVotes + run.votesCollected;
  const nextTotalDistance = save.totalDistance + Math.floor(run.distance);
  const nextHighScore = Math.max(save.highScore, Math.floor(run.score));
  const nextBestDistance = Math.max(save.bestDistance, Math.floor(run.distance));
  const nextRuns = save.runsCompleted + 1;

  const nextMissionProgress = { ...save.missionProgress };
  const nextCompletedMissions = [...save.completedMissions];
  const newlyCompletedMissions: string[] = [];
  let bonusVotes = 0;

  // Progress all active (uncompleted) missions simultaneously so players earn progress on all prompt missions!
  for (const m of MISSIONS) {
    if (nextCompletedMissions.includes(m.id)) continue;
    const delta =
      m.metric === 'votes'
        ? run.votesCollected
        : m.metric === 'distance'
          ? Math.floor(run.distance)
          : m.metric === 'runs'
            ? 1
            : m.metric === 'jumps'
              ? run.jumps
              : m.metric === 'slides'
                ? run.slides
                : m.metric === 'powerups'
                  ? run.powerUpsCollected
                  : m.metric === 'trains_dodged'
                    ? run.trainsDodged
                    : Math.floor(run.score);

    const updated = Math.min(m.target, (nextMissionProgress[m.id] ?? 0) + delta);
    nextMissionProgress[m.id] = updated;
    if (updated >= m.target) {
      nextCompletedMissions.push(m.id);
      newlyCompletedMissions.push(m.id);
    }
  }

  const nextClaimedAchievements = [...save.claimedAchievements];
  const newlyClaimedAchievements: string[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (nextClaimedAchievements.includes(ach.id)) continue;
    const val =
      ach.metric === 'runsCompleted'
        ? nextRuns
        : ach.metric === 'totalDistance'
          ? nextTotalDistance
          : ach.metric === 'totalVotes'
            ? nextTotalVotes
            : ach.metric === 'highScore'
              ? nextHighScore
              : save.unlockedCharacters.length;

    if (val >= ach.target) {
      nextClaimedAchievements.push(ach.id);
      newlyClaimedAchievements.push(ach.id);
      bonusVotes += ach.rewardVotes;
    }
  }

  return {
    save: {
      ...save,
      votes: nextVotes + bonusVotes,
      totalVotes: nextTotalVotes + bonusVotes,
      highScore: nextHighScore,
      bestDistance: nextBestDistance,
      totalDistance: nextTotalDistance,
      runsCompleted: nextRuns,
      missionProgress: nextMissionProgress,
      completedMissions: nextCompletedMissions,
      claimedAchievements: nextClaimedAchievements,
    },
    newlyCompletedMissions,
    newlyClaimedAchievements,
  };
}

export function awardRewardedVideoCoins(
  save: SaveData,
  amount: number,
  txNonce: string
): { save: SaveData; ok: boolean; votesAdded: number; reason?: string } {
  if (!txNonce || typeof txNonce !== 'string' || txNonce.trim() === '') {
    return { save, ok: false, votesAdded: 0, reason: 'Invalid transaction nonce' };
  }
  if (amount <= 0) {
    return { save, ok: false, votesAdded: 0, reason: 'Reward amount must be greater than zero' };
  }
  const nextVotes = save.votes + amount;
  const nextTotal = save.totalVotes + amount;
  const updatedSave: SaveData = {
    ...save,
    votes: nextVotes,
    totalVotes: nextTotal,
  };
  persistSaveData(updatedSave);
  return {
    save: updatedSave,
    ok: true,
    votesAdded: amount,
  };
}

