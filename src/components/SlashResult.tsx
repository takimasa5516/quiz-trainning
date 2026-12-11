import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle, XCircle, ArrowRight, Zap, Target } from 'lucide-react';
import { QuizQuestion } from '../types/quiz';

interface SlashResultProps {
  question: QuizQuestion;
  isCorrect: boolean;
  userAnswer: string;
  pushedCharIndex: number; // 実際に押した文字数
  onNext: () => void;
}

export const SlashResult: React.FC<SlashResultProps> = ({
  question,
  isCorrect,
  userAnswer,
  pushedCharIndex,
  onNext,
}) => {
  // 正解時の紙吹雪
  useEffect(() => {
    if (isCorrect) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#f59e0b', '#10b981', '#3b82f6', '#ec4899'],
      });
    }
  }, [isCorrect]);

  // Spaceキーで次へ進む
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext]);

  // スラッシュインデックス（問題文中の '/' の位置）
  const slashPos = question.slash_index >= 0 ? question.slash_index : 0;
  // 差分計算（実際の押下文字数 - 理想確定位置）
  // 負: 確定位置より手前押し、正: 確定位置より遅れ押し
  const delta = pushedCharIndex - slashPos;

  // 評価コメント
  let badgeColor = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  let badgeText = '';

  if (delta < -3) {
    badgeColor = 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    badgeText = `確定ポイントより ${Math.abs(delta)}文字手前 (攻めの早押し)`;
  } else if (delta < 0) {
    badgeColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    badgeText = `確定ポイント直前！ ${Math.abs(delta)}文字手前 (神プッシュ)`;
  } else if (delta === 0) {
    badgeColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    badgeText = '確定ポイントジャスト！ (完璧)';
  } else if (delta <= 3) {
    badgeColor = 'bg-blue-500/20 text-blue-300 border-blue-500/40';
    badgeText = `確定ポイントから +${delta}文字 (安定プッシュ)`;
  } else {
    badgeColor = 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    badgeText = `確定ポイントから +${delta}文字 (もう少し早く押せます)`;
  }

  // スラッシュ（/）を除いた問題文
  const cleanQ = question.question.replace(/[/／]/g, '');

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col gap-4 p-4 bg-slate-900/90 rounded-2xl border border-slate-800 shadow-2xl animate-fade-in">
      {/* 正誤ヘッダー */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          {isCorrect ? (
            <div className="flex items-center gap-1.5 text-emerald-400 font-black text-xl sm:text-2xl">
              <CheckCircle className="w-7 h-7 text-emerald-400 fill-emerald-950" />
              <span>正解！</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-rose-400 font-black text-xl sm:text-2xl">
              <XCircle className="w-7 h-7 text-rose-400 fill-rose-950" />
              <span>不正解…</span>
            </div>
          )}
        </div>

        {/* 押下タイミング評価バッジ */}
        <div
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${badgeColor}`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>{badgeText}</span>
        </div>
      </div>

      {/* 解答比較 */}
      <div className="grid grid-cols-2 gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
        <div>
          <span className="text-[11px] font-bold text-slate-400 block">あなたの解答</span>
          <span
            className={`text-base font-extrabold block truncate ${
              isCorrect ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {userAnswer || '(無回答 / 時間切れ)'}
          </span>
        </div>
        <div>
          <span className="text-[11px] font-bold text-slate-400 block">正解</span>
          <span className="text-base font-extrabold text-amber-400 block truncate">
            {question.display_answer}
          </span>
        </div>
      </div>

      {/* スラッシュポイント（確定位置）可視化ビュー */}
      <div className="flex flex-col gap-1.5 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-1">
          <span className="flex items-center gap-1">
            <Target className="w-3.5 h-3.5 text-amber-400" />
            確定ポイント分析
          </span>
          <span>
            押下: <strong className="text-white">{pushedCharIndex}文字目</strong> / 確定:{' '}
            <strong className="text-amber-400">{slashPos}文字目</strong>
          </span>
        </div>

        {/* 問題文中の位置ハイライト */}
        <div className="text-sm sm:text-base leading-relaxed tracking-wide font-medium bg-slate-900/90 p-3 rounded-lg border border-slate-800 break-words">
          {cleanQ.split('').map((char, idx) => {
            const isPushed = idx === pushedCharIndex - 1;
            const isSlash = idx === slashPos - 1;

            if (isPushed && isSlash) {
              return (
                <span
                  key={idx}
                  className="bg-emerald-500 text-slate-950 px-1 py-0.5 rounded font-black border border-emerald-300"
                  title="ジャスト確定押し！"
                >
                  {char}
                  <span className="text-[10px] text-white bg-slate-900 px-1 ml-0.5 rounded">
                    ★確定/押下
                  </span>
                </span>
              );
            }

            if (isPushed) {
              return (
                <span
                  key={idx}
                  className="bg-rose-500 text-white px-1 py-0.5 rounded font-black"
                  title="あなたの押下位置"
                >
                  {char}
                  <span className="text-[9px] bg-black/60 px-0.5 ml-0.5 rounded">押</span>
                </span>
              );
            }

            if (isSlash) {
              return (
                <span
                  key={idx}
                  className="bg-amber-400 text-slate-950 px-1 py-0.5 rounded font-black border border-amber-300"
                  title="理想の確定ポイント"
                >
                  {char}
                  <span className="text-[9px] bg-slate-900 text-amber-300 px-0.5 ml-0.5 rounded">
                    /確定
                  </span>
                </span>
              );
            }

            return <span key={idx}>{char}</span>;
          })}
        </div>
      </div>

      {/* 解説・定石メモ */}
      {question.note && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs sm:text-sm text-slate-300 leading-relaxed">
          <strong className="text-amber-400 block font-bold mb-1">💡 早押し定石・解説:</strong>
          {question.note}
        </div>
      )}

      {/* 出典・ジャンル */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span>ジャンル: {question.genre} ({question.difficulty}ランク)</span>
        <span>出典: {question.source}</span>
      </div>

      {/* 次へ進むボタン */}
      <button
        type="button"
        onClick={onNext}
        className="w-full mt-1 py-3.5 px-4 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-base rounded-xl shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer"
      >
        <span>次の問題へ</span>
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
};
