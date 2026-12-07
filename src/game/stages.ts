import type { StageConfig } from './types';
import { WORLD_WIDTH } from './kinematics';

export const TERRAIN_COLS = 160;
export const TERRAIN_STEP = WORLD_WIDTH / TERRAIN_COLS;

export const STAGES: StageConfig[] = [
  {
    id: 1,
    code: 'SITE 01',
    title: 'Quarry Loadout',
    location: 'Redrock Limestone Basin',
    briefing: 'Excavate quarry earth & boulders from the pit and load 10 tons into the waiting JCB dump truck.',
    theme: 'quarry',
    objectiveKind: 'load_tonnage',
    timeLimitSec: 115,
    targetTonnage: 10,
    targetPlacements: 0,
    targetDemolish: 0,
    targetRescues: 0,
    excavatorStartX: 595,
    terrainDiggableMinX: 700,
    terrainDiggableMaxX: 1460,
    maxDigDepth: 145,
    hazardIntervalSec: 0,
    terrainControlPoints: [
      { x: 0, y: 580 },
      { x: 480, y: 580 },
      { x: 675, y: 580 },
      { x: 830, y: 540 },
      { x: 1030, y: 492 },
      { x: 1240, y: 472 },
      { x: 1450, y: 455 },
      { x: 1600, y: 440 },
    ],
    dropZones: [
      {
        id: 1,
        kind: 'dump_truck',
        label: 'DUMP TRUCK',
        x: 320,
        y: 470,
        width: 235,
        height: 92,
        acceptedKinds: ['dirt_clod', 'boulder', 'rubble'],
        requiredCount: 10,
      },
    ],
    initialProps: [
      { kind: 'boulder', x: 835, tonnage: 2.0 },
      { kind: 'boulder', x: 925, tonnage: 2.2 },
      { kind: 'boulder', x: 1045, tonnage: 2.5 },
      { kind: 'boulder', x: 1175, tonnage: 2.2 },
      { kind: 'boulder', x: 1305, tonnage: 2.4 },
      { kind: 'dirt_clod', x: 785, tonnage: 1.0 },
      { kind: 'dirt_clod', x: 880, tonnage: 1.0 },
      { kind: 'dirt_clod', x: 990, tonnage: 1.0 },
    ],
  },
  {
    id: 2,
    code: 'SITE 02',
    title: 'Pipeline Trench',
    location: 'Midtown Utility Corridor',
    briefing: 'Excavate the marked trench without rupturing the red water mains below, then set 2 concrete culverts into the cradles.',
    theme: 'urban',
    objectiveKind: 'trench_and_pipes',
    timeLimitSec: 130,
    targetTonnage: 0,
    targetPlacements: 2,
    targetDemolish: 0,
    targetRescues: 0,
    excavatorStartX: 540,
    terrainDiggableMinX: 670,
    terrainDiggableMaxX: 1220,
    maxDigDepth: 155,
    hazardIntervalSec: 0,
    terrainControlPoints: [
      { x: 0, y: 565 },
      { x: 640, y: 565 },
      { x: 760, y: 555 },
      { x: 1160, y: 555 },
      { x: 1290, y: 565 },
      { x: 1600, y: 565 },
    ],
    trenchZone: {
      xStart: 740,
      xEnd: 1140,
      targetDepthY: 632,
    },
    utilityPipes: [
      { id: 101, x: 845, y: 678, width: 115, radius: 18 },
      { id: 102, x: 1045, y: 678, width: 115, radius: 18 },
    ],
    dropZones: [
      {
        id: 21,
        kind: 'pipe_cradle',
        label: 'CRADLE A',
        x: 845,
        y: 625,
        width: 112,
        height: 46,
        acceptedKinds: ['pipe'],
        requiredCount: 1,
      },
      {
        id: 22,
        kind: 'pipe_cradle',
        label: 'CRADLE B',
        x: 1045,
        y: 625,
        width: 112,
        height: 46,
        acceptedKinds: ['pipe'],
        requiredCount: 1,
      },
    ],
    initialProps: [
      { kind: 'pipe', x: 250, tonnage: 2.5 },
      { kind: 'pipe', x: 370, tonnage: 2.5 },
      { kind: 'boulder', x: 860, tonnage: 1.5 },
      { kind: 'boulder', x: 1010, tonnage: 1.5 },
    ],
  },
  {
    id: 3,
    code: 'SITE 03',
    title: 'Wrecking Yard',
    location: 'Foundry District Sector 4',
    briefing: 'Smash down the 3 derelict concrete towers with your bucket or Hydraulic Slam [F] and haul 8 tons of scrap into the crusher bin.',
    theme: 'wrecking',
    objectiveKind: 'demolish_and_clear',
    timeLimitSec: 135,
    targetTonnage: 8,
    targetPlacements: 0,
    targetDemolish: 9,
    targetRescues: 0,
    excavatorStartX: 520,
    terrainDiggableMinX: 650,
    terrainDiggableMaxX: 1460,
    maxDigDepth: 70,
    hazardIntervalSec: 0,
    terrainControlPoints: [
      { x: 0, y: 590 },
      { x: 640, y: 590 },
      { x: 1600, y: 590 },
    ],
    dropZones: [
      {
        id: 31,
        kind: 'salvage_bin',
        label: 'SCRAP CRUSHER',
        x: 220,
        y: 492,
        width: 215,
        height: 98,
        acceptedKinds: ['scrap', 'rubble', 'boulder'],
        requiredCount: 8,
      },
    ],
    initialTowers: [
      { x: 820, levels: 3, width: 76 },
      { x: 1060, levels: 4, width: 80 },
      { x: 1310, levels: 3, width: 76 },
    ],
    initialProps: [
      { kind: 'scrap', x: 710, tonnage: 1.8 },
      { kind: 'scrap', x: 940, tonnage: 1.8 },
      { kind: 'scrap', x: 1185, tonnage: 1.8 },
    ],
  },
  {
    id: 4,
    code: 'SITE 04',
    title: 'Landslide Rescue',
    location: 'Kestrel Ridge Tunnel Pass',
    briefing: 'Clear heavy granite boulders blocking the 2 trapped supply trucks and dump 10 tons over the retaining pit—watch for falling ridge rocks!',
    theme: 'mountain',
    objectiveKind: 'clear_landslide',
    timeLimitSec: 140,
    targetTonnage: 10,
    targetPlacements: 0,
    targetDemolish: 0,
    targetRescues: 2,
    excavatorStartX: 560,
    terrainDiggableMinX: 680,
    terrainDiggableMaxX: 1420,
    maxDigDepth: 95,
    hazardIntervalSec: 8.5,
    terrainControlPoints: [
      { x: 0, y: 610 },
      { x: 280, y: 610 },
      { x: 350, y: 580 },
      { x: 700, y: 580 },
      { x: 940, y: 565 },
      { x: 1220, y: 550 },
      { x: 1430, y: 510 },
      { x: 1600, y: 420 },
    ],
    dropZones: [
      {
        id: 41,
        kind: 'clear_pit',
        label: 'DEBRIS CHUTE',
        x: 165,
        y: 525,
        width: 210,
        height: 88,
        acceptedKinds: ['boulder', 'dirt_clod', 'rubble'],
        requiredCount: 10,
      },
    ],
    trappedVehicles: [
      { id: 401, x: 920, y: 564, blockingRadius: 120 },
      { id: 402, x: 1245, y: 548, blockingRadius: 120 },
    ],
    initialProps: [
      { kind: 'boulder', x: 855, tonnage: 2.5 },
      { kind: 'boulder', x: 935, yOffset: -34, tonnage: 2.5 },
      { kind: 'boulder', x: 985, tonnage: 2.3 },
      { kind: 'boulder', x: 1185, tonnage: 2.5 },
      { kind: 'boulder', x: 1255, yOffset: -36, tonnage: 2.6 },
      { kind: 'boulder', x: 1315, tonnage: 2.4 },
      { kind: 'rubble', x: 790, tonnage: 1.6 },
      { kind: 'rubble', x: 1095, tonnage: 1.6 },
    ],
  },
  {
    id: 5,
    code: 'SITE 05',
    title: 'Mega Dam Nightshift',
    location: 'Canyon Hydroelectric Spillway',
    briefing: 'Final contract! Seat 2 steel rebar trusses into the foundation anchors and pour 12 tons of aggregate into the mixer hopper under floodlights.',
    theme: 'nightdam',
    objectiveKind: 'mega_dam',
    timeLimitSec: 155,
    targetTonnage: 12,
    targetPlacements: 2,
    targetDemolish: 0,
    targetRescues: 0,
    excavatorStartX: 600,
    terrainDiggableMinX: 760,
    terrainDiggableMaxX: 1470,
    maxDigDepth: 135,
    hazardIntervalSec: 10.5,
    terrainControlPoints: [
      { x: 0, y: 585 },
      { x: 720, y: 585 },
      { x: 900, y: 560 },
      { x: 1120, y: 525 },
      { x: 1350, y: 495 },
      { x: 1600, y: 450 },
    ],
    dropZones: [
      {
        id: 51,
        kind: 'mixer_hopper',
        label: 'MIXER HOPPER',
        x: 210,
        y: 472,
        width: 210,
        height: 110,
        acceptedKinds: ['dirt_clod', 'boulder', 'rubble'],
        requiredCount: 12,
      },
      {
        id: 52,
        kind: 'truss_slot',
        label: 'ANCHOR 1',
        x: 825,
        y: 558,
        width: 108,
        height: 52,
        acceptedKinds: ['truss'],
        requiredCount: 1,
      },
      {
        id: 53,
        kind: 'truss_slot',
        label: 'ANCHOR 2',
        x: 1020,
        y: 540,
        width: 108,
        height: 52,
        acceptedKinds: ['truss'],
        requiredCount: 1,
      },
    ],
    initialProps: [
      { kind: 'truss', x: 430, tonnage: 3.0 },
      { kind: 'truss', x: 520, tonnage: 3.0 },
      { kind: 'boulder', x: 950, tonnage: 2.4 },
      { kind: 'boulder', x: 1125, tonnage: 2.5 },
      { kind: 'boulder', x: 1220, tonnage: 2.5 },
      { kind: 'boulder', x: 1325, tonnage: 2.5 },
      { kind: 'boulder', x: 1410, tonnage: 2.6 },
      { kind: 'dirt_clod', x: 1170, tonnage: 1.4 },
      { kind: 'dirt_clod', x: 1280, tonnage: 1.4 },
    ],
  },
];

export function generateTerrainArray(
  controlPoints: Array<{ x: number; y: number }>,
  cols = TERRAIN_COLS,
): Float32Array {
  const arr = new Float32Array(cols + 1);
  for (let i = 0; i <= cols; i++) {
    const x = i * TERRAIN_STEP;
    let y = controlPoints[controlPoints.length - 1].y;
    for (let p = 0; p < controlPoints.length - 1; p++) {
      const a = controlPoints[p];
      const b = controlPoints[p + 1];
      if (x >= a.x && x <= b.x) {
        const t = b.x === a.x ? 0 : (x - a.x) / (b.x - a.x);
        // Smoothstep interpolation for natural earthen slopes
        const smooth = t * t * (3 - 2 * t);
        y = a.y + (b.y - a.y) * smooth;
        break;
      }
    }
    arr[i] = y;
  }
  return arr;
}

export function sampleTerrainY(terrain: Float32Array, x: number): number {
  const clampedX = Math.max(0, Math.min(WORLD_WIDTH, x));
  const fIdx = clampedX / TERRAIN_STEP;
  const i0 = Math.floor(fIdx);
  const i1 = Math.min(terrain.length - 1, i0 + 1);
  const frac = fIdx - i0;
  return terrain[i0] * (1 - frac) + terrain[i1] * frac;
}

export function sampleTerrainSlope(terrain: Float32Array, x: number): number {
  const yLeft = sampleTerrainY(terrain, x - 34);
  const yRight = sampleTerrainY(terrain, x + 34);
  return Math.atan2(yRight - yLeft, 68);
}

export function calculateStarRating(params: {
  timeRemaining: number;
  timeLimit: number;
  integrity: number;
  maxIntegrity: number;
}): number {
  const timeRatio = params.timeLimit > 0 ? params.timeRemaining / params.timeLimit : 0;
  const hpRatio = params.maxIntegrity > 0 ? params.integrity / params.maxIntegrity : 1;
  if (timeRatio >= 0.35 && hpRatio >= 0.8) return 3;
  if (timeRatio >= 0.16 && hpRatio >= 0.5) return 2;
  return 1;
}

export interface ProgressPersistence {
  highestUnlockedStage: number;
  bestScores: Record<number, number>;
  bestStars: Record<number, number>;
}

const STORAGE_KEY = 'jcb_iron_works_progress_v1';

export function loadProgress(): ProgressPersistence {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { highestUnlockedStage: 0, bestScores: {}, bestStars: {} };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { highestUnlockedStage: 0, bestScores: {}, bestStars: {} };
    const parsed = JSON.parse(raw) as Partial<ProgressPersistence>;
    return {
      highestUnlockedStage: Math.max(
        0,
        Math.min(STAGES.length - 1, Number(parsed.highestUnlockedStage ?? 0)),
      ),
      bestScores: parsed.bestScores ?? {},
      bestStars: parsed.bestStars ?? {},
    };
  } catch {
    return { highestUnlockedStage: 0, bestScores: {}, bestStars: {} };
  }
}

export function saveStageVictoryProgress(
  current: ProgressPersistence,
  stageIndex: number,
  score: number,
  stars: number,
): ProgressPersistence {
  const next: ProgressPersistence = {
    highestUnlockedStage: Math.min(
      STAGES.length - 1,
      Math.max(current.highestUnlockedStage, stageIndex + 1),
    ),
    bestScores: {
      ...current.bestScores,
      [stageIndex]: Math.max(current.bestScores[stageIndex] ?? 0, Math.round(score)),
    },
    bestStars: {
      ...current.bestStars,
      [stageIndex]: Math.max(current.bestStars[stageIndex] ?? 0, stars),
    },
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota failures
  }
  return next;
}
