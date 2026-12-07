import type { ArmJoints, Vec2 } from './types';

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 800;

export const EXCAVATOR_METRICS = {
  trackWidth: 152,
  trackHeight: 38,
  cabWidth: 130,
  cabHeight: 62,
  pivotOffsetX: 34,
  pivotOffsetY: -62,
  boomLength: 176,
  stickLength: 150,
  bucketLength: 54,
  scoopRadius: 42,
  minReach: 68,
  maxReach: 314,
} as const;

export interface IKResult {
  boomAngle: number;
  stickAngle: number;
  clampedTarget: Vec2;
  reachable: boolean;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function angleDiff(target: number, current: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function moveAngleToward(current: number, target: number, maxDelta: number): number {
  const diff = angleDiff(target, current);
  if (Math.abs(diff) <= maxDelta) return target;
  return current + Math.sign(diff) * maxDelta;
}

/**
 * Computes the boom pivot in world coordinates given the excavator base position,
 * facing direction, and terrain pitch.
 */
export function getArmPivot(
  baseX: number,
  baseY: number,
  facing: 1 | -1,
  pitch: number,
  slewVisual: number = facing,
): Vec2 {
  const localX = EXCAVATOR_METRICS.pivotOffsetX * slewVisual;
  const localY = EXCAVATOR_METRICS.pivotOffsetY;
  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  return {
    x: baseX + localX * cos - localY * sin,
    y: baseY + localX * sin + localY * cos,
  };
}

/**
 * 2-bone analytical inverse kinematics in excavator-local facing space
 * (where +X is forward in front of the cab and +Y is downward in screen space).
 * Uses the "elbow-up" excavator boom configuration (boom arches upward, dipper hangs down).
 */
export function solveArmIK(
  pivot: Vec2,
  targetWorld: Vec2,
  facing: 1 | -1,
  l1 = EXCAVATOR_METRICS.boomLength,
  l2 = EXCAVATOR_METRICS.stickLength,
): IKResult {
  const dxWorld = targetWorld.x - pivot.x;
  const dyWorld = targetWorld.y - pivot.y;

  // Convert into local facing space (+X = forward, +Y = down)
  let lx = dxWorld * facing;
  let ly = dyWorld;

  // Keep target slightly in front of turret so boom doesn't fold backwards through cab
  if (lx < 28) {
    lx = 28;
  }

  const rawDist = Math.hypot(lx, ly);
  const minR = Math.max(EXCAVATOR_METRICS.minReach, Math.abs(l1 - l2) + 22);
  const maxR = Math.min(EXCAVATOR_METRICS.maxReach, l1 + l2 - 6);
  const reachable = rawDist >= minR && rawDist <= maxR;
  const dist = clamp(rawDist, minR, maxR);

  const scale = rawDist > 0.0001 ? dist / rawDist : 1;
  const cx = lx * scale;
  const cy = ly * scale;

  const baseAngle = Math.atan2(cy, cx);

  // Law of cosines for elbow-up triangle (in screen coords +Y down, negative angle is UP)
  const cosShoulder = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const shoulderOffset = Math.acos(cosShoulder);

  // Boom arches UP (more negative angle) relative to line to target
  let boomAngle = baseAngle - shoulderOffset;
  boomAngle = clamp(boomAngle, -1.78, 0.35);

  // Stick angle relative to boom (positive bends clockwise / downward toward ground)
  const cosElbow = clamp((l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2), -1, 1);
  const interiorElbow = Math.acos(cosElbow);
  let stickAngle = Math.PI - interiorElbow;
  stickAngle = clamp(stickAngle, 0.32, 2.55);

  return {
    boomAngle,
    stickAngle,
    clampedTarget: {
      x: pivot.x + cx * facing,
      y: pivot.y + cy,
    },
    reachable,
  };
}

/**
 * Computes full world-space coordinates for every joint of the articulated JCB arm
 * and its bucket scoop mouth.
 */
export function computeArmJoints(
  baseX: number,
  baseY: number,
  facing: 1 | -1,
  pitch: number,
  boomAngle: number,
  stickAngle: number,
  bucketCurl: number,
  slewVisual: number = facing,
): ArmJoints {
  const pivot = getArmPivot(baseX, baseY, facing, pitch, slewVisual);
  const effectiveFacing = slewVisual >= 0 ? 1 : -1;
  const scaleX = Math.abs(slewVisual) < 0.15 ? 0.15 * effectiveFacing : slewVisual;

  const l1 = EXCAVATOR_METRICS.boomLength;
  const l2 = EXCAVATOR_METRICS.stickLength;
  const l3 = EXCAVATOR_METRICS.bucketLength;

  const localBoomX = Math.cos(boomAngle) * l1;
  const localBoomY = Math.sin(boomAngle) * l1;
  const elbow: Vec2 = {
    x: pivot.x + localBoomX * scaleX,
    y: pivot.y + localBoomY,
  };

  const combinedStick = boomAngle + stickAngle;
  const localStickX = Math.cos(combinedStick) * l2;
  const localStickY = Math.sin(combinedStick) * l2;
  const wrist: Vec2 = {
    x: elbow.x + localStickX * scaleX,
    y: elbow.y + localStickY,
  };

  // Bucket local curl: 0 = open dump (tilted down/forward), 1 = curled tight inward toward cab
  const bucketLocalRel = lerp(-0.55, 1.55, clamp(bucketCurl, 0, 1));
  const combinedBucket = combinedStick + bucketLocalRel;

  const bucketTip: Vec2 = {
    x: wrist.x + Math.cos(combinedBucket) * l3 * scaleX,
    y: wrist.y + Math.sin(combinedBucket) * l3,
  };

  const backAngle = combinedBucket - 0.85;
  const bucketBack: Vec2 = {
    x: wrist.x + Math.cos(backAngle) * (l3 * 0.72) * scaleX,
    y: wrist.y + Math.sin(backAngle) * (l3 * 0.72),
  };

  const scoopCenter: Vec2 = {
    x: (wrist.x + bucketTip.x + bucketBack.x) / 3,
    y: (wrist.y + bucketTip.y + bucketBack.y) / 3 + 4,
  };

  const bucketWorldAngle =
    scaleX >= 0 ? combinedBucket : Math.PI - combinedBucket;

  return {
    pivot,
    elbow,
    wrist,
    bucketTip,
    bucketBack,
    scoopCenter,
    boomAngle,
    stickAngle,
    bucketWorldAngle,
  };
}

/**
 * Maps normalized device coordinates (ndcX, ndcY in [-1, 1]) into a world-space
 * excavation target directly in front of the excavator cab for First-Person mode.
 * Vertical pointer position controls bucket elevation; horizontal reach can be adjusted by scroll/keys.
 */
export function computeFirstPersonAimTarget(
  exX: number,
  exY: number,
  facing: 1 | -1,
  ndcX: number,
  ndcY: number,
  reachOverride?: number,
): Vec2 {
  const cx = clamp(ndcX, -1, 1);
  const cy = clamp(ndcY, -1, 1);
  const forwardReach =
    reachOverride !== undefined
      ? clamp(reachOverride, 110, 312)
      : clamp(220 + cx * 85, 110, 312);
  const targetX = clamp(exX + facing * forwardReach, 40, WORLD_WIDTH - 40);
  const targetY = clamp(exY - 60 - cy * 205, 80, WORLD_HEIGHT - 24);
  return { x: targetX, y: targetY };
}

/**
 * Computes normalized First-Person cab turning rate in [-1, 1]
 * (-1 = turn left / CCW, +1 = turn right / CW) from keyboard turn intent
 * and smooth mouse horizontal steering with a center aim deadzone.
 */
export function computeFirstPersonTurnRate(
  ndcX: number,
  keyTurn: number,
  mouseActive: boolean,
): number {
  const k = clamp(keyTurn, -1, 1);
  let mouseTurn = 0;
  if (mouseActive) {
    const deadzone = 0.22;
    const absX = Math.abs(clamp(ndcX, -1, 1));
    if (absX > deadzone) {
      const normalized = (absX - deadzone) / (1 - deadzone);
      // Smooth quadratic ramp so small offsets turn gently and outer edges slew briskly
      mouseTurn = Math.sign(ndcX) * (0.25 * normalized + 0.75 * normalized * normalized);
    }
  }
  return clamp(k + mouseTurn, -1, 1);
}


