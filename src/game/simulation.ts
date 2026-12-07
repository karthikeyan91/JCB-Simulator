import {
  EXCAVATOR_METRICS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  clamp,
  computeArmJoints,
  lerp,
  moveAngleToward,
  solveArmIK,
} from './kinematics';
import {
  STAGES,
  TERRAIN_COLS,
  TERRAIN_STEP,
  calculateStarRating,
  generateTerrainArray,
  sampleTerrainSlope,
  sampleTerrainY,
} from './stages';
import type {
  DropZone,
  EndRunSnapshot,
  FloatingCallout,
  GamePhase,
  HudSnapshot,
  InputState,
  Particle,
  PropKind,
  RollingHazard,
  StageConfig,
  StructureBlock,
  WorldProp,
  WorldState,
} from './types';

export interface SimEvents {
  onDig?: (intensity: number) => void;
  onScoop?: (kind: PropKind) => void;
  onDump?: (count: number) => void;
  onScore?: (points: number, label: string) => void;
  onSlam?: () => void;
  onSmash?: (destroyed: boolean) => void;
  onDamage?: (reason: string) => void;
  onWarning?: () => void;
  onRescue?: () => void;
  onVictory?: () => void;
  onDefeat?: () => void;
}

const MAX_PARTICLES = 220;
const MAX_CALLOUTS = 24;
const GRAVITY = 940;

function createParticlePool(): Particle[] {
  const pool: Particle[] = new Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    pool[i] = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#d4a359',
      alpha: 1,
      life: 0,
      maxLife: 1,
      gravity: 400,
      kind: 'dust',
    };
  }
  return pool;
}

function createCalloutPool(): FloatingCallout[] {
  const pool: FloatingCallout[] = new Array(MAX_CALLOUTS);
  for (let i = 0; i < MAX_CALLOUTS; i++) {
    pool[i] = {
      active: false,
      x: 0,
      y: 0,
      vy: -45,
      text: '',
      color: '#F5B800',
      life: 0,
      maxLife: 1.2,
      scale: 1,
    };
  }
  return pool;
}

export function spawnParticle(
  world: WorldState,
  opts: Omit<Particle, 'active' | 'life' | 'alpha'>,
): void {
  const p = world.particles[world.particleCursor];
  world.particleCursor = (world.particleCursor + 1) % MAX_PARTICLES;
  p.active = true;
  p.x = opts.x;
  p.y = opts.y;
  p.vx = opts.vx;
  p.vy = opts.vy;
  p.size = opts.size;
  p.color = opts.color;
  p.alpha = 1;
  p.life = opts.maxLife;
  p.maxLife = opts.maxLife;
  p.gravity = opts.gravity;
  p.kind = opts.kind;
}

export function spawnCallout(
  world: WorldState,
  x: number,
  y: number,
  text: string,
  color = '#F5B800',
  scale = 1,
): void {
  const c = world.callouts[world.calloutCursor];
  world.calloutCursor = (world.calloutCursor + 1) % MAX_CALLOUTS;
  c.active = true;
  c.x = x;
  c.y = y;
  c.vy = -52;
  c.text = text;
  c.color = color;
  c.life = 1.35;
  c.maxLife = 1.35;
  c.scale = scale;
}

function makeProp(
  id: number,
  kind: PropKind,
  x: number,
  y: number,
  tonnageOverride?: number,
): WorldProp {
  switch (kind) {
    case 'boulder':
      return {
        id,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 21,
        width: 42,
        height: 36,
        angle: (id * 1.13) % (Math.PI * 2),
        vAngle: 0,
        mass: 2.2,
        tonnage: tonnageOverride ?? 2.2,
        color: '#7A756B',
        accentColor: '#56524B',
        captured: false,
        scored: false,
        placedSlotId: null,
      };
    case 'pipe':
      return {
        id,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 22,
        width: 78,
        height: 30,
        angle: 0,
        vAngle: 0,
        mass: 2.8,
        tonnage: tonnageOverride ?? 2.5,
        color: '#9BA4AD',
        accentColor: '#59636E',
        captured: false,
        scored: false,
        placedSlotId: null,
      };
    case 'truss':
      return {
        id,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 24,
        width: 84,
        height: 28,
        angle: 0,
        vAngle: 0,
        mass: 3.0,
        tonnage: tonnageOverride ?? 3.0,
        color: '#D97706',
        accentColor: '#92400E',
        captured: false,
        scored: false,
        placedSlotId: null,
      };
    case 'scrap':
      return {
        id,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 19,
        width: 44,
        height: 24,
        angle: (id * 0.7) % Math.PI,
        vAngle: 0,
        mass: 1.6,
        tonnage: tonnageOverride ?? 1.8,
        color: '#8B4A35',
        accentColor: '#52291C',
        captured: false,
        scored: false,
        placedSlotId: null,
      };
    case 'rubble':
      return {
        id,
        kind,
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 17,
        width: 34,
        height: 28,
        angle: (id * 0.9) % Math.PI,
        vAngle: 0,
        mass: 1.5,
        tonnage: tonnageOverride ?? 1.6,
        color: '#95918A',
        accentColor: '#66625C',
        captured: false,
        scored: false,
        placedSlotId: null,
      };
    case 'dirt_clod':
    default:
      return {
        id,
        kind: 'dirt_clod',
        x,
        y,
        vx: 0,
        vy: 0,
        radius: 14,
        width: 28,
        height: 24,
        angle: (id * 1.7) % Math.PI,
        vAngle: 0,
        mass: 1.0,
        tonnage: tonnageOverride ?? 1.0,
        color: '#8D5B34',
        accentColor: '#5F3B1F',
        captured: false,
        scored: false,
        placedSlotId: null,
      };
  }
}

export function createWorld(stageIndex: number, phase: GamePhase = 'playing'): WorldState {
  const clampedIdx = clamp(stageIndex, 0, STAGES.length - 1);
  const stage: StageConfig = STAGES[clampedIdx];
  const terrain = generateTerrainArray(stage.terrainControlPoints, TERRAIN_COLS);
  const baseTerrain = new Float32Array(terrain);

  let nextId = 1;
  const props: WorldProp[] = [];
  for (const spec of stage.initialProps) {
    const groundY = sampleTerrainY(terrain, spec.x);
    const prop = makeProp(
      nextId++,
      spec.kind,
      spec.x,
      groundY - 22 + (spec.yOffset ?? 0),
      spec.tonnage,
    );
    props.push(prop);
  }

  const blocks: StructureBlock[] = [];
  if (stage.initialTowers) {
    stage.initialTowers.forEach((tower, tIdx) => {
      const groundY = sampleTerrainY(terrain, tower.x);
      const blockH = 44;
      for (let lvl = 0; lvl < tower.levels; lvl++) {
        blocks.push({
          id: nextId++,
          towerId: tIdx + 1,
          x: tower.x,
          y: groundY - blockH * (lvl + 0.5),
          vx: 0,
          vy: 0,
          width: tower.width - lvl * 4,
          height: blockH,
          angle: 0,
          vAngle: 0,
          hp: lvl === tower.levels - 1 ? 65 : 95,
          maxHp: lvl === tower.levels - 1 ? 65 : 95,
          demolished: false,
          hitFlash: 0,
          kind: lvl === tower.levels - 1 ? 'cap' : lvl % 2 === 1 ? 'girder' : 'concrete',
        });
      }
    });
  }

  const dropZones: DropZone[] = stage.dropZones.map((dz) => ({
    ...dz,
    filledCount: 0,
    bounceOffset: 0,
    bounceVel: 0,
  }));

  const utilityPipes = (stage.utilityPipes ?? []).map((p) => ({
    ...p,
    ruptured: false,
    geyserTimer: 0,
    cooldown: 0,
  }));

  const trappedVehicles = (stage.trappedVehicles ?? []).map((v) => ({
    ...v,
    rescued: false,
    celebrationTimer: 0,
  }));

  const startX = stage.excavatorStartX;
  const startY = sampleTerrainY(terrain, startX);
  const startPitch = sampleTerrainSlope(terrain, startX);
  const initialTarget = { x: startX + 245, y: startY - 75 };
  const initPivot = { x: startX + EXCAVATOR_METRICS.pivotOffsetX, y: startY + EXCAVATOR_METRICS.pivotOffsetY };
  const ik = solveArmIK(initPivot, initialTarget, 1);
  const joints = computeArmJoints(startX, startY, 1, startPitch, ik.boomAngle, ik.stickAngle, 0.55, 1);

  return {
    stage,
    stageIndex: clampedIdx,
    phase,
    timeElapsed: 0,
    timeRemaining: stage.timeLimitSec,
    score: 0,
    combo: 0,
    comboTimer: 0,
    tonnageDelivered: 0,
    placementsCompleted: 0,
    blocksDemolished: 0,
    blocksTotal: blocks.length,
    rescuesCompleted: 0,
    terrain,
    baseTerrain,
    terrainCols: TERRAIN_COLS,
    excavator: {
      x: startX,
      y: startY,
      vx: 0,
      pitch: startPitch,
      facing: 1,
      slewVisual: 1,
      turretYaw: 0,
      turretTurnRate: 0,
      trackOffset: 0,
      boomAngle: ik.boomAngle,
      stickAngle: ik.stickAngle,
      bucketCurl: 0.55,
      targetWorld: initialTarget,
      manualArmActive: false,
      slamCooldown: 0,
      slamActiveTimer: 0,
      integrity: 5,
      maxIntegrity: 5,
      hitFlashTimer: 0,
      exhaustTimer: 0,
      beaconAngle: 0,
      carryingIds: [],
      bucketDirtMass: 0,
      bucketMaxDirt: 2.4,
      joints,
    },
    props,
    blocks,
    utilityPipes,
    hazards: [],
    dropZones,
    trenchZone: stage.trenchZone ? { ...stage.trenchZone, progress: 0 } : null,
    trappedVehicles,
    particles: createParticlePool(),
    particleCursor: 0,
    callouts: createCalloutPool(),
    calloutCursor: 0,
    hitstopTimer: 0,
    trauma: 0,
    hazardSpawnTimer: stage.hazardIntervalSec > 0 ? stage.hazardIntervalSec * 0.75 : 999,
    warningBanner: null,
    warningTimer: 0,
    defeatDelayTimer: 0,
    pendingDefeatReason: null,
    nextEntityId: nextId,
    cameraX: startX + 40,
    cameraY: WORLD_HEIGHT * 0.5,
    ambientClock: 0,
  };
}

export function evaluateTrenchProgress(world: WorldState): number {
  const tz = world.trenchZone;
  if (!tz) return 1;
  const colStart = Math.max(0, Math.floor(tz.xStart / TERRAIN_STEP));
  const colEnd = Math.min(world.terrainCols, Math.ceil(tz.xEnd / TERRAIN_STEP));
  let sum = 0;
  let count = 0;
  for (let i = colStart; i <= colEnd; i++) {
    const startY = world.baseTerrain[i];
    const needed = Math.max(12, tz.targetDepthY - startY);
    const dug = Math.max(0, world.terrain[i] - startY);
    sum += clamp(dug / needed, 0, 1);
    count++;
  }
  tz.progress = count > 0 ? sum / count : 0;
  return tz.progress;
}

export function checkStageComplete(world: WorldState): boolean {
  const s = world.stage;
  switch (s.objectiveKind) {
    case 'load_tonnage':
      return world.tonnageDelivered >= s.targetTonnage - 0.01;
    case 'trench_and_pipes':
      return world.placementsCompleted >= s.targetPlacements;
    case 'demolish_and_clear':
      return (
        world.blocksDemolished >= s.targetDemolish &&
        world.tonnageDelivered >= s.targetTonnage - 0.01
      );
    case 'clear_landslide':
      return (
        world.rescuesCompleted >= s.targetRescues &&
        world.tonnageDelivered >= s.targetTonnage - 0.01
      );
    case 'mega_dam':
      return (
        world.placementsCompleted >= s.targetPlacements &&
        world.tonnageDelivered >= s.targetTonnage - 0.01
      );
    default:
      return false;
  }
}

function applyDamage(world: WorldState, amount: number, reason: string, events?: SimEvents): void {
  const ex = world.excavator;
  if (ex.hitFlashTimer > 0.05 || world.defeatDelayTimer > 0) return;
  ex.integrity = Math.max(0, ex.integrity - amount);
  ex.hitFlashTimer = 0.45;
  world.hitstopTimer = 0.055;
  world.trauma = Math.min(1, world.trauma + 0.55);
  world.warningBanner = reason;
  world.warningTimer = 2.4;
  events?.onDamage?.(reason);
  spawnCallout(world, ex.x, ex.y - 115, `-1 INTEGRITY`, '#EF4444', 1.15);

  if (ex.integrity <= 0) {
    world.defeatDelayTimer = 0.55;
    world.pendingDefeatReason = reason;
  }
}

function excavateSoilAt(
  world: WorldState,
  cx: number,
  cy: number,
  radius: number,
  depthRate: number,
  events?: SimEvents,
): number {
  const ex = world.excavator;
  const s = world.stage;
  if (cx < s.terrainDiggableMinX - 20 || cx > s.terrainDiggableMaxX + 20) return 0;

  const colMin = Math.max(1, Math.floor((cx - radius) / TERRAIN_STEP));
  const colMax = Math.min(world.terrainCols - 1, Math.ceil((cx + radius) / TERRAIN_STEP));
  let totalRemoved = 0;

  for (let i = colMin; i <= colMax; i++) {
    const colX = i * TERRAIN_STEP;
    if (colX < s.terrainDiggableMinX || colX > s.terrainDiggableMaxX) continue;
    const dist = Math.abs(colX - cx);
    if (dist > radius) continue;
    const falloff = Math.cos((dist / radius) * (Math.PI / 2));
    const currentY = world.terrain[i];
    const maxAllowedY = Math.min(WORLD_HEIGHT - 36, world.baseTerrain[i] + s.maxDigDepth);
    if (cy + 14 > currentY && currentY < maxAllowedY) {
      const cut = Math.min(depthRate * falloff, maxAllowedY - currentY);
      if (cut > 0.05) {
        world.terrain[i] += cut;
        totalRemoved += cut;
      }
    }
  }

  if (totalRemoved > 0.4) {
    const dirtGain = totalRemoved * 0.014;
    const room = Math.max(0, ex.bucketMaxDirt - ex.bucketDirtMass);
    ex.bucketDirtMass = Math.min(ex.bucketMaxDirt, ex.bucketDirtMass + Math.min(room, dirtGain));

    for (let k = 0; k < 3; k++) {
      spawnParticle(world, {
        x: cx + (Math.random() - 0.5) * 26,
        y: cy + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 140 - ex.facing * 45,
        vy: -70 - Math.random() * 140,
        size: 3.5 + Math.random() * 4.5,
        color: k % 2 === 0 ? '#8B5A2B' : '#B87A40',
        maxLife: 0.55 + Math.random() * 0.3,
        gravity: 640,
        kind: 'dirt',
      });
    }
    events?.onDig?.(clamp(totalRemoved / 12, 0.2, 1));
  }
  return totalRemoved;
}

function ejectBucketDirt(world: WorldState, events?: SimEvents): void {
  const ex = world.excavator;
  if (ex.bucketDirtMass < 0.25) return;
  const mouth = ex.joints.scoopCenter;
  const chunks = Math.max(1, Math.min(3, Math.round(ex.bucketDirtMass / 0.85)));
  const perChunk = ex.bucketDirtMass / chunks;
  ex.bucketDirtMass = 0;

  for (let i = 0; i < chunks; i++) {
    const clod = makeProp(
      world.nextEntityId++,
      'dirt_clod',
      mouth.x + (i - (chunks - 1) / 2) * 14,
      mouth.y + 8,
      Number(perChunk.toFixed(2)),
    );
    clod.vx = ex.vx * 0.35 + ex.facing * (35 + i * 18) + (Math.random() - 0.5) * 30;
    clod.vy = 45 + Math.random() * 35;
    world.props.push(clod);
  }
  for (let p = 0; p < 8; p++) {
    spawnParticle(world, {
      x: mouth.x + (Math.random() - 0.5) * 24,
      y: mouth.y + 6,
      vx: (Math.random() - 0.5) * 80,
      vy: 30 + Math.random() * 90,
      size: 4 + Math.random() * 3,
      color: '#9A6336',
      maxLife: 0.45 + Math.random() * 0.25,
      gravity: 580,
      kind: 'dirt',
    });
  }
  events?.onDump?.(chunks);
}

function updateParticlesAndCallouts(world: WorldState, dt: number): void {
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha = clamp(p.life / p.maxLife, 0, 1);
  }
  for (let i = 0; i < world.callouts.length; i++) {
    const c = world.callouts[i];
    if (!c.active) continue;
    c.life -= dt;
    if (c.life <= 0) {
      c.active = false;
      continue;
    }
    c.y += c.vy * dt;
    c.vy *= 0.94;
  }
}

export function stepWorld(
  world: WorldState,
  input: InputState,
  rawDt: number,
  events?: SimEvents,
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.ambientClock += dt;

  // Always decay trauma, hit flash, beacon rotation, particles in real time
  world.trauma = Math.max(0, world.trauma - dt * 1.9);
  world.excavator.beaconAngle += dt * 5.2;
  world.excavator.hitFlashTimer = Math.max(0, world.excavator.hitFlashTimer - dt);
  if (world.warningTimer > 0) {
    world.warningTimer -= dt;
    if (world.warningTimer <= 0) world.warningBanner = null;
  }
  updateParticlesAndCallouts(world, dt);

  // Title screen live diorama mode: gentle idling exhaust + subtle cursor tracking
  if (world.phase === 'title') {
    const ex = world.excavator;
    ex.exhaustTimer -= dt;
    if (ex.exhaustTimer <= 0) {
      ex.exhaustTimer = 0.26;
      spawnParticle(world, {
        x: ex.x - 42 * ex.slewVisual,
        y: ex.y - 98,
        vx: -18 - Math.random() * 14,
        vy: -42 - Math.random() * 20,
        size: 7 + Math.random() * 6,
        color: '#2B3038',
        maxLife: 1.25,
        gravity: -20,
        kind: 'smoke',
      });
    }
    const targetX = input.mouseActive
      ? clamp(input.mouseWorldX, ex.x + 120, ex.x + 310)
      : ex.x + 235 + Math.sin(world.ambientClock * 0.9) * 35;
    const targetY = input.mouseActive
      ? clamp(input.mouseWorldY, ex.y - 210, ex.y + 10)
      : ex.y - 88 + Math.cos(world.ambientClock * 1.1) * 28;
    const pivot = {
      x: ex.x + EXCAVATOR_METRICS.pivotOffsetX,
      y: ex.y + EXCAVATOR_METRICS.pivotOffsetY,
    };
    const ik = solveArmIK(pivot, { x: targetX, y: targetY }, 1);
    ex.boomAngle = moveAngleToward(ex.boomAngle, ik.boomAngle, dt * 1.6);
    ex.stickAngle = moveAngleToward(ex.stickAngle, ik.stickAngle, dt * 2.0);
    ex.joints = computeArmJoints(
      ex.x,
      ex.y,
      1,
      ex.pitch,
      ex.boomAngle,
      ex.stickAngle,
      0.58 + Math.sin(world.ambientClock * 1.4) * 0.12,
      1,
    );
    return;
  }

  if (world.phase !== 'playing') return;

  // Hitstop freezes gameplay physics briefly while keeping shake & flashes alive
  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  // Final beat before defeat modal
  if (world.defeatDelayTimer > 0) {
    world.defeatDelayTimer -= dt;
    if (world.defeatDelayTimer <= 0) {
      world.phase = 'defeat';
      events?.onDefeat?.();
    }
    return;
  }

  world.timeElapsed += dt;
  world.timeRemaining = Math.max(0, world.timeRemaining - dt);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  if (world.timeRemaining <= 0) {
    world.phase = 'defeat';
    world.pendingDefeatReason = 'Shift clock expired before contract completion';
    events?.onDefeat?.();
    return;
  }

  const ex = world.excavator;
  ex.slamCooldown = Math.max(0, ex.slamCooldown - dt);
  ex.slamActiveTimer = Math.max(0, ex.slamActiveTimer - dt);

  // 1. Track Drive Physics (in 1st-Person, W/S drives forward/reverse along the direction the cab faces)
  const laneFacingSign = Math.cos(ex.turretYaw) >= 0 ? 1 : -1;
  const driveIntent = input.firstPersonMode
    ? clamp(input.fpDriveForward ?? 0, -1, 1) * laneFacingSign
    : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const maxDriveSpeed = 230;
  const accel = 760;
  if (driveIntent !== 0) {
    ex.vx = clamp(ex.vx + driveIntent * accel * dt, -maxDriveSpeed, maxDriveSpeed);
  } else {
    const drag = 920 * dt;
    if (Math.abs(ex.vx) <= drag) ex.vx = 0;
    else ex.vx -= Math.sign(ex.vx) * drag;
  }

  const prevX = ex.x;
  ex.x = clamp(ex.x + ex.vx * dt, 330, WORLD_WIDTH - 150);
  const actualDx = ex.x - prevX;
  ex.trackOffset += actualDx;

  // Keep tracks riding smoothly over terrain
  const groundY = sampleTerrainY(world.terrain, ex.x);
  const targetPitch = clamp(sampleTerrainSlope(world.terrain, ex.x), -0.24, 0.24);
  ex.y = lerp(ex.y, groundY, Math.min(1, dt * 16));
  ex.pitch = lerp(ex.pitch, targetPitch, Math.min(1, dt * 10));

  // Track dust & diesel exhaust
  ex.exhaustTimer -= dt * (Math.abs(ex.vx) > 20 ? 2.4 : 1.0);
  if (ex.exhaustTimer <= 0) {
    ex.exhaustTimer = 0.24;
    spawnParticle(world, {
      x: ex.x - 42 * ex.slewVisual,
      y: ex.y - 98,
      vx: -14 - ex.vx * 0.15 + (Math.random() - 0.5) * 16,
      vy: -48 - Math.random() * 24,
      size: 6 + Math.random() * 5,
      color: Math.abs(ex.vx) > 30 ? '#1E2228' : '#323842',
      maxLife: 1.0,
      gravity: -25,
      kind: 'smoke',
    });
  }
  if (Math.abs(actualDx) > 0.6 && Math.random() < 0.45) {
    spawnParticle(world, {
      x: ex.x - Math.sign(actualDx) * 60 + (Math.random() - 0.5) * 24,
      y: ex.y - 3,
      vx: -actualDx * 14 + (Math.random() - 0.5) * 35,
      vy: -25 - Math.random() * 35,
      size: 5 + Math.random() * 5,
      color: '#B69E7B',
      maxLife: 0.45,
      gravity: 160,
      kind: 'dust',
    });
  }

  // 2. Arm Aiming + True Continuous 360-Degree Slew Turret
  if (input.firstPersonMode) {
    const turnIntent = clamp(input.turnInput ?? 0, -1, 1);
    const maxYawSpeed = 2.05; // rad/s hydraulic swing speed
    // Negative turnIntent (Left / A / Mouse Left) increases turretYaw (+CCW toward -Z)
    const desiredYawVel = -turnIntent * maxYawSpeed;
    ex.turretTurnRate = lerp(ex.turretTurnRate, desiredYawVel, Math.min(1, dt * 11));
    ex.turretYaw += ex.turretTurnRate * dt;
    while (ex.turretYaw > Math.PI) ex.turretYaw -= Math.PI * 2;
    while (ex.turretYaw < -Math.PI) ex.turretYaw += Math.PI * 2;

    ex.slewVisual = Math.cos(ex.turretYaw);
    ex.facing = ex.slewVisual >= 0 ? 1 : -1;

    const armKeyY = (input.armDown ? 1 : 0) - (input.armUp ? 1 : 0);
    const reach = clamp(input.fpReach ?? 225, 110, 312);
    ex.targetWorld.x = ex.x + ex.facing * reach;
    if (armKeyY !== 0) {
      ex.targetWorld.y += armKeyY * 260 * dt;
    } else if (input.mouseActive && input.fpAimY !== undefined) {
      ex.targetWorld.y = input.fpAimY;
    }
  } else {
    const armKeyX = (input.armOut ? 1 : 0) - (input.armIn ? 1 : 0);
    const armKeyY = (input.armDown ? 1 : 0) - (input.armUp ? 1 : 0);

    if (armKeyX !== 0 || armKeyY !== 0) {
      ex.manualArmActive = true;
      ex.targetWorld.x += armKeyX * 290 * dt;
      ex.targetWorld.y += armKeyY * 290 * dt;
    } else if (input.mouseActive) {
      ex.manualArmActive = false;
      ex.targetWorld.x = input.mouseWorldX;
      ex.targetWorld.y = input.mouseWorldY;
    } else {
      // Keep arm target moving along with chassis when driving without mouse input
      ex.targetWorld.x += actualDx;
    }

    // Auto-slew turret toward aim side with hysteresis deadzone
    const aimDeltaX = ex.targetWorld.x - ex.x;
    if (aimDeltaX > 38) ex.facing = 1;
    else if (aimDeltaX < -38) ex.facing = -1;

    const prevYaw = ex.turretYaw;
    const targetYaw = ex.facing === 1 ? 0 : Math.PI;
    ex.turretYaw = moveAngleToward(ex.turretYaw, targetYaw, 5.8 * dt);
    ex.turretTurnRate = dt > 0 ? (ex.turretYaw - prevYaw) / dt : 0;
    ex.slewVisual = Math.cos(ex.turretYaw);
  }

  // Clamp arm target relative to cab
  ex.targetWorld.x = clamp(ex.targetWorld.x, ex.x - 360, ex.x + 360);
  ex.targetWorld.y = clamp(ex.targetWorld.y, ex.y - 330, WORLD_HEIGHT - 24);

  const prevTip = { ...ex.joints.bucketTip };
  const pivot = {
    x: ex.x + EXCAVATOR_METRICS.pivotOffsetX * ex.slewVisual,
    y: ex.y + EXCAVATOR_METRICS.pivotOffsetY,
  };
  const ik = solveArmIK(pivot, ex.targetWorld, ex.facing);

  const hydraulicSpeed = ex.slamActiveTimer > 0 ? 7.8 : 4.2;
  ex.boomAngle = moveAngleToward(ex.boomAngle, ik.boomAngle, hydraulicSpeed * dt);
  ex.stickAngle = moveAngleToward(ex.stickAngle, ik.stickAngle, (hydraulicSpeed + 1.2) * dt);

  // Hydraulic Power Slam (F key)
  if (input.slamJustPressed && ex.slamCooldown <= 0) {
    ex.slamCooldown = 1.15;
    ex.slamActiveTimer = 0.24;
    world.trauma = Math.min(1, world.trauma + 0.28);
    events?.onSlam?.();
    const sc = ex.joints.bucketTip;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      spawnParticle(world, {
        x: sc.x,
        y: sc.y,
        vx: Math.cos(a) * (120 + Math.random() * 140),
        vy: Math.sin(a) * (120 + Math.random() * 140) - 40,
        size: 3 + Math.random() * 3,
        color: i % 2 === 0 ? '#F5B800' : '#FFF3C4',
        maxLife: 0.35 + Math.random() * 0.2,
        gravity: 340,
        kind: 'spark',
      });
    }
  }

  // Bucket Curl & Dump
  const targetCurl = input.dumpHeld ? 0.04 : input.scoopHeld ? 1.0 : 0.62;
  ex.bucketCurl = lerp(ex.bucketCurl, targetCurl, Math.min(1, dt * 13));

  ex.joints = computeArmJoints(
    ex.x,
    ex.y,
    ex.facing,
    ex.pitch,
    ex.boomAngle,
    ex.stickAngle,
    ex.bucketCurl,
    ex.slewVisual,
  );

  const tipVelX = dt > 0 ? (ex.joints.bucketTip.x - prevTip.x) / dt : 0;
  const tipVelY = dt > 0 ? (ex.joints.bucketTip.y - prevTip.y) / dt : 0;
  const tipSpeed = Math.hypot(tipVelX, tipVelY);

  // 3. Deformable Soil Excavation
  if (input.scoopHeld || (tipSpeed > 95 && ex.bucketCurl > 0.45)) {
    const digRate = input.scoopHeld ? 135 * dt : 58 * dt;
    excavateSoilAt(world, ex.joints.bucketTip.x, ex.joints.bucketTip.y, 44, digRate, events);
    excavateSoilAt(world, ex.joints.scoopCenter.x, ex.joints.scoopCenter.y, 38, digRate * 0.65, events);
  }
  if (world.trenchZone) {
    evaluateTrenchProgress(world);
  }

  // 4. Utility Pipe Hazard Checks (Stage 2)
  for (const pipe of world.utilityPipes) {
    pipe.cooldown = Math.max(0, pipe.cooldown - dt);
    if (pipe.geyserTimer > 0) {
      pipe.geyserTimer -= dt;
      for (let w = 0; w < 3; w++) {
        spawnParticle(world, {
          x: pipe.x + (Math.random() - 0.5) * 18,
          y: pipe.y - pipe.radius,
          vx: (Math.random() - 0.5) * 75,
          vy: -360 - Math.random() * 190,
          size: 5 + Math.random() * 4,
          color: w === 0 ? '#BAE6FD' : '#38BDF8',
          maxLife: 0.72,
          gravity: 560,
          kind: 'water',
        });
      }
    }
    const tip = ex.joints.bucketTip;
    const hitPipe =
      Math.abs(tip.x - pipe.x) < pipe.width * 0.5 + 10 &&
      Math.abs(tip.y - pipe.y) < pipe.radius + 14;
    if (hitPipe && pipe.cooldown <= 0) {
      pipe.ruptured = true;
      pipe.geyserTimer = 3.2;
      pipe.cooldown = 2.6;
      applyDamage(world, 1, 'Water main ruptured! Dig above the dashed depth line.', events);
    }
  }

  // 5. Dump / Release Props & Excavated Dirt
  if (input.dumpHeld) {
    ejectBucketDirt(world, events);
    if (ex.carryingIds.length > 0) {
      let released = 0;
      for (const prop of world.props) {
        if (prop.captured) {
          prop.captured = false;
          prop.vx = ex.vx * 0.35 + tipVelX * 0.2 + ex.facing * 26;
          prop.vy = Math.max(40, tipVelY * 0.15 + 40);
          released++;
        }
      }
      ex.carryingIds = [];
      if (released > 0) events?.onDump?.(released);
    }
  } else if (input.scoopHeld) {
    // Capture nearby props into the bucket
    const hasHeavy = world.props.some(
      (p) => p.captured && (p.kind === 'pipe' || p.kind === 'truss'),
    );
    const maxCarry = hasHeavy ? 1 : 3;
    if (ex.carryingIds.length < maxCarry) {
      for (const prop of world.props) {
        if (prop.captured || prop.scored || prop.placedSlotId !== null) continue;
        const isHeavy = prop.kind === 'pipe' || prop.kind === 'truss';
        if (isHeavy && ex.carryingIds.length > 0) continue;

        const dScoop = Math.hypot(
          prop.x - ex.joints.scoopCenter.x,
          prop.y - ex.joints.scoopCenter.y,
        );
        const dTip = Math.hypot(
          prop.x - ex.joints.bucketTip.x,
          prop.y - ex.joints.bucketTip.y,
        );
        const reach = EXCAVATOR_METRICS.scoopRadius + prop.radius + 12;
        if (Math.min(dScoop, dTip) <= reach) {
          prop.captured = true;
          prop.vx = 0;
          prop.vy = 0;
          ex.carryingIds.push(prop.id);
          events?.onScoop?.(prop.kind);
          if (isHeavy || ex.carryingIds.length >= maxCarry) break;
        }
      }
    }
  }

  // 6. Structure Block Demolition (Stage 3)
  if (world.blocks.length > 0) {
    const tip = ex.joints.bucketTip;
    const sc = ex.joints.scoopCenter;
    const slamBoost = ex.slamActiveTimer > 0 ? 1.0 : 0;
    const impactPower =
      slamBoost > 0 ? 110 : tipSpeed > 140 ? (tipSpeed - 110) * 0.26 : 0;

    for (const blk of world.blocks) {
      if (blk.demolished) continue;
      blk.hitFlash = Math.max(0, blk.hitFlash - dt);

      // Gravity settling if lower block was destroyed
      const groundAtBlk = sampleTerrainY(world.terrain, blk.x);
      let supportY = groundAtBlk - blk.height * 0.5;
      for (const other of world.blocks) {
        if (other.id === blk.id || other.demolished) continue;
        if (
          Math.abs(other.x - blk.x) < (other.width + blk.width) * 0.42 &&
          other.y > blk.y
        ) {
          supportY = Math.min(supportY, other.y - other.height * 0.5 - blk.height * 0.5);
        }
      }
      if (blk.y < supportY - 1) {
        blk.vy += GRAVITY * dt;
        blk.y += blk.vy * dt;
        if (blk.y >= supportY) {
          if (blk.vy > 240) {
            blk.hp -= blk.vy * 0.08;
            blk.hitFlash = 0.1;
          }
          blk.y = supportY;
          blk.vy = 0;
        }
      }

      // Check bucket hit
      const pad = slamBoost > 0 ? 34 : 18;
      const hitTip =
        Math.abs(tip.x - blk.x) < blk.width * 0.5 + pad &&
        Math.abs(tip.y - blk.y) < blk.height * 0.5 + pad;
      const hitScoop =
        Math.abs(sc.x - blk.x) < blk.width * 0.5 + pad &&
        Math.abs(sc.y - blk.y) < blk.height * 0.5 + pad;

      if ((hitTip || hitScoop) && impactPower > 16 && blk.hitFlash <= 0) {
        blk.hp -= impactPower;
        blk.hitFlash = 0.16;
        world.trauma = Math.min(1, world.trauma + (slamBoost > 0 ? 0.34 : 0.14));
        if (slamBoost > 0) world.hitstopTimer = 0.04;

        for (let k = 0; k < 8; k++) {
          spawnParticle(world, {
            x: blk.x + (Math.random() - 0.5) * blk.width * 0.6,
            y: blk.y + (Math.random() - 0.5) * blk.height * 0.6,
            vx: (Math.random() - 0.5) * 260,
            vy: -90 - Math.random() * 190,
            size: 4 + Math.random() * 5,
            color: k % 3 === 0 ? '#F5B800' : '#A8A29E',
            maxLife: 0.55 + Math.random() * 0.3,
            gravity: 650,
            kind: k % 3 === 0 ? 'spark' : 'debris',
          });
        }
        events?.onSmash?.(blk.hp <= 0);
      }

      if (blk.hp <= 0 && !blk.demolished) {
        blk.demolished = true;
        world.blocksDemolished += 1;
        world.score += 180;
        world.hitstopTimer = 0.045;
        world.trauma = Math.min(1, world.trauma + 0.36);
        spawnCallout(world, blk.x, blk.y - 20, 'DEMOLISHED +180', '#F5B800', 1.05);

        // Spawn scoopable salvage/rubble from destroyed block
        const rubble = makeProp(
          world.nextEntityId++,
          blk.kind === 'girder' ? 'scrap' : 'rubble',
          blk.x + (Math.random() - 0.5) * 18,
          blk.y,
          1.7,
        );
        rubble.vx = (Math.random() - 0.5) * 160;
        rubble.vy = -140 - Math.random() * 80;
        world.props.push(rubble);

        for (let k = 0; k < 16; k++) {
          spawnParticle(world, {
            x: blk.x + (Math.random() - 0.5) * blk.width,
            y: blk.y + (Math.random() - 0.5) * blk.height,
            vx: (Math.random() - 0.5) * 320,
            vy: -120 - Math.random() * 240,
            size: 5 + Math.random() * 6,
            color: k % 2 === 0 ? '#78716C' : '#D6D3D1',
            maxLife: 0.7 + Math.random() * 0.4,
            gravity: 700,
            kind: 'debris',
          });
        }
      }
    }
  }

  // 7. Rolling Boulder Hazards (Stages 4 & 5)
  if (world.stage.hazardIntervalSec > 0) {
    world.hazardSpawnTimer -= dt;
    if (world.hazardSpawnTimer <= 0) {
      world.hazardSpawnTimer = world.stage.hazardIntervalSec;
      const haz: RollingHazard = {
        id: world.nextEntityId++,
        x: WORLD_WIDTH - 45,
        y: sampleTerrainY(world.terrain, WORLD_WIDTH - 45) - 28,
        vx: -240,
        vy: 0,
        radius: 26,
        angle: 0,
        active: true,
        telegraphTimer: 1.7,
        spawnX: WORLD_WIDTH - 45,
        spawnY: sampleTerrainY(world.terrain, WORLD_WIDTH - 45) - 28,
        dir: -1,
      };
      world.hazards.push(haz);
      world.warningBanner = 'ROCKFALL INCOMING FROM EAST RIDGE! Smash [F] or dodge.';
      world.warningTimer = 2.6;
      events?.onWarning?.();
    }

    for (const h of world.hazards) {
      if (!h.active) continue;
      if (h.telegraphTimer > 0) {
        h.telegraphTimer -= dt;
        continue;
      }
      h.x += h.vx * dt;
      const gy = sampleTerrainY(world.terrain, h.x) - h.radius;
      if (h.y < gy) {
        h.vy += GRAVITY * dt;
        h.y += h.vy * dt;
        if (h.y >= gy) {
          h.y = gy;
          h.vy = -Math.abs(h.vy) * 0.3;
        }
      } else {
        h.y = gy;
        h.vy = 0;
      }
      h.angle += (h.vx * dt) / h.radius;

      // Player can shatter rolling boulder with bucket slam or high-speed bucket swat!
      const dBucket = Math.hypot(
        h.x - ex.joints.bucketTip.x,
        h.y - ex.joints.bucketTip.y,
      );
      if (dBucket < h.radius + 36 && (ex.slamActiveTimer > 0 || tipSpeed > 180)) {
        h.active = false;
        world.score += 250;
        world.hitstopTimer = 0.05;
        world.trauma = Math.min(1, world.trauma + 0.4);
        events?.onSmash?.(true);
        spawnCallout(world, h.x, h.y - 30, 'ROCK SHATTERED +250', '#34D399', 1.15);
        for (let k = 0; k < 18; k++) {
          spawnParticle(world, {
            x: h.x,
            y: h.y,
            vx: (Math.random() - 0.5) * 340,
            vy: -150 - Math.random() * 210,
            size: 5 + Math.random() * 5,
            color: k % 2 === 0 ? '#64748B' : '#CBD5E1',
            maxLife: 0.75,
            gravity: 680,
            kind: 'debris',
          });
        }
        continue;
      }

      // Check collision with excavator cab
      if (Math.abs(h.x - ex.x) < 70 && Math.abs(h.y - (ex.y - 42)) < 56) {
        h.active = false;
        applyDamage(world, 1, 'Struck by falling ridge boulder! Smash [F] or reverse.', events);
        continue;
      }

      if (h.x < 60) {
        h.active = false;
      }
    }
    world.hazards = world.hazards.filter((h) => h.active);
  }

  // 8. Prop Physics + Drop Zone Scoring
  for (const dz of world.dropZones) {
    // Spring bounce physics for dump truck bed / hopper
    const springK = 140;
    const damping = 12;
    dz.bounceVel += (-springK * dz.bounceOffset - damping * dz.bounceVel) * dt;
    dz.bounceOffset += dz.bounceVel * dt;
  }

  let carrySlot = 0;
  for (const prop of world.props) {
    if (prop.scored) continue;

    if (prop.captured) {
      const offsetAngle = (carrySlot - 0.5) * 0.55;
      const offsetDist = prop.kind === 'pipe' || prop.kind === 'truss' ? 4 : 11;
      prop.x = ex.joints.scoopCenter.x + Math.cos(offsetAngle) * offsetDist * carrySlot;
      prop.y = ex.joints.scoopCenter.y + Math.sin(offsetAngle) * 6;
      prop.angle = lerp(prop.angle, ex.joints.bucketWorldAngle * 0.25, Math.min(1, dt * 10));
      prop.vx = 0;
      prop.vy = 0;
      carrySlot++;
      continue;
    }

    if (prop.placedSlotId !== null) continue;

    // Free physics
    prop.vy += GRAVITY * dt;
    prop.x += prop.vx * dt;
    prop.y += prop.vy * dt;
    prop.angle += prop.vAngle * dt;

    // World horizontal bounds
    if (prop.x < 45) {
      prop.x = 45;
      prop.vx = Math.abs(prop.vx) * 0.4;
    } else if (prop.x > WORLD_WIDTH - 45) {
      prop.x = WORLD_WIDTH - 45;
      prop.vx = -Math.abs(prop.vx) * 0.4;
    }

    // Terrain collision
    const floorY = sampleTerrainY(world.terrain, prop.x) - prop.radius * 0.88;
    if (prop.y >= floorY) {
      prop.y = floorY;
      if (Math.abs(prop.vy) > 95) {
        prop.vy = -prop.vy * 0.22;
      } else {
        prop.vy = 0;
      }
      prop.vx *= Math.pow(0.06, dt);
      prop.vAngle *= Math.pow(0.04, dt);
      if (Math.abs(prop.vx) < 6) prop.vx = 0;
    }

    // Check Drop Zones
    for (const dz of world.dropZones) {
      if (!dz.acceptedKinds.includes(prop.kind)) continue;
      const inX = Math.abs(prop.x - dz.x) <= dz.width * 0.52;
      const inY = Math.abs(prop.y - dz.y) <= dz.height * 0.6 + 18;
      if (!inX || !inY) continue;

      if (dz.kind === 'pipe_cradle' || dz.kind === 'truss_slot') {
        if (dz.filledCount >= dz.requiredCount) continue;
        // For pipe cradles in Stage 2, require trench dug near cradle
        if (dz.kind === 'pipe_cradle') {
          const groundAtCradle = sampleTerrainY(world.terrain, dz.x);
          if (groundAtCradle < dz.y - 26) {
            world.warningBanner = 'Excavate the trench deeper before setting the culvert pipe!';
            world.warningTimer = 2.0;
            continue;
          }
        }
        prop.placedSlotId = dz.id;
        prop.x = dz.x;
        prop.y = dz.y;
        prop.angle = 0;
        prop.vx = 0;
        prop.vy = 0;
        dz.filledCount += 1;
        dz.bounceVel = 68;
        world.placementsCompleted += 1;
        world.score += 350;
        world.trauma = Math.min(1, world.trauma + 0.16);
        events?.onScore?.(350, dz.label);
        spawnCallout(world, dz.x, dz.y - 42, `${dz.label} SEATED +350`, '#34D399', 1.15);
        for (let k = 0; k < 14; k++) {
          spawnParticle(world, {
            x: dz.x + (Math.random() - 0.5) * dz.width * 0.7,
            y: dz.y,
            vx: (Math.random() - 0.5) * 180,
            vy: -80 - Math.random() * 140,
            size: 4 + Math.random() * 3,
            color: k % 2 === 0 ? '#34D399' : '#F5B800',
            maxLife: 0.65,
            gravity: 340,
            kind: 'spark',
          });
        }
      } else {
        // Bulk load drop zone (dump truck, scrap crusher, debris chute, mixer hopper)
        prop.scored = true;
        world.tonnageDelivered = Number((world.tonnageDelivered + prop.tonnage).toFixed(2));
        dz.filledCount = world.tonnageDelivered;
        dz.bounceVel = 95;
        world.combo = world.comboTimer > 0 ? world.combo + 1 : 1;
        world.comboTimer = 4.2;
        const pts = Math.round(prop.tonnage * 85 * (1 + (world.combo - 1) * 0.2));
        world.score += pts;
        events?.onScore?.(pts, `+${prop.tonnage.toFixed(1)}T`);
        const comboSuffix = world.combo >= 2 ? ` ×${world.combo}` : '';
        spawnCallout(
          world,
          dz.x + (Math.random() - 0.5) * 50,
          dz.y - 46,
          `+${prop.tonnage.toFixed(1)}T  +${pts}${comboSuffix}`,
          '#F5B800',
          world.combo >= 2 ? 1.15 : 1.0,
        );
        for (let k = 0; k < 10; k++) {
          spawnParticle(world, {
            x: dz.x + (Math.random() - 0.5) * dz.width * 0.65,
            y: dz.y - 10,
            vx: (Math.random() - 0.5) * 140,
            vy: -70 - Math.random() * 110,
            size: 4 + Math.random() * 4,
            color: prop.color,
            maxLife: 0.55,
            gravity: 480,
            kind: 'dust',
          });
        }
      }
      break;
    }
  }

  // Keep prop array tidy
  if (world.props.length > 65) {
    world.props = world.props.filter((p) => !p.scored);
  }

  // 9. Trapped Vehicle Rescue Checks (Stage 4)
  for (const tv of world.trappedVehicles) {
    if (tv.rescued) {
      tv.celebrationTimer = Math.max(0, tv.celebrationTimer - dt);
      continue;
    }
    const blockingCount = world.props.filter(
      (p) =>
        !p.scored &&
        !p.captured &&
        (p.kind === 'boulder' || p.kind === 'rubble') &&
        Math.hypot(p.x - tv.x, p.y - tv.y) < tv.blockingRadius,
    ).length;

    if (blockingCount === 0) {
      tv.rescued = true;
      tv.celebrationTimer = 3.0;
      world.rescuesCompleted += 1;
      world.score += 400;
      events?.onRescue?.();
      spawnCallout(world, tv.x, tv.y - 68, 'TRUCK CLEARED +400', '#34D399', 1.2);
      for (let k = 0; k < 18; k++) {
        spawnParticle(world, {
          x: tv.x + (Math.random() - 0.5) * 60,
          y: tv.y - 40,
          vx: (Math.random() - 0.5) * 210,
          vy: -130 - Math.random() * 160,
          size: 5 + Math.random() * 4,
          color: k % 2 === 0 ? '#34D399' : '#F5B800',
          maxLife: 0.85,
          gravity: 340,
          kind: 'confetti',
        });
      }
    }
  }

  // 10. Camera Follow (smooth gentle pan around excavator)
  const targetCamX = clamp(ex.x + ex.facing * 55, 580, WORLD_WIDTH - 580);
  world.cameraX = lerp(world.cameraX, targetCamX, Math.min(1, dt * 4.5));

  // 11. Victory Check
  if (checkStageComplete(world)) {
    const timeBonus = Math.round(world.timeRemaining * 15);
    const integrityBonus = ex.integrity * 100;
    world.score += timeBonus + integrityBonus;
    world.phase = 'victory';
    events?.onVictory?.();
  }
}

export function buildHudSnapshot(world: WorldState): HudSnapshot {
  const s = world.stage;
  let objectiveLabel = 'LOAD';
  let objectiveCurrent = Math.round(world.tonnageDelivered);
  let objectiveTarget = s.targetTonnage;
  let secondaryLabel: string | null = null;
  let secondaryCurrent = 0;
  let secondaryTarget = 0;
  let progressRatio = 0;

  switch (s.objectiveKind) {
    case 'load_tonnage':
      objectiveLabel = 'TRUCK LOAD';
      objectiveCurrent = Math.min(s.targetTonnage, Math.round(world.tonnageDelivered * 10) / 10);
      objectiveTarget = s.targetTonnage;
      progressRatio = clamp(world.tonnageDelivered / Math.max(1, s.targetTonnage), 0, 1);
      break;
    case 'trench_and_pipes':
      objectiveLabel = 'PIPES SEATED';
      objectiveCurrent = world.placementsCompleted;
      objectiveTarget = s.targetPlacements;
      secondaryLabel = 'TRENCH DUG';
      secondaryCurrent = Math.round((world.trenchZone?.progress ?? 0) * 100);
      secondaryTarget = 100;
      progressRatio = clamp(
        (world.placementsCompleted / Math.max(1, s.targetPlacements)) * 0.65 +
          (world.trenchZone?.progress ?? 0) * 0.35,
        0,
        1,
      );
      break;
    case 'demolish_and_clear':
      objectiveLabel = 'BLOCKS SMASHED';
      objectiveCurrent = world.blocksDemolished;
      objectiveTarget = s.targetDemolish;
      secondaryLabel = 'SCRAP HAULED';
      secondaryCurrent = Math.min(s.targetTonnage, Math.round(world.tonnageDelivered * 10) / 10);
      secondaryTarget = s.targetTonnage;
      progressRatio = clamp(
        (world.blocksDemolished / Math.max(1, s.targetDemolish)) * 0.5 +
          (world.tonnageDelivered / Math.max(1, s.targetTonnage)) * 0.5,
        0,
        1,
      );
      break;
    case 'clear_landslide':
      objectiveLabel = 'TRUCKS CLEARED';
      objectiveCurrent = world.rescuesCompleted;
      objectiveTarget = s.targetRescues;
      secondaryLabel = 'DEBRIS DUMPED';
      secondaryCurrent = Math.min(s.targetTonnage, Math.round(world.tonnageDelivered * 10) / 10);
      secondaryTarget = s.targetTonnage;
      progressRatio = clamp(
        (world.rescuesCompleted / Math.max(1, s.targetRescues)) * 0.5 +
          (world.tonnageDelivered / Math.max(1, s.targetTonnage)) * 0.5,
        0,
        1,
      );
      break;
    case 'mega_dam':
      objectiveLabel = 'TRUSSES SEATED';
      objectiveCurrent = world.placementsCompleted;
      objectiveTarget = s.targetPlacements;
      secondaryLabel = 'AGGREGATE';
      secondaryCurrent = Math.min(s.targetTonnage, Math.round(world.tonnageDelivered * 10) / 10);
      secondaryTarget = s.targetTonnage;
      progressRatio = clamp(
        (world.placementsCompleted / Math.max(1, s.targetPlacements)) * 0.45 +
          (world.tonnageDelivered / Math.max(1, s.targetTonnage)) * 0.55,
        0,
        1,
      );
      break;
  }

  return {
    phase: world.phase,
    stageIndex: world.stageIndex,
    stageCode: s.code,
    stageTitle: s.title,
    location: s.location,
    objectiveLabel,
    objectiveCurrent,
    objectiveTarget,
    secondaryLabel,
    secondaryCurrent,
    secondaryTarget,
    progressRatio,
    timeRemaining: Math.ceil(world.timeRemaining),
    score: Math.round(world.score),
    combo: world.combo,
    integrity: world.excavator.integrity,
    maxIntegrity: world.excavator.maxIntegrity,
    bucketLoadRatio: clamp(
      world.excavator.bucketDirtMass / world.excavator.bucketMaxDirt +
        world.excavator.carryingIds.length * 0.34,
      0,
      1,
    ),
    carryingCount: world.excavator.carryingIds.length,
    slamReady: world.excavator.slamCooldown <= 0,
    warningBanner: world.warningBanner,
  };
}

export function buildEndRunSnapshot(
  world: WorldState,
  bestScoreBefore: number,
): EndRunSnapshot {
  const outcome = world.phase === 'victory' ? 'victory' : 'defeat';
  const stars =
    outcome === 'victory'
      ? calculateStarRating({
          timeRemaining: world.timeRemaining,
          timeLimit: world.stage.timeLimitSec,
          integrity: world.excavator.integrity,
          maxIntegrity: world.excavator.maxIntegrity,
        })
      : 0;
  const hud = buildHudSnapshot(world);
  const summary =
    hud.secondaryLabel != null
      ? `${hud.objectiveCurrent}/${hud.objectiveTarget} ${hud.objectiveLabel} · ${hud.secondaryCurrent}/${hud.secondaryTarget} ${hud.secondaryLabel}`
      : `${hud.objectiveCurrent}/${hud.objectiveTarget} T ${hud.objectiveLabel}`;

  return {
    outcome,
    stageIndex: world.stageIndex,
    stageTitle: world.stage.title,
    score: Math.round(world.score),
    bestScore: Math.max(bestScoreBefore, Math.round(world.score)),
    stars,
    clearTimeSec: Math.round(world.timeElapsed),
    integrityRemaining: world.excavator.integrity,
    maxIntegrity: world.excavator.maxIntegrity,
    objectiveSummary: summary,
    defeatReason: world.pendingDefeatReason,
    hasNextStage: world.stageIndex < STAGES.length - 1,
  };
}
