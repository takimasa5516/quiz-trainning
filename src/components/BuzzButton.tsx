import React, { useEffect } from 'react';

interface BuzzButtonProps {
  disabled: boolean;
  onBuzz: () => void;
}

/**
 * Web Audio API による早押しチャイム音（ピコン！）の再生
 */
function playBuzzSound() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // 2音（ド→ソ または 高めのサイン波）
    osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
    osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.12); // A6

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch (e) {
    // AudioContext blocked or not supported
  }
}

export const BuzzButton: React.FC<BuzzButtonProps> = ({ disabled, onBuzz }) => {
  const handlePress = () => {
    if (disabled) return;
    playBuzzSound();
    onBuzz();
  };

  // PCキーボード（Space / Enter）での早押し検知
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handlePress();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, onBuzz]);

  return (
    <div className="flex flex-col items-center justify-center p-3 select-none">
      <button
        type="button"
        disabled={disabled}
        onClick={handlePress}
        className={`relative group w-32 h-32 sm:w-36 sm:h-36 rounded-full font-black text-2xl sm:text-3xl tracking-wider text-white transition-all transform active:scale-95 shadow-2xl focus:outline-none ${
          disabled
            ? 'bg-slate-700 text-slate-500 cursor-not-allowed border-4 border-slate-600 shadow-none'
            : 'bg-gradient-to-b from-red-500 via-red-600 to-rose-700 hover:from-red-400 hover:to-rose-600 border-4 border-red-300 shadow-red-600/50 hover:shadow-red-500/80 cursor-pointer animate-pulse-fast'
        }`}
        style={{
          boxShadow: disabled
            ? 'none'
            : '0 10px 25px -5px rgba(239, 68, 68, 0.6), inset 0 2px 4px rgba(255, 255, 255, 0.5), inset 0 -6px 8px rgba(0, 0, 0, 0.3)',
        }}
      >
        {/* ボタン光沢エフェクト */}
        <div className="absolute inset-1 rounded-full bg-gradient-to-t from-transparent via-white/10 to-white/40 pointer-events-none" />

        <div className="relative flex flex-col items-center justify-center">
          <span className="drop-shadow-md">PUSH</span>
          <span className="text-[11px] font-bold text-red-200 mt-0.5 tracking-normal">
            {disabled ? '待機中' : 'SPACE / タップ'}
          </span>
        </div>
      </button>
    </div>
  );
};
