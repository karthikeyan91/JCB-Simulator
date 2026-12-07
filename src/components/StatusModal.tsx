import React from 'react';
import type { EndRunSnapshot, GamePhase } from '../game/types';

interface StatusModalProps {
  phase: GamePhase;
  stageCode: string;
  stageTitle: string;
  endSnapshot: EndRunSnapshot | null;
  onResume: () => void;
  onRestart: () => void;
  onNextStage: () => void;
  onMainMenu: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  phase,
  stageCode,
  stageTitle,
  endSnapshot,
  onResume,
  onRestart,
  onNextStage,
  onMainMenu,
}) => {
  if (phase !== 'paused' && phase !== 'victory' && phase !== 'defeat') {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0B0E12]/72"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
    >
      <div className="w-full max-w-md bg-[#171B20] border border-[#343C47] rounded-md overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.72)]">
        {/* Industrial hazard top bar */}
        <div className="h-2.5 w-full hazard-stripe" aria-hidden="true" />

        {phase === 'paused' && (
          <div className="p-6">
            <div className="font-mono-tabular text-xs text-[#F5B800] tracking-wider uppercase">
              {stageCode} · {stageTitle}
            </div>
            <h2
              id="status-modal-title"
              className="mt-1 font-display text-4xl font-extrabold tracking-wide text-[#F8FAFC] uppercase"
            >
              Shift Paused
            </h2>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Hydraulics locked. Resume your shift or restart the site contract from the beginning.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onResume();
                }}
                className="w-full min-h-[46px] px-5 py-2.5 rounded bg-[#F5B800] hover:bg-[#FFC926] text-[#14171B] font-display text-xl font-extrabold tracking-wider uppercase cursor-pointer whitespace-nowrap"
              >
                Resume Shift
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded bg-[#232A34] hover:bg-[#2D3642] border border-[#39424E] text-[#F8FAFC] text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Restart Stage
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onMainMenu();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded bg-[#232A34] hover:bg-[#2D3642] border border-[#39424E] text-[#CBD5E1] text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Site Select
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'victory' && endSnapshot && (
          <div className="p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-xs text-[#34D399] font-bold tracking-wider uppercase">
                Contract Complete
              </span>
              <div
                className="flex items-center gap-1 text-2xl leading-none"
                aria-label={`${endSnapshot.stars} out of 3 stars`}
              >
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={n <= endSnapshot.stars ? 'text-[#F5B800]' : 'text-[#333B46]'}
                  >
                    ★
                  </span>
                ))}
              </div>
            </div>

            <h2
              id="status-modal-title"
              className="mt-1 font-display text-4xl font-extrabold tracking-wide text-[#F8FAFC] uppercase"
            >
              {endSnapshot.stageTitle} Cleared
            </h2>
            <p className="mt-1 text-xs font-mono-tabular text-[#CBD5E1]">
              {endSnapshot.objectiveSummary}
            </p>

            {/* 3 Tabular Mastery Metrics */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-[#2A313A] py-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Score</div>
                <div className="mt-0.5 font-mono-tabular text-xl font-bold text-[#F5B800]">
                  {endSnapshot.score}
                </div>
                <div className="text-[11px] font-mono-tabular text-[#64748B]">
                  Best {endSnapshot.bestScore}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Clear Time</div>
                <div className="mt-0.5 font-mono-tabular text-xl font-bold text-[#F8FAFC]">
                  {endSnapshot.clearTimeSec}s
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Integrity</div>
                <div className="mt-0.5 font-mono-tabular text-xl font-bold text-[#34D399]">
                  {endSnapshot.integrityRemaining}/{endSnapshot.maxIntegrity}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {endSnapshot.hasNextStage ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onNextStage();
                  }}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded bg-[#F5B800] hover:bg-[#FFC926] text-[#14171B] font-display text-2xl font-extrabold tracking-wider uppercase cursor-pointer whitespace-nowrap"
                >
                  Next Stage
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded bg-[#F5B800] hover:bg-[#FFC926] text-[#14171B] font-display text-2xl font-extrabold tracking-wider uppercase cursor-pointer whitespace-nowrap"
                >
                  Replay Final Stage
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded bg-[#232A34] hover:bg-[#2D3642] border border-[#39424E] text-[#F8FAFC] text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Replay Stage
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onMainMenu();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded bg-[#232A34] hover:bg-[#2D3642] border border-[#39424E] text-[#CBD5E1] text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Site Select
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'defeat' && endSnapshot && (
          <div className="p-6">
            <div className="font-mono-tabular text-xs text-[#EF4444] font-bold tracking-wider uppercase">
              Contract Halted
            </div>
            <h2
              id="status-modal-title"
              className="mt-1 font-display text-4xl font-extrabold tracking-wide text-[#F8FAFC] uppercase"
            >
              Shift Failed
            </h2>
            <p className="mt-1.5 text-sm text-[#FCA5A5]">
              {endSnapshot.defeatReason ?? 'Excavator could not complete the contract in time.'}
            </p>

            {/* Progress Toward Goal Metrics */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 border-y border-[#2A313A] py-4">
              <div className="col-span-2">
                <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  Progress Reached
                </div>
                <div className="mt-0.5 font-mono-tabular text-sm font-bold text-[#F8FAFC]">
                  {endSnapshot.objectiveSummary}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Score</div>
                <div className="mt-0.5 font-mono-tabular text-xl font-bold text-[#F5B800]">
                  {endSnapshot.score}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="w-full min-h-[48px] px-5 py-2.5 rounded bg-[#F5B800] hover:bg-[#FFC926] text-[#14171B] font-display text-2xl font-extrabold tracking-wider uppercase cursor-pointer whitespace-nowrap"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onMainMenu();
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded bg-[#232A34] hover:bg-[#2D3642] border border-[#39424E] text-[#CBD5E1] text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                Site Select
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
