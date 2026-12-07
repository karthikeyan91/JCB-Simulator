export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type StageTheme = 'quarry' | 'urban' | 'wrecking' | 'mountain' | 'nightdam';

export type ObjectiveKind =
  | 'load_tonnage'
  | 'trench_and_pipes'
  | 'demolish_and_clear'
  | 'clear_landslide'
  | 'mega_dam';

export interface Vec2 {
  x: number;
  y: number;
}

export interface ArmJoints {
  pivot: Vec2;
  elbow: Vec2;
  wrist: Vec2;
  bucketTip: Vec2;
  bucketBack: Vec2;
  scoopCenter: Vec2;
  boomAngle: number;
  stickAngle: number;
  bucketWorldAngle: number;
}

export interface ExcavatorState {
  x: number;
  y: number;
  vx: number;
  pitch: number;
  facing: 1 | -1;
  slewVisual: number; // cos(turretYaw), smoothly eases between -1 and 1
  turretYaw: number; // continuous 360-degree turret yaw in radians (0 = +X east, PI = -X west)
  turretTurnRate: number; // current angular turn velocity (rad/s) for joystick/audio feedback
  trackOffset: number;
  boomAngle: number; // local angle in facing space (rad)
  stickAngle: number; // local relative angle (rad)
  bucketCurl: number; // 0 = wide open dump, 0.55 = carry neutral, 1.0 = tight scoop
  targetWorld: Vec2;
  manualArmActive: boolean;
  slamCooldown: number;
  slamActiveTimer: number;
  integrity: number;
  maxIntegrity: number;
  hitFlashTimer: number;
  exhaustTimer: number;
  beaconAngle: number;
  carryingIds: number[];
  bucketDirtMass: number; // loose excavated soil held in bucket (tons)
  bucketMaxDirt: number;
  joints: ArmJoints;
}

export type PropKind = 'dirt_clod' | 'boulder' | 'pipe' | 'truss' | 'scrap' | 'rubble';

export interface WorldProp {
  id: number;
  kind: PropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  width: number;
  height: number;
  angle: number;
  vAngle: number;
  mass: number;
  tonnage: number;
  color: string;
  accentColor: string;
  captured: boolean;
  scored: boolean;
  placedSlotId: number | null;
  hp?: number;
  maxHp?: number;
  hitFlash?: number;
}

export interface StructureBlock {
  id: number;
  towerId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  angle: number;
  vAngle: number;
  hp: number;
  maxHp: number;
  demolished: boolean;
  hitFlash: number;
  kind: 'concrete' | 'girder' | 'cap';
}

export interface UtilityPipeHazard {
  id: number;
  x: number;
  y: number;
  width: number;
  radius: number;
  ruptured: boolean;
  geyserTimer: number;
  cooldown: number;
}

export interface RollingHazard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  active: boolean;
  telegraphTimer: number;
  spawnX: number;
  spawnY: number;
  dir: 1 | -1;
}

export interface DropZone {
  id: number;
  kind: 'dump_truck' | 'pipe_cradle' | 'salvage_bin' | 'clear_pit' | 'truss_slot' | 'mixer_hopper';
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  acceptedKinds: PropKind[];
  filledCount: number;
  requiredCount: number;
  bounceOffset: number;
  bounceVel: number;
}

export interface TrenchZone {
  xStart: number;
  xEnd: number;
  targetDepthY: number;
  progress: number; // 0..1
}

export interface TrappedVehicle {
  id: number;
  x: number;
  y: number;
  rescued: boolean;
  celebrationTimer: number;
  blockingRadius: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'dust' | 'dirt' | 'spark' | 'smoke' | 'water' | 'debris' | 'confetti';
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface StageConfig {
  id: number;
  code: string;
  title: string;
  location: string;
  briefing: string;
  theme: StageTheme;
  objectiveKind: ObjectiveKind;
  timeLimitSec: number;
  targetTonnage: number;
  targetPlacements: number;
  targetDemolish: number;
  targetRescues: number;
  excavatorStartX: number;
  terrainDiggableMinX: number;
  terrainDiggableMaxX: number;
  maxDigDepth: number;
  hazardIntervalSec: number;
  terrainControlPoints: Array<{ x: number; y: number }>;
  dropZones: Array<Omit<DropZone, 'filledCount' | 'bounceOffset' | 'bounceVel'>>;
  trenchZone?: Omit<TrenchZone, 'progress'>;
  utilityPipes?: Array<Omit<UtilityPipeHazard, 'ruptured' | 'geyserTimer' | 'cooldown'>>;
  trappedVehicles?: Array<Omit<TrappedVehicle, 'rescued' | 'celebrationTimer'>>;
  initialTowers?: Array<{ x: number; levels: number; width: number }>;
  initialProps: Array<{
    kind: PropKind;
    x: number;
    yOffset?: number;
    tonnage?: number;
  }>;
}

export interface InputState {
  left: boolean;
  right: boolean;
  armUp: boolean;
  armDown: boolean;
  armIn: boolean;
  armOut: boolean;
  scoopHeld: boolean;
  dumpHeld: boolean;
  slamJustPressed: boolean;
  mouseWorldX: number;
  mouseWorldY: number;
  mouseActive: boolean;
  // First-Person continuous 360-degree cab turning & driving controls
  firstPersonMode?: boolean;
  turnInput?: number; // -1..+1 (-1 = turn left / CCW, +1 = turn right / CW)
  fpDriveForward?: number; // -1..+1 (+1 = forward out windshield, -1 = reverse)
  fpAimY?: number; // target world Y controlled by vertical mouse in 1st person
  fpReach?: number; // forward reach distance (110..312) in 1st person
}

export interface HudSnapshot {
  phase: GamePhase;
  stageIndex: number;
  stageCode: string;
  stageTitle: string;
  location: string;
  objectiveLabel: string;
  objectiveCurrent: number;
  objectiveTarget: number;
  secondaryLabel: string | null;
  secondaryCurrent: number;
  secondaryTarget: number;
  progressRatio: number;
  timeRemaining: number;
  score: number;
  combo: number;
  integrity: number;
  maxIntegrity: number;
  bucketLoadRatio: number;
  carryingCount: number;
  slamReady: boolean;
  warningBanner: string | null;
}

export interface EndRunSnapshot {
  outcome: 'victory' | 'defeat';
  stageIndex: number;
  stageTitle: string;
  score: number;
  bestScore: number;
  stars: number;
  clearTimeSec: number;
  integrityRemaining: number;
  maxIntegrity: number;
  objectiveSummary: string;
  defeatReason: string | null;
  hasNextStage: boolean;
}

export interface WorldState {
  stage: StageConfig;
  stageIndex: number;
  phase: GamePhase;
  timeElapsed: number;
  timeRemaining: number;
  score: number;
  combo: number;
  comboTimer: number;
  tonnageDelivered: number;
  placementsCompleted: number;
  blocksDemolished: number;
  blocksTotal: number;
  rescuesCompleted: number;
  terrain: Float32Array;
  baseTerrain: Float32Array;
  terrainCols: number;
  excavator: ExcavatorState;
  props: WorldProp[];
  blocks: StructureBlock[];
  utilityPipes: UtilityPipeHazard[];
  hazards: RollingHazard[];
  dropZones: DropZone[];
  trenchZone: TrenchZone | null;
  trappedVehicles: TrappedVehicle[];
  particles: Particle[];
  particleCursor: number;
  callouts: FloatingCallout[];
  calloutCursor: number;
  hitstopTimer: number;
  trauma: number;
  hazardSpawnTimer: number;
  warningBanner: string | null;
  warningTimer: number;
  defeatDelayTimer: number;
  pendingDefeatReason: string | null;
  nextEntityId: number;
  cameraX: number;
  cameraY: number;
  ambientClock: number;
}
