import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Delete, RotateCcw, Check } from 'lucide-react';
import { generateMinhayaPalette } from '../utils/paletteHelper';

interface PaletteInputProps {
  displayAnswer: string;
  reading?: string;
  onSubmit: (answer: string) => void;
  onCharInput?: () => void; // 1文字入力/削除時のタイマーリセット用
  onInputChange?: (currentAnswer: string) => void; // タイムアップ時の回答取得用
  disabled?: boolean;
}

/**
 * 文字タップ時の効果音（ポッ）
 */
function playTileTapSound() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // ignore
  }
}

export const PaletteInput: React.FC<PaletteInputProps> = ({
  displayAnswer,
  reading,
  onSubmit,
  onCharInput,
  onInputChange,
  disabled = false,
}) => {
  // 選択された文字タイルのインデックス履歴
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const autoSubmitTimerRef = useRef<number | null>(null);

  // みんはや準拠のパレット生成（8文字または10文字、正解文字数）
  const { palette, targetLength } = useMemo(() => {
    return generateMinhayaPalette(displayAnswer, reading);
  }, [displayAnswer, reading]);

  // 現在入力された文字配列
  const currentChars = useMemo(() => {
    return selectedIndices.map((idx) => palette[idx]);
  }, [selectedIndices, palette]);

  const currentAnswer = currentChars.join('');

  // 文字タイルをタップ
  const handleCharClick = (tileIndex: number) => {
    if (disabled) return;
    if (selectedIndices.includes(tileIndex)) return; // 既に使用済み
    if (selectedIndices.length >= targetLength) return; // スロット上限

    playTileTapSound();
    const next = [...selectedIndices, tileIndex];
    setSelectedIndices(next);
    onCharInput?.(); // 1文字入力されたのでタイマーをリセット！

    // 全スロットが埋まったら自動送信（180ms待機）
    if (next.length === targetLength) {
      const fullAnswer = next.map((idx) => palette[idx]).join('');
      if (autoSubmitTimerRef.current) clearTimeout(autoSubmitTimerRef.current);
      autoSubmitTimerRef.current = window.setTimeout(() => {
        onSubmit(fullAnswer);
      }, 180);
    }
  };

  // 1文字削除
  const handleDelete = () => {
    if (disabled || selectedIndices.length === 0) return;
    if (autoSubmitTimerRef.current) clearTimeout(autoSubmitTimerRef.current);
    setSelectedIndices((prev) => prev.slice(0, -1));
    onCharInput?.(); // 削除時もタイマーをリセット
  };

  // スロットを直接タップしてその位置を取り消す
  const handleSlotClick = (slotIndex: number) => {
    if (disabled || slotIndex >= selectedIndices.length) return;
    if (autoSubmitTimerRef.current) clearTimeout(autoSubmitTimerRef.current);
    setSelectedIndices((prev) => prev.filter((_, i) => i !== slotIndex));
    onCharInput?.();
  };

  // 全消去
  const handleClear = () => {
    if (disabled) return;
    if (autoSubmitTimerRef.current) clearTimeout(autoSubmitTimerRef.current);
    setSelectedIndices([]);
    onCharInput?.();
  };

  // リアルタイムに入力文字列を親コンポーネントへ通知
  useEffect(() => {
    onInputChange?.(currentAnswer);
  }, [currentAnswer, onInputChange]);

  // 決定送信
  const handleManualSubmit = () => {
    if (disabled || currentAnswer.trim().length === 0) return;
    if (autoSubmitTimerRef.current) clearTimeout(autoSubmitTimerRef.current);
    onSubmit(currentAnswer);
  };

  // キーボードサポート
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleManualSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, selectedIndices, currentAnswer]);

  useEffect(() => {
    return () => {
      if (autoSubmitTimerRef.current) clearTimeout(autoSubmitTimerRef.current);
    };
  }, []);

  // グリッド列数の決定 (8問なら4列、10問なら5列、12問なら6列)
  const gridColsClass =
    palette.length <= 8
      ? 'grid-cols-4'
      : palette.length <= 10
      ? 'grid-cols-5'
      : 'grid-cols-6';

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col gap-3 select-none animate-fade-in">
      {/* みんはや解答マス目（スロット） */}
      <div className="flex flex-col items-center gap-1">
        <span className="text-[11px] font-bold text-slate-400">
          解答欄（{targetLength}文字）
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2 px-2 py-1">
          {Array.from({ length: targetLength }).map((_, i) => {
            const char = currentChars[i];
            const isFilled = char !== undefined;
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleSlotClick(i)}
                className={`w-10 h-11 sm:w-12 sm:h-13 rounded-xl border-2 flex items-center justify-center text-xl sm:text-2xl font-black transition-all ${
                  isFilled
                    ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 border-amber-300 shadow-md shadow-amber-500/30 scale-100 active:scale-95'
                    : 'bg-slate-900/90 text-transparent border-slate-700/80 shadow-inner'
                }`}
                title={isFilled ? 'タップして取り消し' : ''}
              >
                {char || ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* みんはや風 選択可能文字パネル（2行固定・8〜10文字・視認性最大） */}
      <div className="p-2.5 bg-slate-900/90 rounded-2xl border-2 border-slate-800 shadow-2xl">
        <div className={`grid ${gridColsClass} gap-2 sm:gap-2.5`}>
          {palette.map((char, index) => {
            const isUsed = selectedIndices.includes(index);
            return (
              <button
                key={index}
                type="button"
                disabled={disabled || isUsed}
                onClick={() => handleCharClick(index)}
                className={`h-12 sm:h-14 rounded-xl font-black text-xl sm:text-2xl transition-all transform active:scale-90 flex items-center justify-center ${
                  isUsed
                    ? 'bg-slate-800/40 text-slate-700 border border-slate-800/60 shadow-none cursor-not-allowed scale-95 opacity-25'
                    : 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 hover:from-slate-600 hover:to-slate-700 text-white border-2 border-slate-600/80 shadow-lg shadow-black/50 hover:border-amber-400 cursor-pointer'
                }`}
                style={{
                  boxShadow: isUsed
                    ? 'none'
                    : '0 4px 6px -1px rgba(0, 0, 0, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.2)',
                }}
              >
                {char}
              </button>
            );
          })}
        </div>
      </div>

      {/* 操作ボタン（全消去・1文字削除・決定） */}
      <div className="grid grid-cols-3 gap-2 px-1">
        <button
          type="button"
          disabled={disabled || selectedIndices.length === 0}
          onClick={handleClear}
          className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center gap-1 border border-slate-700 disabled:opacity-40 transition-all active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          全消去
        </button>

        <button
          type="button"
          disabled={disabled || selectedIndices.length === 0}
          onClick={handleDelete}
          className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center gap-1 border border-slate-700 disabled:opacity-40 transition-all active:scale-95"
        >
          <Delete className="w-4 h-4" />
          1字戻す
        </button>

        <button
          type="button"
          disabled={disabled || currentAnswer.length === 0}
          onClick={handleManualSubmit}
          className="h-10 rounded-xl bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-black text-xs flex items-center justify-center gap-1 shadow-md shadow-emerald-600/30 disabled:opacity-40 transition-all active:scale-95"
        >
          <Check className="w-4 h-4" />
          決定
        </button>
      </div>
    </div>
  );
};
