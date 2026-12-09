import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_RUN_SPEED,
  MAX_RUN_SPEED,
  checkRunnerCollisions,
  createInitialRunnerPhysics,
  generateTrackSegment,
  getSpeedAtDistance,
  isVoteCollected,
  stepVoteMagnet,
  stepRunnerPhysics,
  triggerJump,
  triggerSlide,
  formatCompactVotes,
} from './rules';
import {
  applyRunToSave,
  buyBooster,
  claimDailyReward,
  claimFreeVoteBonus,
  claimMissionReward,
  claimVotePack,
  consumeStartBoosters,
  openMysteryBox,
  unlockOrSelectCharacter,
  unlockOrSelectSkin,
  upgradePowerUp,
} from './storage';
import { CHARACTERS, createDefaultSaveData } from './data';
import { ActivePowerUpsState, ObstacleBox } from './types';

function emptyPowerUps(): ActivePowerUpsState {
  return { magnet: 0, jetpack: 0, sneakers: 0, multiplier: 0, shield: 0 };
}

test('speed curve starts at base speed and climbs smoothly toward max', () => {
  const s0 = getSpeedAtDistance(0);
  const s500 = getSpeedAtDistance(500);
  const s5000 = getSpeedAtDistance(5000);

  assert.equal(s0, BASE_RUN_SPEED);
  assert.ok(s500 > s0);
  assert.ok(s5000 > s500);
  assert.ok(s5000 <= MAX_RUN_SPEED);
});

test('jump clears low railway barrier and Super Jump reaches higher', () => {
  const pNormal = createInitialRunnerPhysics();
  const pSneakers = createInitialRunnerPhysics();
  const normalPowers = emptyPowerUps();
  const sneakerPowers = { ...emptyPowerUps(), sneakers: 5 };

  assert.equal(triggerJump(pNormal, normalPowers), true);
  assert.equal(triggerJump(pSneakers, sneakerPowers), true);

  let maxNormalY = 0;
  let maxSneakerY = 0;
  for (let i = 0; i < 60; i++) {
    stepRunnerPhysics(pNormal, 0.016, normalPowers, 0);
    stepRunnerPhysics(pSneakers, 0.016, sneakerPowers, 0);
    maxNormalY = Math.max(maxNormalY, pNormal.y);
    maxSneakerY = Math.max(maxSneakerY, pSneakers.y);
  }

  assert.ok(
    maxNormalY > 2.0 && maxNormalY < 2.8,
    `Expected normal jump between 2.0m and 2.8m, got ${maxNormalY}`
  );
  assert.ok(
    maxSneakerY > maxNormalY + 2.0 && maxSneakerY > 4.2,
    `Expected Super Jump > 4.2m and +2m above normal, got ${maxSneakerY}`
  );
});

test('slide lowers hitbox height to pass under high overhead barrier', () => {
  const runner = createInitialRunnerPhysics();
  const powers = emptyPowerUps();
  const highBarrier: ObstacleBox = {
    id: 1,
    type: 'barrier_high',
    lane: 0,
    z: 0,
    width: 2.4,
    height: 1.65,
    depth: 0.7,
    baseY: 1.15,
    speedOffset: 0,
    jumpable: false,
    slideUnder: true,
    rideTop: false,
  };

  const standingOutcome = checkRunnerCollisions(runner, [highBarrier], powers);
  assert.equal(standingOutcome.type, 'crash');

  triggerSlide(runner, powers);
  const slidingOutcome = checkRunnerCollisions(runner, [highBarrier], powers);
  assert.equal(slidingOutcome.type, 'none');
});

test('shield absorbs a collision and Speed Boost flies safely over trains', () => {
  const runner = createInitialRunnerPhysics();
  const train: ObstacleBox = {
    id: 2,
    type: 'train_static',
    lane: 0,
    z: 0,
    width: 2.55,
    height: 3.3,
    depth: 13.5,
    baseY: 0,
    speedOffset: 0,
    jumpable: false,
    slideUnder: false,
    rideTop: true,
  };

  const shieldPowers = { ...emptyPowerUps(), shield: 6 };
  const shieldHit = checkRunnerCollisions(runner, [train], shieldPowers);
  assert.equal(shieldHit.type, 'shield_absorb');

  const speedPowers = { ...emptyPowerUps(), jetpack: 4 };
  const speedOutcome = checkRunnerCollisions(runner, [train], speedPowers);
  assert.equal(speedOutcome.type, 'none');
});

test('vote magnet pulls nearby votes into collection range', () => {
  const votes = [{ id: 1, lane: 1 as const, x: 3.2, y: 1.0, z: -2.0, collected: false }];
  assert.equal(isVoteCollected(votes[0], 0, 0, false), false);

  for (let i = 0; i < 20; i++) {
    stepVoteMagnet(votes, 0, 0, true, 0.02);
  }
  assert.equal(isVoteCollected(votes[0], 0, 0, false), true);
});

test('procedural track generator always leaves at least 1 passable lane per wave', () => {
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let seg = 0; seg < 60; seg++) {
    const bp = generateTrackSegment(seg, seg * 44, rng);
    if (seg <= 2) {
      assert.equal(bp.obstacles.length, 0);
      continue;
    }
    for (const waveZ of [-11, -33]) {
      const waveObstacles = bp.obstacles.filter(
        (o) => Math.abs(o.z - waveZ) < 10 && o.type !== 'train_ramp'
      );
      const blockedLanes = new Set(waveObstacles.map((o) => o.lane));
      assert.ok(
        blockedLanes.size < 3,
        `Segment ${seg} wave ${waveZ} blocked all 3 lanes!`
      );
    }
  }
});

test('progression: Yogi Ji default, Vote economy, boosters, daily, free bonus, and claimable missions', () => {
  let save = { ...createDefaultSaveData(), votes: 35000 };
  assert.equal(save.selectedCharacterId, 'yogi');
  assert.ok(save.unlockedCharacters.includes('yogi'));

  // Unlock Modi Ji (cost 25000)
  const modiRes = unlockOrSelectCharacter(save, 'modi');
  assert.equal(modiRes.ok, true);
  save = modiRes.save;
  assert.equal(save.votes, 10000);
  assert.equal(save.selectedCharacterId, 'modi');

  // Switch back to Yogi Ji
  const yogiRes = unlockOrSelectCharacter(save, 'yogi');
  assert.equal(yogiRes.ok, true);
  save = yogiRes.save;
  assert.equal(save.selectedCharacterId, 'yogi');

  // Unlock ivory_shawl skin for yogi (cost 300)
  const skinRes = unlockOrSelectSkin(save, 'yogi', 'ivory_shawl');
  assert.equal(skinRes.ok, true);
  save = skinRes.save;
  assert.equal(save.votes, 9700);
  assert.equal(save.selectedSkinByChar.yogi, 'ivory_shawl');

  // Upgrade Magnet to level 2 (cost 200)
  const upgRes = upgradePowerUp(save, 'magnet');
  assert.equal(upgRes.ok, true);
  save = upgRes.save;
  assert.equal(save.powerUpLevels.magnet, 2);
  assert.equal(save.votes, 9500);

  // Buy and consume start booster
  const boosterRes = buyBooster(save, 'shield_start');
  assert.equal(boosterRes.ok, true);
  save = boosterRes.save;
  assert.equal(save.boosterInventory.shield_start, 1);
  const consumed = consumeStartBoosters(save);
  assert.deepEqual(consumed.activeStartBoosters, ['shield_start']);
  save = consumed.save;
  assert.equal(save.boosterInventory.shield_start, 0);

  // Claim daily reward once, block second claim same day
  const daily1 = claimDailyReward(save, '2026-12-06');
  assert.equal(daily1.ok, true);
  save = daily1.save;
  const daily2 = claimDailyReward(save, '2026-12-06');
  assert.equal(daily2.ok, false);

  // Claim Free Vote Bonus with cooldown enforcement
  const now = 1_700_000_000_000;
  const free1 = claimFreeVoteBonus(save, now);
  assert.equal(free1.ok, true);
  save = free1.save;
  const free2 = claimFreeVoteBonus(save, now + 5000);
  assert.equal(free2.ok, false);

  // Claim Vote Pack from Vote Store
  const packRes = claimVotePack(save, 'rally_pack', now);
  assert.equal(packRes.ok, true);
  assert.equal(packRes.votesAdded, 400);
  save = packRes.save;

  // Open Mystery Box
  const boxRes = openMysteryBox(save, 0.5);
  assert.equal(boxRes.ok, true);
  save = boxRes.save;
  assert.equal(save.mysteryBoxesOpened, 1);

  // Complete 500m & 100 votes missions, then claim manually
  const runRes = applyRunToSave(save, {
    score: 2500,
    distance: 520,
    votesCollected: 110,
    jumps: 22,
    slides: 12,
    powerUpsCollected: 2,
    trainsDodged: 5,
    multiplier: 1,
    revivedUsed: false,
  });
  save = runRes.save;
  assert.ok(runRes.newlyCompletedMissions.includes('m_dist_500'));
  assert.ok(runRes.newlyCompletedMissions.includes('m_votes_100'));
  assert.ok(runRes.newlyClaimedAchievements.includes('a_first_run'));

  const votesBeforeClaim = save.votes;
  const claimRes = claimMissionReward(save, 'm_dist_500');
  assert.equal(claimRes.ok, true);
  assert.equal(claimRes.save.votes, votesBeforeClaim + 150);
  const dupClaim = claimMissionReward(claimRes.save, 'm_dist_500');
  assert.equal(dupClaim.ok, false);
});

test('formatCompactVotes formats numbers: <1000 as-is and >=1000 with compact k notation', () => {
  assert.equal(formatCompactVotes(0), '0');
  assert.equal(formatCompactVotes(350), '350');
  assert.equal(formatCompactVotes(999), '999');
  assert.equal(formatCompactVotes(1000), '1k');
  assert.equal(formatCompactVotes(1050), '1.1k');
  assert.equal(formatCompactVotes(1200), '1.2k');
  assert.equal(formatCompactVotes(1500), '1.5k');
  assert.equal(formatCompactVotes(9900), '9.9k');
  assert.equal(formatCompactVotes(10000), '10k');
  assert.equal(formatCompactVotes(12527), '12.5k');
  assert.equal(formatCompactVotes(20000), '20k');
  assert.equal(formatCompactVotes(25000), '25k');
  assert.equal(formatCompactVotes(30000), '30k');
  assert.equal(formatCompactVotes(100000), '100k');
  assert.equal(formatCompactVotes(1000000), '1M');
});

test('runner unlock prices: Modi 25k, Donald Trump 30k, Rahul 20k, Yogi free', () => {
  const yogi = CHARACTERS.find((c) => c.id === 'yogi');
  const modi = CHARACTERS.find((c) => c.id === 'modi');
  const rahul = CHARACTERS.find((c) => c.id === 'rahul');
  const trump = CHARACTERS.find((c) => c.id === 'trump');

  assert.equal(yogi?.cost, 0);
  assert.equal(modi?.cost, 25000);
  assert.equal(rahul?.cost, 20000);
  assert.equal(trump?.cost, 30000);
});


