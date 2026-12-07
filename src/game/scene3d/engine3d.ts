import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp, computeFirstPersonAimTarget, lerp } from '../kinematics';
import { TERRAIN_COLS, sampleTerrainY } from '../stages';
import type { StageTheme, WorldState } from '../types';
import {
  createDropZone3D,
  createExcavatorRig3D,
  createMaterialLibrary,
  createPropMesh3D,
  createStructureBlock3D,
  createTrappedTruck3D,
} from './models3d';
import type {
  DropZoneMesh3D,
  ExcavatorRig3D,
  HydraulicPiston3D,
  MaterialLibrary3D,
} from './models3d';
import { createProceduralTextures } from './textures3d';
import type { ProceduralTextureSet } from './textures3d';

export type CameraMode3D = 'third_person' | 'first_person' | 'side_view';

export const WORLD_SCALE = 25; // 25 simulation units = 1 meter in 3D

export function to3DX(wx: number): number {
  return (wx - 800) / WORLD_SCALE;
}

export function to3DY(wy: number): number {
  return (620 - wy) / WORLD_SCALE;
}

export function from3DX(x3: number): number {
  return x3 * WORLD_SCALE + 800;
}

export function from3DY(y3: number): number {
  return 620 - y3 * WORLD_SCALE;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface BiomeSpec3D {
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  soilColor: number;
  deepSoilColor: number;
  isNight: boolean;
  isStorm: boolean;
}

const BIOME_SPECS: Record<StageTheme, BiomeSpec3D> = {
  quarry: {
    skyColor: 0x6798be,
    fogColor: 0xc5b8a0,
    fogDensity: 0.0072,
    sunColor: 0xfff0cc,
    sunIntensity: 1.85,
    sunPos: [26, 36, 22],
    hemiSky: 0x93c5fd,
    hemiGround: 0x7c4e24,
    hemiIntensity: 0.72,
    soilColor: 0xb07440,
    deepSoilColor: 0x6b3e1e,
    isNight: false,
    isStorm: false,
  },
  urban: {
    skyColor: 0x74abd1,
    fogColor: 0xc2d3df,
    fogDensity: 0.0068,
    sunColor: 0xfff8eb,
    sunIntensity: 1.85,
    sunPos: [18, 42, 24],
    hemiSky: 0xbfe3ff,
    hemiGround: 0x524940,
    hemiIntensity: 0.78,
    soilColor: 0x7a6855,
    deepSoilColor: 0x45392e,
    isNight: false,
    isStorm: false,
  },
  wrecking: {
    skyColor: 0x7a463d,
    fogColor: 0xba754d,
    fogDensity: 0.008,
    sunColor: 0xffc680,
    sunIntensity: 1.95,
    sunPos: [36, 22, 18],
    hemiSky: 0xfdba74,
    hemiGround: 0x3b2c26,
    hemiIntensity: 0.72,
    soilColor: 0x6e5a4a,
    deepSoilColor: 0x3a2e26,
    isNight: false,
    isStorm: false,
  },
  mountain: {
    skyColor: 0x3f5266,
    fogColor: 0x596a7a,
    fogDensity: 0.01,
    sunColor: 0xdbeafe,
    sunIntensity: 1.7,
    sunPos: [-22, 34, 24],
    hemiSky: 0x94a3b8,
    hemiGround: 0x333a42,
    hemiIntensity: 1.05,
    soilColor: 0x676b70,
    deepSoilColor: 0x373c42,
    isNight: false,
    isStorm: true,
  },
  nightdam: {
    skyColor: 0x101c30,
    fogColor: 0x142238,
    fogDensity: 0.0095,
    sunColor: 0x93c5fd,
    sunIntensity: 1.15,
    sunPos: [22, 34, 20],
    hemiSky: 0x38bdf8,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.65,
    soilColor: 0x5b5b5c,
    deepSoilColor: 0x2a2b2f,
    isNight: true,
    isStorm: false,
  },
};

// Module-scope scratch math objects (Zero GC inside render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _ndc = new THREE.Vector2();
const _rayHit = new THREE.Vector3();
const _vEye = new THREE.Vector3();
const _vCabLook = new THREE.Vector3();
const _workPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

const TERRAIN_Z_ROWS = 16;
const TERRAIN_Z_MIN = -26;
const TERRAIN_Z_MAX = 14;
const PARTICLE_POOL_SIZE = 220;

export class ExcavatorScene3D {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public cameraMode: CameraMode3D = 'third_person';

  private readonly textures: ProceduralTextureSet;
  private readonly mats: MaterialLibrary3D;
  private readonly raycaster = new THREE.Raycaster();
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;
  private readonly excavatorRig: ExcavatorRig3D;

  private terrainGeo: THREE.PlaneGeometry;
  private terrainMat: THREE.MeshStandardMaterial;
  private terrainMesh: THREE.Mesh;
  private skirtMesh: THREE.Mesh;
  private lastTerrainChecksum = -1;

  private stageGroup = new THREE.Group();
  private envGroup = new THREE.Group();
  private activeStageId = -1;

  private dropZones3D: DropZoneMesh3D[] = [];
  private propMeshes = new Map<number, THREE.Group>();
  private blockMeshes = new Map<number, { group: THREE.Group; core: THREE.Mesh; baseMat: THREE.Material }>();
  private hazardMeshes = new Map<number, { rock: THREE.Mesh; warning: THREE.Group }>();
  private trappedTrucks3D = new Map<number, { group: THREE.Group; body: THREE.Mesh; beacon: THREE.Mesh }>();
  private waterPipeMeshes = new Map<number, THREE.Mesh>();
  private nightLights: THREE.PointLight[] = [];
  private rainLines: THREE.LineSegments | null = null;

  private particleInstanced: THREE.InstancedMesh;
  private envInstancedRocks: THREE.InstancedMesh | null = null;

  private camPos = new THREE.Vector3(0, 11, 27);
  private camLook = new THREE.Vector3(0, 2.5, 0);
  private viewW = 1280;
  private viewH = 720;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.dataset.testid = 'game-canvas';
    canvas.className = 'block w-full h-full cursor-crosshair';
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xc5b8a0, 0.0072);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x6798be);

    // Mandatory studio environment reflection on EVERY device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.35, 240);
    this.camera.position.copy(this.camPos);

    // 3-Point Outdoor Lighting Rig (Warm Key + Cool Hemisphere Fill + Subtle Rim)
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x7c4e24, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff0cc, 1.85);
    this.keyLight.position.set(26, 36, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 6;
    this.keyLight.shadow.camera.far = 110;
    this.keyLight.shadow.camera.left = -36;
    this.keyLight.shadow.camera.right = 36;
    this.keyLight.shadow.camera.top = 26;
    this.keyLight.shadow.camera.bottom = -18;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    this.rimLight.position.set(-28, 18, -24);
    this.scene.add(this.rimLight);

    // Procedural Textures & PBR Materials
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = createMaterialLibrary(this.textures, this.isSoftwareGl);

    // Deformable 3D Excavation Terrain Mesh (X: 64m, Z: 40m)
    this.terrainGeo = new THREE.PlaneGeometry(64, TERRAIN_Z_MAX - TERRAIN_Z_MIN, TERRAIN_COLS, TERRAIN_Z_ROWS);
    this.terrainGeo.rotateX(-Math.PI / 2);
    // Offset Z center to (TERRAIN_Z_MIN + TERRAIN_Z_MAX) / 2 = -6
    this.terrainGeo.translate(0, 0, (TERRAIN_Z_MIN + TERRAIN_Z_MAX) * 0.5);

    this.terrainMat = new THREE.MeshStandardMaterial({
      color: 0xb67b45,
      map: this.textures.soilAlbedo,
      bumpMap: this.textures.soilBump,
      bumpScale: 0.14,
      roughness: 0.9,
      metalness: 0.03,
    });
    this.terrainMesh = new THREE.Mesh(this.terrainGeo, this.terrainMat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);

    // Extended Outdoor Horizon Skirt so terrain never floats as a boxed rectangle
    const skirtGeo = new THREE.PlaneGeometry(260, 220, 1, 1);
    skirtGeo.rotateX(-Math.PI / 2);
    this.skirtMesh = new THREE.Mesh(skirtGeo, this.terrainMat);
    this.skirtMesh.position.set(0, -1.65, -20);
    this.skirtMesh.receiveShadow = true;
    this.scene.add(this.skirtMesh);

    // Hero Composite 3D JCB Excavator
    this.excavatorRig = createExcavatorRig3D(this.mats);
    this.scene.add(this.excavatorRig.root);
    this.scene.add(this.excavatorRig.reticle);
    this.scene.add(this.excavatorRig.slamRing);

    // Stage dynamic objects & background landmarks
    this.scene.add(this.envGroup);
    this.scene.add(this.stageGroup);

    // Zero-GC Pooled InstancedMesh Particle System (220 particles)
    const pGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.08,
    });
    this.particleInstanced = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleInstanced.frustumCulled = false;
    this.particleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.particleInstanced);

    this.resize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public getDomElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public resize(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
    this.camera.aspect = this.viewW / this.viewH;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.viewW, this.viewH, false);
  }

  public setCameraMode(mode: CameraMode3D): CameraMode3D {
    this.cameraMode = mode;
    return this.cameraMode;
  }

  public cycleCameraMode(): CameraMode3D {
    const order: CameraMode3D[] = ['third_person', 'first_person', 'side_view'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    return this.cameraMode;
  }

  public clientToNdc(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((clientY - rect.top) / rect.height) * 2 - 1),
    };
  }

  /**
   * Maps pointer coordinates to excavation world space.
   * In First-Person cab view, maps viewport NDC directly into reach & elevation in front of the cab;
   * in 3rd-Person and Side views, performs pixel-accurate raycasting onto the Z = 0 excavation plane.
   */
  public screenToWorld(
    clientX: number,
    clientY: number,
    world?: WorldState,
    fpReach?: number,
  ): { x: number; y: number } | null {
    const ndc = this.clientToNdc(clientX, clientY);
    if (!ndc) return null;
    _ndc.set(ndc.x, ndc.y);

    if (world && world.phase === 'playing' && this.cameraMode === 'first_person') {
      return computeFirstPersonAimTarget(
        world.excavator.x,
        world.excavator.y,
        world.excavator.facing,
        _ndc.x,
        _ndc.y,
        fpReach,
      );
    }

    this.raycaster.setFromCamera(_ndc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(_workPlane, _rayHit);
    if (!hit) return null;
    return {
      x: from3DX(_rayHit.x),
      y: from3DY(_rayHit.y),
    };
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  private rebuildStageScene(world: WorldState): void {
    this.activeStageId = world.stage.id;
    this.lastTerrainChecksum = -1;

    this.clearGroup(this.stageGroup);
    this.clearGroup(this.envGroup);
    this.dropZones3D = [];
    this.propMeshes.clear();
    this.blockMeshes.clear();
    this.hazardMeshes.clear();
    this.trappedTrucks3D.clear();
    this.waterPipeMeshes.clear();
    this.nightLights.forEach((l) => this.scene.remove(l));
    this.nightLights = [];
    this.rainLines = null;
    this.envInstancedRocks = null;

    const biome = BIOME_SPECS[world.stage.theme];
    this.scene.background = new THREE.Color(biome.skyColor);
    this.fog.color.setHex(biome.fogColor);
    this.fog.density = biome.fogDensity;

    this.keyLight.color.setHex(biome.sunColor);
    this.keyLight.intensity = biome.sunIntensity;
    this.keyLight.position.set(...biome.sunPos);
    this.hemiLight.color.setHex(biome.hemiSky);
    this.hemiLight.groundColor.setHex(biome.hemiGround);
    this.hemiLight.intensity = biome.hemiIntensity;
    this.terrainMat.color.setHex(biome.soilColor);

    this.excavatorRig.headlightCone.visible = biome.isNight;

    // 1. Build Outdoor Horizon Landmarks & Biome Architecture
    this.buildBiomeLandmarks(world, biome);

    // 2. Build Drop Zones (Dump Truck, Crusher, Pipe Cradles, Truss Anchors)
    for (const dz of world.dropZones) {
      const mesh3D = createDropZone3D(dz, this.mats);
      const gx = to3DX(dz.x);
      const gy =
        dz.kind === 'pipe_cradle' || dz.kind === 'truss_slot'
          ? to3DY(dz.y)
          : to3DY(sampleTerrainY(world.terrain, dz.x));
      mesh3D.group.position.set(gx, gy, 0);
      this.stageGroup.add(mesh3D.group);
      this.dropZones3D.push(mesh3D);
    }

    // 3. Stage 2 Trench Depth Laser Guide & Buried Red Water Mains
    if (world.trenchZone) {
      const tz = world.trenchZone;
      const x1 = to3DX(tz.xStart);
      const x2 = to3DX(tz.xEnd);
      const yT = to3DY(tz.targetDepthY);
      const guideLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x1, yT, 2.2),
          new THREE.Vector3(x2, yT, 2.2),
        ]),
        new THREE.LineBasicMaterial({ color: 0x34d399 }),
      );
      this.stageGroup.add(guideLine);
    }

    for (const wp of world.utilityPipes) {
      const pipeGroup = new THREE.Group();
      const len = wp.width / WORLD_SCALE;
      const rad = wp.radius / WORLD_SCALE;
      const pipeMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rad, rad, len, 14),
        this.mats.waterPipeMat,
      );
      pipeMesh.rotation.z = Math.PI / 2;
      pipeGroup.add(pipeMesh);
      for (const fx of [-len * 0.42, len * 0.42]) {
        const flange = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 1.25, rad * 1.25, 0.25, 12),
          this.mats.darkSteel,
        );
        flange.rotation.z = Math.PI / 2;
        flange.position.x = fx;
        pipeGroup.add(flange);
      }
      pipeGroup.position.set(to3DX(wp.x), to3DY(wp.y), 0.2);
      this.stageGroup.add(pipeGroup);
      this.waterPipeMeshes.set(wp.id, pipeMesh);
    }

    // 4. Stage 4 Trapped Supply Trucks
    for (const tv of world.trappedVehicles) {
      const truck = createTrappedTruck3D(this.mats);
      truck.group.position.set(to3DX(tv.x), to3DY(tv.y), -0.4);
      this.stageGroup.add(truck.group);
      this.trappedTrucks3D.set(tv.id, truck);
    }

    // 5. Stage 3 Concrete Demolition Towers
    for (const blk of world.blocks) {
      const g = createStructureBlock3D(blk, this.mats);
      const core = g.getObjectByName('core') as THREE.Mesh;
      g.position.set(to3DX(blk.x), to3DY(blk.y), 0);
      this.stageGroup.add(g);
      this.blockMeshes.set(blk.id, { group: g, core, baseMat: core.material as THREE.Material });
    }

    // 6. Dig Zone Safety Stakes
    if (world.stage.objectiveKind === 'load_tonnage' || world.stage.objectiveKind === 'trench_and_pipes') {
      const stakeGeo = new THREE.CylinderGeometry(0.07, 0.07, 1.4, 6);
      const flagGeo = new THREE.ConeGeometry(0.32, 0.72, 4);
      flagGeo.rotateZ(-Math.PI / 2);
      const flagMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
      for (const sx of [world.stage.terrainDiggableMinX, Math.min(world.stage.terrainDiggableMaxX, 1500)]) {
        const st = new THREE.Group();
        const pole = new THREE.Mesh(stakeGeo, this.mats.jcbYellow);
        pole.position.y = 0.7;
        const flag = new THREE.Mesh(flagGeo, flagMat);
        flag.position.set(0.35, 1.22, 0);
        st.add(pole, flag);
        st.position.set(to3DX(sx), to3DY(sampleTerrainY(world.terrain, sx)), 2.2);
        this.stageGroup.add(st);
      }
    }

    this.updateDeformableTerrain(world, true);
  }

  private buildBiomeLandmarks(world: WorldState, biome: BiomeSpec3D): void {
    const theme = world.stage.theme;

    // Distant sculpted quarry mesas / alpine peaks / city skyline behind z = -22..-52
    if (theme === 'urban' || theme === 'wrecking') {
      const bldgMat = new THREE.MeshStandardMaterial({
        color: theme === 'urban' ? 0x5c6f82 : 0x4b3b40,
        roughness: 0.85,
        metalness: 0.12,
      });
      const specs = [
        [-42, 16, -28, 7, 18, 6],
        [-28, 21, -34, 9, 26, 8],
        [-12, 15, -30, 6, 17, 6],
        [4, 23, -38, 10, 30, 8],
        [20, 18, -30, 8, 22, 7],
        [36, 22, -35, 9, 28, 8],
        [48, 15, -28, 7, 18, 6],
      ];
      for (const [x, y, z, w, h, d] of specs) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
        m.position.set(x, y - 6, z);
        this.envGroup.add(m);
      }
      // Tall Iconic Yellow Lattice Tower Crane Silhouette Landmark
      const crane = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 24, 1.1), this.mats.jcbYellowDark);
      mast.position.y = 12;
      const jib = new THREE.Mesh(new THREE.BoxGeometry(18, 0.85, 0.85), this.mats.jcbYellow);
      jib.position.set(4, 22.8, 0);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.6), this.mats.darkSteel);
      cab.position.set(0.8, 21.8, 0.8);
      crane.add(mast, jib, cab);
      crane.position.set(14, 0, -18);
      this.envGroup.add(crane);
    } else if (theme === 'nightdam') {
      // Massive Concrete Hydroelectric Dam Spillway Wall & Piers
      const damMat = new THREE.MeshStandardMaterial({
        color: 0x26354a,
        roughness: 0.82,
        metalness: 0.14,
      });
      const damWall = new THREE.Mesh(new THREE.BoxGeometry(120, 28, 8), damMat);
      damWall.position.set(0, 10, -24);
      this.envGroup.add(damWall);

      for (let x = -40; x <= 40; x += 16) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 32, 11), damMat);
        pier.position.set(x, 12, -21);
        this.envGroup.add(pier);
      }

      // 3 Floodlight Towers with Volumetric Light Cones & Warm PointLights
      const coneGeo = new THREE.ConeGeometry(7.5, 22, 16, 1, true);
      coneGeo.translate(0, -11, 0);
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      for (const tx of [-18, 6, 26]) {
        const tower = new THREE.Group();
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.36, 18, 8),
          this.mats.darkSteel,
        );
        pole.position.y = 9;
        const head = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 0.9), this.mats.headlightGlow);
        head.position.set(0, 18.2, 0.4);
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(0, 18, 0.5);
        cone.rotation.x = 0.25;
        tower.add(pole, head, cone);
        tower.position.set(tx, 1.2, -10.5);
        this.envGroup.add(tower);

        const pt = new THREE.PointLight(0xfef08a, 32, 36, 1.6);
        pt.position.set(tx, 16.5, -5);
        this.scene.add(pt);
        this.nightLights.push(pt);
      }
    } else {
      // Quarry / Alpine Rocky Ridge Mesas & Tall Conveyor Landmark
      const ridgeMat = new THREE.MeshStandardMaterial({
        color: theme === 'quarry' ? 0x9b7454 : 0x3b4856,
        roughness: 0.92,
        metalness: 0.04,
      });
      const ridgePts = [
        [-45, -34, 18, 14],
        [-22, -38, 22, 18],
        [4, -36, 26, 22],
        [28, -32, 24, 24],
        [52, -36, 20, 17],
      ];
      for (const [x, z, r, h] of ridgePts) {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), ridgeMat);
        peak.position.set(x, h * 0.5 - 2, z);
        this.envGroup.add(peak);
      }

      if (theme === 'quarry') {
        // Tall Industrial Aggregate Hopper & Conveyor Tower Landmark (deeply grounded legs)
        const conv = new THREE.Group();
        const legGeo = new THREE.CylinderGeometry(0.24, 0.3, 15, 8);
        for (const lx of [-2.2, 2.2]) {
          for (const lz of [-1.8, 1.8]) {
            const leg = new THREE.Mesh(legGeo, this.mats.darkSteel);
            leg.position.set(lx, 5.5, lz);
            conv.add(leg);
          }
        }
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 1.6, 4.2, 12), this.mats.jcbYellowDark);
        silo.position.y = 13.5;
        const belt = new THREE.Mesh(new THREE.BoxGeometry(16, 0.65, 1.2), this.mats.darkSteel);
        belt.position.set(7.5, 11.2, 0);
        belt.rotation.z = -0.42;
        conv.add(silo, belt);
        conv.position.set(16, -0.5, -14);
        this.envGroup.add(conv);
      } else if (theme === 'mountain') {
        // Arched Concrete Mountain Tunnel Portal on East Ridge
        const arch = new THREE.Group();
        const portalWall = new THREE.Mesh(
          new THREE.BoxGeometry(7, 8, 5),
          this.mats.concreteBlockMat,
        );
        portalWall.position.y = 4;
        const mouth = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 2.6, 5.4, 16),
          this.mats.rubber,
        );
        mouth.rotation.z = Math.PI / 2;
        mouth.position.y = 2.4;
        arch.add(portalWall, mouth);
        arch.position.set(to3DX(1475), to3DY(sampleTerrainY(world.terrain, 1475)) - 0.3, -1.6);
        this.envGroup.add(arch);
      }
    }

    // Instanced Perimeter Boulders & Safety Barriers (36 instances with ±15% scale & tint variation)
    const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.05,
      bumpMap: this.textures.rockBump,
      bumpScale: 0.08,
    });
    const instCount = 36;
    const inst = new THREE.InstancedMesh(rockGeo, rockMat, instCount);
    inst.frustumCulled = false;
    const baseTint = new THREE.Color(biome.deepSoilColor).lerp(new THREE.Color(0x88847c), 0.45);
    for (let i = 0; i < instCount; i++) {
      const rx = -46 + ((i * 29.7) % 92);
      const rz = -6.5 - ((i * 7.3) % 15);
      const sc = 0.75 + ((i * 19) % 10) * 0.12;
      _scale.set(sc * 1.25, sc * 0.82, sc);
      _quat.setFromEuler(new THREE.Euler(i * 0.4, i * 1.1, i * 0.2));
      _vA.set(rx, 2.4 + Math.max(0, (-rz - 6) * 0.28), rz);
      _mat4.compose(_vA, _quat, _scale);
      inst.setMatrixAt(i, _mat4);
      _color.copy(baseTint).offsetHSL(0, 0, ((i % 5) - 2) * 0.04);
      inst.setColorAt(i, _color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.envGroup.add(inst);
    this.envInstancedRocks = inst;

    // Stage 4 3D Slanting Rain Streaks
    if (biome.isStorm) {
      const count = 140;
      const pts = new Float32Array(count * 6);
      for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * 68;
        const y = Math.random() * 24;
        const z = -10 + Math.random() * 22;
        pts[i * 6] = x;
        pts[i * 6 + 1] = y;
        pts[i * 6 + 2] = z;
        pts[i * 6 + 3] = x - 0.35;
        pts[i * 6 + 4] = y - 1.3;
        pts[i * 6 + 5] = z;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      this.rainLines = new THREE.LineSegments(
        rainGeo,
        new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35 }),
      );
      this.envGroup.add(this.rainLines);
    }
  }

  private updateDeformableTerrain(world: WorldState, force = false): void {
    // Cheap checksum to skip recomputing normals when terrain hasn't changed
    let sum = 0;
    for (let i = 0; i <= TERRAIN_COLS; i += 2) sum += world.terrain[i];
    if (!force && Math.abs(sum - this.lastTerrainChecksum) < 0.01) return;
    this.lastTerrainChecksum = sum;

    const pos = this.terrainGeo.attributes.position as THREE.BufferAttribute;
    const cols = TERRAIN_COLS + 1;
    for (let rz = 0; rz <= TERRAIN_Z_ROWS; rz++) {
      const zFrac = rz / TERRAIN_Z_ROWS;
      const z = TERRAIN_Z_MIN + zFrac * (TERRAIN_Z_MAX - TERRAIN_Z_MIN);
      for (let cx = 0; cx < cols; cx++) {
        const idx = rz * cols + cx;
        const laneY = to3DY(world.terrain[cx]);
        const baseY = to3DY(world.baseTerrain[cx]);
        let y = laneY;

        if (z < -2.6) {
          // Smoothly blend from excavated trench up into terraced background quarry ridge
          const backT = clamp((-z - 2.6) / 6.0, 0, 1);
          const ridgeLift = Math.max(0, (-z - 6.5) * 0.34);
          const wave = Math.sin(cx * 0.14 + z * 0.25) * 0.55;
          y = lerp(laneY, baseY + 0.55, backT) + ridgeLift + wave * backT;
        } else if (z > 2.4) {
          // Gentle lowered foreground shoulder so deep trenches stay 100% visible!
          const frontT = clamp((z - 2.4) / 4.5, 0, 1);
          y = lerp(laneY, Math.min(laneY, baseY - 0.55), frontT) - frontT * 0.45;
        }
        pos.setY(idx, y);
      }
    }
    pos.needsUpdate = true;
    this.terrainGeo.computeVertexNormals();
  }

  private orientPiston(
    piston: HydraulicPiston3D,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): void {
    _vA.set(ax, ay, az);
    _vB.set(bx, by, bz);
    _vDir.subVectors(_vB, _vA);
    const len = _vDir.length();
    if (len < 0.05) return;
    _vDir.divideScalar(len);
    _quat.setFromUnitVectors(_vUp, _vDir);

    piston.group.position.copy(_vA);
    piston.group.quaternion.copy(_quat);
    piston.barrel.scale.set(1, len * 0.56, 1);
    piston.rod.scale.set(1, len, 1);
  }

  private syncExcavator(world: WorldState): void {
    const ex = world.excavator;
    const rig = this.excavatorRig;

    // Position undercarriage flush on terrain
    rig.root.position.set(to3DX(ex.x), to3DY(ex.y), 0);
    rig.undercarriage.rotation.z = -ex.pitch;

    // Spin track bogies & sprockets proportionally to track distance traveled
    const rollerAngle = -(ex.trackOffset / 25) * 1.6;
    for (const r of rig.trackRollers) {
      r.rotation.z = rollerAngle;
    }

    // True 3D continuous 360-degree cab & boom slew rotation!
    // turretYaw = 0 => +X east; +PI/2 => -Z north; PI => -X west; -PI/2 => +Z south
    rig.turret.rotation.y = ex.turretYaw;

    // Articulated Boom, Stick & Bucket angles (exact match with 2D IK solver!)
    const boomRotZ = -ex.boomAngle;
    const stickRotZ = -ex.stickAngle;
    const bucketRel = lerp(-0.55, 1.55, clamp(ex.bucketCurl, 0, 1));
    const bucketRotZ = -bucketRel;

    rig.boomPivot.rotation.z = boomRotZ;
    rig.stickPivot.rotation.z = stickRotZ;
    rig.bucketPivot.rotation.z = bucketRotZ;

    // Compute exact turret-space joint points for 3D hydraulic cylinder attachments
    const pX = rig.boomPivot.position.x;
    const pY = rig.boomPivot.position.y;
    const pZ = rig.boomPivot.position.z;
    const l1 = 176 / WORLD_SCALE;
    const l2 = 150 / WORLD_SCALE;

    const bCos = Math.cos(boomRotZ);
    const bSin = Math.sin(boomRotZ);
    const elbowX = pX + bCos * l1;
    const elbowY = pY + bSin * l1;

    const sAng = boomRotZ + stickRotZ;
    const sCos = Math.cos(sAng);
    const sSin = Math.sin(sAng);
    const wristX = elbowX + sCos * l2;
    const wristY = elbowY + sSin * l2;

    // Twin Boom-Lift Cylinders (turret front bracket -> mid-boom underside)
    const midBoomX = pX + bCos * (l1 * 0.48) + bSin * 0.45;
    const midBoomY = pY + bSin * (l1 * 0.48) - bCos * 0.45;
    this.orientPiston(rig.liftCylinderL, pX + 0.55, pY - 0.52, pZ + 0.56, midBoomX, midBoomY, pZ + 0.48);
    this.orientPiston(rig.liftCylinderR, pX + 0.55, pY - 0.52, pZ - 0.56, midBoomX, midBoomY, pZ - 0.48);

    // Stick Crowd Cylinder (top boom lug -> upper stick lug)
    const crowdBaseX = pX + bCos * (l1 * 0.46) - bSin * 0.72;
    const crowdBaseY = pY + bSin * (l1 * 0.46) + bCos * 0.72;
    const crowdHeadX = elbowX + sCos * (l2 * 0.14) - sSin * 0.56;
    const crowdHeadY = elbowY + sSin * (l2 * 0.14) + sCos * 0.56;
    this.orientPiston(rig.crowdCylinder, crowdBaseX, crowdBaseY, pZ, crowdHeadX, crowdHeadY, pZ);

    // Bucket Curl Cylinder (along upper dipper stick -> bucket back linkage)
    const curlBaseX = elbowX + sCos * (l2 * 0.3) - sSin * 0.46;
    const curlBaseY = elbowY + sSin * (l2 * 0.3) + sCos * 0.46;
    const backAng = sAng + bucketRotZ + 0.95;
    const curlHeadX = wristX + Math.cos(backAng) * 1.15;
    const curlHeadY = wristY + Math.sin(backAng) * 1.15;
    this.orientPiston(rig.curlCylinder, curlBaseX, curlBaseY, pZ, curlHeadX, curlHeadY, pZ);

    // Dynamic Dirt Mound inside 3D Bucket
    if (ex.bucketDirtMass > 0.15) {
      const fill = clamp(ex.bucketDirtMass / ex.bucketMaxDirt, 0.25, 1);
      rig.bucketDirtMound.visible = true;
      rig.bucketDirtMound.scale.set(0.55 + fill * 0.65, 0.45 + fill * 0.6, 0.8 + fill * 0.35);
    } else {
      rig.bucketDirtMound.visible = false;
    }

    // Rotating amber roof beacon pulse
    const pulse = 0.5 + 0.5 * Math.sin(ex.beaconAngle);
    rig.beaconLight.intensity = 1.0 + pulse * 1.6;
    this.mats.beaconAmber.emissiveIntensity = 1.0 + pulse * 1.8;

    // Damage hit-flash swap
    const flash = ex.hitFlashTimer > 0.06 && Math.floor(ex.hitFlashTimer * 24) % 2 === 0;
    for (const m of rig.bodyMeshes) {
      m.material = flash ? this.mats.hitFlashMat : this.mats.jcbYellow;
    }

    // First-Person vs External Cab Visibility & Live Hydraulic Joystick Animation
    const inFirstPerson = world.phase === 'playing' && this.cameraMode === 'first_person';
    rig.cabOperatorGroup.visible = !inFirstPerson;
    rig.cabGlassMesh.visible = !inFirstPerson;

    const driveTilt = clamp(ex.vx / 230, -1, 1) * 0.34;
    const turnTilt = clamp(-ex.turretTurnRate / 2.05, -1, 1) * 0.42;
    const boomTilt = clamp((ex.boomAngle + 0.85) * 0.45, -0.32, 0.32);
    const curlTilt = (ex.bucketCurl - 0.5) * 0.48;
    rig.joystickLeft.rotation.z = -driveTilt;
    rig.joystickLeft.rotation.x = turnTilt;
    rig.joystickRight.rotation.z = boomTilt;
    rig.joystickRight.rotation.x = curlTilt;

    // Reach Ring & Target Reticle visibility
    const showAim = world.phase === 'playing';
    rig.reachRing.visible = showAim && !inFirstPerson;
    rig.reachRing.position.set(ex.slewVisual * (34 / WORLD_SCALE), 62 / WORLD_SCALE, 0);
    rig.reticle.visible = showAim;
    if (inFirstPerson) {
      const reach3D = Math.abs(ex.targetWorld.x - ex.x) / WORLD_SCALE;
      const exX3 = to3DX(ex.x);
      rig.reticle.position.set(
        exX3 + Math.cos(ex.turretYaw) * reach3D,
        to3DY(ex.targetWorld.y),
        -Math.sin(ex.turretYaw) * reach3D,
      );
      rig.reticle.lookAt(this.camera.position);
    } else {
      rig.reticle.position.set(to3DX(ex.targetWorld.x), to3DY(ex.targetWorld.y), 0.3);
      rig.reticle.rotation.set(0, 0, 0);
    }

    // Hydraulic Slam Shockwave Ring
    if (ex.slamActiveTimer > 0) {
      rig.slamRing.visible = true;
      rig.slamRing.position.set(
        to3DX(ex.joints.bucketTip.x),
        to3DY(ex.joints.bucketTip.y),
        0.5,
      );
      const s = 1.0 + (0.24 - ex.slamActiveTimer) * 9.5;
      rig.slamRing.scale.set(s, s, 1);
      (rig.slamRing.material as THREE.MeshBasicMaterial).opacity = ex.slamActiveTimer * 3.2;
    } else {
      rig.slamRing.visible = false;
    }

    // Refresh world matrices so cabEyeAnchor & cabLookAnchor are exact for First-Person camera
    rig.root.updateMatrixWorld(true);
  }

  private syncWorldEntities(world: WorldState, dt: number): void {
    // 1. Sync Drop Zones (bounce, fill mound, glowing drop beacon)
    for (const dzMesh of this.dropZones3D) {
      const dz = world.dropZones.find((d) => d.id === dzMesh.id);
      if (!dz) continue;
      dzMesh.bodyGroup.position.y = -dz.bounceOffset / WORLD_SCALE;

      if (dzMesh.fillMound) {
        const fill = clamp(world.tonnageDelivered / Math.max(1, dz.requiredCount), 0, 1);
        dzMesh.fillMound.visible = fill > 0.02;
        dzMesh.fillMound.scale.set(0.95, 0.15 + fill * 0.95, 0.72);
      }

      if (dzMesh.cradleFrame) {
        const mat = dzMesh.cradleFrame.material as THREE.MeshStandardMaterial;
        const done = dz.filledCount >= dz.requiredCount;
        mat.color.setHex(done ? 0x34d399 : 0xf5b800);
        mat.emissive.setHex(done ? 0x10b981 : 0xf5b800);
      }

      const carryingValid =
        world.phase === 'playing' &&
        ((world.excavator.bucketDirtMass > 0.25 && dz.acceptedKinds.includes('dirt_clod')) ||
          world.props.some((p) => p.captured && dz.acceptedKinds.includes(p.kind))) &&
        (dz.kind === 'pipe_cradle' || dz.kind === 'truss_slot'
          ? dz.filledCount < dz.requiredCount
          : true);

      dzMesh.highlightBeacon.visible = carryingValid;
      if (carryingValid) {
        dzMesh.highlightBeacon.position.y =
          dz.height / WORLD_SCALE + 2.4 + Math.sin(world.ambientClock * 6) * 0.4;
        dzMesh.highlightBeacon.rotation.y += dt * 2.4;
      }
    }

    // 2. Sync Props (boulders, dirt clods, culvert pipes, steel trusses, scrap)
    const activePropIds = new Set<number>();
    for (const p of world.props) {
      if (p.scored) continue;
      activePropIds.add(p.id);
      let mesh = this.propMeshes.get(p.id);
      if (!mesh) {
        mesh = createPropMesh3D(p.kind, this.mats);
        this.stageGroup.add(mesh);
        this.propMeshes.set(p.id, mesh);
      }
      mesh.position.set(to3DX(p.x), to3DY(p.y), p.captured ? 0.15 : 0);
      mesh.rotation.z = -p.angle;
    }
    for (const [id, mesh] of this.propMeshes) {
      if (!activePropIds.has(id)) {
        this.stageGroup.remove(mesh);
        this.propMeshes.delete(id);
      }
    }

    // 3. Sync Stage 3 Concrete Structure Blocks
    for (const blk of world.blocks) {
      const entry = this.blockMeshes.get(blk.id);
      if (!entry) continue;
      if (blk.demolished) {
        entry.group.visible = false;
        continue;
      }
      entry.group.visible = true;
      entry.group.position.set(to3DX(blk.x), to3DY(blk.y), 0);
      entry.group.rotation.z = -blk.angle;
      entry.core.material = blk.hitFlash > 0.02 ? this.mats.hitFlashMat : entry.baseMat;
    }

    // 4. Sync Stage 4 & 5 Rolling Boulder Hazards & Telegraphs
    const activeHazIds = new Set<number>();
    for (const h of world.hazards) {
      if (!h.active) continue;
      activeHazIds.add(h.id);
      let entry = this.hazardMeshes.get(h.id);
      if (!entry) {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(h.radius / WORLD_SCALE, 0),
          new THREE.MeshStandardMaterial({
            color: 0x52525b,
            emissive: 0x7f1d1d,
            emissiveIntensity: 0.45,
            roughness: 0.85,
          }),
        );
        rock.castShadow = true;

        const warning = new THREE.Group();
        const tri = new THREE.Mesh(
          new THREE.ConeGeometry(1.1, 1.8, 3),
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xdc2626,
            emissiveIntensity: 1.6,
          }),
        );
        warning.add(tri);
        this.stageGroup.add(rock, warning);
        entry = { rock, warning };
        this.hazardMeshes.set(h.id, entry);
      }
      if (h.telegraphTimer > 0) {
        entry.rock.visible = false;
        entry.warning.visible = true;
        entry.warning.position.set(
          to3DX(Math.min(1510, h.spawnX - 35)),
          to3DY(h.spawnY - 55) + Math.sin(world.ambientClock * 14) * 0.25,
          1.2,
        );
        entry.warning.rotation.y += dt * 4;
      } else {
        entry.warning.visible = false;
        entry.rock.visible = true;
        entry.rock.position.set(to3DX(h.x), to3DY(h.y), 0);
        entry.rock.rotation.z = -h.angle;
      }
    }
    for (const [id, entry] of this.hazardMeshes) {
      if (!activeHazIds.has(id)) {
        this.stageGroup.remove(entry.rock, entry.warning);
        this.hazardMeshes.delete(id);
      }
    }

    // 5. Sync Trapped Supply Trucks (Stage 4)
    for (const tv of world.trappedVehicles) {
      const entry = this.trappedTrucks3D.get(tv.id);
      if (!entry) continue;
      const bodyMat = entry.body.material as THREE.MeshStandardMaterial;
      const beaconMat = entry.beacon.material as THREE.MeshStandardMaterial;
      if (tv.rescued) {
        bodyMat.color.setHex(0x10b981);
        beaconMat.color.setHex(0x6ee7b7);
        beaconMat.emissive.setHex(0x10b981);
      } else {
        const flash = Math.sin(world.ambientClock * 10) > 0;
        beaconMat.emissiveIntensity = flash ? 2.2 : 0.4;
      }
    }

    // 6. Sync Zero-GC InstancedMesh 3D Particles
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = world.particles[i];
      if (!p || !p.active) {
        _scale.set(0, 0, 0);
        _vA.set(0, -100, 0);
        _mat4.compose(_vA, _quat.identity(), _scale);
        this.particleInstanced.setMatrixAt(i, _mat4);
        continue;
      }
      const s = (p.size / 14) * clamp(p.alpha + 0.25, 0.2, 1.1);
      _vA.set(to3DX(p.x), to3DY(p.y), ((i % 7) - 3) * 0.28);
      _scale.set(s, s, s);
      _quat.setFromEuler(new THREE.Euler(i + world.ambientClock * 3, i * 0.7, 0));
      _mat4.compose(_vA, _quat, _scale);
      this.particleInstanced.setMatrixAt(i, _mat4);
      _color.set(p.color);
      this.particleInstanced.setColorAt(i, _color);
    }
    this.particleInstanced.instanceMatrix.needsUpdate = true;
    if (this.particleInstanced.instanceColor) {
      this.particleInstanced.instanceColor.needsUpdate = true;
    }

    // 7. Animate Storm Rain Streaks (Stage 4)
    if (this.rainLines) {
      const attr = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i += 2) {
        let y = attr.getY(i) - dt * 24;
        let x = attr.getX(i) - dt * 6;
        if (y < -2) {
          y += 26;
          x += 6.5;
        }
        attr.setXY(i, x, y);
        attr.setXY(i + 1, x - 0.35, y - 1.3);
      }
      attr.needsUpdate = true;
    }
  }

  private updateCamera(world: WorldState, dt: number): void {
    const ex = world.excavator;
    const exX = to3DX(ex.x);
    const exY = to3DY(ex.y);
    const camCenterX = to3DX(world.cameraX);

    const isFirstPerson = world.phase === 'playing' && this.cameraMode === 'first_person';
    const targetFov =
      world.phase === 'title'
        ? 44
        : isFirstPerson
          ? 72
          : this.cameraMode === 'third_person'
            ? 50
            : 42;
    const targetNear = isFirstPerson ? 0.12 : 0.35;

    let projDirty = false;
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.05) {
      this.camera.fov = nextFov;
      projDirty = true;
    }
    if (Math.abs(this.camera.near - targetNear) > 0.01) {
      this.camera.near = targetNear;
      projDirty = true;
    }
    if (projDirty) {
      this.camera.updateProjectionMatrix();
    }

    // Squared trauma camera shake
    const shakeMag = world.trauma * world.trauma * (isFirstPerson ? 0.24 : 0.72);
    const sx = shakeMag > 0.005 ? Math.sin(world.ambientClock * 68) * shakeMag : 0;
    const sy = shakeMag > 0.005 ? Math.cos(world.ambientClock * 83) * shakeMag * 0.8 : 0;

    if (isFirstPerson) {
      // First-Person Operator Cab Seat: lock cleanly to cabEyeAnchor so 360-deg turns never clip pillars
      this.excavatorRig.cabEyeAnchor.getWorldPosition(_vEye);
      this.excavatorRig.cabLookAnchor.getWorldPosition(_vCabLook);

      // Look straight out the front windshield along true 360-deg turret yaw,
      // blending ONLY vertical pitch gently toward bucket height
      const tipY = to3DY(ex.joints.bucketTip.y);
      const desiredLookX = _vCabLook.x;
      const desiredLookY = lerp(_vCabLook.y, tipY + 0.35, 0.32);
      const desiredLookZ = _vCabLook.z;

      this.camPos.copy(_vEye);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, desiredLookX, 24, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, desiredLookY, 18, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, desiredLookZ, 24, dt);

      this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
      this.camera.lookAt(this.camLook);
      return;
    }

    let targetPosX = camCenterX;
    let targetPosY = 10.5;
    let targetPosZ = 28.5;
    let targetLookX = camCenterX;
    let targetLookY = 3.1;
    let targetLookZ = 0;

    if (world.phase === 'title') {
      // Hero 3/4 Live Diorama Camera keeping upper-left sky clear behind the title briefing card
      const sway = Math.sin(world.ambientClock * 0.45) * 1.2;
      targetPosX = exX - 5.2 + sway;
      targetPosY = exY + 7.2;
      targetPosZ = 25.8 + Math.cos(world.ambientClock * 0.38) * 1.0;
      targetLookX = exX - 1.6;
      targetLookY = exY + 4.3;
      targetLookZ = -0.8;
    } else if (this.cameraMode === 'third_person') {
      // Third-Person Behind-the-Shoulder Chase Camera following 180-deg turret slew
      const aspectBoost = this.camera.aspect < 1.0 ? 5.5 : 0;
      const slew = ex.slewVisual;
      targetPosX = exX - slew * 9.8;
      targetPosY = exY + 6.4 + aspectBoost * 0.25;
      targetPosZ = 14.2 + aspectBoost;
      targetLookX = exX + slew * 5.8;
      targetLookY = exY + 2.35;
      targetLookZ = -0.2;
    } else {
      // Precision Elevated Side Construction View (full-stage overview)
      const aspectBoost = this.camera.aspect < 1.0 ? 8.5 : 0;
      targetPosX = camCenterX + 1.4;
      targetPosY = exY + 9.0 + aspectBoost * 0.22;
      targetPosZ = 27.5 + aspectBoost;
      targetLookX = camCenterX - 0.4;
      targetLookY = exY + 2.9;
      targetLookZ = -0.4;
    }

    const lambda = world.phase === 'title' ? 3.5 : 5.8;
    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, targetPosX, lambda, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, targetPosY, lambda, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, targetPosZ, lambda, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, targetLookX, lambda + 1, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, targetLookY, lambda + 1, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, targetLookZ, lambda + 1, dt);

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }

  public syncAndRender(world: WorldState, dt: number): void {
    if (this.disposed) return;
    if (world.stage.id !== this.activeStageId) {
      this.rebuildStageScene(world);
    }

    this.updateDeformableTerrain(world);
    this.syncExcavator(world);
    this.syncWorldEntities(world, dt);
    this.updateCamera(world, dt);

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.textures.dispose();
    this.mats.dispose();
    this.terrainGeo.dispose();
    this.terrainMat.dispose();
    this.skirtMesh.geometry.dispose();
    this.particleInstanced.geometry.dispose();
    (this.particleInstanced.material as THREE.Material).dispose();
    if (this.envInstancedRocks) {
      this.envInstancedRocks.geometry.dispose();
      (this.envInstancedRocks.material as THREE.Material).dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
