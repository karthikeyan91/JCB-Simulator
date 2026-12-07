import * as THREE from 'three';
import type { DropZone, PropKind, StructureBlock } from '../types';
import type { ProceduralTextureSet } from './textures3d';

export interface MaterialLibrary3D {
  jcbYellow: THREE.MeshStandardMaterial;
  jcbYellowDark: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  castIron: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  cabGlass: THREE.MeshPhysicalMaterial;
  beaconAmber: THREE.MeshStandardMaterial;
  headlightGlow: THREE.MeshStandardMaterial;
  jcbLogoPlate: THREE.MeshStandardMaterial;
  hazardPlate: THREE.MeshStandardMaterial;
  haulerSide: THREE.MeshStandardMaterial;
  cabDashMat: THREE.MeshStandardMaterial;
  dirtMat: THREE.MeshStandardMaterial;
  boulderMat: THREE.MeshStandardMaterial;
  rubbleMat: THREE.MeshStandardMaterial;
  pipeMat: THREE.MeshStandardMaterial;
  trussMat: THREE.MeshStandardMaterial;
  scrapMat: THREE.MeshStandardMaterial;
  concreteBlockMat: THREE.MeshStandardMaterial;
  girderBlockMat: THREE.MeshStandardMaterial;
  capBlockMat: THREE.MeshStandardMaterial;
  hitFlashMat: THREE.MeshStandardMaterial;
  waterPipeMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  tex: ProceduralTextureSet,
  isSoftwareGl: boolean,
): MaterialLibrary3D {
  const mats: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  return {
    jcbYellow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xe89b00,
        roughness: 0.42,
        metalness: 0.16,
        envMapIntensity: 0.55,
      }),
    ),
    jcbYellowDark: reg(
      new THREE.MeshStandardMaterial({
        color: 0xbe7a00,
        roughness: 0.5,
        metalness: 0.22,
        envMapIntensity: 0.55,
      }),
    ),
    darkSteel: reg(
      new THREE.MeshStandardMaterial({
        color: 0x22272f,
        roughness: 0.48,
        metalness: 0.65,
      }),
    ),
    castIron: reg(
      new THREE.MeshStandardMaterial({
        color: 0x2c323b,
        roughness: 0.56,
        metalness: 0.72,
        bumpMap: tex.rockBump,
        bumpScale: 0.03,
      }),
    ),
    chrome: reg(
      new THREE.MeshStandardMaterial({
        color: 0xe8eef5,
        roughness: 0.14,
        metalness: 0.94,
      }),
    ),
    rubber: reg(
      new THREE.MeshStandardMaterial({
        color: 0x16191e,
        roughness: 0.88,
        metalness: 0.05,
      }),
    ),
    cabGlass: reg(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e3a52,
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: isSoftwareGl ? 0.62 : 0.52,
        clearcoat: 1.0,
      }),
    ),
    beaconAmber: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.8,
        roughness: 0.2,
        metalness: 0.1,
      }),
    ),
    headlightGlow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfef3c7,
        emissiveIntensity: 2.2,
        roughness: 0.1,
      }),
    ),
    jcbLogoPlate: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.jcbBadge,
        roughness: 0.42,
        metalness: 0.15,
      }),
    ),
    hazardPlate: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.hazardStripe,
        roughness: 0.48,
        metalness: 0.15,
      }),
    ),
    haulerSide: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.haulerBadge,
        roughness: 0.44,
        metalness: 0.22,
        envMapIntensity: 0.55,
      }),
    ),
    cabDashMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.cabDashboard,
        emissive: 0xffffff,
        emissiveMap: tex.cabDashboard,
        emissiveIntensity: 0.65,
        roughness: 0.28,
        metalness: 0.1,
      }),
    ),
    dirtMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x8e5932,
        roughness: 0.92,
        metalness: 0.02,
        bumpMap: tex.soilBump,
        bumpScale: 0.08,
      }),
    ),
    boulderMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x7b756b,
        roughness: 0.86,
        metalness: 0.06,
        bumpMap: tex.rockBump,
        bumpScale: 0.1,
      }),
    ),
    rubbleMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x948f86,
        roughness: 0.88,
        metalness: 0.04,
        bumpMap: tex.rockBump,
        bumpScale: 0.09,
      }),
    ),
    pipeMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x9ba4ad,
        roughness: 0.64,
        metalness: 0.18,
        bumpMap: tex.rockBump,
        bumpScale: 0.04,
      }),
    ),
    trussMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.36,
        metalness: 0.68,
      }),
    ),
    scrapMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x8d4a34,
        roughness: 0.72,
        metalness: 0.55,
        bumpMap: tex.rockBump,
        bumpScale: 0.05,
      }),
    ),
    concreteBlockMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x857f78,
        roughness: 0.86,
        metalness: 0.05,
        bumpMap: tex.rockBump,
        bumpScale: 0.08,
      }),
    ),
    girderBlockMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x9a4822,
        roughness: 0.54,
        metalness: 0.62,
      }),
    ),
    capBlockMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0x5c5752,
        roughness: 0.82,
        metalness: 0.12,
      }),
    ),
    hitFlashMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfef3c7,
        emissiveIntensity: 1.4,
        roughness: 0.25,
      }),
    ),
    waterPipeMat: reg(
      new THREE.MeshStandardMaterial({
        color: 0xc82323,
        roughness: 0.38,
        metalness: 0.45,
      }),
    ),
    contactShadowMat: reg(
      new THREE.MeshBasicMaterial({
        map: tex.contactShadow,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    ),
    dispose: () => {
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface HydraulicPiston3D {
  group: THREE.Group;
  barrel: THREE.Mesh;
  rod: THREE.Mesh;
}

export interface ExcavatorRig3D {
  root: THREE.Group;
  undercarriage: THREE.Group;
  turret: THREE.Group;
  cabGroup: THREE.Group;
  cabEyeAnchor: THREE.Object3D;
  cabLookAnchor: THREE.Object3D;
  cabOperatorGroup: THREE.Group;
  cabGlassMesh: THREE.Mesh;
  cabInteriorGroup: THREE.Group;
  joystickLeft: THREE.Group;
  joystickRight: THREE.Group;
  boomPivot: THREE.Group;
  stickPivot: THREE.Group;
  bucketPivot: THREE.Group;
  bucketDirtMound: THREE.Mesh;
  beaconLamp: THREE.Mesh;
  beaconLight: THREE.PointLight;
  headlightCone: THREE.Mesh;
  trackRollers: THREE.Mesh[];
  liftCylinderL: HydraulicPiston3D;
  liftCylinderR: HydraulicPiston3D;
  crowdCylinder: HydraulicPiston3D;
  curlCylinder: HydraulicPiston3D;
  bodyMeshes: THREE.Mesh[];
  reachRing: THREE.LineLoop;
  reticle: THREE.Group;
  slamRing: THREE.Mesh;
}

function createHydraulicPiston(
  mats: MaterialLibrary3D,
  barrelRadius: number,
  rodRadius: number,
): HydraulicPiston3D {
  const group = new THREE.Group();
  // Oriented along +Y so we can point it cleanly between two 3D anchor points
  const barrelGeo = new THREE.CylinderGeometry(barrelRadius, barrelRadius, 1, 10);
  barrelGeo.translate(0, 0.5, 0);
  const barrel = new THREE.Mesh(barrelGeo, mats.darkSteel);
  barrel.castShadow = true;

  const collarGeo = new THREE.CylinderGeometry(barrelRadius * 1.18, barrelRadius * 1.18, 0.14, 10);
  collarGeo.translate(0, 0.96, 0);
  const collar = new THREE.Mesh(collarGeo, mats.jcbYellow);
  barrel.add(collar);

  const rodGeo = new THREE.CylinderGeometry(rodRadius, rodRadius, 1, 10);
  rodGeo.translate(0, 0.5, 0);
  const rod = new THREE.Mesh(rodGeo, mats.chrome);
  rod.castShadow = true;

  group.add(barrel, rod);
  return { group, barrel, rod };
}

export function createExcavatorRig3D(mats: MaterialLibrary3D): ExcavatorRig3D {
  const root = new THREE.Group();
  const bodyMeshes: THREE.Mesh[] = [];
  const trackRollers: THREE.Mesh[] = [];

  // 1. Undercarriage Group (tracks grounded at y = 0)
  const undercarriage = new THREE.Group();
  root.add(undercarriage);

  // Soft radial contact shadow plane at y = 0.03
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 5.2),
    mats.contactShadowMat,
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  undercarriage.add(shadowPlane);

  // Left & right caterpillar track pods (z = ±1.45)
  const trackShape = new THREE.Shape();
  const tw = 2.65;
  const tr = 0.68;
  trackShape.absarc(-tw + tr, tr, tr, Math.PI * 0.5, Math.PI * 1.5, false);
  trackShape.absarc(tw - tr, tr, tr, -Math.PI * 0.5, Math.PI * 0.5, false);
  trackShape.closePath();

  const trackGeo = new THREE.ExtrudeGeometry(trackShape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  trackGeo.center();

  const innerFrameGeo = new THREE.BoxGeometry(4.25, 0.72, 0.98);
  const sprocketGeo = new THREE.CylinderGeometry(0.46, 0.46, 1.06, 14);
  sprocketGeo.rotateX(Math.PI / 2);
  const rollerGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.04, 12);
  rollerGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    const zPos = side * 1.48;
    const trackBelt = new THREE.Mesh(trackGeo, mats.rubber);
    trackBelt.position.set(0, 0.74, zPos);
    trackBelt.castShadow = true;
    trackBelt.receiveShadow = true;
    undercarriage.add(trackBelt);

    const frame = new THREE.Mesh(innerFrameGeo, mats.darkSteel);
    frame.position.set(0, 0.74, zPos);
    undercarriage.add(frame);

    for (const sx of [-1.96, 1.96]) {
      const sprocket = new THREE.Mesh(sprocketGeo, mats.jcbYellow);
      sprocket.position.set(sx, 0.74, zPos);
      undercarriage.add(sprocket);
      trackRollers.push(sprocket);
    }
    for (const rx of [-0.95, 0, 0.95]) {
      const roller = new THREE.Mesh(rollerGeo, mats.castIron);
      roller.position.set(rx, 0.66, zPos);
      undercarriage.add(roller);
      trackRollers.push(roller);
    }
  }

  // Central H-frame axle & slew ring pedestal
  const axle = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.5), mats.darkSteel);
  axle.position.set(0, 0.95, 0);
  axle.castShadow = true;
  undercarriage.add(axle);

  const slewRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.48, 0.44, 20),
    mats.castIron,
  );
  slewRing.position.set(0, 1.42, 0);
  slewRing.castShadow = true;
  undercarriage.add(slewRing);

  // 2. Rotating Upper House (Turret) — faces +X when rotation.y = 0
  const turret = new THREE.Group();
  turret.position.set(0, 1.62, 0);
  undercarriage.add(turret);

  // Lower deck chassis skirt
  const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.52, 3.1), mats.darkSteel);
  lowerDeck.position.set(-0.25, 0.26, 0);
  lowerDeck.castShadow = true;
  turret.add(lowerDeck);

  // Sculpted JCB Yellow Engine Cowling & Rounded Counterweight
  const engineHood = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.48, 2.85), mats.jcbYellow);
  engineHood.position.set(-0.85, 1.2, 0);
  engineHood.castShadow = true;
  engineHood.receiveShadow = true;
  turret.add(engineHood);
  bodyMeshes.push(engineHood);

  const counterweight = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.48, 1.42, 18, 1, false, Math.PI * 0.5, Math.PI),
    mats.jcbYellowDark,
  );
  counterweight.rotation.x = Math.PI / 2;
  counterweight.rotation.z = Math.PI / 2;
  counterweight.position.set(-2.55, 1.18, 0);
  counterweight.scale.set(1, 0.72, 1);
  counterweight.castShadow = true;
  turret.add(counterweight);
  bodyMeshes.push(counterweight);

  // Rear hazard bumper strip
  const rearHazard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 2.55), mats.hazardPlate);
  rearHazard.position.set(-3.12, 0.78, 0);
  turret.add(rearHazard);

  // Forward-reading JCB side stencil badges on BOTH +Z and -Z sides!
  const logoGeo = new THREE.PlaneGeometry(2.05, 0.76);
  const logoFront = new THREE.Mesh(logoGeo, mats.jcbLogoPlate);
  logoFront.position.set(-1.1, 1.24, 1.44);
  turret.add(logoFront);

  const logoBack = new THREE.Mesh(logoGeo, mats.jcbLogoPlate);
  logoBack.position.set(-1.1, 1.24, -1.44);
  logoBack.rotation.y = Math.PI;
  turret.add(logoBack);

  // Vertical blackened diesel exhaust stack
  const exhaustPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.17, 1.5, 10),
    mats.darkSteel,
  );
  exhaustPipe.position.set(-1.85, 2.55, -0.78);
  exhaustPipe.castShadow = true;
  turret.add(exhaustPipe);

  const exhaustTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.14, 0.34, 10),
    mats.castIron,
  );
  exhaustTip.position.set(-1.95, 3.3, -0.78);
  exhaustTip.rotation.z = 0.55;
  turret.add(exhaustTip);

  // Armored Operator Cab (offset to +Z like real JCB JS220 excavators for unobstructed boom sightline)
  const cabGroup = new THREE.Group();
  cabGroup.position.set(0.85, 1.9, 0.92);
  turret.add(cabGroup);

  const cabBase = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.65, 1.56), mats.jcbYellow);
  cabBase.position.y = -0.82;
  cabBase.castShadow = true;
  cabGroup.add(cabBase);
  bodyMeshes.push(cabBase);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.6), mats.jcbYellow);
  cabRoof.position.y = 1.48;
  cabRoof.castShadow = true;
  cabGroup.add(cabRoof);
  bodyMeshes.push(cabRoof);

  // 4 ROPS cab corner pillars
  const pillarGeo = new THREE.BoxGeometry(0.14, 1.9, 0.14);
  for (const px of [-0.92, 0.92]) {
    for (const pz of [-0.68, 0.68]) {
      const p = new THREE.Mesh(pillarGeo, mats.darkSteel);
      p.position.set(px, 0.45, pz);
      cabGroup.add(p);
    }
  }

  // Tinted armored glass panes (hidden in First-Person for crystal-clear windshield view)
  const cabGlassMesh = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.72, 1.38), mats.cabGlass);
  cabGlassMesh.position.y = 0.45;
  cabGroup.add(cabGlassMesh);

  // Front windshield top sun visor header framing the upper cockpit edge
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.48), mats.darkSteel);
  visor.position.set(0.95, 1.36, 0);
  cabGroup.add(visor);

  // Operator torso + bright JCB safety hard hat (hidden in First-Person mode)
  const cabOperatorGroup = new THREE.Group();
  const opBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.66, 10), mats.darkSteel);
  opBody.position.set(-0.08, 0.12, 0);
  cabOperatorGroup.add(opBody);

  const opHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mats.castIron);
  opHead.position.set(-0.04, 0.64, 0);
  cabOperatorGroup.add(opHead);

  const hardHat = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.jcbYellow,
  );
  hardHat.position.set(-0.04, 0.72, 0);
  cabOperatorGroup.add(hardHat);
  cabGroup.add(cabOperatorGroup);

  // Detailed 3D Cab Interior (Dashboard LCD Console, Twin Animated Hydraulic Joysticks, Pedals)
  const cabInteriorGroup = new THREE.Group();
  cabGroup.add(cabInteriorGroup);

  const dashHousing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 1.28), mats.darkSteel);
  dashHousing.position.set(0.76, -0.02, 0);
  dashHousing.rotation.z = 0.2;
  cabInteriorGroup.add(dashHousing);

  // Angled JCB JS220 telemetry LCD panel clearly visible in lower-right cockpit foreground
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.25), mats.cabDashMat);
  dashScreen.position.set(0.58, 0.24, 0.22);
  dashScreen.rotation.y = -Math.PI / 2;
  dashScreen.rotation.x = -0.32;
  dashScreen.rotation.order = 'YXZ';
  cabInteriorGroup.add(dashScreen);

  // Left & Right Ergonomic Hydraulic Control Joysticks
  const makeJoystick = (zOffset: number): THREE.Group => {
    const base = new THREE.Group();
    base.position.set(0.48, 0.04, zOffset);

    const boot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 8), mats.rubber);
    boot.position.y = 0.06;
    base.add(boot);

    const stickPivot = new THREE.Group();
    stickPivot.position.y = 0.1;
    base.add(stickPivot);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.3, 8), mats.chrome);
    shaft.position.y = 0.14;
    stickPivot.add(shaft);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.16, 10), mats.rubber);
    grip.position.y = 0.32;
    stickPivot.add(grip);

    const triggerCap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mats.jcbYellow);
    triggerCap.position.set(0.02, 0.39, 0);
    stickPivot.add(triggerCap);

    cabInteriorGroup.add(base);
    return stickPivot;
  };

  const joystickLeft = makeJoystick(-0.44);
  const joystickRight = makeJoystick(0.46);

  // Twin steel travel foot pedals
  for (const pz of [-0.16, 0.16]) {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.1), mats.castIron);
    pedal.position.set(0.64, -0.32, pz);
    pedal.rotation.z = 0.32;
    cabInteriorGroup.add(pedal);
  }

  // First-Person Camera Eye Anchor & Forward Look Anchor inside the Cab
  const cabEyeAnchor = new THREE.Object3D();
  cabEyeAnchor.position.set(0.02, 0.88, 0.08);
  cabGroup.add(cabEyeAnchor);

  const cabLookAnchor = new THREE.Object3D();
  cabLookAnchor.position.set(12.0, -0.55, -0.68);
  cabGroup.add(cabLookAnchor);

  // Rotating amber roof beacon + warm local PointLight
  const beaconBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.16, 10),
    mats.darkSteel,
  );
  beaconBase.position.set(0.1, 1.66, 0);
  cabGroup.add(beaconBase);

  const beaconLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.16, 0.28, 12),
    mats.beaconAmber,
  );
  beaconLamp.position.set(0.1, 1.88, 0);
  cabGroup.add(beaconLamp);

  const beaconLight = new THREE.PointLight(0xf59e0b, 1.4, 8, 2);
  beaconLight.position.set(0.1, 2.1, 0);
  cabGroup.add(beaconLight);

  // Twin front LED work headlights
  for (const lz of [-0.45, 0.45]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.26), mats.headlightGlow);
    lamp.position.set(1.06, 1.38, lz);
    cabGroup.add(lamp);
  }

  // Volumetric headlight beam cone (visible during Night Mega Dam stage)
  const coneGeo = new THREE.ConeGeometry(3.2, 14, 16, 1, true);
  coneGeo.translate(0, -7, 0);
  coneGeo.rotateZ(Math.PI / 2 - 0.18);
  const headlightCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  headlightCone.position.set(1.15, 1.2, 0);
  headlightCone.visible = false;
  cabGroup.add(headlightCone);

  // Heavy Boom Mounting Clevis Ears on Front-Right of Turret
  for (const ez of [-0.52, 0.52]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.22), mats.darkSteel);
    ear.position.set(1.36, 0.86, ez - 0.34);
    turret.add(ear);
  }

  // 3. Articulated 3D Boom, Stick & Bucket (mounted in turret space along +X/-Y!)
  // World coordinates map 1m = 25 units:
  // boomLength = 176/25 = 7.04m, stickLength = 150/25 = 6.0m, bucketLength = 54/25 = 2.16m
  const boomLen3D = 176 / 25;
  const stickLen3D = 150 / 25;
  const bucketLen3D = 54 / 25;

  const boomPivot = new THREE.Group();
  boomPivot.position.set(34 / 25, 62 / 25 - 1.62, -0.34);
  turret.add(boomPivot);

  // Beveled industrial tapered boom girder
  const boomShape = new THREE.Shape();
  boomShape.moveTo(-0.35, -0.45);
  boomShape.lineTo(boomLen3D * 0.45, -0.58);
  boomShape.lineTo(boomLen3D + 0.22, -0.32);
  boomShape.lineTo(boomLen3D + 0.22, 0.34);
  boomShape.lineTo(boomLen3D * 0.42, 0.72);
  boomShape.lineTo(-0.35, 0.48);
  boomShape.closePath();

  const boomGeo = new THREE.ExtrudeGeometry(boomShape, {
    depth: 0.68,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  boomGeo.translate(0, 0, -0.34);
  const boomMesh = new THREE.Mesh(boomGeo, mats.jcbYellow);
  boomMesh.castShadow = true;
  boomMesh.receiveShadow = true;
  boomPivot.add(boomMesh);
  bodyMeshes.push(boomMesh);

  // Dark pivot pin caps
  const pinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.96, 12);
  pinGeo.rotateX(Math.PI / 2);
  const boomPin = new THREE.Mesh(pinGeo, mats.chrome);
  boomPivot.add(boomPin);

  // Dipper Stick Pivot at end of Boom
  const stickPivot = new THREE.Group();
  stickPivot.position.set(boomLen3D, 0, 0);
  boomPivot.add(stickPivot);

  const elbowPin = new THREE.Mesh(pinGeo, mats.chrome);
  stickPivot.add(elbowPin);

  const stickShape = new THREE.Shape();
  stickShape.moveTo(-0.35, -0.38);
  stickShape.lineTo(stickLen3D + 0.16, -0.22);
  stickShape.lineTo(stickLen3D + 0.16, 0.24);
  stickShape.lineTo(0.45, 0.56);
  stickShape.lineTo(-0.35, 0.38);
  stickShape.closePath();

  const stickGeo = new THREE.ExtrudeGeometry(stickShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  stickGeo.translate(0, 0, -0.26);
  const stickMesh = new THREE.Mesh(stickGeo, mats.jcbYellowDark);
  stickMesh.castShadow = true;
  stickMesh.receiveShadow = true;
  stickPivot.add(stickMesh);
  bodyMeshes.push(stickMesh);

  // Bucket Pivot at end of Stick
  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(stickLen3D, 0, 0);
  stickPivot.add(bucketPivot);

  const wristPin = new THREE.Mesh(pinGeo, mats.chrome);
  wristPin.scale.set(0.85, 0.85, 0.85);
  bucketPivot.add(wristPin);

  // Curved Heavy Cast-Iron Excavating Bucket (Extruded U-scoop + 4 JCB yellow teeth)
  const bucketGroup = new THREE.Group();
  bucketPivot.add(bucketGroup);

  const scoopSideShape = new THREE.Shape();
  scoopSideShape.moveTo(0, 0.32);
  scoopSideShape.lineTo(bucketLen3D * 0.42, 0.88);
  scoopSideShape.quadraticCurveTo(bucketLen3D * 1.05, 0.96, bucketLen3D, 0.04);
  scoopSideShape.lineTo(bucketLen3D * 0.86, -0.1);
  scoopSideShape.quadraticCurveTo(bucketLen3D * 0.82, 0.62, bucketLen3D * 0.38, 0.58);
  scoopSideShape.lineTo(0.18, 0.06);
  scoopSideShape.closePath();

  const bucketGeo = new THREE.ExtrudeGeometry(scoopSideShape, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
  });
  bucketGeo.translate(0, 0, -0.78);
  const bucketMesh = new THREE.Mesh(bucketGeo, mats.castIron);
  bucketMesh.castShadow = true;
  bucketMesh.receiveShadow = true;
  bucketGroup.add(bucketMesh);

  // Bucket cheek side plates
  const cheekGeo = new THREE.BoxGeometry(bucketLen3D * 0.82, 0.72, 0.1);
  for (const cz of [-0.76, 0.76]) {
    const cheek = new THREE.Mesh(cheekGeo, mats.darkSteel);
    cheek.position.set(bucketLen3D * 0.48, 0.44, cz);
    bucketGroup.add(cheek);
  }

  // 4 Hardened JCB Yellow Bucket Teeth
  const toothGeo = new THREE.ConeGeometry(0.12, 0.46, 5);
  toothGeo.rotateZ(-Math.PI * 0.52);
  for (let i = 0; i < 4; i++) {
    const tz = -0.56 + (i / 3) * 1.12;
    const tooth = new THREE.Mesh(toothGeo, mats.jcbYellow);
    tooth.position.set(bucketLen3D + 0.14, -0.02, tz);
    tooth.castShadow = true;
    bucketGroup.add(tooth);
  }

  // Dynamic 3D Excavated Dirt Heap nestled inside the bucket!
  const bucketDirtMound = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.76, 1),
    mats.dirtMat,
  );
  bucketDirtMound.position.set(bucketLen3D * 0.54, 0.34, 0);
  bucketDirtMound.scale.set(0.01, 0.01, 0.01);
  bucketDirtMound.visible = false;
  bucketGroup.add(bucketDirtMound);

  // 4. Real 3D Hydraulic Pistons (twin boom lift + crowd + curl)
  const liftCylinderL = createHydraulicPiston(mats, 0.15, 0.09);
  const liftCylinderR = createHydraulicPiston(mats, 0.15, 0.09);
  const crowdCylinder = createHydraulicPiston(mats, 0.14, 0.085);
  const curlCylinder = createHydraulicPiston(mats, 0.11, 0.068);
  turret.add(liftCylinderL.group, liftCylinderR.group, crowdCylinder.group, curlCylinder.group);

  // 5. Subtle Diegetic 3D Reach Guide Ring + Target Reticle + Slam Shockwave Ring
  const ringPts: THREE.Vector3[] = [];
  const reach3D = 314 / 25;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * reach3D, Math.sin(a) * reach3D, 0.15));
  }
  const reachRing = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(ringPts),
    new THREE.LineBasicMaterial({ color: 0xf5b800, transparent: true, opacity: 0.16 }),
  );
  root.add(reachRing);

  const reticle = new THREE.Group();
  const retRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf5b800,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthTest: false,
    }),
  );
  reticle.add(retRing);
  reticle.renderOrder = 20;

  const slamRing = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 1.1, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf5b800,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  slamRing.visible = false;

  return {
    root,
    undercarriage,
    turret,
    cabGroup,
    cabEyeAnchor,
    cabLookAnchor,
    cabOperatorGroup,
    cabGlassMesh,
    cabInteriorGroup,
    joystickLeft,
    joystickRight,
    boomPivot,
    stickPivot,
    bucketPivot,
    bucketDirtMound,
    beaconLamp,
    beaconLight,
    headlightCone,
    trackRollers,
    liftCylinderL,
    liftCylinderR,
    crowdCylinder,
    curlCylinder,
    bodyMeshes,
    reachRing,
    reticle,
    slamRing,
  };
}

export interface DropZoneMesh3D {
  id: number;
  kind: DropZone['kind'];
  group: THREE.Group;
  bodyGroup: THREE.Group;
  fillMound?: THREE.Mesh;
  highlightBeacon: THREE.Group;
  cradleFrame?: THREE.Mesh;
}

export function createDropZone3D(
  dz: DropZone,
  mats: MaterialLibrary3D,
): DropZoneMesh3D {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const w = dz.width / 25;
  const h = dz.height / 25;
  let fillMound: THREE.Mesh | undefined;
  let cradleFrame: THREE.Mesh | undefined;

  if (dz.kind === 'dump_truck') {
    // Ground contact shadow
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w + 4.4, 5.2), mats.contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(-1.1, 0.04, 0);
    group.add(sh);

    // Heavy truck frame chassis
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 2.6, 0.65, 2.7), mats.darkSteel);
    frame.position.set(-0.9, 1.15, 0);
    frame.castShadow = true;
    bodyGroup.add(frame);

    // Truck cab on left (-X)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.55, 2.85), mats.jcbYellow);
    cab.position.set(-w * 0.5 - 1.45, 2.45, 0);
    cab.castShadow = true;
    cab.receiveShadow = true;
    bodyGroup.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.05, 2.9), mats.cabGlass);
    windshield.position.set(-w * 0.5 - 1.95, 2.95, 0);
    bodyGroup.add(windshield);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 1.9), mats.darkSteel);
    grille.position.set(-w * 0.5 - 2.74, 1.85, 0);
    bodyGroup.add(grille);

    // Dump Bed Box (4 thick steel walls + floor, open top!)
    const bedY = 2.65;
    const bedDepth = 3.45;
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, bedDepth), mats.jcbYellowDark);
    bedFloor.position.set(0, bedY - 1.15, 0);
    bedFloor.receiveShadow = true;
    bodyGroup.add(bedFloor);

    const sideWallGeo = new THREE.BoxGeometry(w, 2.4, 0.24);
    const frontWall = new THREE.Mesh(sideWallGeo, mats.haulerSide);
    frontWall.position.set(0, bedY, bedDepth * 0.5);
    frontWall.castShadow = true;
    bodyGroup.add(frontWall);

    const backWall = new THREE.Mesh(sideWallGeo, mats.haulerSide);
    backWall.position.set(0, bedY, -bedDepth * 0.5);
    backWall.castShadow = true;
    bodyGroup.add(backWall);

    const endWallGeo = new THREE.BoxGeometry(0.26, 2.4, bedDepth);
    const leftEnd = new THREE.Mesh(endWallGeo, mats.jcbYellowDark);
    leftEnd.position.set(-w * 0.5, bedY, 0);
    leftEnd.castShadow = true;
    bodyGroup.add(leftEnd);

    const rightTail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.9, bedDepth), mats.jcbYellowDark);
    rightTail.position.set(w * 0.5, bedY - 0.25, 0);
    rightTail.rotation.z = -0.18;
    bodyGroup.add(rightTail);

    // Rising dirt mound inside dump truck bed
    fillMound = new THREE.Mesh(
      new THREE.SphereGeometry(w * 0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.dirtMat,
    );
    fillMound.position.set(0, bedY - 1.0, 0);
    fillMound.scale.set(1, 0.05, 0.72);
    fillMound.visible = false;
    bodyGroup.add(fillMound);

    // 6 Off-Road Dump Truck Wheels (3 axles x 2 sides)
    const wheelGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.68, 16);
    wheelGeo.rotateX(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.74, 12);
    hubGeo.rotateX(Math.PI / 2);
    const axleXs = [-w * 0.5 - 1.4, -w * 0.22, w * 0.34];
    for (const ax of axleXs) {
      for (const wz of [-1.42, 1.42]) {
        const tire = new THREE.Mesh(wheelGeo, mats.rubber);
        tire.position.set(ax, 0.95, wz);
        tire.castShadow = true;
        bodyGroup.add(tire);
        const hub = new THREE.Mesh(hubGeo, mats.jcbYellow);
        hub.position.set(ax, 0.95, wz);
        bodyGroup.add(hub);
      }
    }
  } else if (dz.kind === 'salvage_bin' || dz.kind === 'clear_pit' || dz.kind === 'mixer_hopper') {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.8, 5.0), mats.contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.04;
    group.add(sh);

    const wallMat =
      dz.kind === 'salvage_bin'
        ? mats.scrapMat
        : dz.kind === 'mixer_hopper'
          ? mats.darkSteel
          : mats.castIron;
    const depth = 3.5;

    const frontW = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.26), wallMat);
    frontW.position.set(0, h * 0.5, depth * 0.5);
    frontW.castShadow = true;
    const backW = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.26), wallMat);
    backW.position.set(0, h * 0.5, -depth * 0.5);
    backW.castShadow = true;
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, depth), wallMat);
    leftW.position.set(-w * 0.5, h * 0.5, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, depth), wallMat);
    rightW.position.set(w * 0.5, h * 0.5, 0);

    // Hazard stripe top rim
    const rimF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.44, 0.36), mats.hazardPlate);
    rimF.position.set(0, h + 0.14, depth * 0.5);
    const rimB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.44, 0.36), mats.hazardPlate);
    rimB.position.set(0, h + 0.14, -depth * 0.5);

    fillMound = new THREE.Mesh(
      new THREE.DodecahedronGeometry(w * 0.36, 1),
      dz.kind === 'salvage_bin' ? mats.rubbleMat : mats.dirtMat,
    );
    fillMound.position.set(0, h * 0.25, 0);
    fillMound.scale.set(1, 0.05, 0.72);
    fillMound.visible = false;

    bodyGroup.add(frontW, backW, leftW, rightW, rimF, rimB, fillMound);
  } else {
    // Precision Pipe Cradle or Steel Truss Anchor Slot
    const slotMat = new THREE.MeshStandardMaterial({
      color: 0xf5b800,
      emissive: 0xf5b800,
      emissiveIntensity: 0.55,
      roughness: 0.4,
      transparent: true,
      opacity: 0.65,
    });
    cradleFrame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, 2.2), slotMat);
    cradleFrame.position.set(0, -0.35, 0);
    bodyGroup.add(cradleFrame);

    // Corner guide stakes
    const stakeGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8);
    for (const sx of [-w * 0.48, w * 0.48]) {
      for (const sz of [-1.0, 1.0]) {
        const stake = new THREE.Mesh(stakeGeo, mats.jcbYellow);
        stake.position.set(sx, 0.35, sz);
        bodyGroup.add(stake);
      }
    }
  }

  // Animated 3D floating green drop arrow beacon when player holds matching cargo
  const highlightBeacon = new THREE.Group();
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.2, 8), arrowMat);
  cone.rotation.x = Math.PI;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.9, 8), arrowMat);
  stem.position.y = 0.9;
  highlightBeacon.add(cone, stem);
  highlightBeacon.position.set(0, h + 2.6, 0);
  highlightBeacon.visible = false;
  group.add(highlightBeacon);

  return { id: dz.id, kind: dz.kind, group, bodyGroup, fillMound, highlightBeacon, cradleFrame };
}

export function createPropMesh3D(kind: PropKind, mats: MaterialLibrary3D): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'pipe') {
    // Ribbed Concrete Culvert Pipe with bell flange
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 3.1, 14), mats.pipeMat);
    body.rotation.z = Math.PI / 2;
    body.castShadow = true;
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.42, 14), mats.darkSteel);
    flange.rotation.z = Math.PI / 2;
    flange.position.x = -1.35;
    g.add(body, flange);
  } else if (kind === 'truss') {
    // Composite Orange Steel Rebar Truss Girder
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.2, 0.75), mats.trussMat);
    topBar.position.y = 0.45;
    topBar.castShadow = true;
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.2, 0.75), mats.trussMat);
    botBar.position.y = -0.45;
    botBar.castShadow = true;
    g.add(topBar, botBar);
    const diagGeo = new THREE.BoxGeometry(0.14, 1.05, 0.55);
    for (let i = -1; i <= 1; i++) {
      const d1 = new THREE.Mesh(diagGeo, mats.trussMat);
      d1.position.set(i * 0.95, 0, 0);
      d1.rotation.z = 0.48;
      const d2 = new THREE.Mesh(diagGeo, mats.trussMat);
      d2.position.set(i * 0.95, 0, 0);
      d2.rotation.z = -0.48;
      g.add(d1, d2);
    }
  } else if (kind === 'scrap') {
    // Rusted Steel I-Beam Salvage
    const flangeT = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.7), mats.scrapMat);
    flangeT.position.y = 0.34;
    const flangeB = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.7), mats.scrapMat);
    flangeB.position.y = -0.34;
    const web = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 0.2), mats.darkSteel);
    flangeT.castShadow = true;
    web.castShadow = true;
    g.add(flangeT, flangeB, web);
  } else if (kind === 'dirt_clod') {
    const clod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), mats.dirtMat);
    clod.scale.set(1.12, 0.9, 1.04);
    clod.castShadow = true;
    g.add(clod);
  } else if (kind === 'rubble') {
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), mats.rubbleMat);
    chunk.scale.set(1.1, 0.85, 0.95);
    chunk.castShadow = true;
    g.add(chunk);
  } else {
    // Faceted Granite Quarry Boulder (composite 2-part jagged rock)
    const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.86, 0), mats.boulderMat);
    mainRock.scale.set(1.12, 0.88, 1.02);
    mainRock.castShadow = true;
    const subRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), mats.boulderMat);
    subRock.position.set(0.42, -0.15, 0.25);
    g.add(mainRock, subRock);
  }
  return g;
}

export function createStructureBlock3D(
  blk: StructureBlock,
  mats: MaterialLibrary3D,
): THREE.Group {
  const g = new THREE.Group();
  const w = blk.width / 25;
  const h = blk.height / 25;
  const d = 2.6;
  const baseMat =
    blk.kind === 'girder'
      ? mats.girderBlockMat
      : blk.kind === 'cap'
        ? mats.capBlockMat
        : mats.concreteBlockMat;

  const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
  core.castShadow = true;
  core.receiveShadow = true;
  core.name = 'core';
  g.add(core);

  if (blk.kind === 'girder') {
    const braceGeo = new THREE.BoxGeometry(0.18, h * 1.15, d + 0.12);
    const b1 = new THREE.Mesh(braceGeo, mats.darkSteel);
    b1.rotation.z = 0.65;
    const b2 = new THREE.Mesh(braceGeo, mats.darkSteel);
    b2.rotation.z = -0.65;
    g.add(b1, b2);
  } else {
    // Architectural recessed window cutouts on front & back
    const winGeo = new THREE.BoxGeometry(w * 0.26, h * 0.46, d + 0.08);
    for (const wx of [-w * 0.22, w * 0.22]) {
      const win = new THREE.Mesh(winGeo, mats.darkSteel);
      win.position.set(wx, 0, 0);
      g.add(win);
    }
  }
  return g;
}

export function createTrappedTruck3D(mats: MaterialLibrary3D): {
  group: THREE.Group;
  body: THREE.Mesh;
  beacon: THREE.Mesh;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.42,
    metalness: 0.22,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 2.0), bodyMat);
  body.position.set(0, 1.15, 0);
  body.castShadow = true;
  group.add(body);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.85), mats.cabGlass);
  cab.position.set(0.85, 1.75, 0);
  group.add(cab);

  const wGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.4, 12);
  wGeo.rotateX(Math.PI / 2);
  for (const wx of [-0.95, 0.95]) {
    for (const wz of [-0.95, 0.95]) {
      const wheel = new THREE.Mesh(wGeo, mats.rubber);
      wheel.position.set(wx, 0.48, wz);
      group.add(wheel);
    }
  }

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
    }),
  );
  beacon.position.set(0, 2.38, 0);
  group.add(beacon);

  return { group, body, beacon };
}
