import React from 'react';
import type { CameraMode3D } from '../game/scene3d/engine3d';
import type { HudSnapshot } from '../game/types';

interface PlayingHudProps {
  hud: HudSnapshot;
  muted: boolean;
  cameraMode: CameraMode3D;
  onToggleMute: () => void;
  onSelectCamera: (mode: CameraMode3D) => void;
  onPause: () => void;
  onRestart: () => void;
  onTouchInput: (
    action: 'left' | 'right' | 'scoop' | 'dump' | 'slam',
    pressed: boolean,
  ) => void;
}

const CAMERA_OPTIONS: { mode: CameraMode3D; shortLabel: string; label: string; keyHint: string }[] = [
  { mode: 'first_person', shortLabel: '1st', label: 'First Person View', keyHint: '1' },
  { mode: 'third_person', shortLabel: '3rd', label: 'Third Person View', keyHint: '2' },
  { mode: 'side_view', shortLabel: 'Side', label: 'Side View', keyHint: '3' },
];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export const PlayingHud: React.FC<PlayingHudProps> = ({
  hud,
  muted,
  cameraMode,
  onToggleMute,
  onSelectCamera,
  onPause,
  onRestart,
  onTouchInput,
}) => {
  const lowTime = hud.timeRemaining <= 20;

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5"
      role="region"
      aria-label="Active Shift HUD"
    >
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Objective Progress & Machine Integrity */}
        <div
          className="bg-[#15191F]/90 border border-[#323A45] rounded-md px-3 py-2 sm:px-4 sm:py-3 shadow-[0_6px_20px_rgba(0,0,0,0.45)] min-w-0 sm:min-w-[265px] max-w-[54vw] sm:max-w-none"
          data-testid="hud-objective"
        >
          <div className="text-[10px] sm:text-[11px] text-[#94A3B8] tracking-wider uppercase font-mono-tabular truncate">
            {hud.stageCode} · {hud.stageTitle}
          </div>

          <div className="mt-1 flex items-baseline gap-2.5 sm:gap-3">
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-[#F5B800] uppercase whitespace-nowrap">
                {hud.objectiveLabel}
              </div>
              <div className="font-display text-2xl sm:text-4xl font-extrabold leading-none text-[#F8FAFC] font-mono-tabular hud-text-stroke whitespace-nowrap">
                {hud.objectiveCurrent}
                <span className="text-base sm:text-xl text-[#94A3B8] font-semibold">
                  /{hud.objectiveTarget}
                  {hud.objectiveLabel === 'TRUCK LOAD' ? 'T' : ''}
                </span>
              </div>
            </div>

            {hud.secondaryLabel && (
              <div className="pl-2.5 sm:pl-3 border-l border-[#2E3640]">
                <div className="text-[10px] font-semibold tracking-wider text-[#CBD5E1] uppercase whitespace-nowrap">
                  {hud.secondaryLabel}
                </div>
                <div className="font-display text-xl sm:text-3xl font-bold leading-none text-[#E2E8F0] font-mono-tabular whitespace-nowrap">
                  {hud.secondaryCurrent}
                  <span className="text-xs sm:text-sm text-[#94A3B8]">
                    /{hud.secondaryTarget}
                    {hud.secondaryLabel === 'TRENCH DUG' ? '%' : 'T'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Smooth objective progress bar */}
          <div className="mt-2 h-2 w-full bg-[#0E1115] rounded-sm overflow-hidden border border-[#2A313A]">
            <div
              className="h-full bg-[#F5B800] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0.02, hud.progressRatio)})` }}
            />
          </div>

          {/* Machine Integrity Armor Sockets (3 states: Full, Critical, Empty) */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Machine Integrity ${hud.integrity} of ${hud.maxIntegrity}`}>
              <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#94A3B8] mr-0.5 sm:mr-1">
                HULL
              </span>
              {Array.from({ length: hud.maxIntegrity }).map((_, i) => {
                const filled = i < hud.integrity;
                const critical = filled && hud.integrity <= 2;
                return (
                  <svg
                    key={i}
                    viewBox="0 0 20 20"
                    className="w-3.5 h-3.5 sm:w-[18px] sm:h-[18px]"
                    aria-hidden="true"
                  >
                    <polygon
                      points="10,1 18,5.5 18,14.5 10,19 2,14.5 2,5.5"
                      fill={
                        !filled
                          ? '#101318'
                          : critical
                            ? '#EF4444'
                            : '#F5B800'
                      }
                      stroke={filled ? '#111418' : '#3C4654'}
                      strokeWidth="1.8"
                    />
                    {filled && (
                      <polygon
                        points="10,4 15,6.8 15,10 5,10 5,6.8"
                        fill="#FFFFFF"
                        fillOpacity="0.28"
                      />
                    )}
                    {critical && (
                      <path d="M8,6 L11,10 L9,14" stroke="#111418" strokeWidth="1.6" fill="none" />
                    )}
                  </svg>
                );
              })}
            </div>

            <span
              className={`hidden sm:inline font-mono-tabular text-[10px] font-bold tracking-wider uppercase whitespace-nowrap ${
                hud.slamReady ? 'text-[#34D399]' : 'text-[#64748B]'
              }`}
            >
              SLAM [F] {hud.slamReady ? 'READY' : 'RECHARGE'}
            </span>
          </div>
        </div>

        {/* Top-Right: Shift Timer, Score & Utility Icon Buttons */}
        <div className="flex flex-col sm:flex-row items-end sm:items-start gap-1.5 sm:gap-3 shrink-0">
          <div
            className="bg-[#15191F]/90 border border-[#323A45] rounded-md px-2.5 py-1.5 sm:px-4 sm:py-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.45)] flex items-center gap-2.5 sm:gap-4"
            data-testid="hud-score"
          >
            <div className="text-right">
              <div className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase whitespace-nowrap">
                CLOCK
              </div>
              <div
                className={`font-mono-tabular text-base sm:text-2xl font-bold leading-none whitespace-nowrap ${
                  lowTime ? 'text-[#EF4444]' : 'text-[#F8FAFC]'
                }`}
              >
                {formatClock(hud.timeRemaining)}
              </div>
            </div>
            <div className="h-6 sm:h-7 w-px bg-[#2C343F]" aria-hidden="true" />
            <div className="text-right">
              <div className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase whitespace-nowrap">
                {hud.combo >= 2 ? `SCORE ×${hud.combo}` : 'SCORE'}
              </div>
              <div className="font-mono-tabular text-base sm:text-2xl font-bold leading-none text-[#F5B800] whitespace-nowrap">
                {hud.score}
              </div>
            </div>
          </div>

          {/* Square SVG Utility Controls + Direct 1st/3rd/Side Camera Switcher */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div
              role="group"
              aria-label="Camera View Selector"
              className="flex items-center rounded bg-[#15191F]/90 border border-[#323A45] p-0.5 shrink-0"
            >
              {CAMERA_OPTIONS.map((opt) => {
                const active = cameraMode === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    tabIndex={-1}
                    aria-pressed={active}
                    aria-label={`${opt.label} [${opt.keyHint}]`}
                    title={`${opt.label} [${opt.keyHint}]`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectCamera(opt.mode);
                    }}
                    className={`h-8 sm:h-9 px-2 sm:px-2.5 rounded-sm font-mono-tabular text-[11px] font-bold uppercase tracking-wide cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#F5B800] text-[#14171B]'
                        : 'text-[#CBD5E1] hover:text-[#FFFFFF] hover:bg-[#232A34]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute Sound [M]' : 'Mute Sound [M]'}
              title="Mute [M]"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded bg-[#15191F]/90 border border-[#323A45] hover:border-[#F5B800] text-[#F8FAFC] flex items-center justify-center cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" fillOpacity="0.2" />
                {muted ? (
                  <path d="M22 9l-6 6M16 9l6 6" stroke="#EF4444" strokeLinecap="round" />
                ) : (
                  <path d="M15.5 8.5a5 5 0 010 7" strokeLinecap="round" />
                )}
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Restart Stage [R]"
              title="Restart [R]"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded bg-[#15191F]/90 border border-[#323A45] hover:border-[#F5B800] text-[#F8FAFC] flex items-center justify-center cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 12a9 9 0 103-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause Game [P]"
              title="Pause [P]"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded bg-[#15191F]/90 border border-[#323A45] hover:border-[#F5B800] text-[#F8FAFC] flex items-center justify-center cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px]" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Live Hazard / Instruction Warning Banner */}
      {hud.warningBanner && (
        <div
          role="alert"
          className="self-center mt-2 bg-[#1B1314]/95 border border-[#EF4444] rounded px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#FECACA] shadow-[0_6px_18px_rgba(0,0,0,0.5)]"
        >
          {hud.warningBanner}
        </div>
      )}

      {/* Bottom Margin: Clean borderless desktop hint + compact mobile touch controls */}
      <div className="mt-auto">
        {/* Mobile Touch Controls (<768px only) */}
        <div className="md:hidden pointer-events-auto flex items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => onTouchInput('left', true)}
              onPointerUp={() => onTouchInput('left', false)}
              onPointerLeave={() => onTouchInput('left', false)}
              aria-label={cameraMode === 'first_person' ? 'Turn Cab Left' : 'Drive Left'}
              className="min-w-[52px] min-h-[44px] px-3 rounded bg-[#15191F]/90 border border-[#3B4450] text-[#F8FAFC] font-display text-lg font-bold active:bg-[#F5B800] active:text-[#14171B]"
            >
              ◄
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput('right', true)}
              onPointerUp={() => onTouchInput('right', false)}
              onPointerLeave={() => onTouchInput('right', false)}
              aria-label={cameraMode === 'first_person' ? 'Turn Cab Right' : 'Drive Right'}
              className="min-w-[52px] min-h-[44px] px-3 rounded bg-[#15191F]/90 border border-[#3B4450] text-[#F8FAFC] font-display text-lg font-bold active:bg-[#F5B800] active:text-[#14171B]"
            >
              ►
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => onTouchInput('scoop', true)}
              onPointerUp={() => onTouchInput('scoop', false)}
              onPointerLeave={() => onTouchInput('scoop', false)}
              className="min-h-[44px] px-3.5 rounded bg-[#F5B800] text-[#14171B] font-display text-base font-extrabold tracking-wide uppercase"
            >
              Scoop
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput('dump', true)}
              onPointerUp={() => onTouchInput('dump', false)}
              onPointerLeave={() => onTouchInput('dump', false)}
              className="min-h-[44px] px-3.5 rounded bg-[#232A34] border border-[#475261] text-[#F8FAFC] font-display text-base font-bold tracking-wide uppercase"
            >
              Dump
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput('slam', true)}
              onPointerUp={() => onTouchInput('slam', false)}
              className="min-h-[44px] px-3 rounded bg-[#B91C1C] text-[#FFFFFF] font-display text-base font-bold tracking-wide uppercase"
            >
              Slam
            </button>
          </div>
        </div>

        {/* Desktop borderless flat control line */}
        <div className="hidden md:block text-center text-xs text-[#F4F2EC]/85 hud-text-stroke font-medium tracking-wide">
          {cameraMode === 'first_person'
            ? 'A / D or Mouse L/R Turn Cab · W / S Drive Fwd/Rev · Mouse Up/Down Aim Boom · Scroll Reach · Click / Space Scoop · Right Click / E Dump · 1 / 2 / 3 Camera'
            : 'A / D Drive · Mouse Aim Arm · Hold Click / Space Scoop · Right Click / E Dump · F Slam · 1 / 2 / 3 Camera (1st / 3rd / Side)'}
        </div>
      </div>
    </div>
  );
};
