import { LANE_WIDTH, SEGMENT_LENGTH } from './data';
import {
  ActivePowerUpsState,
  Lane,
  ObstacleBox,
  PowerUpType,
  RunnerPhysicsState,
  TrackSegmentBlueprint,
  VoteItem,
} from './types';

export const BASE_RUN_SPEED = 14;
export const MAX_RUN_SPEED = 28;
export const GRAVITY = -44;
export const NORMAL_JUMP_VEL = 14.4;
export const SNEAKER_JUMP_VEL = 20.4;
export const SLIDE_DURATION = 0.88;

export function laneToX(lane: Lane): number {
  return lane * LANE_WIDTH;
}

export function getSpeedAtDistance(distance: number): number {
  // Easy difficulty curve: relaxed 14 u/s start, gentle climb capped at 28 u/s
  const progress = 1 - Math.exp(-distance / 2200);
  return BASE_RUN_SPEED + (MAX_RUN_SPEED - BASE_RUN_SPEED) * progress;
}

export function getDifficultyFactor(distance: number): number {
  return Math.min(1, distance / 3600);
}

export function createInitialRunnerPhysics(): RunnerPhysicsState {
  return {
    lane: 0,
    x: 0,
    y: 0,
    vy: 0,
    isGrounded: true,
    slideTimer: 0,
    jumpBufferTimer: 0,
    coyoteTimer: 0,
    invulnerableTimer: 0,
    onTrainRoof: false,
    roofHeight: 0,
  };
}

export function stepRunnerPhysics(
  runner: RunnerPhysicsState,
  dt: number,
  activePowerUps: ActivePowerUpsState,
  supportFloorY: number
): void {
  const targetX = laneToX(runner.lane);
  const lerpAlpha = 1 - Math.exp(-18 * dt);
  runner.x += (targetX - runner.x) * lerpAlpha;

  if (runner.invulnerableTimer > 0) {
    runner.invulnerableTimer = Math.max(0, runner.invulnerableTimer - dt);
  }
  if (runner.slideTimer > 0) {
    runner.slideTimer = Math.max(0, runner.slideTimer - dt);
  }
  if (runner.jumpBufferTimer > 0) {
    runner.jumpBufferTimer = Math.max(0, runner.jumpBufferTimer - dt);
  }

  // Jetpack flight overrides vertical gravity
  if (activePowerUps.jetpack > 0) {
    const cruiseY = 7.4;
    runner.y += (cruiseY - runner.y) * (1 - Math.exp(-7 * dt));
    runner.vy = 0;
    runner.isGrounded = false;
    runner.slideTimer = 0;
    runner.onTrainRoof = false;
    runner.roofHeight = 0;
    return;
  }

  if (runner.isGrounded) {
    runner.coyoteTimer = 0.16;
  } else {
    runner.coyoteTimer = Math.max(0, runner.coyoteTimer - dt);
  }

  // Execute buffered jump if eligible
  if (runner.jumpBufferTimer > 0 && (runner.isGrounded || runner.coyoteTimer > 0)) {
    runner.vy = activePowerUps.sneakers > 0 ? SNEAKER_JUMP_VEL : NORMAL_JUMP_VEL;
    runner.isGrounded = false;
    runner.coyoteTimer = 0;
    runner.jumpBufferTimer = 0;
    runner.slideTimer = 0;
  }

  // Gravity & vertical integration
  runner.vy += GRAVITY * dt;
  runner.y += runner.vy * dt;

  if (runner.y <= supportFloorY) {
    runner.y = supportFloorY;
    runner.vy = 0;
    runner.isGrounded = true;
    runner.onTrainRoof = supportFloorY > 0.5;
    runner.roofHeight = supportFloorY;
  } else {
    runner.isGrounded = false;
    runner.onTrainRoof = false;
    runner.roofHeight = 0;
  }
}

export function triggerJump(runner: RunnerPhysicsState, activePowerUps: ActivePowerUpsState): boolean {
  if (activePowerUps.jetpack > 0) return false;
  if (runner.isGrounded || runner.coyoteTimer > 0) {
    runner.vy = activePowerUps.sneakers > 0 ? SNEAKER_JUMP_VEL : NORMAL_JUMP_VEL;
    runner.isGrounded = false;
    runner.coyoteTimer = 0;
    runner.jumpBufferTimer = 0;
    runner.slideTimer = 0;
    return true;
  }
  runner.jumpBufferTimer = 0.22;
  return false;
}

export function triggerSlide(runner: RunnerPhysicsState, activePowerUps: ActivePowerUpsState): boolean {
  if (activePowerUps.jetpack > 0) return false;
  runner.slideTimer = SLIDE_DURATION;
  // Fast-fall slam if airborne
  if (!runner.isGrounded && runner.vy > -18) {
    runner.vy = -26;
  }
  return true;
}

export function getRunnerHitbox(runner: RunnerPhysicsState) {
  const isSliding = runner.slideTimer > 0;
  const height = isSliding ? 0.92 : 1.95;
  const halfWidth = 0.38;
  const halfDepth = 0.34;
  return {
    minX: runner.x - halfWidth,
    maxX: runner.x + halfWidth,
    minY: runner.y,
    maxY: runner.y + height,
    minZ: -halfDepth,
    maxZ: halfDepth,
    isSliding,
  };
}

export function getSupportFloorHeightAt(
  runnerX: number,
  runnerY: number,
  obstacles: ObstacleBox[]
): number {
  let maxFloor = 0;
  for (const obs of obstacles) {
    if (Math.abs(obs.z) > obs.depth * 0.5 + 0.6) continue;
    const obsMinX = laneToX(obs.lane) - obs.width * 0.52;
    const obsMaxX = laneToX(obs.lane) + obs.width * 0.52;
    if (runnerX < obsMinX || runnerX > obsMaxX) continue;

    if (obs.type === 'train_ramp') {
      // Ramp goes from z = -depth/2 (bottom, y=0) to z = +depth/2? Wait:
      // Player runs toward -Z (world moves toward +Z).
      // Ramp front (closest to player, +Z edge) is at z = obs.z + obs.depth/2 (height 0).
      // Ramp back (-Z edge, connected to train) is at z = obs.z - obs.depth/2 (height 3.3).
      const localT = (obs.z + obs.depth * 0.5 - 0) / obs.depth;
      const clampedT = Math.max(0, Math.min(1, localT));
      const rampY = clampedT * obs.height;
      if (runnerY >= rampY - 0.8) {
        maxFloor = Math.max(maxFloor, rampY);
      }
    } else if (obs.rideTop) {
      const topY = obs.baseY + obs.height;
      if (runnerY >= topY - 0.85) {
        maxFloor = Math.max(maxFloor, topY);
      }
    }
  }
  return maxFloor;
}

export type CollisionOutcome =
  | { type: 'none' }
  | { type: 'shield_absorb'; obstacle: ObstacleBox }
  | { type: 'crash'; obstacle: ObstacleBox };

export function checkRunnerCollisions(
  runner: RunnerPhysicsState,
  obstacles: ObstacleBox[],
  activePowerUps: ActivePowerUpsState
): CollisionOutcome {
  if (runner.invulnerableTimer > 0 || activePowerUps.jetpack > 0) {
    return { type: 'none' };
  }

  const hb = getRunnerHitbox(runner);

  for (const obs of obstacles) {
    const obsX = laneToX(obs.lane);
    const halfW = obs.width * 0.38;
    const halfD = obs.depth * 0.38;

    // Z overlap check (runner is at z = 0)
    if (hb.maxZ < obs.z - halfD || hb.minZ > obs.z + halfD) continue;
    // X overlap check
    if (hb.maxX < obsX - halfW || hb.minX > obsX + halfW) continue;

    if (obs.type === 'train_ramp') {
      // Ramps are climbable, never fatal unless hitting from the side/back
      continue;
    }

    const obsMinY = obs.baseY;
    const obsMaxY = obs.baseY + obs.height;

    // If runner is safely above the obstacle (or riding its roof)
    if (hb.minY >= obsMaxY - 0.55) continue;

    // If runner is cleanly underneath a high barrier while sliding
    if (hb.maxY <= obsMinY + 0.22) continue;

    if (activePowerUps.shield > 0) {
      return { type: 'shield_absorb', obstacle: obs };
    }
    return { type: 'crash', obstacle: obs };
  }

  return { type: 'none' };
}

export function stepVoteMagnet(
  votes: VoteItem[],
  runnerX: number,
  runnerY: number,
  magnetActive: boolean,
  dt: number
): void {
  if (!magnetActive) return;
  const pullRadiusSq = 14.5 * 14.5;
  const pullSpeed = 34;

  for (const vote of votes) {
    if (vote.collected) continue;
    const dx = runnerX - vote.x;
    const dy = runnerY + 1.1 - vote.y;
    const dz = 0 - vote.z;
    const distSq = dx * dx + dy * dy + dz * dz;
    if (distSq < pullRadiusSq && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const step = Math.min(dist, pullSpeed * dt);
      vote.x += (dx / dist) * step;
      vote.y += (dy / dist) * step;
      vote.z += (dz / dist) * step;
    }
  }
}

export function isVoteCollected(
  vote: VoteItem,
  runnerX: number,
  runnerY: number,
  isSliding: boolean
): boolean {
  if (vote.collected) return false;
  const centerY = runnerY + (isSliding ? 0.6 : 1.1);
  const dx = vote.x - runnerX;
  const dy = vote.y - centerY;
  const dz = vote.z;
  return dx * dx + dy * dy + dz * dz <= 1.35 * 1.35;
}

export function generateTrackSegment(
  segmentIndex: number,
  distance: number,
  rng: () => number = Math.random
): TrackSegmentBlueprint {
  const obstacles: Omit<ObstacleBox, 'id'>[] = [];
  const votes: Omit<VoteItem, 'id'>[] = [];
  const powerUps: Omit<PowerUpItemData, 'id'>[] = [];

  const diff = getDifficultyFactor(distance);
  const hasTunnel = segmentIndex > 2 && segmentIndex % 7 === 0;
  const hasStation = !hasTunnel && segmentIndex % 5 === 1;
  const hasBridge = !hasTunnel && !hasStation && segmentIndex % 4 === 2;

  // Safe warm-up on segment 0-2: votes + starter shield so new runs feel welcoming and easy
  if (segmentIndex <= 2) {
    const lane = (segmentIndex === 0 ? 0 : segmentIndex === 1 ? 1 : -1) as Lane;
    for (let i = 0; i < 6; i++) {
      votes.push({
        lane,
        x: laneToX(lane),
        y: 1.0,
        z: -8 - i * 4.2,
        collected: false,
      });
    }
    if (segmentIndex === 2) {
      powerUps.push({
        type: 'shield',
        lane: 0,
        x: 0,
        y: 1.35,
        z: -22,
        collected: false,
      });
    }
    return { obstacles, votes, powerUps, hasTunnel, hasStation, hasBridge };
  }

  // Easy-mode spacious waves: 1 obstacle wave per 44-unit segment early on, gentle 2nd wave past segment 10
  const waveZs = segmentIndex < 10 ? [-11] : [-11, -33];
  const lanes: Lane[] = [-1, 0, 1];

  for (let w = 0; w < waveZs.length; w++) {
    const waveZ = waveZs[w];
    // Always guarantee at least 1 completely open lane (and usually 2 in Easy mode!)
    const guaranteedSafeLane = lanes[Math.floor(rng() * 3)];

    // Easy mode: mostly 1 blocked lane (2 open lanes), only 6%-28% chance of 2 blocked lanes
    const twoLaneChance = w === 1 ? 0.05 : 0.06 + diff * 0.22;
    const blockedCount = rng() < twoLaneChance ? 2 : 1;

    const candidateLanes = lanes.filter((l) => l !== guaranteedSafeLane);
    // Shuffle candidateLanes deterministically using rng
    if (rng() > 0.5) {
      [candidateLanes[0], candidateLanes[1]] = [candidateLanes[1], candidateLanes[0]];
    }
    const chosenLanes = candidateLanes.slice(0, blockedCount);

    for (const lane of chosenLanes) {
      const roll = rng();
      if (hasTunnel) {
        if (roll < 0.35) {
          obstacles.push({
            type: 'tunnel_pillar',
            lane,
            z: waveZ,
            width: 1.7,
            height: 3.4,
            depth: 2.0,
            baseY: 0,
            speedOffset: 0,
            jumpable: false,
            slideUnder: false,
            rideTop: false,
          });
        } else if (roll < 0.85) {
          obstacles.push({
            type: 'barrier_high',
            lane,
            z: waveZ,
            width: 2.4,
            height: 1.6,
            depth: 0.7,
            baseY: 1.15,
            speedOffset: 0,
            jumpable: false,
            slideUnder: true,
            rideTop: false,
          });
        } else {
          obstacles.push({
            type: 'train_moving',
            lane,
            z: waveZ,
            width: 2.5,
            height: 3.3,
            depth: 13.5,
            baseY: 0,
            speedOffset: 4 + diff * 4,
            jumpable: false,
            slideUnder: false,
            rideTop: true,
          });
        }
      } else if (roll < 0.22) {
        // Low railway barrier (jumpable)
        obstacles.push({
          type: 'barrier_low',
          lane,
          z: waveZ,
          width: 2.45,
          height: 1.2,
          depth: 0.65,
          baseY: 0,
          speedOffset: 0,
          jumpable: true,
          slideUnder: false,
          rideTop: false,
        });
      } else if (roll < 0.4) {
        // High overhead sign barrier (slide under!)
        obstacles.push({
          type: 'barrier_high',
          lane,
          z: waveZ,
          width: 2.45,
          height: 1.65,
          depth: 0.7,
          baseY: 1.15,
          speedOffset: 0,
          jumpable: false,
          slideUnder: true,
          rideTop: false,
        });
      } else if (roll < 0.54) {
        // Wooden crate stack
        obstacles.push({
          type: 'crate_stack',
          lane,
          z: waveZ,
          width: 2.1,
          height: 1.45,
          depth: 2.0,
          baseY: 0,
          speedOffset: 0,
          jumpable: true,
          slideUnder: false,
          rideTop: false,
        });
      } else if (roll < 0.66) {
        // Construction roadblock
        obstacles.push({
          type: 'roadblock',
          lane,
          z: waveZ,
          width: 2.35,
          height: 1.35,
          depth: 1.1,
          baseY: 0,
          speedOffset: 0,
          jumpable: true,
          slideUnder: false,
          rideTop: false,
        });
      } else if (roll < 0.78 && diff > 0.15) {
        // Moving maintenance cart (sways/moves forward)
        obstacles.push({
          type: 'moving_cart',
          lane,
          z: waveZ,
          width: 2.2,
          height: 1.5,
          depth: 3.4,
          baseY: 0,
          speedOffset: 6 + diff * 6,
          jumpable: true,
          slideUnder: false,
          rideTop: false,
        });
      } else if (roll < 0.94) {
        // Stationary train, 60% chance of ramp in front
        const addRamp = rng() < 0.6;
        obstacles.push({
          type: 'train_static',
          lane,
          z: waveZ,
          width: 2.5,
          height: 3.3,
          depth: 13.5,
          baseY: 0,
          speedOffset: 0,
          jumpable: false,
          slideUnder: false,
          rideTop: true,
          hasRamp: addRamp,
        });
        if (addRamp) {
          obstacles.push({
            type: 'train_ramp',
            lane,
            z: waveZ + 13.5 * 0.5 + 3.0,
            width: 2.5,
            height: 3.3,
            depth: 6.0,
            baseY: 0,
            speedOffset: 0,
            jumpable: true,
            slideUnder: false,
            rideTop: true,
          });
          // Roof votes on top of ramped train!
          for (let c = 0; c < 4; c++) {
            votes.push({
              lane,
              x: laneToX(lane),
              y: 4.3,
              z: waveZ - 4 + c * 2.8,
              collected: false,
            });
          }
        }
      } else {
        // Gentle oncoming express train
        obstacles.push({
          type: 'train_moving',
          lane,
          z: waveZ,
          width: 2.5,
          height: 3.3,
          depth: 13.5,
          baseY: 0,
          speedOffset: 4 + diff * 4,
          jumpable: false,
          slideUnder: false,
          rideTop: true,
        });
      }
    }

    // Spawn a generous vote trail in the guaranteed safe lane
    const voteArc = rng() < 0.35;
    for (let i = 0; i < 5; i++) {
      const zOff = waveZ + 6 - i * 3.0;
      const arcY = voteArc ? 1.0 + Math.sin((i / 4) * Math.PI) * 1.9 : 1.0;
      votes.push({
        lane: guaranteedSafeLane,
        x: laneToX(guaranteedSafeLane),
        y: arcY,
        z: zOff,
        collected: false,
      });
    }

    // High-altitude jetpack vote trail in random lane occasionally
    if (w === 0 && rng() < 0.35) {
      const skyLane = lanes[Math.floor(rng() * 3)];
      for (let i = 0; i < 6; i++) {
        votes.push({
          lane: skyLane,
          x: laneToX(skyLane),
          y: 7.4,
          z: -6 - i * 5.2,
          collected: false,
        });
      }
    }
  }

  // Generous power-ups in Easy mode (every 2 segments or 35% chance)
  if (segmentIndex % 2 === 0 || rng() < 0.35) {
    const types: PowerUpType[] = ['magnet', 'jetpack', 'sneakers', 'multiplier', 'shield'];
    const pType = types[Math.floor(rng() * types.length)];
    // Find a lane with no obstacle near z = -26
    const occupiedAtMid = new Set(
      obstacles.filter((o) => Math.abs(o.z + 26) < 9).map((o) => o.lane)
    );
    const openLanes = lanes.filter((l) => !occupiedAtMid.has(l));
    const pLane = openLanes.length > 0 ? openLanes[Math.floor(rng() * openLanes.length)] : 0;
    powerUps.push({
      type: pType,
      lane: pLane,
      x: laneToX(pLane),
      y: 1.35,
      z: -26,
      collected: false,
    });
  }

  return { obstacles, votes, powerUps, hasTunnel, hasStation, hasBridge };
}

interface PowerUpItemData {
  type: PowerUpType;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

export { SEGMENT_LENGTH };

export function formatCompactVotes(val: number): string {
  const num = Math.max(0, Math.floor(val));
  if (num < 1000) return num.toString();
  if (num < 1000000) {
    const k = num / 1000;
    const formatted = k >= 100 ? Math.floor(k).toString() : k.toFixed(1).replace(/\.0$/, '');
    return `${formatted}k`;
  }
  const m = num / 1000000;
  const formatted = m >= 100 ? Math.floor(m).toString() : m.toFixed(1).replace(/\.0$/, '');
  return `${formatted}M`;
}
