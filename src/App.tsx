import { useCallback, useEffect, useRef, useState } from 'react';
import { PlayingHud } from './components/PlayingHud';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { SoundEngine } from './game/audio';
import { clamp, computeFirstPersonTurnRate } from './game/kinematics';
import { ExcavatorScene3D } from './game/scene3d/engine3d';
import type { CameraMode3D } from './game/scene3d/engine3d';
import {
  buildEndRunSnapshot,
  buildHudSnapshot,
  createWorld,
  stepWorld,
} from './game/simulation';
import type { SimEvents } from './game/simulation';
import {
  STAGES,
  calculateStarRating,
  loadProgress,
  saveStageVictoryProgress,
} from './game/stages';
import type { ProgressPersistence } from './game/stages';
import type {
  EndRunSnapshot,
  GamePhase,
  HudSnapshot,
  InputState,
  WorldState,
} from './game/types';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

function getInitialStageParam(): number {
  if (typeof window === 'undefined') return 0;
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get('stage'));
  if (Number.isInteger(raw) && raw >= 1 && raw <= STAGES.length) {
    return raw - 1;
  }
  return 0;
}

function syncBodyDatasetState(phase: GamePhase): void {
  if (typeof document === 'undefined') return;
  const mapped =
    phase === 'victory' || phase === 'defeat' ? 'gameover' : phase;
  document.body.dataset.state = mapped;
}

export default function App() {
  const autostart = shouldAutostart();
  const initialStage = getInitialStageParam();
  const initialPhase: GamePhase = autostart ? 'playing' : 'title';

  const [selectedStage, setSelectedStage] = useState<number>(initialStage);
  const [progress, setProgress] = useState<ProgressPersistence>(() => loadProgress());
  const [phase, setPhase] = useState<GamePhase>(initialPhase);
  const [muted, setMuted] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<CameraMode3D>('third_person');
  const [endSnapshot, setEndSnapshot] = useState<EndRunSnapshot | null>(null);
  const [webglLost, setWebglLost] = useState<boolean>(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const scene3dRef = useRef<ExcavatorScene3D | null>(null);
  const worldRef = useRef<WorldState>(createWorld(initialStage, initialPhase));
  const soundRef = useRef<SoundEngine | null>(null);
  const progressRef = useRef<ProgressPersistence>(progress);
  progressRef.current = progress;

  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(worldRef.current));

  const keysRef = useRef<Set<string>>(new Set());
  const mouseLeftRef = useRef<boolean>(false);
  const mouseRightRef = useRef<boolean>(false);
  const dumpPulseRef = useRef<number>(0);
  const slamQueuedRef = useRef<boolean>(false);
  const touchStateRef = useRef({ left: false, right: false, scoop: false, dump: false });
  const pointerWorldRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 840,
    y: 490,
    active: false,
  });
  const pointerNdcRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const fpReachRef = useRef<number>(225);

  const getSound = useCallback((): SoundEngine => {
    if (!soundRef.current) {
      soundRef.current = new SoundEngine();
    }
    return soundRef.current;
  }, []);

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    mouseLeftRef.current = false;
    mouseRightRef.current = false;
    dumpPulseRef.current = 0;
    slamQueuedRef.current = false;
    touchStateRef.current = { left: false, right: false, scoop: false, dump: false };
  }, []);

  const startStage = useCallback(
    (stageIdx: number) => {
      const sound = getSound();
      sound.unlock();
      clearInputs();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const fresh = createWorld(stageIdx, 'playing');
      worldRef.current = fresh;
      setSelectedStage(stageIdx);
      setEndSnapshot(null);
      setPhase('playing');
      syncBodyDatasetState('playing');
      setHud(buildHudSnapshot(fresh));
    },
    [clearInputs, getSound],
  );

  const handleSelectStageOnTitle = useCallback((stageIdx: number) => {
    setSelectedStage(stageIdx);
    const preview = createWorld(stageIdx, 'title');
    worldRef.current = preview;
    setHud(buildHudSnapshot(preview));
  }, []);

  const handlePause = useCallback(() => {
    const w = worldRef.current;
    if (w.phase !== 'playing') return;
    w.phase = 'paused';
    clearInputs();
    getSound().stopLoops();
    setPhase('paused');
    syncBodyDatasetState('paused');
  }, [clearInputs, getSound]);

  const handleResume = useCallback(() => {
    const w = worldRef.current;
    if (w.phase !== 'paused') return;
    clearInputs();
    getSound().unlock();
    w.phase = 'playing';
    setPhase('playing');
    syncBodyDatasetState('playing');
  }, [clearInputs, getSound]);

  const handleRestart = useCallback(() => {
    startStage(worldRef.current.stageIndex);
  }, [startStage]);

  const handleNextStage = useCallback(() => {
    const nextIdx = Math.min(STAGES.length - 1, worldRef.current.stageIndex + 1);
    startStage(nextIdx);
  }, [startStage]);

  const handleMainMenu = useCallback(() => {
    clearInputs();
    getSound().stopLoops();
    const idx = worldRef.current.stageIndex;
    const titleWorld = createWorld(idx, 'title');
    worldRef.current = titleWorld;
    setEndSnapshot(null);
    setPhase('title');
    syncBodyDatasetState('title');
    setHud(buildHudSnapshot(titleWorld));
  }, [clearInputs, getSound]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = getSound().toggleMute();
    setMuted(nextMuted);
  }, [getSound]);

  const handleSelectCamera = useCallback((mode: CameraMode3D) => {
    if (!scene3dRef.current) return;
    const next = scene3dRef.current.setCameraMode(mode);
    // Reset mouse edge-turn state on camera switch so view never drifts unintentionally
    pointerNdcRef.current.x = 0;
    pointerNdcRef.current.active = false;
    setCameraMode(next);
  }, []);

  const handleCycleCamera = useCallback(() => {
    if (!scene3dRef.current) return;
    const next = scene3dRef.current.cycleCameraMode();
    pointerNdcRef.current.x = 0;
    pointerNdcRef.current.active = false;
    setCameraMode(next);
  }, []);

  const handleTouchInput = useCallback(
    (action: 'left' | 'right' | 'scoop' | 'dump' | 'slam', pressed: boolean) => {
      getSound().unlock();
      if (action === 'slam') {
        if (pressed) slamQueuedRef.current = true;
        return;
      }
      touchStateRef.current[action] = pressed;
    },
    [getSound],
  );

  // Sync initial body dataset state on mount
  useEffect(() => {
    syncBodyDatasetState(initialPhase);
  }, [initialPhase]);

  // Ref-stable callbacks for the render loop & global keyboard handler
  const actionsRef = useRef({
    startStage,
    handlePause,
    handleResume,
    handleRestart,
    handleNextStage,
    handleToggleMute,
    handleSelectCamera,
    handleCycleCamera,
  });
  actionsRef.current = {
    startStage,
    handlePause,
    handleResume,
    handleRestart,
    handleNextStage,
    handleToggleMute,
    handleSelectCamera,
    handleCycleCamera,
  };

  // Global keyboard & focus-loss hygiene
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const w = worldRef.current;

      if (code === 'KeyM' && !e.repeat) {
        actionsRef.current.handleToggleMute();
        return;
      }

      if (w.phase === 'playing' && !e.repeat) {
        if (code === 'KeyC' || code === 'KeyV') {
          actionsRef.current.handleCycleCamera();
          return;
        }
        if (code === 'Digit1') {
          actionsRef.current.handleSelectCamera('first_person');
          return;
        }
        if (code === 'Digit2') {
          actionsRef.current.handleSelectCamera('third_person');
          return;
        }
        if (code === 'Digit3') {
          actionsRef.current.handleSelectCamera('side_view');
          return;
        }
      }

      if (w.phase === 'title') {
        if ((code === 'Enter' || code === 'Space') && !e.repeat) {
          e.preventDefault();
          actionsRef.current.startStage(w.stageIndex);
        }
        return;
      }

      if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
        e.preventDefault();
        if (w.phase === 'playing') actionsRef.current.handlePause();
        else if (w.phase === 'paused') actionsRef.current.handleResume();
        return;
      }

      if (code === 'KeyR' && !e.repeat && (w.phase === 'playing' || w.phase === 'paused')) {
        e.preventDefault();
        actionsRef.current.handleRestart();
        return;
      }

      if ((w.phase === 'victory' || w.phase === 'defeat') && code === 'Enter' && !e.repeat) {
        e.preventDefault();
        if (w.phase === 'victory' && w.stageIndex < STAGES.length - 1) {
          actionsRef.current.handleNextStage();
        } else {
          actionsRef.current.handleRestart();
        }
        return;
      }

      if (w.phase !== 'playing') return;

      if (
        code === 'Space' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown'
      ) {
        e.preventDefault();
      }

      if (code === 'KeyF' && !e.repeat) {
        slamQueuedRef.current = true;
      }
      if ((code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight') && !e.repeat) {
        dumpPulseRef.current = 0.42;
      }
      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onFocusLoss = () => {
      keysRef.current.clear();
      mouseLeftRef.current = false;
      mouseRightRef.current = false;
      dumpPulseRef.current = 0;
      touchStateRef.current = { left: false, right: false, scoop: false, dump: false };
    };

    const onVisibilityChange = () => {
      if (document.hidden) onFocusLoss();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onFocusLoss);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onFocusLoss);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Isolated Three.js WebGL Mount + ResizeObserver + Paced 3D Loop (mounted ONCE)
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene3d = new ExcavatorScene3D(mount);
    scene3dRef.current = scene3d;
    const canvas = scene3d.getDomElement();

    const ro = new ResizeObserver(() => {
      scene3d.resize(
        mount.clientWidth || window.innerWidth,
        mount.clientHeight || window.innerHeight,
      );
    });
    ro.observe(mount);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };

    const updatePointerFromEvent = (clientX: number, clientY: number) => {
      const ndc = scene3d.clientToNdc(clientX, clientY);
      if (ndc) {
        pointerNdcRef.current.x = ndc.x;
        pointerNdcRef.current.y = ndc.y;
        pointerNdcRef.current.active = true;
      }
      const wp = scene3d.screenToWorld(
        clientX,
        clientY,
        worldRef.current,
        fpReachRef.current,
      );
      if (!wp) return;
      pointerWorldRef.current.x = wp.x;
      pointerWorldRef.current.y = wp.y;
      pointerWorldRef.current.active = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromEvent(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      pointerNdcRef.current.x = 0;
    };

    const onWheel = (e: WheelEvent) => {
      if (scene3d.cameraMode !== 'first_person' || worldRef.current.phase !== 'playing') {
        return;
      }
      e.preventDefault();
      fpReachRef.current = clamp(fpReachRef.current - e.deltaY * 0.25, 115, 310);
    };

    const onPointerDown = (e: PointerEvent) => {
      getSound().unlock();
      updatePointerFromEvent(e.clientX, e.clientY);
      if (e.button === 2) {
        mouseRightRef.current = true;
        dumpPulseRef.current = 0.45;
      } else if (e.button === 0) {
        mouseLeftRef.current = true;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) {
        mouseRightRef.current = false;
      } else if (e.button === 0) {
        mouseLeftRef.current = false;
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', onContextMenu);

    const simEvents: SimEvents = {
      onDig: (intensity) => getSound().playDig(intensity),
      onScoop: () => getSound().playScoop(),
      onDump: () => getSound().playDump(),
      onScore: () => getSound().playScore(),
      onSlam: () => getSound().playSlam(),
      onSmash: (destroyed) => getSound().playSmash(destroyed),
      onDamage: () => getSound().playDamage(),
      onWarning: () => getSound().playWarning(),
      onRescue: () => getSound().playRescue(),
      onVictory: () => {
        const sound = getSound();
        sound.stopLoops();
        sound.playVictory();
        const w = worldRef.current;
        const stars = calculateStarRating({
          timeRemaining: w.timeRemaining,
          timeLimit: w.stage.timeLimitSec,
          integrity: w.excavator.integrity,
          maxIntegrity: w.excavator.maxIntegrity,
        });
        const prevBest = progressRef.current.bestScores[w.stageIndex] ?? 0;
        const snap = buildEndRunSnapshot(w, prevBest);
        const updated = saveStageVictoryProgress(
          progressRef.current,
          w.stageIndex,
          w.score,
          stars,
        );
        progressRef.current = updated;
        setProgress(updated);
        setEndSnapshot(snap);
        setPhase('victory');
        syncBodyDatasetState('victory');
        setHud(buildHudSnapshot(w));
      },
      onDefeat: () => {
        const sound = getSound();
        sound.stopLoops();
        sound.playDefeat();
        const w = worldRef.current;
        const prevBest = progressRef.current.bestScores[w.stageIndex] ?? 0;
        const snap = buildEndRunSnapshot(w, prevBest);
        setEndSnapshot(snap);
        setPhase('defeat');
        syncBodyDatasetState('defeat');
        setHud(buildHudSnapshot(w));
      },
    };

    let active = true;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    // Software-WebGL GPU completion fence pacing (per threejs/SKILL.md)
    const afterDraw = (cb: () => void) => {
      if (!active) return;
      const gl = scene3d.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (!active) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timeoutId = window.setTimeout(cb, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (!active) return;
      const now = performance.now();
      const elapsedSec = Math.min(0.12, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (dumpPulseRef.current > 0) {
        dumpPulseRef.current = Math.max(0, dumpPulseRef.current - elapsedSec);
      }

      const keys = keysRef.current;
      const touch = touchStateRef.current;
      const world = worldRef.current;
      const isFirstPerson = scene3d.cameraMode === 'first_person' && world.phase === 'playing';

      if (isFirstPerson) {
        const reachDelta = ((keys.has('KeyL') ? 1 : 0) - (keys.has('KeyJ') ? 1 : 0)) * 200 * elapsedSec;
        if (reachDelta !== 0) {
          fpReachRef.current = clamp(fpReachRef.current + reachDelta, 115, 310);
        }
      }

      const fpKeyTurn =
        (keys.has('KeyD') || keys.has('ArrowRight') || touch.right ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') || keys.has('KeyQ') || touch.left ? 1 : 0);
      const fpTurnInput = isFirstPerson
        ? computeFirstPersonTurnRate(
            pointerNdcRef.current.x,
            fpKeyTurn,
            pointerNdcRef.current.active,
          )
        : 0;
      const fpDriveForward = isFirstPerson
        ? (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0)
        : 0;
      const fpAimY = isFirstPerson
        ? world.excavator.y - 60 - pointerNdcRef.current.y * 205
        : undefined;

      const input: InputState = {
        left: keys.has('KeyA') || keys.has('ArrowLeft') || touch.left,
        right: keys.has('KeyD') || keys.has('ArrowRight') || touch.right,
        armUp: isFirstPerson
          ? keys.has('KeyI')
          : keys.has('KeyW') || keys.has('ArrowUp') || keys.has('KeyI'),
        armDown: isFirstPerson
          ? keys.has('KeyK')
          : keys.has('KeyS') || keys.has('ArrowDown') || keys.has('KeyK'),
        armIn: keys.has('KeyJ'),
        armOut: keys.has('KeyL'),
        scoopHeld: mouseLeftRef.current || keys.has('Space') || touch.scoop,
        dumpHeld:
          mouseRightRef.current ||
          keys.has('KeyE') ||
          keys.has('ShiftLeft') ||
          keys.has('ShiftRight') ||
          touch.dump ||
          dumpPulseRef.current > 0,
        slamJustPressed: slamQueuedRef.current,
        mouseWorldX: pointerWorldRef.current.x,
        mouseWorldY: pointerWorldRef.current.y,
        mouseActive: isFirstPerson ? pointerNdcRef.current.active : pointerWorldRef.current.active,
        firstPersonMode: isFirstPerson,
        turnInput: fpTurnInput,
        fpDriveForward,
        fpAimY,
        fpReach: fpReachRef.current,
      };
      slamQueuedRef.current = false;

      // Sub-step physics safely if software WebGL yields 80ms between draws
      let remaining = elapsedSec;
      while (remaining > 0.0001) {
        const sub = Math.min(remaining, 0.033);
        stepWorld(world, input, sub, simEvents);
        input.slamJustPressed = false;
        remaining -= sub;
      }

      scene3d.syncAndRender(world, elapsedSec);

      if (soundRef.current) {
        soundRef.current.updateEngineHum(
          world.phase === 'playing',
          Math.max(Math.abs(world.excavator.vx) / 230, Math.abs(world.excavator.turretTurnRate) / 2.2),
        );
      }

      // Throttle HUD React updates to <= 10Hz
      hudTimer += elapsedSec;
      if (hudTimer >= 0.1 && world.phase === 'playing') {
        hudTimer = 0;
        setHud(buildHudSnapshot(world));
      }

      if (scene3d.isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      soundRef.current?.stopLoops();
      scene3d.dispose();
      scene3dRef.current = null;
    };
  }, [getSound]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#14171B]">
      {/* Isolated Three.js WebGL Mount Sibling */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {webglLost && (
        <div
          role="alert"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#14171B]/95 p-6 text-center"
        >
          <div className="max-w-sm bg-[#1C2128] border border-[#343C47] rounded-md p-6">
            <h2 className="font-display text-2xl font-bold text-[#F5B800] uppercase">
              3D Graphics Context Paused
            </h2>
            <p className="mt-2 text-sm text-[#CBD5E1]">
              WebGL context was interrupted. Waiting for restoration or reload to resume your shift.
            </p>
          </div>
        </div>
      )}

      {/* State-Driven Game Shell Overlays */}
      {phase === 'title' && (
        <TitleOverlay
          selectedStage={selectedStage}
          progress={progress}
          muted={muted}
          onSelectStage={handleSelectStageOnTitle}
          onStart={() => startStage(selectedStage)}
          onToggleMute={handleToggleMute}
        />
      )}

      {phase === 'playing' && (
        <PlayingHud
          hud={hud}
          muted={muted}
          cameraMode={cameraMode}
          onToggleMute={handleToggleMute}
          onSelectCamera={handleSelectCamera}
          onPause={handlePause}
          onRestart={handleRestart}
          onTouchInput={handleTouchInput}
        />
      )}

      <StatusModal
        phase={phase}
        stageCode={hud.stageCode}
        stageTitle={hud.stageTitle}
        endSnapshot={endSnapshot}
        onResume={handleResume}
        onRestart={handleRestart}
        onNextStage={handleNextStage}
        onMainMenu={handleMainMenu}
      />
    </main>
  );
}
