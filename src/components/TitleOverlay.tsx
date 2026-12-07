import React from 'react';
import { STAGES } from '../game/stages';
import type { ProgressPersistence } from '../game/stages';

interface TitleOverlayProps {
  selectedStage: number;
  progress: ProgressPersistence;
  muted: boolean;
  onSelectStage: (idx: number) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  selectedStage,
  progress,
  muted,
  onSelectStage,
  onStart,
  onToggleMute,
}) => {
  const activeStage = STAGES[selectedStage];

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 sm:p-8 lg:p-10"
      role="region"
      aria-label="JCB Iron Works Title Screen"
    >
      {/* Top Row: Title Emblem & Mute button */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto max-w-xl">
          {/* Custom inline SVG industrial title lockup */}
          <svg
            viewBox="0 0 464 116"
            className="w-full max-w-[380px] sm:max-w-[440px] h-auto"
            role="img"
            aria-label="JCB Iron Works"
          >
            {/* Native SVG crisp offset shadow (no CSS filter over live canvas) */}
            <polygon points="10,14 458,18 446,96 10,102" fill="#090B0E" fillOpacity="0.55" />
            {/* Heavy beveled steel plaque behind JCB mark */}
            <polygon
              points="4,8 136,8 124,96 4,96"
              fill="#F5B800"
              stroke="#14171B"
              strokeWidth="4"
            />
            <polygon
              points="132,14 452,14 440,90 120,90"
              fill="#171B20"
              fillOpacity="0.92"
              stroke="#F5B800"
              strokeWidth="2.5"
            />
            {/* Corner bolt accents */}
            <circle cx="16" cy="20" r="3.5" fill="#14171B" />
            <circle cx="16" cy="84" r="3.5" fill="#14171B" />
            <circle cx="436" cy="26" r="3" fill="#F5B800" />
            <circle cx="428" cy="78" r="3" fill="#F5B800" />
            {/* Bold JCB industrial stencil */}
            <text
              x="67"
              y="73"
              textAnchor="middle"
              fill="#14171B"
              fontFamily="'Barlow Condensed', sans-serif"
              fontWeight="800"
              fontSize="66"
              letterSpacing="1"
            >
              JCB
            </text>
            {/* IRON WORKS display title */}
            <text
              x="148"
              y="62"
              fill="#F8FAFC"
              fontFamily="'Barlow Condensed', sans-serif"
              fontWeight="800"
              fontSize="50"
              letterSpacing="3"
            >
              IRON WORKS
            </text>
            <text
              x="150"
              y="81"
              fill="#F5B800"
              fontFamily="'JetBrains Mono', monospace"
              fontWeight="700"
              fontSize="11.5"
              letterSpacing="2.4"
            >
              HEAVY EXCAVATOR CONTRACTS
            </text>
          </svg>

          {/* Compact active stage briefing card in calm upper-left sky */}
          <div className="mt-5 bg-[#15191F]/90 border border-[#343C47] rounded-md p-4 sm:p-5 shadow-[0_12px_32px_rgba(0,0,0,0.48)] max-w-[460px]">
            <div className="flex items-baseline justify-between gap-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F8FAFC] leading-none">
                {activeStage.code} · {activeStage.title}
              </h1>
              <span className="font-mono-tabular text-xs text-[#F5B800] whitespace-nowrap shrink-0">
                {activeStage.timeLimitSec}s SHIFT
              </span>
            </div>
            <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
              {activeStage.briefing}
            </p>

            {/* 5-Stage Contract Selector Strip */}
            <div
              className="mt-4 grid grid-cols-5 gap-1.5"
              role="group"
              aria-label="Select Construction Stage"
            >
              {STAGES.map((stage, idx) => {
                const unlocked = idx <= progress.highestUnlockedStage;
                const isSelected = idx === selectedStage;
                const stars = progress.bestStars[idx] ?? 0;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectStage(idx);
                    }}
                    aria-label={`Stage ${stage.id}: ${stage.title}${unlocked ? '' : ' (Locked)'}`}
                    aria-pressed={isSelected}
                    className={`min-h-[48px] px-2 py-1.5 rounded text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#F5B800] ${
                      !unlocked
                        ? 'bg-[#1D2229]/60 border border-[#2B323B] text-[#64748B] cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#F5B800] border border-[#FFE07A] text-[#14171B] font-bold'
                          : 'bg-[#212730] border border-[#363F4B] text-[#E2E8F0] hover:bg-[#2B3340] cursor-pointer'
                    }`}
                  >
                    <div className="font-mono-tabular text-[11px] font-bold leading-none">
                      0{stage.id}
                    </div>
                    <div className="mt-1 text-[11px] leading-tight truncate">
                      {unlocked ? stage.title.split(' ')[0] : 'Locked'}
                    </div>
                    {stars > 0 && (
                      <div
                        className={`mt-0.5 text-[10px] leading-none ${
                          isSelected ? 'text-[#14171B]' : 'text-[#F5B800]'
                        }`}
                        aria-label={`${stars} of 3 stars`}
                      >
                        {'★'.repeat(stars)}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Primary Start CTA */}
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart();
                }}
                className="flex-1 min-h-[48px] px-6 py-2.5 rounded bg-[#F5B800] hover:bg-[#FFC926] active:scale-[0.99] text-[#14171B] font-display text-2xl font-extrabold tracking-wider uppercase transition-transform cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_14px_rgba(245,184,0,0.32)] focus-visible:outline-2 focus-visible:outline-white"
              >
                Start Shift
              </button>
              {progress.bestScores[selectedStage] != null && (
                <div className="text-right px-2 shrink-0">
                  <div className="text-[11px] text-[#94A3B8] uppercase tracking-wider">Best</div>
                  <div className="font-mono-tabular text-base font-bold text-[#F8FAFC]">
                    {progress.bestScores[selectedStage]}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top-Right Sound Toggle */}
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute Sound [M]' : 'Mute Sound [M]'}
          className="pointer-events-auto w-11 h-11 rounded bg-[#171B20]/90 border border-[#343C47] hover:border-[#F5B800] text-[#F8FAFC] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M11 5L6 9H2v6h4l5 4V5z" fill="currentColor" fillOpacity="0.2" />
            {muted ? (
              <path d="M22 9l-6 6M16 9l6 6" stroke="#EF4444" strokeLinecap="round" />
            ) : (
              <>
                <path d="M15.5 8.5a5 5 0 010 7" strokeLinecap="round" />
                <path d="M18.5 5.5a9 9 0 010 13" strokeLinecap="round" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Bottom Safe Margin: Single flat borderless control hint */}
      <div className="text-center text-xs sm:text-sm text-[#F4F2EC]/90 hud-text-stroke font-medium tracking-wide">
        A / D Drive · Mouse Aim 3D Arm · Left Click / Space Scoop · Right Click / E Dump · F Slam · C Camera · P Pause
      </div>
    </div>
  );
};
