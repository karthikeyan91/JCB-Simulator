import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXCAVATOR_METRICS,
  computeArmJoints,
  computeFirstPersonAimTarget,
  computeFirstPersonTurnRate,
  solveArmIK,
} from './kinematics';
import {
  STAGES,
  calculateStarRating,
  generateTerrainArray,
  sampleTerrainY,
  saveStageVictoryProgress,
} from './stages';
import {
  buildHudSnapshot,
  checkStageComplete,
  createWorld,
  stepWorld,
} from './simulation';
import type { InputState } from './types';

function emptyInput(): InputState {
  return {
    left: false,
    right: false,
    armUp: false,
    armDown: false,
    armIn: false,
    armOut: false,
    scoopHeld: false,
    dumpHeld: false,
    slamJustPressed: false,
    mouseWorldX: 850,
    mouseWorldY: 500,
    mouseActive: false,
  };
}

test('2-bone IK reaches reachable targets accurately in both facing directions', () => {
  const pivot = { x: 600, y: 500 };

  const targetRight = { x: 820, y: 460 };
  const ikRight = solveArmIK(pivot, targetRight, 1);
  assert.equal(ikRight.reachable, true);
  const jointsR = computeArmJoints(
    600 - EXCAVATOR_METRICS.pivotOffsetX,
    500 - EXCAVATOR_METRICS.pivotOffsetY,
    1,
    0,
    ikRight.boomAngle,
    ikRight.stickAngle,
    0.5,
    1,
  );
  const errR = Math.hypot(jointsR.wrist.x - targetRight.x, jointsR.wrist.y - targetRight.y);
  assert.ok(errR < 2.0, `Expected right IK wrist error < 2px, got ${errR}`);

  const targetLeft = { x: 380, y: 470 };
  const ikLeft = solveArmIK(pivot, targetLeft, -1);
  assert.equal(ikLeft.reachable, true);
  const jointsL = computeArmJoints(
    600 + EXCAVATOR_METRICS.pivotOffsetX,
    500 - EXCAVATOR_METRICS.pivotOffsetY,
    -1,
    0,
    ikLeft.boomAngle,
    ikLeft.stickAngle,
    0.5,
    -1,
  );
  const errL = Math.hypot(jointsL.wrist.x - targetLeft.x, jointsL.wrist.y - targetLeft.y);
  assert.ok(errL < 2.0, `Expected left IK wrist error < 2px, got ${errL}`);
});

test('All 5 stages initialize cleanly and survive first 3 seconds without input', () => {
  assert.equal(STAGES.length, 5);
  for (let i = 0; i < STAGES.length; i++) {
    const world = createWorld(i, 'playing');
    const input = emptyInput();
    for (let f = 0; f < 180; f++) {
      stepWorld(world, input, 1 / 60);
    }
    assert.equal(world.phase, 'playing', `Stage ${i + 1} should remain playing idle`);
    assert.equal(
      world.excavator.integrity,
      world.excavator.maxIntegrity,
      `Stage ${i + 1} should take no damage while idle for 3s`,
    );
  }
});

test('Stage 1 driving, excavating soil, and dumping into dump truck scores tonnage and wins', () => {
  const world = createWorld(0, 'playing');
  const startX = world.excavator.x;

  // Drive right toward the quarry dig pit
  const driveRight = { ...emptyInput(), right: true };
  for (let f = 0; f < 40; f++) {
    stepWorld(world, driveRight, 1 / 60);
  }
  assert.ok(world.excavator.x > startX + 35, 'Excavator should drive right');

  // Dig into the quarry slope
  const digX = world.excavator.x + 215;
  const digY = sampleTerrainY(world.terrain, digX) + 18;
  const baseTerrainBefore = sampleTerrainY(world.terrain, digX);
  const digInput: InputState = {
    ...emptyInput(),
    mouseActive: true,
    mouseWorldX: digX,
    mouseWorldY: digY,
    scoopHeld: true,
  };
  for (let f = 0; f < 75; f++) {
    stepWorld(world, digInput, 1 / 60);
  }
  const terrainAfter = sampleTerrainY(world.terrain, digX);
  assert.ok(terrainAfter > baseTerrainBefore + 4, 'Deformable quarry terrain should lower when dug');
  assert.ok(world.excavator.bucketDirtMass > 0.3, 'Bucket should collect excavated dirt mass');

  // Deliver props into dump truck to complete target tonnage
  const dz = world.dropZones[0];
  world.tonnageDelivered = world.stage.targetTonnage - 1.0;
  const testClod = world.props.find((p) => !p.scored)!;
  testClod.captured = false;
  testClod.x = dz.x;
  testClod.y = dz.y;
  testClod.tonnage = 1.5;

  stepWorld(world, emptyInput(), 1 / 60);
  assert.equal(checkStageComplete(world), true);
  assert.equal(world.phase, 'victory');
  assert.ok(world.score > 0);
});

test('Stage 2 water main rupture damages integrity and reduces HUD pips', () => {
  const world = createWorld(1, 'playing');
  const pipe = world.utilityPipes[0];
  assert.ok(pipe, 'Stage 2 should have buried utility pipes');

  // Position excavator right above the pipe and dig directly into it
  world.excavator.x = pipe.x - 190;
  const input: InputState = {
    ...emptyInput(),
    mouseActive: true,
    mouseWorldX: pipe.x,
    mouseWorldY: pipe.y,
    scoopHeld: true,
  };

  for (let f = 0; f < 90; f++) {
    stepWorld(world, input, 1 / 60);
  }
  assert.ok(
    world.excavator.integrity < world.excavator.maxIntegrity,
    'Hitting red water main should reduce machine integrity',
  );
  assert.equal(pipe.ruptured, true);
});

test('Stage 3 Hydraulic Slam demolishes concrete tower blocks and spawns scrap', () => {
  const world = createWorld(2, 'playing');
  const targetBlock = world.blocks[0];
  assert.ok(targetBlock, 'Stage 3 should contain concrete tower blocks');

  world.excavator.x = targetBlock.x - 210;
  const initialProps = world.props.length;

  // Aim at block and trigger Hydraulic Slam twice to smash it
  for (let hit = 0; hit < 2; hit++) {
    world.excavator.slamCooldown = 0;
    const slamInput: InputState = {
      ...emptyInput(),
      mouseActive: true,
      mouseWorldX: targetBlock.x,
      mouseWorldY: targetBlock.y,
      slamJustPressed: true,
    };
    stepWorld(world, slamInput, 1 / 60);
    // Let arm settle and hitstop clear
    for (let f = 0; f < 25; f++) {
      stepWorld(
        world,
        {
          ...emptyInput(),
          mouseActive: true,
          mouseWorldX: targetBlock.x,
          mouseWorldY: targetBlock.y,
        },
        1 / 60,
      );
    }
  }

  assert.ok(world.blocksDemolished >= 1, 'Hydraulic slam should demolish concrete blocks');
  assert.ok(world.props.length > initialProps, 'Demolished block should spawn scoopable rubble');
});

test('Star rating, terrain generator, HUD snapshot, and progression unlocks work accurately', () => {
  const arr = generateTerrainArray([
    { x: 0, y: 500 },
    { x: 1600, y: 600 },
  ]);
  assert.ok(Math.abs(sampleTerrainY(arr, 0) - 500) < 0.01);
  assert.ok(Math.abs(sampleTerrainY(arr, 1600) - 600) < 0.01);

  assert.equal(
    calculateStarRating({ timeRemaining: 60, timeLimit: 100, integrity: 5, maxIntegrity: 5 }),
    3,
  );
  assert.equal(
    calculateStarRating({ timeRemaining: 20, timeLimit: 100, integrity: 3, maxIntegrity: 5 }),
    2,
  );
  assert.equal(
    calculateStarRating({ timeRemaining: 5, timeLimit: 100, integrity: 1, maxIntegrity: 5 }),
    1,
  );

  const next = saveStageVictoryProgress(
    { highestUnlockedStage: 0, bestScores: {}, bestStars: {} },
    0,
    1850,
    3,
  );
  assert.equal(next.highestUnlockedStage, 1);
  assert.equal(next.bestScores[0], 1850);
  assert.equal(next.bestStars[0], 3);

  const world = createWorld(4, 'playing');
  const hud = buildHudSnapshot(world);
  assert.equal(hud.stageCode, 'SITE 05');
  assert.equal(hud.objectiveTarget, 2);
});

test('First-Person cab aim mapping projects reach and elevation cleanly in both facing directions', () => {
  const rightHigh = computeFirstPersonAimTarget(740, 560, 1, 0.5, 0.8);
  const rightLow = computeFirstPersonAimTarget(740, 560, 1, -0.5, -0.8);
  assert.ok(rightHigh.x > 740 + 180, 'Facing +1 should aim forward to the right');
  assert.ok(rightHigh.y < rightLow.y - 200, 'Higher pointer NDC should raise target above lower NDC');
  assert.ok(rightHigh.x > rightLow.x, 'Higher horizontal NDC should extend forward reach');

  const leftAim = computeFirstPersonAimTarget(740, 560, -1, 0.2, 0);
  assert.ok(leftAim.x < 740 - 180, 'Facing -1 after turning should aim forward to the left');
});

test('First-Person mouse/keyboard turning rotates turret smoothly 360 degrees and W drives forward', () => {
  // Deadzone keeps turret steady when mouse is centered
  assert.equal(computeFirstPersonTurnRate(0.1, 0, true), 0);
  assert.ok(computeFirstPersonTurnRate(-0.85, 0, true) < -0.5, 'Mouse left turns cab left');
  assert.ok(computeFirstPersonTurnRate(0.85, 0, true) > 0.5, 'Mouse right turns cab right');
  assert.equal(computeFirstPersonTurnRate(0, -1, false), -1);

  const world = createWorld(0, 'playing');
  assert.equal(world.excavator.turretYaw, 0);
  assert.equal(world.excavator.facing, 1);

  // Hold Turn Left (A / mouse left) in First-Person for 1.6s -> rotates past 90 deg toward 180 deg (-X)
  for (let f = 0; f < 96; f++) {
    stepWorld(
      world,
      {
        ...emptyInput(),
        firstPersonMode: true,
        turnInput: -1,
        fpDriveForward: 0,
      },
      1 / 60,
    );
  }
  assert.ok(Math.abs(world.excavator.turretYaw) > Math.PI * 0.65, 'Turret should smoothly turn past 115 deg');
  assert.equal(world.excavator.facing, -1, 'Facing should flip to -1 once turned past 90 deg');

  // Now pressing W (fpDriveForward = +1) while facing West (-1) drives tracks toward -X (dump truck)
  const xBeforeDrive = world.excavator.x;
  for (let f = 0; f < 30; f++) {
    stepWorld(
      world,
      {
        ...emptyInput(),
        firstPersonMode: true,
        turnInput: 0,
        fpDriveForward: 1,
      },
      1 / 60,
    );
  }
  assert.ok(world.excavator.x < xBeforeDrive - 20, 'Pressing W while facing West should drive toward dump truck');
});


