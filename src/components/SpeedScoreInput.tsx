import React, { useEffect } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

interface SpeedScoreInputProps {
  displayAnswer: string;
  onJudge: (isCorrect: boolean) => void;
  disabled?: boolean;
}

export const SpeedScoreInput: React.FC<SpeedScoreInputProps> = ({
  displayAnswer,
  onJudge,
  disabled = false,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.key === '1' || e.key === 'ArrowRight' || e.code === 'KeyO') {
        onJudge(true);
      } else if (e.key === '2' || e.key === 'ArrowLeft' || e.code === 'KeyX') {
        onJudge(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, onJudge]);

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-3 animate-fade-in">
      <div className="text-center">
        <span className="text-xs font-bold text-amber-400 block mb-1">【正解】</span>
        <div className="text-2xl font-black text-white px-4 py-2 bg-slate-800 rounded-xl border border-amber-500/30 inline-block shadow-lg">
          {displayAnswer}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full mt-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onJudge(false)}
          className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-rose-400 border border-rose-500/40 font-bold text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-md"
        >
          <XCircle className="w-5 h-5 text-rose-400" />
          <span>不正解 (2)</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onJudge(true)}
          className="py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-extrabold text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-lg shadow-emerald-600/30"
        >
          <CheckCircle2 className="w-5 h-5 text-white" />
          <span>正解！ (1)</span>
        </button>
      </div>
    </div>
  );
};
